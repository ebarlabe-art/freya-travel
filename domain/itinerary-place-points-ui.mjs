import {validPointPlace,MAX_POINTS,activityGeographicPoints,extractActivityPoints,savedActivityPoints,pointSnapshot,pointPlace,pointMapUrl,normalizePointName,matchingPointCandidate} from './itinerary-place-points.mjs';
const el=(tag,text)=>{const node=document.createElement(tag);if(text!==undefined)node.textContent=text;return node};
// This is display-only: never change provider matches, the selected snapshot or auto-resolution.
// Only collapse equal names in the same city/country at almost the same coordinates.
const nearSamePoint=(a,b)=>{
 const north=(a.latitude-b.latitude)*111195;
 const east=(a.longitude-b.longitude)*111195*Math.cos((a.latitude+b.latitude)*Math.PI/360);
 return Number.isFinite(north)&&Number.isFinite(east)&&Math.hypot(north,east)<=120;
};
export function visiblePointCandidates(options){
 const shown=[];
 for(const p of options){
  const duplicate=shown.some(previous=>
   (p.provider_place_id&&p.provider_place_id===previous.provider_place_id)||
   (normalizePointName(p.canonical_name)&&normalizePointName(p.canonical_name)===normalizePointName(previous.canonical_name)&&
    p.country_code===previous.country_code&&
    (!p.locality||!previous.locality||normalizePointName(p.locality)===normalizePointName(previous.locality))&&nearSamePoint(p,previous))
  );
  if(!duplicate)shown.push(p);
 }
 return shown;
}
export function pointCandidateDescription(p){
 const name=normalizePointName(p.canonical_name);
 const segments=String(p.formatted_address||'').split(',').map(x=>x.trim()).filter(Boolean);
 const local=segments.find(x=>normalizePointName(x)!==name);
 const where=local||p.locality||p.country_code||'';
 return [where,p.coordinate_role==='representative_point'?'Zona aproximada':'Lloc exacte'].filter(Boolean).join(' · ');
}

// Describe the verified server snapshot, never the search results or local draft.
export function pointSaveMessage(snapshot){
 const points=snapshot.points,confirmed=points.filter(p=>p.status!=='pending'&&validPointPlace(p.place)).length;
 if(!points.length)return 'Canvis desats. No hi ha ubicacions seleccionades.';
 if(confirmed===points.length)return 'Canvis desats. Ubicacions confirmades al servidor: '+confirmed+'.';
 return 'Canvis desats. Ubicacions confirmades: '+confirmed+'. Punts pendents de confirmar: '+(points.length-confirmed)+'. La Guia només pot utilitzar les ubicacions confirmades.';
}

// Search text is a draft; only selecting a candidate replaces confirmed identity.
// The same provider identity and coordinates are already confirmed; searching
// them again must not require selecting the same result or clearing that place.
export function alreadySavedSearch(point,query,candidates,baseline){
 const saved=activityGeographicPoints(baseline)?.find(p=>p.id===point.id);
 const same=(a,b)=>validPointPlace(a)&&validPointPlace(b)&&a.provider===b.provider&&a.provider_place_id===b.provider_place_id&&a.latitude===b.latitude&&a.longitude===b.longitude&&a.coordinate_role===b.coordinate_role;
 return !!saved&&query.trim()===point.query&&point.query===saved.query&&same(point.place,saved.place)&&candidates.length===1&&same(candidates[0],saved.place);
}
export function editPointSearch(point,state,value){
 state.searchQuery=value;
 if(!point.place)point.query=value;
 state.candidates=[];state.empty=false;state.error=false;
 state.message=point.place?'Cerca modificada. Es conserva la ubicació seleccionada fins que triïs un altre resultat.':'Nom modificat. Cerca i selecciona el lloc per confirmar-ne la ubicació.';
}
export function selectPointCandidate(point,state,candidate){
 point.place=pointPlace(candidate);point.query=point.place.canonical_name;
 point.status=point.place.coordinate_role==='exact_location'?'resolved':'approximate';
 state.searchQuery=point.query;state.candidates=[];state.empty=false;state.error=false;
 state.message='Ubicació seleccionada, encara no confirmada al servidor. Prem «Desa els punts».';
}
const candidateStyles=`
 .activity-point-editor{font-size:14px;line-height:1.4}
 .activity-point-editor h4{margin:0 0 6px}
 .activity-point-editor p{margin:8px 0}
 .activity-point-editor button{font-size:14px;padding:9px 12px;min-height:44px;margin:0;font-weight:600}
 .activity-point-editor fieldset{padding:8px;margin:8px 0}
 .activity-point-editor legend{width:100%;padding:0}
 .activity-point-editor .point-toggle{width:100%;text-align:left;background:var(--soft);color:#3f3150}
 .activity-point-editor .point-toggle strong{display:block;font-size:14px;line-height:1.35}
 .activity-point-editor .point-toggle small{font-size:12px;font-weight:400;margin-top:3px}
 .activity-point-editor [data-point-body][hidden]{display:none}
 .activity-point-editor [data-point-body] input{font-size:16px;padding:10px;margin:6px 0}
 .activity-point-editor [data-point-feedback]{font-size:13px;overflow-wrap:anywhere}
 .activity-point-editor [data-point-feedback][data-error="true"]{color:#8c1d18;background:#fff0ed;padding:8px;border-radius:8px}
 .activity-point-editor details{margin:10px 0}
 .activity-point-editor summary{min-height:44px;padding:10px 0;cursor:pointer;color:#4f378b}
 .activity-point-editor .point-secondary{display:flex;gap:6px;flex-wrap:wrap}
 .activity-point-editor .point-secondary button{background:var(--soft);color:#4f378b}
 .activity-point-editor .point-footer{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}
 .activity-point-editor .point-footer button{flex:1 1 auto}

 .activity-point-editor [data-point-results]{display:grid;gap:8px;min-width:0;margin-top:8px}
 .activity-point-editor button.point-place-option{display:block;width:100%;min-height:48px;margin:0;padding:10px 12px;text-align:left;border:1px solid #d9cbea;border-radius:12px;background:#f6f2fb;color:#332246;font-size:14px;font-weight:400;line-height:1.35;overflow-wrap:anywhere}
 .activity-point-editor .point-place-option strong{display:block;font-size:15px;line-height:1.35}
 .activity-point-editor .point-place-option small{display:block;margin-top:3px;font-size:12px;line-height:1.35;font-weight:400;color:#60566a}
 .activity-point-editor .point-place-option:focus-visible{outline:3px solid #6750a4;outline-offset:2px}
`;
export function mountActivityPointEditor({host,row,search,save,readRow=()=>row,current=()=>true}){
 document.querySelectorAll('[data-activity-point-editor]').forEach(node=>node.dispose?.());
 const root=el('section');root.dataset.activityPointEditor='';root.className='activity-point-editor';root.setAttribute('aria-label','Punts de '+row.title);
 const points=structuredClone(activityGeographicPoints(row)||extractActivityPoints(row));
 const heading=el('h4','Punts de l’activitat'),help=el('p','Tria un punt per revisar-lo. Els canvis només es desen quan ho confirmes.');
 const list=el('div'),status=el('p');status.setAttribute('role','status');
 const add=el('button','Afegeix un punt'),submit=el('button','Desa els punts'),close=el('button','Cancel·la');
 for(const b of [add,submit,close])b.type='button';
 const conflict=el('div');conflict.setAttribute('role','alert');conflict.hidden=true;
 const footer=el('div');footer.className='point-footer';footer.append(add,submit,close);
 root.append(el('style',candidateStyles),heading,help,conflict,list,status,footer);host.append(root);let busy=false,saving=false,serial=0,latest=row,conflictVersion=null;
 let selectedId=points[0]?.id||null;
 const pointStates=new Map();
 const isSaved=point=>{const old=activityGeographicPoints(row)?.find(p=>p.id===point.id);return !!old?.place&&JSON.stringify(pointPlace(old.place))===JSON.stringify(pointPlace(point.place||old.place))&&!!point.place&&old.query===point.query};
 const stateFor=point=>{if(!pointStates.has(point.id))pointStates.set(point.id,{message:'',candidates:[],error:false});return pointStates.get(point.id)};
 root.dispose=()=>{serial++;root.remove()};
 root.syncRow=value=>{
  latest=value;
  const version=JSON.stringify([row.updated_at,latest?.updated_at??null]);
  if(conflictVersion===version)return;conflictVersion=version;conflict.replaceChildren();
  const changed=!latest||latest.updated_at!==row.updated_at;
  conflict.hidden=!changed;submit.disabled=busy||changed;
  if(!changed)return;
  conflict.append(el('p',latest?'L’activitat ha canviat mentre editaves. El teu esborrany es conserva. Revisa la versió actual abans de desar.':'L’activitat ja no està disponible. Conservem l’esborrany, però no es pot desar.'));
  if(!latest)return;
  const details=el('details'),summary=el('summary','Revisa els canvis de l’activitat');details.append(summary);
  details.append(el('p',latest.title),el('p','Versió actual: '+latest.updated_at));
  const remote=el('ol');for(const p of savedActivityPoints(latest)||extractActivityPoints(latest))remote.append(el('li',[p.query,p.place?.canonical_name,p.place?.formatted_address].filter(Boolean).join(' · ')));
  details.append(remote,el('p','Conservar l’esborrany substituirà només els punts de la versió revisada quan premis «Desa els punts». No canviarà els altres camps.'));
  const accept=el('button','Conserva el meu esborrany sobre aquesta versió');accept.type='button';accept.disabled=saving;
  const reviewed=latest;
  accept.onclick=()=>{if(!active()||saving)return;const now=readRow();if(!now||now.updated_at!==reviewed.updated_at){root.syncRow(now);return}row=now;root.syncRow(now);status.textContent='Versió revisada. El teu esborrany encara no s’ha desat.'};
  details.append(accept);conflict.append(details);
 };
 const active=()=>root.isConnected&&current();
 const action=(text,run)=>{const b=el('button',text);b.type='button';b.disabled=busy;b.onclick=run;return b};
 function render(){
  list.replaceChildren();add.disabled=busy||points.length>=MAX_POINTS;submit.disabled=busy||!latest||latest.updated_at!==row.updated_at;close.disabled=saving;
  points.forEach((point,i)=>{
   const state=stateFor(point),box=el('fieldset'),legend=el('legend');
   const toggle=el('button');toggle.type='button';toggle.className='point-toggle';toggle.dataset.pointToggle='';toggle.setAttribute('aria-label','Edita el punt '+(i+1));toggle.setAttribute('aria-expanded',String(selectedId===point.id));toggle.disabled=saving;
   const title=el('strong'),badge=el('small');
   const updateSummary=()=>{title.textContent=(i+1)+'. '+(point.place?.canonical_name||point.query||'Punt nou');badge.textContent=state.loading?'Cercant…':state.error?'Cerca no disponible temporalment':state.empty?'Sense coincidències':state.candidates.length?'Tria una coincidència':point.place?(isSaved(point)?(point.status==='approximate'?'Zona aproximada desada':'Ubicació localitzada i desada'):(point.status==='approximate'?'Zona aproximada seleccionada':'Ubicació seleccionada')):'Pendent de verificar'};
   updateSummary();toggle.append(title,badge);legend.append(toggle);box.append(legend);
   toggle.onclick=()=>{if(!active()||saving)return;selectedId=selectedId===point.id?null:point.id;render()};
   const body=el('div');body.dataset.pointBody='';body.hidden=selectedId!==point.id;box.append(body);
   const input=el('input');input.value=state.searchQuery??point.query;input.maxLength=500;input.setAttribute('aria-label','Nom del punt '+(i+1));input.disabled=busy;
   const hint=el('small','Pots provar el nom local o una variant en una altra llengua. Revisa sempre el lloc retornat.');
   const feedback=el('p');feedback.dataset.pointFeedback='';feedback.setAttribute('role','status');feedback.setAttribute('aria-live','polite');feedback.textContent=state.message;feedback.dataset.error=String(state.error);
   const results=el('div');results.dataset.pointResults='';
   input.oninput=()=>{editPointSearch(point,state,input.value);results.replaceChildren();feedback.textContent=state.message;feedback.dataset.error='false';updateSummary()};
   const find=action('Cerca aquest punt',async()=>{
    if(!active()||busy)return;
    const query=(state.searchQuery??point.query).trim();
    if(!query){state.message='Escriu un nom de lloc.';state.error=true;render();return}
    const request=++serial;busy=true;state.loading=true;state.error=false;state.empty=false;state.candidates=[];state.message='Cercant el punt…';render();
    try{
     const options=await search(query);if(!active()||request!==serial)return;
     // This is an explicit human picker, not automatic geocoding. Do not hide
     // a valid provider candidate just because the itinerary contains an alias,
     // a translation or a typo (Sant Bertrand / Saint-Bertrand). Rank exact
     // names first, but require the traveller to inspect and confirm the choice.
     const ranked=[...options].sort((a,b)=>Number(matchingPointCandidate(query,b))-Number(matchingPointCandidate(query,a)));
     state.candidates=visiblePointCandidates(ranked).map(pointPlace);
     if(alreadySavedSearch(point,query,state.candidates,row)){
      state.candidates=[];state.empty=false;state.message='Aquesta ubicació ja està localitzada i desada. No cal tornar-la a confirmar.';return;
     }
     state.empty=state.candidates.length===0;
     state.message=state.candidates.length?'Tria el lloc correcte i comprova la població i el país. Encara no s’ha desat.'+(ranked.length>state.candidates.length?' Coincidències repetides agrupades.':''):'Cap coincidència verificable. Prova el nom local o una altra variant; el punt continua pendent.';
    }catch(e){if(active()&&request===serial){state.error=true;state.message=e.message||'La cerca no està disponible. Torna-ho a provar.'}}
    finally{if(active()&&request===serial){busy=false;state.loading=false;render()}}
   });
   body.append(input,hint,find,feedback,results);
   // Explicit selection adopts the provider identity, including aliases such as Luchon.
   // The activity title and original imported fields remain unchanged.
   for(const p of state.candidates){
    const button=action('',()=>{if(!active()||busy)return;selectPointCandidate(point,state,p);render()});
    button.className='point-place-option';button.append(el('strong',p.canonical_name),el('small',pointCandidateDescription(p)));results.append(button);
   }
   if(point.place){
    const info=el('details');info.dataset.pointPlaceInfo='';info.append(el('summary','Detalls de la ubicació'));
    if(point.place.formatted_address)info.append(el('p',point.place.formatted_address));
    const map=el('a','Veure al mapa');map.href=pointMapUrl(point.place);map.target='_blank';map.rel='noopener';info.append(map,el('small',point.place.attribution+' · Geoapify'),el('small','Coordenades: '+point.place.latitude.toFixed(5)+', '+point.place.longitude.toFixed(5)));body.append(info);
   }
   const secondary=el('details');secondary.dataset.pointActions='';secondary.append(el('summary','Més opcions del punt'));
   const actions=el('div');actions.className='point-secondary';
   const up=action('Puja el punt '+(i+1),()=>{[points[i-1],points[i]]=[points[i],points[i-1]];render()});up.disabled=busy||i===0;
   const down=action('Baixa el punt '+(i+1),()=>{[points[i+1],points[i]]=[points[i],points[i+1]];render()});down.disabled=busy||i===points.length-1;
   actions.append(up,down,action('Elimina el punt '+(i+1),()=>{points.splice(i,1);pointStates.delete(point.id);selectedId=points[Math.min(i,points.length-1)]?.id||null;render()}));secondary.append(actions);body.append(secondary);list.append(box);
  });
 }
 add.onclick=()=>{if(busy||!active()||points.length>=MAX_POINTS)return;const point={id:crypto.randomUUID(),query:'',status:'pending',place:null};points.push(point);selectedId=point.id;render();list.lastElementChild.querySelector('input').focus()};
 close.onclick=()=>{if(!saving)root.dispose()};
 submit.onclick=async()=>{
  if(busy||!active())return;
  if(points.some(p=>stateFor(p).candidates.length)){status.textContent='Tria una coincidència abans de desar. La cerca no confirma la ubicació.';return}
  root.syncRow(readRow());if(!latest||latest.updated_at!==row.updated_at)return;
  try{const snapshot=pointSnapshot(row,points);saving=true;busy=true;render();status.textContent='Desant els punts…';await save(snapshot,row);if(active())root.dispose()}
  catch(e){if(active())status.textContent=e.message||'No s’han pogut desar. Revisa el planning abans de repetir.'}
  finally{saving=false;if(active()){busy=false;root.syncRow(readRow());render()}}
 };
 render();heading.tabIndex=-1;heading.focus({preventScroll:true});root.scrollIntoView({block:'nearest'});
 return root;
}
