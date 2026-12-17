// Mobile Pages build, synthetic Riga–Tallinn tickets; never open a real backend.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {extname,resolve,sep} from 'node:path';
import {pathToFileURL} from 'node:url';

const {chromium}=await import(process.env.PLAYWRIGHT_MODULE?pathToFileURL(process.env.PLAYWRIGHT_MODULE).href:'playwright');
const browser=await chromium.launch({headless:true,...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{})});
const root=resolve('dist');
const mime={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.png':'image/png'};
const server=createServer(async(req,res)=>{
 const path=resolve(root,new URL(req.url,'http://localhost').pathname.replace(/^\/freya-travel\//,'')||'index.html');
 if(!path.startsWith(root+sep)){res.writeHead(404).end();return}
 try{const body=await readFile(path);res.setHeader('content-type',mime[extname(path)]||'application/octet-stream');res.end(body)}
 catch{res.writeHead(404).end()}
});
await new Promise(ready=>server.listen(0,'127.0.0.1',ready));
const url=`http://127.0.0.1:${server.address().port}/freya-travel/`;
const userId='13700000-0000-4000-8000-000000000001';
const trip={id:'13700000-0000-4000-8000-000000000002',name:'Riga + Tallinn · prova',start_date:'2027-01-03',end_date:'2027-01-04',time_zone:'Europe/Riga',is_owner:true,owner_id:userId};
const id=n=>'13700000-0000-4000-8000-'+String(n).padStart(12,'0');
const moment='2027-01-03T08:00:00.000Z',arrival='2027-01-03T12:00:00.000Z';
const transport={trip_id:trip.id,title:'Riga → Tallinn',activity_type:'transport',transport_mode:'bus',transport_service_number:'R12',
  provider:'Synthetic Express',time_zone:'Europe/Riga',transport_arrival_time_zone:'Europe/Tallinn',
  transport_origin_city:'Riga',transport_destination_city:'Tallinn',start_at:moment,end_at:arrival,
  amount:25,currency:'EUR',reservation_status:'reserved',updated_at:moment,created_by:userId};
const rows=[
 {...transport,id:id(3),transport_passengers:'Persona A',transport_seat:'04A',booking_reference:'SYN-A'},
 {...transport,id:id(4),transport_passengers:'Persona B',transport_seat:'04B',booking_reference:'SYN-B'},
];
const docs=['A','B','C'].map((name,i)=>({id:id(6+i),trip_id:trip.id,title:'Bitllet '+name,file_name:name+'.png',
 file_path:trip.id+'/'+name+'.png',mime_type:'image/png',category:'Altres',created_by:userId}));
try{
 const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,locale:'ca',serviceWorkers:'allow'});
 await ctx.route('**/*',route=>route.request().url().startsWith(url)?route.continue():route.abort());
 await ctx.routeWebSocket('**/*',socket=>socket.close());
 const page=await ctx.newPage(),errors=[];
 page.on('pageerror',error=>errors.push(error.message));
 page.setDefaultTimeout(12000);
 await page.clock.setFixedTime(new Date('2027-01-03T07:00:00Z'));
 await page.goto(url);
 await page.locator('#loginCard').waitFor();
 await page.evaluate(async({trip,rows,docs,userId,url,transport})=>{
  const initialLinks=rows.map((row,i)=>({trip_id:trip.id,activity_id:row.id,document_id:docs[i].id,document_role:'ticket'}));
  window.transportFixture={rows,docs,links:initialLinks,signed:[],costs:[]};
  const fixture=transportFixture;
  let revision=0;
  db.rpc=async(name,args)=>{
   if(name==='get_my_trips')return {data:[trip],error:null};
   if(name==='sync_trip_activity_document'){
    fixture.links=fixture.links.filter(link=>link.activity_id!==args.p_activity_id||link.document_role!==args.p_document_role);
    if(args.p_new_document_id)fixture.links.push({trip_id:trip.id,activity_id:args.p_activity_id,document_id:args.p_new_document_id,document_role:args.p_document_role});
   }
   if(name==='ensure_trip_standalone_component_v1')return {data:{component_id:'synthetic-'+args.p_source_id},error:null};
   if(name==='set_trip_component_cost_v1'){fixture.costs.push(args);return {data:{revision:1},error:null}}
   return {data:[],error:null};
  };
  localDocumentReader=(...args)=>db.functions.invoke(...args); // isolated replay below
  Object.defineProperty(db,'functions',{configurable:true,value:{invoke:async(name,options)=>{
   if(name!=='import-reservation')return {data:{},error:null};
   if(options.body.transport_ticket_fields!==true)return {data:{error:'expected_ticket_contract'},error:null};
   const fields={title:transport.title,transport_mode:transport.transport_mode,provider:transport.provider,transport_origin_city:'Riga',
    transport_destination_city:'Tallinn',start_at:'2027-01-03T10:00',end_at:'2027-01-03T14:00',
    transport_passengers:'Persona C',transport_seat:'04C',booking_reference:'SYN-C',amount:'25',currency:'EUR'};
   const proposal={schema_version:1,target_type:'local_transport',source:{kind:'document',document_id:docs[2].id},fields:Object.fromEntries(Object.entries(fields)
    .map(([key,value])=>[key,{value,confidence:'high',evidence:[{kind:'text',excerpt:value,page:1}]}]))};
   return {data:{proposal},error:null};
  }}});
  Object.defineProperty(db,'storage',{configurable:true,value:{from:()=>({createSignedUrl:async path=>{
   fixture.signed.push(path);return {data:{signedUrl:url+'icons/icon-192.png'},error:null};
  }})}});
  db.from=table=>{
   let action,payload,single=false,written=false;
   const filters=new Map();
   const query=new Proxy({}, {get(_,key){
    if(key==='then')return resolve=>{
     const matches=row=>[...filters].every(([field,value])=>row[field]===value);
     let data={
      trip_activities:fixture.rows,trip_activity_documents:fixture.links,travel_documents:fixture.docs,
      trip_stops:[{trip_id:trip.id,id:'riga',canonical_name:'Riga',time_zone:'Europe/Riga'},
        {trip_id:trip.id,id:'tallinn',canonical_name:'Tallinn',time_zone:'Europe/Tallinn'}],
     }[table]||[];
     const updated=action==='update'?data.filter(matches):null;
     if(table==='trip_activities'&&updated?.some(row=>payload.transport_service_number&&
       fixture.rows.some(ticket=>ticket.transport_journey_id===row.id&&ticket.transport_service_number!==payload.transport_service_number))){
      return resolve({data:null,error:{code:'23514',message:'Shared journey incompatible with linked tickets'}});
     }
     if(table==='trip_activities'&&!written&&action){
      written=true;
      if(action==='update')updated.forEach(row=>Object.assign(row,payload,{updated_at:new Date(Date.parse(transport.start_at)+1000*++revision).toISOString()}));
      if(action==='upsert'&&!data.some(row=>row.id===payload.id))data.push({...payload,updated_at:new Date(Date.parse(transport.start_at)+1000*++revision).toISOString()});
      if(action==='insert'){
       const row={...payload,id:crypto.randomUUID(),updated_at:new Date(Date.parse(transport.start_at)+1000*++revision).toISOString()};
       data.push(row);return resolve({data:row,error:null});
      }
     }
     data=updated||data.filter(matches);
     return resolve({data:single?data[0]||null:data,error:null});
    };
    return (...args)=>{
     if(key==='eq')filters.set(args[0],args[1]);
     if(key==='single'||key==='maybeSingle')single=true;
     if(['update','upsert','insert'].includes(key)){action=key;[payload]=args}
     return query;
    };
   }});
   return query;
  };
  db.channel=()=>{
   const channel={on:()=>channel,subscribe:()=>channel,unsubscribe:async()=>{}};
   return channel;
  };
  db.removeChannel=async()=>{};
  await renderSession({access_token:'synthetic-token',user:{id:userId,email:'transport@example.invalid'}});
  await selectTrip(trip.id,{open:true});
 },{trip,rows,docs,userId,url,transport});
 await page.locator('[data-open="itineraryView"]').click();
 const merge=page.locator('#agendaConflictSummary [data-merge-transport-ticket]');
 await merge.waitFor();
 await merge.click();
 await page.locator('#transportMergeCancel').click();
 assert.equal(await page.evaluate(()=>transportFixture.rows.filter(row=>row.transport_journey_id).length),0);
 await merge.click();
 await page.locator('#transportMergeSave').click();
 const itinerary=page.locator('#genericItineraryDays');
 await itinerary.locator('.transport-ticket-list summary').click();
 await page.evaluate(()=>renderGenericItinerary());
 assert.equal(await itinerary.locator('.transport-ticket-list[open]').count(),1);
 assert.equal(await itinerary.locator('.generic-itinerary-entry').count(),1);
 assert.equal(await merge.count(),0);
 for(const [index,name] of ['A','B'].entries()){
  await itinerary.locator(`[data-itinerary-source-id="${rows[index].id}"][data-itinerary-document-role="ticket"]`).click();
  await page.waitForFunction(name=>document.querySelector('#documentViewerTitle').textContent==='Bitllet '+name,name);
  await page.locator('#documentViewerClose').click();
 }
 assert.deepEqual(await page.evaluate(()=>transportFixture.signed),docs.slice(0,2).map(doc=>doc.file_path));
 await page.evaluate(async({transport,id})=>{
  transportFixture.rows.push({...transport,id,transport_service_number:'R13',title:'Un altre servei'});
  await loadActivities(true);
  rebuildGenericItinerary();
 },{transport,id:id(10)});
 await page.locator('#agendaConflictSummary [data-conflict-open]').waitFor();
 assert.equal(await merge.count(),0,'different service remains a conflict without grouping action');

 await page.evaluate(()=>setAppView('localTransportView'));
 const card=page.locator(`[data-local-transport-id="${rows[0].id}"]`);
 await card.locator('.transport-ticket-list summary').click();
 await card.locator(`[data-edit-local-transport="${rows[0].id}"]`).click();
 await page.locator('#localTransportServiceNumber').fill('R99');
 await page.locator('#saveLocalTransport').click();
 const incompatible=page.locator('#localTransportCompatibility');
 await incompatible.waitFor();
 assert.match(await incompatible.textContent(),/Passatgers i bitllets.*separa els bitllets afectats/);
 assert.equal(await page.locator('#localTransportServiceNumber').inputValue(),'R99');
 assert.equal(await page.evaluate(id=>transportFixture.rows.find(row=>row.id===id).transport_service_number,rows[0].id),'R12');
 await page.locator('#cancelLocalTransport').click();
 if(!await card.locator('.transport-ticket-list[open]').count())await card.locator('.transport-ticket-list summary').click();
 await card.locator(`[data-separate-transport-ticket="${rows[1].id}"]`).waitFor();

 await card.locator('[data-add-transport-ticket]').click();
 await page.locator('#localTransportTicketJourney').waitFor();
 assert.match(await page.locator('#localTransportTicketJourney').textContent(),/Riga → Tallinn/);
 await page.locator('#localTransportPassengers').fill('Persona manual');
 await page.locator('#localTransportSeat').fill('05B');
 await page.locator('#saveLocalTransport').click();
 await card.locator('.transport-ticket-list summary').waitFor();
 assert.equal(await page.evaluate(()=>transportFixture.rows.find(row=>row.transport_passengers==='Persona manual').transport_journey_id),rows[0].id);
 await page.locator('#localTransportView [data-import-reservation="local_transport"]').click();
 await page.locator('#reservationImportDocument').selectOption(docs[2].id);
 await page.locator('#reservationImportUseDocument').click();
 await page.locator('#reservationImportApply').click();
 await page.locator('#localTransportJourneySelect').waitFor();
 assert.equal(await page.locator('#localTransportJourneySelect').inputValue(),'');
 assert.equal(await page.locator('#localTransportJourneySelect option[value=new]').textContent(),'Crear un trajecte nou');
 await page.locator('#localTransportJourneySelect').selectOption(rows[0].id);
 assert.equal(await page.locator('#localTransportPassengers').inputValue(),'Persona C');
 assert.equal(await page.locator('#localTransportExpectedAmount').inputValue(),'25');
 await page.locator('#saveLocalTransport').click();
 await card.locator('.transport-ticket-list summary').waitFor();
 await page.waitForFunction(id=>transportFixture.links.some(link=>link.document_id===id),docs[2].id);
 const saved=await page.evaluate(()=>transportFixture.rows.find(row=>row.transport_passengers==='Persona C'));
 assert.equal(saved.transport_journey_id,rows[0].id);
 assert.equal(saved.transport_fare_included,false);
 assert.equal((await page.evaluate(()=>transportFixture.costs)).at(-1).p_expected_amount,25);
 await page.locator('#localTransportView [data-import-reservation="local_transport"]').click();
 await page.locator('#reservationImportDocument').selectOption(docs[2].id);
 await page.locator('#reservationImportUseDocument').click();
 await page.locator('#reservationImportApply').click();
 await page.waitForFunction(()=>document.querySelector('#localTransportMsg').textContent.includes('ja té un bitllet'));
 assert.equal(await page.evaluate(()=>transportFixture.rows.filter(row=>row.transport_passengers==='Persona C').length),1);
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 assert.deepEqual(errors,[]);
 console.log('PASS mobile shared transport: explicit legacy grouping, two private document routes, true overlap, add ticket and ambiguous import with unchanged fare');
}finally{
 await browser.close();
 await new Promise(ready=>server.close(ready));
}
