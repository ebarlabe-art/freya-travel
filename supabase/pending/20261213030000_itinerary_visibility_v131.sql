-- Proposal only. Review and apply before publishing the v131 client.
begin;
create table public.trip_itinerary_visibility (
  trip_id uuid not null references public.trips(id) on delete cascade,
  event_key text not null check (event_key ~ '^(manual:[0-9a-f-]{36}|flight:[0-9a-f-]{36}:departure|activity:[0-9a-f-]{36}:start|accommodation:[0-9a-f-]{36}:(check_in|check_out|estimated_departure))$'),
  audience text not null,
  active boolean not null,
  primary key (trip_id, audience, event_key)
);
-- One shared flag per event plus independent private flags. Restoring is an
-- update so filtered Realtime subscriptions also see restorations.
alter table public.trip_itinerary_visibility enable row level security;
revoke all on public.trip_itinerary_visibility from public, anon, authenticated;
grant select, insert, update on public.trip_itinerary_visibility to authenticated;

-- Same editor check as trip_itinerary_items. Never expose another user's flags.
create policy "members manage shared and own agenda visibility"
on public.trip_itinerary_visibility for all to authenticated
using (public.is_trip_member(trip_id) and audience in ('shared', (select auth.uid())::text))
with check (public.is_trip_member(trip_id) and audience in ('shared', (select auth.uid())::text));

do $$
begin
  if exists (select from pg_catalog.pg_publication where pubname='supabase_realtime') then
    alter publication supabase_realtime add table public.trip_itinerary_visibility;
  end if;
end $$;
commit;
