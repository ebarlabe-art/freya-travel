import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
const {PGlite}=await import(pathToFileURL(process.env.PGLITE_MODULE).href);
const db=new PGlite();
const id=n=>'62000000-0000-4000-8000-'+String(n).padStart(12,'0');
const author=id(1),member=id(2),outsider=id(3),trip=id(4),other=id(5);
const photo=id(11),document=id(12),activity=id(13),itinerary=id(14),foreignPhoto=id(15),memory=id(20);
const as=async user=>db.exec("reset role;set \"fixture.user\"='"+user+"';set role authenticated");
const count=async()=>Number((await db.query('select count(*)::int as count from public.trip_journal_links')).rows[0].count);
const link=async col=>db.query('insert into public.trip_journal_links(trip_id,entry_id,'+col+') values ($1,$2,$3) returning id',
  [trip,memory,col==='photo_document_id'?photo:col==='activity_id'?activity:itinerary]);
try{
 await db.exec(`
   create role anon;create role authenticated;create role service_role bypassrls;
   create schema auth;
   create table auth.users(id uuid primary key);
   create table public.trips(id uuid primary key);
   create table public.trip_members(trip_id uuid,user_id uuid);
   create table public.travel_documents(id uuid primary key,trip_id uuid,category text,unique(trip_id,id));
   create table public.trip_activities(id uuid primary key,trip_id uuid,unique(trip_id,id));
   create table public.trip_itinerary_items(id uuid primary key,trip_id uuid,unique(trip_id,id));
   create function auth.uid() returns uuid language sql stable
     as $$ select current_setting('fixture.user',true)::uuid $$;
   create function public.is_trip_member(id uuid) returns boolean language sql stable security definer
     as $$select exists(select 1 from public.trip_members where trip_id=id and user_id=auth.uid())$$;
   grant usage on schema auth to authenticated;
   grant select on public.trips,public.trip_members,public.travel_documents,
     public.trip_activities,public.trip_itinerary_items to authenticated;
   insert into auth.users values ('${author}'),('${member}'),('${outsider}');
   insert into public.trips values ('${trip}'),('${other}');
   insert into public.trip_members values ('${trip}','${author}'),('${trip}','${member}');
   insert into public.travel_documents values ('${photo}','${trip}','Foto'),
     ('${document}','${trip}','Reserva'),('${foreignPhoto}','${other}','Foto');
   insert into public.trip_activities values ('${activity}','${trip}');
   insert into public.trip_itinerary_items values ('${itinerary}','${trip}');
 `);
 await db.exec(await readFile(new URL('../supabase/migrations/20261127130000_trip_journal_v1.sql',import.meta.url),'utf8'));
 await db.exec(await readFile(new URL('../supabase/migrations/20261130141000_trip_journal_links_v1.sql',import.meta.url),'utf8'));
 await db.exec(await readFile(new URL('../supabase/migrations/20261130224500_trip_photo_journal_captions_v1.sql',import.meta.url),'utf8'));
 await as(author);
 const create=await db.query('select save_trip_journal_v1($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) as result',
   [memory,trip,author,id(21),null,'2026-11-27','2026-11-27T12:00:00Z','Record privat',null,null,null,false]);
 assert.equal(create.rows[0].result,id(21));
 const first=(await link('photo_document_id')).rows[0].id;
 await link('activity_id');await link('itinerary_item_id');
 assert.equal((await db.query('select count(*)::int as count from public.trip_photo_journal_captions')).rows[0].count,0,'no automatic publication');
 await db.query('insert into public.trip_photo_journal_captions(link_id,trip_id,photo_document_id,caption) values($1,$2,$3,$4)',
   [first,trip,photo,'Fragment compartit voluntàriament']);
 assert.equal((await db.query('select caption from public.trip_photo_journal_captions')).rows[0].caption,'Fragment compartit voluntàriament');
 assert.equal(await count(),3);
 await assert.rejects(link('photo_document_id'),e=>e.code==='23505');
 await assert.rejects(db.query('insert into public.trip_journal_links(trip_id,entry_id,photo_document_id) values ($1,$2,$3)',
   [trip,memory,document]),e=>e.code==='42501');
 await assert.rejects(db.query('insert into public.trip_journal_links(trip_id,entry_id,photo_document_id) values ($1,$2,$3)',
   [trip,memory,foreignPhoto]),e=>e.code==='23503');
 await assert.rejects(db.query('insert into public.trip_journal_links(trip_id,entry_id,photo_document_id,activity_id) values ($1,$2,$3,$4)',
   [trip,memory,photo,activity]),e=>e.code==='23514');
 await as(member);
 assert.equal(await count(),0,'a trip member cannot read private links');
 assert.equal((await db.query('select count(*)::int as count from public.trip_photo_journal_captions')).rows[0].count,1,
   'a member sees only the explicitly shared caption');
 assert.deepEqual((await db.query('update public.trip_photo_journal_captions set caption=$1 returning link_id',['Atac'])).rows,[],
   'another member cannot change a shared caption');
 await assert.rejects(db.query('insert into public.trip_journal_links(trip_id,entry_id,photo_document_id) values ($1,$2,$3)',
   [trip,memory,photo]),e=>e.code==='42501');
 assert.deepEqual((await db.query('delete from public.trip_journal_links where id=$1 returning id',[first])).rows,[]);
 await as(outsider);assert.equal(await count(),0);
 assert.equal((await db.query('select count(*)::int as count from public.trip_photo_journal_captions')).rows[0].count,0,
   'outsider cannot read published captions');
 await db.exec('reset role');
 await db.query('delete from public.trip_members where trip_id=$1 and user_id=$2',[trip,author]);
 await as(author);assert.equal(await count(),0,'membership removal hides private links');
 assert.equal((await db.query('select count(*)::int as count from public.trip_photo_journal_captions')).rows[0].count,0,
   'membership removal hides published captions');
 await db.exec('reset role');
 await db.query('insert into public.trip_members values($1,$2)',[trip,author]);
 await as(author);assert.equal(await count(),3);
 await db.query('delete from public.trip_journal_links where id=$1',[first]);
 assert.equal((await db.query('select count(*)::int as count from public.trip_photo_journal_captions')).rows[0].count,0,
   'unlink automatically retracts the published caption');
 assert.equal(await count(),2);
 await db.exec('reset role');
 await db.query('delete from public.trip_activities where id=$1',[activity]);
 await as(author);assert.equal(await count(),1,'source deletion cascades links');
 await db.query('select save_trip_journal_v1($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)',
   [memory,trip,author,id(22),id(21),'2026-11-27','2026-11-27T12:00:00Z','',null,null,null,true]);
 assert.equal(await count(),0,'journal tombstone removes links atomically');
 console.log('PASS C2.4.1: private links, explicit shared captions, author-only writes, member-only reads and unlink cascade.');
}finally{await db.close()}
