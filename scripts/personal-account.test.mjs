import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {stripTypeScriptTypes} from 'node:module';
import {accountCopy,expiryStatus,walletTypes,walletFields} from '../domain/personal-account.mjs';

test('calendar comparison includes both travel days without assuming admission',()=>{
 const status=d=>expiryStatus(d,'2028-02-29','2028-03-03');
 assert.deepEqual(['2028-02-28','2028-02-29','2028-03-03','2028-03-04',null,'2027-02-29'].map(status),
  ['before','during','during','after','unknown','unknown']);
 assert.equal(expiryStatus('2028-03-04','2028-03-03','2028-03-01'),'unknown');
 assert.ok(walletFields.includes('copies'));
 assert.equal(Object.keys(walletTypes).length,6);
 const copies=['ca','es','en','fr','it'].map(accountCopy);
 for(const copy of copies)assert.ok(Object.values(copy).every(Boolean));
 assert.equal(new Set(copies.map(c=>c.account)).size,5);
});

test('both production handlers refuse personal and opaque documents before any provider or storage call',async()=>{
 const id='00000000-0000-4000-8000-000000000001',originalFetch=globalThis.fetch,deno=globalThis.Deno;
 const calls=[];let handler,category='Personal';
 globalThis.Deno={env:{get:k=>k==='SUPABASE_URL'?'https://fixture.invalid':'fixture'},serve:fn=>{handler=fn}};
 globalThis.fetch=async input=>{
  const url=new URL(input);
  calls.push(url.pathname);
  if(url.hostname!=='fixture.invalid'||!url.pathname.startsWith('/rest/v1/'))throw Error('egress');
  return Response.json([{id,trip_id:id,category,file_name:'scan.pdf',file_path:id+'/scan.pdf',mime_type:'application/pdf'}]);
 };
 try{
  for(const name of ['import-reservation','import-itinerary']){
   const file=new URL('../supabase/functions/'+name+'/index.ts',import.meta.url);
   const src=(await readFile(file,'utf8')).replace(/from '([.][^']+)'/g,(_,path)=>'from '+JSON.stringify(new URL(path,file).href));
   await import('data:text/javascript;base64,'+Buffer.from(stripTypeScriptTypes(src)).toString('base64'));
   const send=body=>handler(new Request('https://fixture.invalid',{method:'POST',headers:{authorization:'Bearer fixture'},body:JSON.stringify({trip_id:id,document_id:id,...body})}));
   for(category of ['Personal','Health','Altres','Hotel']){
    const response=await send(name==='import-reservation'?{target_type:'flight',consent:true}:{});
    assert.equal(response.status,403);
    assert.deepEqual(await response.json(),{error:'private_document'});
   }
   if(name==='import-itinerary'){
    for(const [mime_type,base64] of [['application/pdf',btoa('%PDF-1.4 synthetic')],['image/jpeg',btoa('\xff\xd8\xff'+ 'opaque image')]]){
     const result=await send({file:{name:'holiday',mime_type,base64}});
     assert.equal(result.status,403);
    }
   }
  }
  assert.ok(calls.every(path=>['/rest/v1/trips','/rest/v1/travel_documents'].includes(path)));
 }finally{globalThis.fetch=originalFetch;globalThis.Deno=deno}
});

test('only byte-complete operational receipts pass, identity is scoped and summaries omit free text',async()=>{
 const api=await import('../domain/local-document.mjs');
 const raw='Flight: BT684\nRoute: BCN-RIX\nDate: 2027-01-03';
 const file=(text,type='text/plain')=>new File([text],'ticket.txt',{type});
 assert.equal(await api.receipt(file(raw)),raw);
 const source={kind:'document',document_id:'test'};
 const proposal=await api.readLocal(file(raw),source,'flight');
 assert.deepEqual(api.summaryLines('flight',proposal.fields),['flight BT684 BCN-RIX']);
 for(const text of [raw+'\nDNI',raw+'\0',raw+'\nHealth',raw+'\n\n','\ufeff'+raw,raw.replace('01-03','02-31')]){
  assert.equal(await api.receipt(file(text)),null);
  await assert.rejects(api.readLocal(file(text),source,'flight'));
 }
 for(const type of ['application/pdf','image/png','image/jpeg'])assert.equal(await api.receipt(file(raw,type)),null);
 const id=await api.scopedId('a','flight',file(raw));
 assert.equal(await api.scopedId('a','flight',file(raw)),id);
 assert.notEqual(await api.scopedId('b','flight',file(raw)),id);
 assert.notEqual(await api.scopedId('a','itinerary',file(raw)),id);
 const row={action:'add',title:'Private name',date:'2027-01-03',values:{start_local_time:'10:00',end_local_time:'hidden',notes:'private'}};
 assert.deepEqual(api.summaryLines('itinerary',[row,{...row,action:'skip'}]),['1   2027-01-03   10:00']);
});

test('Personal quarantine covers metadata and objects independently of uploader',async()=>{
 const sql=await readFile(new URL('../supabase/pending/20261217020000_personal_v134.sql',import.meta.url),'utf8');
 for(const table of ['public.travel_documents','storage.objects']){
  const policy=sql.split('on '+table+' as restrictive for all to public')[1].split(';')[0];
  assert.match(policy,/using .*document_guard.allowed/);
  assert.match(policy,/with check .*document_guard.allowed/);
 }
 assert.match(sql,/select distinct file_path from public.travel_documents/);
 assert.doesNotMatch(sql,/created_by|auth\.uid|delete from|update public|update storage/i);
});

test('Personal protects historical paths including orphans without closing parking or flight photos',async()=>{
 const sql=await readFile(new URL('../supabase/pending/20261217020000_personal_v134.sql',import.meta.url),'utf8');
 assert.match(sql,/from storage.objects o[\s\S]+not exists \(select from public.travel_documents d where d.file_path=o.name\)/);
 assert.match(sql,/not exists \(select from public.travel_parking p where p.photo_path=o.name/);
 assert.match(sql,/boarding_pass\|baggage_tag/);
 assert.match(sql,/on public.travel_documents as restrictive[\s\S]*using \(document_guard.allowed\(file_path\) and document_guard.ordinary[\s\S]*with check \(document_guard.allowed\(file_path\) and document_guard.ordinary/);
 assert.match(sql,/lock table storage.objects in share mode/);
 assert.doesNotMatch(sql,/account_portraits/);
});

test('portrait proposal scopes both row versions to the JWT subject and separates trip privileges',async()=>{
 const sql=await readFile(new URL('../supabase/pending/20261217010000_account_photo_v134.sql',import.meta.url),'utf8');
 assert.match(sql,/owner_id uuid primary key references auth.users\(id\) on delete cascade/);
 assert.match(sql,/enable row level security;/);
 assert.match(sql,/force row level security;/);
 assert.match(sql,/revoke all on public.account_portraits from public, anon, authenticated, service_role;/);
 assert.match(sql,/grant select,insert,update,delete on public.account_portraits to authenticated;/);
 assert.match(sql,/for all to authenticated\s+using \(owner_id=\(select auth.uid\(\)\)\) with check \(owner_id=\(select auth.uid\(\)\)\)/);
 assert.doesNotMatch(sql,/trip_id|is_trip_member|storage.objects|travel_documents|created_by|user_metadata/);
});
