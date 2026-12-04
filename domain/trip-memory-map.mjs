
import {activityGeographicPoints,validPointPlace} from './itinerary-place-points.mjs';
// C3: read-only geographical projection. No tracking, network calls or automatic visits.
const isDate=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v);
function localDay(iso,zone){
 if(!iso)return null;
 const parsed=new Date(iso);if(!Number.isFinite(parsed.getTime()))return null;
 try{const p=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:zone||'UTC',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(parsed).map(x=>[x.type,x.value]));return p.year+'-'+p.month+'-'+p.day}catch{return null}
}
const coords=(lat,lon)=>typeof lat==='number'&&Number.isFinite(lat)&&Math.abs(lat)<=90&&typeof lon==='number'&&Number.isFinite(lon)&&Math.abs(lon)<=180;
function places(row){return (activityGeographicPoints(row)||[]).filter(p=>p.status!=='pending'&&validPointPlace(p.place)).map(p=>({lat:p.place.latitude,lon:p.place.longitude,name:p.place.canonical_name||p.query,approximate:p.place.coordinate_role!=='exact_location'}))}
const canceled=row=>row?.status==='cancelled'||row?.reservation_status==='cancelled';
function manual(row,zone,source='Itinerari'){if(canceled(row))return [];return places(row).map((p,i)=>({...p,ref:{type:'manual',id:row.id,updated_at:row.updated_at},key:'itinerary:'+row.id+':'+i,placeName:p.name,name:row.title||p.name,day:isDate(row.local_date)?row.local_date:localDay(row.starts_at,row.time_zone||zone),order:row.starts_at||row.approximate_start_time||'',source,visited:row.status==='completed'}))}
function activity(row,zone,source='Activitat'){if(canceled(row))return [];return places(row).map((p,i)=>({...p,ref:{type:'activity',id:row.id,updated_at:row.updated_at},key:'activity:'+row.id+':'+i,placeName:p.name,name:row.title||p.name,day:localDay(row.start_at,row.time_zone||zone),order:row.start_at||'',source,visited:!!row.completed_at}))}
function stay(row,zone,source='Allotjament'){if(canceled(row)||!coords(row.latitude,row.longitude))return [];return [{ref:{type:'stay',id:row.id,updated_at:row.updated_at},key:'stay:'+row.id,name:row.name||source,lat:row.latitude,lon:row.longitude,approximate:true,day:isDate(row.check_in_date)?row.check_in_date:localDay(row.check_in_at,row.time_zone||zone),order:row.check_in_at||'',source,visited:!!row.check_in_completed_at}]}
export function buildMemoryMap({itinerary=[],activities=[],accommodations=[],timeZone='UTC',sourceLabels={}}={}){
 const safe=x=>Array.isArray(x)?x:[];
 const points=[...safe(itinerary).flatMap(x=>manual(x,timeZone,sourceLabels.itinerary)),...safe(activities).flatMap(x=>activity(x,timeZone,sourceLabels.activity)),...safe(accommodations).flatMap(x=>stay(x,timeZone,sourceLabels.stay))].filter(p=>coords(p.lat,p.lon)).sort((a,b)=>(a.day||'9999-99-99').localeCompare(b.day||'9999-99-99')||String(a.order).localeCompare(String(b.order))||a.key.localeCompare(b.key));
 const days=[...new Set(points.map(p=>p.day||'sense-dia'))].sort((a,b)=>a==='sense-dia'?1:b==='sense-dia'?-1:a.localeCompare(b));
 return {points,days,visited:points.filter(x=>x.visited).length,planned:points.filter(x=>!x.visited).length};
}
export function plannedMapLegs(points){
 return points.slice(1).flatMap((to,i)=>{
  const from=points[i];
  return from.day&&from.day===to.day&&(from.lat!==to.lat||from.lon!==to.lon)?[{from,to}]:[];
 });
}
export function memoryMapDay(view,day='all'){return day==='all'?view.points:view.points.filter(p=>(p.day||'sense-dia')===day)}
export function memoryMapSearchUrl(point){return coords(point?.lat,point?.lon)?'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(point.lat+','+point.lon):null}
const escapeText=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function groupMapPlaces(points){
 const groups=new Map();
 points.forEach((point,index)=>{
  const key=point.lat+','+point.lon;
  if(!groups.has(key))groups.set(key,{point,indices:[],names:new Set()});
  const group=groups.get(key);
  group.indices.push(index);
  group.names.add(point.placeName||point.name);
 });
 return [...groups.values()];
}
export function memoryMapSvg(points,{description='Distribució aproximada dels llocs desats',visited='Visitat',planned='Planificat',showRoute=false}={}){
 if(!Array.isArray(points)||!points.length)return '';
 const width=720,height=440,pad=45,lats=points.map(p=>p.lat),lons=points.map(p=>p.lon);
 const centerLat=lats.reduce((a,b)=>a+b,0)/lats.length,scaleLon=Math.max(0.03,Math.cos(centerLat*Math.PI/180));
 const xs=lons.map(lon=>lon*scaleLon),minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...lats),maxY=Math.max(...lats);
 const spanX=Math.max((maxX-minX)*1.12,0.008),spanY=Math.max((maxY-minY)*1.12,0.008);
 const midX=(minX+maxX)/2,midY=(minY+maxY)/2,ppu=Math.min((width-2*pad)/spanX,(height-2*pad)/spanY);
 const x=lon=>(width/2+(lon*scaleLon-midX)*ppu).toFixed(2),y=lat=>(height/2-(lat-midY)*ppu).toFixed(2);
 // The border and compass sit in the margins like ink on a travel postcard.
 const paper='<rect width="720" height="440" rx="20" fill="#fff6e6"/><rect x="10" y="10" width="700" height="420" rx="14" fill="none" stroke="#cfad88" stroke-width="2" stroke-dasharray="6 6"/>';
 const compass='<g transform="translate(665 62)" aria-hidden="true"><circle r="24" fill="#fffaf0" stroke="#b99570" stroke-width="2"/><polygon points="0,-23 6,3 0,0 -6,-3" fill="#805479"/><polygon points="0,23 -6,-3 0,0 6,3" fill="#d0aa86"/><text y="-30" text-anchor="middle" fill="#694f5e" font-size="16">N</text></g>';
 const hills='<g transform="translate(24 368)" aria-hidden="true"><circle cx="45" cy="12" r="10" fill="#edb780"/><polygon points="0,40 22,10 48,40" fill="#a5bba6"/><polygon points="20,40 48,18 73,40" fill="#76998b"/><polygon points="15,20 22,10 30,21 23,18" fill="#fffaf0"/></g>';
 const legs=showRoute?plannedMapLegs(points).map(({from,to})=>{
  const a=Number(x(from.lon)),b=Number(y(from.lat)),c=Number(x(to.lon)),d=Number(y(to.lat));
  const angle=Math.atan2(d-b,c-a)*180/Math.PI;
  const segment='<line x1="'+a+'" y1="'+b+'" x2="'+c+'" y2="'+d+'"/>';
  return '<g stroke-linecap="round" fill="none"><g stroke="#fffaf0" stroke-width="12">'+segment+'</g><g stroke="#76508d" stroke-width="7">'+segment+'</g><path stroke="#fff6e6" stroke-width="3.5" stroke-linejoin="round" transform="translate('+((a+c)/2)+' '+((b+d)/2)+') rotate('+angle+')" d="M -5 -4 L 0 0 L -5 4"/></g>';

 }).join(''):'';
 const labels=groupMapPlaces(points).map(({point,names})=>{
  const px=Number(x(point.lon)),py=Number(y(point.lat));
  const left=px>width/2;
  const rows=[...names].map((name,i)=>'<tspan x="'+(px+(left?-20:20))+'" dy="'+(i?23:0)+'">'+escapeText(name)+'</tspan>').join('');
  return '<text y="'+py+'" text-anchor="'+(left?'end':'start')+'" font-size="21" font-weight="600" stroke="white" stroke-width="5" paint-order="stroke" fill="#36294b">'+rows+'</text>';
 }).join('');
 const dots=groupMapPlaces(points).map(({point,indices})=>{
  const numbers=indices.map(i=>i+1).join('·');
  const label=indices.map(i=>(i+1)+'. '+points[i].name+' · '+(points[i].visited?visited:planned)).join(' / ');
  const fill=indices.every(i=>points[i].visited)?'#276749':'#6750a4';
  const rx=Math.max(15,Math.min(33,numbers.length*5));
  return '<g transform="translate('+x(point.lon)+' '+y(point.lat)+')"><title>'+escapeText(label)+'</title><ellipse rx="'+rx+'" ry="15" fill="'+fill+'" stroke="'+(point.approximate?'#dca329':'#fff')+'" stroke-width="3"/><text text-anchor="middle" dominant-baseline="central" fill="#fff" font-size="13" font-weight="700">'+(numbers.length>6?'×'+indices.length:numbers)+'</text></g>';
 }).join('');
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+width+' '+height+'" role="img" aria-label="'+escapeText(description)+'" style="width:100%;height:auto;display:block;border-radius:20px">'+paper+hills+compass+legs+dots+labels+'</svg>';
}
