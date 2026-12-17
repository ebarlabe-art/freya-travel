// Original PDF bytes; replay a captured real OpenAI response, without live API calls.
// Network, trip and persistence are isolated. No production reads/writes.
import assert from 'node:assert/strict';import {readFile,mkdir} from 'node:fs/promises';import {createServer} from 'node:http';import {resolve,extname,sep} from 'node:path';import {pathToFileURL} from 'node:url';
import {itineraryPdfTranscriptToProposal,itineraryPdfEnrichTimeZones} from '../supabase/functions/import-itinerary/transcript.mjs';
const pw=await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE).href),engine=process.env.PLANNING_ENGINE||'chromium',dist=resolve('dist');
const server=createServer(async(req,res)=>{const path=resolve(dist,new URL(req.url,'http://local').pathname.replace(/^\/freya-travel\//,'')||'index.html');if(!path.startsWith(dist+sep)){res.writeHead(404).end();return}try{res.setHeader('Content-Type',({'.html':'text/html','.mjs':'text/javascript','.js':'text/javascript','.css':'text/css'})[extname(path)]||'application/octet-stream');res.end(await readFile(path))}catch{res.writeHead(404).end()}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const url=`http://127.0.0.1:${server.address().port}/freya-travel/`;
const transcript=JSON.parse(await readFile('scripts/fixtures/aran/openai-verified-transcript.json','utf8'));
const rawProposal=itineraryPdfTranscriptToProposal(transcript,{kind:'document',document_id:'21200000-0000-4000-8000-000000000006',mime_type:'application/pdf'});
const proposal=await itineraryPdfEnrichTimeZones(rawProposal,{transcript,source:rawProposal.source,resolvePlace:async city=>city==='ARTIES'?'Europe/Madrid':null});
const browser=await pw[engine].launch({headless:true});
try{
 const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,locale:'ca-ES',serviceWorkers:'block'});
 await ctx.route('**/*',r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());await ctx.routeWebSocket('**/*',s=>s.close());
 const page=await ctx.newPage();page.setDefaultTimeout(15000);const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(url);await page.locator('#loginCard').waitFor({state:'visible'});
 await page.evaluate(async proposal=>{
  const id=n=>'21200000-0000-4000-8000-'+String(n).padStart(12,'0');
  session={user:{id:id(3)}};trip={id:id(1),name:'Aran · prova local',start_date:'2026-11-06',end_date:'2026-11-09',time_zone:'Europe/Madrid'};
  flightRows=[];itineraryProjection=[];window.fixture={proposal,writes:[],reads:0};
  for(const type of ['flight','accommodation','activity','manual']){const m=itinerarySourceMarker(type,trip.id,tripLoadGeneration,session.user.id);itinerarySourceReady[type]=m;itinerarySourceAvailable[type]=m}
  db.rpc=async(name,request)=>{if(name==='read_itinerary_reconciliation')return {data:[],error:null};fixture.writes.push({name,request});throw Error('Write forbidden in preview test')};
  db.from=()=>{const q={select:()=>q,eq:()=>q,neq:()=>q,order:async()=>({data:[],error:null})};return q};
  localDocumentReader=(...args)=>db.functions.invoke(...args); // isolated replay below
  Object.defineProperty(db,'functions',{configurable:true,value:{invoke:async(name,{body})=>{
   if(name!=='import-itinerary')return {data:null,error:{message:'Route unavailable in local test'}};
   fixture.reads++;fixture.file=body.file?.name;fixture.bytes=body.file?.size;fixture.fileHash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await body.file.arrayBuffer()))).map(x=>x.toString(16).padStart(2,'0')).join('');
   return {data:{proposal:{...proposal,source:{...proposal.source,document_id:body.document_id}}},error:null};
  }}});
  loadGenericItinerary=async()=>{};APP_VIEWS.forEach(id=>document.getElementById(id)?.classList.toggle('hidden',id!=='itineraryView'));configureItineraryContent();
  let n=document.getElementById('itineraryView');while(n){n.classList.remove('hidden');n=n.parentElement}document.getElementById('loginCard').classList.add('hidden');
 },proposal);
 await page.locator('#openItineraryImport').tap();
 await page.locator('#itineraryImportUploadFile').setInputFiles('scripts/fixtures/aran/original.pdf');
 await page.locator('#itineraryImportConsent').check();await page.locator('#itineraryImportAnalyze').tap();
 await page.waitForFunction(()=>itineraryImportState?.review&&!itineraryImportState.preparing&&!itineraryImportState.planningBusy&&!itineraryImportState.busy);
 assert.equal(await page.evaluate(()=>fixture.reads),1);assert.equal(await page.evaluate(()=>fixture.file),'original.pdf');
 assert.equal(await page.evaluate(()=>fixture.fileHash),(await readFile('scripts/fixtures/aran/sha256.txt','utf8')).trim());
 const items=await page.evaluate(()=>itineraryImportState.review.items);
 assert.match(items[14].source_warnings.join(' '),/Evidència pendent/);assert.equal(items[14].included,false);
 assert.equal(items.length,16);assert.equal(items.filter(i=>i.included).length,12);
 assert.equal(items.filter(i=>i.original.local_date==='2026-11-09').length,2);
 assert.equal(await page.evaluate(()=>fixture.writes.length),0);
 const guide=page.locator('#itineraryImportGuided');
 await guide.waitFor({state:'visible'});
 assert.doesNotMatch(await guide.innerText(),/00:00/);
 // Four confirmed days plus a separate pending-date group. Never turn an
 // ambiguous alternative into a dated activity just to fit the trip's days.
 assert.deepEqual(await guide.locator('[data-guided-day]').evaluateAll(nodes=>nodes.map(node=>node.dataset.guidedDay)),['2026-11-06','2026-11-07','2026-11-08','2026-11-09','']);
 const undated=items.filter(item=>!item.original.local_date);
 assert.ok(undated.length>0,'the original PDF includes an undated alternative');
 assert.ok(undated.every(item=>!item.included),'undated proposals are excluded initially');
 const pendingDay=guide.locator('[data-guided-day=""]');
 assert.match(await pendingDay.locator('h4').innerText(),/^Dia pendent$/i);
 assert.equal(await pendingDay.locator('[data-guided-row]').count(),undated.length);
 assert.equal(await pendingDay.locator('[data-guide-include]:checked').count(),0);
 assert.equal(await guide.locator('[data-guided-row]:visible').count(),16);
 // The same four optional proposals now appear directly inside their days,
 // rather than in a separate alternatives panel.
 const optional=items.map((item,index)=>({item,index})).filter(({item})=>item.source_warnings.some(w=>w.startsWith('Alternativa opcional:')));
 assert.equal(optional.length,4);
 assert.equal(optional.filter(({item})=>item.original.local_date==='2026-11-09').length,2);
 for(const {item,index} of optional){
  const row=guide.locator('[data-guided-day="'+(item.original.local_date||'')+'"] [data-guided-row="'+item.source_order+'"]');
  assert.equal(await row.isVisible(),true);
  assert.match(await row.innerText(),/Activitat opcional/);
  const control=row.locator('[data-guide-include="'+index+'"]');
  assert.equal(await control.isVisible(),true);
  assert.equal(await control.isChecked(),false);
 }
 const alternative=guide.locator('[data-guide-include="14"]');
 await alternative.check();await page.waitForFunction(()=>itineraryImportState.review.items[14].included===true);
 assert.equal(await alternative.isVisible(),true);
 assert.equal(await alternative.isChecked(),true);
 assert.equal(await page.evaluate(()=>itineraryImportState.review.items.filter(i=>i.included).length),13);
 await alternative.uncheck();await page.waitForFunction(()=>itineraryImportState.review.items[14].included===false);
 assert.equal(await alternative.isChecked(),false);
 assert.equal(await page.evaluate(()=>itineraryImportState.review.items.filter(i=>i.included).length),12);
 assert.equal(await guide.locator('[data-guide-include]:checked').count(),12);
 const missingDate=pendingDay.locator('[data-guide-include]').first();
 await missingDate.check();
 await page.waitForFunction(()=>itineraryImportState.reconciliation.plan.summary.pending>0);
 assert.equal(await page.locator('#itineraryImportWrite').isDisabled(),true,'an undated selected proposal requires an explicit date or exclusion');
 await missingDate.uncheck();
 await page.waitForFunction(()=>itineraryImportState.reconciliation.plan.summary.pending===0);
 assert.equal(await pendingDay.locator('[data-guide-include]:checked').count(),0);
 assert.equal(await guide.locator('[data-guide-include]:checked').count(),12);
 assert.equal(await page.evaluate(()=>fixture.writes.length),0);
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 assert.equal(await page.evaluate(()=>itineraryImportState.reconciliation.plan.summary.pending),0);
 if(await guide.locator('[data-guide-ack]').count()){
  assert.equal(await page.locator('#itineraryImportWrite').isDisabled(),true);
  await guide.locator('[data-guide-ack]').tap();
 }
 assert.equal(await page.locator('#itineraryImportWrite').isEnabled(),true);
 await page.locator('#itineraryImportWrite').tap();await page.locator('#itineraryImportConfirm').waitFor({state:'visible'});
 await page.locator('#itineraryImportConfirmNo').tap();await page.waitForFunction(()=>!itineraryImportState.busy);
 assert.equal(await page.evaluate(()=>fixture.writes.length),0);
 // After a save, an empty day surfaces a clear way to re-read a stored PDF.
 await page.evaluate(()=>{closeItineraryImport();genericItinerarySelectedTripId=trip.id;genericItinerarySelectedDay='2026-11-09';renderGenericItinerary()});
 await page.locator('#itinerarySavedAlternatives').waitFor({state:'visible'});
 await page.locator('#itinerarySavedAlternativesButton').tap();
 await page.locator('#itineraryImportExistingWrap').waitFor({state:'visible'});
 assert.equal(await page.evaluate(()=>fixture.writes.length),0);
 await mkdir('artifacts/aran',{recursive:true});await page.screenshot({path:`artifacts/aran/${engine}-review.png`,fullPage:true});
 assert.deepEqual(errors,[]);console.log(`PASS Aran ${engine}: original PDF selection, captured-real-provider 16 proposals/12 selected, four dated groups and pending-date alternatives, visible opt-in/cancel alternatives, no writes, 390x844.`);
}finally{await browser.close();await new Promise(r=>server.close(r))}
