import {activityGeographicPoints,validPointPlace,normalizePointName,urbanSubject,sameGeographicName} from './itinerary-place-points.mjs';
export const GUIDE_SECTIONS={history:'Història',context:'Context',curiosities:'Curiositats',highlights:'Punts d’interès',practical:'Informació pràctica',suggestions:'Suggeriments de visita'};
export function culturalName(value){return normalizePointName(value).replace(/^(?:basilica|palazzo|palau|church|chiesa) /,'').trim()}
export function guidePlaceKey(p){if(!validPointPlace(p))throw Error('Cal una ubicació verificada.');return p.provider+':'+p.provider_place_id}
export function culturalPlaces(row){
 const candidates=(activityGeographicPoints(row)||[]).filter(p=>p.status!=='pending').map(p=>({place:p.place,confirmed:true}));
 const seen=new Set();return candidates.filter(({query,place,confirmed})=>{
  // A persisted, provider-verified legacy choice is an explicit location identity.
  // The activity title may describe lunch, a walk or a town, not the place name.
  // Ordered points with a saved provider identity are also confirmed. The query
  // is a search alias, not the cultural subject's name. Pending points stay out.
  if(!validPointPlace(place)||!['exact_location','representative_point'].includes(place.coordinate_role)||!confirmed)return false;
  const key=guidePlaceKey(place);if(seen.has(key))return false;seen.add(key);return true;
 }).map(({place})=>Object.fromEntries(['provider','provider_place_id','canonical_name','latitude','longitude','country_code','locality','kind','coordinate_role','attribution'].map(k=>[k,place[k]??null])));
}
export function urbanPlace(place){
 return ['street','district','quarter','suburb','neighbourhood','neighborhood','city_block'].includes(place.kind)||urbanSubject(place.canonical_name);
}
// A name alone never establishes the city. Require independent locality and
// country evidence from the article or structured Wikimedia statements.
export function contextualSource(place,source){
 const city=normalizePointName(place.locality);
 if(!city||!/^[A-Z]{2}$/.test(place.country_code)||!source?.extract||!source.names?.length)return false;
 const lead=' '+normalizePointName(source.extract.slice(0,750))+' ';
 const country=new Intl.DisplayNames(source.language||'en',{type:'region'}).of(place.country_code);
 if(source.countryCode&&source.countryCode!==place.country_code)return false;
 if(!source.countryCode&&!lead.includes(' '+normalizePointName(country)+' '))return false;
 if(!lead.includes(' '+city+' ')&&!source.localities?.some(n=>normalizePointName(n)===city)&&
    !normalizePointName(source.title).endsWith(' '+city))return false;
 return source.names.some(name=>{
  const n=normalizePointName(name);
  if(!n)return false;
  const base=n.endsWith(' '+city)?n.slice(0,-city.length-1):n;
  return sameGeographicName(place.canonical_name,n,city)||sameGeographicName(place.canonical_name,base,city);
 });
}
export function sourceMatchesPlace(place,source){
 if(!validPointPlace(place)||!Array.isArray(source?.names))return false;
 if(source.countryCode&&source.countryCode!==place.country_code)return false;
 const located=contextualSource(place,source);
 if(source.latitude==null&&source.longitude==null)return located;
 if(!located&&!source.names.some(name=>culturalName(name)===culturalName(place.canonical_name)||sameGeographicName(name,place.canonical_name,place.locality)))return false;
 if(!Number.isFinite(source.latitude)||!Number.isFinite(source.longitude))return false;
 const north=(place.latitude-source.latitude)*111195,east=(place.longitude-source.longitude)*111195*Math.cos(place.latitude*Math.PI/180);
 return Math.hypot(north,east)<2000;
}
export function emptyCulturalGuide(place){
 return {version:1,language:'ca',place_key:guidePlaceKey(place),sections:Object.fromEntries(Object.keys(GUIDE_SECTIONS).map(k=>[k,{text:'',origin:'user',evidence:[]}])),sources:[]};
}
export function validateCulturalGuide(value,placeKey){
 if(!value||value.version!==1||value.language!=='ca'||value.place_key!==placeKey||!value.sections||!Array.isArray(value.sources)||value.sources.length>8)throw Error('Fitxa cultural no vàlida.');
 if(Object.keys(value).some(k=>!['version','language','place_key','sections','sources'].includes(k))||Object.keys(value.sections).length!==6)throw Error('Camps culturals no vàlids.');
 const ids=new Set();for(const source of value.sources){
  if(!source||Object.keys(source).some(k=>!['id','title','excerpt','url','license'].includes(k))||typeof source.id!=='string'||source.id.length>120||ids.has(source.id)||typeof source.title!=='string'||source.title.length>300||typeof source.excerpt!=='string'||source.excerpt.length>18000||typeof source.url!=='string'||!/^https:\/\/(?:ca|it|en|fr)\.wikipedia\.org\/w\/index\.php\?oldid=\d+$/.test(source.url)||typeof source.license!=='string'||source.license.length>200)throw Error('Font cultural no vàlida.');ids.add(source.id);
 }
 for(const key of Object.keys(GUIDE_SECTIONS)){
  const section=value.sections[key];if(!section||typeof section.text!=='string'||section.text.length>4000||!['source','proposal','user'].includes(section.origin)||!Array.isArray(section.evidence)||section.evidence.length>8||Object.keys(section).some(k=>!['text','origin','evidence'].includes(k)))throw Error('Secció cultural no vàlida.');
  if(section.origin!=='user'&&section.text.trim()&&!section.evidence.length)throw Error('Falten les fonts de la secció.');
  for(const evidence of section.evidence){if(!evidence||Object.keys(evidence).some(k=>!['source_id','quote'].includes(k)))throw Error('Cita no vàlida.');const source=value.sources.find(s=>s.id===evidence.source_id);if(!source||typeof evidence.quote!=='string'||!evidence.quote.trim()||!source.excerpt.includes(evidence.quote))throw Error('La cita no correspon a la font.');if(section.origin==='source'&&section.text.trim()&&!source.excerpt.includes(section.text))throw Error('El text no és una transcripció de la font.');}
 }
 return structuredClone(value);
}
export function guideProposal(place,article,sections){
 if(!sourceMatchesPlace(place,article))throw Error('La font no correspon exactament al lloc.');
 const doc=emptyCulturalGuide(place),source={id:article.language+':'+article.pageid+':'+article.revision,title:article.title,url:`https://${article.language}.wikipedia.org/w/index.php?oldid=${article.revision}`,license:'Wikipedia · CC BY-SA 4.0 · consulta l’historial per als autors',excerpt:article.extract.slice(0,18000)};
 doc.sources=[source];for(const key of Object.keys(GUIDE_SECTIONS)){
  const section=sections[key];if(!section||typeof section.text!=='string'||typeof section.quote!=='string')throw Error('Proposta cultural incompleta.');
  const supported=section.text.trim()&&section.quote.trim()&&source.excerpt.includes(section.quote);
  // Discard unsupported sections, never retain prose with an invented or altered quote.
  doc.sections[key]=supported?{text:section.text,origin:'proposal',evidence:[{source_id:source.id,quote:section.quote}]}:{text:'',origin:'proposal',evidence:[]};
 }
 if(!Object.values(doc.sections).some(section=>section.text.trim()))throw Error('Proposta cultural sense cites verificables.');
 return validateCulturalGuide(doc,doc.place_key);
}
export function culturalNarration(document){
 validateCulturalGuide(document,document.place_key);
 return Object.entries(GUIDE_SECTIONS).flatMap(([k,label])=>document.sections[k].text.trim()?[label+'. '+document.sections[k].text]:[]).join('\n\n');
}
// Explicit editorial snapshot. No booking, itinerary notes, contacts or personal documents.
export function culturalTravelBookSnapshot(row){
 const document=validateCulturalGuide(row.document,row.place_key);
 return {kind:'cultural_guide',source_id:row.id,revision:row.revision,place_key:row.place_key,place_label:row.place.canonical_name,language:'ca',sections:document.sections,sources:document.sources};
}
