// Real Pages build and touch controls; only synthetic transport/state. No remote writes.
import assert from 'node:assert/strict';import {readFile,mkdir} from 'node:fs/promises';import {createServer} from 'node:http';import {resolve,extname,sep} from 'node:path';import {pathToFileURL} from 'node:url';
const pw=await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE).href),engine=process.env.PLANNING_ENGINE||'chromium',dist=resolve('dist');
const server=createServer(async(req,res)=>{const path=resolve(dist,new URL(req.url,'http://local').pathname.replace(/^\/freya-travel\//,'')||'index.html');if(!path.startsWith(dist+sep)){res.writeHead(404).end();return}try{res.setHeader('Content-Type',({'.html':'text/html','.mjs':'text/javascript','.js':'text/javascript','.css':'text/css'})[extname(path)]||'application/octet-stream');res.end(await readFile(path))}catch{res.writeHead(404).end()}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const url=`http://127.0.0.1:${server.address().port}/freya-travel/`;
const browser=await pw[engine].launch({headless:true,...(engine==='chromium'&&process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{})});
try{
 const ctx=await browser.newContext({viewport:process.env.RECONCILE_TABLET?{width:1024,height:768}:{width:390,height:844},isMobile:!process.env.RECONCILE_TABLET,hasTouch:true,locale:'ca-ES',serviceWorkers:'block'});
 await ctx.route('**/*',r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());await ctx.routeWebSocket('**/*',s=>s.close());
 const page=await ctx.newPage();page.setDefaultTimeout(15000);const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(url);await page.locator('#loginCard').waitFor({state:'visible'});
 assert.deepEqual(await page.evaluate(()=>({
  actions:[...document.querySelectorAll('.generic-itinerary-hero-actions button')].map(n=>n.textContent.trim()),
  moreOptions:!document.getElementById('genericItineraryMoreOptions').open,
  diagnosticsNested:document.getElementById('genericItineraryMoreOptions').contains(document.getElementById('pwaDiagnostic'))
 })),{actions:['Importa itinerari','＋ Afegir activitat'],moreOptions:true,diagnosticsNested:true});
 const installFixture=async mode=>{
  const id=n=>'14000000-0000-4000-8000-'+String(n).padStart(12,'0');
  session={user:{id:id(3)}};trip={id:id(1),name:'Riga sintètic RIG04',start_date:'2030-12-26',end_date:'2031-01-02',time_zone:'Europe/Riga'};
  const field=value=>({value,confidence:'high',evidence:[{kind:'text',excerpt:value,page:1}]});
  const existing=['new','local'].includes(mode)?[]:[{id:id(20),trip_id:id(1),title:'Catedral de Riga',city:'Riga',location_name:'Catedral de Riga',timing_kind:'exact',starts_at:'2030-12-27T08:00:00Z',ends_at:'2030-12-27T09:00:00Z',time_zone:'Europe/Riga',local_date:null,updated_at:'2026-10-29T12:00:00Z',status:'planned',photo_count:0,link_count:0,is_fixed:false}];
  const candidates=[['Riga Cathedral','2030-12-27','10:00','11:00'],['Museu','2030-12-27','10:30','12:00'],['Museu','2030-12-28','10:00','11:00']].map(([title,date,start,end],i)=>({source_order:i,classification_hint:'manual',warnings:[],fields:{title:field(title),city:field('Riga'),location_name:field(title),local_date:field(date),start_local_time:field(start),end_local_time:field(end),time_zone:field('Europe/Riga')}}));

  candidates.splice(0,candidates.length,...[['Riga Cathedral','09:30','10:30'],['House of the Blackheads','12:00','13:00'],['Passeig nou','15:00','16:00']].map(([title,start,end],i)=>({source_order:i,classification_hint:'manual',warnings:['Confiança limitada'],fields:{title:field(title),city:field('Riga'),location_name:field(title),local_date:field('2030-12-28'),start_local_time:field(start),end_local_time:field(end),time_zone:field('Europe/Riga')}})));
  if(mode==='existing')for(let i=3;i<8;i++)candidates.push({...structuredClone(candidates[2]),source_order:i,fields:{...structuredClone(candidates[2].fields),title:field('Visita sintètica '+i),location_name:field('Visita sintètica '+i),local_date:field(['2030-12-29','2030-12-30','2030-12-31','2031-01-01','2031-01-02'][i-3])}});
  if(mode!=='new'){
   existing.push({...existing[0],id:id(21),title:'Casa dels Caps Negres',location_name:'Casa dels Caps Negres',starts_at:'2030-12-27T09:15:00Z',ends_at:'2030-12-27T10:15:00Z',is_fixed:mode==='protected'});
  }
  const api=await loadTravelBookModule('import-itinerary-review.mjs'),saveApi=await loadTravelBookModule('import-itinerary-write.mjs');
  itineraryProjection=['new','local'].includes(mode)?[]:[{key:'activity:'+id(30),tripId:trip.id,sourceId:id(30),sourceType:'activity',title:'Reserva confirmada',localDate:'2030-12-28',startsAt:'2030-12-28T07:45:00Z',endsAt:'2030-12-28T08:15:00Z',timeZone:'Europe/Riga',timingKind:'exact',status:'confirmed',sourceUpdatedAt:'2026-10-29T12:00Z'}];
  for(const type of ['flight','accommodation','activity','manual'])itinerarySourceReady[type]=itinerarySourceMarker(type,trip.id,tripLoadGeneration,session.user.id);
  itineraryImportState={tripId:trip.id,userId:session.user.id,generation:tripLoadGeneration,api,saveApi,documentId:id(6),review:api.createItineraryReview({schema_version:1,source:{kind:'document',document_id:id(6),mime_type:'application/pdf'},candidates},{tripId:trip.id,userId:session.user.id,documentId:id(6)}),busy:false};
  window.fixture={mode,proposal:{schema_version:1,source:{kind:'document',document_id:id(6),mime_type:'application/pdf'},candidates},existing,before:JSON.stringify(existing),agenda:JSON.stringify(itineraryProjection),writes:0,importCalls:0,requests:[],fail:true};
  db.rpc=async(name)=>{if(name==='read_itinerary_reconciliation')return {data:structuredClone(existing),error:null};fixture.writes++;throw Error('No writes allowed')};
  db.from=table=>{if(table!=='travel_documents')throw Error('Unexpected table');let photos=false;const q={select:()=>q,eq:(k,v)=>{if(k==='category'&&v==='Foto')photos=true;return q},neq:()=>q,order:async()=>({data:photos?[]:[{id:id(6),title:'PDF sintètic RIG04',file_name:'synthetic.pdf',mime_type:'application/pdf',category:'Altres'}],error:null}),insert:()=>{fixture.writes++;throw Error('No writes')},update:()=>{fixture.writes++;throw Error('No writes')}};return q};
  Object.defineProperty(db,'functions',{configurable:true,value:{invoke:async(name,{body})=>{if(name==='import-itinerary'){fixture.importCalls++;fixture.transient=!!body.file;return {data:{proposal:{...fixture.proposal,source:{...fixture.proposal.source,document_id:body.document_id}}},error:null};}fixture.requests.push(body);await new Promise(r=>setTimeout(r,30));return fixture.fail?{data:null,error:{message:'network failure'}}:{data:{route:{method:'routing',mode:'walk',distance_m:1000,duration_seconds:600,source:'Synthetic route',calculated_at:new Date().toISOString()}},error:null}}}});
  APP_VIEWS.forEach(id=>document.getElementById(id)?.classList.toggle('hidden',id!=='itineraryView'));configureItineraryContent();
  for(const id of ['itineraryView','itineraryImportPanel','itineraryImportPreview']){let n=document.getElementById(id);while(n){n.classList.remove('hidden');n=n.parentElement}}document.getElementById('loginCard').classList.add('hidden');document.getElementById('itineraryImportSource').classList.add('hidden');renderItineraryImportPreview();
 };
 const capture=process.env.FLASH_SCREENSHOTS;if(capture)await mkdir(capture,{recursive:true});
 if(process.env.SIGULDA_PDF){
  await page.evaluate(installFixture,'existing');
  await (await import('./check-local-itinerary-pdf.mjs')).checkLocalPdf(page,process.env.SIGULDA_PDF,capture);
  assert.deepEqual(errors,[]);
 }else{
 for(const mode of ['existing','new','protected']){
  await page.evaluate(installFixture,mode);
  // Each scenario starts without a saved import. The resume path is tested
  // separately within the "existing" scenario.
  await page.evaluate(async()=>{
   const api=await loadTravelBookModule('import-itinerary-draft.mjs');
   await api.discardImportDraft({userId:session.user.id,tripId:trip.id});
   await refreshImportDraftButton();
  });
  await page.locator('#openItineraryImport').waitFor({state:'visible'});
  await page.locator('#openItineraryImport').tap();await page.locator('#itineraryImportUpload').tap();await page.locator('#itineraryImportChooseExisting').tap();
  await page.locator('#itineraryImportExisting').selectOption('14000000-0000-4000-8000-000000000006');await page.locator('#itineraryImportConsent').check();await page.locator('#itineraryImportAnalyze').tap();
  await page.waitForFunction(()=>itineraryImportState?.flashApi&&!itineraryImportState.preparing);
  assert.equal(await page.locator('#itineraryImportSteps [data-import-step="2"]').getAttribute('aria-current'),'step');
  assert.equal(await page.evaluate(()=>fixture.writes),0);
  assert.equal(await page.locator('#itineraryImportAdvanced').evaluate(n=>n.open),false);
  const guide=page.locator('#itineraryImportGuided'),write=page.locator('#itineraryImportWrite');
  await guide.waitFor({state:'visible'});
  assert.equal(await page.locator('#itineraryImportFlash').isVisible(),false,'one guided review replaces sequential cards');
  assert.equal(await page.locator('#itineraryImportAdvanced').isVisible(),false);
  assert.equal(await guide.locator('[data-guide-diagnostics]').evaluate(n=>n.open),false,'optional checks stay collapsed');
  assert.equal(await page.evaluate(()=>fixture.requests.length),0,'review does not wait for route checks');
  const choose=async(order,action)=>{
   const card=guide.locator('[data-guide-choice="'+order+'"]');
   if(!await card.evaluate(n=>n.open))await card.locator('summary').tap();
   await card.locator('select').selectOption(action);
  };
  const id0='14000000-0000-4000-8000-000000000020',id1='14000000-0000-4000-8000-000000000021';
  assert.equal(await guide.locator('[data-guided-row]').count(),mode==='existing'?8:3);
  assert.equal(await guide.locator('[data-guided-day]').count(),mode==='existing'?6:1);
  assert.equal(await guide.locator('input[name="guided-import-mode"]:checked').inputValue(),mode==='new'?'create':'complete');
  if(mode==='existing'){
   // Model a late status/banner height change while the traveller is reading
   // the review. The visible row must not jump when the review re-renders.
   const movement=await page.evaluate(()=>{
    const host=document.getElementById('itineraryImportGuided');
    const target=host.querySelector('[data-guided-row="4"]');
    const banner=document.createElement('div');banner.style.height='180px';
    host.prepend(banner);
    target.scrollIntoView({block:'start',behavior:'instant'});
    window.scrollBy({top:-32,behavior:'instant'});
    const before=target.getBoundingClientRect().top;
    renderGuidedItineraryImport(itineraryImportState);
    const after=host.querySelector('[data-guided-row="4"]').getBoundingClientRect().top;
    return Math.abs(after-before);
   });
   assert(movement<=4,'guided review viewport moved '+movement+' px on rerender');
  }
  if(mode!=='new'){
   assert.equal(await guide.locator('[data-guide-choice-select]').count(),2);
   assert.equal(await write.isDisabled(),true,'ambiguous matches block confirmation');
   if(capture&&mode==='existing')await guide.screenshot({path:capture+'/'+engine+'-flash.png'});
   await choose(0,'keep:'+id0);
   assert.equal(await page.evaluate(()=>itineraryImportState.reconciliation.decisions.some(d=>d.source_order===0&&d.action==='keep')),true);
   await choose(0,'review');
   assert.equal(await page.evaluate(()=>itineraryImportState.reconciliation.decisions.some(d=>d.source_order===0)),false,'revisit removes the earlier decision');
   assert.equal(await write.isDisabled(),true);
   await choose(0,'keep:'+id0);
   await choose(1,'review');
   assert.equal(await write.isDisabled(),true,'unresolved second match blocks confirmation');
   if(mode==='protected')assert.equal(await guide.locator('[data-guide-choice-select="1"] option[value="update:'+id1+'"]').count(),0,'protected visit cannot be updated');
   await choose(1,'keep:'+id1);
   assert.equal(await page.evaluate(()=>itineraryImportState.reconciliation.plan.summary.pending),0);
   if(mode==='existing'){
    await choose(0,'update:'+id0);
    assert.equal(await page.evaluate(()=>itineraryImportState.reconciliation.decisions.some(d=>d.source_order===0&&d.action==='update')),true);
    assert.match(await guide.innerText(),/Reserva confirmada/);
    if(capture)await guide.screenshot({path:capture+'/'+engine+'-conflicts.png'});
   }
  }else{
   assert.equal(await guide.locator('[data-guide-choice-select]').count(),0,'empty trip needs no matching decisions');
   assert.equal(await page.evaluate(()=>itineraryImportState.reconciliation.plan.summary.new),3);
   if(capture)await guide.screenshot({path:capture+'/'+engine+'-empty.png'});
  }
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  if(mode==='existing'){
   await guide.locator('[data-guide-ack]').waitFor({state:'visible'});
   assert.equal(await write.isDisabled(),true,'unreviewed conflict blocks confirmation');
   assert.equal(await page.locator('#itineraryImportConfirm').isVisible(),false);
   assert.equal(await page.evaluate(()=>fixture.writes),0);
   // #202: real encrypted IndexedDB survives loss of all page state; resume without interpreting again.
   const saved=await page.evaluate(()=>({review:itineraryImportState.review,decisions:itineraryImportState.reconciliation.decisions,guided:itineraryImportState.guided}));
   assert.equal(saved.review.items.length,8);
   await guide.locator('[data-guide-pause]').tap();await page.waitForFunction(()=>itineraryImportState===null);
   await page.reload();await page.locator('#loginCard').waitFor({state:'visible'});
   await page.evaluate(installFixture,mode);
   await page.evaluate(async()=>{closeItineraryImport();await refreshImportDraftButton(true)});
   await guide.locator('[data-guide-ack]').waitFor({state:'visible'});
   assert.deepEqual(await page.evaluate(()=>({review:itineraryImportState.review,decisions:itineraryImportState.reconciliation.decisions,guided:itineraryImportState.guided})),saved);
   assert.match(await page.locator('#itineraryImportSaveStatus').innerText(),/Proposta desada · Pendent de confirmar/);
   assert.equal(await guide.locator('[data-guided-row]').count(),8);
   assert.match(await guide.innerText(),/Reserva confirmada/);
   assert.equal(await page.evaluate(()=>fixture.importCalls),0,'resume does not interpret the PDF again');
   assert.equal(await page.evaluate(()=>fixture.writes),0,'resume never commits provisional activities');
   assert.equal(await page.evaluate(()=>JSON.stringify(fixture.existing)===fixture.before&&JSON.stringify(itineraryProjection)===fixture.agenda),true);
   assert.equal(await write.isDisabled(),true,'restored conflict still requires review');
   if(capture)await guide.screenshot({path:capture+'/'+engine+'-saved-proposal-resumed.png'});
   await guide.locator('[data-guide-ack]').tap();
   await page.waitForFunction(()=>itineraryImportState.reviewedConflicts?.length>0);
   assert.match(await guide.innerText(),/Conflictes revisats/);
   // Changed source evidence must invalidate acknowledgement, including at final confirmation.
   await page.evaluate(()=>{itineraryImportState.reconciliation.existing[0].updated_at='2030-12-02T00:00:00Z';renderItineraryImportPreview()});
   await guide.locator('[data-guide-ack]').waitFor({state:'visible'});
   assert.equal(await write.isDisabled(),true);
   await guide.locator('[data-guide-ack]').tap();
  }else assert.equal(await guide.locator('[data-guide-ack]').count(),0,'no alarm for uncertainty alone');
  assert.equal(await write.isEnabled(),true);
  await write.tap();await page.locator('#itineraryImportConfirm').waitFor({state:'visible'});
  assert.equal(await page.locator('#itineraryImportSteps [data-import-step="3"]').getAttribute('aria-current'),'step');
  assert.equal(await page.evaluate(()=>fixture.writes),0);
  if(mode==='existing'){
   assert.match(await page.locator('#itineraryImportConfirmText').innerText(),/NO resolts/);
   await page.evaluate(()=>{itineraryImportState.reconciliation.existing[0].updated_at='2030-12-03T00:00:00Z'});
   await page.locator('#itineraryImportConfirmYes').tap();
   await page.waitForFunction(()=>!itineraryImportState.busy);
   assert.equal(await page.evaluate(()=>fixture.writes),0,'changed evidence at confirmation does not write');
   await guide.locator('[data-guide-ack]').tap();
   await write.tap();await page.locator('#itineraryImportConfirm').waitFor({state:'visible'});
  }
  await page.locator('#itineraryImportConfirmNo').tap();await page.waitForFunction(()=>!itineraryImportState.busy);
  assert.equal(await page.locator('#itineraryImportSteps [data-import-step="2"]').getAttribute('aria-current'),'step');
  assert.equal(await page.evaluate(()=>JSON.stringify(fixture.existing)===fixture.before&&JSON.stringify(itineraryProjection)===fixture.agenda),true);
  if(mode==='existing'){
   const solutionId=await page.evaluate(()=>itineraryImportState.planning.solutions.find(s=>s.sourceOrder===0)?.id);
   assert.notEqual(solutionId,undefined,'a safe schedule alternative is available for the conflicting visit');
   const diagnostics=guide.locator('[data-guide-diagnostics]');
   if(!await diagnostics.evaluate(n=>n.open))await diagnostics.locator('summary').first().tap();
   await diagnostics.locator('[data-planning-accept="'+solutionId+'"]').tap();
   assert.equal(await page.evaluate(()=>relevantGuidedConflicts(itineraryImportState).length),0,'safe proposal resolves overlap in draft');
   assert.equal(await page.evaluate(()=>fixture.writes),0);
  }
  await guide.locator('[data-guide-pause]').tap();
  await page.waitForFunction(()=>itineraryImportState===null);
  if(mode==='existing'){
   await page.locator('#itineraryImportResume').waitFor({state:'visible'});
   assert.equal(await page.locator('#openItineraryImport').isVisible(),false,'saved PDF is resumed contextually');
   await page.locator('#itineraryImportResume').tap();
   await page.waitForFunction(()=>itineraryImportState?.guidedMode&&itineraryImportState?.reconciliation?.existing);
   assert.match(await page.locator('#itineraryImportStatus').innerText(),/Proposta desada · Pendent de confirmar|El planning ha canviat/);
   assert.equal(await page.evaluate(()=>fixture.writes),0,'pause and resume never commit');
   await guide.locator('[data-guide-discard]').tap();
   await page.waitForFunction(()=>itineraryImportState?.review===null);
   await page.locator('#itineraryImportClose').tap();
   await page.waitForFunction(()=>itineraryImportState===null);
   await page.evaluate(()=>refreshImportDraftButton());
   await page.locator('#openItineraryImport').waitFor({state:'visible'});
  }else await page.evaluate(async()=>{
   const api=await loadTravelBookModule('import-itinerary-draft.mjs');
   await api.discardImportDraft({userId:session.user.id,tripId:trip.id});
  });
 }
 // v126: identical PDF reimport shows a completion, not a disabled save.
 await page.evaluate(installFixture,'new');
 await page.evaluate(()=>{
  const field=value=>({value,confidence:'high',evidence:[{kind:'text',excerpt:value,page:1}]});
  const day='2030-12-29',title='Mercat de Nadal de Tallinn',zone='Europe/Tallinn';
  fixture.existing.push({id:'14000000-0000-4000-8000-000000000022',trip_id:trip.id,title,location_name:title,city:'Tallinn',timing_kind:'exact',starts_at:day+'T15:10:00Z',ends_at:day+'T16:30:00Z',time_zone:zone,local_date:null,updated_at:'2026-10-29T12:00:00Z',status:'planned',photo_count:0,link_count:0,is_fixed:false,notes:'Notes personals'});
  fixture.before=JSON.stringify(fixture.existing);
  fixture.proposal.candidates.splice(0,fixture.proposal.candidates.length,{source_order:0,classification_hint:'manual',warnings:[],fields:{title:field(title),location_name:field(title),city:field('Tallinn'),local_date:field(day),start_local_time:field('17:10'),end_local_time:field('18:30'),time_zone:field(zone),notes:field('Raekoja plats, Tallinn · Parades')}});
 });
 await page.evaluate(async()=>{const api=await loadTravelBookModule('import-itinerary-draft.mjs');await api.discardImportDraft({userId:session.user.id,tripId:trip.id});await refreshImportDraftButton()});
 await page.locator('#openItineraryImport').tap();await page.locator('#itineraryImportUpload').tap();await page.locator('#itineraryImportChooseExisting').tap();
 await page.locator('#itineraryImportExisting').selectOption('14000000-0000-4000-8000-000000000006');await page.locator('#itineraryImportConsent').check();await page.locator('#itineraryImportAnalyze').tap();
 await page.locator('#itineraryImportNoChanges').waitFor({state:'visible'});
 assert.match(await page.locator('#itineraryImportNoChangesTitle').innerText(),/ja està al dia/);
 assert.equal(await page.locator('#itineraryImportWrite').isVisible(),false);
 assert.equal(await page.locator('[data-guide-save-summary]').count(),0);
 // A saved no-op review must never show a pending-confirmation banner on resume.
 await page.locator('#itineraryImportClose').tap();await page.waitForFunction(()=>itineraryImportState===null);
 await page.locator('#itineraryImportResume').tap();
 await page.locator('#itineraryImportNoChanges').waitFor({state:'visible'});
 assert.equal(await page.locator('#itineraryImportStatus').innerText(),'Revisió completada');
 assert.doesNotMatch(await page.locator('#itineraryImportStatus').innerText(),/Pendent de confirmar/);
 assert.equal(await page.evaluate(()=>fixture.importCalls),1,'resume does not read the PDF again');
 await page.locator('#itineraryImportReopenChanges').tap();
 const kept=page.locator('[data-guide-kept]');assert.equal(await kept.evaluate(n=>n.open),false);
 await kept.locator('summary').first().tap();
 assert.match(await kept.innerText(),/Mercat de Nadal de Tallinn/);
 assert.equal(await page.locator('#itineraryImportWrite').isVisible(),false);
 await page.locator('#itineraryImportDone').tap();await page.waitForFunction(()=>itineraryImportState===null);
 assert.equal(await page.evaluate(()=>fixture.writes),0);
 assert.equal(await page.evaluate(()=>JSON.stringify(fixture.existing)===fixture.before),true);
 await page.evaluate(()=>{
  renderAgendaRoutes=()=>{};proposeItineraryAutoPlaces=()=>{};proposeActivityPoints=async()=>{};generateItineraryDayContext=async()=>{};renderItineraryDayWeather=()=>{};
  itineraryProjection=[['Museu Nacional d’Art de Letònia','10:30','12:00'],['Reserva confirmada','11:30','12:30']].map(([title,start,end],i)=>({key:'manual:synthetic'+i,tripId:trip.id,sourceId:'synthetic'+i,sourceType:'manual',title,localDate:'2030-12-28',timeZone:'UTC',startsAt:'2030-12-28T'+start+':00Z',endsAt:'2030-12-28T'+end+':00Z',timingKind:'exact',status:'planned',timeLabel:start,details:[],documents:[],tags:[],eyebrow:'Planning sintètic',icon:'📝'}));
  genericItinerarySelectedDay='2030-12-28';genericItinerarySelectedTripId=trip.id;renderGenericItinerary();
 });
 await page.locator('#agendaConflictSummary [data-conflict-open]').waitFor({state:'visible'});
 assert.equal(await page.locator('#genericItineraryDays [data-conflict-badge]').count(),2);
 assert.match(await page.locator('#agendaConflictSummary').innerText(),/1 conflicte horari/);
 await page.locator('#agendaConflictSummary [data-conflict-open]').tap();
 await page.waitForFunction(()=>document.activeElement?.dataset.itineraryKey==='manual:synthetic0');
 if(capture){await page.locator('#agendaConflictSummary').screenshot({path:capture+'/'+engine+'-agenda-conflicts.png'});await page.locator('#genericItineraryDays').screenshot({path:capture+'/'+engine+'-agenda-cards.png'});}
 assert.equal(await page.evaluate(()=>fixture.writes),0);
 assert.deepEqual(errors,[]);console.log('PASS #196/#198 '+engine+': guided review, explicit and revisitable choices, pending guard, protected visit, empty-trip fast path, encrypted resume, cancellation, conflict gate/review/invalidation/solution, agenda badges, zero writes.');
 }
}finally{await browser.close();server.close()}
