import test from 'node:test';
import assert from 'node:assert/strict';
import {transportCandidates,transportMatch,groupStoredTransportCards,transportJourneyCopy,transportTicketId} from '../domain/transport-journey.mjs';
import {agendaConflictAnalysis,importantConflicts} from '../domain/itinerary-conflict-review.mjs';
import {normalizeImportProposal} from '../domain/import-proposal.mjs';
import {importAiFields,importResponseSchema,modelResultToProposal} from '../supabase/functions/import-reservation/extractor.mjs';

const bus={
 trip_id:'riga-demo', id:'ticket-a', title:'Riga → Tallinn', activity_type:'transport',
 transport_mode:'bus', provider:'Synthetic Express', transport_service_number:'T12',
 transport_origin_city:'Riga',transport_destination_city:'Tallinn',
 start_at:'2027-01-03T08:00:00Z',end_at:'2027-01-03T12:00:00Z',reservation_status:'reserved',
 transport_passengers:'Traveler A', transport_seat:'04A',booking_reference:'A123',amount:25,currency:'EUR',
};
const second={...bus,id:'ticket-b',transport_passengers:'Traveler B',transport_seat:'04B',booking_reference:'B123'};
const itineraryItem=row=>({key:'activity:'+row.id,tripId:row.trip_id,sourceId:row.id,sourceType:'activity',transportTicket:true,
 transportJourneyId:row.transport_journey_id||null,title:row.title,startsAt:row.start_at,endsAt:row.end_at,timingKind:'exact',status:row.reservation_status,
 documents:[{role:'ticket',documentId:'document-'+row.id}]});
const conflicts=rows=>importantConflicts(agendaConflictAnalysis(rows.map(itineraryItem))).filter(issue=>issue.code==='overlap');

test('Riga–Tallinn keeps passengers, seats, localizers and two identical individual fares distinct',()=>{
 assert.equal(transportMatch(second,bus),'exact');
 assert.deepEqual(groupStoredTransportCards([bus,second]).map(g=>g.tickets.length),[1,1]);
 assert.equal(conflicts([bus,second]).length,1,'legacy match needs explicit confirmation before grouping');
 const linked={...second,transport_journey_id:bus.id};
 const grouped=groupStoredTransportCards([linked,bus]);
 assert.equal(grouped.length,1);
 assert.equal(grouped[0].journey.id,bus.id);
 assert.deepEqual(grouped[0].tickets.map(row=>row.transport_seat),['04B','04A']);
 assert.equal(conflicts([bus,linked]).length,0);
 const actualOverlap={...bus,id:'different-bus',transport_service_number:'T13'};
 assert.equal(conflicts([bus,linked,actualOverlap]).length,1);
 assert.equal(transportMatch(actualOverlap,bus),null);
 assert.deepEqual(transportCandidates(actualOverlap,[bus,linked]),[]);
 const withoutMain=agendaConflictAnalysis([itineraryItem({...bus,reservation_status:'cancelled'}),itineraryItem(linked)]);
 assert.equal(withoutMain.combined.items[0].sourceId,linked.id,'active ticket remains visible when the main booking is cancelled');
});

test('same time alone cannot match; incomplete operator identity requires a choice',()=>{
 const ambiguous={...second,transport_service_number:null};
 assert.equal(transportCandidates(ambiguous,[bus])[0].match,'possible');
 for(const patch of [{trip_id:'another-trip'},{transport_destination_city:'Tartu'},{provider:'Different company'},
  {start_at:'2027-01-04T08:00:00Z'},{end_at:'2027-01-03T13:00:00Z'},
  {transport_origin_city:null,transport_destination_city:null,title:'Bus',provider:null,transport_service_number:null}]){
  assert.equal(transportMatch({...second,...patch},bus),null);
 }
});

test('the existing reservation contract accepts evidenced passenger and fare details; import retry identity is stable',async()=>{
 const fields=Object.fromEntries(Object.entries({title:bus.title,transport_passengers:bus.transport_passengers,amount:25,currency:'EUR'})
  .map(([name,value])=>[name,{value,confidence:'high',evidence:[{kind:'text',excerpt:String(value),page:1}]}]));
 for(const name of Object.keys(fields))assert.ok(importAiFields.local_transport.includes(name));
 const source={kind:'document',document_id:'11111111-1111-4111-8111-111111111111'};
 const model={fields:Object.entries(fields).map(([name,value])=>({name,value:String(value.value),confidence:'high',evidence_excerpt:String(value.value)})),warnings:[]};
 const oldContract={target_type:'local_transport',source};
 assert.deepEqual(Object.keys(modelResultToProposal(model,oldContract).fields),['title']);
 assert.ok(!importResponseSchema('local_transport').properties.fields.items.properties.name.enum.includes('transport_passengers'));
 assert.deepEqual(Object.keys(modelResultToProposal(model,{...oldContract,transportTickets:true}).fields),Object.keys(fields));
 const proposal=normalizeImportProposal({schema_version:1,target_type:'local_transport',source,fields});
 assert.equal(proposal.fields.transport_passengers.value,'Traveler A');
 assert.equal(proposal.fields.amount.value,25);
 const a=await transportTicketId(bus.trip_id,'doc-a');
 assert.equal(await transportTicketId(bus.trip_id,'doc-a'),a);
 assert.notEqual(await transportTicketId(bus.trip_id,'doc-b'),a);
 for(const language of ['ca','es','en','fr','it'])assert.ok(Object.values(transportJourneyCopy(language)).every(Boolean));
});
