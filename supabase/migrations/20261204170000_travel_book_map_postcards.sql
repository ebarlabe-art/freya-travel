create table public.travel_book_map_postcards (
 trip_id uuid not null,
 book_id uuid not null,
 map_day text not null check (map_day in ('all','sense-dia') or map_day ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'),
 image text not null check (length(image) between 32 and 2097152 and left(image,22)='data:image/png;base64,'),
 primary key (trip_id,book_id,map_day),
 foreign key (trip_id,book_id) references public.travel_books(trip_id,id) on delete cascade
);
alter table public.travel_book_map_postcards enable row level security;
revoke all on public.travel_book_map_postcards from public, anon, authenticated;
grant select,insert,update on public.travel_book_map_postcards to authenticated;
create policy postcard_members on public.travel_book_map_postcards for all to authenticated
using (public.is_trip_member(trip_id))
with check (public.is_trip_member(trip_id) and exists(select 1 from public.trips t where t.id=trip_id and t.discarded_at is null and t.experience_key is distinct from 'london-2026'));
