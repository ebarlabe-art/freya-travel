// Built PWA, synthetic users and isolated network.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {extname,resolve,sep} from 'node:path';
import {pathToFileURL} from 'node:url';

const engine=process.env.BUILDER_ENGINE||'chromium';
const playwright=await import(process.env.PLAYWRIGHT_MODULE?pathToFileURL(process.env.PLAYWRIGHT_MODULE).href:'playwright');
const browser=await playwright[engine].launch({headless:true,...(engine==='chromium'&&process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{})});
const root=resolve('dist');
const mime={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css'};
const server=createServer(async(req,res)=>{
 const path=resolve(root,new URL(req.url,'http://localhost').pathname.replace(/^\/freya-travel\//,'')||'index.html');
 if(!path.startsWith(root+sep)){res.writeHead(404).end();return}
 try{res.setHeader('content-type',mime[extname(path)]||'application/octet-stream');res.end(await readFile(path))}
 catch{res.writeHead(404).end()}
});
await new Promise(ready=>server.listen(0,'127.0.0.1',ready));
const url=`http://127.0.0.1:${server.address().port}/freya-travel/`;
try{
 const ctx=await browser.newContext({viewport:{width:320,height:740},isMobile:true,hasTouch:true,locale:'ca',serviceWorkers:'block'});
 const external=[],errors=[];
 await ctx.route('**/*',route=>{
  if(route.request().url().startsWith(url))return route.continue();
  if(/import-itinerary|import-reservation|openai/.test(route.request().url()))external.push('unexpected egress');
  return route.abort();
 });
 await ctx.routeWebSocket('**/*',socket=>socket.close());
 const page=await ctx.newPage();
 page.setDefaultTimeout(10000);
 page.on('pageerror',e=>errors.push(e.message));
 await page.goto(url);
 await page.locator('#loginCard').waitFor();
 const outgoing=[];
 const track=request=>{if(!request.url().startsWith(url)||request.method()!=='GET')outgoing.push(request.method())};
 page.on('request',track);
 const result=await page.evaluate(async bytes=>{
  const api=await loadTravelBookModule('local-document.mjs');
  const source={kind:'document',document_id:crypto.randomUUID()};
  const file=new File([new Uint8Array(bytes)],'original.pdf',{type:'application/pdf'});
  const proposal=await api.readLocal(file,source);
  const review=await loadTravelBookModule('import-itinerary-review.mjs');
  const {items}=review.createItineraryReview(proposal,{tripId:'trip',userId:'owner',documentId:source.document_id});
  const canvas=document.createElement('canvas');canvas.width=900;canvas.height=170;
  const c=canvas.getContext('2d');c.fillStyle='white';c.fillRect(0,0,900,170);
  c.fillStyle='black';c.font='52px Arial';c.fillText('Flight: BT684',45,90);
  const png=await new Promise(resolve=>canvas.toBlob(resolve));
  const flight=await api.readLocal(png,source,'flight');
  const pdf=await loadTravelBookModule('travel-book-pdf.mjs');
  const mixed=pdf.operationalSummary(['Flight: BT684','Passport: TEST']);
  if(await api.readLocal(mixed,source,'flight').then(()=>true,()=>false))throw Error('mixed PDF accepted');
  return {items:items.map(i=>[i.original.local_date,i.original.start_local_time||'',i.included,i.original.title]),flight:flight.fields.flight_number.value};
 },Array.from(await readFile('scripts/fixtures/aran/original.pdf')));
 const receipt=await page.evaluate(async()=>{
  const before={session,trip};
  try{
   session={user:{id:crypto.randomUUID()}};trip={id:crypto.randomUUID()};
   reservationImportState={target:'flight'};
   const file=new File(['Flight: BT684\nRoute: BCN-RIX\nDate: 2027-01-03'],'flight.txt',{type:'text/plain'});
   await processReservationImportFile(file);
   const box=document.getElementById('shareLocalReceipt');
   const preview=document.getElementById('reservationSummaryPreview')?.textContent;
   const optedIn=box?.checked;
   document.querySelector('[data-import-field="flight_number"]')?.click();
   return [preview,optedIn,box?.disabled];
  }finally{closeReservationImport();session=before.session;trip=before.trip}
 });
 assert.deepEqual(receipt,['flight BT684 BCN-RIX',false,true]);
 page.off('request',track);
 assert.deepEqual(outgoing,[]);
 assert.equal(result.flight,'BT684');
 assert.deepEqual(result.items.map(([d,t,included])=>[d.slice(-2),t,included]),[
  ...Array(3).fill(['06','',true]),...['09:00','10:00','13:30','15:00','17:00'].map(t=>['07',t,true]),
  ...['09:15','10:00','12:00','13:30','15:30'].map(t=>['08',t,true]),
  ['09','',false],['09','',false],['08','',false],['07','',false]
 ]);
 ['Barcelona','Arribada','Sopar','Sortida','Carlac','Les','Canejan','Retorn','Sortida','Varicauba','Ecomusèu','Dinar','Vielha','passejada','tranquil','Salardú','Toran'].forEach((word,i)=>assert.ok(result.items[i][3].includes(word),word));
 console.log('PASS '+engine+' local PDF 17/17 and PNG OCR');
 await page.evaluate(async()=>{
  const journey={id:'13703000-0000-4000-8000-000000000002',name:'Shared',time_zone:'Europe/Riga',start_date:'2030-01-01',end_date:'2030-01-05',owner_id:'b'};
  const people={a:{id:'a',email:'a@example.invalid',user_metadata:{}},b:{id:'b',email:'b@example.invalid',user_metadata:{language:'fr'}}};
  const photos=new Map();
  window.accountFixture={journey,people,reads:[],updates:[],login:id=>renderSession({access_token:'fixture',user:people[id]})};
  db.rpc=async name=>({data:name==='get_my_trips'?[journey]:[]});
  db.from=table=>{
   let owner;
   const q=new Proxy({},{get(_,key){
    if(key==='then')return resolve=>resolve({data:[],error:null});
    return (...args)=>{
     if(table==='account_portraits'){
      if(key==='eq')owner=args[1];
      if(key==='upsert'){
       if(args[0].owner_id!==session.user.id)throw Error('wrong owner');
       photos.set(args[0].owner_id,args[0]);return Promise.resolve({error:null});
      }
      if(key==='maybeSingle'){
       if(owner!==session.user.id)throw Error('wrong account');
       accountFixture.reads.push(owner);
       return Promise.resolve({data:photos.get(owner)||null});
      }
     }
     if(key==='maybeSingle'||key==='single')return Promise.resolve({data:null});
     return q;
    };
   }});return q;
  };
  db.channel=()=>{const q={on:()=>q,subscribe:()=>q,unsubscribe:async()=>{}};return q};
  db.removeChannel=async()=>{};
  db.auth.getSession=async()=>({data:{session}});
  db.auth.updateUser=async attrs=>{
   const user=people[session.user.id];accountFixture.updates.push(Object.keys(attrs));
   if(attrs.data)user.user_metadata=attrs.data;
   return {data:{user}};
  };
  db.auth.signOut=async()=>({error:null});
  await accountFixture.login('a');
 },null);
 const dialog=page.locator('#accountDialog'),open=page.locator('#openAccount');
 await open.tap();
 await dialog.waitFor();
 assert.equal(await dialog.locator('[data-wallet] input,[data-wallet] button').count(),0);
 const png=await page.evaluate(()=>document.createElement('canvas').toDataURL().split(',')[1]);
 await dialog.locator('input[type=file]').setInputFiles({name:'portrait.png',mimeType:'image/png',buffer:Buffer.from(png,'base64')});
 await dialog.locator('img').waitFor();
 await dialog.locator('[name=first]').fill('Alpha');
 await dialog.locator('[name=currency]').selectOption('GBP');
 await dialog.locator('[name=units]').selectOption('imperial');
 await dialog.locator('[name=alerts]').uncheck();
 await dialog.locator('[data-profile] button').tap();
 await page.waitForFunction(()=>document.querySelector('#accountDialog [role=status]').textContent==='Desat');
 assert.equal(await page.evaluate(()=>session.user.user_metadata.vola.currency),'GBP');
 await dialog.locator('[data-wallet] summary').tap();
 await dialog.locator('[data-sample]').selectOption('08');
 assert.match(await dialog.locator('[data-expiry]').innerText(),/abans/);
 assert.equal(await dialog.evaluate(el=>el.scrollWidth<=el.clientWidth),true);
 await page.goBack();
 await dialog.waitFor({state:'hidden'});
 await open.tap();
 assert.equal(await dialog.locator('[name=first]').inputValue(),'Alpha');
 await dialog.locator('img').waitFor();
 await page.evaluate(()=>accountFixture.login('b'));
 await dialog.waitFor({state:'hidden'});
 assert.equal(await dialog.innerHTML(),'');
 await open.tap();
 assert.equal(await dialog.locator('h2').innerText(),'Mon compte');
 assert.equal(await dialog.locator('img').getAttribute('src'),null);
 assert.equal(await dialog.locator('[name=first]').inputValue(),'');
 assert.notEqual(await dialog.locator('[name=currency]').inputValue(),'GBP');
 assert.equal(await dialog.locator('[name=units]').inputValue(),'metric');
 assert.equal(await dialog.locator('[name=alerts]').isChecked(),true);
 assert.deepEqual(await page.evaluate(()=>accountFixture.reads),['a','a','b']);
 await dialog.locator('details:not([data-wallet]) summary').tap();
 await dialog.locator('[name=email]').fill('change@example.invalid');
 await dialog.locator('[data-email] button').tap();
 await dialog.locator('[name=secret]').fill('synthetic-123');
 await dialog.locator('[name=repeat]').fill('synthetic-123');
 await dialog.locator('[data-password] button').tap();
 assert.deepEqual(await page.evaluate(()=>accountFixture.updates),[['data'],['email'],['password']]);
 await page.evaluate(async()=>{
  for(const name of ['import-itinerary','import-reservation']){
   const {error}=await db.functions.invoke(name,{body:{file:{name:'holiday.jpg'},consent:true}});
   if(error?.context?.status!==403)throw Error('unblocked file');
  }
 });
 await dialog.locator('[data-logout]').tap();
 await page.locator('#loginCard').waitFor();
 assert.equal(await dialog.innerHTML(),'');
 assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
 console.log('PASS '+engine+' account changes, isolated trip members, wallet preview and blocked file transfers');
}finally{await browser.close();await new Promise(resolve=>server.close(resolve))}
