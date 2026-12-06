import test from 'node:test';
import assert from 'node:assert/strict';
import {itineraryPdfTranscriptToProposal,itineraryPdfEnrichTimeZones} from '../supabase/functions/import-itinerary/transcript.mjs';
import {changeItineraryReviewItem,createItineraryReview,importReviewTime,summarizeItineraryReview} from '../domain/import-itinerary-review.mjs';
import {automaticEquivalentDecisions,combineImportItinerary} from '../domain/import-itinerary-planning.mjs';
import {decideFlash,flashPlanningHtml,prepareFlashDecisions} from '../domain/import-itinerary-flash.mjs';
import {prepareReconciliationRequest} from '../domain/import-itinerary-reconciliation-ui.mjs';

const id=n=>'20100000-0000-4000-8000-'+String(n).padStart(12,'0');
const source={kind:'document',document_id:id(1),file_name:'programa.pdf'};
const scope={documentId:id(1),tripId:id(2),userId:id(3)};
const departure='Sortida d’Arties';
const optional='Termes de Luchon (activitat opcional)';
const weather=[
 ['una visita de menor altitud','Si hi ha gel al llac, substituir la passejada per una visita de menor altitud.'],
 ['una ruta de pobles','Si el bosc no és segur, optar per una ruta de pobles.']
];

// Same layout as the supplied PDF with substitute visits in the other cells.
const days=[
 ['DISSABTE 7 · Visites i termes',[
  ['09.00',departure],['10.15–12.15','Visita a la catedral'],['12.15–13.00','Trasllat cap al balneari'],
  ['13.00–14.15','Dinar a Luchon'],['14.15–15.15','Passeig pel parc'],['15.30–17.30',optional],['17.45–19.30','Retorn a la base']
 ]],
 ['DIUMENGE 8 · Ruta i miradors',[
  ['09.00',departure],['09.45–10.00','Preparació de la ruta'],['10.00–13.00','Ruta circular pel bosc'],
  ['13.00–14.15','Dinar a la vall'],['14.30–15.30','Visita als miradors'],['15.30–17.30','Retorn amb parada']
 ]],
 ['DILLUNS 9 · Llac i retorn',[
  ['09.00',departure],['09.30–10.45','Passejada al llac'],['11.15–12.30','Passejada pel nucli antic'],
  ['13.00–14.15','Dinar en ruta'],['14.30–15.00','Inici del retorn'],['18.30–19.30','Arribada a destinació']
 ]]
];
const table=(rows,separator)=>['Hora'+separator+'Activitat',...rows.map(row=>row.join(separator))];
const notes='Conservar les reserves existents.';
const transcript=()=>({
 complete:true,warnings:[],
 pages:[
  {page:1,text:['Programa de tres dies','7–9 de novembre de 2026 · Base: Arties','Horaris orientatius, subjectes a meteorologia i disponibilitat.',
   ...days.flatMap(([heading,rows],i)=>[heading,...table(i===2?rows.slice(0,3):rows,'    ')])].join('\n')},
  {page:2,text:[...table(days[2][1].slice(3),' | '),'Notes per a la integració a l’app','• '+notes,
   '• '+weather[0][1]+' '+weather[1][1].replace('optar per','optar per\n')].join('\n')}
 ],
 blocks:[
  ...days.flatMap(([heading,rows],day)=>rows.flatMap(([time,title],i)=>{
   const page=day===2&&i>=3?2:1;
   // An omitted block on the continued page still has a literal tabular row.
   if(page===2&&i===5)return [];
   return [{page,heading:page===2||(i===0&&day>0)?'':heading,time,title,role:title===optional?'alternative':'activity',excerpt:title}];
  })),
  {page:2,heading:'',time:'',title:notes,role:'activity',excerpt:notes},
  ...weather.map(([title,excerpt])=>({page:2,heading:'',title,time:'',role:'alternative',excerpt}))
 ]
});
const values=(row,key)=>row.fields[key]?.value;

test('dated tables recover repeated departures and page continuation, excluding documentary notes',()=>{
 const proposal=itineraryPdfTranscriptToProposal(transcript(),source);
 const programme=proposal.candidates.filter(row=>!row.warnings.some(w=>w.startsWith('Alternativa opcional:')));
 assert.equal(proposal.requires_user_confirmation,true);
 assert.equal(proposal.candidates.length,21);
 assert.equal(programme.length,19);
 for(const [i,[,rows]] of days.entries()){
  const date='2026-11-0'+(i+7),actual=programme.filter(row=>values(row,'local_date')===date)
   .sort((a,b)=>values(a,'start_local_time').localeCompare(values(b,'start_local_time')));
  assert.deepEqual(actual.map(row=>[values(row,'title'),values(row,'start_local_time'),values(row,'end_local_time')]),
   rows.map(([time,title])=>[title,...time.replaceAll('.',':').split('–'),...(time.includes('–')?[]:[undefined])]));
 }
 assert.ok(programme.every(row=>values(row,'timing_kind')==='approximate'&&row.fields.timing_kind.evidence[0].page===1));
 assert.equal(programme.filter(row=>row.fields.title.evidence[0].page===2).length,3);
 assert.equal(values(programme.find(row=>values(row,'title')===optional),'optionality'),'optional');
 const alternatives=proposal.candidates.filter(row=>!programme.includes(row));
 assert.deepEqual(alternatives.map(row=>values(row,'notes')),weather.map(([,condition])=>condition));
 const review=createItineraryReview(proposal,scope);
 assert.equal(review.items.filter(row=>row.included).length,18);
 assert.ok(review.items.filter(row=>!row.included).every(row=>row.original.title===optional||weather.some(([title])=>title===row.original.title)));
});

test('one combined or omitted weather block becomes two individually selectable literal alternatives',()=>{
 for(const merged of [false,true]){
  const raw=transcript();
  raw.blocks=raw.blocks.filter(block=>!weather.some(([title])=>title===block.title));
  if(merged)raw.blocks.push({page:2,heading:'',time:'',title:weather[0][0],role:'alternative',
   excerpt:weather.map(([,condition])=>condition).join(' ')});
  const review=createItineraryReview(itineraryPdfTranscriptToProposal(raw,source),scope);
  const reviewAlternatives=review.items.filter(item=>item.source_warnings.some(w=>w.startsWith('Alternativa opcional:')));
  assert.deepEqual(reviewAlternatives.map(item=>[item.original.title,item.original.notes,item.included]),
   weather.map(([title,condition])=>[title,condition,false]));
  assert.ok(reviewAlternatives.every(item=>item.evidence.notes[0].page===2));
 }
});

test('review shows local approximate clocks and confirms a draft without re-adding saved visits',async()=>{
 const raw=transcript(),proposal=itineraryPdfTranscriptToProposal(raw,source);
 const enriched=await itineraryPdfEnrichTimeZones(proposal,{source,transcript:raw,resolvePlace:async city=>city==='Arties'?'Europe/Madrid':null});
 const review=createItineraryReview(enriched,scope);
 const old={id:id(4),title:departure,timing_kind:'approximate',status:'planned',is_fixed:true,
  time_zone:'Europe/Madrid',local_date:'2026-11-08',approximate_start_time:'09:00:00',
  updated_at:'2026-11-01T10:00:00Z',photo_count:0,link_count:0};
 const existing=[old],snapshot=summarizeItineraryReview(review,existing);
 assert.equal(snapshot.items.filter(item=>item.existing_matches.length).length,1);
 const context={...scope,projection:[],startDate:'2026-11-07',endDate:'2026-11-09',
  convertLocalTime:()=>{throw Error('Approximate times must not be resolved to instants');}};
 const decisions=automaticEquivalentDecisions(snapshot,existing);
 assert.deepEqual(decisions.map(({action,target_id})=>[action,target_id]),[['keep',old.id]]);
 decisions.push(...prepareFlashDecisions(snapshot,{existing,decisions},context));
 assert.equal(decisions.length,18);
 const state={existing,decisions,retire:[]};
 const combined=combineImportItinerary(snapshot,state,context);
 assert.equal(combined.plan.summary.pending,0);
 assert.equal(combined.plan.can_commit,true);
 assert.ok(combined.items.every(item=>!item.startsAt&&!item.endsAt&&!item.conditional));
 assert.equal(importReviewTime(snapshot.items.find(item=>item.values.title===optional).values),'≈ 15:30–17:30');
 assert.match(flashPlanningHtml({combined,assessment:{issues:[]},solutions:[]},snapshot,state,context,{deferred:[],history:[]}),/<time>≈ 13:00–14:15<\/time>/);
 const request=await prepareReconciliationRequest(snapshot,state,context);
 assert.equal(request.p_changes.length,17);
 assert.ok(request.p_changes.every(change=>change.action==='add'&&change.id!==old.id&&
  change.fields.timing_kind==='approximate'&&!change.fields.starts_at&&!change.fields.ends_at&&change.fields.approximate_start_time));
 assert.equal(request.p_changes.filter(change=>change.fields.title===departure).length,2);

 const index=review.items.findIndex(item=>item.original.title===optional);
 changeItineraryReviewItem(review,index,'included',true);
 const selected=summarizeItineraryReview(review,existing);
 const next=await prepareReconciliationRequest(selected,{...state,decisions:[...decisions,
  ...prepareFlashDecisions(selected,state,context)]},context);
 const baths=next.p_changes.find(change=>change.fields.title===optional).fields;
 assert.equal(baths.is_optional,true);
 assert.equal(baths.approximate_end_time,'17:30');

 const reservedVisit=snapshot.items.find(item=>item.values.title==='Visita a la catedral');
 const reservation={key:'activity:reserved',sourceType:'activity',title:reservedVisit.values.title,
  localDate:'2026-11-07',status:'confirmed',startsAt:'2026-11-07T09:15:00Z',timeZone:'Europe/Madrid'};
 const reservedContext={...context,projection:[reservation]};
 const reservedState={...state,decisions:decisions.filter(d=>d.source_order!==reservedVisit.source_order)};
 assert.equal(prepareFlashDecisions(snapshot,reservedState,reservedContext).length,0);
 assert.throws(()=>decideFlash(snapshot,reservedState,reservedContext,{deferred:[],history:[]},
  reservedVisit.source_order,'update',reservation.key),/protegida/);
});
