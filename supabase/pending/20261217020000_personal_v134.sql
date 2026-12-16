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
commit;
