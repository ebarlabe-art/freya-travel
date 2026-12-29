// Map only known validator errors to safe diagnostics. Never log model output or source text.
function validationReason(error){
 const reasons=new Map([
  ['La cita no correspon a la font.','quote_not_in_source'],
  ['Falten les fonts de la secció.','missing_evidence'],
  ['Proposta cultural incompleta.','incomplete_sections'],
  ['Secció cultural no vàlida.','invalid_section'],
  ['Font cultural no vàlida.','invalid_source'],
  ['Cita no vàlida.','invalid_citation'],
  ['Fitxa cultural no vàlida.','invalid_document'],
  ['Camps culturals no vàlids.','invalid_fields'],
  ['La font no correspon exactament al lloc.','identity_mismatch'],
  ['El text no és una transcripció de la font.','source_text_mismatch']
 ]);
 return reasons.get(error?.message)||'other';
}
import {culturalPlaces,guidePlaceKey,guideProposal,sourceMatchesPlace,culturalName,urbanPlace,contextualSource} from '../../../domain/cultural-guide.mjs';
import {localFeatureQuery,urbanSubject,guidePointQueries,publicVisitName,alternativeGeographicQuery,normalizePointName} from '../../../domain/itinerary-place-points.mjs';
// A verified public reading is not a map binding. Never fabricate coordinates
// or a provider ID, and never send the stored title, notes or address wholesale.
function readingExcerpt(query,text){
 if(!urbanSubject(query)||text.length<=900)return text.slice(0,900);
 // English plain-text Wikipedia extracts. Retain verbatim passages beyond the lead.
 const sections=[...text.matchAll(/^(?:History|Architecture|Architectural history|Urban development)\s*\n([^\n]+)/gim)];
 if(!sections.length)return text.slice(0,900);
 return [text.split('\n')[0],...sections.slice(0,2).map(m=>m[1])]
  .map(part=>part.length<=295?part:part.slice(0,294).replace(/\s+\S*$/,'')+'…').join(' … ');
}
function nativeLanguage(country){
 if(!/^[A-Z]{2}$/.test(country))return null;
 const language=new Intl.Locale('und-'+country).maximize().language;
 return ['ca','it','fr','es','et','lv','de','pt','nl','pl'].includes(language)?language:null;
}
function sourceQuery(place,language){
 const name=place.canonical_name;
 const translated=language==='en'?alternativeGeographicQuery(name):
  language===nativeLanguage(place.country_code)?localFeatureQuery(name,place.country_code):'';
 return translated||urbanPlace(place)?{...place,canonical_name:translated||name,contextCity:place.locality}:place;
}
function publicReading(query,article,language){
 const venue=article.venue||article.extract.slice(0,750).match(/\b(?:held(?: annually)?|takes place|located) (?:in|on|at) (?:the )?([\p{Lu}][\p{L}’' -]{1,60} (?:Square|Plaza|Park))\b/u)?.[1];
 return {query,language,title:article.title,latitude:article.latitude,longitude:article.longitude,pageid:article.pageid,revision:article.revision,
  excerpt:readingExcerpt(query,article.extract),...(venue&&/\b(?:market|festival|fair|mercat|mercado|mercato|marché)\s/iu.test(query+' ')?{venue}:{}),
  aliases:[...new Set([article.title,...article.names])].filter(name=>name&&name.length<=120).slice(0,24)};
}
async function identifyReading(query,city,country,search,readArticle){
 const normalized=alternativeGeographicQuery(query)||query;
 const key=normalizePointName(normalized);
 if(key.length<4||/^(park|museum|square|street|market|palace|castle|church|cathedral|district|gate)$/.test(key))return null;
 const place={canonical_name:query,locality:city,country_code:country};
 for(const language of ['en',nativeLanguage(country)].filter(Boolean)){
  const term=sourceQuery(place,language).canonical_name;
  const results=await search({canonical_name:term,contextCity:city},language);
  const candidates=await Promise.all(results.slice(0,3).map(async candidate=>{
   try{return await readArticle(language,candidate.pageid,undefined,country)}
   catch(e){if(e?.message==='source_unsuitable')return null;throw e}
  }));
  const hits=candidates.filter(article=>{
   if(!article||!article.names?.length||!article.extract)return false;
   if(language==='en'&&/^(park|parc|parque|parco)\s/i.test(query)&&!/\b(park|garden|green space)\b/i.test(article.extract.slice(0,750)))return false;
   return contextualSource(place,article)||contextualSource({...place,canonical_name:normalized},article);
  });
  if(hits.length>1)return null;
  if(hits.length===1)return publicReading(query,hits[0],language);
 }
 return null;
}

const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function createCulturalGuideHandler({authenticate,readItem,search,readArticle,generate,now=Date.now,diagnose=(_event)=>{}}){
 const counts=new Map(),headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization,apikey,content-type,x-client-info','Access-Control-Allow-Methods':'POST,OPTIONS','Content-Type':'application/json','Cache-Control':'no-store'};
 const reply=(v,status=200)=>new Response(JSON.stringify(v),{status,headers});
 return async request=>{
  if(request.method==='OPTIONS')return reply({});if(request.method!=='POST')return reply({error:'invalid_request'},405);
  let stage='authenticate',requestId=crypto.randomUUID();
  try{
   const auth=request.headers.get('authorization'),user=await authenticate(auth);if(!user)return reply({error:'unauthorized'},401);
   const raw=await request.text();if(raw.length>2000)return reply({error:'invalid_request'},400);
   let data;try{data=JSON.parse(raw)}catch{return reply({error:'invalid_request'},400)}
   if(!data||Object.keys(data).some(k=>!['action','trip_id','source_type','source_id','place_key','language','pageid'].includes(k)&&!(data.action==='identify'&&['city','country'].includes(k)))||!uuid.test(data.trip_id)||!uuid.test(data.source_id)||!['manual','activity'].includes(data.source_type)||!['search','propose','prepare','identify'].includes(data.action)||!['ca','it','en','fr'].includes(data.language)||typeof data.place_key!=='string'||data.place_key.length>600||data.action==='propose'&&(!Number.isSafeInteger(data.pageid)||data.pageid<1))return reply({error:'invalid_request'},400);
   // Read under the current caller's RLS; the client cannot supply a name, notes or documents.
   stage='read_visit';const row=await readItem(auth,data.trip_id,data.source_type,data.source_id);if(!row)return reply({error:'unavailable'},403);
   const place=culturalPlaces(row).find(p=>guidePlaceKey(p)===data.place_key);if(!place&&data.action!=='identify')return reply({error:'place_changed'},409);
   const day=new Date(now()).toISOString().slice(0,10),prior=counts.get(user),count=prior?.day===day?prior.count:0;
   if(count>=30)return reply({error:'rate_limited'},429);if(counts.size>500)for(const [k,v]of counts)if(v.day!==day)counts.delete(k);counts.set(user,{day,count:count+1});
   if(data.action==='identify'){
    const point=guidePointQueries(row).find(p=>p.id===data.place_key&&!p.place);
    if(!point||!publicVisitName(row,point.query)||typeof data.city!=='string'||!/^[\p{L}\p{M} .’'-]{2,90}$/u.test(data.city)||
     typeof data.country!=='string'||!/^[A-Z]{2}$/.test(data.country)||row.city&&normalizePointName(row.city)!==normalizePointName(data.city))
     return reply({error:'invalid_request'},400);
    stage='read_source';
    return reply({reading:await identifyReading(point.query,data.city,data.country,search,readArticle)});
   }
   stage='search';if(data.action==='search')return reply({candidates:(await search(sourceQuery(place,data.language),data.language)).slice(0,6).map(p=>({pageid:p.pageid,title:p.title,language:data.language}))});
   let article;
   if(data.action==='prepare'){
    const languages=[...new Set([data.language,place.country_code==='IT'?'it':place.country_code==='FR'?'fr':null,'en',nativeLanguage(place.country_code)].filter(Boolean))];
    for(const language of languages){
     stage='search';const candidates=await search(sourceQuery(place,language),language);
     const exact=candidates.filter(c=>culturalName(c.title)===culturalName(place.canonical_name));
     stage='read_source';const articles=await Promise.all((exact.length?exact:candidates).slice(0,6).map(async c=>{try{return await readArticle(language,c.pageid,undefined,place.country_code)}catch(e){if(e?.message==='source_unsuitable')return null;throw e}}));
     const matches=articles.filter(a=>sourceMatchesPlace(place,a));
     if(matches.length>1&&!['en','ca','it','fr'].includes(language))continue;
     if(matches.length>1)return reply({candidates:matches.map(a=>({pageid:a.pageid,title:a.title,language:a.language})),confirmation_required:true});
     if(matches.length===1){
      // The persisted guide contract accepts a limited set of Wikipedia editions.
      if(!['en','ca','it','fr'].includes(language))return reply({reading:publicReading(place.canonical_name,matches[0],language)});
      article=matches[0];break;
     }
    }
    if(!article){
     diagnose({event:'cultural_guide_failure',request_id:requestId,stage,code:'source_not_found'});
     return reply({error:'source_not_found',stage,request_id:requestId},422);
    }
   }else{stage='read_source';article=await readArticle(data.language,data.pageid,undefined,place.country_code)}
   if(!sourceMatchesPlace(place,article))return reply({error:'identity_mismatch'},422);
   stage='generate';
   // Only public content reaches the model; no trip/user IDs, source rows or files.
   const sections=await generate({place_name:place.canonical_name,source_title:article.title,source_text:article.extract.slice(0,18000),source_language:article.language});
   stage='validate';return reply({document:guideProposal(place,article,sections)});
  }catch(error){
   const timeout=['TimeoutError','AbortError'].includes(error?.name);
   const code=timeout?(stage==='generate'?'generation_timeout':'source_timeout'):stage==='validate'?'invalid_response':['not_configured','rate_limited','invalid_response','source_unavailable','source_unsuitable','provider_error'].includes(error?.message)?error.message:'provider_error';
   // No raw provider message, source text, JWT, user or visit identifiers in logs.
   diagnose({event:'cultural_guide_failure',request_id:requestId,stage,code,...(stage==='validate'?{validation_reason:validationReason(error)}:{}),...(Number.isInteger(error?.providerStatus)?{provider_status:error.providerStatus}:{})});
   return reply({error:code,stage,request_id:requestId},code==='rate_limited'?429:503);
  }
 };
}
