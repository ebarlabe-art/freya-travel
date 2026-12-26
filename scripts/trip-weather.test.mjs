import test from 'node:test';
import assert from 'node:assert/strict';
import {weatherPlan,dailyValues,weatherCopy} from '../domain/trip-weather.mjs';

const dates=Array.from({length:8},(_,i)=>new Date(Date.UTC(2026,11,26+i)).toISOString().slice(0,10));
const stops=[{canonical_name:'Riga',country_code:'LV'},{canonical_name:'Tallinn',country_code:'EE'}];
const local=(iso,timeZone)=>{
  if(!iso)return null;
  const stamp=new Intl.DateTimeFormat('sv-SE',{dateStyle:'short',timeStyle:'short',timeZone}).format(new Date(iso));
  return {date:stamp.slice(0,10),time:stamp.slice(-5)};
};
const plan=options=>weatherPlan({dates,local,stops,stays:[],flights:[],activities:[],manual:[],...options});
const cities=day=>day.visits.map(v=>v.place.city);
const bus={transport_origin_city:'Riga',transport_destination_city:'Tallinn',start_at:'2026-12-29T08:00Z',
  end_at:'2026-12-29T12:30Z',time_zone:'Europe/Riga',transport_arrival_time_zone:'Europe/Tallinn'};

test('Riga → Tallinn across years, including the local transfer windows',()=>{
  const days=plan({activities:[bus,bus]});
  assert.deepEqual(days.map(cities),[['Riga'],['Riga'],['Riga'],['Riga','Tallinn'],['Tallinn'],['Tallinn'],['Tallinn'],['Tallinn']]);
  assert.equal(days[3].visits[0].until,'10:00');
  assert.equal(days[3].visits[1].since,'14:30');
  assert.equal(days[7].visits[0].place,days[3].visits[1].place);
});
test('single stop, unassigned dates, cancellation and dated stays',()=>{
  assert.ok(plan({stops:stops.slice(0,1)}).every(day=>cities(day).join()==='Riga'));
  assert.ok(plan({activities:[{...bus,reservation_status:'cancelled'}]}).every(day=>!day.visits.length));
  const stays=[{city:'Riga',check_in_date:dates[0],check_out_date:dates[3]},
    {city:'Tallinn',check_in_date:dates[3],check_out_date:dates[7]}];
  assert.deepEqual(plan({stays}).map(cities),plan({activities:[bus]}).map(cities));
  const trip=plan({stays,activities:[{city:'Sigulda',start_at:'2026-12-26T23:00Z',time_zone:'Europe/Riga'}]});
  assert.deepEqual(cities(trip[1]).sort(),['Riga','Sigulda']);
  assert.deepEqual(cities(trip[2]),['Riga']);
});
test('overnight flight uses each local calendar, never the device date',()=>{
  const flights=[{departure_city:'Lisboa',arrival_city:'Tallinn',departure_time_zone:'Europe/Lisbon',
    arrival_time_zone:'Europe/Tallinn',departure_at:'2026-12-26T20:00Z',arrival_at:'2026-12-26T23:00Z'}];
  const days=plan({flights});
  assert.deepEqual(cities(days[0]),['Lisboa']);
  assert.deepEqual(cities(days[1]),['Tallinn']);
  assert.equal(days[1].visits[0].since,'01:00');
});
test('manual excursion moves without moving other days',()=>{
  const manual=[{city:'Sigulda',local_date:dates[1]}];
  assert.deepEqual(cities(plan({manual})[1]),['Sigulda']);
  manual[0].local_date=dates[2];
  assert.deepEqual(cities(plan({manual})[1]),[]);
  assert.deepEqual(cities(plan({manual})[2]),['Sigulda']);
});
test('respect returned horizon and missing values in all five languages',()=>{
  const daily={time:[dates[0]],temperature_2m_max:[0],temperature_2m_min:[null],precipitation_probability_max:[null]};
  assert.equal(dailyValues(daily,dates[1]),null);
  const day=dailyValues(daily,dates[0]);
  assert.equal(day.max,0);
  assert.equal(day.min,null);
  assert.equal(day.rain,null);
  const copies=['ca','es','en','fr','it'].map(weatherCopy);
  assert.equal(new Set(copies.map(c=>c.title)).size,5);
  for(const copy of copies){
    assert.equal(copy.advice(day),'');
    assert.ok(copy.describe(71));
    assert.ok(copy.advice({rain:80}));
  }
});
