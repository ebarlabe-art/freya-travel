// Ordered geography belongs to one existing activity; never creates agenda rows.
export const MAX_POINTS=12;
export const normalizePointName=value=>String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
 .replace(/centre historic|historic cent(?:er|re)/g,'centro storico').replace(/\b(?:basílica|basilique)\b/g,'basilica').replace(/[^a-z0-9]+/g,' ').replace(/\b(?:de|di|del|della|dell|la|le|il)\b/g,' ').replace(/\s+/g,' ').trim();
const anchor='(?:Piazza|Plaça|Plaza|Square|Fontana|Font|Fountain|Via|Viale|Carrer|Street|Museu|Museum|Museo|Catedral|Cathedral|Castell|Castle|Basílica|Basilica|Torre|Tower|Mercat|Market|Parc|Park|Palau|Palazzo|Finestrella|Archiginnasio|Teatro|Theatre|Theater|Quadrilatero|Due Torri|centre històric|centro storico|historic centre|B[oò]sc|Fageda)';
function extractLegacyActivityPoints(row){
 // Explicit addresses/venues take precedence over prose; never infer a restaurant from a meal.
 const address=String(row.address||'').trim();
 if(address)return [{id:'point-0',query:address,status:'pending',place:null}];
 const explicit=String(row.location_name||row.venue_name||'').trim();
 const raw=(row.resolved_location?String(row.title||''):explicit)||String(row.title||'');
 // Walks to a named natural landmark are visits too. Keep the distinctive
 // destination (not the generic word 'passeig') for safe geocoding.
 const walkingDestination=!explicit?raw.match(/^(?:passeig|caminada|excursió|ruta|visita)\s+(?:(?:a|al|a la|pel|per|per la|fins a|fins al|fins a la)\s+)?((?:bosc|fageda|parc|jardins|llac|estany|cascada|castell|església|monestir)\s+(?:de|del|dels|de la|d\u2019|d')\s*[\p{L}\p{M}\p{N}\s\u2019'-]+?)(?=\s*[,;.(]|$)/iu):null;
 if(walkingDestination)return [{id:'point-0',query:walkingDestination[1].trim(),status:'pending',place:null}];
 // A meal can also identify a town worth visiting. Extract only an explicit
 // settlement before a named establishment, never infer a restaurant from "dinar".
 // This remains a pending suggestion: no provider identity is assigned silently.
 const meal= !explicit?raw.match(/^(?:dinar|sopar|esmorzar|aperitiu|lunch|dinner|breakfast)\s+(?:a|al|a la|en)\s+(.+?)(?:\s+(?:a|al|a la|en)\s+((?:chez|restaurant|caf[eè]|bar|bistrot|bistro|taverna|hostal|hotel)\b.+))?$/iu):null;
 if(meal)return [...new Set([meal[1],meal[2]].filter(Boolean).map(x=>x.trim()))].map((query,i)=>({id:'point-'+i,query,status:'pending',place:null}));
 if(!raw||/^(?:sortida|arribada|trasllat|transfer|vol|flight|taxi|tren|metro|bus)\b/i.test(raw))return [];
 const parts=raw.split(new RegExp('\\s*[,;]\\s*|\\s+i\\s+(?=(?:visita\\s+a\\s+)?'+anchor+'\\b)|\\s+i\\s+(?=(?:dinar|sopar|esmorzar|aperitiu)\\b)','iu'));
 const names=parts.flatMap(part=>{
  const hit=part.match(new RegExp('(?<![\\p{L}\\p{N}])'+anchor+'(?=\\s|$|[,.;])(?:\\s+[\\p{L}’\'-]+)*','iu'));
  const leading=part.replace(/^(?:opcional:\s*)?(?:visita\s+(?:a|al|a la)\s+)?/i,'').trim();
  const named=hit&&leading.endsWith(hit[0])&&!/^(?:passeig|aperitiu|sopar|esmorzar|dinar|opcional)\b/i.test(leading)?leading:hit?.[0];
  let name=(named||(explicit?part:'')).replace(/\s+(?:amb|durant|segons|despres|després|abans)\b.*$/iu,'').trim().replace(/[.!:]$/,'');
  if(/^(?:dinar|sopar|esmorzar|aperitiu|lunch|dinner|breakfast)\b/i.test(name))name='';
  return name?[name]:[];
 });
 // A simple named visit outside the vocabulary is searched conservatively as a whole.
 if(!names.length&&!explicit){const simple=raw.replace(/^(?:opcional:\s*)?(?:visita\s+(?:a|al|a la)\s+)?/i,'').trim();if(simple&&/\p{L}/u.test(simple)&&!/\b(?:passeig|dinar|sopar|esmorzar|aperitiu|lunch|dinner|breakfast|free time|centre|zona)\b/i.test(simple)&&!/[,:;]/.test(simple))names.push(simple)}
 return [...new Map(names.map(name=>[normalizePointName(name),name])).values()].slice(0,MAX_POINTS).map((query,i)=>({id:'point-'+i,query,status:'pending',place:null}));
}
export function googleMapsUrl(text){
 if(typeof text!=='string'||text.length>500)return null;
 try{
  const url=new URL(text);
  if(url.protocol!=='https:'||url.username||url.password||url.port)return null;
  if(url.hostname==='maps.app.goo.gl'&&/^\/[a-z0-9_-]+$/i.test(url.pathname))return url;
  if(url.hostname==='goo.gl'&&/^\/maps\/[a-z0-9_-]+$/i.test(url.pathname))return url;
  if(['www.google.com','maps.google.com','google.com'].includes(url.hostname)&&
   (/^\/maps(?:\/|$)/.test(url.pathname)||(url.hostname==='maps.google.com'&&url.pathname==='/')))return url;
 }catch{}
 return null;
}
const point=query=>({id:'point-0',query,status:'pending',place:null});
const addressLabel=/^(?:adreça|dirección|address|adresse|indirizzo)\s*:\s*/iu;
const streetCue=/\b(?:rue|chaussée|avenue|boulevard|straat|steenweg|carrer|calle|via|viale|iela|street|road|avenida)\b|\p{L}+steenweg\b/iu;
const venueCue=/(?:^|\s|[’'])(hotel|hôtel|albergo|restaurant|restaurante|ristorante|parlament|parlement|parliament|parlamento|aeroport|aéroport|airport|aeropuerto|aeroporto)\b.+/iu;
const noteLines=row=>String(row.notes||'').split('\n').map(line=>line.trim()).filter(Boolean);
function explicitNotesVenue(lines){
 const venues=[...new Set(lines.map(line=>line.match(venueCue)?.[0]?.replace(/^[\s’']+/, '').trim()).filter(name=>name&&name.length<=200))];
 return venues.length===1?venues[0]:'';
}
const freeTimeTitle=title=>/^(?:temps lliure|free time|tiempo libre|temps libre|tempo libero)(?:\s|$)/iu.test(String(title||'').trim());
function primaryPostalEvidence(line){
 // An explicit second-language spelling with the same house number is not part of the primary street name.
 const alternative=line.match(/^(.*?)\s+\(([^()]*)\)\s*$/);
 if(alternative){
  const first=postalAddress(alternative[1]),second=postalAddress(alternative[2]);
  if(first&&second&&first.number===second.number)return alternative[1].trim();
 }
 return line;
}
function explicitNotesPlace(row){
 if(freeTimeTitle(row.title))return null;
 const lines=noteLines(row);
 const links=[...new Set(lines.flatMap(line=>line.match(/https:\/\/[^\s<>"']+/gi)||[]).map(value=>value.replace(/[.)]+$/,'')))].filter(googleMapsUrl);
 const addresses=[...new Set(lines.filter(line=>addressLabel.test(line)||streetCue.test(line))
  .map(line=>primaryPostalEvidence(line.replace(addressLabel,''))).filter(line=>line.length<=500&&postalAddress(line)))];
 if(addresses.length===1)return {query:addresses[0],address:true};
 if(links.length===1)return {query:links[0],address:false};
 const venue=explicitNotesVenue(lines);
 if(venue)return {query:venue,address:false};
 return null;
}
function focusedActivityVenue(title){
 const clause=String(title||'').split(/\.\s+|\s+\(|\s+per part de\b|\s+por parte de\b/iu)[0];
 if(/^(?:sortida|arribada|trasllat|transfer|vol|flight|taxi|tren|metro|bus)\b/i.test(clause))return '';
 const venue=clause.match(venueCue)?.[0]?.replace(/^[\s’']+/, '').trim();
 if(venue&&/\p{L}+\s+.+/u.test(venue))return venue;
 return '';
}
// Treat parenthetical translations as aliases and coordinated venues as
// separate visits. Never replace an unrelated explicit venue or address.
const visitPrefix=/^(?:(?:visita\s+)?(?:exterior|vista exterior|vista externa|esterno|extérieur|vue extérieure|outside|exterior view)\s+(?:de (?:la |l['’])?|del |della |dell['’]|du |des |of (?:the )?|the )?|visita (?:a la |al |alla )|visit (?:to )?(?:the )?|visite (?:de la |du ))/iu;
const venueType=/\b(?:gate|porta|puerta|porte|värav|vārti|casa|house|maison|jõuluturg|mercat|mercado|market|marché|mercato|plaça|plaza|place|piazza|square|palau|palacio|palace|palais|palazzo|museu|museo|museum|musée|castell|castillo|castle|château|castello|catedral|cathedral|cathédrale|cattedrale)(?=\s|$)/iu;
// Type cues describe places, not individual destinations. A cue can follow
// the proper name, as in many Germanic, Baltic and Slavic street names.
const featureType=/(?:^|\s)(?:ring|platz|laukums|park|parc|parco|parque|garden|jardí|jardín|jardin|giardino|edifici|edificio|building|centre|center|immeuble|bridge|pont|puente|ponte|tower|torre|church|kerk|kirche|església|iglesia|église|chiesa|basilica|basílica|temple|monument|galeria|galerie|galleria|gallery|biblioteca|library|theatre|teatro|teatre|palazzo|abbey|mosque|station|estació|gare)(?=\s|$)|\p{L}{3,}(?:platz|park|brücke|kirche|museum|torget)$/iu;
const urbanType=/(?:^|\s)(?:tänav|street|avenue|boulevard|road|lane|strada|via|vicolo|viale|rue|calle|carrer|avinguda|avenida|iela|gatvė|ulica|straat|straße|gasse|passeig|paseo|promenade|lungomare|quartier|barri|barrio|district|quartiere|neighbou?rhood|conjunt arquitectònic|conjunto arquitectónico|architectural (?:ensemble|complex)|ensemble architectural|complesso architettonico)(?=\s|$)|\p{L}{3,}(?:straße|strasse|straat|gasse|gatan|katu)$/iu;
export const urbanSubject=name=>urbanType.test(name)&&!/^(?:passeig|paseo|promenade)\s+(?:per|pel|pels|por|par|dans|à|a|al)\s/iu.test(name);
const featureName=name=>venueType.test(name)||featureType.test(name)||urbanSubject(name);
const observation=/\s*(?:\(|[,;·]\s*|\s+[–—-]\s+)(?:(?:tancat|tancada|cerrad[oa]|closed|fermée?|chius[oa]|obert[as]?|abiert[oa]|open|ouvert[e]?|apert[oa]|horari\w*|hours|orari\w*|horaires|entrada|tickets?|reserva|visita opcional|optional|opcional|facultatif|facoltativ[ao])(?=\s|[):.,]|$)|\d{1,2}[:h.]\d{2}).*$/iu;
const walkPrefix=/^(?:passejada (?:per|pel|per la)|paseo (?:por la|por el)|walk (?:along|down|on)(?: the)?|promenade (?:dans la|sur la|le long de la)|passeggiata (?:in|lungo la))\s+(?=(?:carrer|calle|rue|via|avenue|avinguda|avenida|viale)\s|.+\s(?:street|road|avenue|lane|boulevard)$)/iu;
const cleanVisit=value=>value.trim().replace(observation,'').replace(/^\d{1,2}[:h.]\d{2}(?:\s*[-–—]\s*\d{1,2}[:h.]\d{2})?\s*[-–—:]?\s*/u,'').replace(visitPrefix,'').replace(walkPrefix,'').trim();
const civicSquare=new Set(['placa l ajuntament','placa ajuntament','plaza ayuntamiento','town hall square','city hall square','place l hotel ville','place mairie','piazza municipio','piazza comune','ratslaukums','rathausplatz','praca municipio']);
const isCivicSquare=name=>civicSquare.has(normalizePointName(name));
function visitNames(row){
 const title=String(row.title||'').trim().replace(/[.!;]+$/,'');
 if(!title||freeTimeTitle(title)||/^(?:tren|train|flight|vol|transfer|trasllat|bus|taxi)\b/i.test(title))return null;
 const explicit=String(row.location_name||row.venue_name||'').trim();
 // A thematic heading is not a venue. Only strip it when each remaining
 // part independently passes the venue checks below.
 const subjects=title.replace(/^(?:barri|barrio|quartier|quartiere|district|neighbou?rhood|walk|passeig|paseo|promenade|passeggiata|ruta|route|tour|itinerari|itinerary|itinerario|itinéraire|architecture|arquitectura|architettura)\b[\p{L} ’'-]{0,55}:\s+/iu,'');
 const parts=subjects.split(/\s+(?:i|y|and|et|e|&)\s+|\s*;\s*/iu);
 if(parts.length>MAX_POINTS)return null;
 const names=[];
 let changed=subjects!==title,related=!explicit||samePointName(explicit,title);
 for(const part of parts){
  const clean=cleanVisit(part);
  const pair=clean.match(/^([^()]+?)\s*\(([\p{Lu}][\p{L}\p{M}’' -]{3,100})\)$/u);
  const label=pair?pair[1]:clean;
  if(!featureName(label)||label.length>200||/[,;:]/.test(label))return null;
  let name=label;
  if(pair){
   // A parenthesis can also contain an instruction, district or date.
   // Require a recognizable place type or an existing original-name alias.
   const alias=pair[2].trim();
   const known=landmarks.find(l=>samePointName(l.name,alias));
   const translated=known?.aliases.some(a=>samePointName(a,label)||samePointName(a,label+' '+known.city));
   if(!translated&&!sameGeographicName(label,alias,''))return null;
   name=alias;
  }
  if([part,clean,label,name].some(n=>samePointName(explicit,n)||samePointName(cleanVisit(explicit),n)))related=true;
  if(name!==part)changed=true;
  if(!names.some(n=>samePointName(n,name)))names.push(name);
 }
 return related&&(changed||parts.length>1)?names.map((query,i)=>({...point(query),id:'point-'+i})):null;
}
export function extractActivityPoints(row){
 if(row.address?.trim())return extractLegacyActivityPoints(row);
 const notes=explicitNotesPlace(row);
 if(notes&&(notes.address||googleMapsUrl(notes.query)))return [point(notes.query)];
 const visits=visitNames(row);
 if(visits)return visits;
 // A PDF glyph can terminate the inferred location mid-word. Only recover
 // from a known full title when the stored venue is precisely its broken prefix.
 const broken=String(row.title||'').trim().match(/^(.+?)(?:[■�]|«)/u);
 if(broken&&!freeTimeTitle(row.title)){
  const explicit=String(row.location_name||row.venue_name||'').trim();
  if((!explicit||broken[1].trim().endsWith(explicit))&&landmarks.some(l=>l.aliases.some(a=>landmarkKey(a)===landmarkKey(row.title))))
   return [point(row.title.trim())];
 }
 if(row.location_name?.trim()||row.venue_name?.trim())return extractLegacyActivityPoints(row);
 if(freeTimeTitle(row.title))return [];
 const legacy=extractLegacyActivityPoints(row);
 if(legacy.length>1)return legacy;
 const venue=focusedActivityVenue(row.title);
 return venue?[point(venue)]:legacy;
}
export function activityPointVenue(row){
 return row.location_name?.trim()||row.venue_name?.trim()||explicitNotesVenue(noteLines(row))||focusedActivityVenue(row.title);
}
export function activityPointAddress(row,query){
 const evidence=explicitNotesPlace(row);
 return !!row.address?.trim()||!!(evidence?.address&&evidence.query===query);
}
export function pointInput(row){return {title:row.title||'',location_name:row.location_name||row.venue_name||null,address:row.address||null,city:row.city||null}}
export function validPointPlace(p){
 return !!p&&p.provider==='geoapify'&&typeof p.provider_place_id==='string'&&p.provider_place_id.length>0&&p.provider_place_id.length<=500&&
 typeof p.canonical_name==='string'&&p.canonical_name.trim().length>0&&p.canonical_name.length<=200&&
 Number.isFinite(p.latitude)&&Math.abs(p.latitude)<=90&&Number.isFinite(p.longitude)&&Math.abs(p.longitude)<=180&&
 /^[A-Z]{2}$/.test(p.country_code||'')&&['exact_location','representative_point'].includes(p.coordinate_role)&&
 typeof p.attribution==='string'&&p.attribution.length>0&&p.attribution.length<=2000;
}
export function pointPlace(p){
 if(!validPointPlace(p))throw Error('La resposta no conté una ubicació verificable.');
 return Object.fromEntries(['canonical_name','provider','provider_place_id','country_code','locality','kind','latitude','longitude','coordinate_role','attribution','formatted_address'].map(k=>[k,p[k]??null]));
}
// Accept descriptive prefixes (Palazzo, Museum, etc.) without losing the unique
// identity. A query's distinctive name tokens must ALL occur in the provider name;
// "San Petronio" must never match "San Domenico" or "Santo Stefano".
const genericPointWords=new Set(['palazzo','palace','museo','museum','museu','teatro','theatre','theater','basilica','chiesa','church','cattedrale','cathedral','torre','tower','piazza','square','via','street','viale','carrer','fontana','fountain','the','of','and']);
export function matchingPointCandidate(query,place,context={}){
 if(!validPointPlace(place))return false;
 if(context.country_code&&place.country_code!==context.country_code)return false;
 if(context.city&&normalizePointName(place.locality)!==normalizePointName(context.city))return false;
 const wanted=normalizePointName(query),found=normalizePointName(place.canonical_name);
 if(!wanted||!found)return false;
 if(wanted===found)return true;
 const distinctive=wanted.split(' ').filter(token=>!genericPointWords.has(token)&&token.length>2);
 if(!distinctive.length)return false;
 const foundTokens=new Set(found.split(' '));
 return distinctive.every(token=>foundTokens.has(token));
}
// Exact semantic identity matters: San Domenico and Santo Stefano are NOT San Petronio.
// Normalize articles/accents but never erase the named person or monument.
export const samePointName=(wanted,found)=>!!normalizePointName(wanted)&&normalizePointName(wanted)===normalizePointName(found);
const nearSamePoint=(a,b,metres=120)=>{
 const north=(a.latitude-b.latitude)*111195;
 const east=(a.longitude-b.longitude)*111195*Math.cos((a.latitude+b.latitude)*Math.PI/360);
 return Number.isFinite(north)&&Number.isFinite(east)&&Math.hypot(north,east)<=metres;
};
export function autoPendingPoints(row){
 const saved=savedActivityPoints(row),original=extractActivityPoints(row);
 const snapshot=row.location_points,evidence=snapshot?.geographic_evidence||snapshot?.input?.geographic_evidence;
 // A changed explicit note can invalidate an automatically extracted point, never a manual choice.
 if(!saved&&evidence&&snapshot?.version===1&&Object.entries(pointInput(row)).every(([k,v])=>snapshot.input?.[k]===v)&&
  snapshot.points?.length===1&&snapshot.points[0].id==='point-0'&&snapshot.points[0].query===evidence&&
  original.length===1&&explicitNotesPlace(row)?.query===original[0].query)return original;
 // Only retry unchanged automatically extracted points, never a user-customized set.
 if(!saved?.length||!saved.some(p=>p.status==='pending'&&!p.place))return null;
 if(saved.length===original.length&&saved.every((p,i)=>p.id===original[i].id&&p.query===original[i].query))return saved;
 const legacy=extractLegacyActivityPoints(row);
 if(saved.length===1&&saved[0].id==='point-0'&&!saved[0].place&&saved[0].status==='pending'&&
    visitNames(row)&&(original.length>1&&samePointName(saved[0].query,original[0].query)||
     original.length===1&&saved[0].query===row.title&&cleanVisit(row.title)===original[0].query))return original;
 if(saved.every(p=>p.status==='pending'&&!p.place)&&saved.length===legacy.length&&
  saved.every((p,i)=>p.id===legacy[i].id&&p.query===legacy[i].query))return original;
 // A legacy auto-extracted compound name may have stored both named places as one
 // pending point. Only expand the untouched point-0 when the whole name is exactly
 // the original title or the conjunction of independently extracted named places.
 if(saved.length===1&&saved[0].id==='point-0'&&saved[0].status==='pending'&&!saved[0].place&&original.length>=2&&
    (saved[0].query===original.map(p=>p.query).join(' i ')||saved[0].query===row.title&&visitNames(row)))return original;
 return null;
}
// Geography supplies a formatted address and may give the building a venue
// name. Compare street, house number and postal evidence separately.
function streetAddress(value){
 const last=value.match(/^(.+?) (\d{1,5}[a-z]?)$/);
 const first=value.match(/^(\d{1,5}[a-z]?) (.+)$/);
 const identity=last?[last[1],last[2]]:first?[first[2],first[1]]:null;
 return identity&&/[a-z]/.test(identity[0])?{street:identity[0],number:identity[1]}:null;
}
function postalAddress(value){
 const parts=String(value||'').split(/[,;\n]/).map(normalizePointName).filter(Boolean);
 const zip=/^(?:[a-z]{2} )?(\d{4,5})(?: (.+))?$/;
 const postalAreas=parts.map(part=>part.match(zip)).filter(Boolean);
 if(new Set(postalAreas.map(area=>area[1])).size>1)return null;
 const postal=postalAreas[0];
 for(const [index,part] of parts.entries()){
  const inline=part.match(/^(.+?) ((?:[a-z]{2} )?\d{4,5}(?: .+)?)$/);
  const inlineAddress=inline&&streetAddress(inline[1]);
  const trailingLocality=postal&&part.match(/^(.+? \d{1,3}[a-z]?) ([a-z]+(?: [a-z]+)*)$/);
  const address=inlineAddress||streetAddress(part)||(trailingLocality&&streetAddress(trailingLocality[1]))||
   (/^\d{1,3}[a-z]?$/.test(part)&&(
    streetAddress((parts[index-1]||'')+' '+part)||streetAddress(part+' '+(parts[index+1]||''))));
  if(address){
   const inlinePostal=inlineAddress?inline[2].match(zip):null;
   if(postal&&inlinePostal&&postal[1]!==inlinePostal[1])return null;
   const postalArea=postal||inlinePostal;
   return {...address,postcode:postalArea?.[1],locality:postalArea?.[2]};
  }
 }
 return null;
}
export function hasSelfContainedPostalAddress(value){
 return !!postalAddress(value)?.locality;
}
// GC-01: aliases are search evidence, never coordinates or provider IDs.
// A day trip can be outside the overnight city. Require independent locality,
// country and canonical-name agreement before accepting an exact provider hit.
const landmarks=[
 {name:'Rīgas Centrāltirgus',city:'Riga',areas:['riga'],article:'Riga_Central_Market',
  aliases:['rigas centraltirgus','riga central market','mercat central riga','mercado central riga','marche central riga','mercato centrale riga'],
  intro:'El Mercat Central de Riga va obrir el 1930. Els pavellons incorporen estructures de grans hangars de dirigibles i formen part del paisatge comercial de la ciutat.'},
 {name:'Melngalvju nams',city:'Riga',areas:['riga','vecriga'],article:'House_of_the_Blackheads_(Riga)',
  aliases:['melngalvju nams','casa dels caps negres','casa los cabezas negras','house of the blackheads','maison des tetes noires','casa delle teste nere'],
  intro:'La Casa dels Caps Negres era un lloc de trobada de mercaders a Riga. La façana actual és una reconstrucció de la que es va perdre durant la Segona Guerra Mundial.'},
 {name:'Brīvības piemineklis',city:'Riga',areas:['riga'],article:'Freedom_Monument',
  aliases:['brivibas piemineklis','monument a llibertat','monumento a libertad','freedom monument','monument a liberte','monumento alla liberta'],
  intro:'Inaugurat el 1935, el Monument a la Llibertat commemora la independència de Letònia. Les tres estrelles que sosté la figura femenina simbolitzen les regions històriques.'},
 {name:'Turaidas pils',city:'Sigulda',areas:['sigulda','turaida','krimulda','siguldas novads'],
  article:'Turaida_Castle',aliases:['castell turaida','castillo turaida','castello turaida','chateau turaida','turaida castle','turaida medieval castle','turaidas pils','turaidas viduslaiku pils','castell medieval turaida','castell turadia','castell turaid■','castell turaidia','castell turaiada','castell tura■da','castell turaida sigulda','turaida pils'],
  intro:'El castell de Turaida domina la vall del Gauja. La construcció de la fortalesa de maó va començar el 1214 per iniciativa del bisbe Albert de Riga. La torre principal permet entendre la funció defensiva del conjunt.'},
 {name:'Rīgas Doms',city:'Riga',areas:['riga','vecriga'],
  article:'Riga_Cathedral',aliases:['catedral riga','cathedral riga','riga cathedral','riga dome cathedral','riga dom cathedral','cathedrale riga','cattedrale riga','rigas doms','riga doms','catedarl riga','catedral r■ga','r■gas doms','catedral riga doms','rigaer dom'],
  intro:'La catedral de Riga es va començar a construir el 1211. Les ampliacions successives hi han deixat elements romànics, gòtics i barrocs. A l’interior destaca el gran orgue de finals del segle XIX.'}
];
const landmarkKey=value=>normalizePointName(String(value||'').replace(/RÄ«ga/gi,'Rīga').replace(/[■�]/gu,'X')).replace(/^(?:visita (?:a |al |alla )?|visit (?:to )?(?:the )?|visite (?:a )?)/,'');
export function culturalLandmark(query,context){
 const key=landmarkKey(query);
 if(!key||context?.country_code&&context.country_code!=='LV')return null;
 const match=landmarks.find(entry=>entry.aliases.some(alias=>landmarkKey(alias)===key));
 if(!match)return null;
 const city=normalizePointName(context?.canonical_name);
 if(city&&!match.areas.includes(city)&&!(city==='riga'&&context.country_code==='LV'))return null;
 if(!city&&context?.country_code!=='LV')return null;
 if(!city&&match.city==='Riga'&&!/rig/.test(key))return null;
 if(context?.time_zone&&context.time_zone!=='Europe/Riga')return null;
 return match;
}
function landmarkHit(entry,place){
 return place.country_code==='LV'&&place.coordinate_role==='exact_location'&&
  entry.areas.includes(normalizePointName(place.locality))&&
  (!place.timezone||place.timezone_status!=='verified'||place.timezone==='Europe/Riga')&&
  culturalLandmark(place.canonical_name,{country_code:'LV',canonical_name:entry.city})===entry;
}
const geographicTerms={
 parc:'park',parco:'park',parque:'park',jardi:'garden',jardin:'garden',giardino:'garden',
 barri:'district',barrio:'district',quartier:'district',quartiere:'district',neighborhood:'district',neighbourhood:'district',
 pont:'bridge',ponte:'bridge',puente:'bridge',edifici:'building',edificio:'building',immeuble:'building',
 arte:'art',arts:'art',
 casa:'house',maison:'house',
 esglesia:'church',iglesia:'church',eglise:'church',chiesa:'church',baznica:'church',
 palau:'palace',palacio:'palace',palais:'palace',palazzo:'palace',
 centrale:'central',torre:'tower',tour:'tower',tornis:'tower',mercat:'market',mercado:'market',marche:'market',mercato:'market',tirgus:'market',
 castell:'castle',castello:'castle',castillo:'castle',chateau:'castle',pils:'castle',
 parlament:'parliament',parlement:'parliament',parlamento:'parliament',
 europeen:'european',europeu:'european',europeo:'european',
 catedral:'cathedral',cathedrale:'cathedral',cattedrale:'cathedral',doms:'cathedral',doma:'cathedral',
 aeroport:'airport',aeropuerto:'airport',aeroporto:'airport',
 museu:'museum',museo:'museum',musee:'museum',nacional:'national',nazionale:'national',
 porta:'gate',puerta:'gate',porte:'gate',varav:'gate',varti:'gate',tor:'gate',
 nadal:'christmas',navidad:'christmas',noel:'christmas',natale:'christmas',jouluturg:'christmas market',
 gatve:'street',ulica:'street',vartai:'gate',brama:'gate',tanav:'street',iela:'street',carrer:'street',calle:'street',rue:'street',via:'street',straat:'street',
 avinguda:'avenue',avenida:'avenue',viale:'avenue',passeig:'promenade',paseo:'promenade',
 barri:'district',barrio:'district',quartier:'district',quartiere:'district',
 restaurante:'restaurant',ristorante:'restaurant',albergo:'hotel'
};
export function sameGeographicName(wanted,found,city){
 if(samePointName(wanted,found)||isCivicSquare(wanted)&&isCivicSquare(found))return true;
 const locality=normalizePointName(city);
 const key=value=>{
  const normalized=normalizePointName(value).replace(/\bjouluturg\b/g,'christmas market');
  // Lettered streets (D Street, L Street) must remain distinct.
  const comparable=/\b(?:museum|museu|museo|musee|park|parc|parque|parco)\b/.test(normalized)?
   normalized.replace(/\b(?:l|d|of|the|des|du)\b/g,' '):normalized;
  const tokens=comparable.split(' ').map(token=>
   locality&&(token===locality+'s'||normalizePointName(value).endsWith(' jouluturg')&&token===locality+'a')?locality:geographicTerms[token]||token).filter(Boolean);
  const name=tokens.filter(token=>!['hotel','restaurant'].includes(token));
  return (name.length>=2?name:tokens).sort().join(' ');
 };
 const needle=key(wanted);
 return needle.length>0&&needle===key(found);
}
const areaKinds={park:'park',parc:'park',parco:'park',parque:'park',barri:'district',barrio:'district',neighborhood:'district',quartier:'district',quartiere:'district',district:'district'};
function areaQuery(query){
 const [prefix,...words]=normalizePointName(query).split(' ');
 if(!Object.hasOwn(areaKinds,prefix))return '';
 const name=words.filter(w=>!['l','d','du','des','of','the'].includes(w)).join(' ');
 return name.length>=4?name:'';
}
function areaMatch(query,p){
 const name=areaQuery(query);
 if(!name||!samePointName(name,p.canonical_name))return false;
 return areaKinds[normalizePointName(query).split(' ')[0]]==='park'?['park','national_park','nature_reserve'].includes(p.kind):['district','suburb','quarter','neighbourhood','neighborhood'].includes(p.kind);
}
const genericLandmarks=new Set(['parliament','cathedral','airport','museum','castle','church','palace','market','tower','gate','street']);
export function alternativeGeographicQuery(query){
 const street=String(query).match(/^(?:carrer|calle|rue|via)\s+(.+)$/iu);
 if(street)return street[1]+' Street';
 if(areaQuery(query))return query.replace(/^(?:\S+)\s+(?:(?:de|del|della|of|the|du|des|la|le)\s+|[dl]['’])*/iu,'').trim();
 if(isCivicSquare(query)&&!samePointName(query,'Town Hall Square'))return 'Town Hall Square';
 const parts=normalizePointName(query).split(' ');
 if(['placa','plaza','piazza','square','place'].includes(parts[0])&&parts.slice(1).join(' ').length>=5)return parts.slice(1).join(' ');
 const [type,...rest]=parts.filter(t=>!['l','d','of','the','du','des'].includes(t)).map(token=>geographicTerms[token]||token);
 if(type==='market'&&rest[0]==='christmas')return [...rest.slice(1),'christmas','market'].join(' ');
 if(parts[0]===type||!genericLandmarks.has(type)||!rest.length)return '';
 return [...rest,type].join(' ');
}
// Translate feature types only. Preserve the distinctive name and never
// substitute a nearby building for a street.
export function localFeatureQuery(query,country){
 const suffixes={EE:['tänav','värav'],LV:['iela','vārti'],LT:['gatvė','vartai'],PL:['ulica','brama']};
 const suffix=suffixes[country];
 if(!suffix)return '';
 const parts=query.trim().split(/\s+/);
 const type=geographicTerms[normalizePointName(parts[0])]||normalizePointName(parts[0]);
 if(!['street','gate'].includes(type)||parts.length<2)return '';
 const stem=parts.slice(1).join(' ').replace(/^(?:de|del|di|of)\s+/iu,'');
 return stem+' '+suffix[type==='street'?0:1];
}
function placeInContext(place,context){
 if(!context?.canonical_name)return false;
 if(context.time_zone&&place.timezone_status==='verified'&&place.timezone!==context.time_zone)return false;
 if(samePointName(place.locality,context.canonical_name))return true;
 // The provider must independently supply the enclosing administration.
 // Strip only administrative qualifiers, then require the full area name.
 if(!context.country_code||place.country_code!==context.country_code||place.coordinate_role!=='exact_location')return false;
 const area=normalizePointName(place.administrative_area).replace(/\b(?:capital|regio|region|regionale|metropole|metropolitan|metropolitana|district|county|province|provincia|gewest|hoofdstedelijk)\b/g,' ').replace(/\s+/g,' ').trim();
 return samePointName(area,context.canonical_name);
}
// A provider can publish two official street names separated by a spaced dash.
// Preserve full alias identity and the house number; ignore only spacing/accents,
// not missing or substituted words. Never fuzzy-match a different street.
function postalStreetMatches(wanted,candidate,raw){
 if(!candidate||candidate.number!==wanted.number)return false;
 const compact=value=>String(value||'').replace(/\s+/g,'');
 if(compact(candidate.street)===compact(wanted.street))return true;
 return String(raw||'').split(/[,;\n]/).some(part=>{
  const complete=streetAddress(normalizePointName(part));
  if(!complete||complete.number!==candidate.number||complete.street!==candidate.street)return false;
  const aliases=part.split(/\s+[-–—/]\s+/);
  return aliases.length>1&&aliases.some(alias=>{
   const normalized=normalizePointName(alias);
   const withoutNumber=normalized.replace(/^\d{1,5}[a-z]?\s+|\s+\d{1,5}[a-z]?$/g,'');
   return compact(withoutNumber)===compact(wanted.street);
  });
 });
}
function matchesPostalAddress(address,place,context,venue){
 if(place.coordinate_role!=='exact_location')return false;
 const formatted=postalAddress(place.formatted_address);
 const label=postalAddress(place.canonical_name);
 const samePortal=candidate=>candidate?.number===address.number;
 const matching=postalStreetMatches(address,formatted,place.formatted_address)||postalStreetMatches(address,label,place.canonical_name)||
  !!(context?.country_code&&address.postcode&&samePortal(formatted)&&
   sameGeographicName(venue,place.canonical_name,context.canonical_name));
 if(!matching||(address.postcode&&address.postcode!==(formatted?.postcode||label?.postcode)))return false;
 const sameCity=[context?.canonical_name,address.locality].some(city=>samePointName(city,place.locality));
 // A verified country and matching postcode identify the same postal area
 // even when the provider uses a different language for the municipality.
 return sameCity||placeInContext(place,context)||!!(context?.country_code&&address.postcode);
}
export function chooseAutomaticPoint(query,options,context,{address=false,venue=''}={}){
 if(context?.country_code&&!/^[A-Z]{2}$/.test(context.country_code))return null;
 const postal=address?postalAddress(query):null;
 const landmark=!address&&culturalLandmark(query,context);
 if(!postal&&!landmark&&!context?.canonical_name)return null;
 const candidates=options.filter(validPointPlace).filter(p=>(!context?.country_code||p.country_code===context.country_code)&&
  (landmark?landmarkHit(landmark,p):
   googleMapsUrl(query)?p.coordinate_role==='exact_location'&&p.map_reference===query&&!!context?.country_code&&placeInContext(p,context):
   postal?matchesPostalAddress(postal,p,context,venue):
   placeInContext(p,context)&&(!isCivicSquare(query)||['street','square'].includes(p.kind)||p.coordinate_role==='exact_location')&&(areaMatch(query,p)||sameGeographicName(query,p.canonical_name,context.canonical_name)||
    (['street','square'].includes(p.kind)&&/^(?:placa|plaza|piazza|square|place) /.test(normalizePointName(query))&&samePointName(normalizePointName(query).replace(/^[^ ]+ /,''),p.canonical_name)))));
 if(!candidates.length)return null;
 const unique=[...new Map(candidates.map(p=>[p.provider_place_id,p])).values()];
 // Genuine distant homonyms remain ambiguous; multiple records of the same nearby landmark do not.
 if(!unique.every(p=>p.country_code===unique[0].country_code&&nearSamePoint(p,unique[0])))return null;
 const exact=unique.filter(p=>p.coordinate_role==='exact_location');
 // Outside known trip stops require an explicit matching city and an exact place.
 // Never derive a country from the first result or accept distant homonyms.
 if(!context?.country_code&&!exact.length)return null;
 const allowed=exact.length?exact:unique.filter(p=>(['street','suburb','district','neighbourhood','quarter','city_block','square','natural.forest','forest','park','nature_reserve','national_park'].includes(p.kind)||(['city','town','village','hamlet'].includes(p.kind)&&samePointName(p.canonical_name,context.canonical_name))));
 if(!allowed.length)return null;
 return pointPlace(allowed[0]);
}
export function pointSnapshot(row,points,{automatic=false}={}){
 if(!Array.isArray(points)||points.length>MAX_POINTS||new Set(points.map(p=>p.id)).size!==points.length)throw Error('Llista de punts no vàlida.');
 const evidence=explicitNotesPlace(row)?.query;
 const usesNotes=automatic&&evidence&&points.some(p=>p.query===evidence)&&!extractLegacyActivityPoints(row).some(p=>p.query===evidence);
 // Keep input identical to the PostgreSQL v1 fingerprint; evidence is optional snapshot metadata.
 return {version:1,input:pointInput(row),...(usesNotes?{geographic_evidence:evidence}:{}),points:points.map(p=>{
  if(typeof p.id!=='string'||!p.id||p.id.length>100||typeof p.query!=='string'||!p.query.trim()||p.query.length>500)throw Error('Cal un nom de lloc.');
  return {id:p.id,query:p.query.trim(),status:p.place?(p.place.coordinate_role==='exact_location'?'resolved':'approximate'):'pending',place:p.place?pointPlace(p.place):null};
 })};
}
export function savedActivityPoints(row){
 const s=row.location_points;
 const evidence=s?.geographic_evidence||s?.input?.geographic_evidence;
 if(Object.hasOwn(row,'notes')&&evidence&&evidence!==explicitNotesPlace(row)?.query)return null;
 return s?.version===1&&Object.entries(pointInput(row)).every(([k,v])=>s.input?.[k]===v)&&Array.isArray(s.points)?s.points:null;
}
// A confirmed legacy choice and ordered points share one read contract.
// Empty ordered points are an explicit removal; never resurrect a legacy location.
export function confirmedLegacyPlace(row){
 const s=row.resolved_location,p=s?.place;
 return validPointPlace(p)&&Object.entries(pointInput(row)).every(([k,v])=>(s[k]??null)===v)?p:null;
}
export function activityGeographicPoints(row){
 const points=savedActivityPoints(row);
 if(points?.length===0||points?.some(p=>p.status!=='pending'&&validPointPlace(p.place)))return points;
 const legacy=confirmedLegacyPlace(row);
 return legacy?[{id:'legacy-location',query:legacy.canonical_name,status:legacy.coordinate_role==='exact_location'?'resolved':'approximate',place:pointPlace(legacy)}]:points;
}
export function samePointSnapshot(a,b){
 const canonical=v=>v===null||typeof v!=='object'?JSON.stringify(v):Array.isArray(v)?'['+v.map(canonical).join(',')+']':'{'+Object.keys(v).sort().map(k=>JSON.stringify(k)+':'+canonical(v[k])).join(',')+'}';
 return !!a&&!!b&&canonical(a)===canonical(b);
}
export function pointMapUrl(place){return validPointPlace(place)?'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(place.latitude+','+place.longitude):null}
// London-style navigation uses the evidence the traveller already supplied, even
// when coordinate verification is unavailable. A map search is NOT a verified point.
export function activityNavigationUrl(row,context){
 if(savedActivityPoints(row)?.length===0)return null;
 const verified=pointMapUrl(activityGeographicPoints(row)?.[0]?.place);if(verified)return verified;
 const evidence=explicitNotesPlace(row);
 if(!row.address&&evidence&&googleMapsUrl(evidence.query))return evidence.query;
 const query=row.address|| (evidence?.address?evidence.query:null) || row.location_name||row.venue_name||null;
 if(!query)return null;
 const city=row.city||context?.canonical_name;
 const text=query+(city&&!postalAddress(query)?.locality&&!(' '+normalizePointName(query)+' ').includes(' '+normalizePointName(city)+' ')?', '+city:'');
 return 'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(text);
}
const POINT_LIMIT=30,DAY_MS=86400000;
export class ActivityPointQueue{
 constructor(search,{timeoutMs=20000,now=Date.now}={}){
  this.search=search;this.timeoutMs=timeoutMs;this.now=now;this.cache=new Map();
  this.failures=new Map();this.pauseUntil=0;this.rateUntil=0;this.renew();
 }
 renew(){
  const day=Math.floor(this.now()/DAY_MS);
  if(day!==this.day){this.day=day;this.count=0;this.automatic=0}
  return day;
 }
 get blocked(){return this.now()<this.pauseUntil}
 // Reserve enough for one full ordered activity. All misses share the same ceiling.
 get automaticFull(){this.renew();return this.automatic>=POINT_LIMIT-MAX_POINTS||this.count>=POINT_LIMIT}
 async manual(query,context){
  // Only reuse a contextual hit when it passes the same geographic checks.
  // Otherwise the human picker must still allow cross-border excursions.
  if(context?.canonical_name){
   const options=await this.find(query,context,{cachedOnly:true});
   if(options&&chooseAutomaticPoint(query,options,context))return options;
  }
  return this.find(query,null,{manual:true});
 }
 async find(query,context,{manual=false,cachedOnly=false}={}){
  const landmark=culturalLandmark(query,context);
  if(landmark){query=landmark.name;context={...context,canonical_name:landmark.city,country_code:'LV'}}
  const city=context?.canonical_name;
  if(googleMapsUrl(query)&&!context?.country_code)return [];
  const text=query+(city&&!googleMapsUrl(query)&&!postalAddress(query)?.locality&&!(' '+normalizePointName(query)+' ').includes(' '+normalizePointName(city)+' ')?', '+city:'');
  const normalized=value=>googleMapsUrl(value)?value:value.normalize('NFC').trim().replace(/\s+/g,' ').toLocaleLowerCase();
  const key=JSON.stringify([normalized(text),context?.country_code]);
  const now=this.now(),entry=this.cache.get(key);
  if(entry&&entry.until>now)return entry.promise;
  if(!manual&&!cachedOnly&&city){
   // A previous global picker search may already identify this exact destination.
   const global=this.cache.get(JSON.stringify([normalized(query),null]));
   if(global?.options&&global.until>now&&chooseAutomaticPoint(query,global.options,context))return global.options;
  }
  this.cache.delete(key);
  if(cachedOnly)return null;
  this.renew();
  if(this.count>=POINT_LIMIT)throw Error('Límit de 30 consultes assolit. Torna a prémer «Cerca aquest punt» després de les 00:00 UTC. El punt continua pendent.');
  if(!manual&&this.automaticFull)throw Error('Cerca automàtica en pausa. Pots cercar el punt manualment.');
  if(now<this.rateUntil||now<this.failures.get(key)||!manual&&this.blocked)throw Error('Cerca temporalment en pausa. Torna-ho a provar més tard.');
  this.count++;if(!manual)this.automatic++;
  let timer;
  const promise=Promise.race([Promise.resolve().then(()=>this.search(text,context?.country_code)),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('El servei de llocs no respon. Torna-ho a provar més tard.')),this.timeoutMs)})]).then(options=>options.filter(validPointPlace)).finally(()=>clearTimeout(timer));
  const pending={promise,until:Infinity};
  this.cache.set(key,pending);
  try{
   const options=await promise;
   this.failures.delete(key);pending.options=options;
   pending.until=this.now()+(options.length?DAY_MS:300000);
   return options;
  }catch(e){
   this.cache.delete(key);
   const until=this.now()+(e.retryAfter||60)*1000;
   this.failures.set(key,until);
   this.pauseUntil=Math.max(this.pauseUntil,until);
   if(e.rateLimited)this.rateUntil=Math.max(this.rateUntil,until);
   throw e;
  }
 }
}

export function guidePointQueries(row){
 if(!row||row.status==='cancelled'||row.reservation_status==='cancelled'||confirmedLegacyPlace(row))return [];
 const points=row.location_points==null?extractActivityPoints(row):autoPendingPoints(row);
 return points||[];
}
export function publicVisitName(row,query){
 // Only derived venue names, never free notes, booking details or addresses.
 return !row.address&&!activityPointAddress(row,query)&&featureName(query)&&
  /^[\p{L}\p{M} ’'·-]{4,100}$/u.test(query)&&
  extractActivityPoints({title:row.title}).some(p=>samePointName(p.query,query));
}
export async function resolveGuidePoints(row,context,queue,current,identify){
 if(row.latitude!=null||row.longitude!=null||!context?.canonical_name)return null;
 const points=structuredClone(guidePointQueries(row));
 let changed=false,lookups=0;
 for(const p of points){
  if(p.place||!current())continue;
  const address=activityPointAddress(row,p.query);
  const identity={address,venue:activityPointVenue(row)};
  const options=[];
  let place=null;
  try{
   options.push(...await queue.find(p.query,context));
   if(!current())return null;
   place=chooseAutomaticPoint(p.query,options,context,identity);
   const alternate=!place&&!address&&!culturalLandmark(p.query,context)&&context.country_code&&(localFeatureQuery(p.query,context.country_code)||alternativeGeographicQuery(p.query));
   if(alternate){
    options.push(...await queue.find(alternate,context));
    if(!current())return null;
    place=chooseAutomaticPoint(p.query,options,context,identity);
   }
  }catch{ /* The geocoder can be unavailable independently of public reading. */ }
  if(!place&&current()&&identify&&context.country_code&&publicVisitName(row,p.query)&&lookups++<3){
   try{
    const article=await identify(p,context);
    if(!current())return null;
    if(article?.query===p.query&&article.aliases?.length){
     // An event's venue is a map destination, not an alias for the event.
     if(article.venue){
      const sites=await queue.find(article.venue,context);
      if(!current())return null;
      const venue=chooseAutomaticPoint(article.venue,sites,context);
      if(venue)article.venuePlace=venue;
      continue;
     }
     if(!samePointName(article.title,p.query))
      options.push(...await queue.find(article.title,context));
     if(!current())return null;
     // An alias can disambiguate a translation, never a conflicting locality.
     const matching=options.filter(hit=>article.aliases.some(alias=>samePointName(alias,hit.canonical_name))&&
      (!Number.isFinite(article.latitude)||!Number.isFinite(article.longitude)||
       nearSamePoint(hit,article,2000)));
     const candidates=matching.map(hit=>chooseAutomaticPoint(hit.canonical_name,matching,context)).filter(Boolean);
     if(candidates.length===matching.length&&new Set(candidates.map(x=>x.provider_place_id)).size===1)place=candidates[0];
    }
   }catch{ /* One unavailable source must not discard the other matches. */ }
  }
  if(place){p.place=place;changed=true}
 }
 return changed&&current()?pointSnapshot(row,points,{automatic:true}):null;
}
