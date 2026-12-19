-- Proposal only. Small re-encoded avatars, never wallet documents or trip assets.
begin;
create table public.account_portraits (
  owner_id uuid primary key references auth.users(id) on delete cascade,
  jpeg text not null check (length(jpeg) between 4 and 131072 and jpeg ~ '^/9j/[A-Za-z0-9+/]*={0,2}$')
);
alter table public.account_portraits enable row level security;
alter table public.account_portraits force row level security;
revoke all on public.account_portraits from public, anon, authenticated, service_role;
grant select,insert,update,delete on public.account_portraits to authenticated;
create policy "portrait owner only" on public.account_portraits
  for all to authenticated
  using (owner_id=(select auth.uid())) with check (owner_id=(select auth.uid()));
commit;
