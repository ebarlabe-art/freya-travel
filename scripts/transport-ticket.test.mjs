import test from 'node:test';
import assert from 'node:assert/strict';
import {transportTicketProposal} from '../domain/transport-ticket.mjs';
import {normalizeImportProposal} from '../domain/import-proposal.mjs';
import {existingPassengerTicket} from '../domain/transport-journey.mjs';

const source={kind:'document',document_id:'test',mime_type:'application/pdf'};
const page=(name,seat,fare='12.45 EUR')=>({text:[
 'Passenger name: '+name,'Departure: Alpha Station Tuesday, 08.06.2027 09:00',
 'Arrival: Beta Station Tuesday, 08.06.2027 10:30','Bus line no: 42 (Alpha - Beta)',
 'Platform: 2','Seat: '+seat,'Brand: Test Operator','Class: Standard',
 'Ticket price (VAT 0%): '+fare,'Total: '+fare,'QR number: DO-NOT-COPY'
].join('\n')});
const a=page('Example One','2A'),b=page('Example Two','2B');
test('two passenger tickets with a repeated page form one reviewable fare, no payment or QR',()=>{
 const reading=transportTicketProposal([a,b,a],source);
 assert.ok(reading.complete);
 const p=normalizeImportProposal(reading.proposal);
 assert.equal(p.fields.transport_passengers.value,'Example One · Example Two');
 assert.equal(p.fields.transport_seat.value,'2A · 2B');
 assert.equal(p.fields.people_count.value,'2');
 assert.equal(p.fields.amount.value,'24.90');
 assert.equal(reading.travelClass,'Standard');
 assert.doesNotMatch(JSON.stringify(p),/DO-NOT-COPY|paid|payment/);
});
test('never sum mixed currencies, incomplete evidence or conflicting fares',()=>{
 for(const other of [page('Example Two','2B','10.00 USD'),{text:b.text.replace('Ticket price','Unknown')}]){
  assert.equal(transportTicketProposal([a,other],source).proposal.fields.amount,undefined);
 }
 assert.equal(transportTicketProposal([a,page('Example One','2A','99.00 EUR')],source),null);
});
test('scans, conflicting journeys and ambiguous seats require the original visual reader',()=>{
 for(const other of [{text:''},{text:b.text.replace('09:00','13:00')},page('Example Two','2A')]){
  assert.equal(transportTicketProposal([a,other],source),null);
 }
 const draft=transportTicketProposal([{text:'Bus line no: 28\nSeat: 2A'}],source);
 assert.equal(draft.complete,false);
 assert.equal(draft.proposal.fields.transport_seat.value,'2A');
 assert.equal(draft.proposal.fields.amount,undefined);
});
test('a different document with identical passengers and seats is distinguished from a new passenger',()=>{
 const draft={trip_id:'test',transport_mode:'bus',transport_service_number:'42',provider:'Example',transport_origin_city:'Alpha',
  transport_destination_city:'Beta',start_at:'2027-06-08T09:00Z',transport_passengers:'Example One',transport_seat:'2A'};
 const saved={...draft,id:'existing'};
 assert.equal(existingPassengerTicket(draft,[saved]),saved);
 for(const changes of [{transport_seat:'2B'},{transport_passengers:'Example Two'},{transport_service_number:'43'}])
  assert.equal(existingPassengerTicket({...draft,...changes},[saved]),null);
});
