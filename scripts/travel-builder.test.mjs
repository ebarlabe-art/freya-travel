import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import * as api from '../domain/travel-builder.mjs';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const code=html.split('// TRAVEL_BUILDER_UI_START')[1].split('// TRAVEL_BUILDER_UI_END')[0].replace(/^ —[^\n]*\n/,'');
const row=(id='brief',fields={})=>({id,owner_id:'u',schema_version:1,trip_id:null,revision:1,updated_at:'2026-09-26T10:00:00Z',document:{decisions:{},scopes:{},travelers:{}},...fields});
const memory=()=>{const map=new Map();return {getItem:k=>map.get(k)||null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)}};
const known=(field,value)=>({field,scope:'global',knowledge:'known',origin:'explicit_user',strength:'preference',value});
test('Builder entry and inspiration copy covers all five supported languages',()=>{
 const labels=['Inspira’m','Inspírame','Inspire me','Inspirez-moi','Ispirami'];
 const keys=Object.keys(api.builderEntryCopy('ca'));
 for(const [index,language] of ['ca','es','en','fr','it'].entries()){
   const copy=api.builderEntryCopy(language);
   assert.equal(copy.inspire,labels[index]);
   assert.deepEqual(Object.keys(copy),keys);
   assert.ok(Object.values(copy).every(value=>typeof value==='string'&&value.trim()));
 }
});
function harness(){
 const nodes=new Map();const $=id=>{if(!nodes.has(id))nodes.set(id,{value:'',textContent:'',innerHTML:'',disabled:false,classList:{add(){},toggle(){},contains(){return false}},querySelectorAll:()=>[],setAttribute(){},removeAttribute(){}});return nodes.get(id)};
 const listeners={};const context=vm.createContext({dashboardText:key=>key,setInterval,clearInterval,console,Date,session:{user:{id:'u'}},sessionStorage:memory(),localStorage:memory(),confirm:()=>true,history:{state:null,length:1,pushState(s){this.state=s;this.length++},replaceState(s){this.state=s},back(){this.backCalled=true}},window:{addEventListener:(event,fn)=>listeners[event]=fn},photoNavigation:null,photoHistoryPending:false,handlePhotoHistory:()=>{},handleTravelBookHistory:()=>false,handleHomeTripPopState:()=>false,document:{querySelectorAll:()=>[]},$,esc:v=>String(v??''),db:{},visibleAppView:()=>context.view||'designTripView',setAppView:view=>context.view=view});
 vm.runInContext(code,context);
 vm.runInContext(html.slice(html.indexOf('function handleFreyaPopState('),html.indexOf('function resetPhotoNavigation(')),context);
 context.loadBuilderApi=async()=>api;
 return {s:context,$,listeners,get:value=>vm.runInContext(value,context)};
}
function server(rows=[]){
 const calls=[];const client={rpc:async(name,payload)=>{
  calls.push({name,payload:structuredClone(payload)});
  let r=rows.find(r=>r.id===payload.p_brief_id);if(!r){r=row(payload.p_brief_id);rows.push(r)}
  if(payload.p_set.decisions)Object.assign(r.document.decisions,payload.p_set.decisions);
  r.revision++;return {data:{brief:structuredClone(r)}};
 },from:table=>{
  assert.equal(table,'trip_briefs');const filters={};let range=[0,99];
  const q={select:()=>q,eq:(k,v)=>{filters[k]=v;return q},is:(k,v)=>{filters[k]=v;return q},order:()=>q,range:(a,b)=>{range=[a,b];return q},maybeSingle:async()=>({data:rows.find(r=>r.id===filters.id)||null}),then:(a,b)=>Promise.resolve({data:rows.filter(r=>Object.entries(filters).every(([k,v])=>r[k]===v)).slice(range[0],range[1]+1)}).then(a,b)};
  return q;
 }};
 return {client,calls,rows};
}
test('known facts are truthful; unknown or unconfirmed destination never becomes a title',()=>{
 const r=row();assert.equal(api.briefLabel(r),'Viatge en preparació');
 r.document.decisions.dest={field:'destination',scope:'global',knowledge:'unknown',origin:'explicit_user'};
 assert.equal(api.briefLabel(r),'Viatge en preparació');
 r.document.decisions.dest=known('destination',{mode:'partial',places:['Riga','Tallinn']});
 r.document.decisions.dates=known('dates',{mode:'exact',start:'2026-12-26',end:'2027-01-02'});
 assert.match(api.briefLabel(r),/Riga \+ Tallinn.*2026-12-26/);
 r.document.decisions.dest.origin='interpreted_from_user';assert.doesNotMatch(api.briefLabel(r),/Riga/);
});
test('multiple drafts, owner filtering, open-only, recent order and paginated list',async()=>{
 const rows=Array.from({length:103},(_,i)=>row('r'+i,{updated_at:`2026-09-${String(i%20+1).padStart(2,'0')}T10:00:00Z`}));
 rows.push(row('alien',{owner_id:'other'}),row('formalized',{trip_id:'trip'}));
 const result=await api.listOpenBriefs(server(rows).client,'u');
 assert.equal(result.length,103);assert.ok(result.every(r=>r.owner_id==='u'&&r.trip_id===null));
 assert.ok(result.every((r,i)=>!i||result[i-1].updated_at>=r.updated_at));
 assert.deepEqual(await api.listOpenBriefs(server().client,'u'),[]);
});
test('three doors each create a new brief via TB01 only; resume never creates',async()=>{
 const {client,calls}=server(),store=memory(),c=new api.BuilderSession(client,'u',store),ids=[];
 for(const mode of Object.keys(api.builderModes)){c.prepareStart(mode);ids.push((await c.execute()).id)}
 assert.equal(new Set(ids).size,3);assert.ok(calls.every(c=>c.name==='apply_trip_brief_patch_v1'));
 await api.loadOwnedBrief(client,'u',ids[0]);assert.equal(calls.length,3);
 await assert.rejects(api.loadOwnedBrief(client,'other',ids[0]),/disponible/);
});
test('lost response and refresh reuse exact creation command and operation identity',async()=>{
 const storage=memory();let count=0;const calls=[];const client={rpc:async(name,payload)=>{calls.push(structuredClone(payload));if(++count===1)throw Error('network');return {data:{brief:row(payload.p_brief_id)}}}};
 let c=new api.BuilderSession(client,'u',storage);c.prepareStart('inspire');
 await assert.rejects(c.execute(),/network/);c=new api.BuilderSession(client,'u',storage);
 assert.throws(()=>c.prepareStart('idea'),/pendent/);await c.execute();assert.deepEqual(calls[0],calls[1]);assert.equal(c.state.pending,undefined);
 assert.equal(new api.BuilderSession(client,'other',storage).state.route,undefined);
});
test('notes use existing field, provenance, original CAS, stable retry and hard protection',async()=>{
 const r=row();r.document.decisions.existing=known('notes','Original');r.revision=8;
 const command=api.notesPatch(r,'Vull neu i Nadal.');
 assert.equal(command.p_expected_revision,8);assert.equal(command.p_set.decisions.existing.value,'Vull neu i Nadal.');
 assert.equal(command.p_set.decisions.existing.origin,'explicit_user');assert.equal(command.p_set.decisions.existing.field,'notes');
 r.document.decisions.existing.strength='hard';assert.throws(()=>api.notesPatch(r,'Nou'),/confirmar/);
 assert.deepEqual(api.notesPatch(r,'Nou',true).p_confirm_hard,['existing']);
 assert.deepEqual(api.notesPatch(r,'',true).p_remove,{decisions:['existing']});
 assert.throws(()=>api.notesPatch(r,'a'.repeat(2001),true),/2.000/);
});
test('storage failure prevents sending; timeout does not manufacture another command',async()=>{
 const c=new api.BuilderSession({rpc:()=>assert.fail()},'u',{getItem:()=>null,setItem:()=>{throw Error('quota')}});
 assert.throws(()=>c.prepareStart('idea'),/quota/);
 await assert.rejects(api.withBriefTimeout(new Promise(()=>{}),2),/mateixa/);
});
test('double tap on a door creates only one draft and never an operational trip',async()=>{
 const h=harness(),backend=server();h.s.db=backend.client;
 await Promise.all([h.s.startBuilder('inspire'),h.s.startBuilder('inspire')]);
 assert.equal(backend.calls.length,1);assert.equal(h.s.view,'builderView');assert.equal(h.get('builderRow.owner_id'),'u');
 assert.equal(backend.rows[0].trip_id,null);
});
test('resume partial brief shows known destination, notes, no new writes or repeated destination question',async()=>{
 const r=row();r.document.decisions.dest=known('destination',{mode:'known',places:['Riga']});r.document.decisions.notes=known('notes','M’agrada la neu');
 const h=harness(),backend=server([r]);h.s.db=backend.client;
 await h.s.resumeBuilder(r.id,'destination');
 assert.equal(backend.calls.length,0);assert.equal(h.$('builderNotes').value,'M’agrada la neu');
 assert.match(h.$('builderKnown').textContent,/Riga/);assert.match(h.$('builderPrompt').textContent,/Què més/);
});
test('opening another draft preserves the previous navigation mode by account and brief',async()=>{
 const h=harness(),backend=server([row('inspiration'),row('other-project')]);h.s.db=backend.client;
 h.s.localStorage.setItem('freya-builder-nav-v1:u',JSON.stringify({active:false,brief:'inspiration',mode:'inspire',revision:1}));
 await h.s.resumeBuilder('other-project','destination');
 assert.equal(h.s.builderPointer().brief,'other-project');
 assert.equal(h.s.builderResumeMode('inspiration'),'inspire');
 const reopened=harness();reopened.s.localStorage=h.s.localStorage;reopened.s.db=backend.client;
 await reopened.s.resumeBuilder('inspiration');
 assert.equal(reopened.get('builderMode'),'inspire');
 assert.equal(backend.calls.length,0);
 reopened.s.session={user:{id:'another-account'}};
 assert.equal(reopened.s.builderResumeMode('inspiration'),'resume');
});
test('CAS conflict keeps typed text and requires explicit reload; deleted brief cannot be resumed',async()=>{
 const h=harness(),backend=server([row()]);h.s.db=backend.client;await h.s.resumeBuilder('brief');
 h.$('builderNotes').value='Text local';h.s.db.rpc=async()=>({error:{code:'40001',message:'Conflict'}});
 await h.s.saveBuilderNotes({preventDefault(){}});
 assert.equal(h.$('builderNotes').value,'Text local');assert.equal(h.get('builderConflict'),true);
 assert.equal(h.$('builderSave').disabled,true);assert.match(h.$('builderMessage').textContent,/altre lloc/);
 const other=harness();other.s.db=server().client;await other.s.resumeBuilder('deleted');assert.equal(other.get('builderRow'),null);
 assert.match(other.$('builderListMessage').textContent,/no està disponible/);
});
test('pending operation survives refresh and restoration never writes until retry',async()=>{
 const h=harness(),backend=server();h.s.db=backend.client;
 const c=new api.BuilderSession(backend.client,'u',h.s.sessionStorage);c.prepareStart('idea');
 await h.s.restoreBuilderSession();assert.equal(h.s.view,'builderView');assert.equal(backend.calls.length,0);
 assert.equal(h.$('builderNotes').disabled,true);await h.s.runBuilderPending();assert.equal(backend.calls.length,1);
});
test('logout during slow create cannot paint next user UI',async()=>{
 const h=harness();let finish;h.s.db={rpc:(name,p)=>new Promise(resolve=>finish=()=>resolve({data:{brief:row(p.p_brief_id)}}))};
 const pending=h.s.startBuilder('idea');await new Promise(resolve=>setImmediate(resolve));
 h.s.resetBuilderUi();h.s.session={user:{id:'other'}};finish();await pending;
 assert.equal(h.get('builderRow'),null);assert.equal(h.$('builderNotes').value,'');
});
test('Home groups active/future/past without changing trip data or selection',()=>{
 const h=harness(),trips=[{id:'past',start_date:'2026-01-01',end_date:'2026-01-02'},{id:'future',start_date:'2027-01-01',end_date:'2027-01-02'},{id:'now',start_date:'2026-09-25',end_date:'2026-09-27'}];
 trips.forEach(t=>t.time_zone='Europe/Madrid');const before=JSON.stringify(trips),groups=h.s.homeTripGroups(trips,'2026-09-26T12:00:00Z');
 assert.equal(groups.map(g=>g.label).join(','),'En curs,Propers,Passats');assert.equal(groups[0].rows[0].id,'now');assert.equal(JSON.stringify(trips),before);
});
test('separate views, complete manual form, old Search entry removed, backend intact',()=>{
 assert.match(html,/id="designTripView"/);assert.match(html,/id="manualTripView"/);assert.match(html,/id="builderView"/);
 const home=html.split('id="tripsHomeView"')[1].split('id="designTripView"')[0];assert.doesNotMatch(home,/createTripForm|tripSearchForm/);
 const manual=html.split('id="manualTripView"')[1].split('id="builderView"')[0];
 assert.match(manual,/id="createTripForm"[\s\S]*id="tripDestination"[\s\S]*id="addTripDestination"[\s\S]*id="tripStopsList"[\s\S]*id="createTrip"[\s\S]*<\/form>/);
 assert.doesNotMatch(manual,/tripTimeZone|Selecciona una zona horària/);
 assert.match(html,/create_trip_with_stops_v1/);assert.match(html,/data-delete-brief/);
 assert.match(html,/Organitza’m el viatge/);assert.match(html,/data-home-view="manualTripView"/);assert.match(manual,/No cal tenir vols, hotel ni activitats reservats/);assert.match(html,/Crear el viatge/);
 assert.doesNotMatch(html,/Buscar amb Freya|createTripSearchMethod|tripSearchForm/);
 assert.match(html,/db\.rpc\('create_trip_with_stops_v1'/);assert.ok(readFileSync(new URL('../supabase/functions/travel-search/index.ts',import.meta.url),'utf8'));
 assert.doesNotMatch(code,/initialize_generic_trip_checklist|create_trip_v2|selectTrip\(/);
});
test('Back is owner-scoped, guards dirty state, ignores photo history and restored entry has safe fallback',async()=>{
 const h=harness();h.s.db=server([row()]).client;await h.s.resumeBuilder('brief','resume',true);
 assert.equal(h.s.history.state.builderNav.depth,0);h.s.builderBack('designTripView');assert.equal(h.s.history.backCalled,undefined);assert.equal(h.s.view,'designTripView');
 h.listeners.popstate({state:{freyaPhoto:{token:'photo'}}});assert.equal(h.s.view,'designTripView');
 h.listeners.popstate({state:{builderNav:{owner:'other',view:'tripsHomeView'}}});assert.equal(h.s.view,'designTripView');
});
test('Home popstate never hijacks NAV-01 return or operational trip views',()=>{
 const h=harness();for(const view of ['photosView','genericDashboardView','itineraryView','documentsView']){
  h.s.view=view;h.listeners.popstate({state:{builderNav:{owner:'u',view:'tripsHomeView'}}});assert.equal(h.s.view,view);
 }
});
test('manual create supports multiple verified stops and only opens after atomic server confirmation',async()=>{
 const handler=html.slice(html.indexOf("let manualTripStops="),html.indexOf("$('joinTrip').onclick="));
 const h=harness();let rpc,refresh;
 Object.assign(h.s,{dashboardText:key=>key,builderLanguage:()=> 'ca',msg(){},console,trips:[],refreshTrips:async options=>{refresh=options;h.s.trips=[{id:'new-trip'}];return true},document:{...h.s.document,createElement:()=>({type:'',textContent:'',innerHTML:'',onclick:null})}});
 h.$('tripName').value='';h.$('tripStartDate').value='2027-04-01';h.$('tripEndDate').value='2027-04-04';h.$('createTripForm').reset=()=>{};
 const places=[
  {canonical_name:'Roma',administrative_area:'Lazio',country_code:'IT',timezone_status:'verified',timezone:'Europe/Rome',provider:'geoapify',provider_place_id:'rome',latitude:41.9,longitude:12.5},
  {canonical_name:'Florència',administrative_area:'Toscana',country_code:'IT',timezone_status:'verified',timezone:'Europe/Rome',provider:'geoapify',provider_place_id:'florence',latitude:43.77,longitude:11.25}
 ];
 let search=0;h.s.db={functions:{invoke:async()=>({data:{candidates:[{place:places[search++]}]}})},rpc:async(name,payload)=>{rpc={name,payload};return {data:[{id:'new-trip'}]}}};
 vm.runInContext(handler,h.s);
 h.$('tripDestination').value='Roma, Itàlia';await h.s.resolveAndAddManualTripStop();
 h.$('tripDestination').value='Florència, Itàlia';await h.s.resolveAndAddManualTripStop();
 await h.$('createTripForm').onsubmit({preventDefault(){}});
 assert.equal(rpc.name,'create_trip_with_stops_v1');assert.equal(rpc.payload.p_stops.length,2);
 assert.equal(rpc.payload.p_stops[0].time_zone,'Europe/Rome');assert.equal(rpc.payload.p_stops[1].provider_place_id,'florence');
 assert.equal(refresh.preferredTripId,'new-trip');assert.equal(refresh.open,true);assert.equal(h.$('createTrip').disabled,false);
});
test('PWA caches both TB01 and TB02 modules, legacy entries and reminder handlers remain',()=>{
 const sw=readFileSync(new URL('../sw.js',import.meta.url),'utf8');
 assert.match(sw,/\.\/domain\/travel-builder\.mjs/);assert.match(sw,/\.\/domain\/trip-brief\.mjs/);
 assert.match(sw,/freya-travel-v1.5\/itinerary.html/);assert.match(sw,/notificationclick/);
});
test('cannot forget a pending identity on storage read failure or post-response write failure',async()=>{
 assert.throws(()=>new api.BuilderSession({},'u',{getItem:()=>{throw Error('storage unavailable')}}),/storage unavailable/);
 const storage=memory(),set=storage.setItem;let writes=0,calls=[];
 storage.setItem=(k,v)=>{writes++;if(writes===3)throw Error('quota after response');set(k,v)};
 const client={rpc:async(name,p)=>{calls.push(structuredClone(p));return {data:{brief:row(p.p_brief_id)}}}};
 const c=new api.BuilderSession(client,'u',storage);c.prepareStart('idea');
 await assert.rejects(c.execute(),/quota/);assert.ok(c.state.pending);await c.execute();
 assert.deepEqual(calls[0],calls[1]);assert.equal(c.state.pending,undefined);
});

test('Builder distinguishes draft idea from an already-created operational trip',()=>{
 const r=row();r.document.decisions.dest=known('destination',{mode:'known',places:['Riga','Tallin']});r.document.decisions.dates=known('dates',{mode:'exact',start:'2026-12-26',end:'2027-01-02'});
 const h=harness();h.s.trips=[{id:'trip-riga',name:'Riga + Tallin',start_date:'2026-12-26',end_date:'2027-01-02'}];h.s.db=server([r]).client;
 return h.s.resumeBuilder(r.id,'destination').then(()=>{assert.equal(h.$('builderOperationalTripCard').classList.contains('hidden'),false);assert.match(h.$('builderOperationalTripTitle').textContent,/ja és un viatge creat/);assert.match(h.$('builderPrompt').textContent,/viatge que ja tens creat/);});
});

test('inspiration batches text, dates, duration, budget and interests into the existing patch',()=>{
 const r=row();
 const draft={start:'2027-04-04',end:'2027-04-09',days:'6',amount:'650',currency:'EUR',interests:['culture','nature']};
 const patch=api.inspirationPatch(r,{text:'Passejos i cuina local',draft});
 assert.equal(patch.p_brief_id,r.id);
 assert.equal(patch.p_expected_revision,r.revision);
 assert.deepEqual(Object.fromEntries(Object.values(patch.p_set.decisions).map(d=>[d.field,d.value])),{
  notes:'Passejos i cuina local',dates:{mode:'exact',start:draft.start,end:draft.end},duration:{unit:'days',min:6,max:6},
  budget:{mode:'target',amount:650,currency:'EUR'},'interest.nature':true,'interest.culture':true,
 });
 assert.equal(api.inspirationPatch(r,{text:'',draft:api.inspirationDraft(r)}),null);
 assert.throws(()=>api.inspirationPatch(r,{text:'',draft:{...draft,end:''}}),/dates/);
});

test('known-destination design persists ordered stops and selected pieces as existing Trip Brief decisions',()=>{
 const r=row('design',{document:{scopes:{},travelers:{},decisions:{
   old_notes:{...known('notes','Ascensor'),strength:'hard'},
   flight:known('flight.max_stops',0),
 }}});
 const draft={...api.designDraft(r),places:' Riga, Letònia \nTallinn, Estònia',days:'5',pieces:['food','itinerary','flights'],hardNotes:false};
 const command=api.designPatch(r,{text:'Hotel cèntric',draft});
 assert.deepEqual(command.p_confirm_hard,['old_notes']);
 const byField=Object.fromEntries(Object.values(command.p_set.decisions).map(d=>[d.field,d]));
 assert.deepEqual(byField.destination.value,{mode:'known',places:['Riga, Letònia','Tallinn, Estònia']});
 assert.equal(byField['custom.planning_focus'].value,'flights,itinerary,food');
 assert.equal(byField.notes.strength,'preference');
 assert.equal(byField['flight.max_stops'],undefined);
 const saved={...r,document:{...r.document,decisions:{...r.document.decisions,...command.p_set.decisions}}};
 const reopened=api.designDraft(saved);
 assert.deepEqual(reopened.pieces,['flights','itinerary','food']);
 assert.equal(api.designPatch(saved,{text:'Hotel cèntric',draft:reopened}),null);
 const remove=api.designPatch(saved,{text:'Hotel cèntric',draft:{...reopened,pieces:[]}});
 assert.deepEqual(remove.p_remove.decisions,[Object.keys(command.p_set.decisions).find(key=>command.p_set.decisions[key].field==='custom.planning_focus')]);
 assert.throws(()=>api.designPatch(r,{text:'',draft:{...draft,places:'Riga\nriga'}}),/Invalid destinations/);
});

test('inspiration leaves unedited values intact and retains existing budget mode and hard confirmations',()=>{
 const r=row('brief',{document:{scopes:{},travelers:{},decisions:{
  notes:{...known('notes','Neu'),strength:'hard'},
  budget:known('budget',{mode:'target_stretch',amount:700,currency:'EUR',stretch:50}),
  duration:known('duration',{unit:'nights',min:2,max:4}),
  legacy:known('interests',['Neu']),
 }}});
 const draft=api.inspirationDraft(r);
 assert.equal(draft.days,'');
 assert.equal(api.inspirationInterestsEditable(r),false);
 assert.equal(api.inspirationPatch(r,{text:'Neu',draft}),null);
 const patch=api.inspirationPatch(r,{text:'Neu i museus',draft:{...draft,amount:'750'}});
 assert.deepEqual(patch.p_confirm_hard,['notes']);
 assert.deepEqual(Object.keys(patch.p_set.decisions),['notes','budget']);
 assert.deepEqual(patch.p_set.decisions.budget.value,{mode:'target_stretch',amount:750,currency:'EUR',stretch:50});
 assert.deepEqual(patch.p_remove.decisions,[]);
});
