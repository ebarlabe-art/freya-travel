// Actual Pages build with synthetic Trip Brief, place and proposal responses.
import assert from 'node:assert/strict';
import {mkdir,readFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {extname,resolve,sep} from 'node:path';
import {pathToFileURL} from 'node:url';

const engine=process.env.BUILDER_ENGINE||'chromium';
const playwright=await import(process.env.PLAYWRIGHT_MODULE?pathToFileURL(process.env.PLAYWRIGHT_MODULE).href:'playwright');
const browser=await playwright[engine].launch({headless:true,...(engine==='chromium'&&process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{})});
const root=resolve('dist'),captures=process.env.BUILDER_CAPTURES;
if(captures)await mkdir(captures,{recursive:true});
const mime={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css'};
const server=createServer(async(req,res)=>{
 const path=resolve(root,new URL(req.url,'http://localhost').pathname.replace(/^\/freya-travel\//,'')||'index.html');
 if(!path.startsWith(root+sep)){res.writeHead(404).end();return}
 try{res.setHeader('content-type',mime[extname(path)]||'application/octet-stream');res.end(await readFile(path))}
 catch{res.writeHead(404).end()}
});
await new Promise(ready=>server.listen(0,'127.0.0.1',ready));
const url=`http://127.0.0.1:${server.address().port}/freya-travel/`;
const userId='13703000-0000-4000-8000-000000000001';
try{
 const ctx=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true,locale:'ca',serviceWorkers:'allow'});
 await ctx.route('**/*',route=>route.request().url().startsWith(url)?route.continue():route.abort());
 await ctx.routeWebSocket('**/*',socket=>socket.close());
 const page=await ctx.newPage(),errors=[];
 page.on('pageerror',error=>errors.push(error.message));
 page.setDefaultTimeout(12000);
 await page.clock.setFixedTime(new Date('2026-12-08T10:00:00Z'));
 await page.goto(url);
 await page.locator('#loginCard').waitFor();
 await page.evaluate(async userId=>{
  const seed={id:'13703000-0000-4000-8000-000000000002',owner_id:userId,schema_version:1,trip_id:null,revision:1,updated_at:'2026-12-06T15:00:00Z',
   document:{decisions:{port:{field:'destination',scope:'global',knowledge:'known',origin:'explicit_user',strength:'preference',value:{mode:'known',places:['Lisboa']}}},scopes:{},travelers:{}}};
  window.builderFixture={rows:[seed],patches:[],queries:[],generations:[],bindings:[],loseResponse:false};
  const fixture=builderFixture,receipts=new Map(),generated=new Map();
  const place={canonical_name:'Tallinn',country_code:'EE',kind:'city',timezone_status:'verified',timezone:'Europe/Tallinn',attribution:'Synthetic fixture'};
  const broad={...place,canonical_name:'Austràlia',country_code:'AU',kind:'country',timezone_status:'needs_specific_location',timezone:null};
  const candidatePlace=token=>token==='synthetic-australia'?broad:place;
  db.rpc=async(name,args)=>{
   if(name==='get_my_trips')return {data:[],error:null};
   if(name==='get_place_bindings_v1')return {data:fixture.bindings.filter(binding=>binding.brief_id===args.p_subject.brief_id),error:null};
   if(name==='get_proposals_v1'){
    fixture.queries.push(name);
    return {data:{brief_revision:fixture.rows.find(r=>r.id===args.p_brief)?.revision,generation:generated.get(args.p_brief)||null,proposals:[]},error:null};
   }
   if(name!=='apply_trip_brief_patch_v1')return {data:[],error:null};
   fixture.patches.push(structuredClone(args));
   if(receipts.has(args.p_operation_id))return {data:{brief:structuredClone(receipts.get(args.p_operation_id))},error:null};
   let row=fixture.rows.find(r=>r.id===args.p_brief_id);
   if(!row){
    row={id:args.p_brief_id,owner_id:userId,schema_version:1,trip_id:null,revision:0,document:{decisions:{},scopes:{},travelers:{}}};
    fixture.rows.push(row);
   }
   if(row.revision!==args.p_expected_revision)return {data:null,error:{code:'40001',message:'Synthetic conflict'}};
   for(const field of ['decisions','scopes','travelers']){
    Object.assign(row.document[field],args.p_set[field]);
    for(const id of args.p_remove[field]||[])delete row.document[field][id];
   }
   row.revision++;row.updated_at=new Date().toISOString();
   receipts.set(args.p_operation_id,structuredClone(row));
   if(fixture.loseResponse){fixture.loseResponse=false;throw Error('Synthetic interrupted response');}
   return {data:{brief:structuredClone(row)},error:null};
  };
  Object.defineProperty(db,'functions',{configurable:true,value:{invoke:async(name,options)=>{
   const body=options.body;
   if(name==='place-resolution'){
    if(body.action==='search'){
     if(body.purpose!=='trip_destination')throw Error('Missing trip destination purpose');
     const token=body.text==='Austràlia'?'synthetic-australia':'synthetic-tallinn';
     return {data:{candidates:[{place:candidatePlace(token),candidate_token:token}]},error:null};
    }
    assertPlaceConfirmation(body);
    const binding={id:'synthetic-binding',brief_id:body.subject.brief_id,subject_key:body.subject.key,revision:1,place:candidatePlace(body.candidate_token)};
    fixture.bindings.push(binding);
    return {data:binding,error:null};
   }
   if(name!=='proposal-engine')return {data:{},error:null};
   fixture.generations.push(structuredClone(body));
   generated.set(body.brief_id,{id:'generation-test',brief_revision:body.revision,attempt_number:1,status:'completed'});
   return {data:{status:'completed',generation_id:'generation-test'},error:null};
  }}});
  function assertPlaceConfirmation(body){
   const row=fixture.rows.find(row=>row.id===body.subject.brief_id);
   if(body.action!=='confirm'||!['synthetic-tallinn','synthetic-australia'].includes(body.candidate_token)||body.expected_brief_revision!==row?.revision||body.expected_revision!==0||!body.operation_id)
    throw Error('Unexpected place confirmation request');
  }
  db.from=table=>{
   const filters=new Map();
   let single=false;
   const query=new Proxy({}, {get(_,key){
    if(key==='then')return resolve=>{
     const items=table==='trip_briefs'?fixture.rows:[];
     const data=items.filter(row=>[...filters].every(([field,value])=>row[field]===value)).sort((a,b)=>b.updated_at.localeCompare(a.updated_at));
     return resolve({data:single?structuredClone(data[0]||null):structuredClone(data),error:null});
    };
    return (...args)=>{
     if(key==='eq'||key==='is')filters.set(args[0],args[1]);
     if(key==='maybeSingle'||key==='single')single=true;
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
  await renderSession({access_token:'synthetic-token',user:{id:userId,email:'builder@example.invalid'}});
 },userId);
 const welcome=page.locator('#homeTripsEmpty'),home=page.locator('#tripsHomeView');
 await welcome.waitFor({state:'visible'});
 assert.equal(await welcome.locator('h1').textContent(),'Benvingut a Vola Vola!');
 const firstActions=welcome.locator('[data-first-trip-action]');
 const tileLayout=async tiles=>{
  const geometry=await tiles.evaluateAll(nodes=>nodes.map(n=>{const r=n.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,color:getComputedStyle(n).backgroundColor,overflow:n.scrollWidth>n.clientWidth||n.scrollHeight>n.clientHeight}}));
  assert.ok(geometry.length>=2);
  assert.equal(geometry[0].y,geometry[1].y,'mobile entry cards share the first row');
  assert.ok(geometry[1].x>geometry[0].x);
  assert.ok(geometry.every(g=>g.w>100&&g.h>=44&&!g.overflow),'tiles stay readable without clipping: '+JSON.stringify(geometry));
  assert.equal(new Set(geometry.map(g=>g.color)).size,geometry.length,'each entry has its own pastel tone');
 };
 assert.equal(await firstActions.count(),4);
 assert.equal(await home.locator('#homeTripsHero').isVisible(),false);
 assert.equal(await home.locator('[data-home-view=joinTripView]').isVisible(),false);
 assert.equal(await home.locator('#openOfflineDocManagerHome').isVisible(),true);
 for(const width of [390,320]){
  await page.setViewportSize({width,height:844});
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  for(const height of await firstActions.evaluateAll(nodes=>nodes.map(node=>node.getBoundingClientRect().height)))assert.ok(height>=44);
  await tileLayout(firstActions);
 }
 await page.setViewportSize({width:390,height:844});
 if(captures)await page.screenshot({path:resolve(captures,'benvinguda-v127.png'),fullPage:true,animations:'disabled'});
 await welcome.locator('[data-first-trip-action=join]').click();
 await page.locator('#inviteInput').waitFor();
 await page.locator('#joinTripView [data-builder-back]').click();await welcome.waitFor();
 await welcome.locator('[data-first-trip-action=manual]').click();
 await page.locator('#createTripForm').waitFor();
 await page.locator('#manualTripView [data-builder-back]').click();await welcome.waitFor();
 assert.equal(await page.evaluate(()=>builderFixture.patches.length),0,'Welcome, join and manual navigation must not create drafts');
 await page.evaluate(()=>{trips=[{id:'synthetic-existing',name:'Existing trip',start_date:'2027-01-01',end_date:'2027-01-02',time_zone:'Europe/Madrid'}];renderTripsHome()});
 assert.equal(await welcome.isVisible(),false);
 assert.equal(await home.locator('#homeTripsHero').isVisible(),true);
 assert.equal(await home.locator('[data-home-view=joinTripView]').isVisible(),true);
 for(const width of [320,390]){await page.setViewportSize({width,height:844});await tileLayout(home.locator('#homeTripDoors > [data-home-view]'));assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true)}
 await page.evaluate(()=>{
   trips=[['Riga + Tallinn','2026-12-24','2027-01-03'],['Sri Lanka + Maldives','2027-08-03','2027-08-22'],['Londres','2025-06-11','2025-06-14'],['Vall d’Aran','2024-06-11','2024-06-14']].map(([name,start_date,end_date],i)=>({name,start_date,end_date,id:'demo-'+i,is_owner:true,time_zone:'Europe/Madrid'}));
   renderTripsHome();window.scrollTo(0,0);
 });
 for(const [width,height] of [[320,700],[390,844],[768,1024],[1280,920]]){
   await page.setViewportSize({width,height});
   await page.evaluate(()=>Promise.all([...document.querySelectorAll('#tripsHomeView img')].map(img=>img.decode())));
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
   assert.equal(await home.locator('.me-feature strong').textContent(),'Riga + Tallinn');
   assert.equal(await home.locator('#meCards button').count(),2);
   if(captures)await page.screenshot({path:resolve(captures,'me01-'+width+'.png'),animations:'disabled'});
 }
 await page.setViewportSize({width:390,height:844});
 await home.locator('#meNavTrips').click();
 assert.equal(await home.locator('#meCards button').count(),3);
 await home.locator('#meAll').click();
 await home.locator('#meNavProfile').click();
 assert.equal(await home.locator('#meProfile p').textContent(),'builder@example.invalid');
 assert.ok(await home.locator('#meOffline').isVisible());
 await home.locator('#meProfile [data-me-close]').click();
 await page.evaluate(()=>{trips[1].start_date='2026-12-01';renderTripsHome()});
 assert.equal(await home.locator('.me-feature strong').textContent(),'Sri Lanka + Maldives');
 assert.equal(await home.locator('.me-feature small').textContent(),'Viatge en curs');
 await home.locator('.me-more').click();
 assert.equal(await home.locator('#meOptionsTitle').textContent(),'Sri Lanka + Maldives');
 await home.locator('#meOptions [data-me-close]').click();
 await page.evaluate(()=>{trips=[];renderTripsHome()});await welcome.waitFor();
  const entry=page.locator('#designTripView'),options=entry.locator('.builder-entry-options > button');
 await page.locator('#tripsHomeView [data-home-view=designTripView]').click();
 await entry.locator('[data-resume-brief]').waitFor();
 assert.deepEqual(await options.locator('strong').allTextContents(),['Inspira’m','Dissenya’m el viatge','Organitza’m el viatge']);
 assert.deepEqual(await options.locator('.builder-entry-label > span').allTextContents(),[
  'Ajuda’m a descobrir destinacions a partir del que em ve de gust.',
  'Ja sé on vull anar. Ajuda’m a construir el meu viatge.',
  'Ja tinc el viatge preparat o el vull preparar pel meu compte. Ajuda’m a tenir-ho tot a mà i acompanya’m durant l’aventura.',
 ]);
 for(const width of [320,390]){await page.setViewportSize({width,height:844});await tileLayout(options);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true)}
 const heights=await options.evaluateAll(nodes=>nodes.map(node=>node.getBoundingClientRect().height));
 assert.equal(new Set(heights).size,1);
 if(captures){
  await page.mouse.move(0,0);
  await page.screenshot({path:resolve(captures,'entrada-builder.png'),fullPage:true,animations:'disabled'});
 }
 await options.nth(2).click();
 await page.locator('#createTripForm').waitFor();
 assert.equal(await page.evaluate(()=>builderFixture.patches.length),0);
 await page.locator('#manualTripView [data-builder-back]').click();
 await entry.waitFor();
 await page.evaluate(()=>history.forward());
 await page.locator('#createTripForm').waitFor();
 await page.locator('#manualTripView [data-builder-back]').click();
 await options.nth(0).click();
 await page.locator('#builderNotes').waitFor();
 await page.waitForFunction(()=>!document.querySelector('#builderProposals').disabled);
 const optionGroup=page.locator('#builderInspireOptions');
 assert.equal(await optionGroup.locator('details[open]').count(),0);
 assert.equal(await page.locator('#builderAdvanced[open]').count(),0);
 assert.equal(await page.locator('#builderHardNotes').isVisible(),false);
 assert.equal(await page.locator('#builderProposals').textContent(),'✨ Inspira’m');
 if(captures)await page.screenshot({path:resolve(captures,'inspiram.png'),fullPage:true,animations:'disabled'});
 assert.ok(await page.evaluate(()=>{
  const ordered=['builderNotes','builderWhen','builderBudget','builderInspirePreferences','builderAdvanced','builderSave','builderProposals'].map(id=>document.getElementById(id));
  return ordered.slice(1).every((node,index)=>ordered[index].compareDocumentPosition(node)&Node.DOCUMENT_POSITION_FOLLOWING)&&
    ordered.at(-1)===document.querySelector('#builderEditorPanel').lastElementChild;
 }));

 await page.locator('[data-inspire-example=promptRail]').click();
 assert.match(await page.locator('#builderNotes').inputValue(),/Un cap de setmana en tren/);
 await optionGroup.locator('summary').nth(0).click();
 await page.locator('#inspireDays').fill('4');
 await optionGroup.locator('summary').nth(0).click();
 await optionGroup.locator('summary').nth(1).click();
 await page.locator('#inspireAmount').fill('500');
 await optionGroup.locator('summary').nth(1).click();
 await optionGroup.locator('summary').nth(2).click();
 await page.locator('[data-inspire-interest=gastronomy]').click();
 if(captures)await page.screenshot({path:resolve(captures,'inspiram-preferencies.png'),fullPage:true,animations:'disabled'});
 await page.locator('#builderSave').click();
 await page.getByText('Esborrany desat.',{exact:true}).waitFor();
 assert.equal(await page.evaluate(()=>builderFixture.generations.length),0);
 const inspirationId=await page.evaluate(()=>builderRow.id);
 await page.locator('#builderEditorBack').click();
 const projects=entry.locator('[data-resume-brief]');
 const inspiration=entry.locator(`[data-resume-brief="${inspirationId}"]`);
 await projects.filter({hasText:'Lisboa'}).click();
 await page.locator('#builderLive [data-block]').waitFor();
 assert.equal(await optionGroup.isVisible(),false,'an existing project without an inspiration mode keeps the full editor');
 await page.locator('#builderEditorBack').click();
 await inspiration.click();
 await page.locator('#builderNotes').waitFor();
 await page.waitForFunction(()=>!document.querySelector('#builderProposals').disabled);
 assert.equal(await optionGroup.isVisible(),true,'opening another project does not erase the compact inspiration mode');
 assert.match(await page.locator('#builderNotes').inputValue(),/Un cap de setmana en tren/);
 assert.equal(await page.locator('#inspireDays').inputValue(),'4');
 assert.equal(await page.locator('#inspireAmount').inputValue(),'500');
 assert.equal(await page.locator('[data-inspire-interest=gastronomy]').getAttribute('aria-pressed'),'true');
 assert.equal(await page.evaluate(()=>builderFixture.rows.length),2,'resuming must not create another draft');
 await page.evaluate(()=>history.back());
 await entry.waitFor();
 await inspiration.click();
 await page.waitForFunction(()=>!document.querySelector('#builderProposals').disabled);

 const advanced=page.locator('#builderAdvanced');
 await advanced.locator('summary').first().click();
 await advanced.locator('[data-block]').selectOption('destination');
 const destination=advanced.locator('form[data-form=destination]');
 await destination.locator('textarea').fill('Tallinn');
 await destination.locator('button[type=submit],button:not([type])').first().click();
 await page.getByText('Esborrany desat.',{exact:true}).waitFor();
 const revisionBeforePlace=await page.evaluate(()=>builderRow.revision);
 await page.locator('#builderPlacesOpen').click();
 await page.locator('#builderPlaces [data-place-search]').click().catch(async error=>{
  console.error('Place controls did not open',errors,await page.evaluate(()=>({
   message:document.querySelector('#builderMessage').textContent,
   placeMessage:document.querySelector('#builderPlaces').textContent,
   fields:Object.values(builderRow.document.decisions).map(decision=>decision.field),
  })));
  throw error;
 });
 await page.locator('#builderPlaces [data-place-results] button').click();
 await page.waitForFunction(()=>builderFixture.bindings.length===1&&!document.querySelector('#builderPlaces').childElementCount);
 assert.equal(await optionGroup.isVisible(),true,'confirmed places reopen the compact inspiration editor');
 assert.equal(await page.locator('#builderProposals').textContent(),'✨ Inspira’m');
 assert.equal(await page.locator('#inspireDays').inputValue(),'4');
 assert.equal(await page.evaluate(()=>builderRow.revision),revisionBeforePlace);
 await advanced.locator('summary').first().click();

 await page.setViewportSize({width:320,height:700});
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 await page.locator('#builderNotes').fill('Un cap de setmana en tren i mercats locals.');
 await page.evaluate(()=>builderFixture.loseResponse=true);
 await page.locator('#builderProposals').click();
 await page.locator('#builderRetry').waitFor();
 assert.equal(await page.evaluate(()=>builderFixture.generations.length),0,'never generate from an unverified save');
 await page.locator('#builderRetry').click();
 await page.getByText('Esborrany desat.',{exact:true}).waitFor();
 await page.locator('#builderProposals').click();
 await page.waitForFunction(()=>builderFixture.generations.length===1);
 assert.deepEqual(await page.evaluate(()=>{
  const {patches,generations,rows}=builderFixture,generate=generations[0],saved=rows.find(row=>row.id===generate.brief_id);
  return [patches.at(-1).p_operation_id===patches.at(-2).p_operation_id,generate.revision===saved.revision,
   Object.values(saved.document.decisions).find(d=>d.field==='notes').value];
 }),[true,true,'Un cap de setmana en tren i mercats locals.']);

 await page.locator('#proposalBack').click();
 await page.locator('#builderEditorBack').click();
 await page.setViewportSize({width:390,height:844});
 await options.nth(1).click();
 await page.locator('#builderDestinations').waitFor();
 const designAction=page.getByRole('button',{name:'Dissenya’m el viatge',exact:true});
 await designAction.click();
 await page.getByText('Indica almenys una destinació.').waitFor();
 assert.equal(await page.evaluate(()=>builderFixture.generations.length),1);
 const designId=await page.evaluate(()=>builderRow.id);
 await page.locator('#builderDestinations').fill('Austràlia\nTallinn, Estònia');
 await page.locator('#builderWhen summary').click();
 await page.locator('#inspireDays').fill('5');
 await page.locator('#builderWhen summary').click();
 for(const piece of ['flights','accommodation','itinerary','transport','food'])await page.locator(`[data-design-piece="${piece}"]`).click();
 await page.locator('[data-design-piece=transport]').click();
 await page.locator('#builderBudget summary').click();
 await page.locator('#inspireAmount').fill('780');
 await page.locator('#builderBudget summary').click();
 await page.locator('#builderNotes').fill('Allotjament cèntric i tardes amb temps lliure.');
 await page.locator('#builderHardNotes').check();
 await page.locator('#builderSave').click();
 await page.getByText('Esborrany desat.',{exact:true}).waitFor();
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 assert.equal(await advanced.locator('[data-block] option[value=destination], [data-block] option[value=multidestination]').count(),0);
 if(captures)await page.screenshot({path:resolve(captures,'dissenyam-el-viatge.png'),fullPage:true,animations:'disabled'});

 await page.locator('#builderVerifyDestinations').click();
 const verifiers=page.locator('#builderDesignPlaces > section');
 await verifiers.nth(1).locator('[data-place-search]').waitFor();
 assert.deepEqual(await verifiers.locator('input').evaluateAll(nodes=>nodes.map(node=>node.value)),['Austràlia','Tallinn, Estònia']);
 await verifiers.nth(0).locator('[data-place-search]').click();
 await verifiers.nth(0).locator('[data-place-results] button').click();
 await verifiers.nth(0).getByRole('status').filter({hasText:/Lloc seleccionat: Austràlia.*Fus horari pendent/}).waitFor();
 await verifiers.nth(1).locator('[data-place-search]').click();
 await verifiers.nth(1).locator('[data-place-results] button').click();
 await verifiers.nth(1).getByText(/Lloc seleccionat: Tallinn/).waitFor();
 assert.equal(await page.locator('#builderDestinations').isVisible(),true);
 assert.equal(await designAction.isVisible(),true);
 if(captures)await page.screenshot({path:resolve(captures,'dissenyam-verificacio.png'),fullPage:true,animations:'disabled'});
 await page.setViewportSize({width:320,height:700});
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 await page.setViewportSize({width:390,height:844});
 await page.locator('#builderEditorBack').click();
 await projects.filter({hasText:'Lisboa'}).click();
 await page.locator('#builderLive [data-block]').waitFor();
 await page.locator('#builderEditorBack').click();
 await entry.locator(`[data-resume-brief="${designId}"]`).click();
 await page.locator('#builderDestinations').waitFor();
 assert.match(await page.locator('#builderDestinations').inputValue(),/Austràlia\nTallinn, Estònia/);
 await page.locator('#builderVerifyDestinations').click();
 await verifiers.nth(0).getByRole('status').filter({hasText:/Lloc seleccionat: Austràlia.*Fus horari pendent/}).waitFor();
 await verifiers.nth(1).getByRole('status').filter({hasText:/Lloc seleccionat: Tallinn/}).waitFor();
 assert.equal(await page.locator('[data-design-piece=food]').getAttribute('aria-pressed'),'true');
 assert.equal(await page.locator('[data-design-piece=transport]').getAttribute('aria-pressed'),'false');
 assert.equal(await page.locator('#builderHardNotes').isChecked(),true);
 await designAction.click();
 await page.waitForFunction(()=>builderFixture.generations.length===2);
 assert.deepEqual(await page.evaluate(()=>{
  const {generations,rows}=builderFixture,generated=generations.at(-1),saved=rows.find(row=>row.id===generated.brief_id);
  const decisions=Object.values(saved.document.decisions);
  return [generated.revision===saved.revision,decisions.find(d=>d.field==='custom.planning_focus').value,decisions.find(d=>d.field==='notes').strength];
 }),[true,'flights,accommodation,itinerary,food','hard']);
 await page.locator('#proposalBack').click();
 await page.locator('#builderEditorBack').click();
 await entry.waitFor();
 await page.evaluate(()=>startBuilder('idea'));
 await page.locator('#builderLive [data-block]').waitFor();
 assert.equal(await page.locator('#builderLive [data-block]').inputValue(),'notes','legacy mode continues to use the same editor');
 assert.deepEqual(errors,[]);
 console.log(`PASS mobile UX-02 (${engine}): equal options, existing routes, compact mode across projects and place confirmation, and proposal generation after an acknowledged save`);
}finally{
 await browser.close();
 await new Promise(ready=>server.close(ready));
}
