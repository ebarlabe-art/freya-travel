import {activityGeographicPoints,confirmedLegacyPlace,validPointPlace} from '../../../domain/itinerary-place-points.mjs';
const clean=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
export function destinationContext(row,stops){
 const city=row.city||row.resolved_location?.place?.locality;
 const relevant=city?stops.filter(s=>clean(s.canonical_name)===clean(city)):stops;
 const contexts=[...new Map(relevant.map(s=>[clean(s.canonical_name)+':'+s.country_code,s])).values()];
 if(contexts.length!==1||!contexts[0].country_code)return null;
 return {city:city||contexts[0].canonical_name,country:contexts[0].country_code.toLowerCase()};
}
// Explicitly confirmed geographic identity is independent of the trip base city.
// A town centre is a representative destination; forests still require an access point.
function savedRoutePoint(place){
 if(!validPointPlace(place))return {error:'missing_place'};
 if(place.coordinate_role==='representative_point'&&!['city','town','village','hamlet'].includes(place.kind)&&
  !(place.locality&&clean(place.canonical_name)===clean(place.locality)))return {error:'approximate_place'};
 return {point:{id:place.provider_place_id,label:place.canonical_name,lat:place.latitude,lon:place.longitude,
  ...(place.coordinate_role==='representative_point'?{approximate:true}:{})}};
}
export function routeProvider({key,fetcher=fetch,timeoutMs=8000,now=Date.now,spacingMs=300,maxCalls=2000}){
 let next=0,day='',count=0;const cache=new Map();
 async function query(url){
  if(!key)throw Error('provider_unavailable');
  const today=new Date(now()).toISOString().slice(0,10);if(today!==day){day=today;count=0}
  if(count>=maxCalls)throw Error('rate_limited');count++;
  const wait=Math.max(0,next-now());next=Math.max(next,now())+spacingMs;if(wait>0)await new Promise(r=>setTimeout(r,wait));
  url.searchParams.set('apiKey',key);
  let response;try{response=await fetcher(url,{signal:AbortSignal.timeout(timeoutMs)})}catch{throw Error('provider_unavailable')}
  if(response.status===429)throw Error('rate_limited');
  if([400,404,501].includes(response.status)&&url.pathname.endsWith('/routing'))throw Error('mode_unavailable');
  if(!response.ok)throw Error('provider_unavailable');
  try{const text=await response.text();if(text.length>2000000)throw Error();return JSON.parse(text)}catch{throw Error('invalid_response')}
 }
 async function memo(id,work){
  const old=cache.get(id);if(old?.pending)return old.pending;if(old&&old.until>now())return old.value;
  const pending=work();if(cache.size>=200)cache.delete(cache.keys().next().value);cache.set(id,{pending});
  try{const value=await pending;cache.set(id,{value,until:now()+300000});return value}
  catch(error){if(cache.get(id)?.pending===pending)cache.delete(id);throw error}
 }
 return {
  async resolveAirport(row){
   const code=String(row.departure_airport_code||'').trim().toUpperCase();
   const name=String(row.departure_airport_name||'').trim();
   const terminal=clean(row.departure_terminal).replace(/^(?:terminal|t)\s*(?=\d)/,'');
   if(!name&&!/^[A-Z]{3}$/.test(code))return {error:'missing_place'};
   const text=[name||'Airport',code,row.departure_city,terminal&&'Terminal '+terminal].filter(Boolean).join(' ');
   const data=await memo(JSON.stringify(['airport',text]),async()=>{
    const url=new URL('https://api.geoapify.com/v1/geocode/search');
    url.search=new URLSearchParams({text,limit:'10',format:'json'}).toString();return query(url);
   });
   const candidates=(data.results||[]).filter(p=>{
    if(!p.category?.startsWith('airport')||!Number.isFinite(p.lat)||!Number.isFinite(p.lon))return false;
    const label=' '+clean([p.name,p.formatted].join(' '))+' ';
    if(terminal&&!['terminal ','terminal','t','t '].some(prefix=>label.includes(' '+prefix+terminal+' ')))return false;
    const iata=p.datasource?.raw?.iata||p.iata;
    if(iata&&code)return iata.toUpperCase()===code;
    return p.rank?.match_type==='full_match'||(code&&label.includes(' '+clean(code)+' '))||
      (clean(name)&&label.includes(' '+clean(name)+' '));
   });
   if(candidates.length!==1)return {error:'missing_place'};
   const p=candidates[0];return {point:{id:p.place_id,label:p.formatted||p.name,lat:p.lat,lon:p.lon}};
  },
  async resolve(row,context,choice,endpoint='first'){
   if(row.location_points!==null&&row.location_points!==undefined){
    const points=activityGeographicPoints(row),p=(endpoint==='last'?points?.at(-1):points?.[0])?.place;
    if(validPointPlace(p))return savedRoutePoint(p);
    // A pending auto-extracted point must not hide a separately confirmed
    // legacy location. Never use a stale fingerprint or an unverified guess.
    const legacy=confirmedLegacyPlace(row);
    return points?.length===0?{error:'missing_place'}:legacy?savedRoutePoint(legacy):{error:'missing_place'};
   }
   if(!choice&&Number.isFinite(row.latitude)&&Math.abs(row.latitude)<=90&&Number.isFinite(row.longitude)&&Math.abs(row.longitude)<=180){
    return {point:{id:'coordinates:'+row.latitude+':'+row.longitude,label:row.venue_name||row.location_name||row.title||row.address,lat:row.latitude,lon:row.longitude}};
   }
   // A confirmed choice may be in France even when the overnight base is in Spain.
   // It is not a new automatic geocoding guess, and needs no base-city filter.
   const legacy=!choice?confirmedLegacyPlace(row):null;
   if(legacy)return savedRoutePoint(legacy);
   const name=row.location_name||row.venue_name||row.address;
   if(!name)return {error:'missing_place'};
   if(!context)return {error:'missing_context'};
   const data=await memo(JSON.stringify(['place',name,row.address,context]),async()=>{
    const url=new URL('https://api.geoapify.com/v1/geocode/search');url.search=new URLSearchParams({text:[name,row.address!==name?row.address:'',context.city,context.country].filter(Boolean).join(', '),filter:'countrycode:'+context.country,lang:'ca',limit:'5',format:'json'}).toString();return query(url);
   });
   if(!Array.isArray(data.results))throw Error('invalid_response');
   const candidates=[...new Map(data.results.filter(p=>
    p.country_code?.toLowerCase()===context.country&&[p.city,p.town,p.village,p.municipality].some(c=>clean(c)===clean(context.city))&&
    ['building','amenity','street'].includes(p.result_type)&&typeof p.place_id==='string'&&
    Number.isFinite(p.lat)&&Math.abs(p.lat)<=90&&Number.isFinite(p.lon)&&Math.abs(p.lon)<=180
   ).map(p=>[p.place_id,{id:p.place_id,label:p.formatted||p.name,lat:p.lat,lon:p.lon,exact:clean(p.name)===clean(name)||clean(p.address_line1)===clean(name)}])).values()];
   if(!candidates.length)return {error:'no_match'};
   const selected=choice?candidates.find(p=>p.id===choice):candidates.length===1&&candidates[0].exact?candidates[0]:null;
   if(!selected)return {error:'ambiguous',candidates:candidates.map(({id,label})=>({id,label}))};
   return {point:selected};
  },
  async route(a,b,mode,{cache=true,geometry=false}={}){
   const calculate=async()=>{
    const url=new URL('https://api.geoapify.com/v1/routing');url.search=new URLSearchParams({waypoints:`${a.lat},${a.lon}|${b.lat},${b.lon}`,mode,units:'metric',format:'geojson'}).toString();
    const data=await query(url),feature=data.features?.[0],p=feature?.properties;
    if(Array.isArray(data.features)&&!data.features.length)throw Error('no_route');
    const lines=feature?.geometry?.coordinates;
    if(!p||p.mode!==mode||String(p.distance_units).toLowerCase()!=='meters'||!Number.isFinite(p.distance)||p.distance<0||!Number.isFinite(p.time)||p.time<0||feature.geometry.type!=='MultiLineString'||!Array.isArray(lines)||!lines.length||!lines.every(line=>Array.isArray(line)&&line.length>=2&&line.every(pt=>Array.isArray(pt)&&pt.length>=2&&Number.isFinite(pt[0])&&Math.abs(pt[0])<=180&&Number.isFinite(pt[1])&&Math.abs(pt[1])<=90)))throw Error('invalid_response');
    return {...(geometry?{geometry:lines.map(line=>line.map(([lon,lat])=>[lon,lat]))}:{}),method:'routing',mode,origin:{latitude:a.lat,longitude:a.lon},destination:{latitude:b.lat,longitude:b.lon},distance_m:p.distance,duration_seconds:p.time,source:'Geoapify Routing / OpenStreetMap',quality:mode==='transit'?'Aproximació de transport públic; sense horaris en viu ni garantia de servei.':'Ruta calculada; temps aproximat, sense trànsit en viu.',calculated_at:new Date(now()).toISOString()};
   };
   return cache?memo(JSON.stringify(['route',a.id,b.id,a.lat,a.lon,b.lat,b.lon,mode,geometry]),calculate):calculate();
  }
 };
}
