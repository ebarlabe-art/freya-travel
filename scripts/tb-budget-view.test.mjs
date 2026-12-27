import assert from 'node:assert/strict';
import test from 'node:test';
import {budgetCopy,budgetPresentation,budgetTiles} from '../domain/tb-budget-view.mjs';

const empty={currencies:[],categories:[],unknown_categories:{},mixed_payment_currency:false,settings:null};

test('shows an honest empty state and distinguishes a zero price from unknown amounts',()=>{
  const text=budgetCopy('ca');
  assert.deepEqual(budgetPresentation(empty,'ca').notices,[text.empty]);
  const view=budgetPresentation({...empty,
    currencies:[{currency:'EUR',projected:0,confirmed:0,paid:null}],
    categories:[{category:'activity',currency:'EUR',projected:0}],
    unknown_categories:{car_rental:1},
    settings:{target_amount:100,maximum_amount:200,currency:'EUR'},
  },'ca');
  assert.match(view.currencies[0].projected,/^0,00/);
  assert.match(view.currencies[0].confirmed,/^0,00/);
  assert.equal(view.currencies[0].paid,'—');
  assert.deepEqual(view.notices,[text.unpriced]);
  assert.equal(view.objective[2][0],text.margin);
  assert.deepEqual(view.categories[1],{category:'car_rental',label:text.car_rental,amounts:[],unknown:true,share:null,lines:[]});
});

test('keeps projected, confirmed and paid currencies apart and omits an incomparable margin',()=>{
  const text=budgetCopy('en');
  const view=budgetPresentation({...empty,
    currencies:[{currency:'USD',projected:null,confirmed:null,paid:50},{currency:'EUR',projected:130,confirmed:130,paid:30}],
    categories:[{category:'flight',currency:'USD',paid:50},{category:'flight',currency:'EUR',projected:130}],
    mixed_payment_currency:true,
    settings:{target_amount:100,maximum_amount:120,currency:'EUR'},
  },'en');
  assert.equal(view.currencies[0].currency,'EUR');
  assert.equal(view.currencies[1].projected,'—');
  assert.match(view.currencies[1].paid,/USD.*50/);
  assert.equal(view.objective.length,2);
  assert.deepEqual(view.notices,[text.foreign,text.mixed]);
  assert.match(view.categories[0].amounts[1],/^Paid USD.*50/);
  assert.ok(budgetPresentation({...empty,currencies:[{currency:'EUR',projected:130}],
    settings:{target_amount:100,maximum_amount:120,currency:'EUR'}},'en').notices.includes(text.overMaximum));
});

test('provides all budget and expense entry labels in the five supported languages',()=>{
  const copies=['ca','es','en','fr','it'].map(budgetCopy);
  for(const copy of copies)assert.ok(Object.values(copy).every(value=>typeof value==='string'&&value.length>0));
  assert.equal(new Set(copies.map(copy=>copy.add)).size,5);
  assert.equal(new Set(copies.map(copy=>copy.noBooking)).size,5);
});

test('progress only for complete comparable amounts and a positive denominator',()=>{
  const data={...empty,settings:{currency:'EUR',target_amount:100},
    currencies:[{currency:'EUR',projected:120}],categories:[{currency:'EUR',category:'flight',projected:30}]};
  for(const lang of ['ca','es','en','fr','it']){
    const view=budgetPresentation(data,lang);
    assert.equal(view.targetRatio,1.2);
    assert.equal(view.categories[0].share,.25);
    for(const override of [{mixed_payment_currency:true},{unknown_categories:{activity:1}},
      {currencies:[...data.currencies,{currency:'USD',projected:10}]},{settings:{currency:'USD',target_amount:100}}]){
      const partial=budgetPresentation({...data,...override},lang);
      assert.equal(partial.targetRatio,null);
      assert.equal(partial.categories[0].share,null);
    }
    assert.equal(budgetPresentation({...data,settings:{currency:'EUR',target_amount:0}},lang).targetRatio,null);
  }
});

test('ME-06.1 category and balance tiles distinguish a linked receipt from a known price in all languages',()=>{
  const booking={kind:'accommodation',category:'accommodation',id:'room',currency:null,projected:null,confirmed:null};
  const receipt={id:'p',booking_kind:'accommodation',booking_id:'room',amount:150,currency:'EUR'};
  const amounts={currency:'EUR',projected:150,paid:150,confirmed:null};
  const data={...empty,unknown_categories:{accommodation:1},bookings:[booking],payments:[receipt],
    currencies:[amounts],categories:[{category:'accommodation',...amounts}]};
  for (const lang of ['ca','es','en','fr','it']) {
    const view=budgetPresentation(data,lang);
    assert.equal(view.categories[0].unknown,true);
    assert.equal(view.schedule[0].state,'review');
    assert.equal(budgetTiles(data,view,lang)[0].tiles[3].amount,'—');
    assert.ok(view.notices[0].includes(budgetCopy(lang).accommodation));
  }
  Object.assign(booking,{currency:'EUR',projected:500,confirmed:500});
  for (const row of [...data.currencies,...data.categories]) Object.assign(row,{projected:500,confirmed:500});
  data.unknown_categories={};
  const view=budgetPresentation(data,'ca');
  assert.deepEqual(view.notices,[]);
  assert.equal(view.categories[0].unknown,false);
  assert.match(view.categories[0].lines.at(-1)[1],/^350,00/);
  assert.match(budgetTiles(data,view,'ca')[0].tiles[3].amount,/^350,00/);
});

test('ME-06 Riga and Tallinn: paid subtotal is not presented as the final trip total',()=>{
  const data={...empty,settings:null,unknown_categories:{accommodation:1,flight:1},
    bookings:[
      {kind:'accommodation',category:'accommodation',id:'room',currency:null,confirmed:null,projected:null},
      {kind:'flight',category:'flight',id:'flight',currency:null,confirmed:null,projected:null},
      {kind:'activity',category:'activity',id:'activity',currency:'EUR',confirmed:571.58,projected:571.58},
    ],
    payments:[
      {id:'p1',booking_kind:'accommodation',booking_id:'room',amount:653.01,currency:'EUR'},
      {id:'p2',booking_kind:'flight',booking_id:'flight',amount:515.70,currency:'EUR'},
      {id:'p3',booking_kind:'activity',booking_id:'activity',amount:571.58,currency:'EUR'},
    ],
    currencies:[{currency:'EUR',projected:1740.29,paid:1740.29,confirmed:571.58}]};
  const view=budgetPresentation(data,'ca');
  const tiles=budgetTiles(data,view,'ca')[0].tiles;
  assert.equal(tiles[1].label,'Subtotal conegut');
  assert.equal(tiles[1].lines[0][0],'Preus confirmats');
  assert.equal(tiles[1].amount,tiles[2].amount);
  assert.equal(tiles[3].amount,'—');
  const full={...data,unknown_categories:{},bookings:data.bookings.map((row,i)=>({...row,currency:'EUR',confirmed:data.payments[i].amount,projected:data.payments[i].amount})),
    currencies:[{currency:'EUR',projected:1740.29,paid:1740.29,confirmed:1740.29}]};
  const complete=budgetTiles(full,budgetPresentation(full,'ca'),'ca')[0].tiles;
  assert.equal(complete[1].label,'Total previst');
  assert.match(complete[3].amount,/^0,00/);
});

test('ME-06 four tiles and categories use the same validated native-currency ledger, not stale server aggregates',()=>{
 const rows=['a','b'].map(id=>({id,kind:'flight',category:'flight',currency:'EUR',confirmed:100,projected:100}));
 const receipt={id:'receipt',currency:'EUR',amount:160,budget_parts:{'flight|a':8000,'flight|b':8000}};
 const data={...empty,bookings:rows,payments:[receipt,{...receipt}],
   currencies:[{currency:'EUR',projected:320,confirmed:200,paid:320}],
   categories:[{category:'flight',currency:'EUR',projected:320,confirmed:200,paid:320}],
   mixed_payment_currency:true};
 const before=structuredClone(data);
 const view=budgetPresentation(data,'ca'),tiles=budgetTiles(data,view,'ca')[0].tiles;
 assert.deepEqual(view.notices,[]);
 assert.match(tiles[1].amount,/200,00/);
 assert.match(tiles[2].amount,/160,00/);
 assert.match(tiles[3].amount,/40,00/);
 assert.match(view.categories[0].amounts[0],/200,00/);
 assert.deepEqual(data,before);
});

test('ME-06 invalid allocation stays a paid receipt but has no reliable pending price or false FX warning',()=>{
 const data={...empty,bookings:[{id:'a',kind:'flight',category:'flight',currency:'EUR',confirmed:100,projected:100},
   {id:'b',kind:'flight',category:'flight',currency:'EUR',confirmed:100,projected:100}],
   payments:[{id:'bad',currency:'EUR',category:'flight',amount:100,budget_parts:{'flight|a':10000,'flight|b':10000}}],
   currencies:[{currency:'EUR',paid:200,projected:200,confirmed:200}],mixed_payment_currency:true};
 const view=budgetPresentation(data,'ca'),tiles=budgetTiles(data,view,'ca')[0].tiles;
 assert.match(tiles[1].amount,/100,00/);
 assert.match(tiles[2].amount,/100,00/);
 assert.equal(tiles[3].amount,'—');
 assert.ok(view.notices.some(text=>text.includes('vincles per revisar')));
 assert.ok(!view.notices.includes(budgetCopy('ca').mixed));
 assert.equal(view.targetRatio,null);
});

test('ME-06 load scope only from an unambiguous matching cost; no evidence or payment writes',async()=>{
 const {loadOperationalBudget}=await import('../domain/tb-budget-view.mjs');
 const a={kind:'flight',id:'a',category:'flight',confirmed:216,projected:216,currency:'EUR'};
 const b={...a,id:'b',confirmed:null,projected:null,currency:null};
 const scope={budget_purchase_v1:{members:['flight|a','flight|b']}};
 const cost={source_kind:'flight',source_id:'a',confirmed_amount:216,currency:'EUR',scope,revision:7};
 const payload={...empty,bookings:[a,b],payments:[{id:'p',currency:'EUR',amount:216,booking_kind:'flight',booking_id:'a'}],
  currencies:[{currency:'EUR',paid:216}],unknown_categories:{flight:1}};
 let costs=[cost];
 const client={rpc:async()=>({data:structuredClone(payload)}),from(table){
   assert.equal(table,'trip_component_costs');return {select(){return this},eq(key,value){assert.deepEqual([key,value],['trip_id','trip']);return Promise.resolve({data:costs})}};
 }};
 const data=await loadOperationalBudget(client,'trip');
 const view=budgetPresentation(data,'ca'),tiles=budgetTiles(data,view,'ca')[0].tiles;
 assert.equal(data.priceScopeSupport,true);
 assert.equal(view.notices.length,0);
 assert.equal(tiles[1].label,'Total previst');
 assert.match(tiles[3].amount,/0,00/);
 costs=[cost,{...cost,revision:8}];
 const ambiguous=budgetPresentation(await loadOperationalBudget(client,'trip'),'ca');
 assert.equal(ambiguous.schedule.some(item=>item.coveredBy),false);
 assert.ok(ambiguous.notices.length);
});
