// ME-08.1 — actual migration on isolated PostgreSQL (no production access).
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
if(!process.env.PGLITE_MODULE)throw Error('PGLITE_MODULE required');
const {PGlite}=await import(pathToFileURL(process.env.PGLITE_MODULE).href);
const db=new PGlite();
const id=n=>'13800000-0000-4000-8000-'+String(n).padStart(12,'0');
const owner=id(1),member=id(2),external=id(3),trip=id(4),other=id(5),stay=id(6),otherStay=id(7),r1=id(8),r2=id(9);
const jpeg='data:image/jpeg;base64,/9j/AAAAAAAB',replacement='data:image/jpeg;base64,/9j/AAAAAAAC';
const query=(sql,params=[])=>db.query(sql,params);
const as=async user=>db.exec(`reset role;set "test.user"='${user}';set role authenticated;`);
try{
 await db.exec(`create role anon;create role authenticated;create schema auth;
 create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('test.user',true),'')::uuid$$;
 create table public.trips(id uuid primary key,discarded_at timestamptz);
 create table public.trip_members(trip_id uuid references trips(id),user_id uuid);
 create table public.trip_accommodations(id uuid primary key,trip_id uuid references trips(id),unique(trip_id,id));
 create function public.is_trip_member(p_trip_id uuid) returns boolean language sql stable security definer set search_path to public as $$
 select exists(select 1 from public.trip_members membership join public.trips trip on trip.id=membership.trip_id where membership.trip_id=p_trip_id and membership.user_id=auth.uid() and trip.discarded_at is null)
 $$;
 insert into trips(id) values('${trip}'),('${other}');
 insert into trip_members values('${trip}','${owner}'),('${trip}','${member}'),('${other}','${external}');
 insert into trip_accommodations values('${stay}','${trip}'),('${otherStay}','${other}');`);
 await db.exec(await readFile(new URL('../supabase/migrations/20261222150000_accommodation_covers.sql',import.meta.url),'utf8'));
 assert.equal((await query('select count(*)::int as n from trip_accommodation_covers')).rows[0].n,0,'no backfill');
 await as(owner);
 await query('insert into trip_accommodation_covers(trip_id,accommodation_id,revision,preview) values($1,$2,$3,$4)',[trip,stay,r1,jpeg]);
 await assert.rejects(query('insert into trip_accommodation_covers(trip_id,accommodation_id,preview) values($1,$2,$3)',[trip,otherStay,jpeg]),e=>e.code==='23503');
 await assert.rejects(query('update trip_accommodation_covers set accommodation_id=$1',[otherStay]),e=>e.code==='42501');
 await as(member);
 assert.equal((await query('select preview from trip_accommodation_covers')).rows[0].preview,jpeg);
 assert.equal((await query('update trip_accommodation_covers set preview=$1,revision=$2 where revision=$3 returning revision',[replacement,r2,r1])).rows[0].revision,r2);
 assert.equal((await query('update trip_accommodation_covers set preview=$1 where revision=$2 returning revision',[jpeg,r1])).rows.length,0);
 assert.equal((await query('delete from trip_accommodation_covers where revision=$1 returning revision',[r1])).rows.length,0);
 await assert.rejects(query('update trip_accommodation_covers set preview=$1',[ 'data:image/png;base64,AAAA' ]),e=>e.code==='23514');
 await assert.rejects(query('update trip_accommodation_covers set preview=$1',['data:image/jpeg;base64,/9j/'+'A'.repeat(131072)]),e=>e.code==='23514');
 await as(external);
 assert.equal((await query('select * from trip_accommodation_covers')).rows.length,0);
 assert.equal((await query('update trip_accommodation_covers set preview=$1 returning revision',[jpeg])).rows.length,0);
 assert.equal((await query('delete from trip_accommodation_covers returning revision')).rows.length,0);
 await assert.rejects(query('insert into trip_accommodation_covers(trip_id,accommodation_id,preview) values($1,$2,$3)',[trip,stay,jpeg]),e=>e.code==='42501');
 await db.exec('reset role;set role anon;');await assert.rejects(query('select * from trip_accommodation_covers'),e=>e.code==='42501');
 await as(owner);assert.equal((await query('select preview from trip_accommodation_covers')).rows[0].preview,replacement);
 await db.exec('reset role;');await query('delete from trip_accommodations where id=$1',[stay]);
 assert.equal((await query('select count(*)::int as n from trip_accommodation_covers')).rows[0].n,0,'cascade deletes cover');
 console.log('PASS ME-08.1 actual migration: member sharing, outsider/anon denial, composite FK, size/type checks, stale revision, cascade; isolated synthetic database.');
}finally{await db.close()}
