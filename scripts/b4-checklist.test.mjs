import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const contextSource=html.split('// CHECKLIST_CONTEXT_START')[1].split('// CHECKLIST_CONTEXT_END')[0];
const calendar=html.slice(html.indexOf('function tripHomeLocalDate('),html.indexOf('function deriveTripHomeState('));
const transport=html.match(/^function isLocalTransportActivity.*$/m)[0];
const counts=html.slice(html.indexOf('function checklistCounts('),html.indexOf('function renderChecklist('));
const api=runInNewContext(calendar+transport+contextSource+counts+';({deriveChecklistContext,deriveOutboundChecklistTemplates,checklistCounts,checklistOfflineRows})',
  {dashboardText:key=>key});
const trip={start_date:'2027-03-26',end_date:'2027-03-30',time_zone:'Europe/Riga'};
function context(now,overrides={}){
  return api.deriveChecklistContext({trip,flights:[],activities:[],stays:[],rentals:[],...overrides},new Date(now));
}
const flight=(departure_at,arrival_at,departure_airport_code,arrival_airport_code,flight_status='confirmed')=>(
  {departure_at,arrival_at,departure_airport_code,arrival_airport_code,flight_status}
);
function outbound(overrides={},now='2027-03-26T12:00:00Z'){
  return [...api.deriveOutboundChecklistTemplates({trip,flights:[],activities:[],stops:[],...overrides},new Date(now))];
}

test('Outbound administrative checks are conditional and use verified stop countries only',()=>{
  assert.deepEqual(outbound({trip:{...trip,name:'London, New York and Rome'}}),[]);
  assert.deepEqual(outbound({stops:[{canonical_name:'London'}]}),
    ['outbound-entry','outbound-health','outbound-adapters','outbound-currency','outbound-connectivity']);
  const keys=outbound({stops:[{country_code:'GB'},{country_code:'US'},{country_code:'LV'},{country_code:'JP'},{country_code:'GB'}]});
  assert.deepEqual(keys,['outbound-entry','outbound-entry-us','outbound-entry-gb','outbound-entry-etias','outbound-health','outbound-adapters','outbound-currency','outbound-connectivity']);
  assert.ok(outbound({trip:{...trip,experience_key:'london-2026'}}).includes('outbound-entry-gb'));
  assert.deepEqual(outbound({stops:[{country_code:'GB'}]},'2027-03-30T21:00:01Z'),[]);
});

test('Baggage checks use dated bookings with a carrier and never invent an allowance',()=>{
  assert.deepEqual(outbound({flights:[flight('2027-03-23T12:00:00Z','2027-03-23T16:00:00Z','BCN','LHR')]}),[]);
  assert.deepEqual(outbound({flights:[flight('2027-03-26T12:00:00Z','2027-03-26T16:00:00Z','BCN','LHR','planning')]}),[]);
  assert.deepEqual(outbound({flights:[flight('2027-03-26T12:00:00Z','2027-03-26T16:00:00Z','BCN','LHR')]}),['outbound-baggage']);
  assert.deepEqual(outbound({activities:[{activity_type:'transport',transport_mode:'taxi',reservation_status:'reserved'}]}),[]);
  assert.deepEqual(outbound({activities:[{activity_type:'transport',transport_mode:'train',reservation_status:'confirmed'}]}),['outbound-baggage']);
});

test('Date-only returns use the two preceding calendar days in the trip zone, after trip start',()=>{
  assert.equal(context('2027-03-27T21:59:59Z').highlight,false);
  assert.equal(context('2027-03-27T22:00:00Z').highlight,true);
  assert.equal(context('2027-03-30T21:00:00Z').highlight,false);
  assert.equal(context('2027-03-27T22:00:00Z',{trip:{...trip,start_date:'2027-03-29'}}).highlight,false);
  assert.equal(context('2027-03-29T04:00:00Z',{trip:{...trip,time_zone:null}}).highlight,false);
});

test('Confirmed reciprocal flight opens the window precisely 48 hours before departure, with connections',()=>{
  const flights=[
    flight('2027-03-26T08:00:00Z','2027-03-26T12:00:00Z','BCN','RIX'),
    flight('2027-03-30T08:00:00Z','2027-03-30T09:00:00Z','RIX','VNO'),
    flight('2027-03-30T10:15:00Z','2027-03-30T13:00:00Z','VNO','BCN'),
    flight('2027-03-30T05:30:00Z','2027-03-30T07:00:00Z','RIX','VNO','cancelled')
  ];
  assert.equal(context('2027-03-28T07:59:59Z',{flights}).highlight,false);
  assert.equal(context('2027-03-28T08:00:00Z',{flights}).highlight,true);
  assert.equal(context('2027-03-30T08:00:00Z',{flights}).highlight,false);
  assert.ok(context('2027-03-26T15:00:00Z',{flights}).templates.includes('return-flight'));
  const ambiguous=[...flights,flight('2027-03-30T11:00:00Z','2027-03-30T13:00:00Z','RIX','BCN','reserved')];
  assert.equal(context('2027-03-28T06:00:00Z',{flights:ambiguous}).highlight,true,'Ambiguous routes fall back to the date');
});

test('Suggestions use only the last leg, known reservations and existing types without inventing logistics',()=>{
  const activities=[
    {activity_type:'transport',reservation_status:'reserved',start_at:'2027-03-30T08:00:00+03:00'},
    {activity_type:'restaurant',reservation_status:'confirmed',start_at:'2027-03-30T11:00:00+03:00'}
  ];
  const stays=[{reservation_status:'confirmed',check_out_date:'2027-03-30'}];
  const rentals=[{reservation_status:'reserved',return_at:'2027-03-30T08:00:00+03:00'}];
  assert.deepEqual([...context('2027-03-26T00:00:00Z',{activities,stays,rentals}).templates],
    ['return-transport','return-checkout','return-car','return-bookings']);
  const flights=[flight('2027-03-30T08:00:00Z','2027-03-30T12:00:00Z','RIX','BCN','cancelled')];
  assert.deepEqual([...context('2027-03-26T00:00:00Z',{flights,stays:[{reservation_status:'confirmed'}],rentals:[{reservation_status:'planning',return_at:rentals[0].return_at}]}).templates],
    []);
});

test('Old offline copies show both return basics except already present or dismissed keys',()=>{
  assert.deepEqual([...api.checklistOfflineRows([])].map(row=>[row.template_key,row.done]),[['return-pack',false],['return-documents',false]]);
  const cached=[
    {template_key:'return-pack',dismissed:true},
    {template_key:'return-documents',phase:'return',text:'Personals',done:true}
  ];
  assert.deepEqual([...api.checklistOfflineRows(cached)],cached);
});

test('Legacy rows keep outbound progress and dismissals never contribute to either phase',()=>{
  const result=api.checklistCounts([
    {done:true},{phase:'outbound',done:false},{phase:'return',done:true},
    {phase:'return',done:false},{phase:'return',done:true,dismissed:true}
  ]);
  assert.deepEqual(JSON.parse(JSON.stringify(result)),{outbound:{done:1,total:2},return:{done:1,total:2}});
});
