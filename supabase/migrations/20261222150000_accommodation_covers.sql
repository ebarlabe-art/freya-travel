-- ME-08.1 · Proposed only. One bounded, re-encoded preview, never the original.
begin;
create table public.trip_accommodation_covers (
  trip_id uuid not null,
  accommodation_id uuid not null,
  revision uuid not null default gen_random_uuid(),
  preview text not null check (
    octet_length(preview) between 32 and 131072
    and preview ~ '^data:image/jpeg;base64,/9j/[A-Za-z0-9+/]+=*$'
  ),
  primary key (trip_id, accommodation_id),
  foreign key (trip_id, accommodation_id)
    references public.trip_accommodations(trip_id, id) on delete cascade
);
alter table public.trip_accommodation_covers enable row level security;
revoke all on public.trip_accommodation_covers from public, anon, authenticated;
grant select, insert, delete, update (preview,revision)
  on public.trip_accommodation_covers to authenticated;
create policy accommodation_cover_members on public.trip_accommodation_covers
  for all to authenticated
  using (public.is_trip_member(trip_id))
  with check (public.is_trip_member(trip_id));
commit;
