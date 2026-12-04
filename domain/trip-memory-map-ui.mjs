
import {groupMapPlaces,plannedMapLegs,buildMemoryMap,memoryMapDay,memoryMapSearchUrl,memoryMapSvg} from './trip-memory-map.mjs?v=105';
// C3 view, read-only and scoped to the currently selected trip/account.
let request=0,selected='all',data=null;
const el=id=>document.getElementById(id);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let routeContext;
let map=null,renderId=0,markers=[],cssReady;

function loadMapStyles(){
 if(cssReady)return cssReady;
 const link=document.createElement('link');
 link.rel='stylesheet';
 link.href=new URL('../vendor/leaflet/leaflet.css',import.meta.url).href;
 cssReady=new Promise((resolve,reject)=>{
  link.onload=resolve;
  link.onerror=()=>{link.remove();cssReady=null;reject(new Error('Leaflet CSS'))};
 });
 document.head.append(link);
 return cssReady;
}
function clearMap(){
 renderId++;
 if(map){map.remove();map=null}
 markers=[];
}
function focusPlace(index){
 const card=el('memoryMapPlaces').children[index];
 card?.focus();
}
async function drawAtlas(points,text,active){
 const canvas=el('memoryMapCanvas');
 const generation=renderId;
 const current=()=>generation===renderId&&active();
 const fallback=()=>{
  if(!current())return;
  el('memoryMapMode').value='sketch';
  el('memoryMapMode').onchange();
  el('memoryMapNotice').textContent=text('mapUnavailable');
 };
 try{
  const [L]=await Promise.all([import('../vendor/leaflet/leaflet.mjs'),loadMapStyles()]);
  if(!current())return;
  const frame=document.createElement('div');
  frame.className='memory-atlas';
  frame.setAttribute('aria-label',text('mapAtlas'));
  canvas.replaceChildren(frame);
  map=L.map(frame,{preferCanvas:true,scrollWheelZoom:false,zoomControl:false});
  L.control.zoom({zoomInText:'+',zoomOutText:'−',zoomInTitle:'+',zoomOutTitle:'−'}).addTo(map);
  map.attributionControl.setPrefix(false);
  const bounds=[];
  for(const {point:first,indices,names} of groupMapPlaces(points)){
   const visited=indices.filter(i=>points[i].visited).length;
   const state=visited===0?'planned':visited===indices.length?'visited':'mixed';
   const approximate=indices.some(i=>points[i].approximate)?' approx':'';
   const icon=L.divIcon({className:'memory-pin '+state+approximate,
    html:indices.length===1?String(indices[0]+1):'×'+indices.length,iconSize:[34,34],iconAnchor:[17,17]});
   const lon=first.lon+360*Math.round((points[0].lon-first.lon)/360);
   const coords=[first.lat,lon];
   bounds.push(coords);
   const marker=L.marker(coords,{icon,title:indices.map(i=>points[i].name).join(' · ')}).addTo(map);
   const menu=document.createElement('div');
   for(const i of indices){
    const button=document.createElement('button');
    button.type='button';button.textContent=(i+1)+'. '+points[i].name;
    button.style.display='block';button.onclick=()=>focusPlace(i);
    menu.append(button);markers[i]=marker;
   }
   const caption=document.createElement('span');
   caption.textContent=[...names].join(' · ');
   Object.assign(caption.style,{display:'block',maxWidth:'135px',whiteSpace:'normal',lineHeight:'1.2'});
   marker.bindTooltip(caption,{permanent:true,direction:'bottom',offset:[0,14],opacity:1});
   marker.bindPopup(menu);
  }
  map.fitBounds(bounds,{padding:[65,58],maxZoom:14});
  const tiles=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{
   maxZoom:19,referrerPolicy:'origin',attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
  });
  let loaded=false;
  tiles.on('tileload',()=>{loaded=true});
  tiles.on('load',()=>{if(!loaded)fallback()});
  tiles.addTo(map);
  renderRouteControls(L,points,text,current);
 }catch{fallback()}
}
function renderRouteControls(L,points,text,current){
 const root=el('memoryMapLegs');
 const {db,id,userId,remembered}=routeContext;
 for(const {from,to} of plannedMapLegs(points)){
  const key=JSON.stringify([from.key,to.key]);
  const label=document.createElement('label'),select=document.createElement('select'),status=document.createElement('span');
  label.textContent=from.name+' → '+to.name+' ';
  for(const [mode,caption] of [['','mapChoose'],['drive','mapDrive'],['walk','mapWalk'],['transit','mapTransit']]){
   select.add(new Option(text(caption),mode));
  }
  label.append(select,status);root.append(label,document.createElement('br'));
  const saved=remembered.get(key);
  const direct=L.polyline([[from.lat,from.lon],[to.lat,to.lon]],{color:'#6750a4',weight:5,opacity:1,dashArray:'8 7',interactive:false}).addTo(map);
  let layer,revision=0;
  let mode=saved?.mode;
  if(!mode){
   const agendaKey=p=>p.ref.type+':'+p.ref.id;
   try{mode=JSON.parse(localStorage.getItem('freya-route-options-v1:'+JSON.stringify([userId,id,from.day,agendaKey(from),agendaKey(to)])))?.mode}catch{}
  }
  select.value=['walk','drive','transit'].includes(mode)?mode:(selected!=='all'&&!saved?'drive':'');
  const draw=async()=>{
   const token=++revision,mode=select.value;
   layer?.remove();layer=null;direct.addTo(map);status.textContent='';
   const cached=remembered.get(key);
   remembered.set(key,{mode});
   if(!mode)return;
   try{
    status.textContent=' …';
    const endpoint=p=>({...p.ref,lat:p.lat,lon:p.lon});
    const lines=cached?.mode===mode&&cached.lines|| (await db.functions.invoke('itinerary-route',{body:{
     kind:'memory',trip_id:id,mode,origin:endpoint(from),destination:endpoint(to)
    }})).data?.route?.geometry;
    if(!current()||token!==revision)return;
    if(!Array.isArray(lines)||!lines.length)throw Error();
    layer=L.polyline(lines.map(line=>line.map(([lon,lat])=>[lat,lon])),{color:'#6750a4',weight:6,opacity:1,interactive:false}).addTo(map);
    direct.remove();
    map.attributionControl.addAttribution('Geoapify');
    remembered.set(key,{mode,lines});status.textContent='';
   }catch{if(current()&&token===revision)status.textContent=' '+text('mapNoRoute')}
  };
  select.onchange=draw;
  if(select.value)void draw();
 }
}
async function drawSketch(points,text){
 el('memoryMapCanvas').innerHTML=memoryMapSvg(points,{showRoute:true,description:text('mapGraphic'),visited:text('mapVisited'),planned:text('mapPlanned')});
 const land=el('memoryMapCanvas').querySelector('[data-land]');
 if(!land)return;
 const tiles=land.dataset.land.split(' ');
 try{
  const paths=await Promise.all(tiles.map(async tile=>{
   const response=await fetch(new URL('../vendor/memory-map-land/'+tile+'.json',import.meta.url));
   if(!response.ok)throw Error('Land unavailable');
   return response.json();
  }));
  if(!land.isConnected)return;
  for(const d of paths){
   const outline=document.createElementNS('http://www.w3.org/2000/svg','path');
   outline.setAttribute('d',d);land.append(outline);
  }
  land.ownerSVGElement.querySelector('[data-sea]').setAttribute('fill','#bce2e1');
 }catch{/* The paper postcard remains readable offline without downloaded coastlines. */}

}
async function postcardImage(svg){
 const copy=svg.cloneNode(true);
 copy.querySelector('.memory-car-moving')?.remove();
 copy.querySelector('style')?.remove();
 copy.removeAttribute('style');
 copy.setAttribute('width','1440');copy.setAttribute('height','880');
 const img=new Image();
 img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(copy));
 await img.decode();
 const canvas=document.createElement('canvas');
 canvas.width=1440;canvas.height=880;
 canvas.getContext('2d').drawImage(img,0,0);
 return canvas.toDataURL('image/png');
}
function paint(text,formatDay,active){
 if(!data)return;
 const day=el('memoryMapDay');
 day.innerHTML='<option value="all">'+esc(text('mapAll'))+'</option>'+data.days.map(d=>'<option value="'+esc(d)+'">'+esc(formatDay(d))+'</option>').join('');
 if(selected!=='all'&&!data.days.includes(selected))selected='all';
 day.value=selected;
 const pts=memoryMapDay(data,selected);
 clearMap();
 el('memoryMapLegs').replaceChildren();
 const button=el('memoryMapAdd'),feedback=el('memoryMapAddStatus');
 if(button){button.hidden=true;button.disabled=true;feedback.textContent=''}
 const atlas=el('memoryMapMode').value==='atlas';
 el('memoryMapNotice').textContent=plannedMapLegs(pts).length?(atlas?text('mapRouteKey'):text('mapRoute')):'';
 el('memoryMapCanvas').replaceChildren();
 if(!pts.length)el('memoryMapCanvas').textContent=text('mapEmpty');
 else if(atlas)void drawAtlas(pts,text,active);
 else {
  const ready=drawSketch(pts,text),svg=el('memoryMapCanvas').querySelector('svg'),dayKey=selected;
  if(button&&routeContext.savePostcard){
   button.hidden=false;
   const current=()=>active()&&svg.isConnected;
   ready.then(()=>{if(current())button.disabled=false});
   button.onclick=async()=>{
    if(!current())return;
    button.disabled=true;
    try{
     if(!svg.querySelector('[data-land] path'))throw Error();
     const image=await postcardImage(svg);
     if(!current())return;
     await routeContext.savePostcard(dayKey,image);
     if(current())feedback.textContent=text('mapAdded');
    }catch{if(current()){feedback.textContent=text('mapAddFailed');button.disabled=false}}
   };
  }
 }
 const visited=pts.filter(p=>p.visited).length;
 el('memoryMapMessage').textContent=text('mapSummary').replace('{total}',pts.length).replace('{visited}',visited).replace('{planned}',pts.length-visited);
 el('memoryMapPlaces').innerHTML=pts.map((p,i)=>{
  const url=memoryMapSearchUrl(p);
  const label=(i+1)+'. '+esc(p.name);
  const title=atlas?'<button type="button" class="memory-name" data-index="'+i+'">'+label+'</button>':'<strong>'+label+'</strong>';
  return '<article class="panel" tabindex="-1"><div>'+title+'<p class="muted">'+esc(formatDay(p.day))+' · '+esc(p.source)+' · '+(p.visited?'✓ '+esc(text('mapVisited')):esc(text('mapPlanned')))+(p.approximate?' · '+esc(text('mapApprox')):'')+'</p></div>'+(url?'<a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">📍 '+esc(text('mapGoogle'))+'</a>':'')+'</article>';
 }).join('');
}
export async function showMemoryMap({db,trip,userId,isCurrent,text,locale,savePostcard}){
 if(!trip?.id||!userId)return;
 const id=trip.id,epoch=++request;
 routeContext={db,id,userId,savePostcard,remembered:new Map()};
 if(el('memoryMapAdd')){el('memoryMapAdd').hidden=true;el('memoryMapAddStatus').textContent=''}
 el('memoryMapLegs').replaceChildren();
 const active=()=>epoch===request&&isCurrent(id,userId);
 clearMap();
 selected='all';el('memoryMapMode').value='atlas';
 el('memoryMapNotice').textContent='';
 el('memoryMapPlaces').onclick=event=>{
  const button=event.target.closest('button[data-index]');
  const marker=button&&markers[Number(button.dataset.index)];
  if(marker&&map){
   el('memoryMapCanvas').scrollIntoView({block:'center'});
   map.panTo(marker.getLatLng(),{animate:false});
   marker.openPopup();
  }
 };
 el('memoryMapMode').onchange=()=>paint(text,formatDay,active);
 const dateFormat=new Intl.DateTimeFormat(locale,{dateStyle:'medium',timeZone:'UTC'});
 const formatDay=day=>!day||day==='sense-dia'?text('mapUndated'):dateFormat.format(new Date(day+'T00:00:00Z'));
 data=null;
 el('memoryMapMessage').textContent=text('mapLoading');
 el('memoryMapCanvas').innerHTML='';el('memoryMapPlaces').innerHTML='';
 el('memoryMapDay').onchange=e=>{selected=e.target.value;paint(text,formatDay,active)};
 try{
  const [manual,activities,stays]=await Promise.all([
   db.from('trip_itinerary_items').select('id,updated_at,title,status,local_date,starts_at,approximate_start_time,time_zone,location_points,resolved_location,location_name,address,city,notes').eq('trip_id',id).limit(1000),
   db.from('trip_activities').select('id,updated_at,title,reservation_status,start_at,time_zone,completed_at,location_points,resolved_location,venue_name,address,city,notes').eq('trip_id',id).limit(1000),
   db.from('trip_accommodations').select('id,updated_at,name,reservation_status,latitude,longitude,check_in_date,check_in_at,check_in_completed_at,time_zone').eq('trip_id',id).limit(1000)
  ]);
  if(epoch!==request||!isCurrent(id,userId))return;
  const error=manual.error||activities.error||stays.error;if(error)throw error;
  data=buildMemoryMap({itinerary:manual.data,activities:activities.data,accommodations:stays.data,timeZone:trip.time_zone,sourceLabels:{itinerary:text('itinerary'),activity:text('mapActivity'),stay:text('mapStay')}});
  paint(text,formatDay,active);
 }catch(error){if(epoch===request&&isCurrent(id,userId)){data=null;el('memoryMapMessage').textContent=text('mapFailed');}}
}
