// Calendar dates stay local at each endpoint. A visit never changes the overnight base.
const key=name=>name.trim().normalize('NFC').toLowerCase();
export function weatherPlan({dates,stops,stays,flights,activities,manual,local}){
  const events=new Map(),places=new Map(),legs=[];
  const active=row=>![row.status,row.reservation_status,row.flight_status].includes('cancelled');
  function add(date,name,info={}){
    if(!date||!name?.trim())return;
    const id=key(name);
    const stop=stops.find(s=>[s.label,s.canonical_name].some(n=>n&&key(n)===id));
    const city=stop?.canonical_name||name.trim(),code=stop?.country_code||'';
    const signature=key(city)+'|'+code;
    if(!places.has(signature))places.set(signature,{city,code,signature});
    const day=events.get(date)||new Map();
    const entry=day.get(signature)||{place:places.get(signature)};
    Object.assign(entry,info);
    day.set(signature,entry);
    events.set(date,day);
  }
  for(const row of [...flights,...activities].filter(active)){
    const from=row.departure_city||row.transport_origin_city;
    const to=row.arrival_city||row.transport_destination_city;
    const start=local(row.departure_at||row.start_at,row.departure_time_zone||row.time_zone);
    const end=local(row.arrival_at||row.end_at,row.arrival_time_zone||row.transport_arrival_time_zone||row.time_zone);
    if(from||to){
      if(start&&from)legs.push({date:start.date,time:start.time,city:from,depart:true});
      if(end&&to)legs.push({date:end.date,time:end.time,city:to,depart:false});
    }else if(start)add(start.date,row.city);
  }
  legs.sort((a,b)=>a.date.localeCompare(b.date)||a.time.localeCompare(b.time));
  for(const leg of legs)add(leg.date,leg.city,leg.depart?{until:leg.time}:{since:leg.time});
  for(const row of manual.filter(active))add(local(row.starts_at,row.time_zone)?.date||row.local_date,row.city);
  const lodgingDays=new Set();
  for(const row of stays.filter(active)){
    const first=local(row.check_in_at,row.time_zone)?.date||row.check_in_date;
    const last=local(row.check_out_at,row.time_zone)?.date||row.check_out_date;
    for(const date of dates)if(row.city&&(date===first||date===last||(first<date&&date<last))){
      add(date,row.city);
      lodgingDays.add(date);
    }
  }
  return dates.map(date=>{
    const previous=legs.filter(l=>l.date<date).at(-1),next=legs.find(l=>l.date>date);
    if(!lodgingDays.has(date)&&!legs.some(l=>l.date===date)){
      const base=previous&&!previous.depart?previous.city:!previous&&next?.depart?next.city:null;
      if(base&&(!next||next.depart&&key(base)===key(next.city)))add(date,base);
      else if(stops.length===1&&!legs.length)add(date,stops[0].canonical_name||stops[0].label);
    }
    return {date,visits:[...(events.get(date)?.values()||[])]};
  });
}

const pending=new Map();
async function json(url){
  const response=await fetch(url,{signal:AbortSignal.timeout(12000)});
  if(!response.ok)throw Error('weather');
  return response.json();
}
export async function forecast(place,{cacheKey,ttl,force}){
  const id=cacheKey+'-'+place.signature;
  if(!force){
    try{
      const cached=JSON.parse(localStorage.getItem(id));
      if(cached&&Date.now()-cached.savedAt<ttl)return cached;
    }catch{}
  }
  if(pending.has(id))return pending.get(id);
  const request=(async()=>{
    const query=new URLSearchParams({name:place.city,count:'5',format:'json',...(place.code?{countryCode:place.code}:{})});
    const geo=await json('https://geocoding-api.open-meteo.com/v1/search?'+query);
    const candidates=geo.results?.filter(r=>!place.code||r.country_code===place.code)||[];
    const match=candidates.find(r=>key(r.name)===key(place.city))||(candidates.length===1?candidates[0]:null);
    if(!match||!Number.isFinite(match.latitude)||!Number.isFinite(match.longitude))throw Error('location');
    const params=new URLSearchParams({latitude:match.latitude,longitude:match.longitude,timezone:match.timezone||'auto',forecast_days:'16',
      daily:'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,windspeed_10m_max,sunrise,sunset'});
    const {daily}=await json('https://api.open-meteo.com/v1/forecast?'+params);
    if(!Array.isArray(daily?.time))throw Error('weather');
    const result={daily,savedAt:Date.now()};
    try{localStorage.setItem(id,JSON.stringify(result))}catch{}
    return result;
  })().finally(()=>pending.delete(id));
  pending.set(id,request);
  return request;
}

export function dailyValues(daily,date){
  const i=daily?.time.indexOf(date);
  if(!(i>=0))return null;
  const number=field=>Number.isFinite(daily[field]?.[i])?Math.round(daily[field][i]):null;
  const max=number('temperature_2m_max'),min=number('temperature_2m_min');
  if(max===null&&min===null)return null;
  return {max,min,rain:number('precipitation_probability_max'),wind:number('windspeed_10m_max'),
    code:number('weather_code'),sunrise:daily.sunrise?.[i]?.slice(-5),sunset:daily.sunset?.[i]?.slice(-5)};
}

const words={
  ca:['Temps del viatge','Torna al tauler','Actualitza','Dia més càlid','Més probabilitat de pluja','Previsió diària · Hores locals','Carregant la previsió…','Actualitzat','Falta la ubicació','Sense previsió per a aquesta data','No s’ha pogut obtenir la previsió','Sense dates','Fins a les','Des de les','Pluja','Vent','Sortida del sol','Posta de sol','Porteu paraigua.','Porteu aigua.','Compte amb el vent.','Bon dia per caminar.','Cel serè','Poc ennuvolat','Ennuvolat','Boira','Plugim','Pluja','Neu','Ruixats','Ruixats de neu','Tempesta'],
  es:['Tiempo del viaje','Volver al panel','Actualizar','Día más cálido','Mayor probabilidad de lluvia','Previsión diaria · Horas locales','Cargando la previsión…','Actualizado','Falta la ubicación','Sin previsión para esta fecha','No se pudo obtener la previsión','Sin fechas','Hasta las','Desde las','Lluvia','Viento','Amanecer','Atardecer','Llevad paraguas.','Llevad agua.','Cuidado con el viento.','Buen día para caminar.','Despejado','Poco nuboso','Nublado','Niebla','Llovizna','Lluvia','Nieve','Chubascos','Chubascos de nieve','Tormenta'],
  en:['Trip weather','Back to dashboard','Refresh','Warmest day','Highest rain chance','Daily forecast · Local times','Loading forecast…','Updated','Location missing','No forecast for this date','Unable to get the forecast','No dates','Until','From','Rain','Wind','Sunrise','Sunset','Bring an umbrella.','Bring water.','Watch for strong winds.','Good day for walking.','Clear','Partly cloudy','Overcast','Fog','Drizzle','Rain','Snow','Showers','Snow showers','Thunderstorm'],
  fr:['Météo du voyage','Retour au tableau de bord','Actualiser','Jour le plus chaud','Risque de pluie maximal','Prévisions par jour · Heures locales','Chargement…','Mise à jour','Lieu manquant','Pas de prévisions pour cette date','Prévisions indisponibles','Dates manquantes','Jusqu’à','À partir de','Pluie','Vent','Lever du soleil','Coucher du soleil','Prenez un parapluie.','Emportez de l’eau.','Attention au vent.','Belle journée pour marcher.','Ciel dégagé','Peu nuageux','Couvert','Brouillard','Bruine','Pluie','Neige','Averses','Averses de neige','Orage'],
  it:['Meteo del viaggio','Torna al pannello','Aggiorna','Giorno più caldo','Massima probabilità di pioggia','Previsioni giornaliere · Ore locali','Caricamento…','Aggiornato','Località mancante','Nessuna previsione per questa data','Previsioni non disponibili','Date mancanti','Fino alle','Dalle','Pioggia','Vento','Alba','Tramonto','Portate un ombrello.','Portate acqua.','Attenzione al vento.','Bella giornata per camminare.','Sereno','Poco nuvoloso','Nuvoloso','Nebbia','Pioviggine','Pioggia','Neve','Rovesci','Rovesci di neve','Temporale']
};
export function weatherCopy(lang){
  const [title,back,refresh,hot,wet,subtitle,loading,updated,missing,unavailable,error,noDates,until,since,rain,wind,sunrise,sunset,umbrella,water,gust,walk,...conditions]=words[lang]||words.ca;
  const cold={ca:'Porteu roba d’abric.',es:'Llevad ropa de abrigo.',en:'Pack warm clothing.',fr:'Prévoyez des vêtements chauds.',it:'Portate vestiti caldi.'};
  return {title,back,refresh,hot,wet,subtitle,loading,updated,missing,unavailable,error,noDates,until,since,rain,wind,sunrise,sunset,
    describe(code){
      if(code==null)return '';
      return conditions[[0,2,3,48,57,67,77,82,86,99].findIndex(limit=>code<=limit)]||'';
    },
    advice(day){
      if(day.max!=null&&day.max<5&&day.code!=null)return cold[lang]||cold.ca;
      if(day.rain>=40)return umbrella;
      if(day.wind>=30)return gust;
      if(day.max>=25)return water;
      return day.rain!=null&&day.wind!=null&&day.max>5&&day.code!=null&&day.code<=3?walk:'';
    }};
}
