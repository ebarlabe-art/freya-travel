
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildMemoryMap,memoryMapDay,memoryMapSearchUrl,memoryMapSvg} from '../domain/trip-memory-map.mjs';

const place=(name,latitude,longitude,coordinate_role='exact_location')=>({
 canonical_name:name,latitude,longitude,coordinate_role,provider:'geoapify',
 provider_place_id:'fixture-'+name,country_code:'ES',attribution:'Fixture geographic evidence'
});
const row=(id,date,loc,name,status='planning')=>{
 const title='Visita a '+name,input={title,location_name:name,address:null,city:null};
 return {id,title,location_name:name,local_date:date,status,
  location_points:{version:1,input,points:[{id:'point-0',query:name,status:'resolved',place:loc}]}};
};
test('C3 generates a day map and a global map from existing exact locations',()=>{
 const first=row('a','2026-08-03',place('Vielha',42.701,0.795),'Vielha','completed');
 const second=row('b','2026-08-04',place('Arties',42.701,0.874),'Arties');
 const view=buildMemoryMap({itinerary:[second,first]});
 assert.deepEqual(view.days,['2026-08-03','2026-08-04']);
 assert.deepEqual(view.points.map(p=>p.name),['Visita a Vielha','Visita a Arties']);
 assert.deepEqual([view.visited,view.planned],[1,1]);
 assert.equal(memoryMapDay(view,'2026-08-04').length,1);
 assert.equal(memoryMapDay(view,'all').length,2);
 assert.match(memoryMapSvg(view.points),/<svg/);
 assert.doesNotMatch(memoryMapSvg(view.points),/<polyline|<path/);
});
test('C3 refuses invalid or stale geographical evidence and unconfirmed visits',()=>{
 const stale=row('old','2026-08-03',place('Val',42.7,0.8),'Val');
 stale.location_name='Un altre lloc';
 const planned=row('future','2026-08-03',place('Salardu',42.7,0.9),'Salardu');
 const view=buildMemoryMap({itinerary:[stale,planned]});
 assert.equal(view.points.length,1);
 assert.equal(view.points[0].visited,false);
 assert.equal(buildMemoryMap({itinerary:[{...planned,status:'cancelled'}]}).points.length,0);
});
test('C3 includes recorded accommodation and activities without claiming they were visited',()=>{
 const view=buildMemoryMap({
  accommodations:[{id:'h',name:'Hotel',latitude:42.7,longitude:0.8,check_in_date:'2026-08-02',reservation_status:'confirmed'}],
  activities:[{id:'a',title:'Passeig',venue_name:'Arties',start_at:'2026-08-03T08:00:00Z',time_zone:'Europe/Madrid',
   location_points:{version:1,input:{title:'Passeig',location_name:'Arties',address:null,city:null},
    points:[{id:'point-0',query:'Arties',status:'approximate',place:place('Arties',42.701,0.874,'representative_point')}]}}]
 });
 assert.equal(view.points.length,2);
 assert.equal(view.visited,0);
 assert.equal(view.points[0].approximate,true);
 assert.equal(view.points[1].source,'Activitat');
});
test('C3 map links are coordinates only; never export private notes, diary, or prose',()=>{
 const item=row('x','2026-08-02',place('Un lloc',42.8,0.9),'Un lloc');
 item.notes='Nota privada secreta';
 const view=buildMemoryMap({itinerary:[item]});
 assert.ok(memoryMapSearchUrl(view.points[0]).startsWith('https://www.google.com/maps/search/?api=1&query='));
 assert.equal(JSON.stringify(view).includes('Nota privada secreta'),false);
 assert.equal(memoryMapSearchUrl({lat:Infinity,lon:0}),null);
});
test('C3 is packaged and visible in Records and within the Travel Book shell',()=>{
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 const sw=readFileSync(new URL('../sw.js',import.meta.url),'utf8');
 const pack=readFileSync(new URL('./package-pages.mjs',import.meta.url),'utf8');
 assert.match(html,/data-open="memoryMapView"/);
 assert.match(html,/id="memoryMapView"/);
 assert.match(html,/loadTravelBookModule\('trip-memory-map-ui\.mjs'\)/);
 assert.match(sw,/'\.\/domain\/trip-memory-map\.mjs'/);
 assert.match(sw,/'\.\/domain\/trip-memory-map-ui\.mjs'/);
 assert.match(pack,/'trip-memory-map\.mjs'/);
 assert.match(pack,/'trip-memory-map-ui\.mjs'/);
});
test('arrows connect distinct stops in order within a dated day, including returns',()=>{
 const points=[[1,'2026-09-10'],[1,'2026-09-10'],[2,'2026-09-10'],[1,'2026-09-10'],[3,'2026-09-11']].map(([lon,day])=>({lon,lat:39,day,name:'Cala'}));
 assert.equal((memoryMapSvg(points,{showRoute:true}).match(/<path stroke="#fff6e6"/g)||[]).length,2);
});
test('five stops at three sites show place names in the sketch, including revisits',()=>{
 const stops=['Cala Comte','Cala B','Cala Comte','Cala C','Cala B'].map(name=>({placeName:name,name:'Visita',day:'2026-09-10',lat:39,lon:['Cala Comte','Cala B','Cala C'].indexOf(name)}));
 const svg=memoryMapSvg(stops,{showRoute:true});
 assert.equal((svg.match(/<tspan /g)||[]).length,3);
 assert.match(svg,/>Cala Comte<\/tspan>/);
 assert.equal((svg.match(/<path stroke="#fff6e6"/g)||[]).length,4);
});

test('illustrated map animates only along a connected day and offers a still car',()=>{
 const stops=[1,2,3,4].map((lon,i)=>({lat:39,lon,day:i<2?'first':'second',name:'Stop'}));
 const svg=memoryMapSvg(stops,{showRoute:true});
 assert.match(svg,/data-land="0_30(?: |")/);
 const motion=svg.match(/<animateMotion[^>]+path="([^"]+)"/)[1];
 assert.equal(motion.split('L').length,2);
 assert.match(svg,/prefers-reduced-motion:reduce/);
 assert.doesNotMatch(memoryMapSvg(stops.slice(0,1),{showRoute:true}),/<animateMotion/);
});
