// C2.4 regression: actual Pages bundle, synthetic sources, real encrypted journal vault.
// Uses the runner's installed Chrome; no apt-get or parallel app infrastructure.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {extname,join,resolve,sep} from 'node:path';
import {pathToFileURL} from 'node:url';
const {chromium}=await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE).href);
const profile=await mkdtemp(join(tmpdir(),'freya-c24-'));
const dist=resolve('dist');
const mime={'.html':'text/html','.mjs':'text/javascript','.js':'text/javascript','.webmanifest':'application/manifest+json'};
const server=createServer(async(req,res)=>{
 const pathname=new URL(req.url,'http://fixture').pathname;
 const file=resolve(dist,decodeURIComponent(pathname.replace(/^\/freya-travel\//,''))||'index.html');
 if(!pathname.startsWith('/freya-travel/')||!file.startsWith(dist+sep)){res.writeHead(404).end();return}
 try{const bytes=await readFile(file);res.writeHead(200,{'Content-Type':mime[extname(file)]||'application/octet-stream'}).end(bytes)}
 catch{res.writeHead(404).end()}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const url='http://127.0.0.1:'+server.address().port+'/freya-travel/';
let browser,context;
try{
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||undefined});
 context=await browser.newContext({viewport:{width:390,height:844}});
 await context.route('https://otueskpksylzvkhldoft.supabase.co/**',route=>route.abort());
 await context.addInitScript(()=>{
  window.journalC24Online=true;
  Object.defineProperty(navigator,'onLine',{get:()=>window.journalC24Online});
  Object.defineProperty(navigator,'language',{get:()=> 'ca-ES'});
 });
 const page=await context.newPage();
 page.setDefaultTimeout(18000);
 const now='2026-11-30T12:00:00Z';
 await page.clock.setFixedTime(new Date(now));
 await page.goto(url);
 await page.locator('#loginCard').waitFor({state:'visible'});
 const user='c24-owner-fixture';
 const tripRow={id:'c24-trip-fixture',name:'Viatge de prova C2.4',time_zone:'Europe/Madrid',
  start_date:'2026-11-29',end_date:'2026-12-01',is_owner:true};
 await page.evaluate(({user,tripRow,now})=>{
  const sources={
   trip_journal_entries:[{id:'memory-c24',trip_id:tripRow.id,author_id:user,local_day:'2026-11-30',
    captured_at:now,body:'Record original intacte',audio_mime:null,duration_ms:null,
    operation_id:'op-c24',deleted:false,transcript_original:null,transcript_edit:null,
    transcript_language:null,transcript_epoch:null,transcript_request_id:null,writing_accepted:null,writing_revision:null}],
   travel_documents:[{id:'photo-c24',trip_id:tripRow.id,title:'839475638294758392475839',category:'Foto',created_at:now,file_path:tripRow.id+'/photos/photo-c24.jpg',mime_type:'image/jpeg'}],
   trip_photo_metadata:[{document_id:'photo-c24',trip_id:tripRow.id,local_date:'2026-11-30'}],
   trip_activities:[{id:'activity-c24',trip_id:tripRow.id,title:'Passeig pel centre',venue_name:'Centre',
     start_at:now,time_zone:'Europe/Madrid'}],
   trip_itinerary_items:[{id:'plan-c24',trip_id:tripRow.id,title:'Mirador',location_name:'Mirador',
     local_date:'2026-11-30',starts_at:null,status:'planning'}],
   trip_journal_links:[],trip_photo_journal_captions:[]
  };
  window.c24Sources=sources;
  let nextLinkId=0;
  const thumbnail='data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="100" height="100"%3E%3Crect width="100" height="100" fill="%239966cc"/%3E%3C/svg%3E';
  db.storage.from=()=>({
    createSignedUrl:async()=>({data:{signedUrl:thumbnail},error:null}),
    createSignedUrls:async paths=>({data:paths.map(path=>({path,signedUrl:thumbnail})),error:null})
  });
  const project=(row,fields)=>{
   if(!row)return row;
   return fields==='*'?{...row}:Object.fromEntries(fields.split(',').map(key=>[key,row[key]]));
  };
  db.from=table=>{
   if(!Object.hasOwn(sources,table))throw Error('Unexpected C2.4 query: '+table);
   let filters=[],operation='read',fields='*',incoming=null;
   const filtered=()=>sources[table].filter(row=>filters.every(([key,value])=>row[key]===value));
   const result=()=>({data:filtered().map(row=>project(row,fields)),error:null});
   const query={
    select(value){fields=value;return query},
    eq(key,value){filters.push([key,value]);return query},
    order(){return query},limit(){return query},
    range(begin,end){const {data}=result();return Promise.resolve({data:data.slice(begin,end+1),error:null})},
    maybeSingle(){const {data}=result();return Promise.resolve({data:data[0]??null,error:null})},
    insert(value){operation='insert';incoming=value;return query},
    upsert(value){operation='upsert';incoming=value;return query},
    delete(){operation='delete';return query},
    single(){
     if(operation==='insert'||operation==='upsert'){
      const old=operation==='upsert'?sources[table].find(row=>row.link_id===incoming.link_id):null;
      const row=old?Object.assign(old,incoming):{...incoming,id:'link-c24-'+(++nextLinkId)};
      if(!old)sources[table].push(row);
      return Promise.resolve({data:project(row,fields),error:null});
     }
     if(operation==='delete'){
      const row=filtered()[0];
      if(!row)return Promise.resolve({data:null,error:{code:'PGRST116'}});
      const index=sources[table].indexOf(row);sources[table].splice(index,1);
      if(table==='trip_journal_links')sources.trip_photo_journal_captions=sources.trip_photo_journal_captions.filter(item=>item.link_id!==row.id);
      return Promise.resolve({data:project(row,fields),error:null});
     }
     const {data}=result();return Promise.resolve({data:data[0]??null,error:null});
    },
    then(resolve,reject){return Promise.resolve(result()).then(resolve,reject)}
   };
   return query;
  };
  session={user:{id:user,email:'c24@example.invalid'},access_token:'fixture-token'};
  trips=[tripRow];trip=tripRow;tripLoadGeneration++;
  offlineReadOnlySession=false;
  if(!rememberOfflineTrips(trips,user))throw Error('Unable to persist synthetic trip');
  hide('auth');show('tripView');updateTripPresentation();setAppView('genericDashboardView');
 },{user,tripRow,now});
 await page.locator('#genericTripToolsSection [data-open="journalView"]').click();
 const card=page.locator('[data-journal-entry="memory-c24"]');
 await card.getByText('Record original intacte').waitFor();
 await card.getByRole('button',{name:'Vincula fotos, llocs o activitats'}).waitFor();
 await card.getByRole('button',{name:'Vincula fotos, llocs o activitats'}).click();
 await card.locator('[data-journal-photo-picker] img').waitFor();
 await card.locator('[data-journal-photo-choice="photo-c24"]').click();
 const select=card.locator('[data-journal-context-select]');
 await card.getByRole('button',{name:'Vincula',exact:true}).click();
 await card.locator('[data-journal-context-links]').getByText(/Foto · 2026-11-30/).waitFor();
 assert.equal(await page.evaluate(()=>c24Sources.trip_journal_links.length),1);
 assert.equal(await page.evaluate(()=>c24Sources.travel_documents.length),1,'source photo must remain');
 await card.getByRole('button',{name:'Vincula fotos, llocs o activitats'}).click();
 await select.selectOption('activity:activity-c24');
 await card.getByRole('button',{name:'Vincula',exact:true}).click();
 await card.locator('[data-journal-context-links]').getByText(/Passeig pel centre/).waitFor();
 assert.equal(await page.evaluate(()=>c24Sources.trip_journal_links.length),2);
 assert.equal(await page.evaluate(()=>c24Sources.trip_activities.length),1,'source activity must remain');
 // An offline session can inspect cached context but may not modify it.
 await page.evaluate(()=>{window.journalC24Online=false;window.dispatchEvent(new Event('offline'))});
 await card.locator('[data-journal-context-links]').getByText(/Foto · 2026-11-30/).waitFor();
 assert.equal(await card.getByRole('button',{name:'Desvincula'}).count(),0);
 await page.evaluate(()=>{window.journalC24Online=true;window.dispatchEvent(new Event('online'))});
 await card.getByRole('button',{name:'Desvincula'}).first().waitFor();
 await card.getByRole('button',{name:'Desvincula'}).first().click();
 await page.waitForFunction(()=>c24Sources.trip_journal_links.length===1);
 await card.locator('[data-journal-context-links]').getByText(/Passeig pel centre/).waitFor();
 assert.equal(await page.evaluate(()=>c24Sources.travel_documents.length),1,'unlink must not delete photo');
 assert.equal(await page.evaluate(()=>c24Sources.trip_journal_entries[0].body),'Record original intacte');
 assert.equal(await page.evaluate(()=>c24Sources.trip_activities.length),1);
 // Encrypted cache persists across closing/reopening the journal.
 await page.getByRole('button',{name:'Torna al viatge'}).click();
 await page.locator('#genericTripToolsSection [data-open="journalView"]').click();
 await card.locator('[data-journal-context-links]').getByText(/Passeig pel centre/).waitFor();
 await page.getByRole('button',{name:'Torna al viatge'}).click();
 await page.evaluate(()=>setAppView('photosView'));
 await page.locator('#photosList [data-photo-open="photo-c24"]').click();
 const panel=page.locator('#photoJournalPanel');
 await panel.getByRole('button',{name:'Vincula el record'}).waitFor();
 assert.equal(await page.evaluate(()=>c24Sources.trip_photo_journal_captions.length),0,'private link must not auto-share');
 await panel.locator('[data-photo-journal-select]').selectOption('memory-c24');
 await panel.getByRole('button',{name:'Vincula el record'}).click();
 await panel.getByRole('button',{name:/Mostra text a l’àlbum/}).waitFor();
 assert.equal(await page.evaluate(()=>c24Sources.trip_photo_journal_captions.length),0,'link remains private');
 await panel.getByRole('button',{name:/Mostra text a l’àlbum/}).click();
 await panel.getByRole('textbox',{name:'Text per compartir a l’àlbum'}).fill('Fragment públic, autoritzat');
 await panel.getByRole('button',{name:'Confirma i mostra a l’àlbum'}).click();
 await page.waitForFunction(()=>c24Sources.trip_photo_journal_captions.length===1);
 await page.locator('[data-photo-journal-caption="photo-c24"]').getByText('Fragment públic, autoritzat').waitFor();
 await panel.getByRole('button',{name:'Amaga el text de l’àlbum'}).click();
 await page.waitForFunction(()=>c24Sources.trip_photo_journal_captions.length===0);
 await panel.getByRole('button',{name:/Mostra text a l’àlbum/}).waitFor();
 await panel.getByRole('button',{name:'Desvincula el record'}).click();
 await page.waitForFunction(()=>c24Sources.trip_journal_links.every(link=>link.photo_document_id!=='photo-c24'));
 assert.equal(await page.evaluate(()=>c24Sources.trip_journal_entries[0].body),'Record original intacte');
 assert.equal(await page.evaluate(()=>c24Sources.travel_documents.length),1);
 console.log('PASS C2.4.1: photo thumbnails, reverse link, explicit shared caption and retraction, originals intact.');
}finally{
 await context?.close().catch(()=>{});
 await browser?.close().catch(()=>{});
 await new Promise(r=>server.close(r));
 await rm(profile,{recursive:true,force:true});
}
