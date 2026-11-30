
import {buildMemoryMap,memoryMapDay,memoryMapSearchUrl,memoryMapSvg} from './trip-memory-map.mjs';
// C3 view, read-only and scoped to the currently selected trip/account.
let request=0,selected='all',data=null;
const el=id=>document.getElementById(id);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function paint(){
 if(!data)return;
 const day=el('memoryMapDay');
 day.innerHTML='<option value="all">Tot el viatge</option>'+data.days.map(d=>'<option value="'+esc(d)+'">'+esc(d==='sense-dia'?'Sense data':d)+'</option>').join('');
 if(selected!=='all'&&!data.days.includes(selected))selected='all';
 day.value=selected;
 const pts=memoryMapDay(data,selected);
 el('memoryMapCanvas').innerHTML=pts.length?memoryMapSvg(pts):'<p class="muted">No hi ha llocs amb coordenades registrades per a aquesta selecció.</p>';
 el('memoryMapMessage').textContent=data.points.length+' llocs situats · '+data.visited+' marcats com a fets · '+data.planned+' previstos';
 el('memoryMapPlaces').innerHTML=pts.map((p,i)=>{
  const url=memoryMapSearchUrl(p);
  return '<article class="panel"><div><strong>'+(i+1)+'. '+esc(p.name)+'</strong><p class="muted">'+esc(p.day||'Sense data')+' · '+esc(p.source)+' · '+(p.visited?'✓ Consta com a fet':'Planificat')+(p.approximate?' · Posició aproximada':'')+'</p></div>'+(url?'<a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">📍 Veure a Google Maps</a>':'')+'</article>';
 }).join('');
}
export async function showMemoryMap({db,trip,userId,isCurrent}){
 if(!trip?.id||!userId)return;
 const id=trip.id,epoch=++request;
 el('memoryMapMessage').textContent='Preparant els llocs del viatge…';
 el('memoryMapCanvas').innerHTML='';el('memoryMapPlaces').innerHTML='';
 el('memoryMapDay').onchange=e=>{selected=e.target.value;paint()};
 try{
  const [manual,activities,stays]=await Promise.all([
   db.from('trip_itinerary_items').select('id,title,status,local_date,starts_at,approximate_start_time,time_zone,location_points,resolved_location,location_name,address,city,venue_name,notes').eq('trip_id',id).limit(1000),
   db.from('trip_activities').select('id,title,reservation_status,start_at,time_zone,completed_at,location_points,resolved_location,location_name,venue_name,address,city,notes').eq('trip_id',id).limit(1000),
   db.from('trip_accommodations').select('id,name,reservation_status,latitude,longitude,check_in_date,check_in_at,check_in_completed_at,time_zone').eq('trip_id',id).limit(1000)
  ]);
  if(epoch!==request||!isCurrent(id,userId))return;
  const error=manual.error||activities.error||stays.error;if(error)throw error;
  data=buildMemoryMap({itinerary:manual.data,activities:activities.data,accommodations:stays.data,timeZone:trip.time_zone});
  paint();
 }catch(error){if(epoch===request&&isCurrent(id,userId)){data=null;el('memoryMapMessage').textContent='No s’han pogut carregar els llocs. '+(error?.message||'Comprova la connexió.');}}
}
