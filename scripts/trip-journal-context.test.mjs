import test from 'node:test';
import assert from 'node:assert/strict';
import {journalContextSources,journalContextLinkKey,journalPhotoLabel} from '../domain/trip-journal.mjs';
test('uses explicit photo dates and keeps undated photos undated',()=>{
 const sources=journalContextSources({
  photos:[{id:'p1',title:'Mirador'},{id:'p2',title:'Foto sense context'}],
  photoMetadata:[{document_id:'p1',local_date:'2027-08-24'}]
 });
 assert.equal(sources.find(s=>s.id==='p1').day,'2027-08-24');
 assert.equal(sources.find(s=>s.id==='p2').day,null);
 assert.equal(sources.find(s=>s.id==='p2').label,'Foto sense context');
});
test('derives activity day only from its existing time zone and event time',()=>{
 const [event]=journalContextSources({
  activities:[{id:'a',title:'Passeig',venue_name:'Centre',start_at:'2027-08-23T22:30:00Z',time_zone:'Asia/Colombo'}]
 }).filter(s=>s.kind==='activity');
 assert.equal(event.day,'2027-08-24');
 assert.equal(event.label,'Passeig · Centre');
});
test('reuses place names and excludes cancelled itinerary items',()=>{
 const sources=journalContextSources({
  itinerary:[{id:'i',title:'Visita al temple',location_name:'Temple',local_date:'2027-08-24',status:'planned'},
    {id:'x',title:'Cancel·lat',status:'cancelled'}]
 });
 assert.deepEqual(sources.map(s=>s.id),['i']);
 assert.equal(sources[0].label,'Temple · Visita al temple');
 assert.equal(sources[0].day,'2027-08-24');
});
test('maps typed identifiers without confusing same uuid in different source types',()=>{
 const photo={photo_document_id:'shared'},activity={activity_id:'shared'},plan={itinerary_item_id:'shared'};
 assert.equal(journalContextLinkKey(photo),'photo:shared');
 assert.equal(journalContextLinkKey(activity),'activity:shared');
 assert.equal(journalContextLinkKey(plan),'itinerary:shared');
 assert.equal(journalContextLinkKey({}),null);
});

test('photo picker keeps source path in memory and replaces opaque identifiers with readable labels',()=>{
 const source=journalContextSources({
  photos:[{id:'p',title:'839475638294758392475839',file_path:'trip/photos/p.jpg'}],
  photoMetadata:[{document_id:'p',local_date:'2027-08-24'}]
 })[0];
 assert.equal(source.label,'Foto · 2027-08-24');
 assert.equal(source.path,'trip/photos/p.jpg');
 assert.equal(journalPhotoLabel({title:'Mirador de Sigiriya'},null),'Mirador de Sigiriya');
 assert.equal(journalPhotoLabel({title:'839475638294758392475839'},null),'Foto sense títol');
});
