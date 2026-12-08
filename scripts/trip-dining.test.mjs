import test from 'node:test';
import assert from 'node:assert/strict';
import {diningArea,diningContext,diningFavorite,isDiningFavorite,mapsSearch} from '../domain/trip-dining.mjs';
import {diningCopy} from '../domain/trip-dining-ui.mjs';
import {pointSnapshot} from '../domain/itinerary-place-points.mjs';

const trip={id:'trip',time_zone:'Europe/Tallinn',start_date:'2026-12-06',end_date:'2026-12-12'};
const now=Date.parse('2026-12-08T08:00:00Z');
const localDate=(value,timeZone)=>new Intl.DateTimeFormat('sv-SE',{timeZone,dateStyle:'short'}).format(new Date(value));
const activity=(id,fields={})=>({id,trip_id:trip.id,title:id,city:'Tallinn',venue_name:id,address:null,updated_at:'2026-12-01T10:00:00Z',...fields});
const visit=(row,start='2026-12-08T10:00:00Z',fields={})=>({
 key:'activity:'+row.id,tripId:row.trip_id,title:row.title,sourceType:'activity',sourceId:row.id,
 sourceUpdatedAt:row.updated_at,timingKind:'exact',startsAt:start,localDate:'2026-12-08',...fields
});
const stay=(name,city,start,end,fields={})=>({id:name,name,city,address:'Carrer de Prova 4',trip_id:trip.id,
 time_zone:trip.time_zone,check_in_date:start,check_out_date:end,reservation_status:'confirmed',...fields});
const context=(rows=[],items=[],options={})=>diningContext({
 trip,now,items,ready:true,stops:[{canonical_name:'Riga',country_code:'LV'},{canonical_name:'Tallinn',country_code:'EE'}],
 accommodations:[],readRow:item=>rows.find(row=>row.id===item.sourceId)||{},
 visitContext:()=>null,stayCity:row=>row.city,localDate,...options
});

test('a visit uses the current verified first point and ignores previous, cancelled and transport rows',()=>{
 const previous=activity('Earlier exhibition'),transport=activity('Transfer',{activity_type:'transport'}),cancelled=activity('Cancelled'),next=activity('Museum');
 const point={provider:'geoapify',provider_place_id:'verified-museum',canonical_name:'Museum',locality:'Tallinn',
  country_code:'EE',latitude:59.4369,longitude:24.7535,coordinate_role:'exact_location',attribution:'Synthetic'};
 next.location_points=pointSnapshot(next,[{id:'entry',query:'Museum',place:point}]);
 const rows=[previous,transport,cancelled,next];
 const items=[visit(previous,'2026-12-08T07:00:00Z'),visit(transport,'2026-12-08T09:00:00Z'),
  visit(cancelled,'2026-12-08T09:30:00Z',{isCancelled:true}),visit(next)];
 assert.equal(context(rows,items).next.query,'59.4369,24.7535');
 next.venue_name='New museum entrance';
 assert.equal(context(rows,items).next.query,'New museum entrance, Tallinn');
});

test('unlocated, simultaneous and only approximate plans fall back to another area',()=>{
 const blank=activity('Unlocated',{city:null,venue_name:null,latitude:59,longitude:24}),later=activity('Gallery');
 const rows=[blank,later];
 const options=context(rows,[visit(blank),visit(later,'2026-12-08T11:00:00Z')]);
 assert.equal(options.next,null);
 assert.deepEqual(options.zones.map(place=>place.label),['Riga','Tallinn','Gallery']);
 assert.equal(context(rows,[visit(blank),visit(later)]).next,null);
 assert.equal(context(rows,[visit(later,undefined,{timingKind:'approximate'})]).next,null);
 assert.equal(context(rows,[visit(later)],{ready:false}).next,null);
});

test('accommodation follows the local stage boundaries and uses text for unverified coordinates',()=>{
 const first=stay('Riga stay','Riga','2026-12-06','2026-12-08');
 const second=stay('Tallinn stay','Tallinn','2026-12-08','2026-12-11',{latitude:59.4,longitude:24.7});
 const cancelled=stay('Cancelled stay','Tallinn','2026-12-06','2026-12-12',{reservation_status:'cancelled'});
 const accommodations=[second,cancelled,first];
 assert.equal(context([],[],{accommodations}).lodging.query,'Tallinn stay, Carrer de Prova 4, Tallinn');
 assert.equal(context([],[],{accommodations,now:Date.parse('2026-12-07T21:59:00Z')}).lodging.label,'Riga stay');
 assert.equal(context([],[],{accommodations,now:Date.parse('2026-12-05T07:00:00Z')}).lodging.label,'Riga stay');
 assert.equal(context([],[],{accommodations,now:Date.parse('2026-12-13T07:00:00Z')}).lodging,null);
});

test('an active timestamp beats an overlapping later check-in and ambiguity never picks an arbitrary stay',()=>{
 const first=stay('First','Riga','2026-12-06','2026-12-08',{check_out_at:'2026-12-08T09:00:00Z'});
 const second=stay('Second','Tallinn','2026-12-08','2026-12-11',{check_in_at:'2026-12-08T12:00:00Z'});
 assert.equal(context([],[],{accommodations:[first,second]}).lodging.label,'First');
 assert.equal(context([],[],{accommodations:[first,second],now:Date.parse('2026-12-08T10:00:00Z')}).lodging.label,'Second');
 const ambiguous={...second,check_in_at:'2026-12-08T07:00:00Z'};
 assert.equal(context([],[],{accommodations:[first,ambiguous]}).lodging,null);
 const museum=activity('Museum');
 assert.equal(context([museum],[visit(museum)],{accommodations:[first,ambiguous]}).lodging.label,'Second');
});

test('manual areas and saved restaurants reuse the local favorite shape and encoded Maps queries',()=>{
 assert.equal(diningArea('  El Born, Barcelona  '),'El Born, Barcelona');
 assert.equal(diningArea('  56.9,24.1  '),'');
 const saved=diningFavorite('  Cafè & Cuina  ','Barri vell, Riga','sample');
 assert.equal(isDiningFavorite(saved),true);
 assert.deepEqual(Object.keys(saved),['id','type','icon','title','description','map']);
 assert.equal(isDiningFavorite({id:'ticket-1',type:'Reserva'}),false);
 const url=new URL(saved.map);
 assert.equal(url.origin,'https://www.google.com');assert.equal(url.pathname,'/maps/search/');
 assert.equal(url.searchParams.get('api'),'1');assert.equal(url.searchParams.get('query'),'Cafè & Cuina, Barri vell, Riga');
 assert.equal(diningFavorite('Restaurant','','invalid'),null);
 assert.equal(new URL(mapsSearch('restaurants près de 56.9,24.1')).searchParams.get('query'),'restaurants près de 56.9,24.1');
});

test('all five languages provide labels, availability, save errors and localized Maps queries',()=>{
 const nearbyQueries={ca:'restaurants a prop meu',es:'restaurantes cerca de mí',en:'restaurants near me',
  fr:'restaurants autour de moi',it:'ristoranti vicino a me'};
 for(const [language,query] of Object.entries(nearbyQueries)){
  const copy=diningCopy(language);
  assert.ok(Object.values(copy).every(value=>typeof value==='string'&&value.trim()));
  const url=new URL(mapsSearch(copy.nearbyQuery));
  assert.deepEqual([...url.searchParams],[['api','1'],['query',query]]);
  assert.match(copy.openNearbyMaps,/Google Maps/);
 }
});
