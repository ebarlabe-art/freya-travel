import {validatePlace,validIana} from '../../../../domain/place-resolution.mjs';
import {googleMapsUrl,sameGeographicName} from '../../../../domain/itinerary-place-points.mjs';
import {singleCountryTimezones} from './single-country-timezones.mjs';

const countryBoundAreas = new Set(['country','state','region','county','island']);
export function normalizeGeoapify(p, tripDestination=false){
 const kind=tripDestination&&p.category==='natural.island'?'island':p.result_type||'unknown';
 const broad=countryBoundAreas.has(kind)||['continent','national_park'].includes(kind)||p.category?.startsWith('natural.');
 const countryCode=p.country_code?.toUpperCase()||null;
 // A representative point supplies no evidence about the rest of an area.
 const possibleZone=broad
  ? tripDestination&&countryBoundAreas.has(kind)?singleCountryTimezones.get(countryCode):null
  : p.timezone?.name;
 const zone=validIana(possibleZone)?possibleZone:null;
 const exactLocation=['building','amenity'].includes(p.result_type)&&!(tripDestination&&broad);
 return validatePlace({canonical_name:p.name||p.address_line1||p.street||p.suburb||p.district||p.city||p.formatted,formatted_address:typeof p.formatted==='string'?p.formatted.slice(0,1000):null,locality:p.city||p.town||p.village||p.municipality||null,administrative_area:p.state||p.county||null,kind,country_code:countryCode,latitude:p.lat,longitude:p.lon,coordinate_role:exactLocation?'exact_location':'representative_point',timezone:zone,timezone_status:zone?'verified':broad?'needs_specific_location':'unavailable',provider:'geoapify',provider_place_id:p.place_id,source:p.datasource?.sourcename,attribution:p.datasource?.attribution,resolution_version:tripDestination?'geoapify-trip-destination-v1':'geoapify-normalizer-v2'});
}
const shortMapsHost=host=>host==='maps.app.goo.gl'||host==='goo.gl';
async function readGoogleMapsPlace(url,fetcher,signal){
 for(let i=0;i<3&&shortMapsHost(url.hostname);i++){
  // Follow short links ourselves. Each outbound hop must still be Google Maps.
  const response=await fetcher(url,{method:'GET',redirect:'manual',signal});
  const next=response.headers.get('location');
  await response.body?.cancel();
  if(response.status<300||response.status>=400||!next)return null;
  const expanded=googleMapsUrl(new URL(next,url).href);
  if(!expanded)return null;
  url=expanded;
 }
 if(shortMapsHost(url.hostname))return null;
 const name=(url.searchParams.get('query')||url.searchParams.get('q')||
  decodeURIComponent(/^\/maps\/place\/([^/]+)/.exec(url.pathname)?.[1]||'').replace(/\+/g,' ')).trim();
 const explicitPair=name.match(/^(-?\d{1,3}(?:\.\d+)?),\s*(-?\d{1,3}(?:\.\d+)?)$/);
 // Camera coordinates (@lat,lon) are not the selected destination.
 const pointParams=[...url.pathname.matchAll(/!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/g)];
 const pair=explicitPair||(pointParams.length===1?pointParams[0]:null);
 const pin=pair&&{latitude:Number(pair[1]),longitude:Number(pair[2])};
 if(pin&&(Math.abs(pin.latitude)>90||Math.abs(pin.longitude)>180))return null;
 if(/\/maps\/(?:dir|d)(?:\/|$)/.test(url.pathname))return null;
 return pin||name?{pin,name:explicitPair?'':name.slice(0,200)}:null;
}
function nearPin(place,pin){
 const latitude=(place.latitude-pin.latitude)*111195;
 const longitude=(place.longitude-pin.longitude)*111195*Math.cos(pin.latitude*Math.PI/180);
 return Math.hypot(latitude,longitude)<=35;
}
export function geoapifyAdapter({key,config,fetcher=fetch,mapFetcher=fetch}){
 async function lookup(path,parameters,{signal=AbortSignal.timeout(config.timeoutMs),tripDestination=false}={}){
  const url=new URL('https://api.geoapify.com/v1/geocode/'+path);
  url.search=new URLSearchParams({...parameters,limit:String(config.maxResults),format:'json',apiKey:key}).toString();
  let response;
  try{response=await fetcher(url,{signal})}catch{throw Error('provider_unavailable')}
  if(response.status===429)throw Object.assign(Error('rate_limited'),{retryAfter:Math.min(3600,Math.max(1,Number(response.headers.get('retry-after'))||60))});
  if(!response.ok)throw Error('provider_unavailable');
  let body;
  try{const text=await response.text();if(text.length>262144)throw Error();body=JSON.parse(text)}catch{throw Error('invalid_response')}
  if(!Array.isArray(body.results)||body.results.length>config.maxResults)throw Error('invalid_response');
  return body.results.map(result=>normalizeGeoapify(result,tripDestination));
 }
 return {async search(input){
  if(!key)throw Error('provider_unavailable');
  const filter=input.country_code?{filter:'countrycode:'+input.country_code.toLowerCase()}:{};
  const map=googleMapsUrl(input.text);
  if(!map)return lookup('search',{text:input.text,lang:input.language,...filter},{tripDestination:input.purpose==='trip_destination'});
  // A link may supply identity or a pin, but only Geoapify points are returned.
  // Stop safely on broken links or redirects outside the allowlist.
  let target;
  const signal=AbortSignal.timeout(config.timeoutMs);
  try{target=await readGoogleMapsPlace(map,mapFetcher,signal)}catch{return []}
  if(!target||!input.country_code)return [];
  const data=target.pin&&!target.name?
   await lookup('reverse',{lat:String(target.pin.latitude),lon:String(target.pin.longitude),lang:input.language},{signal}):
   await lookup('search',{text:target.name,lang:input.language,...filter},{signal});
  return data.filter(place=>place.coordinate_role==='exact_location'&&place.country_code===input.country_code&&
   (target.pin?nearPin(place,target.pin):sameGeographicName(target.name,place.canonical_name,place.locality)))
   .map(place=>({...place,map_reference:input.text}));
 }};
}
