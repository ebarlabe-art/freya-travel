import {planItineraryReconciliation,classifyReconciliationTiming,proposeUnmatchedReconciliationDecisions,suggestedReconciliationTarget} from './import-itinerary-reconciliation.mjs';
import {prepareItineraryImportRows} from './import-itinerary-write.mjs';
import {matchingExistingImportItems,importReviewTime} from './import-itinerary-review.mjs';
// Preserve the existing public export for callers and cached frontend versions.
export {importScheduleIssue,classifyReconciliationTiming,proposeUnmatchedReconciliationDecisions,suggestedReconciliationTarget} from './import-itinerary-reconciliation.mjs';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function reconciliationPlan(snapshot,state){return planItineraryReconciliation({snapshot,existing:state.existing,decisions:state.decisions,retireExistingIds:state.retire})}

const matchesFor=(item,existing)=>existing.filter(row=>matchingExistingImportItems(item.values,[row]).length>0);
export function reconciliationHtml(snapshot,state,disabled=false){
 let plan,error;
 try{plan=reconciliationPlan(snapshot,state)}catch(e){error=e.message}
 const summary=plan?.summary;
 const choices=[['review','Tria una opció'],['keep','Conserva la visita que ja tenia'],['update','Actualitza la visita existent'],['add','Afegeix al viatge'],['skip','No incorporis la proposta']];
 const oldName=old=>(old.localDate||'Dia pendent')+' · '+(old.timeLabel||'Sense hora')+' — '+old.title;
 const eligible=proposeUnmatchedReconciliationDecisions(snapshot,state);
 const rowDecision=item=>(state.decisions||[]).find(x=>x.source_order===item.source_order);
 const existingMatches=item=>matchesFor(item,state.existing);
 const matched=snapshot.items.filter(item=>existingMatches(item).length>0);
 const unmatched=snapshot.items.filter(item=>existingMatches(item).length===0);
 const pending=summary?.pending??snapshot.items.filter(item=>item.included!==false&&!rowDecision(item)).length;
 let html='<div class="itinerary-reconcile-intro"><h3>Decideix què canvia al viatge</h3>'+
  '<p class="itinerary-reconcile-progress" role="status" data-reconcile-summary>'+
  (summary?summary.new+' noves · '+summary.updated+' actualitzacions · '+summary.retired+' retirades · '+summary.preserved+' existents conservades · '+summary.pending+' decisions pendents':esc(error||'Revisa les decisions'))+'</p>'+
  '<p><strong>'+pending+' decisions per prendre.</strong> Primer revisa les coincidències. Després marca les visites noves. Res no canviarà fins a la confirmació final.</p>'+
  '<p class="muted">Els vols, hotels, reserves i documents no es modificaran. Les visites retirades es conservaran com a cancel·lades.</p>'+
  '</div>';
 if(error)html+='<p role="alert" class="itinerary-import-warning">'+esc(error)+'. Revisa les decisions abans de desar.</p>';
 if(eligible.length&&!state.unified)html+='<div class="itinerary-reconcile-quick"><p><strong>'+eligible.length+' visites sense coincidència aparent.</strong> Pots marcar-les com a noves d’un sol cop i revisar-les després.</p>'+
  '<button type="button" id="itineraryReconcileSuggestNew" '+(disabled?'disabled':'')+'>Marca '+eligible.length+' com a noves (sense desar)</button></div>';
 const renderRow=item=>{
  const decision=rowDecision(item);
  const action=item.included===false?'skip':decision?.action||'review';
  const found=existingMatches(item);
  const risky=found.length>0;
  const tag=action==='review'?(risky?'⚠ Possible coincidència':'Pendent de decidir'):
   action==='add'?'✓ Afegir':action==='update'?'✓ Actualitzar':action==='keep'?'✓ Conservar existent':'— Ignorar';
  const date=esc(item.values.local_date||'Dia pendent'),hour=esc(importReviewTime(item.values)||'Sense hora'),title=esc(item.values.title||'Sense títol');
  let itemHtml='<details class="itinerary-reconcile-card" data-reconcile-row="'+item.source_order+'"><summary>'+
    '<span class="itinerary-reconcile-date">'+date+' · '+hour+'</span><span class="itinerary-reconcile-title">'+title+'</span>'+
    '<span class="itinerary-reconcile-decision">'+esc(tag)+'</span></summary><div class="itinerary-reconcile-body">';
  if(risky){
   itemHtml+='<div class="itinerary-reconcile-existing"><strong>Ja tens programada una visita semblant:</strong>';
   itemHtml+=found.map(old=>'<p>'+esc(oldName(old))+(old.status!=='planned'||old.is_fixed||old.photo_count||old.link_count?' · Protegida':'')+'</p>').join('');
   itemHtml+='</div><p><strong>Què vols fer?</strong> Si és la mateixa visita amb un dia nou, tria «Actualitza la visita existent». Així no la duplicarem.</p>';
  }else itemHtml+='<p>Freya no ha trobat una visita coincident. Pots afegir-la, ignorar-la o vincular-la manualment amb una que ja hi sigui.</p>';
  itemHtml+='<p><strong>Proposta del PDF:</strong> '+date+' · '+hour+' · '+esc(item.values.location_name||'Lloc pendent')+'</p>';
  if(classifyReconciliationTiming(item.values).is_tentative&&item.values.start_local_time)
   itemHtml+='<p role="note" class="itinerary-reconcile-note">⏳ Hora orientativa o pendent de confirmació: es conservarà com a aproximada, sense avís d’hora exacta.</p>';
  itemHtml+='<label>Decisió<select data-reconcile-action="'+item.source_order+'" '+(disabled||item.included===false?'disabled':'')+'>'+
    choices.map(([value,label])=>'<option value="'+value+'" '+(action===value?'selected':'')+'>'+esc(label)+'</option>').join('')+'</select></label>';
  if(action==='update'||action==='keep'){
   const priority=new Set(found.map(x=>x.id));
   const options=[...found,...state.existing.filter(x=>!priority.has(x.id))];
   itemHtml+='<label>Quina visita que ja tens?<select data-reconcile-target="'+item.source_order+'" '+(disabled?'disabled':'')+'><option value="">Tria una visita</option>'+
    options.map(old=>'<option value="'+esc(old.id)+'" '+(decision?.target_id===old.id?'selected':'')+'>'+
     esc(oldName(old))+(old.status!=='planned'||old.is_fixed||old.photo_count||old.link_count?' · Protegida':'')+'</option>').join('')+'</select></label>';
  }
  itemHtml+='<p class="muted">Si cal corregir una data, un lloc o el text, desplega «Editar les dades del PDF» al final de la comparació.</p></div></details>';
  return itemHtml;
 };
 if(state.unified){
 const pendingItems=snapshot.items.filter(item=>item.included!==false&&!rowDecision(item));
 const resolved=snapshot.items.filter(item=>!pendingItems.includes(item));
 html='<h3>Excepcions que necessiten revisió ('+pendingItems.length+')</h3><p>Les visites existents es conserven. Només has de decidir els casos ambigus; pots revisar totes les decisions abans de confirmar.</p>'+pendingItems.map(renderRow).join('')+'<details data-reconcile-resolved><summary>Veure les decisions preparades ('+resolved.length+')</summary>'+resolved.map(renderRow).join('')+'</details>';
 return html;
 }
 if(matched.length)html+='<h4 class="itinerary-reconcile-section">1 · Possibles coincidències ('+matched.length+')</h4>'+
  '<p class="muted">Compara el que ja tens amb la proposta nova; no cal afegir dues vegades la mateixa visita.</p>'+matched.map(renderRow).join('');
 html+='<h4 class="itinerary-reconcile-section">'+(matched.length?'2':'1')+' · Propostes sense coincidència ('+unmatched.length+')</h4>'+
  '<p class="muted">Aquestes propostes són noves segons la comparació. Revisa si t’interessen abans d’incorporar-les.</p>'+unmatched.map(renderRow).join('');
 const updatedIds=new Set((state.decisions||[]).filter(d=>d.action==='update'||d.action==='keep').map(d=>d.target_id));
 html+='<details class="itinerary-reconcile-old"><summary>Visites que ja tenies: conserva-les o retira-les ('+state.existing.length+')</summary>'+
  '<p>Per defecte es conserven totes. Només retira una visita antiga si ja no forma part del nou itinerari. Retirar significa cancel·lar, no esborrar.</p>'+
  state.existing.map(old=>{
    const protectedRow=old.status!=='planned'||old.is_fixed||old.photo_count||old.link_count;
    const linked=updatedIds.has(old.id);
    return '<label class="itinerary-reconcile-old-row">'+esc(oldName(old))+
      '<select data-reconcile-retire="'+esc(old.id)+'" '+(disabled||protectedRow||linked?'disabled':'')+'><option value="keep">Conserva</option>'+
      '<option value="retire" '+(state.retire.includes(old.id)?'selected':'')+'>Retira (cancel·la)</option></select>'+
      (linked?'<span class="muted">Ja vinculada a una proposta del PDF.</span>':protectedRow?'<span class="muted">Protegida: no es pot retirar aquí.</span>':'')+'</label>';
  }).join('')+'</details>';
 return html;
}
// Infer local clock zones from day evidence, never from the device. Ambiguous
// destinations stay grouped for a single explicit user choice.
export function missingImportZoneGroups(snapshot,existing=[],stops=[],tripZone=''){
 const groups=new Map();
 const valid=z=>{if(typeof z!=='string'||!z)return false;try{new Intl.DateTimeFormat('en',{timeZone:z});return true}catch{return false}};
 const normalize=v=>String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 for(const item of snapshot.items){
  if(!item.included||!item.values.local_date||!item.values.start_local_time||item.values.time_zone||['flight','accommodation'].includes(item.classification_hint))continue;
  const day=item.values.local_date;if(!groups.has(day))groups.set(day,[]);groups.get(day).push(item);
 }
 return [...groups].sort(([a],[b])=>a.localeCompare(b)).map(([day,items])=>{
  const known=[...new Set(existing.filter(x=>(x.localDate||x.local_date)===day&&x.status!=='cancelled').map(x=>x.time_zone).concat(snapshot.items.filter(x=>x.included&&x.values.local_date===day&&!['flight','accommodation'].includes(x.classification_hint)).map(x=>x.values.time_zone)).filter(valid))];
  const options=[...new Set([...known,...stops.map(x=>x.time_zone),tripZone].filter(valid))];
  const namedOther=items.some(item=>stops.some(stop=>{const name=normalize(stop.canonical_name||stop.label);return name&&valid(stop.time_zone)&&stop.time_zone!==known[0]&&normalize([item.values.city,item.values.location_name,item.values.title].join(' ')).includes(name)}));
  const crossBorder=items.some(item=>/\b(vol|flight|ferry|transfronterer|international|internacional)\b/i.test(item.values.title||''));
  return {day,items:items.map(x=>x.index),options,suggested:known.length===1?known[0]:options.length===1?options[0]:'',automatic:known.length===1&&!namedOther&&!crossBorder?known[0]:''};
 });
}
export function applyImportDayZone(review,api,snapshot,day,zone){
 if(!zone||typeof zone!=='string')throw Error('Indica un fus horari vàlid.');
 try{new Intl.DateTimeFormat('en',{timeZone:zone})}catch{throw Error('Indica un fus horari vàlid.')}
 const group=missingImportZoneGroups(snapshot).find(x=>x.day===day);
 if(!group)return 0;
 for(const index of group.items)api.changeItineraryReviewItem(review,index,'time_zone',zone);
 return group.items.length;
}
const protectedForReplacement=row=>row.status!=='planned'||row.is_fixed||row.photo_count!==0||row.link_count!==0||/\b(reserva|reservad[ao]|confirmad[ao]|confirmed|booked|ticket|bitllet|entrada|entrades)\b/i.test(row.title+' '+(row.notes||''));
// A revised programme never cancels a row by omission. Only explicitly selected,
// unlinked manual rows on a day represented by the PDF can be retired.
export function replacementCandidates(snapshot,state){
 const days=new Set(snapshot.items.filter(x=>x.included&&x.values.local_date).map(x=>x.values.local_date));
 const linked=new Set(state.decisions.filter(x=>['keep','update'].includes(x.action)).map(x=>x.target_id));
 return state.existing.filter(row=>days.has(row.localDate||row.local_date)&&!linked.has(row.id)&&!protectedForReplacement(row)&&!snapshot.items.some(item=>item.included&&matchingExistingImportItems(item.values,[row]).length));
}
export function selectReplacementRetirements(snapshot,state,ids){
 const allowed=new Set(replacementCandidates(snapshot,state).map(x=>x.id));
 if(!Array.isArray(ids)||ids.some(id=>!allowed.has(id)))throw Error('Hi ha visites protegides o vinculades que no es poden retirar.');
 const retire=[...new Set([...state.retire.filter(id=>!allowed.has(id)),...ids])];
 reconciliationPlan(snapshot,{...state,retire});
 return retire;
}
export async function prepareReconciliationRequest(snapshot,state,context){
 const plan=reconciliationPlan(snapshot,state);
 if(!plan.can_commit)throw Error('Resol totes les decisions abans de desar.');
 const changed=plan.rows.filter(r=>['add','update'].includes(r.action));
 const rows=changed.length?await prepareItineraryImportRows({...snapshot,items:snapshot.items.filter(i=>changed.some(r=>r.source_order===i.source_order))},{...context,existing:[]}):[];
 const changes=changed.map((choice,i)=>{
  const {id,trip_id,created_by,status,is_fixed,...fields}=rows[i];
  const classification=classifyReconciliationTiming(choice.values);
  fields.is_optional=fields.is_optional||classification.is_optional;
  if(classification.is_tentative&&fields.timing_kind==='exact'){
   // Keep the proposed local time without scheduling an exact-time notification.
   fields.timing_kind='approximate';
   fields.local_date=choice.values.local_date;
   fields.approximate_start_time=choice.values.start_local_time;
   fields.approximate_end_time=choice.values.end_local_time||null;
   fields.starts_at=null;
   fields.ends_at=null;
  }
  return {action:choice.action,id:choice.action==='update'?choice.target_id:id,fields};
 });
 changes.push(...plan.retire.map(r=>({action:'retire',id:r.id})));
 return {p_trip_id:context.tripId,p_document_id:context.documentId,p_operation_id:crypto.randomUUID(),p_expected_existing:plan.expected_existing,p_changes:changes};
}
// Validate the receipt against the actual confirmed request, not the UI preview.
export function reconciliationReceiptMatches(request,data){
 if(!request||!data||data.operation_id!==request.p_operation_id||!Array.isArray(request.p_changes)||!request.p_changes.length)return false;
 const fields={add:'added',update:'updated',retire:'retired'};
 const expected={added:0,updated:0,retired:0};
 for(const change of request.p_changes){if(!Object.hasOwn(fields,change.action))return false;expected[fields[change.action]]++}
 return Object.keys(expected).every(key=>Number.isInteger(data[key])&&data[key]===expected[key]);
}
export function reconciliationError(error){return ({RIG_STORAGE:'No s’ha enviat cap canvi: el navegador no permet conservar el comprovant de recuperació. Revisa l’espai o els permisos d’emmagatzematge.',RIG_STALE:'El planning ha canviat. Torna a carregar la comparació i revisa les decisions.',RIG_PROTECTED:'Una visita té fotos, vincles, progrés o un horari fix. No s’ha modificat res.',RIG_FORBIDDEN:'No tens accés a aquest viatge.',RIG_DOCUMENT_UNAVAILABLE:'El document original ja no és accessible.',RIG_DATE:'Revisa les dates respecte del viatge.',RIG_ZONE:'Revisa la zona horària.',RIG_END_TIME:'Revisa l’hora final. El nou horari ha de conservar una hora final vàlida si l’activitat ja en tenia una.',RIG_TARGET_EXISTS:'Una visita ja consta al viatge. Recarrega i revisa la comparació.'})[error?.message]||'No s’ha confirmat el desament. Pots reintentar la mateixa operació sense duplicar-la.'}
