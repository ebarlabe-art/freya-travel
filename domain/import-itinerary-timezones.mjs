import {normalizeItineraryImportProposal} from './import-itinerary-proposal.mjs';

// A geographically verified IANA zone is an automatic technical default,
// not a request for the traveller to fill in another field. Preserve PDF zones.
const normalizeCity=value=>String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const validCity=value=>typeof value==='string'&&value.length<=64&&/^[\p{L}][\p{L} '’.·-]+$/u.test(value);
// Exact IATA airport identifiers are a bounded, reviewed fallback if the
// place resolver is unavailable or cannot recognize a localized city spelling.
// Do not generalize a country's zone: countries can have multiple time zones.
const AIRPORT_ZONE=Object.freeze({
 BCN:'Europe/Madrid',GRO:'Europe/Madrid',MAD:'Europe/Madrid',BLQ:'Europe/Rome',
 FCO:'Europe/Rome',CIA:'Europe/Rome',MXP:'Europe/Rome',LIN:'Europe/Rome',BGY:'Europe/Rome',
 RIX:'Europe/Riga',TLL:'Europe/Tallinn',HEL:'Europe/Helsinki',ARN:'Europe/Stockholm',
 LHR:'Europe/London',LGW:'Europe/London',STN:'Europe/London',LTN:'Europe/London',
 CDG:'Europe/Paris',ORY:'Europe/Paris',AMS:'Europe/Amsterdam'
});
export function itineraryPdfCityHints(transcript,source,proposal){
 const file=String(source?.file_name||'');
 const named=file.match(/^(?:itinerari|itinerary|viatge|trip|escapada)[ _-]+([\p{L}]+)(?=[ _.\d-]|$)/iu);
 const cover=(transcript?.pages||[]).flatMap(page=>String(page.text||'').split('\n').slice(0,10));
 const coverPlace=cover.map(line=>line.match(/^(?:escapada|viatge|itinerari|trip|itinerary)\s+(?:a|en|de|to)\s+([\p{Lu}][\p{L}]+(?:\s+[\p{Lu}][\p{L}]+){0,2})/u)?.[1]).find(Boolean);
 const base=cover.map(line=>line.match(/\bBASE\s*:\s*([\p{L}][\p{L} ’'-]{1,50})/iu)?.[1]?.trim()).find(Boolean);
 const destination=base||coverPlace||named?.[1]||null;
 const details=(proposal?.candidates||[]).map(item=>{
  const title=item.fields?.title?.value||'';
  const airport=title.match(/\baeroport\s+(?:de|d['’])\s+([\p{L}][\p{L}’'-]*)/iu)?.[1]?.split('-')[0];
  const route=/\b(?:vol|flight|vuelo|avió)\b/iu.test(title)?
   title.match(/([\p{Lu}][\p{L}]+)\s*\([A-Z]{3}\)/u)?.[1]:null;
  const arrival=/^(?:arribada|llegada|arrival)\b/iu.test(title)?
   title.match(/\ba\s+([\p{Lu}][\p{L}]+)(?=[.,\s]|$)/u)?.[1]:null;
  const airportCode=title.match(/\(([A-Z]{3})\)/)?.[1]||null;
  return {city:airport||route||arrival||null,airportCode};
 });
 return {destination:validCity(destination)?destination:null,
  hints:details.map(item=>validCity(item.city)?item.city:null),
  airportCodes:details.map(item=>item.airportCode)};
}
// A PDF may contain several cities; use verified trip-stop zones only when
// the named destination is unambiguous for this individual itinerary row.
function verifiedStopZones(stops=[]){
 const out=[];
 for(const row of Array.isArray(stops)?stops.slice(0,20):[]){
  const name=String(row?.canonical_name||row?.label||'').trim();
  const zone=String(row?.time_zone||'').trim();
  if(!validCity(name)||!zone)continue;
  try{new Intl.DateTimeFormat('en-US',{timeZone:zone});out.push({name,zone});}
  catch{}
 }
 return out;
}
function stopNamesInText(value,stops){
 const normalized=' '+normalizeCity(value).replace(/[^\p{L}\p{N}]+/gu,' ')+' ';
 return stops.filter(stop=>{
  const name=normalizeCity(stop.name).replace(/[^\p{L}\p{N}]+/gu,' ').trim();
  return name.length>=3&&normalized.includes(' '+name+' ');
 });
}
function itemStopContext(item,stops){
 const fields=item?.fields||{};
 const own=[fields.city?.value,fields.address?.value,fields.location_name?.value,fields.title?.value,String(fields.notes?.value||'').split(' · ')[0]].filter(Boolean).join(' ');
 const direct=stopNamesInText(own,stops);
 if(direct.length===1)return direct[0];
 const dateContext=(fields.local_date?.evidence||[]).map(x=>x.excerpt).join(' ');
 const header=stopNamesInText(dateContext,stops);
 return direct.length===0&&header.length===1?header[0]:null;
}
function itemExplicitCity(item){
 const fields=item?.fields||{};
 if(validCity(fields.city?.value))return fields.city.value.trim();
 const location=String(fields.address?.value||String(fields.notes?.value||'').match(/^([^·\n]{1,250},[^·\n]{1,80})\s*·/u)?.[1]||fields.location_name?.value||'');
 const last=location.match(/,\s*([\p{L}][\p{L} '’·-]{2,42})\s*$/u)?.[1]?.trim();
 return validCity(last)?last:null;
}
// Only a literal document-wide declaration can supply a document-wide zone.
// A repeated page header is the same declaration; competing zones are not.
function declaredItineraryZone(transcript){
 const matches=[];
 for(const page of transcript?.pages||[])for(const raw of String(page.text||'').split('\n')){
  const line=raw.trim();
  if(!/^(?:totes les hores|todas las horas|all (?:times|hours)|toutes les heures|tutti gli orari)\b/i.test(line))continue;
  const values=[...line.matchAll(/\b([A-Za-z_]+\/[A-Za-z_]+(?:\/[A-Za-z_]+)?)\b/g)].map(m=>m[1]);
  if(values.length!==1)return null;
  try{new Intl.DateTimeFormat('en-US',{timeZone:values[0]})}catch{return null}
  matches.push({value:values[0],confidence:'high',evidence:[{kind:'text',excerpt:line.slice(0,500),page:page.page}]});
 }
 return new Set(matches.map(m=>m.value)).size===1?matches[0]:null;
}
/**
 * @param {any} proposal
 * @param {{transcript?: any, source?: any, resolvePlace?: (city:string)=>Promise<string|null>,
 *   tripStops?: Array<{canonical_name?:string,label?:string,time_zone?:string}>}} [options]
 */
export async function itineraryPdfEnrichTimeZones(proposal,{transcript,source,resolvePlace,tripStops=[]}={}){
 if(!proposal||!Array.isArray(proposal.candidates)||typeof resolvePlace!=='function')return proposal;
 const {destination,hints,airportCodes}=itineraryPdfCityHints(transcript,source,proposal);
 const stops=verifiedStopZones(tripStops),declared=declaredItineraryZone(transcript);
 const explicitCities=proposal.candidates.map(item=>itemExplicitCity(item));
 const contexts=proposal.candidates.map(item=>itemStopContext(item,stops));
 const keys=[...new Set([destination,...hints,...explicitCities].filter(Boolean))].slice(0,8);
 const resolved=new Map(),airportCities=new Map();
 // Learn a city zone from an explicit airport code in this same document,
 // even when the resolver does not recognize the local city spelling.
 for(let i=0;i<hints.length;i++){
  const city=hints[i],code=airportCodes[i],zone=AIRPORT_ZONE[code];
  if(!city||!zone)continue;
  const key=normalizeCity(city),previous=airportCities.get(key);
  if(previous===undefined)airportCities.set(key,zone);
  else if(previous!==zone)airportCities.set(key,null); // conflicting evidence
 }
 for(const city of keys){
  try{
   const zone=await resolvePlace(city);
   if(typeof zone==='string'){
    new Intl.DateTimeFormat('en-US',{timeZone:zone});
    resolved.set(normalizeCity(city),zone);
   }
  }catch(_){}
 }
 const cityZone=city=>{
  if(!city)return null;
  const key=normalizeCity(city),provider=resolved.get(key),airport=airportCities.get(key);
  if(provider&&airport&&provider!==airport)return null;
  return provider||airport||null;
 };
 const fallback=cityZone(destination)||(stops.length===1?stops[0].zone:null);
 let count=0;
 const candidates=proposal.candidates.map((item,index)=>{
  if(item.fields.time_zone||!item.fields.start_local_time)return {
   source_order:item.source_order,classification_hint:item.classification_hint,
   fields:item.fields,warnings:item.warnings
  };
  const explicit=hints[index],code=airportCodes[index],place=explicitCities[index];
  const context=contexts[index];
  const direct=AIRPORT_ZONE[code]||null,named=cityZone(explicit)||cityZone(place)||null;
  const stopZone=context?.zone||null;
  const documentZone=!['flight','local_transport'].includes(item.classification_hint)?declared?.value:null;
  const conflicting=new Set([direct,named,stopZone,documentZone].filter(Boolean)).size>1;
  // In multi-stop trips no trip-wide timezone fallback is safe.
  const zone=conflicting?null:direct||named||stopZone||documentZone||
   (!explicit&&!place&&stops.length<=1?fallback:null);
  if(!zone)return {source_order:item.source_order,classification_hint:item.classification_hint,
   fields:item.fields,warnings:item.warnings};
  const city=explicit||place||context?.name||destination||code;
  const evidence=[{kind:'metadata',excerpt:
   'Zona IANA aplicada automàticament per ubicació verificada: '+city+
   (code?' (aeroport '+code+')':'')+'; fitxer '+String(source?.file_name||'').slice(0,200)}];
  // Verified geographic data is high confidence even though it is not a
  // literal field in the PDF. Evidence keeps that distinction transparent.
  const field=documentZone===zone?declared:{value:zone,confidence:'high',evidence};
  count++;
  return {source_order:item.source_order,classification_hint:item.classification_hint,
   fields:{...item.fields,time_zone:field},warnings:item.warnings};
 });
 if(!count)return proposal;
 return normalizeItineraryImportProposal({schema_version:1,source:proposal.source,
  candidates,warnings:proposal.warnings});
}
