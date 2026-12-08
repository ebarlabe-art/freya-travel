import {activityGeographicPoints,hasSelfContainedPostalAddress,normalizePointName,savedActivityPoints,validPointPlace} from './itinerary-place-points.mjs';
import {scheduledVisits} from './trip-departure.mjs';

const placeText=value=>typeof value==='string'?value.trim().replace(/\s+/gu,' ').slice(0,300):'';
const validText=value=>typeof value==='string'&&/\p{L}/u.test(value)&&!/^https?:\/\//i.test(value);
function locationText(...values){
 const parts=values.map(placeText).filter(validText);
 return [...new Map(parts.map(part=>[part.toLocaleLowerCase(),part])).values()].join(', ');
}
function visitPlace(row,context){
 if(savedActivityPoints(row)?.length===0)return null;
 const locality=locationText(row.city||context?.canonical_name);
 const city=locationText(locality,context?.country_code);
 const point=activityGeographicPoints(row)?.[0]?.place;
 if(validPointPlace(point)&&point.coordinate_role==='exact_location'){
  return {query:`${point.latitude},${point.longitude}`,label:point.canonical_name,city:row.city||point.locality||context?.canonical_name};
 }
 const address=placeText(row.address),venue=locationText(row.location_name||row.venue_name);
 if(!validText(address)&&!venue)return null;
 if(!locality&&!hasSelfContainedPostalAddress(address))return null;
 return {query:locationText(venue,address,city),label:venue||address,city:row.city||context?.canonical_name};
}
function lodgingPlace(row,contextCity){
 // Lodging rows have no coordinate provenance. Use the actual address or a named place with locality.
 const city=locationText(row.city||contextCity,row.region,row.country),address=placeText(row.address),legacy=placeText(row.location_text);
 const label=locationText(row.name)||locationText(address,legacy);
 if(!label||(!validText(row.city||contextCity)&&!hasSelfContainedPostalAddress(address)&&
    !hasSelfContainedPostalAddress(legacy)&&!validText(legacy)))return null;
 return {label,query:locationText(label,address,legacy,city),city:row.city||contextCity};
}
function readStay(row,trip,now,localDate){
 const zone=row.time_zone||trip.time_zone;
 const today=localDate(now,zone);
 const start=Date.parse(row.check_in_at),end=Date.parse(row.check_out_at);
 const startDay=Number.isFinite(start)?localDate(start,zone):row.check_in_date;
 const endDay=Number.isFinite(end)?localDate(end,zone):row.check_out_date;
 const valid=day=>/^\d{4}-\d{2}-\d{2}$/.test(day||'')&&localDate(day+'T12:00:00Z','UTC')===day;
 if(!today||!valid(startDay)||!valid(endDay)||startDay>endDay||
    (Number.isFinite(start)&&Number.isFinite(end)&&start>=end))return null;
 return {
  today,startDay,endDay,
  active:(Number.isFinite(start)?start<=now:startDay<=today)&&(Number.isFinite(end)?now<end:today<endDay),
  startsToday:startDay===today&&(Number.isFinite(start)?now<start:endDay>today),
 };
}
function lodgingForStage(stays,trip,now,localDate,next){
 const today=localDate(now,trip.time_zone);
 if(today&&trip.end_date&&today>trip.end_date)return null;
 let candidates=stays.filter(stay=>stay.window?.active);
 if(!candidates.length){
  if(today&&trip.start_date&&today<trip.start_date){
   candidates=stays.filter(({window})=>window&&(!trip.end_date||window.startDay<=trip.end_date)&&window.endDay>trip.start_date);
   const first=candidates.map(({window})=>window.startDay).sort()[0];
   candidates=candidates.filter(({window})=>window.startDay===first);
  }else{
   candidates=stays.filter(stay=>stay.window?.startsToday);
  }
 }
 if(candidates.length>1&&next?.city){
  const sameStage=candidates.filter(stay=>next.day===stay.window.today&&
    normalizePointName(stay.city)===normalizePointName(next.city));
  if(sameStage.length===1)return sameStage[0].place;
 }
 return candidates.length===1?candidates[0].place:null;
}

export function diningContext({trip,items,ready,stops,accommodations,readRow,visitContext,stayCity,localDate,now}){
 const visits=items.filter(item=>item.tripId===trip.id&&['manual','activity'].includes(item.sourceType)&&!item.isCancelled);
 const upcoming=ready?scheduledVisits(visits,readRow).filter(({item})=>!item.isCompleted&&Date.parse(item.startsAt)>now):[];
 const first=upcoming[0],tied=first&&upcoming[1]&&Date.parse(first.item.startsAt)===Date.parse(upcoming[1].item.startsAt);
 const next=first&&!tied?visitPlace(first.row,visitContext(first.row)):null;
 const stays=accommodations.filter(row=>row.trip_id===trip.id&&row.reservation_status!=='cancelled')
  .map(row=>{const city=stayCity(row);return {city,place:lodgingPlace(row,city),window:readStay(row,trip,now,localDate)}});
 const lodging=lodgingForStage(stays,trip,now,localDate,next?{city:next.city,day:first.item.localDate}:null);
 const known=[
  ...stops.map(stop=>({label:stop.canonical_name||stop.label,query:locationText(stop.canonical_name||stop.label,stop.country_code)})),
  ...stays.map(stay=>stay.place),
  ...visits.map(item=>{const row=readRow(item);return item.isTransport?null:visitPlace(row,visitContext(row))}),
 ];
 const zones=[...new Map(known.filter(place=>place?.query&&place.label).map(place=>[place.query.toLowerCase(),place])).values()];
 return {next:next?{...next,label:first.item.title||next.label}:null,lodging,zones};
}
export function mapsSearch(query){
 const url=new URL('https://www.google.com/maps/search/');
 url.searchParams.set('api','1');url.searchParams.set('query',query);
 return url.href;
}
export const isDiningFavorite=item=>item?.type==='Restaurant'&&typeof item.id==='string'&&item.id.startsWith('restaurant-');
export function diningFavorite(title,location,id){
 title=placeText(title);location=placeText(location);
 if(!validText(title)||!validText(location))return null;
 return {id:`restaurant-${id}`,type:'Restaurant',icon:'🍽️',title,description:location,map:mapsSearch(locationText(title,location))};
}
export function diningArea(value){
 const text=placeText(value);
 return validText(text)?text:'';
}
