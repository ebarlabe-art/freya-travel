import test from 'node:test';
import assert from 'node:assert/strict';
import {collectMemoryMapPoints,memoryMapDays,visibleMemoryMapPoints,memoryMapGeometry,memoryMapSvg,memoryMapLink} from '../domain/trip-memory-map.mjs';
const place=(name,latitude,longitude,coordinate_role='exact_location')=>({provider:'geoapify',provider_place_id:'fixture-'+name,canonical_name:name,latitude,longitude,country_code:'ES',coordinate_role,attribution:'Fixture map'});
const snapshot=(title,points)=>({version:1,input:{title,location_name:null,address:null,city:null},points:points.map((p,i)=>({id:'p'+i,query:p.canonical_name,status:'resolved',place:p}))});
test('C3 shows confirmed actual visits by default and labels plans explicitly',()=>{
 const title='Mirador',loc=place('Mirador',42.71,0.88);
 const points=collectMemoryMapPoints({manual:[{id:'m1',title,location_name:null,address:null,city:null,status:'completed',local_date:'2026-09-10',location_points:snapshot(title,[loc])},{id:'m2',title:'Passeig',location_name:null,address:null,city:null,status:'planned',local_date:'2026-09-11',location_points:snapshot('Passeig',[place('Passeig',42.70,0.87)])}],tripTimeZone:'Europe/Madrid'});
 assert.equal(points.length,2);
 assert.equal(visibleMemoryMapPoints(points).length,1);
 assert.equal(visibleMemoryMapPoints(points,{includePlanned:true}).length,2);
 assert.deepEqual(memoryMapDays(points),['2026-09-10','2026-09-11']);
 assert.equal(visibleMemoryMapPoints(points,{day:'2026-09-11'}).length,0);
 assert.equal(points[0].visited,true);
});
test('C3 refuses unverified or stale locations; never infers completed from past date',()=>{
 const p=collectMemoryMapPoints({manual:[{id:'m',title:'Old trip',status:'planned',local_date:'2020-01-01',location_points:snapshot('Old trip',[place('Unverified',null,10)])},{id:'m2',title:'Changed',status:'completed',location_name:'New place',location_points:snapshot('Changed',[place('Old',42.1,1.1)])}],activities:[{id:'a',title:'Cancelled',reservation_status:'cancelled',completed_at:'2026-01-01',latitude:42,longitude:1}],accommodations:[{id:'h',name:'Hotel',latitude:42.5,longitude:1.2,check_in_date:'2026-09-10'}]});
 assert.equal(p.length,1);assert.equal(p[0].source,'accommodation');assert.equal(p[0].visited,false);
});
test('C3 accepts verified activities, accommodation check-ins, and local timezone',()=>{
 const p=collectMemoryMapPoints({activities:[{id:'a',title:'Visit',completed_at:'2026-09-10T23:45:00Z',start_at:'2026-09-10T23:00:00Z',time_zone:'Europe/Madrid',latitude:42.1,longitude:1.1}],accommodations:[{id:'h',name:'Casa',latitude:42.2,longitude:1.2,check_in_date:'2026-09-11',check_in_completed_at:'2026-09-11T12:00:00Z'}]});
 assert.equal(p.length,2);assert.ok(p.every(x=>x.visited));assert.deepEqual(memoryMapDays(p),['2026-09-11']);
});
test('C3 map schematic is geographic, links are safe, not a fictional road track',()=>{
 const p=[{id:'one',title:'<script>',latitude:42,longitude:1,visited:true},{id:'two',title:'B',latitude:43,longitude:2,visited:true}];
 const model=memoryMapGeometry(p);
 assert.equal(model.dots.length,2);assert.match(model.path,/M\d+/);
 assert.match(memoryMapSvg(p),/No és un mapa de carreteres/);
 assert.equal(memoryMapLink(p[0]),'https://www.google.com/maps/search/?api=1&query=42%2C1');
});
