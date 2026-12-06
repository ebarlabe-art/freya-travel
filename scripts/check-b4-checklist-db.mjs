import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';

const {PGlite}=await import(pathToFileURL(process.env.PGLITE_MODULE).href);
const db=await PGlite.create();
try{
  await db.exec(`
    create role anon;
    create role authenticated;
    create role service_role;
    create schema auth;
    create schema app_private;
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
    grant usage on schema app_private to authenticated, service_role;
    grant select on public.trip_members to authenticated;
    grant select, insert, update, delete on public.checklist_items to authenticated;
    create policy trip_members_checklist_read on public.checklist_items for select to authenticated
      using (exists(select 1 from public.trip_members m where m.trip_id = checklist_items.trip_id and m.user_id = auth.uid()));
    create policy trip_members_checklist_insert on public.checklist_items for insert to authenticated
      with check (created_by = auth.uid() and exists(select 1 from public.trip_members m where m.trip_id = checklist_items.trip_id and m.user_id = auth.uid()));
    create policy trip_members_checklist_update on public.checklist_items for update to authenticated
      using (exists(select 1 from public.trip_members m where m.trip_id = checklist_items.trip_id and m.user_id = auth.uid()))
      with check (exists(select 1 from public.trip_members m where m.trip_id = checklist_items.trip_id and m.user_id = auth.uid()));
    insert into public.trips values ('00000000-0000-0000-0000-000000000001',null),
      ('00000000-0000-0000-0000-000000000002','london-2026'),('00000000-0000-0000-0000-000000000005',null);
    insert into public.trip_members values
      ('00000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000003'),
      ('00000000-0000-0000-0000-000000000002','00000000-0000-0000-0000-000000000003'),
      ('00000000-0000-0000-0000-000000000005','00000000-0000-0000-0000-000000000003'),
      ('00000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000006');
  `);
  const migration=name=>readFile(new URL('../supabase/migrations/'+name,import.meta.url),'utf8');
  await db.exec(await migration('20260904151039_generic_trip_universal_checklist.sql'));
  const generic='00000000-0000-0000-0000-000000000001',london='00000000-0000-0000-0000-000000000002';
  const member='00000000-0000-0000-0000-000000000003',outsider='00000000-0000-0000-0000-000000000004';
  const fresh='00000000-0000-0000-0000-000000000005',collaborator='00000000-0000-0000-0000-000000000006';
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

  await authenticate(member);
  await db.query("update public.checklist_items set done=true where trip_id=$1 and template_key='universal-technology-prepare-devices'",[generic]);
  await db.query(`insert into public.checklist_items(trip_id,text,done,created_by,phase,template_key)
    values($1,'Documents personalitzats',true,$2,'return','return-documents')`,[london,member]);
  await db.exec('reset role');
  const beforeReturn=await db.query('select * from public.checklist_items order by id');
  await db.exec(await migration('20261206165120_b4_seed_and_carry_return_tasks.sql'));
  assert.deepEqual((await db.query(policies)).rows,before.rows);
  assert.deepEqual((await db.query('select * from public.checklist_items order by id')).rows,beforeReturn.rows.map(row=>({...row,return_task_text:null})));

  await db.exec('set role authenticated');
  await authenticate(member);
  const seed=async trip=>(await db.query('select public.initialize_generic_trip_checklist($1) as inserted',[trip])).rows[0].inserted;
  const getReturn=async trip=>(await db.query("select template_key,text,done,dismissed from public.checklist_items where trip_id=$1 and phase='return' order by template_key",[trip])).rows;
  assert.equal(await seed(fresh),6);
  assert.equal(await seed(fresh),0);
  assert.deepEqual((await getReturn(fresh)).map(({template_key,done})=>[template_key,done]),[['return-documents',false],['return-pack',false]]);
  assert.equal(await seed(generic),2);
  assert.equal(await seed(generic),0);
  assert.deepEqual((await getReturn(generic)).map(({template_key,done,dismissed})=>[template_key,done,dismissed]),[
    ['return-devices',false,false],['return-documents',false,false],['return-pack',false,true]
  ]);
  assert.equal(await seed(london),1);
  assert.deepEqual((await getReturn(london))[0],{template_key:'return-documents',text:'Documents personalitzats',done:true,dismissed:false});

  const personal=(text,action,done=false)=>db.query(`
    insert into public.checklist_items(trip_id,text,created_by,return_task_text,done)
    values($1,$2,$3,$4,$5) returning id`,[generic,text,member,action,done]);
  const draft=(await personal('Prepara la càmera','Recull la càmera')).rows[0].id;
  const exclusive=(await personal('Sol·licita el visat',null,true)).rows[0].id;
  const key='return-item:'+draft;
  assert.equal((await getReturn(generic)).some(row=>row.template_key===key),false);
  await authenticate(collaborator);
  await db.query('update public.checklist_items set done=true where id=$1',[draft]);
  const carried=(await db.query('select text, done, created_by from public.checklist_items where trip_id=$1 and template_key=$2',[generic,key])).rows[0];
  assert.deepEqual(carried,{text:'Recull la càmera',done:false,created_by:collaborator});
  assert.equal((await getReturn(generic)).some(row=>row.template_key==='return-item:'+exclusive),false);
  await db.query("update public.checklist_items set text='Recull la càmera i la funda', done=true, dismissed=true where trip_id=$1 and template_key=$2",[generic,key]);
  await db.query("update public.checklist_items set return_task_text='Recull la càmera digital' where id=$1",[draft]);
  for(const done of [false,true])await db.query('update public.checklist_items set done=$1 where id=$2',[done,draft]);
  assert.equal(await seed(generic),0);
  assert.deepEqual((await getReturn(generic)).filter(row=>row.template_key===key),[
    {template_key:key,text:'Recull la càmera i la funda',done:true,dismissed:true}
  ]);

  await authenticate(member);
  const alreadyDone=(await personal('Prepara les ulleres',null,true)).rows[0].id;
  await db.query("update public.checklist_items set return_task_text='Recull les ulleres' where id=$1",[alreadyDone]);
  assert.equal((await getReturn(generic)).find(row=>row.template_key==='return-item:'+alreadyDone).done,false);
  await assert.rejects(db.query("insert into public.checklist_items(trip_id,text,created_by,phase,return_task_text) values($1,'Invalid',$2,'return','Action')",[generic,member]),{code:'23514'});
  await authenticate(outsider);
  assert.deepEqual((await db.query('update public.checklist_items set done=true where id=$1 returning id',[draft])).rows,[]);
  console.log('B4 database: two return basics, earlier completions, explicit carry-over, membership, replay and dismissals passed');
}finally{
  await db.close();
}
