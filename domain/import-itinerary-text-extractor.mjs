import {normalizeItineraryImportProposal} from './import-itinerary-proposal.mjs';

// A2.6: deterministic text-to-proposal extractor, no storage or network access.
// Input pages must already contain extracted text with trustworthy page numbers.
const CALENDAR=/^(?:dia|día|day)\s*\d{1,3}\s*(?:[-:·.–—]\s*|\s+)?/i;
const WEEKDAYS=[
 'diumenge domingo sunday dimanche domenica','dilluns lunes monday lundi lunedì',
 'dimarts martes tuesday mardi martedì','dimecres miércoles miercoles wednesday mercredi mercoledì',
 'dijous jueves thursday jeudi giovedì','divendres viernes friday vendredi venerdì',
 'dissabte sábado sabado saturday samedi sabato'
].map(group=>group.split(' '));
const WEEKDAY=new RegExp('^('+WEEKDAYS.flat().join('|')+'),?\\s+','i');
const DAY_FIRST_WEEKDAY=new RegExp('^(\\d{1,2})\\s+('+WEEKDAYS.flat().join('|')+')$','i');
const DAY_NUMBER='(\\d{1,2})(?:er|[º°]|st|nd|rd|th)?';
const DATE_PREFIX=/^(\d{4}[-/.]\d{1,2}[-/.]\d{1,2}|\d{1,2}[-/.]\d{1,2}[-/.]\d{4})(?!\d)/;
const PARTIAL_DATE=/^\d{1,2}[/.]\d{1,2}(?![/.]\d)/;
const DAY_MONTH=new RegExp('^'+DAY_NUMBER+"\\s+(?:(?:de\\s+)|d['’])?([a-zà-ÿ]+)\\b",'i');
const MONTH_DAY=new RegExp('^([a-zà-ÿ]+)\\s+'+DAY_NUMBER+'(?![\\d.:/])','i');
const NAMED_YEAR=/^,?\s+(?:de\s+)?(\d{4})(?!\d)/i;
const PERIOD_JOIN='([-–—]|\\s+(?:al|a|to|au|i|y|and|et|e)\\s+)';
const LIST_JOIN=/^(?:i|y|and|et|e)$/i;
const SHARED_MONTH_PERIOD=new RegExp('(?:^|[\\s,])'+DAY_NUMBER+'\\s*'+PERIOD_JOIN+'\\s*'+DAY_NUMBER+"\\s+(?:(?:de\\s+)|d['’])?([a-zà-ÿ]+)\\s+(?:de\\s+)?((?:19|20)\\d{2})\\b",'i');
const MONTH_FIRST_PERIOD=new RegExp('(?:^|[\\s,])([a-zà-ÿ]+)\\s+'+DAY_NUMBER+'\\s*'+PERIOD_JOIN+'\\s*'+DAY_NUMBER+',?\\s+((?:19|20)\\d{2})\\b','i');
const TZ_RE=/(?:\bTZ\b|\btime\s*zone\b|\btimezone\b|\bzona\s+hor[aà]ria\b|\bhora\s+local\b|\blocal\s+time\b)\s*[:=]?\s*([A-Za-z_]+\/[A-Za-z_]+(?:\/[A-Za-z_]+)?)/i;
const TIME='((?:[01]?\\d|2[0-3])[:.h][0-5]\\d)';
const CLOCK=new RegExp('^'+TIME+'(?:\\s*h\\b)?(?:\\s*(?:-|–|—|a|to)\\s*'+TIME+'(?:\\s*h\\b)?)?\\s*(?:[-–—:·|｜]\\s*)?(.+)$','i');
const BULLET=/^(?:[-*•]\s+|\d{1,2}[.)]\s+)(.+)$/;
const DAYPART=/^(mat[ií]|morning|mañana|tarda|afternoon|vespre|evening|nit|night|migdia|mediod[ií]a)\s*[:–—-]\s*(.+)$/i;
const UNTYPED_DAYPART=/^(mat[ií]|morning|mañana|tarda|afternoon|vespre|evening|nit|night|migdia|mediod[ií]a)\s*,\s*(?:sense hora exacta|sin hora exacta|no exact time)\s*(?:[:–—-]\s*(.+))?$/i;
const TABLE_HEADER=/^(?:hora(?:ri)?|time|heure|orario)\s*(?:[|｜]\s*|\s+)(?:activitat|actividad|activity|activit[eé]|attivit[àa])$/i;
const NOTES_HEADING=/^(?:notes?|notas?|observacions?|observaciones?|remarques?|osservazioni)\s*(?::\s*$|(?:per a|para|on|for|pour|per)\s+[^.!?]+$)/i;
const APPROXIMATE_CLOCK=/\b(?:horaris? orientatius?|hores? orientatives?|horarios? orientativos?|horas? aproximadas?|approximate (?:times?|schedule)|horaires? indicatifs?|orari? indicativ[oi])\b/i;
const OPTIONAL_ACTIVITY=/\((?:activitat opcional|actividad opcional|optional activity|activit[eé] facultative|attivit[àa] facoltativa)\)\s*$/i;
const ADMIN=/^(?:(?:reserva|booking|reference|refer[eè]ncia|localitzador|confirmaci[oó]|tel[eè]fon|phone|contacte|total|preu|price|cost|notes?|document|passaport|passport|p[aà]gina|page)\s*[:#])/i;
const HEADER=/^(?:(?:itinerari|itinerary|programa|planning|pla de viatge|ruta|destinaci[oó])(?:\s+.{0,80})?)$/i;
const EXPLICIT_PLACE=/^(lloc|ubicaci[oó]|localitzaci[oó]|place|location|venue|adre[cç]a|address|ciutat|city)\s*[:：]\s*(.*)$/i;
const MONTHS={
 gener:1,enero:1,january:1,jan:1,janvier:1,gennaio:1,
 febrer:2,febrero:2,february:2,feb:2,fevrier:2,febbraio:2,
 març:3,marc:3,marzo:3,march:3,mar:3,mars:3,
 abril:4,april:4,abr:4,apr:4,avril:4,aprile:4,
 maig:5,mayo:5,may:5,mai:5,maggio:5,
 juny:6,junio:6,june:6,jun:6,juin:6,giugno:6,
 juliol:7,julio:7,july:7,jul:7,juillet:7,luglio:7,
 agost:8,agosto:8,august:8,ago:8,aug:8,aout:8,
 setembre:9,septiembre:9,september:9,sept:9,sep:9,septembre:9,settembre:9,
 octubre:10,october:10,oct:10,octobre:10,ottobre:10,
 novembre:11,noviembre:11,november:11,nov:11,
 desembre:12,diciembre:12,december:12,des:12,dec:12,dic:12,decembre:12,dicembre:12
};

function fail(message,code='invalid_itinerary_text'){
 throw Object.assign(new Error(message),{code});
}
const stripAccents=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
function calendarDate(year,month,day){
 const y=Number(year),m=Number(month),d=Number(day);
 if(![y,m,d].every(Number.isInteger)||y<1900||y>2100||m<1||m>12||d<1||d>31)return null;
 if(new Date(Date.UTC(y,m,0)).getUTCDate()<d)return null;
 return String(y).padStart(4,'0')+'-'+String(m).padStart(2,'0')+'-'+String(d).padStart(2,'0');
}
function readDatePrefix(input,yearHint=null){
 const clean=input.trim();
 const numeric=clean.match(DATE_PREFIX);
 if(numeric){
  const token=numeric[1],parts=token.split(/[-/.]/);
  const date=parts[0].length===4
   ?calendarDate(parts[0],parts[1],parts[2])
   :calendarDate(parts[2],parts[1],parts[0]);
  return {date,token,rest:clean.slice(numeric[0].length).trim()};
 }
 const dayFirst=clean.match(DAY_MONTH),monthFirst=dayFirst?null:clean.match(MONTH_DAY);
 const named=dayFirst||monthFirst;
 if(named){
  const month=MONTHS[stripAccents(named[dayFirst?2:1])];
  const day=named[dayFirst?1:2];
  const right=clean.slice(named[0].length);
  const explicit=right.match(NAMED_YEAR);
  if(month&&explicit) return {date:calendarDate(explicit[1],month,day),
   rest:right.slice(explicit[0].length).trim()};
  if(month&&yearHint?.year)return {date:calendarDate(yearHint.year,month,day),
   rest:right.trim(),confidence:'medium',yearEvidence:yearHint.evidence};
 }
 return null;
}
// A bounded document period is evidence, never a phone/trip-date default.
export function itineraryDocumentPeriod(pages){
 const found=new Map();
 for(const {page,text} of pages)for(const line of text.split('\n')){
  const same=line.match(SHARED_MONTH_PERIOD),monthFirst=line.match(MONTH_FIRST_PERIOD);
  const numeric=line.match(/(\d{1,2}[./]\d{1,2}[./]\d{4})\s*[-–—]\s*(\d{1,2}[./]\d{1,2}[./]\d{4})/);
  const words=line.match(/(\d{1,2}\s+(?:de\s+)?[a-zà-ÿ]+\s+(?:de\s+)?\d{4})\s*[-–—]\s*(\d{1,2}\s+(?:de\s+)?[a-zà-ÿ]+\s+(?:de\s+)?\d{4})/i);
  let start,end,join;
  if(numeric||words){const m=numeric||words;start=readDatePrefix(m[1])?.date;end=readDatePrefix(m[2])?.date;}
  else if(same||monthFirst){
   const [,first,connector,last,month,year]=same||[null,monthFirst[2],monthFirst[3],monthFirst[4],monthFirst[1],monthFirst[5]];
   const number=MONTHS[stripAccents(month)];
   start=calendarDate(year,number,first);end=calendarDate(year,number,last);join=connector.trim();
  }
  if(start&&end&&start<=end&&Date.parse(end)-Date.parse(start)<=366*86400000){
   const days=LIST_JOIN.test(join||'')?[start,end]:null,key=start+'|'+end;
   if(days||!found.has(key))found.set(key,{start,end,days,year:start.slice(0,4)===end.slice(0,4)?start.slice(0,4):null,evidence:line,page});
  }
 }
 return found.size===1?[...found.values()][0]:null;
}
function matchesWeekday(date,weekday){
 return !weekday||WEEKDAYS[new Date(date+'T00:00:00Z').getUTCDay()]?.includes(weekday.toLowerCase());
}
function inDocumentPeriod(date,period){
 return !period||(date>=period.start&&date<=period.end&&(!period.days||period.days.includes(date)));
}
export function resolveItineraryDateHeading(heading,pages){
 const period=itineraryDocumentPeriod(pages),yearHint=period||documentYearHint(pages);
 const label=heading.trim().replace(CALENDAR,'').split(/\s*[|｜]\s*|\s+[·–—]\s+/)[0];
 const leadingWeekday=label.match(WEEKDAY)?.[1];
 const clean=label.replace(WEEKDAY,'');
 const full=readDatePrefix(clean,yearHint);
 if(full){
  if(!full.date||!matchesWeekday(full.date,leadingWeekday)||
   (full.yearEvidence&&!inDocumentPeriod(full.date,period)))return null;
  return {date:full.date,evidence:heading,page:null,context:full.yearEvidence?yearHint:null};
 }
 if(!period)return null;
 const dayFirst=label.match(DAY_FIRST_WEEKDAY);
 const short=dayFirst?null:clean.match(DAY_MONTH),monthFirst=clean.match(MONTH_DAY);
 const weekday=dayFirst?.[2]||leadingWeekday;
 const day=Number(dayFirst?.[1]||short?.[1]||monthFirst?.[2]||(/^\d{1,2}$/.test(clean)?clean:null));
 const monthToken=short?.[2]||monthFirst?.[1];
 const month=monthToken?MONTHS[stripAccents(monthToken)]:null;
 if(!day||!weekday||(monthToken&&!month))return null;
 const matches=[];
 for(let ms=Date.parse(period.start);ms<=Date.parse(period.end);ms+=86400000){
  const date=new Date(ms),iso=date.toISOString().slice(0,10);
  if(date.getUTCDate()===day&&(!month||date.getUTCMonth()+1===month)&&
   matchesWeekday(iso,weekday)&&inDocumentPeriod(iso,period))matches.push(iso);
 }
 return matches.length===1?{date:matches[0],evidence:heading,page:null,context:period}:null;
}
export function isItineraryNotesHeading(line){return NOTES_HEADING.test(line.trim());}
function makeField(value,excerpt,page,confidence='high'){
 return {value,confidence,evidence:[{kind:'text',excerpt:excerpt.slice(0,500),page}]};
}
function explicitPlaceField(line){
 const match=line.match(EXPLICIT_PLACE);
 if(!match)return null;
 const label=stripAccents(match[1]);
 const field=label==='adreca'||label==='address'?'address':label==='ciutat'||label==='city'?'city':'location_name';
 const value=match[2].trim();
 return {field,value:value&&[...value].length<=(field==='address'?500:200)?value:null};
}
function canonicalTime(value){
 const match=/^(\d{1,2})[:.h](\d{2})$/.exec(value);
 return match?match[1].padStart(2,'0')+':'+match[2]:null;
}
function explicitZone(line,page){
 const match=line.match(TZ_RE);
 if(!match)return null;
 const value=match[1];
 try{new Intl.DateTimeFormat('en-US',{timeZone:value});return {value,evidence:line,page};}
 catch{return {invalid:true,evidence:line};}
}
function hintFromTitle(value){
 const t=stripAccents(value);
 if(/^(?:vol\b|flight\b|vuelo\b|avion\b)/.test(t))return 'flight';
 if(/^(?:hotel\b|allotjament\b|alojamiento\b|hostel\b|check[- ]?in\b)/.test(t))return 'accommodation';
 if(/^(?:tren\b|train\b|bus\b|autobus\b|metro\b|ferri\b|ferry\b|transfer\b|trasllat\b)/.test(t))return 'local_transport';
 if(/^(?:lloguer de cotxe\b|alquiler de coche\b|car rental\b|recollida del cotxe\b)/.test(t))return 'car_rental';
 if(/^(?:visita\b|tour\b|excursio\b|museu\b|museo\b|museum\b|entrada\b)/.test(t))return 'activity';
 return 'manual';
}
function cleanTitle(value){
 return value.replace(/^\s*[-*•]\s*/,'').replace(/^\s*[·:–—-]\s*/,'').trim();
}
function daypartValue(label){
 const mapping={mati:'morning',morning:'morning',manana:'morning',tarda:'afternoon',
  afternoon:'afternoon',vespre:'evening',evening:'evening',nit:'night',night:'night',
  migdia:'midday',mediodia:'midday'};
 return mapping[stripAccents(label)]||null;
}
function readItem(line,hasDay,semanticBoundary=false){
 const normalized=line.trim().replace(/^\u2022\s*/,'• ');
 const clock=normalized.match(CLOCK);
 if(clock){
  const title=cleanTitle(clock[3]);
  if(!title||!/[\p{L}]/u.test(title))return null;
  return {title,start:canonicalTime(clock[1]),end:clock[2]?canonicalTime(clock[2]):null,confidence:'high'};
 }
 const daypart=normalized.match(DAYPART)||normalized.match(UNTYPED_DAYPART);
 if(daypart&&daypart[2]){
  const title=cleanTitle(daypart[2]);
  if(!title||!/[\p{L}]/u.test(title))return null;
  return {title,daypart:daypartValue(daypart[1]),confidence:'high'};
 }
 if(hasDay){
  const bullet=normalized.match(BULLET);
  if(bullet){
   const title=cleanTitle(bullet[1]);
   if(title&&/\p{L}/u.test(title)&&!ADMIN.test(title)&&(semanticBoundary||!HEADER.test(title)))return {title,confidence:'medium'};
  }
 }
 return null;
}
function normalizePages(rawPages){
 if(!Array.isArray(rawPages)||!rawPages.length||rawPages.length>150)fail('Pàgines de text invàlides.');
 let previous=0,total=0;
 return rawPages.map(raw=>{
  if(!raw||typeof raw!=='object'||Array.isArray(raw)||Object.keys(raw).some(k=>!['page','text'].includes(k)))fail('Format de pàgina invàlid.');
  if(!Number.isInteger(raw.page)||raw.page<=previous||raw.page>10000)fail('Les pàgines han de ser creixents i úniques.');
  if(typeof raw.text!=='string')fail('Text de pàgina invàlid.');
  previous=raw.page;
  total+=raw.text.length;
  if(total>500000)fail('Document massa gran per al primer extractor.');
  return {page:raw.page,text:raw.text.replace(/\r\n?/g,'\n')};
 });
}
function documentYearHint(pages){
 const matches=new Map();
 for(const {page,text} of pages)for(const raw of text.split('\n')){
  const line=raw.trim();
  if(!/^(?:escapada|itinerari|viatge|planning|programa|pla de viatge|del\s+)/i.test(line))continue;
  for(const match of line.matchAll(/(?<!\d)(?:19|20)\d{2}(?!\d)/g))
   if(!matches.has(match[0]))matches.set(match[0],{year:match[0],evidence:line,page});
 }
 return matches.size===1?[...matches.values()][0]:null;
}
// Only shift a post-midnight event if the text explicitly says it occurs
// on the immediately following weekday AND its calendar day matches.
function explicitNextMorningDate(line,start,current){
 if(!start||!current?.date||Number(start.slice(0,2))>=6)return null;
 const match=line.match(/\bmatinada\s+del\s+(dilluns|dimarts|dimecres|dijous|divendres|dissabte|diumenge)\s+(\d{1,2})(?!\d)/i);
 if(!match)return null;
 const next=new Date(current.date+'T12:00:00Z');if(!Number.isFinite(next.getTime()))return null;
 next.setUTCDate(next.getUTCDate()+1);
 const expected=new Intl.DateTimeFormat('ca-ES',{timeZone:'UTC',weekday:'long'}).format(next);
 if(stripAccents(expected)!==stripAccents(match[1])||next.getUTCDate()!==Number(match[2]))return null;
 return {date:next.toISOString().slice(0,10),page:current.page,
  evidence:line+' | Dia següent explícit: '+match[1]+' '+match[2],confidence:'high'};
}
// Reassemble only an explicitly present final minute digit on the next line.
// Keep the source lines as evidence and require review of the repaired range.
function clockRows(text){
 const lines=text.split('\n'),rows=[];
 for(let i=0;i<lines.length;i++){
  const raw=lines[i],broken=raw.trim().match(/^((?:[01]?\d|2[0-3])[:.h][0-5]\d)\s*[–—-]\s*((?:[01]?\d|2[0-3])[:.h][0-5])(?:\s+(.*))?$/);
  const tail=lines[i+1]?.trim().match(/^(\d)\s*h$/i);
  if(broken&&tail){
   let title=broken[3]||'',evidence=raw+'\n'+lines[++i];
   if(!title&&lines[i+1]&&/^[\p{L}]/u.test(lines[i+1].trim())&&
      !HEADER.test(lines[i+1])&&!WEEKDAY.test(lines[i+1])&&!TZ_RE.test(lines[i+1])&&!ADMIN.test(lines[i+1])&&!readDatePrefix(lines[i+1])){
    title=lines[++i].trim();evidence+='\n'+lines[i];
   }
   if(title&&/\p{L}/u.test(title)){
    rows.push({raw:broken[1]+'–'+broken[2]+tail[1]+' h '+title,evidence,repaired:true});continue;
   }
   // A time range without an activity is not an activity itself.
   rows.push({raw:evidence,evidence});continue;
  }
  rows.push({raw,evidence:raw});
 }
 return rows;
}
// Only rejoin PDF cell wraps with positive evidence of an unfinished activity.
// Never absorb the next timestamp, date, page header or a free-standing note.
function joinWrappedActivityRows(records){
 const result=[];
 for(let i=0;i<records.length;i++){
  const record={...records[i]};
  if(CLOCK.test(record.raw.trim())){
   for(let span=0;span<2&&i+1<records.length;span++){
    const previous=record.raw.trim();
    const following=records[i+1].raw.trim();
    if(!following||following.length>300||
      CLOCK.test(following)||readDatePrefix(following)||
      WEEKDAY.test(following)||CALENDAR.test(following)||
      /^(?:NO\s|ATENCI[OÓ]|IMPORTANT|NOTA\b|La pista\b|Els hotels\b|Planificar\b)/i.test(following)||
      ADMIN.test(following))break;
    const dangling=/\b(?:del|de|d['’]|segons|la|el|els|les|al|a|amb|per|cap|o|i)\s*$/i.test(previous);
    const separateLabel=EXPLICIT_PLACE.test(following);
    // A labelled location is a separate evidential field, not part of a title.
    if(separateLabel)break;
    const continuedPlace=/[|｜]\s*(?:lloc|ubicaci[oó]|location|place|venue)\s*:/i.test(previous)&&
      /^(?:[a-zà-ÿ]|\d)/u.test(following);
    if(!dangling&&!continuedPlace)break;
    const next=records[++i];
    record.raw=previous+' '+next.raw.trim();
    record.evidence+=(record.evidence?'\n':'')+next.evidence;
    record.wrapped=true;
   }
  }
  result.push(record);
 }
 return result;
}
export function extractItineraryProposalFromPages(rawPages,source={kind:'manual'},{onTableRow,localLayout=false}={}){
 const pages=normalizePages(rawPages),candidates=[],warnings=new Set();
 const period=itineraryDocumentPeriod(pages),yearHint=period||documentYearHint(pages);
 const dates=new Map();
 let alternative=null;
 let approximateClock=null,table=false,previousPage=0;
 let current=null,documentZone=null,pendingDaypart=null,unparsed=0,invalidDate=false;
 for(const {page,text} of pages){
  table=false;
  if(previousPage&&page!==previousPage+1){current=null;approximateClock=null;}
  previousPage=page;alternative=null;
  // A field belongs only to the immediately preceding activity on this page.
  let placeTarget=null;
  for(const record of joinWrappedActivityRows(clockRows(text))){
   const raw=record.raw;
   const line=raw.trim().replace(/\s+/g,' ');
   if(!line||line.length>1000){
    placeTarget=null;
    if(line.length>1000)warnings.add('Línia massa llarga: cal revisar el document.');
    continue;
   }
   const labelled=explicitPlaceField(line);
   if(labelled){
    if(placeTarget){
     if(!labelled.value)warnings.add('Camp de lloc explícit buit o massa llarg: comprova el PDF.');
     else if(!placeTarget.assigned.has(labelled.field)){
      const original=placeTarget.candidate.fields[ labelled.field ];
      const inline=labelled.field==='location_name'&&original&&/[|｜]\s*(?:lloc|ubicaci[oó]|location|place|venue)\s*:/i.test(original.evidence?.[0]?.excerpt||'');
      if(!inline)placeTarget.candidate.fields[labelled.field]=makeField(labelled.value,line,page);
      placeTarget.assigned.add(labelled.field);
     }
    }
    continue;
   }
   placeTarget=null;
   // Only bind a named alternative to a unique, already evidenced weekday.
   const plan=localLayout&&line.match(/^(?:pla b|plan b|alternativa|alternative) (?:de |del |for |du |di )?([\p{L}]+)/iu);
   if(plan){
    const weekdayIndex=WEEKDAYS.findIndex(words=>words.includes(plan[1].toLowerCase()));
    const matches=[...dates.values()].filter(d=>new Date(d.date).getUTCDay()===weekdayIndex);
    alternative={date:matches.length===1?matches[0]:null,line,page};
    current=null;pendingDaypart=null;
    if(!line.includes(':'))continue;
   }
   if(localLayout&&(plan||alternative&&/^(substitu|replace|remplace|sostitu)/i.test(line)||
      current&&/^(?:(?:migdia|matí|tarda(?:\/vespre)?|evening|morning|mañana|matin|soir|mattina)\.\s|(?:sopar|dinar|dinner|cena|dîner) (?:a|al|at|en|à) |(?:opció|opción|option|opzione)(?=\s|:).*:)/iu.test(line))){
    const optional=!!alternative||/^op/i.test(line);
    const date=alternative?alternative.date:current;
    const title=line.split(/(?<=\.)\s+(?=[A-ZÀ-Ü])/).slice(0,/^[^.:]{2,14}\. /.test(line)?2:1).join(' ');
    if(title.length<=200){
     const c=makeCandidate({title,confidence:'medium'},line,page,date,date?.zone,candidates.length);
     if(optional)c.fields.optionality=makeField('optional',alternative?.line||line,alternative?.page||page);
     candidates.push(c);
     if(candidates.length>200)fail('Massa activitats al document.','itinerary_import_too_many_items');
    }
    alternative=null;
    continue;
   }
   alternative=null;
   if(TABLE_HEADER.test(line)){table=!!current;continue;}
   if(isItineraryNotesHeading(line)){current=null;table=false;pendingDaypart=null;continue;}
   if(!current&&!candidates.length&&APPROXIMATE_CLOCK.test(line)){
    approximateClock=makeField('approximate',line.slice(0,500),page);
   }
   let work=line.replace(WEEKDAY,'');
   const dayMarker=CALENDAR.test(work);
   // Day labels often precede a weekday: "DIA 1 · Diumenge 27/12/2026".
   if(dayMarker)work=work.replace(CALENDAR,'').replace(WEEKDAY,'').trim();
   const contextual=resolveItineraryDateHeading(line,pages);
   const prefix=readDatePrefix(work,yearHint);
   const weekday=line.replace(CALENDAR,'').match(WEEKDAY)?.[1];
   const datePart=prefix||(contextual?{date:contextual.date,rest:'',context:contextual.context}:null);
   const tz=explicitZone(line,page);
   if(tz?.invalid){
    documentZone=null;
    if(current)current.zone=null;
    warnings.add('Zona horària no reconeguda: cal revisar-la.');
   }else if(tz&&!current&&!datePart&&!dayMarker)documentZone=tz;
   if(dayMarker&&!datePart){
    current=null;pendingDaypart=null;
    warnings.add('Hi ha dies numerats sense data completa: no s’ha inventat l’any.');
    continue;
   }
   if(datePart){
    table=false;
    if(!datePart.date||!matchesWeekday(datePart.date,weekday)||
      (datePart.yearEvidence&&!inDocumentPeriod(datePart.date,period))){
     current=null;pendingDaypart=null;
     invalidDate=true;
     warnings.add('Hi ha una data impossible o contradictòria: no s’ha assignat a cap activitat.');
     continue;
    }
    // Keep the explicit date as the active day for subsequent entries, even if
    // the heading also includes the first activity of that day.
    pendingDaypart=null;
    current={context:datePart.context||(datePart.yearEvidence?yearHint:null),date:datePart.date,evidence:datePart.yearEvidence?line+' | Any explícit al document: '+datePart.yearEvidence:line,page,confidence:datePart.confidence||'high',zone:tz&&!tz.invalid?tz:documentZone};
    if(localLayout)dates.set(current.date,current);
    const tail=datePart.rest.replace(/^(?:[-–—·|]\s*)/,'');
    const inline=readItem(tail,false);
    if(inline){
     // Explicit date on the same line belongs only to that item.
     const candidate=makeCandidate(inline,line,page,{date:datePart.date,evidence:current.evidence,page,confidence:current.confidence},current.zone,candidates.length);
     if(inline.start&&approximateClock)candidate.fields.timing_kind=approximateClock;
     candidates.push(candidate);
     placeTarget={candidate,assigned:new Set()};
    }
    if(candidates.length>200)fail('Massa activitats al document.','itinerary_import_too_many_items');
    continue;
   }
   if(DAY_FIRST_WEEKDAY.test(line)||(weekday&&(/^[0-9]/.test(work)||MONTH_DAY.test(work)))){
    current=null;pendingDaypart=null;warnings.add('Capçalera de dia ambigua: no s’ha reutilitzat la data anterior.');continue;
   }
   if((!CLOCK.test(line)&&PARTIAL_DATE.test(work))||/^(?:dia|día|day)\s*\d{1,3}\s*$/.test(line)){
    current=null;pendingDaypart=null;warnings.add('Hi ha dates sense any: cal confirmar-les.');continue;
   }
   if(HEADER.test(line)||/^p[àa]g(?:ina)?\s*\d+$/i.test(line))continue;
   // A standalone explicit time-zone line annotates the current day.
   if(tz&&!tz.invalid&&/^\s*(?:TZ|time\s*zone|timezone|zona\s+hor[aà]ria|hora\s+local|local\s+time)\b/i.test(line)){
    if(current)current.zone=tz;
    continue;
   }
   const untimed=line.match(UNTYPED_DAYPART);
   if(untimed&&!untimed[2]){
    pendingDaypart={value:daypartValue(untimed[1]),line,page};
    continue;
   }
   let item=readItem(line,!!current);
   if(pendingDaypart){
    // A PDF table may place "Tarda, sense hora exacta" in one column
    // and the title on the next line. Only the immediate next safe line is used.
    if(!item&&!ADMIN.test(line)&&!HEADER.test(line)&&!tz&&
       !/^(?:observaci[oó]|nota\s+de|important|hora\s*\/\s*franja|activitat\s+i\s+lloc)\b/i.test(line)){
      const title=cleanTitle(line);
      if(title&&/\p{L}/u.test(title)&&title.length<=200)item={title,daypart:pendingDaypart.value,confidence:'medium'};
    }
    pendingDaypart=null;
   }
   if(item){
    const dateContext=current?{date:current.date,evidence:current.evidence,page:current.page,confidence:current.confidence,context:current.context}:null;
    const dateForItem=explicitNextMorningDate(line,item.start,dateContext)||dateContext;
    if(dateForItem!==dateContext)warnings.add('Una activitat de matinada indica explícitament el dia següent: comprova-la.');
    const candidate=makeCandidate(item,record.evidence,page,dateForItem,
      tz&&!tz.invalid?tz:current?.zone,candidates.length);
    if(item.start&&approximateClock)candidate.fields.timing_kind=approximateClock;
    if(table&&current&&item.start&&dateForItem===dateContext&&!record.repaired&&!record.wrapped)onTableRow?.(candidate.source_order);
    if(record.repaired)candidate.warnings.push('Franja horària partida entre línies: comprova les hores amb el PDF.');
    if(record.wrapped)candidate.warnings.push('Línia d’activitat partida al PDF: comprova el text complet.');
    candidates.push(candidate);
    placeTarget={candidate,assigned:new Set()};
   }else if(current&&!ADMIN.test(line)&&!tz)unparsed++;
   if(candidates.length>200)fail('Massa activitats al document.','itinerary_import_too_many_items');
  }
 }
 if(!candidates.length)fail('No he pogut identificar cap activitat acreditada.','no_itinerary_candidates');
 if(candidates.some(c=>!c.fields.local_date))warnings.add('Hi ha activitats sense data completa: cal revisar-les.');
 if(unparsed)warnings.add('Algunes línies no s’han pogut convertir en activitats.');
 if(invalidDate)warnings.add('Les dates impossibles no s’han recuperat del context anterior.');
 return normalizeItineraryImportProposal({
  schema_version:1,source,candidates,warnings:[...warnings]
 });
}
// Read a literal, named first stop only. This is NOT a verified map position;
// the routing service must still resolve it in the destination context.
function mentionedPlace(title){
 if(/^(?:sortida|arribada|trasllat|transfer|vol|flight|tren|taxi|bus|metro)\b/i.test(title))return null;
 const raw=title.match(/\b(?:Piazza|Plaça|Plaza|Square|Tower|Eye|Gallery|Abbey|Bridge|Theatre|Via|Carrer|Street|Trattoria|Ristorante|Restaurant|Caffè|Cafè|Café|Museu|Museum|Catedral|Cathedral|Castell|Castle|Basílica|Basilica|Torre|Mercat|Market|Parc|Park|Palau|Palazzo|Finestrella|Archiginnasio|Quadrilatero|Due Torri)(?=\s|$|[.,;])(?:\s+[\p{L}’'-]+){0,7}/iu)?.[0];
 if(!raw)return null;
 const leading=title.replace(/^(?:(?:visita|visit)(?:\s+(?:a|al|el|la|to|the))?\s+|opcional:\s*)/i,'').trim().replace(/[.,;]+$/,'');
 const named=raw&&leading.endsWith(raw)&&!/^(?:passeig|aperitiu|sopar|esmorzar|dinar|opcional)\b/i.test(leading)?leading:raw||leading;
 if(/^(?:dinar|sopar|esmorzar|passeig|lunch|dinner|breakfast|free time)\b/i.test(named))return null;
 const place=named.split(/\s+i\s+(?=(?:visita|retorn|dinar|passeig|sopar|esmorzar|zona|barri)\b|[A-ZÀ-Ü])/i)[0]
  .split(/\s*[,.·;()]\s*/)[0].trim();
 if(place.length<6||place.length>160)return null;
 // Generic words alone cannot become locations.
 if(/^(?:museu|museum|mercat|market|restaurant|parc|park|torre|via|carrer|piazza|plaça|plaza|castell)$/i.test(place))return null;
 return place;
}
function makeCandidate(item,line,page,date,zone,sourceOrder){
 // A literal "| Lloc:" is a cell delimiter, never part of the title.
 const inline=item.title.match(/\s*[|｜]\s*(?:lloc|ubicaci[oó]|location|place|venue)\s*:\s*/i);
 const title=inline?item.title.slice(0,inline.index).trim():item.title.replace(/\s*[|｜]\s*$/,'').trim();
 const explicit=inline?item.title.slice(inline.index+inline[0].length).trim():'';
 const fields={title:makeField(title,line,page,item.confidence)};
 const place=explicit&&[...explicit].length<=200?explicit:mentionedPlace(title);
 if(place)fields.location_name=makeField(place,line,page,explicit?'medium':'medium');
 if(date){fields.local_date=makeField(date.date,date.evidence,date.page,date.confidence||'high');
  if(date.context)fields.local_date.evidence.push({kind:'text',excerpt:date.context.evidence,page:date.context.page});
 }
 if(item.start)fields.start_local_time=makeField(item.start,line,page);
 if(item.end)fields.end_local_time=makeField(item.end,line,page);
 if(item.daypart)fields.daypart=makeField(item.daypart,line,page);
 if(zone)fields.time_zone=makeField(zone.value,zone.evidence,zone.page);
 if(OPTIONAL_ACTIVITY.test(title))fields.optionality=makeField('optional',line,page);
 const warnings=[];
 if(inline&&!explicit)warnings.push('Lloc explícit incomplet: revisa el PDF original.');
 if(inline&&explicit&&[...explicit].length>200)warnings.push('Lloc massa llarg: revisa el PDF original.');
 if(item.confidence==='medium')warnings.push('Element sense hora explícita: revisa’n la classificació.');
 if(date?.confidence==='medium')warnings.push('Any agafat del títol general del document: comprova la data.');
 if(!date)warnings.push('Falta la data de l’activitat.');
 return {source_order:sourceOrder,classification_hint:hintFromTitle(item.title),fields,warnings};
}
export function extractItineraryProposalFromText(rawText,source={kind:'manual'}){
 if(typeof rawText!=='string')fail('Text d’itinerari invàlid.');
 return extractItineraryProposalFromPages([{page:1,text:rawText}],source);
}

// Semantic readers supply a verified row boundary; parsing and field building
// remain the same as for text pages. An absent date stays absent.
export function itineraryCandidateFromLiteralRow(line,page,date=null){
 const item=readItem(line,true,true);
 if(!item)fail('No he pogut identificar cap activitat acreditada.','no_itinerary_candidates');
 return makeCandidate(item,line,page,date,null,0);
}
