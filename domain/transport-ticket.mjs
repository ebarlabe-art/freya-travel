// Only labelled ticket data. Never copy free text, barcodes or ticket numbers.
function endpoint(line){
 const m=line?.match(/^(.+?)\s+(?:(?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday),?\s+)?(\d{2})\.(\d{2})\.(20\d\d) ([01]\d|2[0-3]):([0-5]\d)$/i);
 if(!m)return null;
 const date=m[4]+'-'+m[3]+'-'+m[2];
 if(!Number.isFinite(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date)return null;
 return {station:m[1],time:date+'T'+m[5]+':'+m[6]};
}
function ticket(text){
 const labels=new Map();
 for(const line of text.split(/\r?\n/)){
  const m=line.trim().match(/^([a-z ]+(?: \(VAT [\d.]+%\))?):\s*(.+)$/i);
  if(!m)continue;
  const key=m[1].toLowerCase().replace(/ \(vat .*\)$/,'');
  if(labels.has(key)&&['departure','arrival','passenger name','seat','total','ticket price'].includes(key))return null;
  labels.set(key,m[2].trim());
 }
 const get=k=>labels.get(k);
 const from=endpoint(get('departure')),to=endpoint(get('arrival'));
 const route=get('bus line no')?.match(/^([\w-]+)(?:\s*\(([^()]+?)\s+[-–→]\s+([^()]+)\))?$/u);
 const money=get('ticket price')?.match(/^(\d{1,7})[.,](\d\d) ([A-Z]{3})$/);
 const fare=money&&get('total')===money[0]?{cents:Number(money[1])*100+Number(money[2]),currency:money[3]}:null;
 const passenger=get('passenger name'),seat=get('seat');
 return {from,to,route,provider:get('brand'),platform:get('platform'),fare,
  passenger:/^[\p{L}\p{M} .’'-]{2,120}$/u.test(passenger||'')?passenger:null,
  seat:/^[\w-]{1,8}$/.test(seat||'')?seat:null,travelClass:get('class')};
}

export function transportTicketProposal(pages,source){
 const records=pages.map(p=>ticket(p.text));
 const t=records[0];
 if(!t||!t.route&&!t.from&&!t.to)return null;
 const identity=r=>JSON.stringify([r.from,r.to,r.route?.[1],r.provider,r.platform,r.travelClass]);
 if(records.some(r=>!r||identity(r)!==identity(t)))return null;
 const complete=!!(t.from&&t.to&&t.route&&t.provider);
 if(records.length>1&&!complete)return null;
 const unique=new Map();
 for(const r of records){
  if(records.length>1&&(!r.passenger||!r.seat))return null;
  const key=JSON.stringify([r.passenger,r.seat]);
  if(unique.has(key)&&JSON.stringify(unique.get(key).fare)!==JSON.stringify(r.fare))return null;
  unique.set(key,r);
 }
 const tickets=[...unique.values()];
 if(new Set(tickets.map(r=>r.seat)).size!==tickets.length)return null;
 const fields={};
 function add(key,value){
  if(value)fields[key]={value,confidence:'medium',evidence:[{kind:'text',excerpt:value.slice(0,250)}]};
 }
 const origin=t.route?.[2],destination=t.route?.[3];
 add('transport_origin_name',t.from?.station);
 add('transport_destination_name',t.to?.station);
 if(origin&&destination&&t.from?.station.startsWith(origin)&&t.to?.station.startsWith(destination)){
  add('transport_origin_city',origin);add('transport_destination_city',destination);
 }
 if(t.from&&t.to)add('title',t.from.station+' → '+t.to.station);
 add('start_at',t.from?.time);add('end_at',t.to?.time);
 add('provider',t.provider);add('transport_platform',t.platform);
 add('transport_service_number',t.route?.[1]);if(t.route)add('transport_mode','bus');
 add('transport_passengers',tickets.map(r=>r.passenger).join(' · '));
 add('transport_seat',tickets.map(r=>r.seat).join(' · '));
 if(t.passenger)add('people_count',String(tickets.length));
 if(tickets.every(r=>r.fare&&r.fare.currency===t.fare.currency)){
  add('amount',(tickets.reduce((sum,r)=>sum+r.fare.cents,0)/100).toFixed(2));
  add('currency',t.fare.currency);
  fields.amount.evidence[0].excerpt=tickets.map(r=>(r.fare.cents/100).toFixed(2)+' '+r.fare.currency).join(' + ').slice(0,250);
 }
 return {complete,travelClass:t.travelClass,proposal:{schema_version:1,target_type:'local_transport',source,fields,
  warnings:['Lectura local. Comprova els passatgers, els seients en el mateix ordre i la classe al document original.','El preu és un cost previst. No es registra cap pagament.']}};
}
