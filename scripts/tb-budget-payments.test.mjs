import test from 'node:test';
import assert from 'node:assert/strict';
import {budgetSchedule, budgetEquivalents, manualRate} from '../domain/tb-budget-payments.mjs';
import {dueAlert, paymentCopy} from '../domain/tb-budget-payments-ui.mjs';

const today = '2027-03-26';
const rates = {rates:{EUR:1, USD:1.25, GBP:0.8, LKR:350, MVR:18}};
const stay = {kind:'accommodation',id:'stay',currency:'EUR',confirmed:120,projected:120,due_date:today};
const payment = {id:'p',currency:'EUR',amount:40,booking_kind:stay.kind,booking_id:stay.id};
const budget = (bookings,payments) => ({settings:{currency:'EUR'},bookings,payments,unknown_categories:{}});
function totals(data,snapshot=rates) {
  return budgetEquivalents(data,budgetSchedule(data,today),snapshot);
}

test('Riga + Tallinn: due dates are calendar days, completed and undated bookings are separate',()=>{
  const data = budget([
    {...stay,id:'later',due_date:'2027-04-03'}, {...stay,id:'none',due_date:null},
    {...stay,id:'week',due_date:'2027-04-02'}, {...stay,id:'old',due_date:'2027-03-25'},
    {...stay,id:'paid',due_date:'2027-03-22'}, stay,
  ],[payment,{...payment,id:'p2',amount:80},{...payment,id:'p3',booking_id:'paid',amount:120}]);
  const rows = budgetSchedule(data,today);
  assert.deepEqual(rows.map(row=>row.status),['overdue','imminent','future','undated','completed','completed']);
  assert.equal(rows.find(row=>row.id==='stay').paid,12000);
  assert.equal(rows.find(row=>row.id==='stay').remaining,0);
  assert.match(dueAlert(rows,paymentCopy('ca')),/2$/);
  assert.equal(budgetSchedule(budget([stay],[]),today)[0].status,'imminent');
});

test('one shared payment, two travellers, plus an unlinked expense and an overpayment',()=>{
  const split_shares = [{user_id:'a',amount_cents:2000},{user_id:'b',amount_cents:2000}];
  const data = budget([stay],[{...payment,split_shares},{id:'meal',amount:10,currency:'EUR'}]);
  assert.deepEqual([totals(data).projected,totals(data).paid,totals(data).remaining],[13000,5000,8000]);
  data.payments.push({...payment,id:'p2',amount:90});
  assert.equal(totals(data).projected,14000);
  assert.equal(totals(data).remaining,0);
});

test('Sri Lanka + Maldives: consolidate outstanding balances and individual payments at their own rate',()=>{
  const data = budget([
    {...stay,currency:'USD',confirmed:100},
    {...stay,id:'transfer',currency:'LKR',confirmed:null,projected:3500},
    {...stay,id:'boat',currency:'MVR',confirmed:180},
  ],[{...payment,currency:'USD',amount:50,fx_currency:'EUR',fx_rate:0.9,fx_date:'2027-03-15'},
    {id:'meal',amount:5,currency:'EUR'}]);
  const result = totals(data);
  assert.equal(result.projected,11000); // 45 paid + 40 remaining + 10 + 10 + 5
  assert.equal(result.paid,5000);
  assert.equal(result.bookings.find(row=>row.id==='stay').totalEquivalent,8500);
  assert.equal(result.bookings.find(row=>row.id==='transfer').confirmed,false);
  assert.equal(result.payments[0].estimated,false);
  assert.equal(totals(data,{rates:{EUR:1,USD:1.25,LKR:350}}).projected,null);
  assert.equal(totals(data,null).paid,5000);
  data.settings.currency='GBP';
  assert.equal(totals(data).payments[0].estimated,true);
  assert.equal(totals(data).payments[0].equivalent,3200);
  assert.equal(data.payments[0].fx_rate,0.9);
});

test('London: a reference rate never settles a GBP booking paid in EUR',()=>{
  const data=budget([{...stay,currency:'GBP',confirmed:80}],[{...payment,amount:100}]);
  assert.equal(totals(data).projected,null);
  assert.equal(totals(data).bookings[0].remaining,null);
  Object.assign(data.payments[0],{fx_rate:0.8,fx_currency:'GBP',fx_date:today});
  assert.equal(totals(data).bookings[0].status,'completed');
  assert.equal(totals(data,null).projected,10000);
});

test('unknown amounts and extra costs prevent consolidation, estimates are not confirmed debts',()=>{
  for (const row of [{...stay,confirmed:null,projected:null},{...stay,unknown_extras:1}]) {
    const result=totals(budget([row],[{...payment,amount:120}]));
    assert.equal(result.projected,null);
    assert.notEqual(result.bookings[0].status,'completed');
  }
  const estimate=totals(budget([{...stay,confirmed:null}],[{...payment,amount:120}]));
  assert.notEqual(estimate.bookings[0].status,'completed');
  assert.equal(totals(budget([],[])).projected,null);
});

test('manual rates support a decimal comma, invalid rates are rejected and all five languages have labels',()=>{
  assert.equal(manualRate('0,00285'),0.00285);
  for (const value of ['','-1','0','1.2.3','1e5','0.0000000000001','10000000000']) assert.equal(manualRate(value),null);
  const copies = ['ca','es','en','fr','it'].map(paymentCopy);
  assert.equal(new Set(copies.map(copy=>copy.upcoming)).size,5);
  for (const copy of copies) assert.ok(Object.values(copy).every(Boolean));
});
