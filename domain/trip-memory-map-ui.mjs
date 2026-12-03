
import {buildMemoryMap,memoryMapDay,memoryMapSearchUrl,memoryMapSvg} from './trip-memory-map.mjs';
// C3 view, read-only and scoped to the currently selected trip/account.
let request=0,selected='all',data=null;
const el=id=>document.getElementById(id);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function paint(text,formatDay){
 if(!data)return;
 const day=el('memoryMapDay');
 day.innerHTML='<option value="all">'+esc(text('mapAll'))+'</option>'+data.days.map(d=>'<option value="'+esc(d)+'">'+esc(formatDay(d))+'</option>').join('');
 if(selected!=='all'&&!data.days.includes(selected))selected='all';
 day.value=selected;
 const pts=memoryMapDay(data,selected);
 el('memoryMapCanvas').innerHTML=pts.length?memoryMapSvg(pts,{description:text('mapGraphic'),visited:text('mapVisited'),planned:text('mapPlanned')}):'<p class="muted">'+esc(text('mapEmpty'))+'</p>';
 el('memoryMapMessage').textContent=text('mapSummary').replace('{total}',data.points.length).replace('{visited}',data.visited).replace('{planned}',data.planned);
 el('memoryMapPlaces').innerHTML=pts.map((p,i)=>{
  const url=memoryMapSearchUrl(p);
  return '<article class="panel"><div><strong>'+(i+1)+'. '+esc(p.name)+'</strong><p class="muted">'+esc(formatDay(p.day))+' · '+esc(p.source)+' · '+(p.visited?'✓ '+esc(text('mapVisited')):esc(text('mapPlanned')))+(p.approximate?' · '+esc(text('mapApprox')):'')+'</p></div>'+(url?'<a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">📍 '+esc(text('mapGoogle'))+'</a>':'')+'</article>';
 }).join('');
}
export async function showMemoryMap({db,trip,userId,isCurrent,text,locale}){
 if(!trip?.id||!userId)return;
 const id=trip.id,epoch=++request;
 const dateFormat=new Intl.DateTimeFormat(locale,{dateStyle:'medium',timeZone:'UTC'});
 const formatDay=day=>!day||day==='sense-dia'?text('mapUndated'):dateFormat.format(new Date(day+'T00:00:00Z'));
 data=null;
 el('memoryMapMessage').textContent=text('mapLoading');
 el('memoryMapCanvas').innerHTML='';el('memoryMapPlaces').innerHTML='';
 el('memoryMapDay').onchange=e=>{selected=e.target.value;paint(text,formatDay)};
 try{
  const [manual,activities,stays]=await Promise.all([
   db.from('trip_itinerary_items').select('id,title,status,local_date,starts_at,approximate_start_time,time_zone,location_points,resolved_location,location_name,address,city,notes').eq('trip_id',id).limit(1000),
   db.from('trip_activities').select('id,title,reservation_status,start_at,time_zone,completed_at,location_points,resolved_location,venue_name,address,city,notes').eq('trip_id',id).limit(1000),
   db.from('trip_accommodations').select('id,name,reservation_status,latitude,longitude,check_in_date,check_in_at,check_in_completed_at,time_zone').eq('trip_id',id).limit(1000)
  ]);
  if(epoch!==request||!isCurrent(id,userId))return;
  const error=manual.error||activities.error||stays.error;if(error)throw error;
  data=buildMemoryMap({itinerary:manual.data,activities:activities.data,accommodations:stays.data,timeZone:trip.time_zone,sourceLabels:{itinerary:text('itinerary'),activity:text('mapActivity'),stay:text('mapStay')}});
  paint(text,formatDay);
 }catch(error){if(epoch===request&&isCurrent(id,userId)){data=null;el('memoryMapMessage').textContent=text('mapFailed');}}
}
