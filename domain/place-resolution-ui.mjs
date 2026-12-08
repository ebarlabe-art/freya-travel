import {PlaceClient,placeLabel,primaryStop} from './place-resolution.mjs';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const messageKeys=['location','search','selected','pending','moreSpecific','loadError','searching','ambiguous','confirm','confirmError','searchError','no_match','rate_limited','provider_unavailable','invalid_response','conflict','empty'];
const placeMessages={
 ca:['Ubicació','Cerca el lloc','Lloc seleccionat','Ubicació pendent de verificar','Tria una ubicació més concreta per poder construir el viatge.','No s’ha pogut recuperar la ubicació.','Consultant ubicacions…','Quin lloc vols dir?','Confirma aquest lloc','No s’ha pogut confirmar. Torna-ho a provar.','No s’ha pogut consultar el lloc.','No he trobat aquest lloc. Afegeix ciutat o país.','S’han fet massa cerques. Torna-ho a provar més tard.','Ara no podem consultar llocs. El text queda conservat.','No hem pogut verificar la resposta.','El resum ha canviat. Recarrega abans de continuar.','Indica una destinació o un origen per verificar-ne la ubicació.'],
 es:['Ubicación','Buscar lugar','Lugar seleccionado','Ubicación pendiente de verificar','Elige una ubicación más concreta para construir el viaje.','No se ha podido recuperar la ubicación.','Buscando ubicaciones…','¿A qué lugar te refieres?','Confirma este lugar','No se ha podido confirmar. Inténtalo de nuevo.','No se ha podido buscar el lugar.','No hemos encontrado el lugar. Añade la ciudad o el país.','Demasiadas búsquedas. Inténtalo más tarde.','Ahora no podemos buscar lugares. El texto se conserva.','No se ha podido verificar la respuesta.','El resumen ha cambiado. Recárgalo antes de continuar.','Indica un destino o un origen para verificarlo.'],
 en:['Location','Find place','Selected place','Location awaiting verification','Choose a more specific location to build the trip.','Could not load the location.','Looking up places…','Which place did you mean?','Confirm this place','Could not confirm the place. Try again.','Could not look up the place.','No matching place found. Add the city or country.','Too many searches. Try again later.','Place search is unavailable. Your text is saved.','Could not verify the response.','The trip brief has changed. Reload before continuing.','Enter a destination or origin to verify it.'],
 fr:['Lieu','Rechercher un lieu','Lieu sélectionné','Lieu à vérifier','Choisissez un lieu plus précis pour construire le voyage.','Impossible de récupérer le lieu.','Recherche de lieux…','De quel lieu s’agit-il ?','Confirmez ce lieu','Impossible de confirmer le lieu. Réessayez.','Impossible de rechercher le lieu.','Aucun lieu trouvé. Ajoutez la ville ou le pays.','Trop de recherches. Réessayez plus tard.','La recherche est indisponible. Votre texte est conservé.','Impossible de vérifier la réponse.','Le résumé a changé. Rechargez-le avant de continuer.','Indiquez une destination ou un point de départ à vérifier.'],
 it:['Località','Cerca il luogo','Luogo selezionato','Località da verificare','Scegli una località più precisa per costruire il viaggio.','Impossibile recuperare la località.','Ricerca di località…','Quale luogo intendi?','Conferma questo luogo','Impossibile confermare il luogo. Riprova.','Impossibile cercare il luogo.','Luogo non trovato. Aggiungi la città o il paese.','Troppe ricerche. Riprova più tardi.','La ricerca non è disponibile. Il testo è conservato.','Impossibile verificare la risposta.','Il riepilogo è cambiato. Ricaricalo prima di continuare.','Indica una destinazione o una partenza da verificare.'],
};
const placeCopy=language=>Object.fromEntries(messageKeys.map((key,index)=>[key,(placeMessages[language]||placeMessages.ca)[index]]));
export async function mountPlaceSelector(root,{client,subject,text,briefRevision,current=()=>true,onConfirmed=()=>{},language='ca'}){
 const api=new PlaceClient(client);let selected=null,revision=0,busy=false,operation=null;
 const messages=placeCopy(language);
 root.innerHTML=`<label>${messages.location}<input maxlength="500" value="${esc(text)}"></label><button type="button" data-place-search>${messages.search}</button><p role="status"></p><div data-place-results></div>`;
 const status=root.querySelector('[role="status"]'),results=root.querySelector('[data-place-results]'),input=root.querySelector('input'),search=root.querySelector('button');
 const show=()=>{status.textContent=selected?`${messages.selected}: ${placeLabel(selected.place)}`:messages.pending;if(selected)status.textContent+=' · '+selected.place.attribution+' · Geoapify';if(selected?.place.timezone_status!=='verified'&&selected)status.textContent+=' · '+messages.moreSpecific;};
 try{const rows=await api.getPlaceBinding(subject);if(!current())return;const b=rows.find(x=>x.subject_key===subject.key);if(b){selected=b.subject_current===false?null:b;revision=b.revision;}show()}catch{if(current())status.textContent=messages.loadError}
 search.onclick=async()=>{if(busy||!current())return;busy=true;search.disabled=true;results.innerHTML='';status.textContent=messages.searching;
 try{const data=await api.searchPlaces({text:input.value,language});if(!current())return;status.textContent=data.candidates.length>1?messages.ambiguous:messages.confirm;
 for(const candidate of data.candidates){const button=document.createElement('button');button.type='button';button.textContent=placeLabel(candidate.place);results.append(button);const attr=document.createElement('small');attr.textContent=candidate.place.attribution+' · Geoapify';results.append(attr);
 button.onclick=async()=>{if(busy||!current())return;busy=true;button.disabled=true;operation??=crypto.randomUUID();try{const b=await api.confirmPlace({subject,candidate_token:candidate.candidate_token,expected_revision:revision,expected_brief_revision:briefRevision(),operation_id:operation});if(!current())return;selected={...b,place:candidate.place};revision=b.revision;operation=null;results.innerHTML='';show();await onConfirmed(selected)}catch(e){if(current())status.textContent=messages[e.code]||messages.confirmError}finally{busy=false;button.disabled=false}};
 }
 }catch(e){if(current())status.textContent=messages[e.code]||messages.searchError}finally{busy=false;search.disabled=false}};
 return {get binding(){return selected}};
}
export async function mountProposalPlaces(root,{client,row,proposal,current}){
 root.innerHTML='<h4>Ubicacions del viatge</h4><p>Confirma els llocs. La zona horària es completarà automàticament.</p>';
 const selectors=new Map(),stops=proposal.document.candidate.route.stops;
 for(const stop of stops){const section=document.createElement('section');root.append(section);selectors.set(stop.id,await mountPlaceSelector(section,{client,subject:{brief_id:row.id,proposal_id:proposal.id,key:stop.id},text:stop.destination,briefRevision:()=>row.revision,current}));if(!current())return null;}
 const optional=new Set();
 for(const component of proposal.document.candidate.components){
 if(component.kind==='transport')continue;
 const section=document.createElement('details'),summary=document.createElement('summary');summary.textContent='Ubicació pròpia: '+component.description;section.append(summary);const body=document.createElement('div');section.append(body);root.append(section);
 const selector=await mountPlaceSelector(body,{client,subject:{brief_id:row.id,proposal_id:proposal.id,key:component.id},text:'',briefRevision:()=>row.revision,current});selectors.set(component.id,selector);if(stops.some(s=>s.id===component.subject_id))optional.add(component.id);if(!current())return null;
 }
 const label=document.createElement('label');label.textContent='Base principal';const select=document.createElement('select');select.name='principal_stop_id';for(const s of stops){const option=document.createElement('option');option.value=s.id;option.textContent=s.destination;select.append(option)}select.value=primaryStop(proposal.document.candidate)||'';label.append(select);root.append(label);
 return {details(){const bindings={};for(const [key,selector]of selectors){const b=selector?.binding;if(!b&&optional.has(key))continue;if(!b||b.place?.timezone_status!=='verified')throw Error('Confirma una ubicació concreta per a cada parada.');bindings[key]=b.id;}if(!select.value)throw Error('Tria la base principal.');return {bindings,principal_stop_id:select.value}}};
}
export async function mountBriefPlaces(root,{client,row,current,onConfirmed,fields=['origin','destination'],language='ca'}){
 root.innerHTML='';
 for(const [id,d]of Object.entries(row.document.decisions)){
 if(!fields.includes(d.field)||d.knowledge!=='known'||!d.value.places)continue;
 for(const [index,text]of d.value.places.entries()){
 const section=document.createElement('section');root.append(section);await mountPlaceSelector(section,{client,subject:{brief_id:row.id,key:id+':'+index},text,briefRevision:()=>row.revision,current,onConfirmed,language});if(!current())return;
 }
 }
 if(!root.children.length)root.textContent=placeCopy(language).empty;
}
