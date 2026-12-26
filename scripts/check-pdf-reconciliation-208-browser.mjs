// Real Pages build and touch controls; only synthetic transport/state. No remote writes.
import assert from 'node:assert/strict';import {readFile,mkdir} from 'node:fs/promises';import {createServer} from 'node:http';import {resolve,extname,sep} from 'node:path';import {pathToFileURL} from 'node:url';
const pw=await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE).href),engine=process.env.PLANNING_ENGINE||'chromium',dist=resolve('dist');
const server=createServer(async(req,res)=>{const path=resolve(dist,new URL(req.url,'http://local').pathname.replace(/^\/freya-travel\//,'')||'index.html');if(!path.startsWith(dist+sep)){res.writeHead(404).end();return}try{res.setHeader('Content-Type',({'.html':'text/html','.mjs':'text/javascript','.js':'text/javascript','.css':'text/css'})[extname(path)]||'application/octet-stream');res.end(await readFile(path))}catch{res.writeHead(404).end()}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const url=`http://127.0.0.1:${server.address().port}/freya-travel/`;
const browser=await pw[engine].launch({headless:true});
try{
 const ctx=await browser.newContext({viewport:process.env.RECONCILE_TABLET?{width:1024,height:768}:{width:390,height:844},isMobile:!process.env.RECONCILE_TABLET,hasTouch:true,locale:'ca-ES',serviceWorkers:'block'});
 await ctx.route('**/*',r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());await ctx.routeWebSocket('**/*',s=>s.close());
 const page=await ctx.newPage();page.setDefaultTimeout(15000);const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(url);await page.locator('#loginCard').waitFor({state:'visible'});
 const seed=async()=>{
  const id=n=>'20800000-0000-4000-8000-'+String(n).padStart(12,'0');
  session={user:{id:id(3)}};trip={id:id(1),name:'Riga sintètic #208',start_date:'2026-12-26',end_date:'2027-01-02',time_zone:'Europe/Riga'};
  const title='Museu Nacional d’Art de Letònia';
  const existing=[{id:id(20),trip_id:trip.id,title,city:'Riga',location_name:title,timing_kind:'exact',starts_at:'2026-12-28T08:00Z',ends_at:'2026-12-28T09:00Z',time_zone:'Europe/Riga',updated_at:'2026-11-02T12:00Z',status:'planned',photo_count:0,link_count:0,is_fixed:false}];
  const field=value=>({value,confidence:'high',evidence:[{kind:'text',excerpt:value,page:1}]});
  const candidates=[[title,'10:15','11:15'],['Passeig al parc Bastejkalna','10:30','11:30']].map(([title,start,end],source_order)=>({source_order,classification_hint:'manual',warnings:[],fields:Object.fromEntries(Object.entries({title,city:'Riga',location_name:title,local_date:'2026-12-28',start_local_time:start,end_local_time:end,time_zone:'Europe/Riga'}).map(([k,v])=>[k,field(v)]))}));
  flightRows=['AY1020','AY1020','AY1653','AY1653'].map((number,i)=>({id:id(30+i),trip_id:trip.id,flight_number:number,departure_airport_code:i%2?'':i<2?'TLL':'HEL',arrival_airport_code:i%2?'':i<2?'HEL':'BCN',departure_at:i<2?'2027-01-02T07:00Z':'2027-01-02T10:00Z',arrival_at:i<2?'2027-01-02T08:00Z':'2027-01-02T13:00Z',departure_time_zone:'Europe/Helsinki',arrival_time_zone:i<2?'Europe/Helsinki':'Europe/Madrid',passengers:i%2?'Xesc':'Eva',seat:i%2?'1B':'1A',updated_at:'2026-11-02T12:00Z'}));
  for(const type of ['flight','accommodation','activity','manual']){const marker=itinerarySourceMarker(type,trip.id,tripLoadGeneration,session.user.id);itinerarySourceReady[type]=marker;itinerarySourceAvailable[type]=marker}
  itineraryProjection=normalizedItineraryProjection(trip.id,tripLoadGeneration,session.user.id);
  const api=await loadTravelBookModule('import-itinerary-review.mjs'),saveApi=await loadTravelBookModule('import-itinerary-write.mjs');
  const proposal={schema_version:1,source:{kind:'document',document_id:id(6),mime_type:'application/pdf'},candidates};
  itineraryImportState={tripId:trip.id,userId:session.user.id,generation:tripLoadGeneration,api,saveApi,documentId:id(6),review:api.createItineraryReview(proposal,{tripId:trip.id,userId:session.user.id,documentId:id(6)}),busy:false};
  window.fixture={proposal,existing,before:JSON.stringify(existing),flights:JSON.stringify(flightRows),writes:[],reads:0};
  db.rpc=async(name,request)=>{if(name==='read_itinerary_reconciliation')return {data:structuredClone(existing),error:null};if(name!=='commit_itinerary_reconciliation')throw Error('Unexpected RPC');fixture.writes.push(request);for(const c of request.p_changes){if(c.action==='add')existing.push({id:c.id,status:'planned',...c.fields});else if(c.action==='update')Object.assign(existing.find(row=>row.id===c.id),Object.fromEntries(Object.entries(c.fields).filter(([k,v])=>v!==null)));else existing.find(row=>row.id===c.id).status='cancelled'}return {data:{operation_id:request.p_operation_id,added:1,updated:1,retired:0},error:null}};
  db.from=table=>{if(table!=='travel_documents')throw Error('Unexpected table');let photos=false;const q={select:()=>q,eq:(k,v)=>{if(k==='category'&&v==='Foto')photos=true;return q},neq:()=>q,order:async()=>({data:photos?[]:[{id:id(6),title:'PDF sintètic 208',file_name:'synthetic.pdf',mime_type:'application/pdf',category:'Altres'}],error:null})};return q};
  Object.defineProperty(db,'functions',{configurable:true,value:{invoke:async(name,{body})=>name==='import-itinerary'?(fixture.reads++,{data:{proposal:{...proposal,source:{...proposal.source,document_id:body.document_id}}},error:null}):{data:null,error:{message:'Synthetic route unavailable'}}}});
  loadGenericItinerary=async()=>{};
  APP_VIEWS.forEach(id=>document.getElementById(id)?.classList.toggle('hidden',id!=='itineraryView'));configureItineraryContent();
  for(const id of ['itineraryView','itineraryImportPanel','itineraryImportPreview']){let n=document.getElementById(id);while(n){n.classList.remove('hidden');n=n.parentElement}}document.getElementById('loginCard').classList.add('hidden');document.getElementById('itineraryImportSource').classList.add('hidden');renderItineraryImportPreview();
 };
 for(const choice of ['keep','update']){
  await page.evaluate(()=>closeItineraryImport());
  assert.equal(await page.locator('#itineraryImportGuided > *').count(),0,'closing the importer clears the previous review and expanded editors');
  await page.evaluate(seed);
  await page.locator('#openItineraryImport').tap();await page.locator('#itineraryImportUpload').tap();await page.locator('#itineraryImportChooseExisting').tap();
  await page.locator('#itineraryImportExisting').selectOption('20800000-0000-4000-8000-000000000006');await page.locator('#itineraryImportConsent').check();await page.locator('#itineraryImportAnalyze').tap();
  await page.waitForFunction(()=>itineraryImportState?.planning&&!itineraryImportState.preparing&&!itineraryImportState.planningBusy);
  assert.equal(await page.evaluate(()=>fixture.reads),1);
  const guide=page.locator('#itineraryImportGuided');
  assert.match(await guide.locator('[data-guided-row="0"]').innerText(),/10:15/);
  assert.equal(await page.evaluate(()=>itineraryImportState.planning.assessment.issues.filter(i=>i.kind==='conflict'&&i.keys.some(k=>k.startsWith('flight:'))).length),0);
  await guide.locator('[data-guide-choice-select="0"]').selectOption(choice+':20800000-0000-4000-8000-000000000020');
  assert.match(await guide.innerText(),/Bastejkalna/);
  const before=await page.evaluate(()=>JSON.stringify(itineraryImportState.review));
  const editor=guide.locator('[data-guide-editor="1"]');
  assert.equal(await editor.evaluate(node=>node.open),false,'a new import starts with the editor closed');
  await editor.locator('summary').tap();
  await editor.locator('[data-guide-field="end_local_time"]').waitFor({state:'visible'});
  assert.equal(await page.evaluate(()=>JSON.stringify(itineraryImportState.review)),before);
  await guide.locator('[data-guide-edit="1"][data-guide-field="end_local_time"]').fill('16:00');
  await guide.locator('[data-guide-edit="1"][data-guide-field="end_local_time"]').blur();
  await guide.locator('[data-guide-edit="1"][data-guide-field="start_local_time"]').fill('15:00');
  await guide.locator('[data-guide-edit="1"][data-guide-field="start_local_time"]').blur();
  await page.waitForFunction(()=>itineraryImportState.planning.assessment.counts.conflicts===0);
  assert.equal(await page.evaluate(()=>fixture.writes.length),0);assert.equal(await page.evaluate(()=>JSON.stringify(fixture.existing)===fixture.before&&JSON.stringify(flightRows)===fixture.flights),true);
  await page.locator('#itineraryImportWrite').tap();await page.locator('#itineraryImportConfirm').waitFor({state:'visible'});
  if(choice==='keep'){await page.locator('#itineraryImportConfirmNo').tap();await page.waitForFunction(()=>!itineraryImportState.busy);assert.equal(await page.evaluate(()=>fixture.writes.length),0)}
  else {assert.match(await page.locator('#itineraryImportConfirmText').innerText(),/Actualitzades: 1/);await page.locator('#itineraryImportConfirmYes').tap();await page.waitForFunction(()=>itineraryImportState===null&&document.getElementById('genericItineraryMessage').textContent.includes('Planning desat'));const request=await page.evaluate(()=>fixture.writes);assert.equal(request.length,1);assert.equal(request[0].p_document_id,'20800000-0000-4000-8000-000000000006');assert.match(JSON.stringify(request[0].p_changes),/20800000-0000-4000-8000-000000000020/);}
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 }

 // #210: actual agenda renderer, not just the scheduling projection.
 await page.evaluate(()=>closeItineraryImport());await page.evaluate(seed);
 await page.evaluate(()=>{
  renderAgendaRoutes=()=>{};proposeItineraryAutoPlaces=()=>{};proposeActivityPoints=async()=>{};generateItineraryDayContext=async()=>{};renderItineraryDayWeather=()=>{};
  flightRows=flightRows.slice(0,2).map((r,i)=>({...r,flight_number:'IB7848',airline:'IBERIA',departure_airport_code:'BCN',arrival_airport_code:'RIX',departure_at:'2026-12-26T16:00Z',arrival_at:'2026-12-26T19:40Z',departure_time_zone:'Europe/Madrid',arrival_time_zone:'Europe/Riga'}));
  flightDocumentLinks=flightRows.flatMap((r,i)=>['booking','boarding_pass'].map((role,n)=>({trip_id:trip.id,flight_id:r.id,document_role:role,document_id:'21000000-0000-4000-8000-'+String(i*2+n).padStart(12,'0')})));
  flightTravelerRows=flightRows.map((r,i)=>({trip_id:trip.id,flight_id:r.id,traveler_id:r.id,display_name:r.passengers,seat:r.seat}));
  flightTravelerDocumentLinks=flightDocumentLinks.filter(l=>l.document_role==='boarding_pass').map(l=>({...l,traveler_id:l.flight_id}));
  fixture.flights=JSON.stringify(flightRows);fixture.documents=JSON.stringify(flightDocumentLinks);fixture.opened=[];
  openTravelerFlightDocument=async(id)=>{fixture.opened.push(['traveler','boarding_pass',id])};openFlightDocument=async(...args)=>{fixture.opened.push(args)};openItinerarySource=(...args)=>{fixture.opened.push(args)};
  itineraryProjection=normalizedItineraryProjection(trip.id,tripLoadGeneration,session.user.id);
  document.getElementById('itineraryImportPanel').classList.add('hidden');genericItinerarySelectedTripId=trip.id;genericItinerarySelectedDay='2026-12-26';
  flightIdentityApi=null;renderGenericItinerary();
 });
 await page.locator('[data-flight-journey]').waitFor({state:'visible'});
 assert.equal(await page.locator('.generic-itinerary-timeline > article').count(),1);
 assert.match(await page.locator('[data-flight-journey]').innerText(),/IB7848/);
 await page.locator('[data-journey-tickets] > summary').tap();
 assert.match(await page.locator('[data-journey-tickets]').innerText(),/Eva/);assert.match(await page.locator('[data-journey-tickets]').innerText(),/Xesc/);assert.match(await page.locator('[data-journey-tickets]').innerText(),/1A/);assert.match(await page.locator('[data-journey-tickets]').innerText(),/1B/);
 assert.equal(await page.locator('[data-journey-tickets] [data-itinerary-document]').count(),4);
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 assert.equal(await page.locator('[data-journey-tickets] [data-trip-progress]').count(),2);
 assert.equal(await page.locator('[data-journey-tickets] [data-trip-progress]').evaluateAll(nodes=>new Set(nodes.map(n=>n.dataset.tripProgress)).size),2);
 for(const button of await page.locator('[data-journey-tickets] [data-itinerary-document]').all())await button.tap();
 for(const button of await page.locator('[data-journey-tickets] [data-itinerary-source]').all())await button.tap();
 assert.equal(await page.evaluate(()=>fixture.opened.length),6);
 assert.equal(await page.evaluate(()=>new Set(fixture.opened.slice(0,4).map(x=>x[2])).size),4);
 await page.evaluate(()=>renderGenericItinerary());assert.equal(await page.locator('[data-journey-tickets]').evaluate(n=>n.open),true);
 assert.equal(await page.evaluate(()=>JSON.stringify(flightRows)===fixture.flights&&JSON.stringify(flightDocumentLinks)===fixture.documents&&fixture.writes.length===0),true);
 // v131: one scheduling commitment, independent ticket links, stable hotel identity.
 assert.equal(await page.evaluate(()=>tripReviewSuggestions(itineraryProjection).some(s=>s.kind==='overlap')),false);
 await page.evaluate(async()=>{
  const from=db.from;
  fixture.flags=[];
  db.from=table=>{
   if(table!=='trip_itinerary_visibility')return from(table);
   const filters={};
   const q={select:()=>q,eq:(k,v)=>{filters[k]=v;return q},
    then:resolve=>resolve({data:fixture.flags.filter(row=>Object.entries(filters).every(([k,v])=>row[k]===v)&&[session.user.id,'shared'].includes(row.audience))}),
    upsert:async rows=>{
     for(const row of rows){
      const old=fixture.flags.find(r=>r.audience===row.audience&&r.event_key===row.event_key&&r.trip_id===row.trip_id);
      if(old)Object.assign(old,row);else fixture.flags.push(row);
     }
     return {error:null};
    }};
   return q;
  };
  const original=flightRows,travelers=flightTravelerRows,links=flightTravelerDocumentLinks;
  const journeyText=()=>{
   rebuildGenericItinerary();
   return document.querySelector('[data-flight-journey]').innerText;
  };
  // Linked identity takes precedence over the free-text passenger field.
  flightRows=original.map(row=>({...row,booking_reference:'SYNTH',passengers:'Test'}));
  fixture.sharedBooking=journeyText();
  const sameTraveler=row=>({...row,traveler_id:travelers[0].traveler_id});
  flightTravelerRows=travelers.map(row=>({...sameTraveler(row),display_name:travelers[0].display_name}));
  flightTravelerDocumentLinks=links.map(sameTraveler);
  fixture.duplicate=journeyText();
  // Older bookings without linked travelers still use the text fallback.
  flightTravelerRows=[];
  flightTravelerDocumentLinks=[];
  fixture.legacyDuplicate=journeyText();
  flightTravelerRows=travelers;
  flightTravelerDocumentLinks=links;
  flightRows=original;
  accommodationRows=[{id:'33100000-0000-4000-8000-000000000001',trip_id:trip.id,name:'Hotel Riga',time_zone:'Europe/Riga',check_in_at:'2026-12-26T17:00Z',reservation_status:'confirmed'}];
  fixture.hotel=JSON.stringify(accommodationRows);
  await ensureAccommodationArrivalEstimates();
  rebuildGenericItinerary();
 });
 assert.doesNotMatch(await page.evaluate(()=>fixture.sharedBooking),/Possible bitllet duplicat/);
 assert.match(await page.evaluate(()=>fixture.legacyDuplicate),/Possible bitllet duplicat/);
 assert.match(await page.evaluate(()=>fixture.duplicate),/Possible bitllet duplicat/);
 assert.doesNotMatch(await page.locator('[data-flight-journey]').innerText(),/Possible bitllet duplicat/);
 const hotel=page.locator('[data-itinerary-key="accommodation:33100000-0000-4000-8000-000000000001:check_in"]');
 assert.equal(await page.locator('.generic-itinerary-timeline > article').count(),2);
 assert.match(await hotel.innerText(),/19:00/);
 assert.match(await hotel.innerText(),/23:40/);
 await page.evaluate(()=>renderAgendaConflicts());
 assert.equal(await page.locator('[data-conflict-open]').count(),0);
 await hotel.locator('summary').first().tap();
 await hotel.locator('[data-state="hidden"]').tap();
 assert.equal(await hotel.count(),0);
 assert.equal(await page.evaluate(()=>fixture.flags[0].audience===session.user.id&&fixture.flags[0].active),true);
 await page.evaluate(async()=>{
  localStorage.removeItem(agendaVisibilityKey());agendaVisibilitySnapshot=null;
  rebuildGenericItinerary();await refreshAgendaVisibility();
 });
 assert.equal(await hotel.count(),0,'personal choice restored on a fresh device');
 await page.locator('#genericItineraryMoreOptions > summary').tap();
 await page.locator('#agendaVisibility summary').tap();
 await page.locator('#agendaVisibility button').tap();
 await hotel.locator('summary').first().tap();
 page.once('dialog',dialog=>dialog.accept());
 await hotel.locator('[data-state="removed"]').tap();
 await hotel.waitFor({state:'detached'});
 assert.equal(await page.evaluate(()=>fixture.flags.some(row=>row.audience==='shared'&&row.active)),true);
 await page.evaluate(()=>{accommodationArrivalEstimates.clear();rebuildGenericItinerary()});
 assert.equal(await hotel.count(),0);
 await page.evaluate(async()=>{await ensureAccommodationArrivalEstimates();rebuildGenericItinerary()});
 assert.equal(await hotel.count(),0);
 assert.equal(await page.evaluate(()=>JSON.stringify(accommodationRows)===fixture.hotel&&JSON.stringify(flightRows)===fixture.flights&&JSON.stringify(flightDocumentLinks)===fixture.documents&&!fixture.writes.length),true);
 await page.locator('#agendaVisibility summary').tap();
 await page.locator('#agendaVisibility button').tap();
 await hotel.waitFor({state:'visible'});
 assert.equal(await hotel.count(),1);
 assert.equal(await page.evaluate(()=>fixture.flags.some(row=>row.active)),false);
 await page.evaluate(()=>{
  accommodationRows=[];accommodationArrivalEstimates.clear();
  manualItineraryRows=[{...fixture.existing[0],title:'Visita',starts_at:'2026-12-26T08:00Z',ends_at:null,status:'planned'}];
  fixture.originalFrom=db.from;fixture.loader=loadManualItineraryItems;
  loadManualItineraryItems=async()=>rebuildGenericItinerary();
  db.from=table=>{
   if(table!=='trip_itinerary_items')throw Error('Unexpected write '+table);
   const filters={};
   const q={eq:(k,v)=>{filters[k]=v;return q},select:()=>q,update:patch=>{q.patch=patch;return q},delete:()=>{q.remove=true;return q},
    then:resolve=>resolve(q.maybeSingle()),maybeSingle:()=>{
     const row=manualItineraryRows[0];
     if(filters.trip_id!==trip.id||filters.id!==row.id)throw Error('Wrong activity');
     if(q.remove)manualItineraryRows=[];
     else if(filters.updated_at===row.updated_at)Object.assign(row,q.patch);
     return {data:row,error:null};
    }};
   return q;
  };
  rebuildGenericItinerary();
 });
 const manual=page.locator('#genericItineraryDays [data-itinerary-key^="manual:"]');
 await manual.locator('[data-itinerary-card-options] summary').tap();
 await manual.locator('[data-itinerary-source]').tap();
 await page.locator('#manualItineraryStartAt').fill('2026-12-27T13:15');
 await page.locator('#saveManualItinerary').tap();
 await page.locator('[data-generic-itinerary-day="2026-12-27"]').tap();
 assert.match(await manual.innerText(),/13:15/);
 await manual.locator('[data-itinerary-card-options] summary').tap();
 page.once('dialog',dialog=>dialog.accept());
 await manual.locator('[data-delete-manual-itinerary]').tap();
 assert.equal(await manual.count(),0);
 await page.evaluate(()=>{
  db.from=fixture.originalFrom;loadManualItineraryItems=fixture.loader;
  genericItinerarySelectedDay='2026-12-26';rebuildGenericItinerary();
 });
 console.log('PASS v131: flight review, hotel arrival, hide, restore, remove, rebuild, manual edit and delete.');
 // A real conflict stays visible even while passenger details are collapsed.
 await page.evaluate(()=>{itineraryProjection.push({...itineraryProjection[0],key:'activity:overlap',sourceType:'activity',sourceId:'21000000-0000-4000-8000-000000000099',title:'Compromís sintètic incompatible',documents:[],flightIdentity:undefined});renderGenericItinerary()});
 await page.locator('[data-flight-journey] [data-journey-conflict]').waitFor({state:'visible'});
 // A different actual flight on the same clock remains a second commitment.
 await page.evaluate(()=>{flightRows[1].flight_number='IB9999';itineraryProjection=normalizedItineraryProjection(trip.id,tripLoadGeneration,session.user.id);renderGenericItinerary()});
 assert.equal(await page.locator('.generic-itinerary-timeline > article').count(),2);
 // Real PDF entry point with the cathedral/optional breakfast evidence.
 await page.evaluate(()=>closeItineraryImport());await page.evaluate(seed);
 await page.evaluate(()=>{
  const old=fixture.existing[0];old.title='Visita a la Catedral de Riga, plaça Doma laukums';old.location_name='Catedral de Riga';old.starts_at='2026-12-27T08:00Z';old.ends_at='2026-12-27T09:00Z';
  const c=fixture.proposal.candidates[0];c.fields.title.value='Catedral de Riga i plaça principal del centre històric';c.fields.location_name.value='Catedral de Riga';c.fields.start_local_time.value='09:30';delete c.fields.end_local_time;
  const b=fixture.proposal.candidates[1];b.fields.title.value='Esmorzar lliure prop del centre';b.fields.start_local_time.value='09:00';b.fields.end_local_time.value='10:00';
 });
 await page.locator('#openItineraryImport').tap();await page.locator('#itineraryImportUpload').tap();await page.locator('#itineraryImportChooseExisting').tap();await page.locator('#itineraryImportExisting').selectOption('20800000-0000-4000-8000-000000000006');await page.locator('#itineraryImportConsent').check();await page.locator('#itineraryImportAnalyze').tap();
 await page.waitForFunction(()=>itineraryImportState?.planning&&!itineraryImportState.preparing&&!itineraryImportState.planningBusy);
 const cathedralComparison=await page.locator('#itineraryImportGuided [data-guided-row="0"]').innerText();
 assert.match(cathedralComparison,/09:30/);
 assert.equal(await page.evaluate(()=>itineraryImportState.reconciliation.decisions.some(d=>d.source_order===0&&d.action==='update')),false,'no automatic replacement of a different day in complete mode');
 assert.equal(await page.locator('#itineraryImportWrite').isDisabled(),true);
 assert.match(await page.locator('[data-guide-choice-select="0"]').innerText(),/10:00/);
 const comparison=page.locator('[data-guide-comparison="0"]');
 assert.match(await comparison.innerText(),/Agenda actual/);assert.match(await comparison.innerText(),/Proposta del PDF/);
 assert.match(await comparison.innerText(),/09:30/);assert.match(await comparison.innerText(),/10:00/);
 assert.match(await comparison.innerText(),/No indicat al PDF/);
 const blocker=page.locator('[data-guide-save-summary] [data-guide-jump="row:0:choice"]');
 await blocker.tap();
 assert.equal(await page.evaluate(()=>document.activeElement?.dataset.guidedRow),'0');
 assert.equal(await page.locator('[data-guide-choice="0"]').evaluate(node=>node.open),true);
 assert.equal(await page.evaluate(()=>fixture.writes.length),0);
 const cathedralUpdate=await page.evaluate(async()=>{
  const s=itineraryImportState,r=s.reconciliation,old=r.existing[0];
  const snapshot=s.api.summarizeItineraryReview(s.review,r.existing);
  const item=snapshot.items.find(item=>item.source_order===0);
  const request=await r.api.prepareReconciliationRequest({...snapshot,items:[item]},{
   ...r,decisions:[{source_order:item.source_order,action:'update',target_id:old.id}],retire:[]
  },{tripId:s.tripId,userId:s.userId,documentId:s.documentId,convertLocalTime:zonedLocalToIso,tripStartDate:trip.start_date,tripEndDate:trip.end_date});
  return {existingEnd:old.ends_at,fields:request.p_changes[0].fields,expected:request.p_expected_existing.find(row=>row.id===old.id)};
 });
 assert.equal(cathedralUpdate.existingEnd,'2026-12-27T09:00Z');
 assert.equal(new Date(cathedralUpdate.fields.starts_at).toISOString(),'2026-12-28T07:30:00.000Z');
 // The reconciliation RPC retains the stored end when a proposed end is absent.
 assert.equal(cathedralUpdate.fields.ends_at,null);
 assert.equal(cathedralUpdate.expected.updated_at,'2026-11-02T12:00Z');
 assert.equal(await page.evaluate(()=>fixture.writes.length),0);
 // Cancellation is history, not part of the active agenda or routes.
 await page.evaluate(()=>{
  closeItineraryImport();agendaCancelledScope=null;
  const make=(key,title,status)=>({key,sourceType:'manual',sourceId:key.split(':')[1],tripId:trip.id,title,eyebrow:'Planning',icon:'📝',status,isCancelled:status==='cancelled',localDate:'2026-12-27',timeLabel:'10:00',timingKind:'date',details:[],tags:[],documents:[]});
  itineraryProjection=[make('manual:live','Safari sintètic vigent','planned'),make('manual:old','Visita sintètica cancel·lada','cancelled')];
  genericItinerarySelectedTripId=trip.id;genericItinerarySelectedDay='2026-12-27';
  fixture.routeKeys=[];
  renderAgendaRoutes=items=>{fixture.routeKeys=items.map(x=>x.key)};
  renderGenericItinerary();
 });
 assert.equal(await page.locator('[data-itinerary-key="manual:live"]').isVisible(),true);
 assert.equal(await page.locator('[data-itinerary-key="manual:old"]').count(),0);
 const moreOptions=page.locator('#genericItineraryMoreOptions');
 if(!await moreOptions.evaluate(n=>n.open))await moreOptions.locator(':scope > summary').tap();
 assert.equal(await page.locator('#agendaToggleCancelled').isVisible(),true);
 await page.locator('#agendaToggleCancelled').tap();
 assert.equal(await page.locator('[data-agenda-cancelled-history] [data-itinerary-key="manual:old"]').isVisible(),true);
 assert.deepEqual(await page.evaluate(()=>fixture.routeKeys),['manual:live']);
 await page.locator('#agendaToggleCancelled').tap();
 assert.equal(await page.locator('[data-itinerary-key="manual:old"]').count(),0);
 assert.equal(await page.evaluate(()=>itineraryProjection.length),2,'historical data remain intact');
 assert.equal(await page.evaluate(()=>fixture.writes.length),0);
 console.log('PASS #210 '+engine+': one IB7848 agenda journey, individual tickets/documents/actions, refresh, different flights, actual cathedral PDF without duration has no preferred date.');
 assert.deepEqual(errors,[]);console.log('PASS #208 '+engine+': real PDF flow, shared-flight projection, before/after, keep/update, guided conflict repair, editing, final cancel/confirm, original tickets unchanged.');
}finally{await browser.close();server.close()}
