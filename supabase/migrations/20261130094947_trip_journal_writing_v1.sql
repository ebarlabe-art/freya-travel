-- C2.3 uses the same private entry and quota ledger as audio transcription.
alter table public.trip_journal_entries
  add column writing_draft jsonb,
  add column writing_accepted jsonb,
  add column writing_revision uuid;

alter table public.trip_journal_transcription_jobs
  add column kind text not null default 'transcription'
    check (kind in ('transcription','writing','writing_tombstone')),
  add column writing_base uuid,
  add column writing_source text,
  add column writing_hash text,
  add column writing_abandoned boolean not null default false;

create function public.trip_journal_ai_quota_v1(p_actor uuid) returns text
language plpgsql security invoker set search_path = ''
as $$
begin
  -- Called after taking the same transaction lock in both claim paths.
  if exists(select 1 from public.trip_journal_transcription_jobs
    where author_id=p_actor and status='running' and started_at >= now()-interval '90 seconds') then
    return 'busy';
  end if;
  if (select count(*) from public.trip_journal_transcription_jobs
      where author_id=p_actor and kind <> 'writing_tombstone' and started_at >= now()-interval '1 day') >= 20
    or (select count(*) from public.trip_journal_transcription_jobs
      where kind <> 'writing_tombstone' and started_at >= now()-interval '1 day') >= 500 then
    return 'limit';
  end if;
  delete from public.trip_journal_transcription_jobs where started_at < now()-interval '30 days';
  return null;
end;
$$;

create or replace function public.clear_deleted_trip_journal_content_v1() returns trigger
language plpgsql security invoker set search_path = ''
as $$
begin
  if old.deleted then
    raise exception 'journal_conflict' using errcode = '40001';
  end if;
  if new.deleted then
    new.writing_accepted := null;
    new.writing_revision := null;
    new.body := '';
    new.audio_base64 := null;
    new.audio_mime := null;
    new.duration_ms := null;
    new.transcript_original := null;
    new.transcript_edit := null;
    new.transcript_language := null;
    new.transcript_request_id := null;
  end if;
  if new.deleted or new.operation_id is distinct from old.operation_id
      or new.transcript_request_id is distinct from old.transcript_request_id
      or new.body is distinct from old.body then
    new.writing_draft := null;
  end if;
  return new;
end;
$$;

create or replace function public.claim_trip_journal_transcription_v1(
  p_actor uuid,p_trip uuid,p_entry uuid,p_request uuid,p_epoch uuid,p_requested_at timestamptz,p_provider_available boolean
) returns jsonb
language plpgsql security invoker set search_path = ''
as $$
declare
  entry public.trip_journal_entries%rowtype;
  job public.trip_journal_transcription_jobs%rowtype;
  quota text;
begin
  if not public.trip_journal_transcription_access_v1(p_actor,p_trip) then return '{"status":"gone"}'; end if;
  -- Short transaction only. Serialize claims across instances for the global
  -- daily cap, and lock the entry while checking its deletion barrier.
  perform pg_catalog.pg_advisory_xact_lock(9159601);
  select * into entry from public.trip_journal_entries
    where id=p_entry and trip_id=p_trip and author_id=p_actor for update;
  if not found or entry.deleted or entry.audio_mime is null or entry.transcript_epoch is distinct from p_epoch then
    return '{"status":"gone"}';
  end if;
  select * into job from public.trip_journal_transcription_jobs where id=p_request;
  if found then
    if job.kind<>'transcription' or job.entry_id<>p_entry or job.author_id<>p_actor or job.epoch is distinct from p_epoch then return '{"status":"gone"}'; end if;
    if job.status='running' and job.started_at < now()-interval '90 seconds' then return '{"status":"failed"}'; end if;
    return jsonb_build_object('status',job.status);
  end if;
  -- Recheck the configuration in the same transaction before claiming work.
  -- Prior claims stay readable after revocation without returning the audio.
  if not public.trip_journal_transcription_allowed_v1(p_actor) then return '{"status":"restricted"}'; end if;
  if p_provider_available is not true then return '{"status":"unavailable"}'; end if;
  if p_requested_at is null or p_requested_at < now()-interval '7 days' or p_requested_at > now()+interval '5 minutes' then
    return '{"status":"failed"}';
  end if;
  quota := public.trip_journal_ai_quota_v1(p_actor);
  if quota is not null then return jsonb_build_object('status',quota); end if;
  insert into public.trip_journal_transcription_jobs(id,entry_id,author_id,epoch) values(p_request,p_entry,p_actor,p_epoch);
  return jsonb_build_object('status','claimed','audio',entry.audio_base64,'mime',entry.audio_mime,'duration',entry.duration_ms);
end;
$$;

create or replace function public.finish_trip_journal_transcription_v1(
  p_actor uuid,p_trip uuid,p_entry uuid,p_request uuid,p_text text,p_language text
) returns text
language plpgsql security invoker set search_path = ''
as $$
declare
  job public.trip_journal_transcription_jobs%rowtype;
  result text := 'gone';
begin
  -- Take locks in the same order as the claim so a delete cannot be undone.
  perform 1 from public.trip_journal_entries where id=p_entry and trip_id=p_trip and author_id=p_actor for update;
  if not found then return result; end if;
  select * into job from public.trip_journal_transcription_jobs
    where id=p_request and kind='transcription' and entry_id=p_entry and author_id=p_actor for update;
  if not found then return result; end if;
  if job.status<>'running' then return job.status; end if;
  if job.started_at >= now()-interval '90 seconds' and public.trip_journal_transcription_access_v1(p_actor,p_trip) then
    if p_text is null then
      result := 'failed';
    else
      update public.trip_journal_entries set
        transcript_original=p_text,transcript_language=p_language,transcript_request_id=p_request
        where id=p_entry and not deleted and audio_mime is not null and transcript_epoch is not distinct from job.epoch;
      if found then result := 'done'; end if;
    end if;
  end if;
  update public.trip_journal_transcription_jobs set status=result where id=p_request;
  return result;
end;
$$;

create function public.trip_journal_writing_v1(
  p_actor uuid,p_trip uuid,p_entry uuid,p_request uuid,p_action text,
  p_base uuid,p_transcript uuid,p_source text,p_hash text,p_requested_at timestamptz,p_provider_available boolean,
  p_revision uuid,p_proposal uuid,p_text text
) returns jsonb
language plpgsql security invoker set search_path = ''
as $$
declare
  entry public.trip_journal_entries%rowtype;
  job public.trip_journal_transcription_jobs%rowtype;
  source_kind text;
  source_text text;
  quota text;
begin
  if not public.trip_journal_transcription_access_v1(p_actor,p_trip) then return '{"status":"gone"}'; end if;
  if p_action in ('writing_start','writing_discard') then
    perform pg_catalog.pg_advisory_xact_lock(9159601);
  end if;
  select * into entry from public.trip_journal_entries
    where id=p_entry and trip_id=p_trip and author_id=p_actor for update;
  if not found or entry.deleted then return '{"status":"gone"}'; end if;

  select * into job from public.trip_journal_transcription_jobs where id=coalesce(p_proposal,p_request);
  if found and (job.entry_id<>p_entry or job.author_id<>p_actor or job.kind='transcription') then
    return '{"status":"gone"}';
  end if;
  if p_action='writing_discard' then
    if job.id is null then
      insert into public.trip_journal_transcription_jobs(id,entry_id,author_id,kind,status)
        values(p_request,p_entry,p_actor,'writing_tombstone','gone');
    else
      -- An abandoned call still occupies the shared active slot until completion.
      update public.trip_journal_transcription_jobs set writing_abandoned=true where id=p_request;
    end if;
    if entry.writing_draft->>'id'=p_request::text then
      update public.trip_journal_entries set writing_draft=null where id=p_entry;
    end if;
    return '{"status":"gone"}';
  end if;

  if p_action in ('writing_accept','writing_edit','writing_remove') then
    if entry.writing_revision=p_request then return jsonb_build_object('id',p_request); end if;
    if entry.writing_revision is distinct from p_revision then return '{"status":"stale"}'; end if;
    if p_action='writing_remove' then
      entry.writing_accepted := null;
    elsif p_text is null or p_text !~ '[^[:space:]]' or char_length(p_text)>12000 then
      raise exception 'journal_invalid_action' using errcode='22023';
    elsif p_action='writing_edit' and entry.writing_accepted is not null then
      entry.writing_accepted := jsonb_set(entry.writing_accepted,'{text}',to_jsonb(p_text));
    elsif p_action='writing_accept' and entry.writing_draft->>'id'=p_proposal::text then
      -- The trigger invalidates drafts on any change to the source version.
      source_kind := entry.writing_draft->>'kind';
      source_text := case source_kind when 'correction' then entry.transcript_edit
        when 'manual' then entry.body else entry.transcript_original end;
      entry.writing_accepted := jsonb_build_object('text',p_text,'source',source_text,'kind',source_kind);
      entry.writing_draft := null;
      update public.trip_journal_transcription_jobs set writing_abandoned=true where id=p_proposal;
    else
      return '{"status":"stale"}';
    end if;
    update public.trip_journal_entries set writing_accepted=entry.writing_accepted,
      writing_revision=p_request,writing_draft=entry.writing_draft where id=p_entry;
    return jsonb_build_object('id',p_request);
  end if;

  if entry.writing_draft->>'id'=p_request::text then
    return jsonb_build_object('status','done','text',entry.writing_draft->>'text');
  end if;
  if job.id is not null then
    if job.kind='writing_tombstone' or job.writing_abandoned then return '{"status":"gone"}'; end if;
    if job.writing_base is distinct from entry.operation_id
        or job.epoch is distinct from entry.transcript_request_id then return '{"status":"stale"}'; end if;
    if job.status='running' and job.started_at < now()-interval '90 seconds' then return '{"status":"failed"}'; end if;
    if job.status='done' then return '{"status":"gone"}'; end if;
    return jsonb_build_object('status',job.status);
  end if;
  if p_action='writing_status' then return '{"status":"missing"}'; end if;
  if p_action is distinct from 'writing_start' then raise exception 'journal_invalid_action' using errcode='22023'; end if;

  if not public.trip_journal_transcription_allowed_v1(p_actor) then return '{"status":"restricted"}'; end if;
  if p_provider_available is not true then return '{"status":"unavailable"}'; end if;
  if p_requested_at is null or p_requested_at < now()-interval '90 seconds'
    or p_requested_at > now()+interval '5 minutes' then return '{"status":"failed"}'; end if;
  source_kind := case when entry.transcript_edit ~ '[^[:space:]]' then 'correction'
    when entry.body ~ '[^[:space:]]' then 'manual' else 'transcript' end;
  source_text := case source_kind when 'correction' then entry.transcript_edit
    when 'manual' then entry.body else entry.transcript_original end;
  if p_base is distinct from entry.operation_id or p_transcript is distinct from entry.transcript_request_id
    or p_source is distinct from source_kind then return '{"status":"stale"}'; end if;
  if source_text is null or source_text !~ '[^[:space:]]' or char_length(source_text)>4000 then
    return '{"status":"length"}';
  end if;
  if p_hash is distinct from encode(sha256(convert_to(source_text,'UTF8')),'hex') then return '{"status":"stale"}'; end if;
  quota := public.trip_journal_ai_quota_v1(p_actor);
  if quota is not null then return jsonb_build_object('status',quota); end if;
  insert into public.trip_journal_transcription_jobs(id,entry_id,author_id,epoch,kind,writing_base,writing_source,writing_hash)
    values(p_request,p_entry,p_actor,p_transcript,'writing',p_base,source_kind,p_hash);
  return jsonb_build_object('status','claimed','text',source_text);
end;
$$;

create function public.finish_trip_journal_writing_v1(
  p_actor uuid,p_trip uuid,p_entry uuid,p_request uuid,p_text text
) returns text
language plpgsql security invoker set search_path = ''
as $$
declare
  entry public.trip_journal_entries%rowtype;
  job public.trip_journal_transcription_jobs%rowtype;
  result text := 'gone';
  source_text text;
begin
  select * into entry from public.trip_journal_entries
    where id=p_entry and trip_id=p_trip and author_id=p_actor for update;
  if not found then return result; end if;
  select * into job from public.trip_journal_transcription_jobs
    where id=p_request and entry_id=p_entry and author_id=p_actor and kind='writing' for update;
  if not found or job.status<>'running' then return result; end if;
  if not entry.deleted and not job.writing_abandoned and job.started_at >= now()-interval '90 seconds'
    and public.trip_journal_transcription_access_v1(p_actor,p_trip) then
    source_text := case job.writing_source when 'correction' then entry.transcript_edit
      when 'manual' then entry.body else entry.transcript_original end;
    if entry.operation_id is distinct from job.writing_base or entry.transcript_request_id is distinct from job.epoch
        or job.writing_hash is distinct from encode(sha256(convert_to(source_text,'UTF8')),'hex') then
      update public.trip_journal_transcription_jobs set status='gone' where id=p_request;
      return 'stale';
    end if;
    result := 'failed';
    if p_text ~ '[^[:space:]]' and char_length(p_text)<=12000 then
      update public.trip_journal_entries set writing_draft=jsonb_build_object('id',p_request,'text',p_text,'kind',job.writing_source)
        where id=p_entry;
      result := 'done';
    end if;
  end if;
  update public.trip_journal_transcription_jobs set status=result where id=p_request;
  return result;
end;
$$;

revoke all on function public.trip_journal_ai_quota_v1(uuid),
  public.trip_journal_writing_v1(uuid,uuid,uuid,uuid,text,uuid,uuid,text,text,timestamptz,boolean,uuid,uuid,text),
  public.finish_trip_journal_writing_v1(uuid,uuid,uuid,uuid,text) from public,anon,authenticated;
grant execute on function public.trip_journal_ai_quota_v1(uuid),
  public.trip_journal_writing_v1(uuid,uuid,uuid,uuid,text,uuid,uuid,text,text,timestamptz,boolean,uuid,uuid,text),
  public.finish_trip_journal_writing_v1(uuid,uuid,uuid,uuid,text) to service_role;
