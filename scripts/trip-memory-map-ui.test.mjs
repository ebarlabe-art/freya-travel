import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8'),fallback=readFileSync(new URL('../404.html',import.meta.url),'utf8');
const packagePages=readFileSync(new URL('./package-pages.mjs',import.meta.url),'utf8'),sw=readFileSync(new URL('../sw.js',import.meta.url),'utf8');
test('C3 links one existing memory map view from Records and Travel Book without new application',()=>{
 assert.match(html,/id="genericPastRecordsSection"[\s\S]*?data-open="memoryMapView"/);
 assert.match(html,/id="travelBookView"[\s\S]*?data-open="memoryMapView"/);
 assert.match(html,/id="memoryMapView"/);
 assert.match(html,/GENERIC_ALLOWED_VIEWS=new Set\(\['memoryMapView'/);
 assert.match(html,/loadMemoryMapView\(\)/);
});
test('C3 is read-only and excludes GPS and auto-geocoding',()=>{
 const source=html.slice(html.indexOf('// C3 · The memory map'),html.indexOf('async function loadTravelBookView()'));
 assert.ok(source.length>500);
 assert.match(source,/trip_itinerary_items/);assert.match(source,/trip_activities/);assert.match(source,/trip_accommodations/);
 assert.doesNotMatch(source,/getCurrentPosition|watchPosition|functions\.invoke|\.insert\(|\.upsert\(|\.update\(|\.delete\(/);
 assert.match(source,/includePlanned:false/);
 assert.match(source,/tripRequestIsCurrent\(tripId,generation\)/);
});
test('C3 worker-free PWA includes module, release and entry parity',()=>{
 assert.match(packagePages,/'trip-memory-map\.mjs'/);
 assert.match(sw,/'\.\/domain\/trip-memory-map\.mjs'/);
 assert.match(sw,/freya-travel-release-6444-v102/);
 assert.match(html,/pwa-memory-maps-v102/);
 assert.equal(html,fallback);
});
