-- PROPOSTA. Aplicar només després de l'autorització, amb pujades i cues aturades.
-- Cap adjudicació de titularitat. Cap escriptura a les fitxes o als objectes.
begin;
set local lock_timeout = '5s';
lock table public.travel_documents, public.travel_parking in share row exclusive mode;
lock table storage.objects in share mode;
create schema document_guard;
revoke all on schema document_guard from public, anon, authenticated;
create table document_guard.quarantine (path text primary key);
revoke all on document_guard.quarantine from public, anon, authenticated;
alter table document_guard.quarantine enable row level security;

-- Llista positiva dels contractes del client. Un àlies antic desconegut queda tancat.
create function document_guard.ordinary(t uuid, c text, p text, label text, filename text)
returns boolean language sql immutable set search_path = '' as $$
 select coalesce(
   lower(btrim(c)) in ('entrada','vol','hotel','cotxe','excursió','museu','restaurant','altres','baggage_tag','foto')
   and p ~ ('^'||t::text||'/'||case
     when lower(btrim(c))='foto' then 'photos/([0-9a-f-]{36}/)?[0-9a-f-]{36}[-.]'
     when lower(btrim(c)) in ('vol','baggage_tag') then '([0-9a-f-]{36}-|flight-[0-9a-f-]{36}/(boarding_pass|baggage_tag)/[a-f0-9]{64}-)'
     else '[0-9a-f-]{36}-' end||'[^/]+$')
   and p !~ '[%\\[:cntrl:]]'
   and (coalesce(label,'')||' '||coalesce(filename,'')||' '||p)
       !~* '(^|[^[:alpha:]])(personal|wallet|dni|nie|passport|passaport|pasaporte|passaporto|passeport|identit[[:alpha:]]*|identidad|health|medical[[:alpha:]]*|sanit[aàá]r[[:alpha:]]*|santé|driving licen[cs]e|perm[ií]s[[:alpha:]]* de condu[[:alpha:]]*|patente)([^[:alpha:]]|$)',false);
$$;
revoke all on function document_guard.ordinary(uuid,text,text,text,text) from public;

-- Una sola fitxa sospitosa bloqueja també les altres referències al mateix objecte.
insert into document_guard.quarantine
select distinct file_path from public.travel_documents
where file_path is not null and not document_guard.ordinary(trip_id,category,file_path,title,file_name)
union
select o.name from storage.objects o
where o.bucket_id='trip-documents' and o.name is not null
  and not exists (select from public.travel_documents d where d.file_path=o.name)
  and not exists (select from public.travel_parking p where p.photo_path=o.name
                  and o.name ~ ('^'||p.trip_id::text||'/parking/[0-9]{13}-[^/]+$'));

-- No permetre que finalize_trip_photo retorni una fitxa protegida via SECURITY DEFINER.
-- En cas de coincidència cal revisar la RPC abans de continuar.
do $$
begin
 if exists (select from public.travel_documents d join document_guard.quarantine q
            on q.path=d.file_path where d.category='Foto') then
   raise exception 'Revisió prèvia obligatòria de fotografies i RPC';
 end if;
end $$;

-- La llista persisteix fins i tot si una baixa de viatge esborra la fila en cascada.
create function document_guard.allowed(object_path text) returns boolean
language sql stable security definer set search_path = '' as $$
 select nullif(btrim(object_path),'') is not null and not exists (
   select 1 from document_guard.quarantine where path = object_path
 );
$$;
revoke all on function document_guard.allowed(text) from public;
grant usage on schema document_guard to authenticated, anon;
grant execute on function document_guard.allowed(text),
 document_guard.ordinary(uuid,text,text,text,text) to authenticated, anon;

-- Restrictives en combinació amb totes les polítiques permissives de membres.
create policy personal_metadata_guard on public.travel_documents as restrictive for all to public
using (document_guard.allowed(file_path) and document_guard.ordinary(trip_id,category,file_path,title,file_name))
with check (document_guard.allowed(file_path) and document_guard.ordinary(trip_id,category,file_path,title,file_name));
create policy personal_object_guard on storage.objects as restrictive for all to public
using (bucket_id <> 'trip-documents' or document_guard.allowed(name))
with check (bucket_id <> 'trip-documents' or document_guard.allowed(name));

-- Mateixa transacció que la quarantena. Les RPC SECURITY DEFINER no depenen de RLS.
-- No exposem una nova RPC pública ni retornem quina referència ha fallat.
create function document_guard.check_links(t uuid, ids uuid[]) returns void
language plpgsql security invoker set search_path = '' as $$
begin
 if exists (
   select from unnest(ids) as requested(id)
   where requested.id is not null and not exists (
     select from public.travel_documents d
     where d.trip_id=t and d.id=requested.id
       and document_guard.allowed(d.file_path)
       and document_guard.ordinary(d.trip_id,d.category,d.file_path,d.title,d.file_name)
   )
 ) then
   raise exception 'Document no disponible' using errcode='23503';
 end if;
end $$;
revoke all on function document_guard.check_links(uuid,uuid[]) from public, anon, authenticated;

-- Conserva les signatures, els permisos, la concurrència i els rebuts originals.
-- Només s'admeten els cossos revisats. Qualsevol deriva avorta tota la migració.
do $patch$
declare
 r record;
 fn regprocedure;
 src text;
 ddl text;
 anchor text;
 injection text;
 cost_check constant text := 'perform document_guard.check_links(p_trip_id,array[existing.evidence_document_id]);';
begin
 for r in select * from (values
    ('public.confirm_trip_component_v1(uuid,text,timestamp with time zone,uuid,uuid,uuid,text)', 'af9207dd2a62064526535855bd54dab7',
      'array[p_expected_evidence_document_id,p_evidence_document_id]'),
    ('public.finalize_trip_photo(uuid,uuid,text,text,text,uuid,integer,date,uuid,uuid)', 'e3564107fe8b6ede6ab3f7f04d3a57ab',
      null),
    ('public.set_trip_component_cost_v1(uuid,text,bigint,uuid,numeric,numeric,text,text,timestamp with time zone,jsonb,jsonb,jsonb,uuid)', 'cea1f0f768840271d59344bb06bd87f8',
      'array[p_evidence_document_id]'),
    ('public.set_trip_flight_document_link(uuid,uuid,text,uuid,timestamp with time zone,boolean)', 'dcd3ea5d23f23d6c4b1519087c891b34',
      'array[p_document_id]'),
    ('public.sync_trip_accommodation_voucher(uuid,uuid,timestamp with time zone,uuid,uuid)', '0fe19232645a886a646beb2fb847d4eb',
      'array[p_expected_document_id,p_new_document_id]'),
    ('public.sync_trip_activity_document(uuid,uuid,text,timestamp with time zone,uuid,uuid)', '108a23c7966dc130c25b98ae6910c82d',
      'array[p_expected_document_id,p_new_document_id]'),
    ('public.sync_trip_flight_document(uuid,uuid,text,timestamp with time zone,uuid,uuid)', '54fa9ceced2d0a17983a98593f88cc7c',
      'array[p_expected_document_id,p_new_document_id]'),
    ('public.sync_trip_flight_documents(uuid,uuid,text,timestamp with time zone,uuid[],uuid[])', 'ad8ffb7d7086dca76caa560e88efe665',
      'p_expected_document_ids || p_new_document_ids')
 ) as reviewed(signature,body_hash,arguments_sql)
 loop
   fn := r.signature::regprocedure;
   select p.prosrc, pg_get_functiondef(p.oid) into strict src, ddl
   from pg_proc p where p.oid=fn and p.prosecdef and p.proowner='postgres'::regrole
     and p.prolang=(select oid from pg_language where lanname='plpgsql')
     and md5(p.prosrc)=r.body_hash;

   if r.arguments_sql is null then
     -- Una pujada nova podria reclamar una ruta de foto òrfena ja en quarantena.
     anchor := 'perform pg_advisory_xact_lock(hashtextextended(p_document_id::text,0));';
     injection := $guard$
  if not document_guard.allowed(path)
     or not document_guard.ordinary(p_trip_id,'Foto',path,p_title,p_file_name) then
    raise exception 'Document no disponible' using errcode='23503';
  end if;$guard$;
   else
     anchor := substring(src from 'if not public[.]is_trip_member[(]p_trip_id[)] then[^;]+;[[:space:]]*end if;');
     injection := format(E'\n  perform document_guard.check_links(p_trip_id,%s);',r.arguments_sql);
   end if;
   if anchor is null or array_length(string_to_array(ddl,anchor),1) is distinct from 2 then
     raise exception 'Punt de protecció no identificat a %',fn;
   end if;
   ddl := replace(ddl,anchor,anchor||injection);

   if r.signature like 'public.set_trip_component_cost_v1(%' then
     -- Un reintent retorna el cost actual, que pot tenir una evidència diferent.
     foreach anchor in array array[
       'return jsonb_build_object(''trip_id'',existing.trip_id',
       'if existing.revision <> p_expected_revision then'
     ] loop
       if array_length(string_to_array(ddl,anchor),1) is distinct from
          (case when anchor like 'return %' then 3 else 2 end) then
         raise exception 'Revisar el contracte de costos';
       end if;
       ddl := replace(ddl,anchor,cost_check||E'\n    '||anchor);
     end loop;
   end if;
   execute ddl;
 end loop;
end $patch$;
commit;
