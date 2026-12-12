import test from 'node:test';
import assert from 'node:assert/strict';
import {createGuidedImport,guidedScopeSnapshot,guidedZoneGroups,prepareGuidedImport,guidedReceiptPersisted,guidedSaveSummaryHtml,guidedImportHtml} from '../domain/import-itinerary-reconciliation-ui.mjs';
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
