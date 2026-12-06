import assert from 'node:assert/strict';
import test from 'node:test';
import {budgetCopy,budgetPresentation} from '../domain/tb-budget-view.mjs';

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
  assert.deepEqual(view.categories[1],{label:text.car_rental,amounts:[],unknown:true});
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
