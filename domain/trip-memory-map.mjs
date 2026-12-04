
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
 const grid=[1,2,3,4].map(i=>'<line x1="'+(i*width/5)+'" y1="0" x2="'+(i*width/5)+'" y2="'+height+'" stroke="#e5ddf0"/><line x1="0" y1="'+(i*height/5)+'" x2="'+width+'" y2="'+(i*height/5)+'" stroke="#e5ddf0"/>').join('');
 const legs=showRoute?plannedMapLegs(points).map(({from,to})=>{
  const a=Number(x(from.lon)),b=Number(y(from.lat)),c=Number(x(to.lon)),d=Number(y(to.lat));
  const angle=Math.atan2(d-b,c-a)*180/Math.PI;
  return '<g stroke="#6750a4" stroke-width="3" fill="none"><line x1="'+a+'" y1="'+b+'" x2="'+c+'" y2="'+d+'"/><path transform="translate('+((a+c)/2)+' '+((b+d)/2)+') rotate('+angle+')" d="M -7 -5 L 0 0 L -7 5"/></g>';
 }).join(''):'';
 const labels=groupMapPlaces(points).map(({point,names})=>{
  const px=Number(x(point.lon)),py=Number(y(point.lat));
  const left=px>width/2;
  const rows=[...names].map((name,i)=>'<tspan x="'+(px+(left?-20:20))+'" dy="'+(i?23:0)+'">'+escapeText(name)+'</tspan>').join('');
  return '<text y="'+py+'" text-anchor="'+(left?'end':'start')+'" font-size="21" font-weight="600" stroke="white" stroke-width="5" paint-order="stroke" fill="#36294b">'+rows+'</text>';
 }).join('');
 const dots=points.map((p,i)=>'<g><title>'+escapeText((i+1)+'. '+p.name+' · '+(p.visited?visited:planned))+'</title><circle cx="'+x(p.lon)+'" cy="'+y(p.lat)+'" r="15" fill="'+(p.visited?'#276749':'#6750a4')+'" stroke="'+(p.approximate?'#dca329':'#fff')+'" stroke-width="3"/><text x="'+x(p.lon)+'" y="'+y(p.lat)+'" text-anchor="middle" dominant-baseline="central" fill="#fff" font-size="12" font-weight="700">'+(i+1)+'</text></g>').join('');
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+width+' '+height+'" role="img" aria-label="'+escapeText(description)+'" style="width:100%;height:auto;display:block;background:#f8f6fc;border:1px solid #e7e0ec;border-radius:20px"><rect width="'+width+'" height="'+height+'" fill="#f8f6fc"/>'+grid+legs+'<text x="'+(width-26)+'" y="29" text-anchor="middle" fill="#625b71" font-size="18">N ↑</text>'+dots+labels+'</svg>';
}
