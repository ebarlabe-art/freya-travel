import test from 'node:test';
import assert from 'node:assert/strict';
import {correctPayment,bookingParts,equalShares,summarizeSharedExpenses} from '../domain/shared-trip-expenses.mjs';
import {suggestedBudgetCurrency} from '../domain/tb-budget-view.mjs';
import {budgetPurchases,budgetSchedule, budgetEquivalents, manualRate} from '../domain/tb-budget-payments.mjs';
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

// One joint ledger entry is independent of both a visual group and an EXP-01 split.
test('Sri Lanka and Maldives: four tickets, two passengers and one purchase survive separation',()=>{
 const tickets=['A','B','A','B'].map((passengers,i)=>({...stay,kind:'flight',category:'flight',id:String(i),
   airline:'Synthetic',reference:i?'ABC123':' abc123 ',passengers,documents:['doc'+i],
   label:i<2?'BCN → CMB':'CMB → MLE',confirmed:25,projected:25}));
 const keys=tickets.map(row=>'flight|'+row.id);
 const parts=bookingParts(keys,['25','25','25','25'],10000);
 assert.equal(bookingParts(keys,['25','25','25','26'],10000),null);
 assert.equal(bookingParts([keys[0],keys[0]],['50','50'],10000),null);
 const users=['00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000002'];
 const entry={id:'one',amount:100,currency:'EUR',budget_parts:parts,payer_user_id:users[0],split_shares:equalShares(10000,users)};
 const data=budget(tickets,[entry]),before=structuredClone(data);
 const result=totals(data);
 assert.equal(budgetPurchases(result.bookings).length,1);
 assert.deepEqual(result.bookings.map(b=>b.paid),[2500,2500,2500,2500]);
 assert.equal(result.payments.length,1);
 assert.equal(result.projected,10000);
 assert.equal(result.remaining,0);
 assert.equal(result.paid,10000);
 assert.equal(dueAlert(result.bookings,paymentCopy('ca')),'');
 assert.equal(summarizeSharedExpenses([entry],[],users)[0].expenseCents,10000);
 const detached=totals(budget(tickets.map(row=>({...row,manual_purchase:true})),data.payments));
 assert.equal(budgetPurchases(detached.bookings).length,4);
 assert.equal(detached.paid,10000);
 assert.equal(detached.projected,10000);
 assert.deepEqual(data,before);
});

test('same airline alone is insufficient, manual grouping keeps per-service dates, FX and partial balances',()=>{
 const rows=[{...stay,id:'a',kind:'flight',airline:'S',currency:'USD',confirmed:10},
   {...stay,id:'b',kind:'flight',airline:'S',currency:'USD',confirmed:10,due_date:'2027-04-04'}];
 const data=budget(rows,[{id:'p',currency:'USD',amount:10.01,payment_source:'Indistint',fx_currency:'EUR',fx_rate:0.9,fx_date:today,
   budget_parts:{'flight|a':501,'flight|b':500}}]);
 assert.equal(budgetPurchases(budgetSchedule(data,today)).length,2);
 data.bookings=rows.map(row=>({...row,manual_purchase:true,purchase_id:'one'}));
 const result=totals(data);
 assert.equal(result.paid,901);
 assert.equal(result.bookings.reduce((n,r)=>n+r.paidEquivalent,0),901);
 assert.deepEqual(result.bookings.map(row=>row.remaining),[499,500]);
 assert.deepEqual(budgetPurchases(result.bookings)[0].rows.map(row=>row.status),['imminent','future']);
 assert.match(dueAlert(result.bookings,paymentCopy('en')),/1$/);
});

test('unknown is not free, and configured currency wins over the converter preference',()=>{
 const rows=[{...stay,id:'free',confirmed:0},{...stay,id:'unknown',confirmed:null,projected:null},stay];
 const result=totals(budget(rows,[payment]));
 assert.equal(result.projected,null);
 assert.equal(result.subtotal,12000);
 assert.equal(result.bookings.find(r=>r.id==='free').remaining,0);
 assert.equal(result.bookings.find(r=>r.id==='unknown').remaining,null);
 const storage=()=>({getItem:key=>key.endsWith(':eva')?'GBP':null});
 assert.equal(suggestedBudgetCurrency({currency:'USD'},'eva','ca-ES',storage),'USD');
 assert.equal(suggestedBudgetCurrency(null,'eva','ca-ES',storage),'GBP');
 assert.equal(suggestedBudgetCurrency(null,'guest','ca-ES',storage),'EUR');
});

test('corrections require creator permissions and revision, and cannot erase a second partial payment',async()=>{
 const users=['00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000002'];
 const first={...payment,amount:99,editable:true,split_revision:2,payer_user_id:users[0],split_shares:equalShares(9900,users)};
 const second={...payment,id:'p2',payer_user_id:users[0],split_shares:equalShares(4000,users)};
 const ledger=[first,second];
 const filters={};
 const db={from(table){
   assert.equal(table,'travel_expenses');
   return {delete(){return this},eq(k,v){filters[k]=v;return this},select(){
     if(filters.split_revision!==2)return {data:[]};
     assert.deepEqual(filters,{trip_id:'trip',id:'p',created_by:users[0],split_revision:2});
     return {data:ledger.splice(0,1)};
   }};
 }};
 assert.equal(await correctPayment(db,'trip',users[1],{...first,editable:false},null),false);
 assert.deepEqual(filters,{});
 assert.equal(await correctPayment(db,'trip',users[0],{...first,split_revision:1},null),false);
 assert.equal(ledger.length,2);
 assert.equal(await correctPayment(db,'trip',users[0],first,null),true);
 assert.deepEqual(ledger,[second]);
 const result=totals(budget([{...stay,confirmed:139}],ledger));
 assert.equal(result.paid,4000);
 assert.equal(result.remaining,9900);
 assert.equal(summarizeSharedExpenses(ledger,[],users)[0].balances.get(users[1]),-2000);
});

test('budget correction actions and confirmations in all five languages',()=>{
 const copies=['ca','es','en','fr','it'].map(paymentCopy);
 for(const key of ['editPrice','correct','unknownPrice','confirmVoid','voidPayment','proportional','unavailableEdit'])
   assert.equal(new Set(copies.map(c=>c[key])).size,5,key);
});

test('ME-06.1 prepaid room, outstanding tax, second payment and shared balances',()=>{
  const users=['00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000002'];
  const entry=(id,amount,payer_user_id)=>({...payment,id,amount,payer_user_id,split_shares:equalShares(amount*100,users)});
  const data=budget([{...stay,confirmed:506,projected:506}],[entry('room',500,users[0])]);
  const first=totals(data);
  assert.deepEqual([first.projected,first.paid,first.remaining,first.bookings[0].state],[50600,50000,600,'partPaid']);
  assert.equal(summarizeSharedExpenses(data.payments,[],users)[0].expenseCents,50000);
  data.payments.push(entry('tax',6,users[1]));
  const final=totals(data);
  assert.deepEqual([final.projected,final.paid,final.remaining,final.bookings[0].state],[50600,50600,0,'completed']);
  assert.equal(dueAlert(final.bookings,paymentCopy('ca')),'');
  assert.equal(summarizeSharedExpenses(data.payments,[],users)[0].expenseCents,50600);
});

test('ME-06.1 a 150 deposit on 500 covers the first term, only the next unpaid date alerts',()=>{
  const installments=[['Deposit',15000,'2027-03-01'],['Second',20000,today],['At desk',15000,null]]
    .map(([label,cents,due])=>({label,cents,due,currency:'EUR'}));
  const data=budget([{...stay,confirmed:500,projected:500,installments,due_date:null}],[{...payment,amount:150}]);
  const read=()=>budgetSchedule(JSON.parse(JSON.stringify(data)),today)[0];
  assert.deepEqual([read().total,read().paid,read().remaining,read().due_date,read().status],[50000,15000,35000,today,'imminent']);
  data.payments.push({...payment,id:'second',amount:200});
  assert.deepEqual(read().parts.map(p=>p.remaining),[0,0,15000]);
  assert.equal(read().status,'undated');
  data.payments[1].amount=180;
  assert.equal(read().parts[1].remaining,2000);
  assert.equal(read().due_date,today);
  installments[0].currency='USD';
  assert.equal(read().status,'review');
  assert.equal(read().parts,null);
});

test('ME-06.1 linked hotel receipts without a price do not prove settlement or a debt',()=>{
  const data=budget([{...stay,currency:null,confirmed:null,projected:null,category:'accommodation'}],
    [{...payment,amount:515.70},{id:'independent',description:'stay',amount:20,currency:'EUR'}]);
  const first=totals(data);
  assert.deepEqual([first.paid,first.subtotal,first.remaining,first.bookings[0].paid],[53570,53570,null,51570]);
  assert.equal(first.bookings[0].status,'review');
  assert.equal(dueAlert(first.bookings,paymentCopy('ca')),'');
  Object.assign(data.bookings[0],{currency:'EUR',confirmed:515.70,projected:515.70});
  assert.equal(totals(data).projected,53570);
  assert.equal(totals(data).bookings[0].status,'completed');
});

test('ME-06.1 rollback: prefilter survives reversals, only the live due date generates an alert',async()=>{
  const {saveDeadline}=await import('../domain/tb-budget-payments.mjs');
  const installments=[['Deposit',15000,'2027-03-01'],['Second',20000,'2027-03-27'],['Final',15000,'2027-04-20']]
    .map(([label,cents,due])=>({label,cents,due,currency:'EUR'}));
  const saved=[];
  const db={from(table){
    assert.equal(table,'trip_budget_deadlines');
    return {insert(row){saved.push(structuredClone(row));return {select:()=>({data:[{revision:1}]})}}};
  }};
  await saveDeadline(db,'trip',stay,null,installments);
  assert.equal(saved[0].due_date,'2027-03-01');
  assert.deepEqual(saved[0].installments,installments);
  const original=JSON.stringify(saved);
  for(const [amount,due,alerts] of [[150,'2027-03-27',1],[160,'2027-03-27',1],[350,'2027-04-20',0],[500,null,0],[0,'2027-03-01',1]]) {
    const row={...stay,projected:500,confirmed:500,installments:saved[0].installments,due_date:due};
    const data=budget([row],amount?[{...payment,amount}]:[]);
    const view=totals(data);
    assert.deepEqual([view.paid,view.remaining,view.projected],[amount*100,50000-amount*100,50000]);
    assert.equal(view.bookings[0].due_date,due);
    const alert=dueAlert(view.bookings,paymentCopy('ca'));
    assert.equal(alert,alerts?'🔔 '+paymentCopy('ca').alerts+' · 1':'');
    if(alert)assert.ok(saved[0].due_date<='2027-04-02');
  }
  assert.equal(JSON.stringify(saved),original);
  await saveDeadline(db,'trip',stay,today);
  assert.equal(saved[1].due_date,today);
  assert.equal(Object.hasOwn(saved[1],'installments'),false);
  await saveDeadline(db,'trip',stay,null,installments.map(p=>({...p,due:null})));
  assert.equal(saved[2].due_date,null);
});

test('ME-06 Nordic: 653.01 payment is usable for explicit full-price confirmation, not evidence by itself',async()=>{
  const {canConfirmPaidTotal,budgetPrimaryCurrency}=await import('../domain/tb-budget-payments.mjs');
  const booking={...stay,currency:null,confirmed:null,projected:null,category:'accommodation'};
  const data={bookings:[booking],payments:[{...payment,amount:653.01}],unknown_categories:{accommodation:1},
    currencies:[{currency:'EUR',projected:653.01,paid:653.01}],settings:null};
  const row=budgetSchedule(data,today)[0];
  assert.equal(row.paid,65301);
  assert.equal(row.state,'review');
  assert.equal(row.remaining,null);
  assert.equal(canConfirmPaidTotal(row),true);
  assert.equal(canConfirmPaidTotal({...row,unknown_extras:1}),false);
  assert.equal(canConfirmPaidTotal({...row,installments:[{}]}),false);
  assert.equal(canConfirmPaidTotal({...row,paid:null}),false);
  assert.equal(canConfirmPaidTotal({...row,total:65301}),true);
  assert.equal(canConfirmPaidTotal({...row,total:70000}),false);
  assert.equal(budgetPrimaryCurrency(data),'EUR');
  assert.equal(totals(data).paid,65301);
  assert.equal(totals(data).projected,null);
  // Snapshot after user has confirmed the full price using the existing revision-aware cost RPC.
  const settled={...data,bookings:[{...booking,currency:'EUR',confirmed:653.01,projected:653.01}],unknown_categories:{}};
  const result=totals(settled);
  assert.equal(result.bookings[0].state,'completed');
  assert.equal(result.remaining,0);
  assert.equal(result.projected,65301);
  assert.equal(result.payments.length,1);
  assert.equal(canConfirmPaidTotal(result.bookings[0]),false);
  assert.equal(budgetPrimaryCurrency({...data,payments:[...data.payments,{id:'fx',currency:'USD',amount:10}]}),null);
  assert.equal(budgetPrimaryCurrency({...data,settings:{currency:'GBP'}}),'GBP');
});

test('ME-06 shared flight: confirmed grouped prices, payments and reversals stay separate',()=>{
  const flights=['a','b'].map(id=>({...stay,kind:'flight',category:'flight',id,confirmed:300,projected:300,reference:'ABC123',airline:'Synthetic'}));
  const joint={id:'f',currency:'EUR',amount:600,budget_parts:{'flight|a':30000,'flight|b':30000}};
  const data=budget(flights,[joint]);
  assert.equal(totals(data).bookings.every(row=>row.status==='completed'),true);
  assert.equal(totals(data).paid,60000);
  assert.equal(totals(data).remaining,0);
  assert.equal(dueAlert(totals(data).bookings,paymentCopy('ca')),'');
  const reversal=totals(budget(flights,[{...joint,amount:450,budget_parts:{'flight|a':30000,'flight|b':15000}}]));
  assert.equal(reversal.remaining,15000);
  assert.equal(reversal.bookings.find(row=>row.id==='a').status,'completed');
  assert.equal(reversal.bookings.find(row=>row.id==='b').state,'partPaid');
});

test('ME-06 a repeated ledger identity is counted once, while two independent receipts of equal amount stay distinct',()=>{
 const data=budget([stay],[payment,{...payment},{...payment,id:'second'}]);
 const schedule=budgetSchedule(data,today);
 assert.equal(schedule[0].paid,8000);
 const result=budgetEquivalents(data,schedule,rates);
 assert.equal(result.payments.length,2);
 assert.equal(result.paid,8000);
 assert.equal(result.remaining,4000);
 assert.equal(result.projected,12000);
});

test('ME-06 a discrepant joint split never settles the individual tickets or invents a second receipt',()=>{
 const flights=['a','b'].map(id=>({...stay,id,kind:'flight',category:'flight',confirmed:60,projected:60}));
 const data=budget(flights,[{id:'one',currency:'EUR',amount:100,budget_parts:{'flight|a':6000,'flight|b':6000}}]);
 const rows=budgetSchedule(data,today);
 assert.ok(rows.every(row=>row.allocationIssue&&row.paid===null&&row.remaining===null&&row.status==='review'));
 const result=budgetEquivalents(data,rows,rates);
 assert.equal(result.paid,10000);
 assert.equal(result.subtotal,10000);
 assert.equal(result.projected,null);
 assert.equal(dueAlert(rows,paymentCopy('ca')),'');
});

test('ME-06 an orphan allocation keeps the original payment and only the active allocated share',()=>{
 const flight={...stay,id:'a',kind:'flight',category:'flight',confirmed:70,projected:70};
 const data=budget([flight],[{id:'one',currency:'EUR',amount:100,budget_parts:{'flight|a':5000,'flight|old':5000}}]);
 const rows=budgetSchedule(data,today);
 assert.equal(rows[0].paid,5000);
 assert.equal(rows[0].remaining,2000);
 const result=budgetEquivalents(data,rows,rates);
 assert.equal(result.paid,10000);
 assert.equal(result.subtotal,12000);
 assert.equal(result.projected,null);
});

test('ME-06 a contradictory duplicate ID cannot be treated as evidence of settlement',()=>{
 const data=budget([stay],[payment,{...payment,amount:120}]);
 const rows=budgetSchedule(data,today);
 assert.equal(rows[0].paid,null);
 assert.equal(rows[0].state,'review');
 assert.equal(budgetEquivalents(data,rows,rates).projected,null);
});

test('ME-06 stale payment form rejects a settled booking or changed advance and distinguishes passenger labels',async()=>{
 const {paymentTargetUnchanged,expenseBookingLabel}=await import('../domain/shared-trip-expenses.mjs');
 const expected=budgetSchedule(budget([stay],[payment]),today)[0];
 assert.equal(paymentTargetUnchanged(expected,expected),true);
 assert.equal(paymentTargetUnchanged(expected,budgetSchedule(budget([stay],[payment,{...payment,id:'later',amount:80}]),today)[0]),false);
 assert.equal(paymentTargetUnchanged(expected,{...expected,paid:5000}),false);
 assert.equal(paymentTargetUnchanged(expected,{...expected,allocationIssue:true}),false);
 assert.equal(paymentTargetUnchanged(expected,null),false);
 const flight={label:'IB7848 BCN–RIX',passengers:'Passenger A',reference:'ABC123',booking_date:today};
 assert.notEqual(expenseBookingLabel(flight,{},x=>x),expenseBookingLabel({...flight,passengers:'Passenger B'},{},x=>x));
 assert.match(expenseBookingLabel(flight,{},x=>x),/IB7848.*Passenger A.*ABC123/);
});

test('ME-06 Riga IB7848: one purchase, two real travellers, one known price and one unknown',async()=>{
 const {budgetPurchaseOverview}=await import('../domain/tb-budget-payments.mjs');
 const rows=[
  {...stay,id:'a',kind:'flight',category:'flight',airline:'Synthetic',reference:'ABC123',passengers:'A',confirmed:216,projected:216},
  {...stay,id:'b',kind:'flight',category:'flight',airline:'Synthetic',reference:'ABC123',passengers:'B',confirmed:null,projected:null,currency:null},
 ];
 const data=budget(rows,[{id:'one',currency:'EUR',amount:216,booking_id:'a',booking_kind:'flight'}]);
 const schedule=budgetSchedule(data,today);
 const groups=budgetPurchases(schedule).map(budgetPurchaseOverview);
 assert.equal(groups.length,1);
 assert.equal(groups[0].rows.length,2);
 assert.equal(groups[0].status,'review');
 assert.deepEqual(groups[0].paid,[['EUR',21600]]);
 assert.deepEqual(groups[0].balances,[]);
 assert.equal(groups[0].missing,1);
 assert.deepEqual(groups[0].actionable.map(row=>row.id),['b']);
 assert.equal(dueAlert(schedule,paymentCopy('ca')),'');
 assert.equal(totals(data).projected,null);
 assert.equal(totals(data).paid,21600);
});
test('ME-06 a grouped deadline is one reminder, not one notification per passenger',async()=>{
 const {budgetPurchaseOverview}=await import('../domain/tb-budget-payments.mjs');
 const rows=['a','b'].map(id=>({...stay,id,kind:'flight',category:'flight',airline:'Synthetic',reference:'ABC123',confirmed:100,projected:100}));
 const schedule=budgetSchedule(budget(rows,[]),today);
 const result=budgetPurchases(schedule).map(budgetPurchaseOverview);
 assert.equal(result.length,1);
 assert.equal(result[0].actionable.length,2);
 assert.deepEqual(result[0].balances,[['EUR',20000]]);
 assert.match(dueAlert(schedule,paymentCopy('ca')),/ · 1$/);
});

test('ME-06 purchase scope: explicitly confirmed total covers exact tickets, not every ticket sharing a reference', async()=>{
 const {budgetPurchaseOverview,budgetProjection}=await import('../domain/tb-budget-payments.mjs');
 const anchor={...stay,id:'a',kind:'flight',category:'flight',airline:'S',reference:'ABC',confirmed:216,projected:216,
   price_scope:{budget_purchase_v1:{members:['flight|a','flight|b']}}};
 const other={...anchor,id:'b',confirmed:null,projected:null,currency:null,price_scope:null};
 const outside={...other,id:'c'};
 const data={...budget([anchor,other,outside],[
   {id:'p1',amount:100,currency:'EUR',booking_id:'a',booking_kind:'flight'},
   {id:'p2',amount:116,currency:'EUR',booking_id:'b',booking_kind:'flight'}
 ]),currencies:[{currency:'EUR'}],unknown_categories:{flight:2}};
 const before=structuredClone(data);
 const schedule=budgetSchedule(data,today);
 const a=schedule.find(row=>row.id==='a'),b=schedule.find(row=>row.id==='b'),c=schedule.find(row=>row.id==='c');
 assert.deepEqual([a.total,a.paid,a.remaining,a.state],[21600,21600,0,'completed']);
 assert.deepEqual([b.coveredBy,b.total,b.paid,b.remaining,b.state],['flight|a',null,null,0,'included']);
 assert.equal(c.state,'review');
 assert.equal(budgetPurchases(schedule).length,2);
 const group=budgetPurchaseOverview(budgetPurchases(schedule).find(group=>group.rows.length===2));
 assert.deepEqual(group.paid,[['EUR',21600]]);
 assert.equal(group.actionable.length,0);
 assert.equal(group.missing,0);
 assert.deepEqual(budgetProjection(data,schedule).unknown_categories,{flight:1});
 assert.equal(totals(data).projected,null);
 const complete={...data,bookings:[anchor,other],unknown_categories:{flight:1}};
 const result=totals(complete);
 assert.deepEqual([result.projected,result.paid,result.remaining],[21600,21600,0]);
 assert.deepEqual(data,before);
});

test('ME-06 scope fails closed on missing member, independent price, overlap and invalid split',()=>{
 const a={...stay,id:'a',kind:'flight',category:'flight',confirmed:216,projected:216,
  price_scope:{budget_purchase_v1:{members:['flight|a','flight|b']}}};
 const b={...a,id:'b',confirmed:null,projected:null,price_scope:null};
 for(const bookings of [[a],[a,{...b,confirmed:10,projected:10}],
   [a,{...b,price_scope:{budget_purchase_v1:{members:['flight|a','flight|b']}}}]]){
   const rows=budgetSchedule(budget(bookings,[]),today);
   assert.equal(rows.some(row=>row.coveredBy),false);
   assert.equal(rows.find(row=>row.id==='a').allocationIssue,true);
 }
 const rows=budgetSchedule(budget([a,b],[{id:'p',amount:216,currency:'EUR',
   budget_parts:{'flight|a':10000,'flight|b':10000}}]),today);
 assert.equal(rows.find(row=>row.id==='a').remaining,null);
 assert.equal(rows.find(row=>row.id==='a').allocationIssue,true);
});

test('ME-06 group FX balances are based on the actual payment rate, not market conversion',async()=>{
 const {budgetProjection}=await import('../domain/tb-budget-payments.mjs');
 const a={...stay,id:'a',kind:'flight',category:'flight',currency:'GBP',confirmed:100,projected:100,
   price_scope:{budget_purchase_v1:{members:['flight|a','flight|b']}}};
 const b={...a,id:'b',currency:null,confirmed:null,projected:null,price_scope:null};
 const data={...budget([a,b],[{id:'p',amount:50,currency:'EUR',booking_kind:'flight',booking_id:'b',
   fx_currency:'GBP',fx_rate:0.8,fx_date:today}]),currencies:[{currency:'GBP',projected:100},{currency:'EUR',paid:50}],
   unknown_categories:{flight:1}};
 const schedule=budgetSchedule(data,today);
 assert.equal(schedule.find(row=>row.id==='a').remaining,6000);
 const projection=budgetProjection(data,schedule);
 assert.deepEqual(projection.unknown_categories,{});
 assert.deepEqual(projection.currencies.map(c=>[c.currency,c.projected,c.confirmed,c.paid]),[['EUR',50,null,50],['GBP',60,100,0]]);
 delete data.payments[0].fx_rate;
 assert.equal(budgetSchedule(data,today).find(row=>row.id==='a').remaining,null);
});

test('two unpriced hotel payments and a priced flight do not settle the trip',()=>{
 const hotels=['a','b'].map(id=>({kind:'accommodation',category:'accommodation',id,confirmed:null,projected:null,currency:null}));
 const bookings=[...hotels,{kind:'flight',category:'flight',id:'c',confirmed:216,projected:216,currency:'EUR'}];
 const entries=bookings.map(({id,kind},i)=>({id,booking_id:id,booking_kind:kind,currency:'EUR',amount:[653.01,515.70,216][i]}));
 // Aggregate of the remaining movements for this fixture.
 const data=budget(bookings,[...entries,{id:'other',currency:'EUR',amount:355.58}]);
 const schedule=budgetSchedule(data,today);
 assert.equal(totals(data).paid,174029);
 assert.equal(totals(data).remaining,null);
 assert.equal(totals(data).projected,null);
 assert.equal(schedule.find(row=>row.id==='c').remaining,0);
 for(const hotel of hotels)assert.equal(schedule.find(row=>row.id===hotel.id).remaining,null);
});
