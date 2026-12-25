import {destinationContext} from './provider.mjs';
import {activityGeographicPoints,savedActivityPoints,validPointPlace} from '../../../domain/itinerary-place-points.mjs';
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ref=r=>r&&['manual','activity'].includes(r.type)&&uuid.test(r.id)&&typeof r.updated_at==='string';
const draftRef=r=>r&&Object.keys(r).length===1&&r.draft&&typeof r.draft==='object'&&!Array.isArray(r.draft)&&
 Object.keys(r.draft).every(k=>['title','location_name','address','city'].includes(k))&&
 ['title','location_name','address','city'].every(k=>typeof r.draft[k]==='string'&&r.draft[k].length<=(k==='address'?500:200))&&r.draft.title.trim().length>0;
const coordinateOrigin=r=>['device','selected'].includes(r?.type)&&Object.keys(r).length===3&&
 Number.isFinite(r.latitude)&&Math.abs(r.latitude)<=90&&Number.isFinite(r.longitude)&&Math.abs(r.longitude)<=180;
export function createRouteHandler({authenticate,readTrip,readItem,readStops,provider,now=Date.now,maxPerMinute=20}){
 const budgets=new Map();
 const reply=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store','Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization,apikey,content-type,x-client-info'}});
 return async req=>{
  if(req.method==='OPTIONS')return reply({});if(req.method!=='POST')return reply({error:'invalid_request'},405);
  try{
   const auth=req.headers.get('authorization'),user=await authenticate(auth);if(!user)return reply({error:'unauthorized'},401);
   const text=await req.text();if(text.length>4096)return reply({error:'invalid_request'},400);
   let input;try{input=JSON.parse(text)}catch{return reply({error:'invalid_request'},400)}
   const internal=input?.kind==='internal',draft=input?.kind==='draft';
   const departure=input?.kind==='departure';
   const useCoordinates=departure&&coordinateOrigin(input.origin);
   const memory=input?.kind==='memory';
   const endpoint=r=>memory?(r&&['manual','activity','stay'].includes(r.type)&&uuid.test(r.id)&&typeof r.updated_at==='string'&&Number.isFinite(r.lat)&&Number.isFinite(r.lon)):ref(r)||(draft&&draftRef(r));
   if(!uuid.test(input?.trip_id)||!['walk','drive','transit'].includes(input.mode)||
      (internal?(!ref(input.item)||!Number.isInteger(input.from_index)||input.from_index<0||input.from_index>=11||input.to_index!==input.from_index+1):
       ((!useCoordinates&&!endpoint(input.origin))||!(endpoint(input.destination)||(departure&&input.destination?.type==='flight'&&uuid.test(input.destination.id)&&typeof input.destination.updated_at==='string')))))return reply({error:'invalid_request'},400);
   // Revalidate membership even on cached routes. All reads use the caller's JWT/RLS.
   if(!await readTrip(auth,input.trip_id))return reply({error:'unavailable'},403);
   const read=r=>draft&&draftRef(r)?Promise.resolve({...r.draft,trip_id:input.trip_id}):readItem(auth,input.trip_id,r);
   const originRef=internal?input.item:input.origin;
   const [a,b,stops]=await Promise.all([
    useCoordinates?null:read(originRef),
    internal?null:read(input.destination),
    internal||memory?[]:readStops(auth,input.trip_id)
   ]);
   if((!useCoordinates&&!a)||(!internal&&!b)||[a,b].filter(Boolean).some(r=>r.trip_id!==input.trip_id||r.status==='cancelled'||r.reservation_status==='cancelled'||['transport','transport_activity'].includes(r.activity_type)))return reply({error:'unavailable'},403);
   const stale=(row,record)=>!draftRef(record)&&row.updated_at!==record.updated_at;
   if((!useCoordinates&&stale(a,originRef))||(!internal&&stale(b,input.destination)))return reply({error:'stale_record'},409);
   if(departure&&b.status==='completed')return reply({error:'stale_record'},409);
   for(const choice of Object.values(input.choices||{}))if(typeof choice!=='string'||choice.length>500)return reply({error:'invalid_request'},400);
   const minute=Math.floor(now()/60000),budget=budgets.get(user);const used=budget?.minute===minute?budget.used:0;
   if(used>=maxPerMinute)return reply({error:'rate_limited'},429);
   if(budgets.size>1000)for(const [id,budget]of budgets)if(budget.minute!==minute)budgets.delete(id);
   if(!budgets.has(user)&&budgets.size>=1000)return reply({error:'rate_limited'},429);
   budgets.set(user,{minute,used:used+1});
   let origin,destination;
   if(memory){
    const locate=(row,r)=>{
     const matches=r.type==='stay'?row.latitude===r.lat&&row.longitude===r.lon:
      activityGeographicPoints(row).some(p=>p.status!=='pending'&&validPointPlace(p.place)&&p.place.latitude===r.lat&&p.place.longitude===r.lon);
     return matches?{point:{id:r.id,lat:r.lat,lon:r.lon,label:''}}:{error:'missing_place'};
    };
    origin=locate(a,input.origin);
    destination=locate(b,input.destination);
   }else if(internal){
    const points=savedActivityPoints(a);
    const makeEndpoint=index=>{
     const p=points?.[index]?.place;
     if(!validPointPlace(p))return {error:'missing_place'};
     if(p.coordinate_role!=='exact_location')return {error:'approximate_place'};
     return {point:{id:p.provider_place_id,label:p.canonical_name,lat:p.latitude,lon:p.longitude}};
    };
    origin=makeEndpoint(input.from_index);
    destination=makeEndpoint(input.to_index);
   }else{
    origin=useCoordinates?{point:{id:input.origin.type,label:'',lat:input.origin.latitude,lon:input.origin.longitude}}:
     await provider.resolve(a,destinationContext(a,stops),input.choices?.origin,'last');
    destination=departure&&input.destination.type==='flight'?await provider.resolveAirport(b):await provider.resolve(b,destinationContext(b,stops),input.choices?.destination,'first');
   }
   if(departure){
    if(origin.point?.approximate)origin={error:'approximate_place'};
    if(destination.point?.approximate)destination={error:'approximate_place'};
   }
   const safe=result=>result.point?{label:result.point.label,...(result.point.approximate?{approximate:true}:{})}:result;
   if(!origin.point||!destination.point)return reply({status:'insufficient',origin:safe(origin),destination:safe(destination)});
   const route=await provider.route(origin.point,destination.point,input.mode,{cache:!useCoordinates,...(memory?{geometry:true}:{})});
   if(origin.point.approximate||destination.point.approximate)route.quality=(route.quality||'Ruta calculada.')+' El punt de la població és aproximat: comprova el punt d’arribada abans de sortir.';
   return reply({status:'ready',origin:safe(origin),destination:safe(destination),route});
  }catch(e){
   const code=['missing_context','missing_place','rate_limited','provider_unavailable','invalid_response','no_route','mode_unavailable'].includes(e.message)?e.message:'provider_unavailable';
   return reply({error:code},code==='rate_limited'?429:['no_route','mode_unavailable'].includes(code)?422:503);
  }
 };
}
