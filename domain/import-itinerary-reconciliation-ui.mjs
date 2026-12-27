import {planItineraryReconciliation,classifyReconciliationTiming,proposeUnmatchedReconciliationDecisions,suggestedReconciliationTarget,importScheduleIssue} from './import-itinerary-reconciliation.mjs';
import {prepareItineraryImportRows} from './import-itinerary-write.mjs';
import {railPair,matchingExistingImportItems,importReviewTime,compareImportActivity,existingReviewValues} from './import-itinerary-review.mjs';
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

// Guided import: single review proposal backed by the existing reconciliation contract.
// No write, route lookup or irreversible action occurs in this module.
const normalizeGuide=v=>String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const uniqueGuide=values=>[...new Set(values.filter(Boolean))];
const guideDay=row=>row.localDate||row.local_date||'';
const guideProtected=row=>row.reservation||row.status!=='planned'||row.is_fixed||row.photo_count>0||row.link_count>0||
 /\b(?:reservad[ao]s?|reservat[sa]?|reserva|confirmed|confirmad[ao]s?|confirmat[sa]?|booked|bitllets?|tickets?|boarding pass|entrada comprada|vols?|flights?|hotels?|allotjaments?)\b/i.test(normalizeGuide(row.title+' '+(row.notes||'')));
// A manually-entered reminder may correspond to a real reservation whose
// source is a different table. Do not retire or move it on text flags alone.
const guideOperationalMatch=(row,context={})=>{
 if(!row)return false;
 const values=existingReviewValues(row);
 return (context.projection||[]).some(source=>source.sourceType&&source.sourceType!=='manual'&&
  source.status!=='cancelled'&&!source.isCancelled&&
  matchingExistingImportItems(values,[source]).length>0);
};
const guideRowProtected=(row,context={})=>guideProtected(row)||guideOperationalMatch(row,context);
const guideZoneValid=z=>{try{if(!z)return false;new Intl.DateTimeFormat('en',{timeZone:z});return true}catch{return false}};
const guideZones=values=>uniqueGuide(values).filter(guideZoneValid);
const guideAlternatives=item=>(item.source_warnings||[]).some(w=>w.startsWith('Alternativa opcional:'));
const guideInScope=(item,guide)=>guide.mode!=='replace'||!item.values.local_date||guide.days.includes(item.values.local_date);
export function createGuidedImport(snapshot,existing,context={},saved=null){
 const days=uniqueGuide(snapshot.items.filter(i=>i.included&&!guideAlternatives(i)).map(i=>i.values.local_date)).sort();
 const active=existing.filter(r=>r.status!=='cancelled');
 const overlap=days.some(day=>active.some(r=>guideDay(r)===day));
 const mode=saved&&['create','complete','replace'].includes(saved.mode)?saved.mode:active.length||(context.projection||[]).length?'complete':'create';
 return {mode,days:saved&&Array.isArray(saved.days)?saved.days.filter(d=>days.includes(d)):days,
  preserved:saved&&Array.isArray(saved.preserved)?saved.preserved.filter(id=>existing.some(r=>r.id===id)):[],
  suggested:overlap?'replace':mode};
}
export function guidedScopeSnapshot(snapshot,guide){
 return {...snapshot,items:snapshot.items.map(item=>guideInScope(item,guide)?item:{...item,included:false})};
}
// Use verified destinations and the address evidence in the proposal before
// looking at the old agenda. Never infer a cross-border transport's clock.
const guideAddressNote=v=>String(v.notes||'').match(/^([^·\n]{1,250},[^·\n]{1,80})\s*·/u)?.[1]||'';
const guidePlaceName=v=>String(v.city||'').trim()||
 String(v.address||guideAddressNote(v)).match(/,\s*([\p{L}][\p{L} '’·-]{1,64})\s*$/u)?.[1]?.trim()||'';
const guideNamedText=item=>normalizeGuide([item.values.city,item.values.address,guideAddressNote(item.values),
 item.values.location_name,item.values.title].filter(Boolean).join(' '));
const guideTransport=item=>['flight','local_transport'].includes(item.classification_hint)||
 /\b(?:flight|vol|vuelo|international|internacional|cross border|frontera|ferry|trasllat|transfer)\b/.test(guideNamedText(item));
export function guidedZoneGroups(snapshot,existing,stops=[],tripZone='',projection=[]){
 const active=snapshot.items.filter(item=>item.included&&item.values.local_date);
 const places=stops.filter(s=>guideZoneValid(s.time_zone)&&String(s.canonical_name||s.label||'').trim()).map(s=>({
  name:String(s.canonical_name||s.label).trim(),alias:String(s.label||'').trim(),zone:s.time_zone,country:s.country_code||''
 }));
 // Reuse a city and zone explicitly present in another row of this proposal.
 // Conflicting zones for the same city remain ambiguous.
 for(const item of active){
  const name=guidePlaceName(item.values),zone=item.values.time_zone;
  if(!guideTransport(item)&&name&&guideZoneValid(zone)&&!places.some(p=>normalizeGuide(p.name)===normalizeGuide(name)&&p.zone===zone))places.push({name,alias:'',zone,country:''});
 }
 const all=guideZones(places.map(p=>p.zone));
 const namedPlaces=item=>{
  const named=guideNamedText(item),city=normalizeGuide(guidePlaceName(item.values));
  const explicit=city?places.filter(p=>[p.name,p.alias].some(v=>normalizeGuide(v)===city)):[];
  if(city)return explicit;
  const direct=places.filter(p=>[p.name,p.alias].some(v=>{const n=normalizeGuide(v);return n.length>=3&&(' '+named+' ').includes(' '+n+' ')}));
  if(direct.length)return direct;
  const header=normalizeGuide((item.evidence?.local_date||[]).map(e=>e.excerpt).join(' '));
  return places.filter(p=>[p.name,p.alias].some(v=>{const n=normalizeGuide(v);return n.length>=3&&(' '+header+' ').includes(' '+n+' ')}));
 };
 const ownZones=item=>guideZones(namedPlaces(item).map(p=>p.zone));
 const dayEvidence=day=>guideZones(active.filter(p=>p.values.local_date===day&&!guideTransport(p)).flatMap(p=>[p.values.time_zone,...ownZones(p)]));
 const groups=new Map();
 for(const item of active){
  const v=item.values,day=v.local_date;
  if(!v.start_local_time||v.time_zone)continue;
  const named=namedPlaces(item),namedZones=ownZones(item),city=guidePlaceName(v);
  const pdfDay=dayEvidence(day);
  const sameDay=guideZones([...existing.filter(row=>guideDay(row)===day&&row.status!=='cancelled').map(row=>row.time_zone),
   ...projection.filter(row=>row.localDate===day&&!['flight','local_transport','transport'].includes(row.sourceType)&&row.status!=='cancelled'&&!row.isCancelled).map(row=>row.timeZone)]);
  const crossBorder=guideTransport(item)&&(all.length>1||namedZones.length>1||item.classification_hint==='flight');
  const unknownCity=!!city&&!namedZones.length;
  const route=railPair(v.title);
  const trains=route?existing.filter(r=>guideDay(r)===day&&r.status!=='cancelled'&&railPair(r.title)===route):[];
  const knownZone=trains.length===1&&item.classification_hint==='local_transport'&&guideZoneValid(trains[0].time_zone)&&
   !unknownCity&&namedZones.every(z=>z===trains[0].time_zone)&&trains[0].time_zone;
  const automatic=knownZone||!crossBorder&&!unknownCity&&(namedZones.length===1?namedZones[0]:namedZones.length>1?'':pdfDay.length===1?pdfDay[0]:pdfDay.length>1?'':sameDay.length===1?sameDay[0]:
   !sameDay.length&&all.length===1?all[0]:!sameDay.length&&!all.length&&stops.length<=1&&guideZoneValid(tripZone)?tripZone:'');
  const key=(automatic?day+'|'+automatic:!crossBorder&&city?'city|'+normalizeGuide(city):day+'|pending')+(crossBorder?'|'+item.source_order:'');
  const choices=places.filter((p,i)=>places.findIndex(q=>normalizeGuide(q.name)===normalizeGuide(p.name)&&q.zone===p.zone)===i);
  if(!groups.has(key))groups.set(key,{key,day,days:[],automatic:automatic||'',items:[],options:[],places:choices,city:city||''});
  const group=groups.get(key);group.items.push(item.index);
  if(!group.days.includes(day))group.days.push(day);
  group.options=guideZones([...group.options,...namedZones,...pdfDay,...sameDay,...all,tripZone]);
 }
 return [...groups.values()];
}
export function applyGuidedZone(review,api,group,zone){
 if(!guideZoneValid(zone)||!group?.items?.length)throw Error('RIG_ZONE');
 for(const index of group.items){
  const item=review.items[index];
  if(item&&!api.reviewItemValue(item,'time_zone'))api.changeItineraryReviewItem(review,index,'time_zone',zone);
 }
}
// Never select a retirement by absence alone: the user must enter replace mode
// and select the affected days. Keep anything that may match another PDF row.
export function guidedRetireCandidates(snapshot,state,guide,context={}){
 if(guide.mode!=='replace'||context.sourcesReady===false)return [];
 const linked=new Set(state.decisions.filter(d=>['update','keep'].includes(d.action)).map(d=>d.target_id));
 return state.existing.filter(row=>guide.days.includes(guideDay(row))&&!guideRowProtected(row,context)&&!linked.has(row.id)&&
  !snapshot.items.some(item=>matchingExistingImportItems(item.values,[row]).length));
}
function guideSameClock(item,row,{preserveNotes=false}={}){
 const v=item.values,b=existingReviewValues({...row,time_zone:row.time_zone||row.timeZone,starts_at:row.starts_at||row.startsAt,ends_at:row.ends_at||row.endsAt});
 return normalizeGuide(v.title)===normalizeGuide(b.title)&&v.local_date===b.local_date&&
  (!v.start_local_time||classifyReconciliationTiming(v).is_tentative===(b.timing_kind==='approximate'||b.timingKind==='approximate'))&&
  (v.start_local_time||'')===(b.start_local_time||'')&&
  ['end_local_time','time_zone','location_name','city','address',...(preserveNotes?[]:['notes'])].every(k=>!v[k]||normalizeGuide(v[k])===normalizeGuide(b[k]));
}
function guideSafePartialEnd(item,row){
 const v=item.values,b=existingReviewValues(row);
 if(!v.start_local_time||v.end_local_time||!b.end_local_time)return true;
 return v.start_local_time<b.end_local_time&&
  !(classifyReconciliationTiming(v).is_tentative&&row.timing_kind==='exact');
}
export function guidedCanUpdate(item,row,guide,context={}){return !!row&&!guideRowProtected(row,context)&&guideSafePartialEnd(item,row)&&(guide.mode!=='replace'||guide.days.includes(guideDay(row)))}
export function guidedCanReplace(item,row,state,guide,context={}){
 return guide.mode==='replace'&&!!row&&!guideRowProtected(row,context)&&guide.days.includes(guideDay(row))&&guideInScope(item,guide)&&
  state.existing.filter(r=>r.status!=='cancelled'&&matchingExistingImportItems(item.values,[r]).length).every(r=>r.id===row.id)&&matchingExistingImportItems(item.values,[row]).length>0;
}
export function prepareGuidedImport(raw,state,guide,context={},reservationMatches=()=>[]){
 const snapshot=guidedScopeSnapshot(raw,guide);
 const explicit=state.decisions.filter(d=>!d.guided&&!d.automatic&&!d.suggested&&snapshot.items.some(i=>i.source_order===d.source_order&&i.included||i.source_order===d.source_order&&d.action==='skip'));
 const decisions=explicit.filter(d=>{
  const item=raw.items.find(i=>i.source_order===d.source_order);
  if(!item||!guideInScope(item,guide))return false;
  const reserved=reservationMatches(item).some(row=>row.reservation);
  // A previously accepted new activity must be rechecked after loading fresher
  // operational sources. It cannot create a duplicate of a new reservation.
  if(d.action==='add'&&!d.replace_target_id&&(reserved||state.existing.some(row=>
    row.status!=='cancelled'&&matchingExistingImportItems(item.values,[row]).length)))return false;
  if(d.action==='update'&&(!guidedCanUpdate(item,state.existing.find(r=>r.id===d.target_id),guide,context)||reserved))return false;
  if(d.replace_target_id&&(!guidedCanReplace(item,state.existing.find(r=>r.id===d.replace_target_id),state,guide,context)||reserved))return false;
  return true;
 });
 const used=new Set(decisions.map(d=>d.target_id));
 const matches=new Map(snapshot.items.map(item=>[item.source_order,state.existing.filter(row=>matchingExistingImportItems(item.values,[row]).length)]));
 // In complete mode an identical scheduled visit is already present. PDF notes
 // do not overwrite existing notes, and need not trigger a question by themselves.
 const same=(item,row)=>guideSameClock(item,row,{preserveNotes:guide.mode==='complete'});
 const add=(item,action,target_id)=>{decisions.push({source_order:item.source_order,action,...(target_id?{target_id}:{}),guided:true});if(target_id)used.add(target_id)};
 for(const item of snapshot.items){
  if(decisions.some(d=>d.source_order===item.source_order)||state.manualReview?.has(item.source_order)&&guideInScope(item,guide))continue;
  if(!guideInScope(raw.items.find(i=>i.source_order===item.source_order),guide)){add(item,'skip');continue}
  const candidates=matches.get(item.source_order);
  const exact=candidates.filter(r=>r.status!=='cancelled'&&same(item,r));
  const found=exact.length===1?exact[0]:candidates.length===1?candidates[0]:null;
  const reserved=reservationMatches(item).filter(row=>row.reservation);
  if(!item.included){
   if(guideAlternatives(item)||!item.source_warnings?.some(w=>w.startsWith('Evidència pendent:'))||found&&guideSameClock(item,found))add(item,'skip');
   continue;
  }
  if(context.sourcesReady===false)continue;
  if(importScheduleIssue(item,context))continue;
  if(reserved.length&&exact.length!==1){
   // A matching reservation is not writable by this RPC. A unique unchanged
   // commitment is preserved; ambiguous changes require explicit exclusion.
   if(reserved.length===1&&!candidates.length&&guideSameClock(item,reserved[0]))add(item,'skip');
   continue;
  }
  if(!found&&!candidates.length){add(item,'add');continue}
  if(!found||used.has(found.id))continue;
  const shared=snapshot.items.filter(i=>i.included&&matches.get(i.source_order).some(r=>r.id===found.id));
  if(shared.length!==1&&!(exact.length===1&&shared.filter(i=>same(i,found)).length===1))continue;
  const comparison=compareImportActivity(item.values,[found]);
  if(found.status!=='cancelled'&&(same(item,found)||comparison.kind==='unchanged')){add(item,'keep',found.id);continue}
  if(guide.mode==='replace'&&guide.days.includes(guideDay(found))&&!guideRowProtected(found,context)&&
   comparison.kind==='modified'&&guideSafePartialEnd(item,found)&&
   (['manual','activity'].includes(item.classification_hint)||
    (item.classification_hint==='local_transport'&&railPair(item.values.title)&&railPair(item.values.title)===railPair(found.title)&&
     guideDay(found)===item.values.local_date&&found.time_zone===item.values.time_zone&&candidates.length===1))&&
   (!item.values.notes||normalizeGuide(item.values.notes)===normalizeGuide(found.notes)) /* SQL preserves original notes on UPDATE */)add(item,'update',found.id);
 }
 const retire=uniqueGuide([...guidedRetireCandidates(raw,{...state,decisions},guide,context).filter(row=>!guide.preserved.includes(row.id)).map(row=>row.id),...decisions.map(d=>d.replace_target_id)]);
 return {snapshot,decisions,retire};
}
// A successful transport response is not enough. Compare returned persisted
// rows with the request. SQL intentionally preserves omitted update fields,
// existing notes, sort order and optionality; verify fields it actually writes.
export function guidedReceiptPersisted(request,rows){
 if(!Array.isArray(rows)||!request?.p_changes?.length)return false;
 const byId=new Map(rows.map(row=>[row.id,row]));
 const equal=(key,a,b)=>{
  if(key==='starts_at'||key==='ends_at')return a&&b?Date.parse(a)===Date.parse(b):!a&&!b;
  if(key==='approximate_start_time'||key==='approximate_end_time')return String(a||'').slice(0,5)===String(b||'').slice(0,5);
  return (a??null)===(b??null);
 };
 return request.p_changes.every(change=>{
  const row=byId.get(change.id);
  if(!row)return false;
  if(change.action==='retire')return row.status==='cancelled';
  if(row.status!=='planned'||row.title!==change.fields.title)return false;
  const f=change.fields;
  if(change.action==='add')return Object.entries(f).every(([k,v])=>equal(k,row[k],v));
  return ['location_name','address','city','time_zone','starts_at','ends_at','approximate_start_time','approximate_end_time'].every(k=>f[k]==null||equal(k,row[k],f[k]))&&
   (f.timing_kind==='date'?guideDay(existingReviewValues(row))===f.local_date:row.timing_kind===f.timing_kind&&(!f.local_date||row.local_date===f.local_date))&&
   (!f.is_optional||row.is_optional===true);
 });
}


// A no-op is a successful review only when all sources and decisions are ready.
export function guidedNoChanges(state,guide,{context={},conflicts=[],reviewed=[],busy=false,preparing=false,completed=false,offline=false,stale=false,planningReady=true,error=''}={}){
 const p=state.plan?.summary;
 return !state.pendingRequest&&!busy&&!preparing&&!completed&&!offline&&!stale&&planningReady&&!error&&context.sourcesReady!==false&&
  !(guide.mode==='replace'&&!guide.days.length)&&!!p&&state.plan.complete!==false&&!p.pending&&!p.new&&!p.updated&&!p.retired&&
  !conflicts.some(c=>!reviewed.includes(c.fingerprint));
}
/** Present the actual save gate and reconciliation decisions, without changing either. */
export function guidedSaveSummaryHtml(raw,state,guide,{text,language='ca',context={},zones=[],conflicts=[],reviewed=[],busy=false,preparing=false,completed=false,offline=false,stale=false,planningReady=true,canSave=false,error=''}={}){
 const t=(key,values)=>esc(text(key,values));
 const dayLabel=day=>/^\d{4}-\d{2}-\d{2}$/.test(day||'')?new Intl.DateTimeFormat(language,{weekday:'long',day:'numeric',month:'long',timeZone:'UTC'}).format(new Date(day+'T12:00Z')):text('pendingDay');
 const counts=state.plan?.summary?'<p>'+t('counts',state.plan.summary)+'</p>':'';
 if(guidedNoChanges(state,guide,{context,conflicts,reviewed,busy,preparing,completed,offline,stale,planningReady,error}))return '';
 if(canSave)return '<section class="guided-save-summary" data-guide-save-summary role="status"><strong>'+t(state.pendingRequest?'guideRetryReady':'guideSaveReady')+'</strong>'+counts+'</section>';
 const blockers=[],seenZones=new Set();
 const add=(key,target='',title='')=>blockers.push({key,target,title});
 if(busy||preparing)add('guideWait');
 if(completed)add('guideAlreadySaved');
 if(offline)add('guideOffline');
 if(!state.pendingRequest){
  if(stale)add('guideStale','reload');
  if(context.sourcesReady===false)add('guideSourcesPending');
  if(!planningReady&&!preparing)add('guidePlanUnavailable','error');
  if((!state.plan||error)&&!preparing)add('guideReviewError','error');
  if(guide.mode==='replace'&&!guide.days.length)add('guideSelectDays','days');
  for(const conflict of state.plan?.conflicts||[]){
   const item=raw.items.find(i=>i.source_order===conflict.source_order);
   if(!item)continue;
   const issue=item.included?importScheduleIssue(item,context):null;
   const zoneIndex=issue==='timezone_needs_confirmation'?zones.findIndex(g=>g.items.includes(item.index)):-1;
   if(zoneIndex>=0){if(!seenZones.has(zoneIndex)){seenZones.add(zoneIndex);add('guideWhere','zone:'+zoneIndex,(zones[zoneIndex].days||[zones[zoneIndex].day]).map(dayLabel).join(' · '))}continue}
   const section=issue?'edit':conflict.reason==='possible_existing_match'?'choice':'row';
   const key=issue||(conflict.reason==='possible_existing_match'?'guideMatchShort':conflict.reason==='excluded_needs_decision'?'guideExcludedDecision':'reviewIssue');
   add(key,zoneIndex>=0?'zone:'+zoneIndex:'row:'+item.source_order+':'+section,dayLabel(item.values.local_date)+' · '+(item.values.title||text('missingTitle')));
  }
  if(conflicts.some(c=>!reviewed.includes(c.fingerprint)))add('guideConflictsHelp','conflicts');
  if(state.plan&&!state.plan.can_commit&&!state.plan.summary.pending&&!(guide.mode==='replace'&&!guide.days.length))add('guideNoChanges');
 }
 if(!blockers.length)add('guideReviewError','error');
 return '<section class="guided-save-summary guided-pending" data-guide-save-summary><h4>'+t('guideSaveBlocked')+'</h4>'+counts+'<p>'+t('guideSaveWhy')+'</p>'+
  '<ul>'+blockers.map(b=>'<li>'+(b.title?'<strong>'+esc(b.title)+'</strong> ':'')+'<span>'+t(b.key)+'</span>'+
   (b.target&&!busy&&!preparing?'<button type="button" class="secondary" data-guide-jump="'+esc(b.target)+'" aria-label="'+esc(text('guideReview')+(b.title?': '+b.title:': '+text(b.key)))+'">'+t('guideReview')+'</button>':'')+'</li>').join('')+'</ul></section>';
}
// Compare the fields supplied by the PDF against each actual candidate, not an
// inferred duplicate identity. Missing PDF values are explicitly distinguished.
function guidedComparisonHtml(item,matches,{text,dayLabel}){
 if(!matches.length)return '';
 const t=key=>esc(text(key));
 const v=item.values;
 const fields=[['title','titleField'],['local_date','dateField'],['start_local_time','startField'],['end_local_time','endField'],['location_name','placeField'],['city','cityField'],['address','addressField'],['time_zone','zoneField']];
 const formatted=(key,value,pdf)=>esc(value?(key==='local_date'?dayLabel(value):value):text(pdf?'guidePdfMissing':'guideValueMissing'));
 return '<section class="guided-comparisons" data-guide-comparison="'+item.source_order+'"><p><strong>'+t('guideCompare')+'</strong></p>'+
  matches.map(row=>{
   const before=existingReviewValues({...row,time_zone:row.time_zone||row.timeZone,starts_at:row.starts_at||row.startsAt,ends_at:row.ends_at||row.endsAt});
   const changed=fields.filter(([key])=>v[key]&&normalizeGuide(v[key])!==normalizeGuide(before[key]));
   return '<div class="guided-comparison"><div class="guided-comparison-head"><strong>'+t('guideAgendaBefore')+(row.status==='cancelled'?' · '+t('guideCancelledHistory'):'')+'</strong><strong>'+t('guidePdfAfter')+'</strong></div>'+
    fields.filter(([key])=>key==='title'||key==='local_date'||key==='start_local_time'||key==='end_local_time'||before[key]||v[key]).map(([key,label])=>
     '<div class="guided-comparison-field'+(changed.some(([k])=>k===key)?' guided-difference':'')+'"><small>'+t(label)+'</small><span>'+formatted(key,before[key],false)+'</span><span>'+formatted(key,v[key],true)+'</span></div>').join('')+
    (changed.length?'<p>'+t('guideDetectedDifferences')+': '+changed.map(([,label])=>t(label)).join(' · ')+'</p>':'<p>'+t('guideNoFieldDifference')+'</p>')+
    '</div>';
  }).join('')+'</section>';
}

export function guidedImportHtml(raw,state,guide,{text,language='ca',context={},zones=[],conflicts=[],reviewed=[],busy=false,reservationMatches=()=>[],error='',diagnostics='',solutions=[]}={}){
 const t=(key,values)=>esc(text(key,values));
 const dayLabel=day=>/^\d{4}-\d{2}-\d{2}$/.test(day||'')?new Intl.DateTimeFormat(language,{weekday:'long',day:'numeric',month:'long',timeZone:'UTC'}).format(new Date(day+'T12:00Z')):text('pendingDay');
 const disabled=busy?' disabled':'',items=raw.items,plan=state.plan;
 const knownDays=uniqueGuide(items.map(i=>i.values.local_date)).sort();
 const actions=new Map(state.decisions.map(d=>[d.source_order,d]));
 const modes=['create','complete','replace'];
 const status=(item,decision)=>!guideInScope(item,guide)?'guideOut':!item.included&&decision?.action!=='skip'?'guidePending':!decision?'guidePending':{add:'guideNew',update:'guideUpdated',keep:'guideKept',skip:'guideSkipped'}[decision.action]||'guidePending';
 const renderItem=item=>{
  const v=item.values,decision=actions.get(item.source_order),inScope=guideInScope(item,guide);
  const old=state.existing.find(r=>r.id===(decision?.target_id||decision?.replace_target_id));
  const matched=state.existing.filter(row=>matchingExistingImportItems(v,[row]).length);
  const reserved=reservationMatches(item).filter(row=>row.reservation);
  const issue=importScheduleIssue(item,context);
  const pending=!decision&&inScope&&(item.included||item.source_warnings?.some(w=>w.startsWith('Evidència pendent:')));
  const identical=decision?.action==='keep'&&old&&guideSameClock(item,old,{preserveNotes:guide.mode==='complete'});
  const needsDecision=state.manualReview?.has(item.source_order)&&!matched.length&&!reserved.length&&!issue;
  const editable=busy||!inScope?' disabled':'';
  const fields=[['title','titleField','text',200],['local_date','dateField','date',10],['start_local_time','startField','time',5],['end_local_time','endField','time',5],['location_name','placeField','text',200],['city','cityField','text',200],['address','addressField','text',500],['time_zone','zoneField','text',100],['notes','notesField','text',4000]];
  return '<article class="guided-item'+(pending?' guided-pending':'')+'" data-guided-row="'+item.source_order+'"><div class="guided-row"><div><small>'+esc(importReviewTime(v)||'')+'</small><strong>'+esc(v.title||text('missingTitle'))+'</strong><span class="guided-tag">'+t(status(item,decision))+'</span></div><label class="guided-check"><input type="checkbox" data-guide-include="'+item.index+'"'+(item.included?' checked':'')+editable+' aria-label="'+esc(text('include')+': '+v.title)+'"></label></div>'+
   ([v.location_name,v.address,v.city].some(Boolean)?'<p class="guided-place">'+esc(uniqueGuide([v.location_name,v.address,v.city]).join(' · '))+'</p>':'')+
   (old&&(decision?.action==='update'||decision?.replace_target_id)?'<p class="guided-before">'+t('guideBefore')+': '+esc(dayLabel(guideDay(old))+' · '+(old.timeLabel||'')+' · '+old.title)+'</p>':'')+
   (v.notes?'<p class="guided-note">'+esc(v.notes)+'</p>':'')+
   (guideAlternatives(item)?'<small>'+t('optionalActivity')+'</small>':'')+
   (pending&&issue&&issue!=='timezone_needs_confirmation'?'<p class="itinerary-import-warning">'+t(issue)+'</p>':'')+
   (pending&&reserved.length?'<p class="itinerary-import-warning">'+t('guideReservedMatch')+' '+esc(reserved.map(r=>r.title).join(', '))+'</p>':'')+
   (pending&&matched.length?'<p class="itinerary-import-warning">'+t('guideMatch')+'</p>':'')+
   (pending&&!item.included?'<button type="button" class="secondary" data-guide-skip="'+item.index+'"'+editable+'>'+t('skip')+'</button>':'')+
   (item.included&&inScope&&(needsDecision||matched.length||reserved.length||decision?.action==='skip')?
    '<details data-guide-choice="'+item.source_order+'"'+(pending&&!issue?' open':'')+'><summary>'+t('guideDecision')+'</summary>'+
    (identical?'<p>'+t('guideNoFieldDifference')+'</p>':guidedComparisonHtml(item,matched.length?matched:reserved,{text,dayLabel}))+
    '<select data-guide-choice-select="'+item.source_order+'" aria-label="'+t('guideDecision')+'"'+editable+'>'+
    '<option value="review"'+(!decision?' selected':'')+'>'+t('guidePending')+'</option>'+
    (needsDecision?'<option value="add">'+t('guideNew')+'</option>':'')+
    (decision?.action==='add'&&!decision?.replace_target_id?'<option value="add" selected>'+t('guideNew')+'</option>':'')+
    matched.map(row=>'<option value="keep:'+esc(row.id)+'"'+(decision?.action==='keep'&&decision.target_id===row.id?' selected':'')+'>'+t('guideKept')+' · '+esc(dayLabel(guideDay(row))+' '+(row.timeLabel||'')+' · '+row.title)+'</option>'+
      (guidedCanUpdate(item,row,guide,context)&&!reserved.length&&!issue?'<option value="update:'+esc(row.id)+'"'+(decision?.action==='update'&&decision.target_id===row.id?' selected':'')+'>'+t('guideUpdated')+' · '+esc(row.title)+'</option>':'')+
      (guidedCanReplace(item,row,state,guide,context)&&!reserved.length&&!issue?'<option value="replace:'+esc(row.id)+'"'+(decision?.replace_target_id===row.id?' selected':'')+'>'+t('guideReplaceVisit')+' · '+esc(row.title)+'</option>':'')).join('')+
    '<option value="skip"'+(decision?.action==='skip'?' selected':'')+'>'+t('guideSkipped')+'</option></select>'+
    (v.notes&&matched.length?'<small>'+t('guideNotesPreserved')+'</small>':'')+'</details>':'')+
   '<details data-guide-editor="'+item.index+'"><summary>'+t('edit')+'</summary><div class="guided-fields">'+fields.map(([key,label,type,max])=>
    '<label><span>'+t(label)+'</span>'+(key==='notes'?'<textarea maxlength="'+max+'" data-guide-edit="'+item.index+'" data-guide-field="'+key+'"'+editable+'>'+esc(v[key]||'')+'</textarea>':
    '<input type="'+type+'" maxlength="'+max+'" value="'+esc(v[key]||'')+'" data-guide-edit="'+item.index+'" data-guide-field="'+key+'"'+editable+'>')+'</label>').join('')+'</div></details></article>';
 };
 const retirement=guidedRetireCandidates(raw,state,guide,context);
 const explicitRetirement=state.existing.filter(row=>state.decisions.some(d=>d.replace_target_id===row.id));
 const groups=[...knownDays,...(items.some(i=>!i.values.local_date)?['']:[])];
 return '<fieldset class="guided-mode"><legend>'+t('guideMode')+'</legend>'+modes.map(mode=>'<label class="guided-mode-option"><input type="radio" name="guided-import-mode" value="'+mode+'"'+(guide.mode===mode?' checked':'')+disabled+'><span><strong>'+t('guideMode_'+mode)+'</strong><small>'+t('guideModeDesc_'+mode)+'</small></span></label>').join('')+
  (guide.suggested==='replace'&&guide.mode!=='replace'?'<p class="muted">'+t('guideSuggestReplace')+'</p>':'')+'</fieldset>'+
  (guide.mode==='replace'?'<section class="guided-box" data-guide-days><strong>'+t('guideDays')+'</strong><p>'+t('guideDaysHelp')+'</p>'+knownDays.map(day=>'<label class="guided-checkline"><input type="checkbox" data-guide-day="'+esc(day)+'"'+(guide.days.includes(day)?' checked':'')+disabled+'>'+esc(dayLabel(day))+'</label>').join('')+'</section>':'')+
  '<p class="guided-protection">'+t('guideProtected')+'</p>'+
  (error?'<p role="alert" class="itinerary-import-warning">'+esc(error)+'</p>':'')+
  zones.map((g,i)=>g.automatic?'':'<section class="guided-box"><strong>'+t('guideWhere')+'</strong><p>'+esc((g.days||[g.day]).map(dayLabel).join(' · '))+' · '+t('guideLocalHours',{count:g.items.length})+'</p><p>'+t('guideZoneHelp')+'</p><label><span>'+t('guideChoosePlace')+'</span><input type="text" list="guide-zones-'+i+'" data-guide-zone-input="'+i+'" value="'+esc(g.city||'')+'" autocomplete="off"'+disabled+'><datalist id="guide-zones-'+i+'">'+(g.places||[]).map(p=>'<option value="'+esc(p.name)+'">'+esc(p.country||'')+'</option>').join('')+'</datalist></label><button type="button" class="secondary" data-guide-zone="'+i+'"'+disabled+'>'+t('guideApplyZone')+'</button></section>').join('')+
  groups.map(day=>{
   const rows=items.filter(i=>(i.values.local_date||'')===day).sort((a,b)=>(a.values.start_local_time||'99:99').localeCompare(b.values.start_local_time||'99:99'));
   const retiring=retirement.filter(r=>guideDay(r)===day);
   const oldRows=state.existing.filter(row=>guideDay(row)===day&&row.status!=='cancelled'&&!retiring.includes(row)&&!state.retire.includes(row.id)&&!state.decisions.some(d=>d.target_id===row.id&&['update','keep'].includes(d.action)));
   const kept=rows.filter(i=>{const d=actions.get(i.source_order);return d?.guided&&d.action==='keep'});
   return '<section class="guided-day" data-guided-day="'+esc(day)+'"><h4>'+esc(dayLabel(day))+'</h4>'+rows.filter(i=>!kept.includes(i)).map(renderItem).join('')+
    (kept.length?'<details class="guided-box" data-guide-kept="'+esc(day)+'"><summary>'+t('guideAlreadyPresent',{count:kept.length})+'</summary>'+kept.map(renderItem).join('')+'</details>':'')+
    (retiring.length?'<details class="guided-box" open><summary>'+t('guideRetiring',{count:retiring.filter(r=>!guide.preserved.includes(r.id)).length})+'</summary>'+retiring.map(row=>'<label class="guided-checkline"><input type="checkbox" data-guide-retire="'+esc(row.id)+'"'+(!guide.preserved.includes(row.id)?' checked':'')+disabled+'><span>'+esc((row.timeLabel?row.timeLabel+' · ':'')+row.title)+'</span></label>').join('')+'</details>':'')+
    (explicitRetirement.filter(row=>guideDay(row)===day).length?'<section class="guided-box"><strong>'+t('guideRetiring',{count:explicitRetirement.filter(row=>guideDay(row)===day).length})+'</strong>'+explicitRetirement.filter(row=>guideDay(row)===day).map(row=>'<p>'+esc(row.title)+'</p>').join('')+'</section>':'')+
    (oldRows.length?'<details class="guided-box"><summary>'+t('guideExisting',{count:oldRows.length})+'</summary>'+oldRows.map(row=>'<p>'+esc((row.timeLabel?row.timeLabel+' · ':'')+row.title)+(guideRowProtected(row,context)?' · '+t('guideLocked'):'')+'</p>').join('')+'</details>':'')+'</section>';
  }).join('')+
  (conflicts.length?'<section class="guided-box guided-pending" data-guide-conflicts><h4>'+t('guideConflicts',{count:conflicts.length})+'</h4><p>'+t('guideConflictsHelp')+'</p>'+conflicts.map(c=>'<p>'+esc(c.items.map(i=>i.title).join(' / '))+'</p>').join('')+
    (solutions.length?'<details><summary>'+t('guideSuggestions')+'</summary>'+solutions.map(p=>'<p>'+esc(p.label)+'</p><button type="button" class="secondary" data-planning-accept="'+p.id+'"'+disabled+'>'+t('guideApplySuggestion')+'</button>').join('')+'</details>':'')+
    (conflicts.some(c=>!reviewed.includes(c.fingerprint))?'<button type="button" class="secondary" data-guide-ack'+disabled+'>'+t('guideAcknowledge')+'</button>':'<small>'+t('guideAcknowledged')+'</small>')+'</section>':'')+
  (diagnostics?'<details data-guide-diagnostics><summary>'+t('guideDiagnostics')+'</summary>'+diagnostics+'</details>':'')+
  '<div class="guided-footer"><button type="button" class="secondary" data-guide-pause'+disabled+'>'+t('guidePause')+'</button><button type="button" class="ghost" data-guide-reset'+disabled+'>'+t('guideReset')+'</button><button type="button" class="ghost" data-guide-discard'+(busy&&!state.pendingRequest?' disabled':'')+'>'+t('guideDiscard')+'</button></div>';
}
