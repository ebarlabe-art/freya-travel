-- C2.4.1: publishing a selected journal excerpt to the shared photo gallery
-- is a separate, explicit action. Journal entries and their private links remain private.
-- Deleting a link, photograph or journal memory cascades the shared excerpt.
alter table public.trip_journal_links
 add constraint trip_journal_links_photo_identity_unique
 unique (id,trip_id,photo_document_id);

create table public.trip_photo_journal_captions(
 link_id uuid primary key,
 trip_id uuid not null,
 photo_document_id uuid not null,
 caption text not null check(length(caption) between 1 and 2000 and length(btrim(caption))>0),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 constraint journal_photo_caption_link_fk
   foreign key(link_id,trip_id,photo_document_id)
   references public.trip_journal_links(id,trip_id,photo_document_id) on delete cascade
);
create index trip_photo_journal_captions_photo_idx
 on public.trip_photo_journal_captions(trip_id,photo_document_id);
alter table public.trip_photo_journal_captions enable row level security;
revoke all on public.trip_photo_journal_captions from public,anon,authenticated;
grant select,insert,update,delete on public.trip_photo_journal_captions to authenticated;

-- Only the explicitly published excerpt is shared with trip participants;
-- the author-only RLS of trip_journal_entries/trip_journal_links is unchanged.
create policy journal_photo_captions_member_read on public.trip_photo_journal_captions
 for select to authenticated using (public.is_trip_member(trip_id));
create policy journal_photo_captions_author_add on public.trip_photo_journal_captions
 for insert to authenticated with check(
  public.is_trip_member(trip_id) and exists(
   select 1 from public.trip_journal_links l
   join public.trip_journal_entries e on e.id=l.entry_id and e.trip_id=l.trip_id
   where l.id=public.trip_photo_journal_captions.link_id and l.trip_id=public.trip_photo_journal_captions.trip_id
    and l.photo_document_id=public.trip_photo_journal_captions.photo_document_id
    and e.author_id=(select auth.uid()) and not e.deleted
  )
 );
create policy journal_photo_captions_author_update on public.trip_photo_journal_captions
 for update to authenticated using(
  public.is_trip_member(trip_id) and exists(
   select 1 from public.trip_journal_links l
   join public.trip_journal_entries e on e.id=l.entry_id and e.trip_id=l.trip_id
   where l.id=public.trip_photo_journal_captions.link_id and l.trip_id=public.trip_photo_journal_captions.trip_id
    and l.photo_document_id=public.trip_photo_journal_captions.photo_document_id
    and e.author_id=(select auth.uid()) and not e.deleted
  )
 ) with check(
  public.is_trip_member(trip_id) and exists(
   select 1 from public.trip_journal_links l
   join public.trip_journal_entries e on e.id=l.entry_id and e.trip_id=l.trip_id
   where l.id=public.trip_photo_journal_captions.link_id and l.trip_id=public.trip_photo_journal_captions.trip_id
    and l.photo_document_id=public.trip_photo_journal_captions.photo_document_id
    and e.author_id=(select auth.uid()) and not e.deleted
  )
 );
create policy journal_photo_captions_author_remove on public.trip_photo_journal_captions
 for delete to authenticated using(
  public.is_trip_member(trip_id) and exists(
   select 1 from public.trip_journal_links l
   join public.trip_journal_entries e on e.id=l.entry_id and e.trip_id=l.trip_id
   where l.id=public.trip_photo_journal_captions.link_id and l.trip_id=public.trip_photo_journal_captions.trip_id
    and l.photo_document_id=public.trip_photo_journal_captions.photo_document_id
    and e.author_id=(select auth.uid()) and not e.deleted
  )
 );
