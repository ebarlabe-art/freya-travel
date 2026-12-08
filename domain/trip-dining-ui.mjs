import {deviceRouteOrigin} from './trip-departure.mjs';
import {diningArea,diningFavorite,isDiningFavorite,mapsSearch} from './trip-dining.mjs';
import {normalizePointName} from './itinerary-place-points.mjs';

const keys=['near','nearHint','next','stay','refreshing','noNext','noStay','another','tripArea','emptyArea','manualArea','areaPlaceholder',
 'searchMaps','openMaps','finding','denied','locationError','favorites','local','empty','name','favoriteArea','save','saved',
 'remove','removed','duplicate','validFavorite','writeError','readOnly','queryPrefix','retryLocation','nearbyQuery','openNearbyMaps'];
const translations={
 ca:['A prop meu','Utilitza la ubicació del dispositiu','A prop de la pròxima visita','A prop de l’allotjament','Carregant llocs…','Falta una visita amb hora i ubicació. Tria una zona.','Falta un allotjament identificat per a aquesta etapa. Tria una zona.','Tria una altra zona','Ubicacions del viatge','Tria una ubicació','Zona o adreça','Ex. Barri vell, Riga','Cerca a Google Maps','Obre a Google Maps','Obtenint la ubicació…','Permet la ubicació als ajustos del lloc web o de l’iPhone i torna-ho a provar.','No s’ha pogut obtenir una ubicació prou precisa. Pots triar una zona.','Els meus restaurants','Desats en aquest dispositiu','Encara no has desat cap restaurant.','Nom del restaurant','Adreça, barri o ciutat','Desa el restaurant','Restaurant desat.','Retira','Restaurant retirat.','Aquest restaurant ja és a la llista.','Indica el nom i l’adreça, el barri o la ciutat.','No s’ha pogut actualitzar la llista.','La llista està en mode de només lectura.','restaurants a prop de','Torna a provar la ubicació','restaurants a prop meu','Cerca a prop meu a Google Maps'],
 es:['Cerca de mí','Usa la ubicación del dispositivo','Cerca de la próxima visita','Cerca del alojamiento','Cargando lugares…','Falta una visita con hora y ubicación. Elige una zona.','Falta un alojamiento para esta etapa. Elige una zona.','Elige otra zona','Ubicaciones del viaje','Elige una ubicación','Zona o dirección','P. ej. Casco antiguo, Riga','Buscar en Google Maps','Abrir en Google Maps','Obteniendo la ubicación…','Permite la ubicación en los ajustes del sitio web o del iPhone y vuelve a intentarlo.','No se ha podido obtener una ubicación precisa. Puedes elegir una zona.','Mis restaurantes','Guardados en este dispositivo','Aún no has guardado ningún restaurante.','Nombre del restaurante','Dirección, barrio o ciudad','Guardar restaurante','Restaurante guardado.','Quitar','Restaurante eliminado.','Este restaurante ya está en la lista.','Indica el nombre y la dirección, el barrio o la ciudad.','No se ha podido actualizar la lista.','La lista está en modo de solo lectura.','restaurantes cerca de','Volver a intentar la ubicación','restaurantes cerca de mí','Buscar cerca de mí en Google Maps'],
 en:['Near me','Use your device location','Near the next visit','Near your accommodation','Loading locations…','No upcoming visit with a time and location. Choose an area.','No accommodation identified for this stage. Choose an area.','Choose another area','Trip locations','Choose a location','Area or address','E.g. Old Town, Riga','Search in Google Maps','Open in Google Maps','Getting your location…','Allow location access in your website or iPhone settings, then try again.','Could not get an accurate location. You can choose an area.','My restaurants','Saved on this device','You haven’t saved any restaurants yet.','Restaurant name','Address, neighbourhood or city','Save restaurant','Restaurant saved.','Remove','Restaurant removed.','This restaurant is already on your list.','Enter the name and an address, neighbourhood or city.','Could not update the list.','The list is in read-only mode.','restaurants near','Try location again','restaurants near me','Search near me in Google Maps'],
 fr:['Autour de moi','Utiliser la position de l’appareil','Près de la prochaine visite','Près de votre hébergement','Chargement des lieux…','Aucune visite à venir avec une heure et un lieu. Choisissez un quartier.','Aucun hébergement identifié pour cette étape. Choisissez un quartier.','Choisir un autre quartier','Lieux du voyage','Choisissez un lieu','Quartier ou adresse','Ex. Vieille ville, Riga','Rechercher dans Google Maps','Ouvrir dans Google Maps','Recherche de votre position…','Autorisez la localisation dans les réglages du site ou de l’iPhone, puis réessayez.','Impossible d’obtenir une position précise. Vous pouvez choisir un quartier.','Mes restaurants','Enregistrés sur cet appareil','Vous n’avez pas encore enregistré de restaurant.','Nom du restaurant','Adresse, quartier ou ville','Enregistrer le restaurant','Restaurant enregistré.','Retirer','Restaurant retiré.','Ce restaurant figure déjà dans votre liste.','Indiquez le nom et l’adresse, le quartier ou la ville.','Impossible de mettre à jour la liste.','La liste est en lecture seule.','restaurants près de','Réessayer la localisation','restaurants autour de moi','Rechercher autour de moi dans Google Maps'],
 it:['Vicino a me','Usa la posizione del dispositivo','Vicino alla prossima visita','Vicino all’alloggio','Caricamento dei luoghi…','Nessuna visita in programma con un orario e un luogo. Scegli una zona.','Nessun alloggio per questa tappa. Scegli una zona.','Scegli un’altra zona','Luoghi del viaggio','Scegli un luogo','Zona o indirizzo','Es. Centro storico, Riga','Cerca in Google Maps','Apri in Google Maps','Ricerca della posizione…','Consenti la posizione nelle impostazioni del sito o dell’iPhone, poi riprova.','Impossibile ottenere una posizione precisa. Puoi scegliere una zona.','I miei ristoranti','Salvati su questo dispositivo','Non hai ancora salvato ristoranti.','Nome del ristorante','Indirizzo, quartiere o città','Salva il ristorante','Ristorante salvato.','Rimuovi','Ristorante rimosso.','Questo ristorante è già nella lista.','Indica il nome e un indirizzo, un quartiere o una città.','Impossibile aggiornare la lista.','La lista è in sola lettura.','ristoranti vicino a','Riprova a usare la posizione','ristoranti vicino a me','Cerca vicino a me su Google Maps'],
};
export const diningCopy=language=>Object.fromEntries(keys.map((key,index)=>[key,(translations[language]||translations.ca)[index]]));

export function mountTripDining(root,{language,current,canWrite,readFavorites,writeFavorites,getGeolocation}){
 const t=diningCopy(language),doc=root.ownerDocument,$=id=>root.querySelector('#'+id);
 const make=(tag,text,className)=>{
  const element=doc.createElement(tag);if(text)element.textContent=text;if(className)element.className=className;
  return element;
 };
 const search=query=>t.queryPrefix+' '+query;
 const externalLink=(text,href)=>{
  const link=make('a',text,'dining-map');link.href=href;link.target='_blank';link.rel='noopener noreferrer';
  return link;
 };
 const areas=$('diningAreas'),areaSelect=$('diningAreaSelect'),areaInput=$('diningManualArea'),areaForm=$('diningAreaForm');
 const areaSearch=$('diningAreaSearch'),areaQuery=$('diningAreaQuery');
 const near=$('diningNear'),geoStatus=$('diningGeoStatus'),geoMap=$('diningGeoMap');
 const nearHint=near.querySelector('[data-dining-text=nearHint]');
 const favoriteForm=$('diningFavoriteForm'),favoriteStatus=$('diningFavoriteStatus');
 let contextKey='',writeable=null;
 root.querySelectorAll('[data-dining-text]').forEach(node=>{node.textContent=t[node.dataset.diningText]});
 areaInput.placeholder=t.areaPlaceholder;
 function openManual(focus=false){
  areas.open=true;
  if(focus)areaInput.focus();
 }
 function updateArea(){
  const area=diningArea(areaInput.value)||areaSelect.value;
  areaQuery.value=area?search(area):'';
  areaSearch.disabled=!area;
 }
 areaSelect.onchange=()=>{areaInput.value='';updateArea()};
 areaInput.oninput=()=>{areaSelect.value='';updateArea()};
 areaForm.onsubmit=event=>{updateArea();if(!current()||!areaQuery.value)event.preventDefault()};
 updateArea();
 const nearbySearch=mapsSearch(t.nearbyQuery);
 function showNearbySearch(){
  geoMap.href=nearbySearch;geoMap.textContent=t.openNearbyMaps;geoMap.classList.remove('hidden');
 }
 showNearbySearch();
 near.onclick=async()=>{
  if(!current()||near.disabled)return;
  near.disabled=true;geoStatus.textContent=t.finding;showNearbySearch();
  let timer;
  try{
   // A system permission prompt or a missing callback can outlast the browser timeout.
   const deadline=new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('locationUnavailable')),12_000)});
   const location=deviceRouteOrigin(getGeolocation(),Date.now,{enableHighAccuracy:false,maxAccuracy:1_000});
   const {latitude,longitude}=await Promise.race([location,deadline]);
   if(!current())return;
   nearHint.textContent=t.nearHint;geoStatus.textContent='';
   geoMap.href=mapsSearch(search(`${latitude},${longitude}`));geoMap.textContent=t.openMaps;
  }catch(error){
   if(!current())return;
   nearHint.textContent=t.retryLocation;
   geoStatus.textContent=error.message==='locationDenied'?t.denied:t.locationError;
   openManual();
  }finally{
   clearTimeout(timer);
   if(current())near.disabled=false;
  }
 };
 function renderChoice(id,label,icon,place,fallback,loading){
  const node=place?externalLink('',mapsSearch(search(place.query))):make('button');
  node.className='dining-choice';
  if(!place){node.type='button';node.disabled=loading;node.onclick=()=>openManual(true)}
  const glyph=make('span',icon,'dining-icon'),arrow=make('span','→','dining-arrow'),labels=make('span');
  glyph.setAttribute('aria-hidden','true');arrow.setAttribute('aria-hidden','true');
  labels.append(make('strong',label),make('small',place?.label||(loading?t.refreshing:fallback)));
  node.append(glyph,labels,arrow);$(id).replaceChildren(node);
 }
 function setContext({next,lodging,zones},loading=false){
  const key=JSON.stringify([next,lodging,zones,loading]);if(contextKey===key)return;
  contextKey=key;
  renderChoice('diningNext',t.next,'◇',next,t.noNext,loading);
  renderChoice('diningStay',t.stay,'⌂',lodging,t.noStay,loading);
  const selected=areaSelect.value,blank=make('option',t.emptyArea);blank.value='';
  areaSelect.replaceChildren(blank,...zones.map(place=>{const option=make('option',place.label);option.value=place.query;return option}));
  areaSelect.value=zones.some(place=>place.query===selected)?selected:'';
  $('diningKnownArea').hidden=!zones.length;updateArea();
 }
 const allFavorites=()=>{const items=readFavorites();return Array.isArray(items)?items:[]};
 function renderFavorites(){
  writeable=canWrite();
  [...favoriteForm.elements].forEach(field=>{field.disabled=!writeable});
  const list=$('diningFavoriteList'),items=allFavorites().filter(isDiningFavorite)
   .map(record=>diningFavorite(record.title,record.description,record.id.slice('restaurant-'.length))).filter(Boolean);
  $('diningFavoriteEmpty').hidden=items.length>0;
  list.replaceChildren(...items.map(favorite=>{
   const row=make('li'),labels=make('div'),remove=make('button',t.remove,'secondary');
   labels.append(make('strong',favorite.title),make('small',favorite.description));
   remove.type='button';remove.disabled=!writeable;remove.setAttribute('aria-label',t.remove+' '+favorite.title);
   remove.onclick=()=>{
    if(!current()||!canWrite())return;
    try{writeFavorites(allFavorites().filter(item=>item.id!==favorite.id));renderFavorites();favoriteStatus.textContent=t.removed}
    catch{favoriteStatus.textContent=t.writeError}
   };
   row.append(labels,externalLink(t.openMaps,favorite.map),remove);return row;
  }));
  if(!writeable)favoriteStatus.textContent=t.readOnly;
  else if(favoriteStatus.textContent===t.readOnly)favoriteStatus.textContent='';
 }
 favoriteForm.onsubmit=event=>{
  event.preventDefault();if(!current()||!canWrite())return;
  const record=diningFavorite($('diningFavoriteName').value,$('diningFavoriteArea').value,crypto.randomUUID());
  if(!record){favoriteStatus.textContent=t.validFavorite;return}
  const items=allFavorites();
  if(items.some(item=>isDiningFavorite(item)&&normalizePointName(item.title)===normalizePointName(record.title)&&
    normalizePointName(item.description)===normalizePointName(record.description))){
   favoriteStatus.textContent=t.duplicate;return;
  }
  try{writeFavorites([...items,record]);favoriteForm.reset();renderFavorites();favoriteStatus.textContent=t.saved}
  catch{favoriteStatus.textContent=t.writeError}
 };
 function refreshPermissions(){if(writeable!==canWrite())renderFavorites()}
 renderFavorites();
 return {setContext,refreshPermissions,dispose(){
  near.disabled=false;near.onclick=null;nearHint.textContent=t.nearHint;geoStatus.textContent='';geoMap.removeAttribute('href');geoMap.classList.add('hidden');
  $('diningNext').replaceChildren();$('diningStay').replaceChildren();areaSelect.replaceChildren();areaInput.value='';
  areaQuery.value='';favoriteForm.reset();favoriteStatus.textContent='';$('diningFavoriteList').replaceChildren();
  areas.open=false;$('diningFavorites').open=false;
 }};
}
