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
