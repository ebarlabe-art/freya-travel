-- C2.4: explicit, private links from a journal entry to existing trip sources.
-- The journal's local_day already identifies its day: do not copy itinerary data
-- or private booking fields into a memory.
alter table public.trip_journal_entries
  add constraint trip_journal_entries_trip_id_id_unique unique (trip_id,id);

create table public.trip_journal_links (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null,
  entry_id uuid not null,
  photo_document_id uuid,
  activity_id uuid,
  itinerary_item_id uuid,
  created_at timestamptz not null default now(),
  constraint journal_link_exactly_one_source
    check (num_nonnulls(photo_document_id,activity_id,itinerary_item_id) = 1),
  constraint journal_link_entry_trip_fk
    foreign key (trip_id,entry_id) references public.trip_journal_entries(trip_id,id) on delete cascade,
  constraint journal_link_photo_trip_fk
    foreign key (trip_id,photo_document_id) references public.travel_documents(trip_id,id) on delete cascade,
  constraint journal_link_activity_trip_fk
    foreign key (trip_id,activity_id) references public.trip_activities(trip_id,id) on delete cascade,
  constraint journal_link_itinerary_trip_fk
    foreign key (trip_id,itinerary_item_id) references public.trip_itinerary_items(trip_id,id) on delete cascade
);
create index journal_links_by_entry on public.trip_journal_links(entry_id);
create unique index journal_links_photo_unique on public.trip_journal_links(entry_id,photo_document_id)
  where photo_document_id is not null;
create unique index journal_links_activity_unique on public.trip_journal_links(entry_id,activity_id)
  where activity_id is not null;
create unique index journal_links_itinerary_unique on public.trip_journal_links(entry_id,itinerary_item_id)
  where itinerary_item_id is not null;

alter table public.trip_journal_links enable row level security;
revoke all on public.trip_journal_links from public,anon,authenticated;
grant select,insert,delete on public.trip_journal_links to authenticated;

-- Existing journal RLS still enforces the active author's membership. No other
-- trip member can see links or infer a private journal entry's existence.
create policy journal_links_author_select on public.trip_journal_links
  for select to authenticated using (
    exists(select 1 from public.trip_journal_entries e
      where e.id=entry_id and e.trip_id=trip_id
        and e.author_id=(select auth.uid()) and not e.deleted)
  );
create policy journal_links_author_insert on public.trip_journal_links
  for insert to authenticated with check (
    exists(select 1 from public.trip_journal_entries e
      where e.id=entry_id and e.trip_id=trip_id
        and e.author_id=(select auth.uid()) and not e.deleted)
    and (photo_document_id is null or exists(
      select 1 from public.travel_documents d
      where d.id=photo_document_id and d.trip_id=trip_id and d.category='Foto'))
  );
create policy journal_links_author_delete on public.trip_journal_links
  for delete to authenticated using (
    exists(select 1 from public.trip_journal_entries e
      where e.id=entry_id and e.trip_id=trip_id
        and e.author_id=(select auth.uid()) and not e.deleted)
  );

-- Soft deletion of the original journal entry must erase its links, too.
-- BEFORE UPDATE intentionally runs while the author's RLS-visible entry is active.
create function public.clear_deleted_trip_journal_links_v1() returns trigger
language plpgsql security invoker set search_path=''
as $$
begin
  if new.deleted and not old.deleted then
    delete from public.trip_journal_links where entry_id=old.id;
  end if;
  return new;
end;
$$;
revoke all on function public.clear_deleted_trip_journal_links_v1()
  from public,anon,authenticated;
create trigger clear_deleted_trip_journal_links
  before update on public.trip_journal_entries
  for each row execute function public.clear_deleted_trip_journal_links_v1();
