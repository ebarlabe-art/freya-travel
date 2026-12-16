-- PROPOSTA. Revisar amb Eva. Cap adjudicació de titularitat ni canvi als originals.
begin;
lock table public.travel_documents in share row exclusive mode;
create schema if not exists document_guard;
revoke all on schema document_guard from public, anon, authenticated;
create table document_guard.quarantine (path text primary key);
revoke all on document_guard.quarantine from public, anon, authenticated;
alter table document_guard.quarantine enable row level security;
insert into document_guard.quarantine
select distinct file_path from public.travel_documents
where lower(btrim(category)) = 'personal' and file_path is not null;

-- La llista persisteix fins i tot si una baixa de viatge esborra la fila en cascada.
create function document_guard.allowed(object_path text) returns boolean
language sql stable security definer set search_path = '' as $$
 select nullif(btrim(object_path),'') is not null and not exists (
   select 1 from document_guard.quarantine where path = object_path
 );
$$;
revoke all on function document_guard.allowed(text) from public;
grant usage on schema document_guard to authenticated, anon;
grant execute on function document_guard.allowed(text) to authenticated, anon;

-- Restrictives en combinació amb totes les polítiques permissives de membres.
create policy personal_metadata_guard on public.travel_documents as restrictive for all to public
using (lower(btrim(category)) <> 'personal' and document_guard.allowed(file_path))
with check (lower(btrim(category)) <> 'personal' and document_guard.allowed(file_path));
create policy personal_object_guard on storage.objects as restrictive for all to public
using (bucket_id <> 'trip-documents' or document_guard.allowed(name))
with check (bucket_id <> 'trip-documents' or document_guard.allowed(name));
commit;
