
import {buildMemoryMap,memoryMapDay,memoryMapSearchUrl,memoryMapSvg} from './trip-memory-map.mjs';
// C3 view, read-only and scoped to the currently selected trip/account.
let request=0,selected='all',data=null;
const el=id=>document.getElementById(id);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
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
  map=L.map(frame,{scrollWheelZoom:false,zoomControl:false});
  L.control.zoom({zoomInText:'+',zoomOutText:'−',zoomInTitle:'+',zoomOutTitle:'−'}).addTo(map);
  map.attributionControl.setPrefix(false);
  const groups=new Map();
  points.forEach((point,index)=>{
   const key=point.lat+','+point.lon;
   if(!groups.has(key))groups.set(key,[]);
   groups.get(key).push(index);
  });
  const bounds=[];
  for(const indices of groups.values()){
   const first=points[indices[0]],visited=indices.filter(i=>points[i].visited).length;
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
   marker.bindPopup(menu);
  }
  map.fitBounds(bounds,{padding:[28,28],maxZoom:14});
  const tiles=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{
   maxZoom:19,referrerPolicy:'origin',attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
  });
  let loaded=false;
  tiles.on('tileload',()=>{loaded=true});
  tiles.on('load',()=>{if(!loaded)fallback()});
  tiles.addTo(map);
 }catch{fallback()}
}
function drawSketch(points,text){
 el('memoryMapCanvas').innerHTML=memoryMapSvg(points,{description:text('mapGraphic'),visited:text('mapVisited'),planned:text('mapPlanned')});
}
function paint(text,formatDay,active){
 if(!data)return;
 const day=el('memoryMapDay');
 day.innerHTML='<option value="all">'+esc(text('mapAll'))+'</option>'+data.days.map(d=>'<option value="'+esc(d)+'">'+esc(formatDay(d))+'</option>').join('');
 if(selected!=='all'&&!data.days.includes(selected))selected='all';
 day.value=selected;
 const pts=memoryMapDay(data,selected);
 clearMap();
 const atlas=el('memoryMapMode').value==='atlas';
 el('memoryMapNotice').textContent='';
 el('memoryMapCanvas').replaceChildren();
 if(!pts.length)el('memoryMapCanvas').textContent=text('mapEmpty');
 else if(atlas)void drawAtlas(pts,text,active);
 else drawSketch(pts,text);
 const visited=pts.filter(p=>p.visited).length;
 el('memoryMapMessage').textContent=text('mapSummary').replace('{total}',pts.length).replace('{visited}',visited).replace('{planned}',pts.length-visited);
 el('memoryMapPlaces').innerHTML=pts.map((p,i)=>{
  const url=memoryMapSearchUrl(p);
  const label=(i+1)+'. '+esc(p.name);
  const title=atlas?'<button type="button" class="memory-name" data-index="'+i+'">'+label+'</button>':'<strong>'+label+'</strong>';
  return '<article class="panel" tabindex="-1"><div>'+title+'<p class="muted">'+esc(formatDay(p.day))+' · '+esc(p.source)+' · '+(p.visited?'✓ '+esc(text('mapVisited')):esc(text('mapPlanned')))+(p.approximate?' · '+esc(text('mapApprox')):'')+'</p></div>'+(url?'<a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">📍 '+esc(text('mapGoogle'))+'</a>':'')+'</article>';
 }).join('');
}
export async function showMemoryMap({db,trip,userId,isCurrent,text,locale}){
 if(!trip?.id||!userId)return;
 const id=trip.id,epoch=++request;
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
   db.from('trip_itinerary_items').select('id,title,status,local_date,starts_at,approximate_start_time,time_zone,location_points,resolved_location,location_name,address,city,notes').eq('trip_id',id).limit(1000),
   db.from('trip_activities').select('id,title,reservation_status,start_at,time_zone,completed_at,location_points,resolved_location,venue_name,address,city,notes').eq('trip_id',id).limit(1000),
   db.from('trip_accommodations').select('id,name,reservation_status,latitude,longitude,check_in_date,check_in_at,check_in_completed_at,time_zone').eq('trip_id',id).limit(1000)
  ]);
  if(epoch!==request||!isCurrent(id,userId))return;
  const error=manual.error||activities.error||stays.error;if(error)throw error;
  data=buildMemoryMap({itinerary:manual.data,activities:activities.data,accommodations:stays.data,timeZone:trip.time_zone,sourceLabels:{itinerary:text('itinerary'),activity:text('mapActivity'),stay:text('mapStay')}});
  paint(text,formatDay,active);
 }catch(error){if(epoch===request&&isCurrent(id,userId)){data=null;el('memoryMapMessage').textContent=text('mapFailed');}}
}
