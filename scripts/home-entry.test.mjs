import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {execFileSync} from 'node:child_process';
const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
const builder=html.split('// TRAVEL_BUILDER_UI_START')[1].split('// TRAVEL_BUILDER_UI_END')[0].replace(/^ —[^\n]*\n/,'');
const home=html.slice(html.indexOf('function renderTripsHome(){'),html.indexOf('function updateTripPresentation(){'));
function harness(){
 const nodes=new Map(),listeners={},docListeners={};
 const $=id=>{if(!nodes.has(id)){const hidden=new Set();nodes.set(id,{value:'',textContent:'',innerHTML:'',removeAttribute(){},setAttribute(){},disabled:false,classList:{add:k=>hidden.add(k),contains:k=>hidden.has(k),toggle(k,yes){yes?hidden.add(k):hidden.delete(k)}},querySelectorAll:()=>[]})}return nodes.get(id)};
 const ctx=vm.createContext({setInterval,clearInterval,console,Date,Intl,session:{user:{id:'u'}},trips:[],trip:null,history:{state:null,pushState(s){this.state=s},replaceState(s){this.state=s},back(){this.backCalled=true}},window:{addEventListener:(k,f)=>(listeners[k]??=[]).push(f)},photoNavigation:null,photoHistoryPending:false,handleCulturalGuideHistory:()=>false,handleActivityPlanningHistory:()=>false,handlePhotoHistory:()=>{},document:{visibilityState:'visible',querySelectorAll:()=>[],addEventListener:(k,f)=>docListeners[k]=f},sessionStorage:{getItem:()=>null,setItem(){}},confirm:()=>true,$,esc:String,db:{},visibleAppView:()=>ctx.view||'tripsHomeView',setAppView:v=>ctx.view=v,selectTrip:async(id)=>{ctx.selected=id;ctx.view='genericDashboardView'},tripDuration:()=>1,isLondonTrip:()=>false,tripDateRange:()=>'',clearTimeout:()=>{},setTimeout:(fn,ms)=>{ctx.timer={fn,ms};return 1}});
 vm.runInContext(builder,ctx);vm.runInContext(home,ctx);
 ctx.operationalReturnRoute=null;
 vm.runInContext(html.slice(html.indexOf('const OPERATIONAL_RETURN_VIEWS='),html.indexOf('function validModuleReturnContext(')),ctx);
 vm.runInContext(html.slice(html.indexOf('function currentBudgetExpenseHistory('),html.indexOf('let sharedExpensesController=')),ctx);
 ctx.travelBookNavigation=null;
 vm.runInContext(html.slice(html.indexOf('function travelBookBatchCurrent('),html.indexOf('function setTravelBookBatchUi(')),ctx);
 vm.runInContext(html.slice(html.indexOf('function handleTravelBookHistory('),html.indexOf("$('createTravelBookButton').onclick=")),ctx);
 // Exercise the real shared popstate dispatcher, rather than expecting the
 // previous per-module listeners.
 vm.runInContext(html.slice(html.indexOf('function handleFreyaPopState('),html.indexOf('function resetPhotoNavigation(')),ctx);
 const realLoadBuilderList=ctx.loadBuilderList;
 ctx.getBuilderController=async()=>({controller:{state:{}}});ctx.loadBuilderList=()=>ctx.loadedBriefs=true;
 return {s:ctx,$,realLoadBuilderList,pop:state=>listeners.popstate.forEach(f=>f({state})),docListeners};
}
const trip=(fields={})=>({id:'t',name:'Trip',start_date:'2026-09-10',end_date:'2026-09-12',time_zone:'Europe/Madrid',...fields});
test('trip-local inclusive start/end; future and past',()=>{
 const {s}=harness();for(const [now,expected] of [['2026-09-09T21:59:59Z','upcoming'],['2026-09-09T22:00:00Z','active'],['2026-09-12T21:59:59Z','active'],['2026-09-12T22:00:00Z','past']])assert.equal(s.homeTripPhase(trip(),now),expected);
});
test('same instant uses each destination timezone, including across midnight and DST',()=>{
 const {s}=harness();const now='2026-09-10T00:30:00Z';assert.equal(s.homeTripPhase(trip({time_zone:'America/Los_Angeles'}),now),'upcoming');assert.equal(s.homeTripPhase(trip({time_zone:'Asia/Tokyo'}),now),'active');
 const dst=trip({start_date:'2026-03-29',end_date:'2026-03-29'});assert.equal(s.homeTripPhase(dst,'2026-03-29T21:59:59Z'),'active');assert.equal(s.homeTripPhase(dst,'2026-03-29T22:00:00Z'),'past');
});
test('missing/invalid dates and timezone are undated, never fabricated upcoming',()=>{
 const {s}=harness();for(const patch of [{start_date:null},{end_date:null},{start_date:null,end_date:null},{time_zone:null},{time_zone:'invalid'},{start_date:'2026-02-31'},{end_date:'2026-01-01'}])assert.equal(s.homeTripPhase(trip(patch),'2026-09-09T12:00:00Z'),'undated');
});
test('London and Eivissa are past using only real metadata, independent of their names',()=>{
 const {s}=harness();for(const t of [trip({name:'Londres',start_date:'2026-08-06',end_date:'2026-08-11',time_zone:'Europe/London'}),trip({name:'Eivissa',start_date:'2026-09-09',end_date:'2026-09-13'})]){assert.equal(s.homeTripPhase(t,'2026-09-26T12:00:00Z'),'past');assert.equal(s.homeTripPhase({...t,name:'Different',experience_key:null},'2026-09-26T12:00:00Z'),'past')}
});
test('four Home doors; drafts stay in Dissenya and undated trips in Propers',()=>{
 const entry=html.split('id="tripsHomeView"')[1].split('id="upcomingTripsView"')[0];
 assert.equal((entry.match(/data-home-view=/g)||[]).length,4);
 assert.doesNotMatch(entry,/builderBriefList|constructionView|<form/);
 assert.ok(entry.indexOf('id="homeActive"')<entry.indexOf('class="home-doors"'));
 const upcoming=html.split('id="upcomingTripsView"')[1].split('id="pastTripsView"')[0];
 assert.match(upcoming,/Dates pendents/);assert.match(upcoming,/id="undatedTripsList"/);
 const design=html.split('id="designTripView"')[1].split('id="manualTripView"')[0];
 const options=design.split('class="builder-entry-options"')[1].split('class="builder-resume"')[0];
 assert.equal((options.match(/<button /g)||[]).length,3);
 assert.deepEqual([...options.matchAll(/data-builder-mode="([^"]+)"/g)].map(match=>match[1]),['inspire','destination']);
 assert.match(options,/data-home-view="manualTripView"/);
 assert.match(design,/id="builderBriefList"/);
 assert.match(design,/Reprèn un projecte de viatge/);
 assert.doesNotMatch(design,/Tinc una idea/);
 assert.doesNotMatch(html,/id="constructionView"/);
});
test('home tiles localize all new captions without changing the existing navigation contract',()=>{
 const entry=html.split('id="homeTripDoors"')[1].split('</nav>')[0];
 assert.equal((entry.match(/class="home-tile-icon"/g)||[]).length,4);
 for(const key of [...entry.matchAll(/data-trip-text="([^"]+)"/g)].map(m=>m[1])){
  const copy=html.match(new RegExp('^  '+key+':(\\[.*\\]),$','m'));assert.ok(copy,key);assert.equal(JSON.parse(copy[1]).length,5);
 }
});
test('empty trips hide conditional blocks and show category empty states',()=>{
 const {s,$}=harness();s.renderTripsHome();assert.ok($('homeActive').classList.contains('hidden'));assert.ok($('homeUndated').classList.contains('hidden'));assert.ok($('homeTripsEmpty').classList.contains('hidden'),'An unverified or offline-only list cannot activate onboarding');
 vm.runInContext("homeTripsConfirmedOwner='u'",s);s.renderTripsHome();
 assert.ok(!$('homeTripsEmpty').classList.contains('hidden'));assert.ok($('homeTripsHero').classList.contains('hidden'));assert.ok($('homeTripDoors').classList.contains('home-first-trip'));
 assert.match($('upcomingTripsList').innerHTML,/Encara no tens/);assert.match($('pastTripsList').innerHTML,/Encara no tens/);
 s.trips=[trip()];s.renderTripsHome();assert.ok($('homeTripsEmpty').classList.contains('hidden'));assert.ok(!$('homeTripsHero').classList.contains('hidden'));assert.ok(!$('homeTripDoors').classList.contains('home-first-trip'));
 s.trips=[];s.session={user:{id:'another'}};s.renderTripsHome();assert.ok($('homeTripsEmpty').classList.contains('hidden'),'No onboarding from a different account’s list');
});
test('first-trip actions reuse the established Builder and invitation routes',async()=>{
 const {s}=harness(),calls=[];
 s.startBuilder=async mode=>{calls.push(mode)};s.navigateBuilder=view=>calls.push(view);s.canLeaveBuilder=()=>true;
 s.openFirstTripAction('inspire');assert.equal(calls.length,0);
 vm.runInContext("homeTripsConfirmedOwner='u'",s);
 for(const action of ['inspire','destination','manual','join','unknown'])await s.openFirstTripAction(action);
 assert.deepEqual(calls,['inspire','destination','manualTripView','joinTripView']);
 s.view='joinTripView';s.openFirstTripAction('inspire');assert.equal(calls.length,4);
 s.view='tripsHomeView';s.canLeaveBuilder=()=>false;s.openFirstTripAction('destination');assert.equal(calls.length,4);
 const welcome=html.split('id="homeTripsEmpty"')[1].split('id="homeTripDoors"')[0];
 assert.deepEqual([...welcome.matchAll(/data-first-trip-action="([^"]+)"/g)].map(m=>m[1]),['inspire','destination','manual','join']);
 for(const key of [...welcome.matchAll(/data-trip-text="([^"]+)"/g)].map(m=>m[1])){
  const copy=html.match(new RegExp('^  '+key+':(\\[.*\\]),$','m'));assert.ok(copy,key);assert.equal(JSON.parse(copy[1]).length,5);
 }
});
test('active and undated visible on Home; categories are exclusive and cards remain operational',()=>{
 const {s,$}=harness();s.trips=[trip({id:'a',start_date:'2000-01-01',end_date:'2099-12-31'}),trip({id:'u',start_date:null,end_date:null}),trip({id:'p',start_date:'2000-01-01',end_date:'2000-01-02'}),trip({id:'f',start_date:'2099-01-01',end_date:'2099-01-02'})];s.renderTripsHome();for(const [id,list] of [['a','activeTripsList'],['u','undatedTripsList'],['p','pastTripsList'],['f','upcomingTripsList']])assert.equal(($ (list).innerHTML.match(/data-select-trip="([^"]+)"/)||[])[1],id);assert.ok(!$('homeActive').classList.contains('hidden'));assert.ok(!$('homeUndated').classList.contains('hidden'));
});
test('category Back, owner isolation and refresh do not create trips or briefs',async()=>{
 const h=harness();h.s.navigateBuilder('pastTripsView');assert.equal(h.s.view,'pastTripsView');h.s.builderBack('tripsHomeView');assert.equal(h.s.history.backCalled,true);h.pop({builderNav:{owner:'u',view:'tripsHomeView',depth:0}});assert.equal(h.s.view,'tripsHomeView');h.s.history.state={builderNav:{owner:'u',view:'constructionView',depth:1}};await h.s.restoreHomeRoute();assert.equal(h.s.view,'designTripView');assert.equal(h.s.loadedBriefs,true);h.s.history.state={builderNav:{owner:'alien',view:'joinTripView'}};await h.s.restoreHomeRoute();assert.equal(h.s.view,'designTripView');
});
test('category → trip → Back and forward, plus detail refresh',async()=>{
 const h=harness();h.s.trips=[trip()];h.s.navigateBuilder('pastTripsView');const parent=h.s.history.state;await h.s.openHomeTrip('t');const detail=h.s.history.state;assert.equal(h.s.selected,'t');h.s.returnFromHomeTrip();assert.equal(h.s.history.backCalled,true);h.s.history.state=parent;h.pop(parent);assert.equal(h.s.view,'pastTripsView');h.s.history.state=detail;h.pop(detail);assert.equal(h.s.view,'genericDashboardView');h.s.view='tripsHomeView';await h.s.restoreHomeRoute();assert.equal(h.s.view,'genericDashboardView');
});
test('manual/join parents preserved; photo and operational navigation not hijacked',async()=>{
 for(const parent of ['manualTripView','joinTripView','designTripView']){const h=harness();h.s.view=parent;h.s.recordHomeTripEntry('t');assert.equal(h.s.history.state.homeTripDetail.parent,parent);for(const view of ['photosView','documentsView','itineraryView']){h.s.view=view;h.pop({builderNav:{owner:'u',view:parent}});assert.equal(h.s.view,view)}}
});
test('budget expense history only reopens for the active account and trip',()=>{
 const h=harness();
 h.s.trip=trip();
 h.s.view='budgetView';
 for(const budgetExpense of [{tripId:'other',userId:'u'},{tripId:'t',userId:'other'}]){
  h.pop({budgetExpense});
  assert.equal(h.s.view,'budgetView');
  assert.equal(h.s.validOperationalReturnRoute('sharedExpensesView'),null);
 }
 h.pop({budgetExpense:{tripId:'t',userId:'u'}});
 assert.equal(h.s.view,'sharedExpensesView');
 assert.equal(h.s.validOperationalReturnRoute('sharedExpensesView').parentView,'budgetView');
 h.pop(null);
 assert.equal(h.s.view,'budgetView');
 assert.equal(h.s.validOperationalReturnRoute('sharedExpensesView'),null);
});
test('owned undated Builder trips can still be discarded; dates are not invented',()=>{
 const {s,$}=harness();
 s.trips=[trip({id:'b',start_date:null,end_date:null,tb_handoff:true,is_owner:true})];
 s.renderTripsHome();assert.match($('undatedTripsList').innerHTML,/data-discard-trip="b"/);
 assert.doesNotMatch($('upcomingTripsList').innerHTML,/data-discard-trip/);
 s.trips=[trip({id:'s',start_date:null,end_date:null,tb_handoff:true,is_owner:false})];
 s.renderTripsHome();assert.doesNotMatch($('undatedTripsList').innerHTML,/data-discard-trip=/);
});
test('clock repaints at next minute boundary and resumes on visibility without backend requests',()=>{
 const h=harness();h.s.updateHomeClock();assert.ok(h.s.timer.ms>0&&h.s.timer.ms<=60020);h.s.document.visibilityState='hidden';h.s.timer=null;h.s.updateHomeClock();assert.equal(h.s.timer,null);h.s.document.visibilityState='visible';h.docListeners.visibilitychange();assert.ok(h.s.timer);const clock=home.slice(home.indexOf('function updateHomeClock'));assert.doesNotMatch(clock,/db\.|loadBuilderList|selectTrip/);
});
test('Join, London photo uploader and Smart Home remain byte-identical',()=>{
 const old=execFileSync('git',['show','HEAD:index.html'],{encoding:'utf8',maxBuffer:8*1024*1024});
 for(const [start,end] of [["$('joinTrip').onclick=","$('copyCode').onclick="],["$('photoForm').onsubmit=",'async function deletePhoto'],['// TRIP_HOME_PURE_START','// TRIP_HOME_PURE_END']]){assert.ok(html.includes(start));assert.equal(html.slice(html.indexOf(start),html.indexOf(end)),old.slice(old.indexOf(start),old.indexOf(end)))}
});
test('Dissenya empty and multiple briefs keep truthful labels, without any mutation',async()=>{
 const h=harness();let rows=[];
 h.s.getBuilderController=async()=>({api:{withBriefTimeout:p=>p,listOpenBriefs:async()=>rows,briefLabel:r=>r.label},controller:{state:{}}});
 await h.realLoadBuilderList();assert.match(h.$('builderListMessage').textContent,/Encara no tens cap idea/);assert.ok(h.$('builderContinue').classList.contains('hidden'));
 rows=[{id:'new',label:'Riga',updated_at:'2026-09-26T10:00:00Z'},{id:'old',label:'Viatge en preparació',updated_at:'2026-09-25T10:00:00Z'}];await h.realLoadBuilderList();assert.match(h.$('builderBriefList').innerHTML,/Riga.*Viatge en preparació/s);assert.ok(!h.$('builderContinue').classList.contains('hidden'));
});
test('join normalizes the code, uses the existing RPC and opens the returned trip',async()=>{
 const h=harness();let called,opened;Object.assign(h.s,{msg(){},refreshTrips:async v=>opened=v});h.s.db={rpc:async(name,args)=>{called={name,args};return {data:[{id:'joined'}]}}};h.$('inviteInput').value=' abc ';
 const handler=html.slice(html.indexOf("$('joinTrip').onclick="),html.indexOf("$('copyCode').onclick="));vm.runInContext(handler,h.s);await h.$('joinTrip').onclick();assert.equal(called.name,'join_trip_v2');assert.equal(called.args.p_invite_code,'ABC');assert.equal(opened.preferredTripId,'joined');assert.equal(opened.open,true);assert.equal(h.$('joinTrip').disabled,false);
});
test('classification is independent of the device timezone',()=>{
 const code=builder.slice(builder.indexOf('function homeTripPhase'),builder.indexOf('function resetBuilderUi'));
 const program=code+";console.log(homeTripPhase("+JSON.stringify(trip())+",'2026-09-09T22:30:00Z'))";
 for(const TZ of ['Pacific/Honolulu','Asia/Tokyo','Europe/London'])assert.equal(execFileSync(process.execPath,['--input-type=module','-e',program],{encoding:'utf8',env:{...process.env,TZ}}).trim(),'active');
});

test('TB handoff always follows date grouping and old history redirects to Dissenya',()=>{
 const {s,$}=harness();
 s.trips=[trip({id:'tb',tb_handoff:true,start_date:null,end_date:null}),trip({id:'legacy',start_date:null,end_date:null})];
 s.renderTripsHome();assert.equal(($('undatedTripsList').innerHTML.match(/data-select-trip=/g)||[]).length,2);
 assert.doesNotMatch($('upcomingTripsList').innerHTML,/data-select-trip="tb"/);
 for(const phase of ['upcoming','active','past']){
  const now={upcoming:'2026-09-09',active:'2026-09-11',past:'2026-09-13'}[phase];
  assert.equal(s.homeTripGroups([trip({tb_handoff:true})],now)[0].key,phase);
 }
 s.view='designTripView';s.recordHomeTripEntry('tb');assert.equal(s.history.state.homeTripDetail.parent,'designTripView');
 s.navigateBuilder('constructionView');assert.equal(s.view,'designTripView');
});
test('fresh Home loads recover handoff provenance without persisted client state; user switch discards results',async()=>{
 const code=html.slice(html.indexOf('async function loadHomeTrips('),html.indexOf('async function refreshTrips('));const ctx=vm.createContext({});vm.runInContext(code,ctx);
 let reads=0;const client={rpc:async()=>({data:[trip({start_date:null,end_date:null})]}),from:name=>{assert.equal(name,'trip_proposal_handoffs');const q={select:()=>q,eq:()=>q,order:()=>q,range:async()=>{reads++;return {data:[{trip_id:'t'}]}}};return q}};
 for(let i=0;i<3;i++){const rows=await ctx.loadHomeTrips(client,'owner',()=>true);assert.equal(rows[0].tb_handoff,true);assert.equal(harness().s.homeTripGroups(rows)[0].key,'undated')}
 assert.equal(reads,3);assert.equal(await ctx.loadHomeTrips(client,'owner',()=>false),null);
 client.from=()=>{const q={select:()=>q,eq:()=>q,order:()=>q,range:async()=>({data:[]})};return q};assert.equal((await ctx.loadHomeTrips(client,'owner',()=>true))[0].tb_handoff,false);
});

test('Builder distinguishes drafts from operational trips and offers direct open',()=>{
 assert.match(html,/function operationalTripForBrief\(/);
 assert.match(html,/data-open-operational-brief/);
 assert.match(html,/copy\?\.created\|\|'Viatge creat'/);
 assert.match(html,/Obre el viatge i afegeix reserves/);
 assert.match(html,/copy\?\.draft\|\|'Idea en esborrany'/);
});


test('Bologna start: sharing a new trip uses the native phone share sheet with its own code',async()=>{
 const h=harness();let shared;
 h.s.trip=trip({name:'Bolonya',invite_code:'BOLO-123'});
 h.s.location={origin:'https://ebarlabe-art.github.io'};
 h.s.navigator={share:async details=>{shared=details}};
 h.s.msg=()=>{};
 const code=html.slice(html.indexOf("$('shareGenericTrip').onclick="),html.indexOf("$('genericTripStartDate').onchange="));
 assert.match(code,/navigator\.share/);
 vm.runInContext(code,h.s);
 await h.$('shareGenericTrip').onclick();
 assert.equal(shared.title,'Invitació a Freya Travel');
 assert.match(shared.text,/Bolonya/);
 assert.match(shared.text,/BOLO-123/);
 assert.match(shared.text,/https:\/\/ebarlabe-art\.github\.io\/freya-travel\//);
 assert.match(html,/id="shareGenericTrip"/);
});
test('Bologna invite: confirmed join with stale trip list retains the invite code and explains refresh',async()=>{
 const h=harness(),messages=[];
 h.s.msg=(id,value)=>messages.push({id,value});
 h.s.db={rpc:async()=>({data:[{id:'joined'}]})};
 h.s.refreshTrips=async()=>true;
 h.$('inviteInput').value=' abc ';
 const code=html.slice(html.indexOf("$('joinTrip').onclick="),html.indexOf("$('copyCode').onclick="));
 vm.runInContext(code,h.s);
 await h.$('joinTrip').onclick();
 assert.equal(h.$('inviteInput').value,' abc ');
 assert.ok(messages.some(x=>/No tornis a introduir el codi/.test(x.value)));
});
test('Bologna beta entry: new-trip wording, invitation and Pages fallback remain aligned',()=>{
 assert.match(html,/Organitza’m el viatge/);
 assert.match(html,/data-home-view="manualTripView"/);
 assert.match(html,/No cal tenir vols, hotel ni activitats reservats/);
 assert.match(html,/id="shareGenericTrip"/);
 assert.equal(html,fs.readFileSync(new URL('../404.html',import.meta.url),'utf8'));
});

function coverHarness(rows=[],stops=[]){
 const code=html.slice(html.indexOf('const escapeCovers='),html.indexOf("$('tripView').addEventListener('error'"));
 const normalize=html.slice(html.indexOf('function normalizedTripIdentity('),html.indexOf('function operationalTripForBrief('));
 const saved=[],queries=[];
 const ctx=vm.createContext({
  trips:rows,session:{user:{id:'owner'}},readOfflineTripSnapshot:()=>null,
  isLondonTrip:row=>row.experience_key==='london-2026',
  $:()=>({querySelectorAll:()=>[]}),rememberOfflineTrips:(values,id)=>saved.push([JSON.stringify(values),id]),
  db:{from(table){
   const q={select(fields){queries.push([table,fields]);return q},in(key,ids){queries.at(-1).push(key,...ids);return q},
    order:async field=>{queries.at(-1).push(field);return {data:stops}}};
   return q;
  }}
 });
 vm.runInContext(normalize+code,ctx);
 return {ctx,saved,queries};
}
test('ME-03: a partial batch cannot erase a resolved Home or dashboard cover',async()=>{
 const rows=[{id:'a',homeCover:'baltic'},{id:'b',homeCover:'valley'}];
 const {ctx,saved}=coverHarness(rows,[{trip_id:'a',canonical_name:'Riga'}]);
 await ctx.resolveHomeCovers(rows,'owner');
 assert.deepEqual(rows.map(row=>ctx.coverPath(row)),['./icons/me/baltic.webp','./icons/me/valley.webp']);
 assert.equal(saved.length,0);
});

test('ME-01.1: localized titles, ordered stops and neutral artwork for unknown or ambiguous places',()=>{
 const {ctx}=coverHarness();
 for(const [name,file] of [['Eivissa + Formentera','eivissa'],['Formentera i Ibiza','formentera'],['Cap de setmana a Bolonya','bologna'],['Bologna','bologna'],['Brussel·les','brussels'],['Bruselas','brussels'],['Bruxelles','brussels'],['Barcelone','barcelona'],['Barcellona','barcelona'],['Londres','london'],['Riga + Tallinn','baltic'],['Vall d’Aran','valley'],['Sri Lanka + Maldives','sigiriya'],['BarcelonaNord','neutral'],['Vacances','neutral']]){
  assert.equal(ctx.escapeCover({name}),file,name);
  assert.ok(fs.existsSync(new URL('../icons/me/'+file+'.webp',import.meta.url)));
 }
 const row={name:'Londres'};
 assert.equal(ctx.destinationCover(row,[{canonical_name:'Barcelona',country_code:'VE'}]),'neutral');
 assert.equal(ctx.destinationCover(row,[{canonical_name:'London',country_code:'CA'}]),'neutral');
 assert.equal(ctx.destinationCover(row,[{canonical_name:'Oslo'},{canonical_name:'Formentera, Illes Balears'},{canonical_name:'Eivissa'}]),'formentera');
 ctx.readOfflineTripSnapshot=()=>({tripStopRows:[{canonical_name:'Barcelona',country_code:'ES'}]});
 assert.equal(ctx.escapeCover(row),'barcelona');
 assert.equal(ctx.coverPath({homeCover:'../../private'}),'./icons/me/neutral.webp');
});
test('ME-01.1: one ordered lookup for visible trips, only local file keys survive offline',async()=>{
 const rows=[{id:'a',name:'Weekend'},{id:'b',name:'Ibiza'}];
 const {ctx,saved,queries}=coverHarness(rows,[{trip_id:'b',canonical_name:'Brussels'},{trip_id:'a',canonical_name:'Bologna, Emilia-Romagna'},{trip_id:'other',canonical_name:'Barcelona'}]);
 await ctx.resolveHomeCovers(rows,'owner');
 assert.deepEqual(queries,[['trip_stops','trip_id,canonical_name,country_code','trip_id','a','b','position']]);
 assert.equal(saved[0][1],'owner');
 assert.deepEqual(JSON.parse(saved[0][0]).map(row=>row.homeCover),['bologna','brussels']);
 assert.doesNotMatch(saved[0][0],/canonical_name|Emilia-Romagna/);
});
test('ME-01.1: network failures and late replies after account switch preserve the cached cover',async()=>{
 const rows=[{id:'a',homeCover:'bologna'}];
 const {ctx,saved}=coverHarness(rows,[{trip_id:'a',canonical_name:'Ibiza'}]);
 const pending=ctx.resolveHomeCovers(rows,'owner');
 ctx.session.user.id='other';
 await pending;
 ctx.db.from=()=>{throw Error('offline')};
 await ctx.resolveHomeCovers(rows,'other');
 assert.equal(rows[0].homeCover,'bologna');
 assert.deepEqual(saved,[]);
});

test('ME-01.2: Aran retains its existing landscape despite unmatched stops and stale neutral cache',async()=>{
 const row={id:'aran',name:'Vall d’Aran',homeCover:'neutral'};
 const {ctx,saved}=coverHarness([row],[{trip_id:'aran',canonical_name:'Un lloc local',country_code:'ES'}]);
 for(const name of ['Baqueira Beret','Arties','Salardú','Bossòst','Bagergue','Vielha'])assert.equal(ctx.destinationCover({name:'Viatge'},[{canonical_name:name,country_code:'ES'}]),'valley',name);
 assert.equal(ctx.destinationCover(row,[{canonical_name:'Un lloc local',country_code:'ES'}]),'valley');
 assert.equal(ctx.destinationCover(row,[{canonical_name:'Vielha',country_code:'FR'}]),'neutral');
 assert.equal(ctx.destinationCover(row,[{canonical_name:'Un lloc local',country_code:'FR'}]),'neutral');
 assert.equal(ctx.destinationCover(row,[{canonical_name:'Barcelona',country_code:'ES'}]),'barcelona');
 assert.equal(ctx.destinationCover({name:'Londres'},[{canonical_name:'London',country_code:'CA'}]),'neutral');
 assert.equal(ctx.escapeCover(row),'neutral');
 ctx.readOfflineTripSnapshot=()=>({tripStopRows:[{canonical_name:'Un lloc local',country_code:'ES'}]});
 assert.equal(ctx.coverPath({...row,homeCover:null}),'./icons/me/valley.webp');
 await ctx.resolveHomeCovers(ctx.trips,'owner');
 assert.equal(ctx.coverPath(row),'./icons/me/valley.webp');
 assert.equal(row.homeCover,'valley');
 assert.equal(JSON.parse(saved[0][0])[0].homeCover,'valley');
});
