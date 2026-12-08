begin;

-- A resolved place may still have no verified time zone.
alter table public.trip_stops alter column time_zone drop not null;

-- A planned accommodation from a proposal may not yet have a precise location.
-- A clock time or confirmed booking still requires a verified zone.
alter table public.trip_accommodations alter column time_zone drop not null;
alter table public.trip_accommodations add constraint trip_accommodations_scheduled_zone_check
  check (time_zone is not null or (reservation_status <> 'confirmed' and check_in_at is null and check_out_at is null));

create or replace function public.create_trip_v2(
  p_name text,
  p_start_date date,
  p_end_date date,
  p_time_zone text
)
returns table (
  id uuid,
  name text,
  invite_code text,
  owner_id uuid,
  start_date date,
  end_date date,
  time_zone text,
  experience_key text
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  authenticated_user_id uuid := auth.uid();
  normalized_name text := btrim(p_name);
  normalized_time_zone text := btrim(p_time_zone);
  created_trip public.trips%rowtype;
begin
  if authenticated_user_id is null then
    raise exception 'Cal iniciar sessió';
  end if;

  if normalized_name is null or char_length(normalized_name) not between 1 and 100 then
    raise exception 'El nom del viatge ha de tenir entre 1 i 100 caràcters';
  end if;

  if p_start_date is null or p_end_date is null then
    raise exception 'Les dates d’inici i fi són obligatòries';
  end if;

  if p_end_date < p_start_date then
    raise exception 'La data de fi no pot ser anterior a la data d’inici';
  end if;

  if normalized_time_zone is not null
     and not exists (
       select 1
       from pg_catalog.pg_timezone_names as timezone_record
       where timezone_record.name = normalized_time_zone
     ) then
    raise exception 'La zona horària no és una zona IANA vàlida';
  end if;

  insert into public.trips (
    name,
    owner_id,
    start_date,
    end_date,
    time_zone
  )
  values (
    normalized_name,
    authenticated_user_id,
    p_start_date,
    p_end_date,
    normalized_time_zone
  )
  returning * into created_trip;

  insert into public.trip_members (trip_id, user_id)
  values (created_trip.id, authenticated_user_id);

  perform public.initialize_generic_trip_checklist(created_trip.id);

  return query
  select
    created_trip.id,
    created_trip.name,
    created_trip.invite_code,
    created_trip.owner_id,
    created_trip.start_date,
    created_trip.end_date,
    created_trip.time_zone,
    created_trip.experience_key;
end;
$$;

create or replace function public.create_trip_with_stops_v1(p_name text,p_start_date date,p_end_date date,p_stops jsonb)
returns table (id uuid,name text,invite_code text,owner_id uuid,start_date date,end_date date,time_zone text,experience_key text)
language plpgsql security definer set search_path='' as $$
declare
  authenticated_user_id uuid := auth.uid();
  stop_count integer; stop_row jsonb; stop_index integer := 0;
  stop_name text; stop_label text; stop_timezone text; stop_provider text; stop_provider_place_id text;
  stop_admin text; stop_country text; stop_lat double precision; stop_lon double precision;
  first_timezone text; created_trip record;
begin
  if authenticated_user_id is null then raise exception 'Cal iniciar sessió' using errcode='42501'; end if;
  if p_stops is null or jsonb_typeof(p_stops)<>'array' then raise exception 'Cal indicar almenys una destinació'; end if;
  stop_count:=jsonb_array_length(p_stops);
  if stop_count not between 1 and 20 then raise exception 'El viatge ha de tenir entre 1 i 20 destinacions'; end if;
  for stop_row in select value from jsonb_array_elements(p_stops) loop
    stop_index:=stop_index+1;
    if jsonb_typeof(stop_row)<>'object' then raise exception 'Destinació no vàlida'; end if;
    stop_label:=btrim(stop_row->>'label'); stop_name:=btrim(stop_row->>'canonical_name');
    stop_timezone:=btrim(stop_row->>'time_zone'); stop_provider:=btrim(stop_row->>'provider');
    stop_provider_place_id:=btrim(stop_row->>'provider_place_id'); stop_admin:=nullif(btrim(stop_row->>'administrative_area'),'');
    stop_country:=nullif(upper(btrim(stop_row->>'country_code')),'');
    begin stop_lat:=(stop_row->>'latitude')::double precision; stop_lon:=(stop_row->>'longitude')::double precision;
    exception when others then raise exception 'Coordenades de destinació no vàlides'; end;
    if stop_label is null or char_length(stop_label) not between 1 and 120
       or stop_name is null or char_length(stop_name) not between 1 and 500
       or stop_provider is distinct from 'geoapify'
       or stop_provider_place_id is null or char_length(stop_provider_place_id) not between 1 and 500
       or stop_lat is null or stop_lat not between -90 and 90
       or stop_lon is null or stop_lon not between -180 and 180
       or (stop_country is not null and stop_country !~ '^[A-Z]{2}$')
       or (stop_timezone is not null and not exists(
         select 1 from pg_catalog.pg_timezone_names z where z.name=stop_timezone))
    then raise exception 'Destinació no vàlida o zona horària no verificable'; end if;
    if stop_index=1 then first_timezone:=stop_timezone; end if;
  end loop;
  select * into created_trip from public.create_trip_v2(p_name,p_start_date,p_end_date,first_timezone);
  stop_index:=0;
  for stop_row in select value from jsonb_array_elements(p_stops) loop
    stop_index:=stop_index+1;
    insert into public.trip_stops(trip_id,position,label,canonical_name,administrative_area,country_code,latitude,longitude,time_zone,provider,provider_place_id)
    values (created_trip.id,stop_index,btrim(stop_row->>'label'),btrim(stop_row->>'canonical_name'),
      nullif(btrim(stop_row->>'administrative_area'),''),nullif(upper(btrim(stop_row->>'country_code')),''),
      (stop_row->>'latitude')::double precision,(stop_row->>'longitude')::double precision,
      btrim(stop_row->>'time_zone'),btrim(stop_row->>'provider'),btrim(stop_row->>'provider_place_id'));
  end loop;
  return query select created_trip.id,created_trip.name,created_trip.invite_code,created_trip.owner_id,
    created_trip.start_date,created_trip.end_date,created_trip.time_zone,created_trip.experience_key;
end; $$;

create or replace function public.enforce_trip_accommodation_integrity()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  -- Allow only recursive FK ON DELETE SET NULL audit cleanups to pass
  -- without a user JWT. Direct client updates enter at trigger depth 1.
  if tg_op = 'UPDATE' and pg_trigger_depth() > 1 then
    return new;
  end if;

  if auth.uid() is null then
    raise exception 'Cal iniciar sessio'
      using errcode = '42501';
  end if;

  if new.time_zone is not null and not exists (
    select 1
    from pg_catalog.pg_timezone_names as timezone_record
    where timezone_record.name = new.time_zone
  ) then
    raise exception 'La zona horaria no es una zona IANA valida'
      using errcode = '22023';
  end if;

  if tg_op = 'INSERT' then
    new.updated_by := null;
    new.created_at := statement_timestamp();
    new.updated_at := new.created_at;
  else
    if new.id is distinct from old.id
       or new.trip_id is distinct from old.trip_id
       or new.created_by is distinct from old.created_by
       or new.created_at is distinct from old.created_at then
      raise exception 'No es poden modificar els camps immutables de l allotjament'
        using errcode = '42501';
    end if;

    new.updated_by := auth.uid();
    new.updated_at := statement_timestamp();
  end if;

  return new;
end;
$$;

create or replace function public.formalize_trip_proposal_legacy_v1(p_brief_id uuid,p_expected_brief_revision bigint,p_proposal_id uuid,p_expected_generation_id uuid,p_expected_snapshot_hash text,p_operation_id uuid,p_details jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid();b public.trip_briefs;p public.trip_proposals;g public.proposal_generations;h public.trip_proposal_handoffs;r public.trip_handoff_operations;req jsonb;components jsonb;c jsonb;choice jsonb;target uuid;t uuid;outcome jsonb;tz text;d1 date;d2 date;
begin
 if actor is null then raise exception 'Authentication required' using errcode='42501';end if;
 if p_operation_id is null or p_brief_id is null or p_proposal_id is null or p_expected_generation_id is null or p_expected_brief_revision is null or p_expected_brief_revision<1 or p_expected_snapshot_hash is null or p_expected_snapshot_hash!~'^[0-9a-f]{64}$' then raise exception 'Invalid request' using errcode='22023';end if;
 if not coalesce(extensions.jsonb_matches_schema('{"type":"object","additionalProperties":false,"required":["name","time_zone","start_date","end_date","acknowledge_unresolved","components"],"properties":{"name":{"type":"string","minLength":1,"maxLength":100},"time_zone":{"type":["string","null"],"minLength":1,"maxLength":100},"start_date":{"type":["string","null"],"pattern":"^20[0-9]{2}-[0-9]{2}-[0-9]{2}$"},"end_date":{"type":["string","null"],"pattern":"^20[0-9]{2}-[0-9]{2}-[0-9]{2}$"},"acknowledge_unresolved":{"type":"boolean"},"components":{"type":"object","maxProperties":40,"additionalProperties":{"type":"object","additionalProperties":false,"required":["target","time_zone"],"properties":{"target":{"enum":["accommodation","flight","activity","transport"]},"time_zone":{"type":["string","null"],"maxLength":100}}}}}}'::json,p_details),false) then raise exception 'Invalid details' using errcode='22023';end if;
 req=jsonb_build_object('brief_id',p_brief_id,'revision',p_expected_brief_revision,'proposal_id',p_proposal_id,'generation_id',p_expected_generation_id,'snapshot_hash',p_expected_snapshot_hash,'details',p_details);
 if octet_length(req::text)>65536 then raise exception 'Request too large' using errcode='22023';end if;
 perform pg_advisory_xact_lock(hashtextextended('handoff:'||actor::text||':'||p_operation_id::text,0));
 select * into r from public.trip_handoff_operations where owner_id=actor and operation_id=p_operation_id;
 if found then
  if r.request is distinct from req then raise exception 'Operation reused' using errcode='22023';end if;
  select * into h from public.trip_proposal_handoffs where id=r.handoff_id;
  return public.get_trip_handoff_v1(h.brief_id)||'{"replayed":true}'::jsonb;
 end if;
 select * into b from public.trip_briefs where id=p_brief_id and owner_id=actor for update;
 if not found then raise exception 'Brief unavailable' using errcode='42501';end if;
 select * into h from public.trip_proposal_handoffs where brief_id=b.id;
 if found then
  if h.request is distinct from req then raise exception 'Brief already formalized with another request' using errcode='40001';end if;
  if b.trip_id is distinct from h.trip_id or (select count(*) from public.trip_proposal_component_links where handoff_id=h.id)<>(select jsonb_array_length(document#>'{candidate,components}') from public.trip_proposals where id=h.proposal_id) then raise exception 'Incomplete handoff' using errcode='23514';end if;
  insert into public.trip_handoff_operations values(actor,p_operation_id,h.id,req,clock_timestamp());return public.get_trip_handoff_v1(b.id);
 end if;
 if b.trip_id is not null then raise exception 'Missing handoff' using errcode='23514';end if;
 if b.revision<>p_expected_brief_revision then raise exception 'Brief revision conflict' using errcode='40001';end if;
 select * into p from public.trip_proposals where id=p_proposal_id;
 select * into g from public.proposal_generations where id=p.generation_id and owner_id=actor and brief_id=b.id;
 if not found then raise exception 'Proposal unavailable' using errcode='42501';end if;
 if g.id<>p_expected_generation_id or g.brief_revision<>b.revision or g.snapshot_hash<>p_expected_snapshot_hash or g.status<>'completed' then raise exception 'Proposal snapshot conflict' using errcode='40001';end if;
 if exists(select 1 from jsonb_array_elements(p.document->'evaluations') e where e->>'strength'='hard' and e->>'state'='violated') then raise exception 'Hard violation' using errcode='22023';end if;
 if exists(select 1 from jsonb_array_elements(p.document->'evaluations') e where e->>'strength'='hard' and e->>'state'='unresolved') and not (p_details->>'acknowledge_unresolved')::boolean then raise exception 'Unresolved essentials require acknowledgement' using errcode='22023';end if;
 if btrim(p_details->>'name')='' then raise exception 'Name required' using errcode='22023';end if;
 tz=p_details->>'time_zone';if tz is not null and not exists(select 1 from pg_timezone_names where name=tz) then raise exception 'Explicit IANA timezone required' using errcode='22023';end if;
 d1=(p_details->>'start_date')::date;d2=(p_details->>'end_date')::date;
 if (d1 is null)<>(d2 is null) or d2<d1 then raise exception 'Invalid date pair' using errcode='22023';end if;
 components=p.document#>'{candidate,components}';
 if (select count(*) from jsonb_each(p_details->'components'))<>jsonb_array_length(components) then raise exception 'Exact component coverage required' using errcode='22023';end if;
 for c in select value from jsonb_array_elements(components) loop
  choice=p_details->'components'->(c->>'id');
  if choice is null or not ((c->>'kind'='accommodation' and choice->>'target'='accommodation') or (c->>'kind'='experience' and choice->>'target'='activity') or (c->>'kind'='transport' and choice->>'target' in ('flight','transport'))) then raise exception 'Explicit component classification required' using errcode='22023';end if;
  if c->>'kind'='accommodation' then
   if choice->>'time_zone' is not null and not exists(select 1 from pg_timezone_names where name=choice->>'time_zone') then raise exception 'Accommodation timezone required' using errcode='22023';end if;
  elsif choice->>'time_zone' is not null then raise exception 'No inferred scheduling timezone' using errcode='22023';end if;
 end loop;
 insert into public.trips(name,owner_id,start_date,end_date,time_zone) values(btrim(p_details->>'name'),actor,d1,d2,tz) returning id into t;
 insert into public.trip_members(trip_id,user_id) values(t,actor);
 insert into public.trip_proposal_handoffs(owner_id,brief_id,brief_revision,proposal_id,trip_id,snapshot_hash,request) values(actor,b.id,b.revision,p.id,t,g.snapshot_hash,req) returning * into h;
 for c in select value from jsonb_array_elements(components) loop
  choice=p_details->'components'->(c->>'id');
  if choice->>'target'='accommodation' then
   insert into public.trip_accommodations(trip_id,accommodation_type,name,time_zone,reservation_status,notes,created_by) values(t,'other','Allotjament per concretar',choice->>'time_zone','planning',c->>'description',actor) returning id into target;
   insert into public.trip_proposal_component_links(handoff_id,trip_id,component_id,accommodation_id) values(h.id,t,c->>'id',target);
  elsif choice->>'target'='flight' then
   insert into public.trip_flights(trip_id,flight_status,notes,created_by) values(t,'planning',c->>'description',actor) returning id into target;
   insert into public.trip_proposal_component_links(handoff_id,trip_id,component_id,flight_id) values(h.id,t,c->>'id',target);
  else
   insert into public.trip_activities(trip_id,title,activity_type,reservation_status,notes,created_by) values(t,case when choice->>'target'='transport' then 'Transport per concretar' else 'Activitat per concretar' end,case when choice->>'target'='transport' then 'transport' else 'other' end,'planning',c->>'description',actor) returning id into target;
   insert into public.trip_proposal_component_links(handoff_id,trip_id,component_id,activity_id) values(h.id,t,c->>'id',target);
  end if;
 end loop;
 update public.trip_briefs set trip_id=t,revision=revision+1,updated_at=clock_timestamp() where id=b.id;
 insert into public.trip_handoff_operations values(actor,p_operation_id,h.id,req,clock_timestamp());
 outcome=public.get_trip_handoff_v1(b.id);return outcome||'{"already_formalized":false}'::jsonb;
end $$;

create or replace function public.formalize_trip_proposal_v2(p_brief_id uuid,p_expected_brief_revision bigint,p_proposal_id uuid,p_expected_generation_id uuid,p_expected_snapshot_hash text,p_operation_id uuid,p_details jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid();req jsonb;receipt place_private.handoff_receipts;p public.trip_proposals;g public.proposal_generations;b public.trip_briefs;bind public.place_bindings;v public.place_versions;entry record;c jsonb;leg jsonb;refs jsonb:=p_details->'bindings';versions jsonb:='{}';choices jsonb:='{}';choice jsonb;zone text;main text:=p_details->>'principal_stop_id';legacy jsonb;result jsonb;h uuid;old jsonb;link public.trip_proposal_component_links;own boolean;begin
 if actor is null then raise exception 'Authentication required' using errcode='42501';end if;
 if p_operation_id is null or jsonb_typeof(p_details)<>'object' or octet_length(p_details::text)>65536 or jsonb_typeof(refs)<>'object' or jsonb_typeof(p_details->'components')<>'object' or exists(select 1 from jsonb_object_keys(p_details) k where k not in ('name','start_date','end_date','acknowledge_unresolved','components','bindings','principal_stop_id')) then raise exception 'Invalid details' using errcode='22023';end if;
 req=jsonb_build_object('brief',p_brief_id,'revision',p_expected_brief_revision,'proposal',p_proposal_id,'generation',p_expected_generation_id,'hash',p_expected_snapshot_hash,'details',p_details);
 perform pg_advisory_xact_lock(hashtextextended('geo-handoff:'||actor||p_operation_id,0));
 select * into receipt from place_private.handoff_receipts where owner_id=actor and operation_id=p_operation_id;
 if found then if receipt.request<>req then raise exception 'Operation reused' using errcode='22023';end if;return receipt.result||'{"replayed":true}'::jsonb;end if;
 select * into b from public.trip_briefs where id=p_brief_id and owner_id=actor for update;
 if b.id is null then raise exception 'Unavailable' using errcode='42501';end if;
 select x.* into p from public.trip_proposals x join public.proposal_generations y on y.id=x.generation_id where x.id=p_proposal_id and y.brief_id=b.id and y.owner_id=actor;
 if p.id is null then raise exception 'Unavailable' using errcode='42501';end if;
 select * into g from public.proposal_generations where id=p.generation_id;
 if g.id<>p_expected_generation_id or g.brief_revision<>p_expected_brief_revision or g.snapshot_hash<>p_expected_snapshot_hash then raise exception 'Snapshot changed' using errcode='40001';end if;
 select x.handoff_id into h from public.trip_place_snapshots x join public.trip_proposal_handoffs y on y.id=x.handoff_id where y.brief_id=b.id;
 if h is not null then
 select hr.request into old from place_private.handoff_receipts hr where hr.result->>'handoff_id'=h::text limit 1;
 if old<>req then raise exception 'Formalization changed' using errcode='40001';end if;
 result=public.get_trip_handoff_v1(b.id);insert into place_private.handoff_receipts values(actor,p_operation_id,req,result);return result;
 end if;
 if b.revision<>p_expected_brief_revision or b.trip_id is not null then raise exception 'Brief changed' using errcode='40001';end if;
 if not exists(select 1 from jsonb_array_elements(p.document#>'{candidate,route,stops}') s where s->>'id'=main) then raise exception 'Select principal base' using errcode='22023';end if;
 for entry in select * from jsonb_each_text(refs) loop
 select * into bind from public.place_bindings where id=entry.value::uuid and owner_id=actor and proposal_id=p.id and brief_id=b.id and subject_key=entry.key and state='resolved';
 if bind.id is null or exists(select 1 from public.place_bindings x where x.owner_id=actor and x.proposal_id=p.id and x.subject_key=entry.key and x.revision>bind.revision) then raise exception 'Binding unavailable or stale' using errcode='40001';end if;
 select * into v from public.place_versions where id=bind.place_version_id;
 if bind.created_at<now()-make_interval(days=>(select fresh_days from place_private.settings)) then raise exception 'Location needs verification' using errcode='22023';end if;
 versions=versions||jsonb_build_object(entry.key,to_jsonb(v));
 end loop;
 for c in select * from jsonb_array_elements(p.document#>'{candidate,route,stops}') loop
 if not versions ? (c->>'id') then raise exception 'Resolve every base' using errcode='22023';end if;
 end loop;
 for c in select * from jsonb_array_elements(p.document#>'{candidate,components}') loop
 choice=p_details#>array['components',c->>'id'];
 if choice is null or exists(select 1 from jsonb_object_keys(choice) k where k<>'target') then raise exception 'Invalid component choice' using errcode='22023';end if;
 zone=case when versions ? (c->>'id') then versions#>>array[c->>'id','timezone']
 else versions#>>array[c->>'subject_id','timezone'] end;
 choices=choices||jsonb_build_object(c->>'id',jsonb_build_object('target',choice->>'target','time_zone',case when c->>'kind'='accommodation' then zone else null end));
 end loop;
 if (select count(*) from jsonb_object_keys(p_details->'components'))<>jsonb_array_length(p.document#>'{candidate,components}') then raise exception 'Invalid component coverage' using errcode='22023';end if;
 legacy=jsonb_build_object('name',p_details->'name','start_date',p_details->'start_date','end_date',p_details->'end_date','acknowledge_unresolved',p_details->'acknowledge_unresolved','time_zone',versions#>>array[main,'timezone'],'components',choices);
 result=public.formalize_trip_proposal_legacy_v1(p_brief_id,p_expected_brief_revision,p_proposal_id,p_expected_generation_id,p_expected_snapshot_hash,p_operation_id,legacy);
 h=(result->>'handoff_id')::uuid;
 -- Keep the proposal order. The complete route, including repeated stops, remains in the snapshot.
 insert into public.trip_stops(trip_id,position,label,canonical_name,administrative_area,country_code,
   latitude,longitude,time_zone,provider,provider_place_id)
 select (result->>'trip_id')::uuid, route.position::integer, left(place.canonical_name,120), place.canonical_name,
   place.administrative_area, place.country_code, place.latitude, place.longitude, place.timezone,
   place.provider, place.provider_place_id
 from jsonb_array_elements(p.document#>'{candidate,route,stops}') with ordinality as route(stop,position)
 cross join lateral jsonb_populate_record(null::public.place_versions,versions->(route.stop->>'id')) place
 on conflict (trip_id,provider,provider_place_id) do nothing;
 insert into public.trip_place_snapshots values(h,(refs->>main)::uuid,jsonb_build_object('binding_ids',refs,'versions',versions,'principal_stop_id',main));
 for link in select * from public.trip_proposal_component_links where handoff_id=h loop
 select x into c from jsonb_array_elements(p.document#>'{candidate,components}') x where x->>'id'=link.component_id;
 own=versions ? link.component_id;zone=case when versions ? (link.component_id) then versions#>>array[link.component_id,'timezone']
 else versions#>>array[c->>'subject_id','timezone'] end;
 if link.activity_id is not null and c->>'kind'='experience' then update public.trip_activities set time_zone=zone where id=link.activity_id;end if;
 if own and versions#>>array[link.component_id,'coordinate_role']='exact_location' then
 if link.accommodation_id is not null then update public.trip_accommodations set latitude=(versions#>>array[link.component_id,'latitude'])::float8,longitude=(versions#>>array[link.component_id,'longitude'])::float8 where id=link.accommodation_id;
 elsif link.activity_id is not null then update public.trip_activities set latitude=(versions#>>array[link.component_id,'latitude'])::float8,longitude=(versions#>>array[link.component_id,'longitude'])::float8 where id=link.activity_id;end if;
 end if;
 if link.flight_id is not null then
 select x into leg from jsonb_array_elements(p.document#>'{candidate,route,legs}') x where x->>'id'=c->>'subject_id';
 if leg is not null then update public.trip_flights set departure_time_zone=versions#>>array[leg->>'from_stop_id','timezone'],arrival_time_zone=versions#>>array[leg->>'to_stop_id','timezone'] where id=link.flight_id;end if;
 end if;
 end loop;
 insert into place_private.handoff_receipts values(actor,p_operation_id,req,result);return result;
end $$;

commit;
