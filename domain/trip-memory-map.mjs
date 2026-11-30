// C3 · Mapes del record. Read-only projection from existing trip sources.
// No GPS tracking, geocoding, new provider, persistence or inference that a plan happened.
import {activityGeographicPoints,validPointPlace} from './itinerary-place-points.mjs';

const validDate=value=>typeof value==='string'&&/^20\d\d-\d\d-\d\d$/.test(value)&&!Number.isNaN(Date.parse(value+'T12:00:00Z'));
const number=value=>value===null||value===undefined||value===''?null:Number(value);
const coords=(lat,lng)=>{const a=number(lat),b=number(lng);return Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a)<=90&&Math.abs(b)<=180?{latitude:a,longitude:b}:null};
const title=value=>typeof value==='string'?value.trim().slice(0,200):'';
const identity=(kind,row,index)=>kind+':'+String(row.id||index)+':'+index;
function dayOf(timestamp,zone){
 if(!timestamp||!zone)return null;
 const parsed=new Date(timestamp);
 if(!Number.isFinite(parsed.getTime()))return null;
 try{const fields=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(parsed).map(part=>[part.type,part.value]));return fields.year+'-'+fields.month+'-'+fields.day}catch{return null}
}
function validGeographicPoints(row){
 const points=activityGeographicPoints(row)||[];
 return points.filter(p=>p.status!=='pending'&&validPointPlace(p.place))
  .map(p=>({coords:coords(p.place.latitude,p.place.longitude),name:title(p.place.canonical_name),precision:p.place.coordinate_role==='exact_location'?'exact':'approximate',attribution:p.place.attribution}))
  .filter(p=>p.coords);
}
function make(kind,row,geographic,visited,day,at,index){
 if(!geographic?.coords)return null;
 return {id:identity(kind,row,index),sourceId:row.id||null,source:kind,title:title(row.title||row.name||geographic.name)||geographic.name||'Lloc sense títol',place:geographic.name||null,
  date:validDate(day)?day:null,sortAt:typeof at==='string'?at:'',visited:!!visited,precision:geographic.precision||'exact',
  latitude:geographic.coords.latitude,longitude:geographic.coords.longitude,attribution:geographic.attribution||null};
}
export function collectMemoryMapPoints({manual=[],activities=[],accommodations=[],tripTimeZone=null}={}){
 const out=[];
 for(const row of manual){
  if(row?.status==='cancelled')continue;
  const visited=row.status==='completed',day=row.local_date||dayOf(row.starts_at,row.time_zone||tripTimeZone);
  validGeographicPoints(row).forEach((geo,i)=>{const p=make('itinerary',row,geo,visited,day,row.starts_at,i);if(p)out.push(p)});
 }
 for(const row of activities){
  if(row?.reservation_status==='cancelled')continue;
  const visited=!!row.completed_at,day=dayOf(row.start_at,row.time_zone||tripTimeZone);
  const geos=validGeographicPoints(row);
  if(!geos.length&&coords(row.latitude,row.longitude))geos.push({coords:coords(row.latitude,row.longitude),name:title(row.venue_name),precision:'exact'});
  geos.forEach((geo,i)=>{const p=make('activity',row,geo,visited,day,row.start_at,i);if(p)out.push(p)});
 }
 for(const row of accommodations){
  if(row?.reservation_status==='cancelled')continue;
  const geo=coords(row.latitude,row.longitude);
  if(!geo)continue;
  const visited=!!(row.check_in_completed_at||row.check_out_completed_at);
  const p=make('accommodation',row,{coords:geo,name:title(row.name),precision:'exact'},visited,row.check_in_date,row.check_in_at,0);
  if(p)out.push(p);
 }
 return out.sort((a,b)=>(a.date||'9999-99-99').localeCompare(b.date||'9999-99-99')||
  a.sortAt.localeCompare(b.sortAt)||a.source.localeCompare(b.source)||a.id.localeCompare(b.id));
}
export function memoryMapDays(points){
 return [...new Set(points.map(p=>p.date).filter(Boolean))].sort();
}
export function visibleMemoryMapPoints(points,{day='all',includePlanned=false}={}){
 return points.filter(p=>(day==='all'||p.date===day)&& (includePlanned||p.visited));
}
// Coordinates determine an approximate north-up schematic, NOT a road or GPS route.
export function memoryMapGeometry(points){
 if(!points.length)return {dots:[],path:''};
 const mid=points.reduce((sum,p)=>sum+p.latitude,0)/points.length;
 const cos=Math.max(0.1,Math.cos(mid*Math.PI/180));
 const xs=points.map(p=>p.longitude*cos),ys=points.map(p=>p.latitude);
 const left=Math.min(...xs),right=Math.max(...xs),bottom=Math.min(...ys),top=Math.max(...ys);
 const span=Math.max((right-left), (top-bottom),0.008);
 const dots=points.map((p,i)=>({point:p,n:i+1,x:Math.round((50+(p.longitude*cos-left)/span*700)*100)/100,
  y:Math.round((50+(top-p.latitude)/span*420)*100)/100}));
 const visited=dots.filter(d=>d.point.visited);
 const path=visited.length>1?visited.map((d,i)=>(i?'L':'M')+d.x+' '+d.y).join(' '):'';
 return {dots,path};
}
export const memoryMapLink=point=>'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(point.latitude+','+point.longitude);
export const escapeMemoryText=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
export function memoryMapSvg(points){
 const {dots,path}=memoryMapGeometry(points);
 if(!dots.length)return '';
 return '<svg class="memory-map-svg" viewBox="0 0 800 520" role="img" aria-label="Esquema orientatiu dels llocs segons les coordenades geogràfiques. No és un mapa de carreteres.">'+
  '<rect width="800" height="520" rx="22" fill="#f3eff8"/><path d="M56 56H744M56 260H744M56 464H744M200 45V475M400 45V475M600 45V475" fill="none" stroke="#ded5e9" stroke-width="1"/>'+
  (path?'<path d="'+path+'" stroke="#74549f" stroke-width="4" stroke-dasharray="9 7" fill="none"/>':'')+
  dots.map(d=>'<g><circle cx="'+d.x+'" cy="'+d.y+'" r="14" fill="'+(d.point.visited?'#684199':'#ffffff')+'" stroke="#684199" stroke-width="2"/>'+
  '<text x="'+d.x+'" y="'+(d.y+5)+'" text-anchor="middle" fill="'+(d.point.visited?'#fff':'#684199')+'" font-size="13" font-weight="bold">'+d.n+'</text></g>').join('')+
  '<text x="745" y="34" text-anchor="end" fill="#514166" font-size="13">N ↑</text></svg>';
}
