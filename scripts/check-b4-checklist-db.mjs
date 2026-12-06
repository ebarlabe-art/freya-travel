import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';

const {PGlite}=await import(pathToFileURL(process.env.PGLITE_MODULE).href);
const db=await PGlite.create();
try{
  await db.exec(`
    create role anon;
    create role authenticated;
    create schema auth;
    create function auth.uid() returns uuid language sql stable as $$
      select current_setting('request.jwt.claim.sub', true)::uuid
    $$;
    create table public.trips (id uuid primary key, experience_key text);
    create table public.trip_members (trip_id uuid, user_id uuid);
    create table public.travel_documents (id uuid primary key);
    create table public.checklist_items (
      id uuid primary key default gen_random_uuid(), trip_id uuid not null references public.trips,
      text text not null, created_by uuid not null, created_at timestamptz not null default now(), done boolean not null default false
    );
    alter table public.checklist_items enable row level security;
    grant usage on schema auth to authenticated;
    grant select on public.trip_members to authenticated;
    grant select, insert, update, delete on public.checklist_items to authenticated;
    create policy trip_members_checklist on public.checklist_items to authenticated
      using (exists(select 1 from public.trip_members m where m.trip_id = checklist_items.trip_id and m.user_id = auth.uid()))
      with check (exists(select 1 from public.trip_members m where m.trip_id = checklist_items.trip_id and m.user_id = auth.uid()));
    insert into public.trips values ('00000000-0000-0000-0000-000000000001',null),
      ('00000000-0000-0000-0000-000000000002','london-2026');
    insert into public.trip_members values
      ('00000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000003'),
      ('00000000-0000-0000-0000-000000000002','00000000-0000-0000-0000-000000000003');
  `);
  const migration=name=>readFile(new URL('../supabase/migrations/'+name,import.meta.url),'utf8');
  await db.exec(await migration('20260904151039_generic_trip_universal_checklist.sql'));
  const generic='00000000-0000-0000-0000-000000000001',london='00000000-0000-0000-0000-000000000002';
  const member='00000000-0000-0000-0000-000000000003',outsider='00000000-0000-0000-0000-000000000004';
  await db.query(`insert into public.checklist_items(trip_id,text,done,created_by,category,template_key,dismissed)
    values ($1,'Legacy',true,$3,null,null,false),
           ($1,'Plantilla anterior',true,$3,'transport','universal-transport-review-bookings',true),
           ($2,'Reservar el pàrquing de l’aeroport',true,$3,'car',null,false),
           ($2,'Preparar menjar i aigua per als dos gats',true,$3,'cats',null,true)`,[generic,london,member]);
  const policies="select * from pg_policies where schemaname='public' and tablename='checklist_items'";
  const before=await db.query(policies);
  const history=await db.query('select * from public.checklist_items order by id');
  await db.exec(await migration('20261206154921_b4_checklist_phases.sql'));
  assert.deepEqual((await db.query(policies)).rows,before.rows);
  assert.deepEqual((await db.query('select * from public.checklist_items order by id')).rows,history.rows.map(row=>({...row,phase:'outbound'})));
  await db.exec('set role authenticated');
  const authenticate=id=>db.query("select set_config('request.jwt.claim.sub',$1,false)",[id]);
  await authenticate(member);
  for(const trip of [generic,london]){
    const seed=async()=> (await db.query('select public.initialize_generic_trip_checklist($1) as inserted',[trip])).rows[0].inserted;
    assert.equal(await seed(),4);
    assert.equal(await seed(),0);
    const tasks=await db.query("select text from public.checklist_items where trip_id=$1 and phase='outbound'",[trip]);
    assert.equal(tasks.rows.length,6,'Keep both old rows and add four basic templates');
    assert.equal(tasks.rows.filter(row=>/gats/.test(row.text)).length,trip===london?1:0);
  }
  await db.query("update public.checklist_items set dismissed=true where trip_id=$1 and template_key='universal-documents-save-copies'",[london]);
  assert.equal((await db.query('select public.initialize_generic_trip_checklist($1) as inserted',[london])).rows[0].inserted,0);
  assert.equal((await db.query("select dismissed from public.checklist_items where trip_id=$1 and template_key='universal-documents-save-copies'",[london])).rows[0].dismissed,true);
  const addReturn=(text,dismissed)=>db.query(`
    insert into public.checklist_items(trip_id,text,created_by,phase,template_key,dismissed)
    values($1,$2,$3,'return','return-pack',$4) on conflict(trip_id,template_key) do nothing
  `,[generic,text,member,dismissed]);
  await addReturn('Discarded suggestion',true);
  await addReturn('New attempt',false);
  assert.deepEqual((await db.query("select text, dismissed from public.checklist_items where phase='return'")).rows,[{text:'Discarded suggestion',dismissed:true}]);
  await assert.rejects(db.query("insert into public.checklist_items(trip_id,text,created_by,phase) values($1,'Invalid',$2,'other')",[generic,member]),{code:'23514'});
  await authenticate(outsider);
  assert.deepEqual((await db.query('select id from public.checklist_items')).rows,[]);
  assert.deepEqual((await db.query('update public.checklist_items set done=false returning id')).rows,[]);
  await assert.rejects(db.query('select public.initialize_generic_trip_checklist($1)',[london]),{code:'42501'});
  await assert.rejects(addReturn('Outsider',false),{code:'42501'});
  console.log('B4 database: migration, historical completion, membership, template uniqueness and tombstones passed');
}finally{
  await db.close();
}
