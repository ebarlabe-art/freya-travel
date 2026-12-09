import {matchingPlanningFlight,canonicalPlanningFlights} from './flight-journey-identity.mjs';
// Presentation/decision adapter for RIG-03B/RIG-04. No IO or second planning engine.
import {matchingExistingImportItems,compareImportActivity,existingReviewValues,importReviewTime} from './import-itinerary-review.mjs';
import {analyzePlanning} from './import-itinerary-planning-ui.mjs';
import {proposeUnmatchedReconciliationDecisions,importScheduleIssue} from './import-itinerary-reconciliation.mjs';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const protectedRow=r=>r.reservation||r.is_fixed||r.status!=='planned'||r.photo_count>0||r.link_count>0;
export const flashDay=d=>/^\d{4}-\d{2}-\d{2}$/.test(d||'')?new Intl.DateTimeFormat('ca',{day:'numeric',month:'short',timeZone:'UTC'}).format(new Date(d+'T12:00Z')):'Dia pendent';
const time=(instant,zone)=>{if(!instant)return '';try{return new Intl.DateTimeFormat('ca',{hour:'2-digit',minute:'2-digit',timeZone:zone||'UTC',hourCycle:'h23'}).format(new Date(instant))}catch{return ''}};
export function flashMatches(item,state,context){
 if(item.classification_hint==='flight'){
  const matches=matchingPlanningFlight(item.values,context.projection||[],context.convertLocalTime);
  if(matches.length)return canonicalPlanningFlights(matches).map(row=>({...row,id:row.key,reservation:true,timeLabel:time(row.startsAt,row.timeZone)}));
 }
 const manual=state.existing.filter(row=>matchingExistingImportItems(item.values,[row]).length);
 const reservations=(context.projection||[]).filter(row=>row.sourceType!=='manual'&&row.status!=='cancelled'&&!row.isCancelled).filter(row=>
  matchingExistingImportItems(item.values,[row]).length||(['flight','accommodation'].includes(item.classification_hint)&&row.sourceType===item.classification_hint&&row.localDate===item.values.local_date));
 return [...manual,...reservations.map(row=>({...row,id:row.key,reservation:true,localDate:row.localDate,timeLabel:time(row.startsAt,row.timeZone),title:row.title}))];
}
export function prepareFlashDecisions(snapshot,state,context){
 // Low extraction confidence is an uncertainty, not a mandatory per-row choice.
 // Required field validation and duplicate guards are still the existing writer's.
 const draft={...snapshot,items:snapshot.items.filter(i=>!importScheduleIssue(i,context)&&!flashMatches(i,state,context).length).map(i=>({...i,review_flags:i.review_flags.filter(f=>f!=='possible_overlap_in_review')}))};
 return proposeUnmatchedReconciliationDecisions(draft,state);
}
// Explicit batch action: never guesses a target or overrides an earlier choice.
export function clearScheduleUpdates(snapshot,state,context,flash){
 if(context.sourcesReady===false)return [];
 const matches=snapshot.items.filter(i=>i.included!==false).map(item=>({item,rows:flashMatches(item,state,context)}));
 const used=new Set(state.decisions.map(d=>d.target_id));
 return matches.flatMap(({item,rows})=>{
  if(!['manual','activity'].includes(item.classification_hint)||state.decisions.some(d=>d.source_order===item.source_order)||state.manualReview?.has(item.source_order)||flash.deferred.includes(item.source_order)||importScheduleIssue(item,context)||rows.length!==1)return [];
  const target=rows[0],v=item.values;
  if(protectedRow(target)||used.has(target.id)||state.retire.includes(target.id)||matches.filter(m=>m.rows.some(r=>r.id===target.id)).length!==1)return [];
  const c=compareImportActivity(v,[target]);
  if(c.kind!=='modified'||c.targetId!==target.id||!c.changes.some(x=>['local_date','start_local_time','end_local_time'].includes(x.key)))return [];
  if(!v.local_date||!v.time_zone||!v.start_local_time||!v.end_local_time||v.timing_kind==='approximate'||item.source_warnings?.some(w=>/^(Alternativa opcional:|Evidència pendent:|Data ambigua:)/.test(w)))return [];
  if(/reserva(?:da|t|tada)?|confirmad[ao]|confirmed|booked|ticket|bitllet|entrada|entrades|transport|tren\b|train\b|autob[uú]s|bus\b|ferry|vol\b|flight\b/i.test(v.title+' '+(v.notes||'')))return [];
  return [{source_order:item.source_order,action:'update',target_id:target.id}];
 });
}
export function flashQueue(snapshot,state,context,flash){
 return snapshot.items.filter(i=>i.included!==false&&!state.decisions.some(d=>d.source_order===i.source_order)&&!flash.deferred.includes(i.source_order)&&flashMatches(i,state,context).length);
}
export function decideFlash(snapshot,state,context,flash,order,action,targetId){
 const item=snapshot.items.find(i=>i.source_order===order);if(!item||item.included===false)throw Error('La proposta ha canviat.');
 const matches=flashMatches(item,state,context),target=matches.find(r=>r.id===targetId);
 if(!['keep','update','later'].includes(action)||(!target&&action!=='later'))throw Error('Tria primer quina visita coincideix.');
 if(action==='update'&&protectedRow(target))throw Error('Aquesta reserva o visita està protegida.');
 const previous=state.decisions.filter(d=>d.source_order===order),deferred=[...flash.deferred];
 let decisions=state.decisions.filter(d=>d.source_order!==order);
 if(action!=='later')decisions.push({source_order:order,action:target.reservation?'skip':action,...(target.reservation?{}:{target_id:target.id})});
 // Validate the tentative decision using the real reconciliation/planning engine.
 analyzePlanning(snapshot,{...state,decisions},context);
 flash.history.push({order,previous,deferred});flash.deferred=flash.deferred.filter(n=>n!==order);
 if(action==='later')flash.deferred.push(order);
 state.decisions=decisions;
}
export function reopenFlashMatches(snapshot,state,context,flash){
 // Revisit an existing draft, without touching protected rows or persisted data.
 const orders=new Set(snapshot.items.filter(i=>i.included!==false&&flashMatches(i,state,context).length).map(i=>i.source_order));
 const toReview=state.decisions.filter(d=>orders.has(d.source_order)&&!d.automatic);
 if(!toReview.length)return 0;
 state.decisions=state.decisions.filter(d=>!orders.has(d.source_order)||d.automatic);
 flash.deferred=[];flash.history=[];flash.targets={};
 return toReview.length;
}
export function undoFlash(state,flash){const last=flash.history.pop();if(!last)return;state.decisions=[...state.decisions.filter(d=>d.source_order!==last.order),...last.previous];flash.deferred=last.deferred;}
export function flashRecommendation(snapshot,state,context,item,target,previous={}){
 const unknown={choice:null,text:'No tinc prou informació per recomanar una data'};
 if(!target)return unknown;
 if(protectedRow(target))return {choice:'keep',text:'Conserva el compromís existent: està protegit i no es pot moure des d’aquesta importació.'};
 if(context.sourcesReady===false)return unknown;
 const before=existingReviewValues(target),v=item.values;
 const complete=x=>x.local_date&&x.time_zone&&x.start_local_time&&x.end_local_time&&x.end_local_time>x.start_local_time;
 const flexible=x=>!x.fixed&&!x.reservation&&!['confirmed','reserved'].includes(x.status)&&!/(reserva|confirmed|booked|ticket|entrada|bitllet)/i.test(x.title||'')&&/\b(esmorzar|breakfast|dinar lliure|sopar lliure|passeig|walk|parc|park)\b/i.test(x.title||'');
 const flexibilityNote=(context.projection||[]).some(flexible)||state.existing.some(flexible)||snapshot.items.some(i=>flexible(i.values))?' Un esmorzar lliure o passeig és flexible: podem revisar-ne la franja, no és per si sol una reserva fixa.':'';
 if(!complete(v)||!complete(before))return {choice:null,text:'Viabilitat pendent: falta confirmar l’hora final o la durada de la visita. No puc recomanar una data com a millor sense aquesta dada. Cal comprovar també l’obertura i els trajectes.'+flexibilityNote};
 try{
  const variants=['keep','update'].map(action=>analyzePlanning(snapshot,{...state,decisions:[...state.decisions.filter(d=>d.source_order!==item.source_order),{source_order:item.source_order,action,target_id:target.id}]},context,previous));
  const problems=variants.map(a=>a.assessment.issues.filter(i=>i.kind==='conflict'||i.kind==='tight'));
  // Compare the whole planning, not only the candidate. Never trade one new
  // conflict for another; route/opening evidence is validated by RIG-04.
  const signature=i=>i.code+'|'+i.message;
  for(let good=0;good<2;good++){
   const bad=1-good,known=new Set(problems[bad].map(signature));
   if(problems[good].length<problems[bad].length&&problems[good].every(i=>known.has(signature(i)))){
    const removed=problems[bad].find(i=>!problems[good].some(j=>signature(j)===signature(i)));
    const action=good===0?'Conservar':'Canviar';
    const other=removed.code==='overlap'?variants[bad].combined.items.find(x=>removed.keys.includes(x.key)&&x.key!=='pdf:'+item.source_order&&x.key!=='manual:'+target.id):null;
    if(other&&flexible(other))return {choice:null,text:'Viabilitat pendent: la coincidència és amb «'+other.title+'», una activitat flexible. Revisa primer si es pot moure aquesta franja; no és un motiu suficient per descartar la visita. Cal confirmar durades, obertura i trajectes.'};
    const reason=removed.code==='overlap'?'un solapament horari'+(other?' amb «'+other.title+'»':' amb una altra visita'):removed.code==='travel'?'un trajecte sense prou temps':removed.code==='closed'?'una visita fora de l’horari d’obertura verificat':'un conflicte detectat al planning';
    return {choice:good===0?'keep':'update',text:action+' evita '+reason+'. Això només evita aquest conflicte conegut; cal confirmar l’obertura i els trajectes abans de donar la data per viable.'};
   }
  }
 }catch{}
 return unknown;
}
const contextHtml=(items,day,exclude)=>items.filter(x=>x.localDate===day&&x.key!==exclude).sort((a,b)=>String(a.values?.start_local_time||a.timeLabel||time(a.startsAt,a.timeZone)).localeCompare(String(b.values?.start_local_time||b.timeLabel||time(b.startsAt,b.timeZone)))).map(x=>'<li>'+esc(importReviewTime(x.values)||x.timeLabel||time(x.startsAt,x.timeZone)||'Hora pendent')+' · '+esc(x.title)+(x.sourceType!=='manual'||x.fixed?' · Reserva/protegida':'')+'</li>').join('');
export function comparisonHtml(values,existing){
 const c=compareImportActivity(values,existing),labels={title:'Nom',local_date:'Dia',start_local_time:'Inici',end_local_time:'Final',time_zone:'Zona horària',timing_kind:'Tipus d’horari',location_name:'Lloc',city:'Ciutat',address:'Adreça',notes:'Notes'};
 const label={new:'Activitat nova',unchanged:'Activitat existent, sense canvis',modified:'Modificació proposada',ambiguous:'Coincidència ambigua: cal confirmar la identitat'}[c.kind];
 return '<section data-import-comparison="'+c.kind+'"><strong>'+label+'</strong>'+c.changes.map(x=>'<div class="flash-options"><section class="flash-option"><small>Abans · '+labels[x.key]+'</small><span>'+esc(x.before||'Sense dades')+'</span></section><section class="flash-option"><small>Després · '+labels[x.key]+'</small><span>'+esc(x.after||'Sense dades')+'</span></section></div>').join('')+'</section>';
}
export function flashHtml(snapshot,state,context,flash,analysis,{busy=false}={}){
 const queue=flashQueue(snapshot,state,context,flash),item=queue[0];if(!item)return '';
 const matches=flashMatches(item,state,context),target=matches.length===1?matches[0]:matches.find(r=>r.id===flash.targets[item.source_order]);
 const rec=flashRecommendation(snapshot,state,context,item,target,analysis);
 const oldDay=target?.localDate||target?.local_date||'',newDay=item.values.local_date;
 const total=snapshot.items.filter(i=>i.included!==false&&flashMatches(i,state,context).length&&!state.decisions.some(d=>d.source_order===i.source_order&&d.automatic)).length;
 const column=(label,day,hour,key)=>'<section class="flash-option"><small>'+label+'</small><strong>'+esc(flashDay(day))+'</strong><b>'+esc(hour||'Hora pendent')+'</b><details><summary>Altres compromisos</summary><ul>'+contextHtml(analysis.combined.items,day,key)+'</ul></details></section>';
 return '<article class="import-flash" tabindex="-1" aria-labelledby="importFlashTitle" data-flash-order="'+item.source_order+'"><p class="flash-progress">Coincidència '+(total-queue.length+1)+' de '+total+'</p><h3 id="importFlashTitle">'+esc(item.values.title)+'</h3><p>Una visita, dues alternatives. Només canviarem l’esborrany.</p>'+
 (matches.length>1?'<label>Quina visita coincideix?<select data-flash-target="'+item.source_order+'"><option value="">Selecciona la visita existent</option>'+matches.map(r=>'<option value="'+esc(r.id)+'" '+(target?.id===r.id?'selected':'')+'>'+esc(flashDay(r.localDate)+' · '+r.title)+'</option>').join('')+'</select></label>':'')+
 (target&&!target.reservation?comparisonHtml(item.values,[target]):'')+'<div class="flash-options" data-flash-date-options>'+column('Al teu viatge',oldDay,target?.timing_kind==='approximate'?importReviewTime(existingReviewValues(target)):target?.timeLabel,target?.reservation?target.id:'manual:'+target?.id)+column('Al PDF',newDay,importReviewTime(item.values),'pdf:'+item.source_order)+'</div><p class="flash-advice"><strong>Freya et proposa</strong><br>'+esc(rec.text)+'</p><div class="flash-actions">'+
 ['keep','update'].map(action=>'<button type="button" data-flash-action="'+action+'" data-flash-target-id="'+esc(target?.id||'')+'" class="'+(rec.choice===action?'flash-recommended':'secondary')+'" '+(busy||!target||(action==='update'&&protectedRow(target))?'disabled':'')+'>'+(action==='keep'?'Conservar l’existent · ':'Acceptar la modificació · ')+esc(flashDay(action==='keep'?oldDay:newDay))+'</button>').join('')+'</div><div class="flash-footer"><button type="button" class="secondary" data-flash-action="later" '+(busy?'disabled':'')+'>Decidir més tard</button><button type="button" class="secondary" data-flash-undo '+(busy||!flash.history.length?'disabled':'')+'>Desfer</button></div></article>';
}
export function flashPlanningHtml(analysis,snapshot,state,context,flash,{busy=false}={}){
 const conflicts=analysis.assessment.issues.filter(i=>i.kind==='conflict'||i.kind==='tight');
 const bad=new Set(conflicts.flatMap(i=>i.keys)),verified=new Set(conflicts.filter(i=>i.kind==='conflict').flatMap(i=>i.keys));
 const row=x=>'<li class="flash-plan-row"><time>'+esc(importReviewTime(x.values)||x.timeLabel||time(x.startsAt,x.timeZone)||'Sense hora')+'</time><div><strong>'+esc(x.title)+'</strong>'+(verified.has(x.key)?'<strong class="itinerary-conflict-badge">⚠ Conflicte horari</strong>':'')+'<small>'+esc(x.key.startsWith('pdf:')?(state.decisions.find(d=>d.source_order===x.sourceOrder)?.action==='update'?'Canvia':'S’incorporarà'):'Es conserva')+'</small></div></li>';
 const days=items=>{const sorted=[...items].sort((a,b)=>String(a.localDate).localeCompare(String(b.localDate))||String(a.values?.start_local_time||a.timeLabel||time(a.startsAt,a.timeZone)).localeCompare(String(b.values?.start_local_time||b.timeLabel||time(b.startsAt,b.timeZone))));let out='',day=null;for(const x of sorted){if(day!==x.localDate){if(day!==null)out+='</ul>';day=x.localDate;out+='<h4>'+esc(flashDay(day))+'</h4><ul class="flash-plan-list">'}out+=row(x)}return out+(day!==null?'</ul>':'');};
 const deferred=snapshot.items.filter(i=>flash.deferred.includes(i.source_order)&&!state.decisions.some(d=>d.source_order===i.source_order));
 const classification=snapshot.items.filter(i=>i.included!==false).map(i=>{const reservations=flashMatches(i,state,context).filter(r=>r.reservation);return reservations.length?{kind:'ambiguous'}:compareImportActivity(i.values,state.existing)});
 const comparisonSummary='<p data-comparison-summary>'+classification.filter(c=>c.kind==='unchanged').length+' sense canvis · '+classification.filter(c=>c.kind==='new').length+' noves · '+classification.filter(c=>c.kind==='modified').length+' modificacions proposades · '+classification.filter(c=>c.kind==='ambiguous').length+' coincidències ambigües</p>';
 const revisitable=snapshot.items.some(i=>i.included!==false&&flashMatches(i,state,context).length&&state.decisions.some(d=>d.source_order===i.source_order&&!d.automatic));
 return comparisonSummary+'<div class="flash-overview"><section data-flash-valid><h3>Activitats sense conflictes detectats</h3><p class="muted">Sense conflictes detectats amb les dades disponibles. La manca de dades no garanteix la viabilitat.</p>'+days(analysis.combined.items.filter(x=>!bad.has(x.key)))+'</section><section data-flash-conflicts><h3>Conflictes per resoldre</h3>'+(!conflicts.length&&!deferred.length?'<p>No s’han detectat incompatibilitats.</p>':'')+days(analysis.combined.items.filter(x=>bad.has(x.key)))+'<ul>'+conflicts.map(i=>'<li>'+esc(i.message)+'</li>').join('')+'</ul>'+deferred.map(i=>'<p>'+esc(i.values.title)+' · Decisió posposada <button type="button" data-flash-resume="'+i.source_order+'">Revisar coincidència</button></p>').join('')+analysis.solutions.map(p=>'<article class="flash-solution"><p>'+esc(p.label)+'</p><button type="button" data-planning-accept="'+p.id+'" '+(busy?'disabled':'')+'>Acceptar el canvi proposat</button></article>').join('')+'</section></div>'+(revisitable?'<button type="button" class="secondary" data-flash-revisit '+(busy?'disabled':'')+'>Tornar a revisar les coincidències del PDF</button>':'')+'<button type="button" class="secondary" data-flash-undo '+(busy||!flash.history.length?'disabled':'')+'>Desfer l’última decisió</button>';
}
