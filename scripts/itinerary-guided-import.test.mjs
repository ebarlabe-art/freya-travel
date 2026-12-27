import test from 'node:test';
import assert from 'node:assert/strict';
import {createGuidedImport,guidedScopeSnapshot,guidedZoneGroups,prepareGuidedImport,guidedReceiptPersisted,guidedSaveSummaryHtml,guidedImportHtml,guidedNoChanges,guidedCanUpdate,guidedCanReplace,guidedRetireCandidates} from '../domain/import-itinerary-reconciliation-ui.mjs';
const date='2026-12-27',next='2026-12-28';
const row=(id,day,extra={})=>({id,title:'Visita antiga '+id,localDate:day,timeLabel:'09:00',time_zone:'Europe/Riga',status:'planned',photo_count:0,link_count:0,...extra});
const item=(index,day,extra={})=>({index,source_order:index,classification_hint:'manual',included:true,review_flags:[],source_warnings:[],values:{title:'Activitat nova '+index,local_date:day,start_local_time:'10:00',time_zone:'Europe/Riga',...extra}});
const snap=(items)=>({items,read_only:true,total:items.length});
test('new trip prepares all unambiguous rows, including more than ten',()=>{
 const raw=snap(Array.from({length:21},(_,i)=>item(i,i<10?date:next)));
 const guide=createGuidedImport(raw,[]);
 assert.equal(guide.mode,'create');
 const p=prepareGuidedImport(raw,{existing:[],decisions:[]},guide,{sourcesReady:true});
 assert.equal(p.decisions.length,21);
 assert.ok(p.decisions.every(d=>d.action==='add'));
 assert.deepEqual(p.retire,[]);
});
test('overlapping days suggest but do not assume replacement; selected scope preserves protected and other days',()=>{
 const raw=snap([item(0,date),item(1,next)]);
 const existing=[row('old',date),row('hotel',date,{title:'Hotel reservat'}),row('other',next)];
 const guide=createGuidedImport(raw,existing);
 assert.equal(guide.mode,'complete');assert.equal(guide.suggested,'replace');
 assert.deepEqual(prepareGuidedImport(raw,{existing,decisions:[]},guide).retire,[]);
 guide.mode='replace';guide.days=[date];
 const p=prepareGuidedImport(raw,{existing,decisions:[]},guide);
 assert.deepEqual(p.retire,['old']);
 assert.equal(guidedScopeSnapshot(raw,guide).items[1].included,false);
 assert.equal(p.decisions.find(d=>d.source_order===1).action,'skip');
 guide.preserved=['old'];
 assert.deepEqual(prepareGuidedImport(raw,{existing,decisions:[]},guide).retire,[]);
});
test('missing timezone uses consistent destination evidence; explicit timezone and ambiguous transfer are not overwritten',()=>{
 const raw=snap([item(0,date,{time_zone:''}),item(1,date,{time_zone:''}),item(2,next,{title:'Ferry internacional',time_zone:''}),item(3,date)]);
 const g=guidedZoneGroups(raw,[row('old',date)],[{canonical_name:'Riga',time_zone:'Europe/Riga'},{canonical_name:'Tallinn',time_zone:'Europe/Tallinn'}]);
 assert.deepEqual(g.find(x=>x.automatic==='Europe/Riga').items,[0,1]);
 assert.equal(g.find(x=>x.day===next).automatic,'');
});
test('readback must establish both inserted data and cancellation, not merely receipt',()=>{
 const fields={title:'Visita',timing_kind:'exact',starts_at:'2026-12-27T08:00:00Z',time_zone:'Europe/Riga'};
 const req={p_changes:[{id:'new',action:'add',fields},{id:'old',action:'retire'}]};
 const persisted=[{id:'new',status:'planned',...fields},{id:'old',status:'cancelled'}];
 assert.equal(guidedReceiptPersisted(req,persisted),true);
 assert.equal(guidedReceiptPersisted(req,persisted.slice(0,1)),false);
 assert.equal(guidedReceiptPersisted(req,[{...persisted[0],title:'wrong'},persisted[1]]),false);
});

test('save summary follows real pending decisions, conflict gate, offline, and ready state',()=>{
 const raw=snap([item(0,date,{title:'Catedral <Riga>'}),item(1,next,{title:'Museu'})]);
 const guide=createGuidedImport(raw,[]);
 const state={existing:[],decisions:[],retire:[],plan:{can_commit:false,summary:{pending:2},conflicts:[{source_order:0,reason:'possible_existing_match'},{source_order:1,reason:'decision_required'}]}};
 const opts={text:key=>key,conflicts:[{fingerprint:'overlap'}]};
 const html=guidedSaveSummaryHtml(raw,state,guide,opts);
 assert.match(html,/data-guide-jump="row:0:choice"/);
 assert.match(html,/Catedral &lt;Riga&gt;/);
 assert.match(html,/data-guide-jump="row:1:row"/);
 assert.match(html,/data-guide-jump="conflicts"/);
 assert.match(guidedSaveSummaryHtml(raw,state,guide,{...opts,offline:true}),/guideOffline/);
 assert.match(guidedSaveSummaryHtml(raw,state,guide,{...opts,canSave:true}),/guideSaveReady/);
 assert.doesNotMatch(guidedSaveSummaryHtml(raw,state,guide,{...opts,canSave:true}),/data-guide-jump/);
});
test('ambiguous matches show actual old and proposed fields before a choice, not invented missing values',()=>{
 const raw=snap([item(0,next,{title:'Catedral de Riga',start_local_time:'11:15'})]);
 const existing=[row('old',date,{title:'Catedral de Riga',starts_at:date+'T08:00:00Z',ends_at:date+'T09:00:00Z',location_name:'Catedral de Riga'})];
 const state={existing,decisions:[],retire:[],plan:null};
 const guide=createGuidedImport(raw,existing);
 const html=guidedImportHtml(raw,state,guide,{text:key=>key});
 assert.match(html,/data-guide-comparison="0"/);
 assert.match(html,/guideAgendaBefore/);assert.match(html,/guidePdfAfter/);
 assert.match(html,/10:00/);assert.match(html,/11:15/);assert.match(html,/guidePdfMissing/);
 assert.match(html,/guided-difference/);
});

test('Tallinn addresses and same-day evidence resolve local hours without asking per row',()=>{
 const raw=snap([
  item(0,date,{title:'Porta de Viru',notes:'Viru tänav, Tallinn · Entrada medieval',time_zone:''}),
  item(1,date,{title:'Passeig',time_zone:''}),
  item(2,next,{title:'Cafè Maiasmokk',address:'Pikk 16, Tallinn',time_zone:''}),
  item(3,next,{title:'Ferry internacional',time_zone:''})
 ]);
 const stops=[{canonical_name:'Riga',time_zone:'Europe/Riga'},{canonical_name:'Tallinn',time_zone:'Europe/Tallinn'}];
 const groups=guidedZoneGroups(raw,[row('old',date)],stops);
 assert.deepEqual(groups.filter(x=>x.automatic==='Europe/Tallinn').flatMap(x=>x.items),[0,1,2]);
 assert.deepEqual(groups.find(x=>!x.automatic).items,[3]);
});
test('unknown city stays unresolved rather than inheriting another city, once for the same named city',()=>{
 const raw=snap([item(0,date,{city:'Tartu',time_zone:''}),item(1,next,{city:'Tartu',time_zone:''})]);
 const g=guidedZoneGroups(raw,[],[{canonical_name:'Riga',time_zone:'Europe/Riga'}],'Europe/Riga');
 assert.equal(g.length,1);assert.equal(g[0].automatic,'');assert.deepEqual(g[0].items,[0,1]);
 assert.deepEqual(g[0].days,[date,next]);
 const html=guidedImportHtml(raw,{existing:[],decisions:[],retire:[],plan:null},createGuidedImport(raw,[]),{text:key=>key,zones:g});
 assert.match(html,/guideWhere/);assert.match(html,/value="Tartu"/);assert.doesNotMatch(html,/placeholder="Europe\/Riga"/);
});
test('seasonal market names in different places are not duplicate identities, even with missing existing city',async()=>{
 const {matchingExistingImportItems}=await import('../domain/import-itinerary-review.mjs');
 const incoming={title:'Mercat de Nadal de Tallinn',local_date:next,start_local_time:'17:10',time_zone:'Europe/Tallinn'};
 const old=row('riga',date,{title:'Mercat de Nadal de Doma laukums.',timeLabel:'17:00'});
 assert.deepEqual(matchingExistingImportItems(incoming,[old]),[]);
 assert.equal(matchingExistingImportItems(incoming,[row('tallinn',date,{title:incoming.title,city:'Tallinn',time_zone:'Europe/Tallinn'})]).length,1);
});

test('complete mode keeps a unique identical scheduled visit even if PDF notes differ; changed hours and duplicate targets still need review',()=>{
 const old=row('market',date,{title:'Mercat de Nadal de Tallinn',timeLabel:'17:10',approximate_start_time:null,starts_at:date+'T15:10:00Z',ends_at:date+'T16:30:00Z',timing_kind:'exact',time_zone:'Europe/Tallinn',location_name:'Mercat de Nadal de Tallinn',notes:'Notes personals'});
 const values={title:old.title,start_local_time:'17:10',end_local_time:'18:30',time_zone:old.time_zone,location_name:old.location_name,notes:'Raekoja plats, Tallinn · Parades'};
 const raw=snap([item(0,date,values)]);
 const guide=createGuidedImport(raw,[old]);
 const state={existing:[old],decisions:[],retire:[]};
 const p=prepareGuidedImport(raw,state,guide,{sourcesReady:true});
 assert.deepEqual(p.decisions,[{source_order:0,action:'keep',target_id:'market',guided:true}]);
 assert.equal(old.notes,'Notes personals');
 const html=guidedImportHtml(raw,{...state,...p},guide,{text:key=>key});
 assert.match(html,/data-guide-kept/);assert.doesNotMatch(html,/data-guide-comparison="0"/);
 const moved=snap([item(0,date,{...values,start_local_time:'17:30'})]);
 assert.equal(prepareGuidedImport(moved,state,guide).decisions.length,0);
 assert.equal(prepareGuidedImport(raw,{...state,existing:[old,{...old,id:'duplicate'}]},guide).decisions.length,0);
 assert.equal(prepareGuidedImport(raw,{...state,manualReview:new Set([0])},guide).decisions.length,0);
});
test('no-change review is a completion, never a fake blocker or a write; incomplete sources/conflicts remain blocked',()=>{
 const raw=snap([item(0,date)]),guide=createGuidedImport(raw,[]);
 const state={existing:[],decisions:[],retire:[],plan:{complete:true,can_commit:false,summary:{new:0,updated:0,retired:0,pending:0},conflicts:[]}};
 assert.equal(guidedNoChanges(state,guide),true);
 assert.equal(guidedSaveSummaryHtml(raw,state,guide,{text:key=>key}),'');
 for(const opts of [{stale:true},{context:{sourcesReady:false}},{offline:true},{planningReady:false},{error:'error'},{conflicts:[{fingerprint:'pending'}]}]){
  assert.equal(guidedNoChanges(state,guide,opts),false);
  assert.match(guidedSaveSummaryHtml(raw,state,guide,{text:key=>key,...opts}),/guideSaveBlocked/);
 }
 assert.equal(guidedNoChanges({...state,pendingRequest:{}},guide),false);
 assert.equal(guidedNoChanges(state,{...guide,mode:'replace',days:[]}),false);
});

test('IMP-03 protects existing manual reminders that match actual reservations, including replacement scope',()=>{
 const old=row('visit',date,{title:'Circuit de bobsleigh',timeLabel:'10:00'});
 const reserved={sourceType:'activity',key:'activity:reservation',title:old.title,localDate:date,timeLabel:'10:00',status:'confirmed'};
 const raw=snap([item(0,date,{title:'Visita al castell'})]);
 const guide=createGuidedImport(raw,[old]);guide.mode='replace';guide.days=[date];
 const state={existing:[old],decisions:[],retire:[]};
 const context={sourcesReady:true,projection:[reserved]};
 assert.deepEqual(guidedRetireCandidates(raw,state,guide,context),[]);
 assert.deepEqual(prepareGuidedImport(raw,state,guide,context).retire,[]);
 assert.equal(guidedCanUpdate(raw.items[0],old,guide,context),false);
 const proposal=snap([item(0,date,{title:old.title,start_local_time:'11:00'})]);
 const stale={...state,decisions:[{source_order:0,action:'update',target_id:old.id}]};
 assert.equal(guidedCanReplace(proposal.items[0],old,stale,guide,context),false);
 assert.ok(!prepareGuidedImport(proposal,stale,guide,context,()=>[{...reserved,reservation:true}]).decisions.some(d=>d.action==='update'));
 const html=guidedImportHtml(raw,state,guide,{text:k=>k,context});
 assert.match(html,/guideLocked/);
});
test('IMP-03 a fresh operational reservation invalidates a prior manual update even if the old reminder has no match',()=>{
 const old=row('visit',date,{title:'Activitat especial',timeLabel:'10:00'});
 const raw=snap([item(0,date,{title:old.title,start_local_time:'11:00'})]);
 const guide=createGuidedImport(raw,[old]);guide.mode='replace';guide.days=[date];
 const state={existing:[old],decisions:[{source_order:0,action:'update',target_id:old.id}],retire:[]};
 const result=prepareGuidedImport(raw,state,guide,{sourcesReady:true},()=>[{reservation:true,title:old.title}]);
 assert.ok(!result.decisions.some(d=>d.action==='update'));
 assert.deepEqual(result.retire,[]);
});

test('IMP-03 a fresh reservation or manual visit invalidates a previously accepted add',()=>{
 const raw=snap([item(0,date,{title:'Visita al museu',start_local_time:'11:00'})]);
 const guide=createGuidedImport(raw,[]);
 const state={existing:[],decisions:[{source_order:0,action:'add'}],retire:[]};
 const context={sourcesReady:true};
 assert.equal(prepareGuidedImport(raw,state,guide,context).decisions[0].action,'add');
 const reserve={sourceType:'activity',reservation:true,title:'Visita al museu',localDate:date,timeLabel:'12:00'};
 assert.ok(!prepareGuidedImport(raw,state,guide,context,()=>[reserve]).decisions.some(d=>d.action==='add'));
 const existing=row('newly-added',date,{title:'Visita al museu',timeLabel:'12:00'});
 assert.ok(!prepareGuidedImport(raw,{...state,existing:[existing]},guide,context).decisions.some(d=>d.action==='add'));
});

test('IMP-03 timezone controls and blocker links use the same group indexes',()=>{
 const raw=snap([item(0,date),item(1,next,{time_zone:''})]),guide=createGuidedImport(raw,[]);
 const state={existing:[],decisions:[],retire:[],plan:{can_commit:false,summary:{pending:1},conflicts:[{source_order:1,reason:'decision_required'}]}};
 const zones=[{automatic:'Europe/Riga',day:date,items:[0]},{automatic:'',day:next,items:[1]}];
 const html=guidedImportHtml(raw,state,guide,{text:key=>key,zones});
 assert.match(html,/data-guide-zone-input="1"/);
 assert.doesNotMatch(html,/data-guide-zone-input="0"/);
});

test('outbound and return trains use distinct same-day matches, never a default trip zone',()=>{
 const stops=[{canonical_name:'Riga',time_zone:'Europe/Riga'},{canonical_name:'Tallinn',time_zone:'Europe/Tallinn'}];
 const existing=['Riga - Sigulda','Sigulda - Riga'].map((route,i)=>row('train'+i,date,{title:'Tren '+route+' (pendent).',timeLabel:i?'17:00':'08:00'}));
 const raw=snap(existing.map((r,i)=>({...item(i,date,{title:r.title.split(' (')[0].replace(' - ',' – ')+'. Horari proposat.',time_zone:'',start_local_time:i?'17:40':'09:30'}),classification_hint:'local_transport'})));
 assert.ok(guidedZoneGroups(raw,[],stops).every(g=>!g.automatic));
 assert.ok(guidedZoneGroups(raw,existing,stops).every(g=>g.automatic==='Europe/Riga'));
 raw.items.forEach(i=>i.values.time_zone='Europe/Riga');
 const guide=createGuidedImport(raw,existing);
 guide.mode='replace';
 const plan=prepareGuidedImport(raw,{existing,decisions:[]},guide,{sourcesReady:true});
 assert.deepEqual(plan.decisions.map(d=>[d.action,d.target_id]),[['update','train0'],['update','train1']]);
 assert.deepEqual(plan.retire,[]);
});
