import {exchangeRate, parseConverterAmount} from './trip-currency.mjs';

export function manualRate(value) {
  const rate = parseConverterAmount(value);
  return rate > 0 && rate < 1e10 && !/[.,]\d{13}/.test(value) ? rate : null;
}

function cents(amount) {
  if (amount == null || amount === '') return null;
  const value = Math.round(Number(amount) * 100);
  return Number.isSafeInteger(value) && value >= 0 ? value : null;
}

function sum(values) {
  if (values.some(value => value == null)) return null;
  const total = values.reduce((a,b) => a + b, 0);
  return Number.isSafeInteger(total) ? total : null;
}

function convert(value, rate) {
  if (value == null || rate == null) return null;
  const converted = Math.round(value * rate);
  return Number.isSafeInteger(converted) ? converted : null;
}

// A market quote can estimate a trip total, but cannot prove a booking was paid.
function appliedRate(payment, currency) {
  if (currency === payment.currency) return 1;
  if (payment.fx_currency !== currency || !payment.fx_date) return null;
  const rate = Number(payment.fx_rate);
  return rate > 0 && rate < 1e10 ? rate : null;
}

// The schedule is sorted by due date. A purchase keeps the first actionable date.
export function budgetPurchases(schedule) {
  const groups = new Map();
  for (const row of schedule) {
    const ref = row.reference?.trim().toUpperCase();
    const usable = row.kind==='flight' && ref && !/^(?:N\/?A|NONE|UNKNOWN|PENDENT|PENDING|0+|[-—]+)$/.test(ref);
    const auto = usable && !row.manual_purchase;
    const key = row.coveredBy || row.purchaseMembers ? 'price:'+ (row.coveredBy||row.key) : row.purchase_id ? 'manual:'+row.purchase_id : auto
      ? JSON.stringify([row.airline?.trim().toUpperCase() || '',ref]) : row.key;
    if (!groups.has(key)) groups.set(key,{reference:auto ? ref : null, rows:[]});
    groups.get(key).rows.push(row);
  }
  return [...groups.values()];
}

// A reference groups tickets in the UI, not their prices. Show each group
// once, with its linked ledger amount and the actual per-service uncertainty.
export function budgetPurchaseOverview(group) {
  const {rows}=group;
  const statuses=['overdue','imminent','future','undated','review','estimate','completed'];
  const status=statuses.find(value=>rows.some(row=>row.status===value))||'review';
  const paid=new Map(),balances=new Map();
  const add=(map,currency,amount)=>{
    if(currency&&amount!=null)map.set(currency,(map.get(currency)||0)+amount);
  };
  for (const row of rows) {
    for(const entry of row.entries||[])add(paid,entry.currency,cents(entry.amount));
    if(row.remaining>0)add(balances,row.currency,row.remaining);
  }
  const missing=rows.filter(row=>!row.coveredBy && (row.remaining==null||row.unknown_extras||row.invalidPlan||row.allocationIssue)).length;
  const actionable=rows.filter(row=>!row.coveredBy&&row.state!=='completed'&&!row.allocationIssue&&!row.invalidPlan);
  const next=rows.find(row=>['overdue','imminent','future'].includes(row.status));
  return {...group,status,paid:[...paid],balances:[...balances],missing,actionable,next};
}

// A purchase-level price is an explicit statement, not an inference from a PNR.
export const purchaseScopeKey='budget_purchase_v1';
const serviceKey=row=>row.kind+'|'+row.id;

export function eligiblePurchaseAnchor(rows) {
  if(rows.length<2 || rows.length>100 || new Set(rows.map(serviceKey)).size!==rows.length ||
      rows.some(row=>row.kind!==rows[0].kind || row.category!==rows[0].category ||
        row.unknown_extras || row.installments?.length || row.allocationIssue || row.invalidPlan))return null;
  const priced=rows.filter(row=>row.projected!=null || (typeof row.confirmed==='number'));
  if(priced.length!==1)return null;
  const anchor=priced[0];
  return (anchor.confirmed===true || typeof anchor.confirmed==='number') &&
    /^[A-Z]{3}$/.test(anchor.currency||'') ? anchor : null;
}

export function purchaseCoverage(bookings) {
  const byKey=new Map(bookings.map(row=>[serviceKey(row),row]));
  const claims=new Map(), candidates=[], invalid=new Set();
  for(const anchor of bookings) {
    const scope=anchor.price_scope?.[purchaseScopeKey];
    if(scope==null)continue;
    const key=serviceKey(anchor), members=scope?.members;
    if(!Array.isArray(members)||members.length<2||members.length>100||
        members.some(member=>typeof member!=='string')||new Set(members).size!==members.length||!members.includes(key)) {
      invalid.add(key);continue;
    }
    const rows=members.map(member=>byKey.get(member));
    const valid=rows.every(Boolean) && eligiblePurchaseAnchor(rows)===anchor &&
      rows.every(row=>row===anchor || row.price_scope?.[purchaseScopeKey]==null);
    candidates.push({key,members,valid});
    for(const member of members)claims.set(member,(claims.get(member)||0)+1);
  }
  const covered=new Map(),groups=new Map();
  for(const claim of candidates){
    if(!claim.valid || claim.members.some(member=>claims.get(member)!==1)){
      invalid.add(claim.key);continue;
    }
    groups.set(claim.key,[...claim.members].sort());
    for(const member of claim.members)if(member!==claim.key)covered.set(member,claim.key);
  }
  return {covered,groups,invalid};
}

// Sum rounded cumulative conversions so the parts add up to exactly the ledger amount.
function shareIn(payment, rate) {
  if (payment.offset == null) return convert(cents(payment.amount),rate);
  const end = convert(payment.offset + payment.part,rate), start = convert(payment.offset,rate);
  return end == null || start == null ? null : end - start;
}

// A joint receipt is one ledger movement. Validate the entire cent allocation
// before applying any part to a booking. Orphaned allocations remain paid
// expenses, never get assigned to a different reservation by resemblance.
function paymentParts(payment) {
  const total=cents(payment.amount);
  const direct=payment.booking_id && payment.booking_kind ? payment.booking_kind+'|'+payment.booking_id : null;
  if (payment.budget_parts==null)
    return {valid:total!=null && total>0,parts:direct?[[direct,payment]]:[],direct};
  const map=payment.budget_parts;
  if (!map || typeof map!=='object' || Array.isArray(map)) return {valid:false,parts:[],direct};
  const parts=Object.entries(map).sort(([a],[b])=>a<b?-1:a>b?1:0);
  const valid=!direct && total!=null && total>0 && parts.length>=2 &&
    parts.every(([key,part])=>/^[^|]+\|[^|]+$/.test(key) && Number.isSafeInteger(part) && part>=0) &&
    sum(parts.map(([,part])=>part))===total;
  if (!valid) return {valid:false,parts:[],direct};
  let offset=0;
  return {valid:true,parts:parts.map(([key,part])=>{
    const entry={...payment,part,offset,amount:part/100};
    offset+=part;
    return [key,entry];
  }).filter(([,entry])=>entry.part>0)};
}

function paymentIdentity(row) {
  const parts=row.budget_parts;
  return JSON.stringify([cents(row.amount),row.currency,row.booking_kind??null,row.booking_id??null,
    parts && typeof parts==='object' && !Array.isArray(parts)?Object.entries(parts).sort(([a],[b])=>a<b?-1:a>b?1:0):parts??null,
    row.fx_currency??null,row.fx_rate??null,row.fx_date??null,row.split_revision??null]);
}

// Repeated identities can come from an expanded legacy response. Exact ledger
// IDs may be collapsed, but equal amounts or references are NOT identities.
export function budgetLedger({bookings,payments}) {
  const keys=new Set(bookings.map(row=>row.kind+'|'+row.id));
  const grouped=new Map(), linked=new Map(), invalidKeys=new Set(), allocations=[], issues=[];
  for (const payment of payments) {
    if (!grouped.has(payment.id)) grouped.set(payment.id,[]);
    grouped.get(payment.id).push(payment);
  }
  const mark=payment=>{
    if (payment.booking_id && payment.booking_kind) invalidKeys.add(payment.booking_kind+'|'+payment.booking_id);
    if (payment.budget_parts && typeof payment.budget_parts==='object')
      for (const key of Object.keys(payment.budget_parts)) if (keys.has(key)) invalidKeys.add(key);
  };
  const ledger=[];
  for (const rows of grouped.values()) {
    const payment=rows[0];
    if (!payment.id || rows.some(row=>paymentIdentity(row)!==paymentIdentity(payment))) {
      rows.forEach(mark);issues.push('conflicting_payment');continue;
    }
    const result=paymentParts(payment);
    ledger.push(payment);
    if (!result.valid) {
      mark(payment);issues.push('invalid_allocation');
      allocations.push({payment,key:null,confirmed:false});continue;
    }
    if (!result.parts.length) {allocations.push({payment,key:null,confirmed:true});continue;}
    for(const [key,entry] of result.parts) {
      const active=keys.has(key);
      allocations.push({payment:entry,key:active?key:null,confirmed:false});
      if(!active){issues.push('orphan_allocation');continue;}
      if(!linked.has(key))linked.set(key,[]);
      linked.get(key).push(entry);
    }
  }
  return {payments:ledger,linked,invalidKeys,allocations,issues};
}

// The plan describes the full booking, including deposits. Only ledger entries
// move money. Reapply them in plan order after every correction or reversal.
export function installmentPlan(parts, total, currency, paid) {
  if (!Array.isArray(parts) || !parts.length || parts.length>36 || total==null || paid==null) return null;
  let covered=paid;
  const rows=[];
  for(const part of parts) {
    if (!part || typeof part.label!=='string' || !part.label.trim() || part.label.length>200 ||
        !Number.isSafeInteger(part.cents) || part.cents<=0 || part.currency!==currency ||
        (part.due && (!/^\d{4}-\d{2}-\d{2}$/.test(part.due) || !Number.isFinite(Date.parse(part.due)) ||
          new Date(part.due).toISOString().slice(0,10)!==part.due))) return null;
    const applied=Math.min(covered,part.cents);
    rows.push({...part,remaining:part.cents-applied});
    covered-=applied;
  }
  return sum(rows.map(row=>row.cents))===total ? rows : null;
}

function scheduleOrder(row) {
  return ({undated:1,review:2,estimate:3,completed:4})[row.status]||0;
}

export function budgetSchedule({bookings, payments}, today) {
  const {linked,invalidKeys}=budgetLedger({bookings,payments});
  const {covered,groups,invalid}=purchaseCoverage(bookings);
  return bookings.map(booking => {
    const key = booking.kind + '|' + booking.id;
    const coveredBy=covered.get(key);
    const purchaseMembers=groups.get(key);
    if(coveredBy)return {...booking,key,coveredBy,currency:null,total:null,paid:null,remaining:0,confirmed:false,
      status:'completed',state:'included',entries:[],parts:null,invalidPlan:false,allocationIssue:false,due_date:null};
    const entries = purchaseMembers ? purchaseMembers.flatMap(member=>linked.get(member)||[]) : linked.get(key) || [];
    const total = cents(booking.confirmed ?? booking.projected);
    const currency = booking.currency || (total == null && new Set(entries.map(entry=>entry.currency)).size===1 ? entries[0].currency : null);
    const allocationIssue=invalid.has(key) || (purchaseMembers||[key]).some(member=>invalidKeys.has(member));
    const paid = currency && !allocationIssue ? sum(entries.map(payment => shareIn(payment,appliedRate(payment,currency)))) : null;
    const remaining = total == null || paid == null ? null : Math.max(0, total - paid);
    const confirmed = booking.confirmed != null;
    const parts=installmentPlan(booking.installments,total,currency,paid);
    const invalidPlan=!!booking.installments?.length && !parts;
    const complete = confirmed && remaining === 0 && !booking.unknown_extras && !invalidPlan;
    const due_date=parts ? parts.filter(p=>p.remaining && p.due).map(p=>p.due).sort()[0]||null : booking.due_date;
    let state;
    if (complete) state='completed';
    else if (remaining==null || booking.unknown_extras || invalidPlan) state='review';
    else if (!confirmed) state='estimate';
    else state=paid>0?'partPaid':'unpaid';
    let status=state==='completed'||state==='review'||state==='estimate'?state:'undated';
    if (status==='undated' && due_date) {
      const days = (Date.parse(due_date) - Date.parse(today)) / 86400000;
      status = days < 0 ? 'overdue' : days <= 7 ? 'imminent' : 'future';
    }
    return {...booking, currency, key, total, paid, remaining, confirmed, status, state, entries,purchaseMembers,
      parts, invalidPlan, allocationIssue, balanceDate:booking.due_date, due_date:complete?null:due_date};
  }).sort((a,b) => scheduleOrder(a) - scheduleOrder(b) ||
    (a.due_date || '9999-12-31').localeCompare(b.due_date || '9999-12-31'));
}

// A single recorded currency needs no exchange-rate preference. Never persist
// an inferred currency or substitute a preference for a mixed-currency trip.
export function budgetPrimaryCurrency(budget) {
  if (budget.settings?.currency) return budget.settings.currency;
  const currencies = new Set((budget.currencies || []).map(row => row.currency)
    .concat((budget.bookings || []).map(row => row.currency),
      (budget.payments || []).map(row => row.currency)).filter(Boolean));
  if (currencies.size !== 1) return null;
  const [currency] = currencies;
  return /^[A-Z]{3}$/.test(currency) ? currency : null;
}

// A receipt alone is not proof of settlement. Offer a shortcut only when the
// existing ledger is usable and there is no conflicting total, plan or extra to erase.
export function canConfirmPaidTotal(row) {
  return !row.coveredBy && !row.confirmed && (row.total == null || row.total === row.paid) &&
    Number.isSafeInteger(row.paid) && row.paid > 0 &&
    /^[A-Z]{3}$/.test(row.currency || '') && row.entries.length > 0 &&
    !row.unknown_extras && !row.installments?.length;
}

function effectiveUnknown(budget,schedule){
  const unknown={...budget.unknown_categories};
  for(const row of schedule)if(row.coveredBy && unknown[row.category]>0){
    if(--unknown[row.category]===0)delete unknown[row.category];
  }
  return unknown;
}

export function budgetEquivalents(budget, schedule, snapshot) {
  const primary = budgetPrimaryCurrency(budget);
  const quote = (amount, currency) => convert(amount, exchangeRate(snapshot, currency, primary));
  const ledger=budgetLedger(budget);
  const payments = ledger.payments.map(payment => {
    const rate = appliedRate(payment, primary);
    const amount = cents(payment.amount);
    const equivalent = rate == null ? quote(amount, payment.currency) : convert(amount, rate);
    return {...payment, original:amount, equivalent, estimated:rate == null};
  });
  const byId = new Map(payments.map(payment => [payment.id, payment]));
  const bookings = schedule.map(row => {
    const paid = row.coveredBy ? 0 : row.allocationIssue ? null : sum(row.entries.map(entry => entry.part == null ? byId.get(entry.id).equivalent :
      shareIn(entry, appliedRate(entry,primary) ?? exchangeRate(snapshot,entry.currency,primary))));
    const remaining = row.remaining === 0 ? 0 : quote(row.remaining, row.currency);
    const totalEquivalent = row.paid > row.total ? quote(row.total, row.currency) : sum([paid, remaining]);
    const paidEstimated = row.entries.some(entry => byId.get(entry.id).estimated);
    return {...row, totalEquivalent, paidEquivalent:paid, remainingEquivalent:remaining, paidEstimated};
  });
  // Count every ledger row once, irrespective of its split. Only add the unpaid
  // balance of an active reservation. Settlements never enter get_trip_budget_v2.
  const paid = sum(payments.map(row => row.equivalent));
  const remaining = sum(bookings.map(row => row.remainingEquivalent));
  const incomplete = ledger.issues.length>0 || Object.keys(effectiveUnknown(budget,schedule)).length > 0 ||
    bookings.some(row => !row.coveredBy && (row.unknown_extras || row.total == null || row.invalidPlan || row.allocationIssue));
  const projected = incomplete || !(payments.length || bookings.length) ? null : sum([paid, remaining]);
  const known = [...payments.map(row=>row.equivalent),...bookings.map(row=>row.remainingEquivalent)].filter(value=>value!=null);
  const subtotal = known.length ? sum(known) : null;
  return {primary, payments, bookings, paid, subtotal, remaining:incomplete ? null : remaining, projected};
}

// Native-currency tiles and category totals use the same validated payments
// and remaining balances as the reservation cards, keeping currencies separate.
// Preserve the old RPC projection only when detail is unavailable.
export function budgetProjection(budget,schedule) {
  if (!schedule) return budget;
  const ledger=budgetLedger(budget);
  const issues=ledger.issues.length+schedule.filter(row=>row.allocationIssue).length;
  const unknown=effectiveUnknown(budget,schedule);
  for (const row of schedule) {
    if (!row.coveredBy && (row.total==null || row.unknown_extras || row.allocationIssue || row.invalidPlan || row.remaining==null) && !unknown[row.category])
      unknown[row.category]=1;
  }
  const categories=new Map();
  const validCategory=category=>['flight','accommodation','transport','activity','car_rental','food','shopping','other'].includes(category)?category:'other';
  const add=(category,currency,field,value)=>{
    if (value==null || !/^[A-Z]{3}$/.test(currency||'')) return;
    category=validCategory(category);
    const key=category+'|'+currency;
    if(!categories.has(key))categories.set(key,{category,currency,projected:null,confirmed:null,paid:0});
    const row=categories.get(key);
    row[field]=(row[field]??0)+value;
  };
  const byKey=new Map(schedule.map(row=>[row.key,row]));
  let mixed=false;
  for (const {payment,key,confirmed} of ledger.allocations) {
    const row=byKey.get(key);
    const target=row?.coveredBy?byKey.get(row.coveredBy):row;
    const value=cents(payment.amount),category=target?.category??payment.category;
    if(target?.currency && target.currency!==payment.currency)mixed=true;
    add(category,payment.currency,'paid',value);add(category,payment.currency,'projected',value);
    if(confirmed)add(category,payment.currency,'confirmed',value);
  }
  for(const row of schedule) {
    if(row.coveredBy)continue;
    add(row.category,row.currency,'projected',row.remaining);
    if(row.confirmed)add(row.category,row.currency,'confirmed',row.total);
  }
  const aggregates=new Map();
  for(const row of categories.values()){
    if(!aggregates.has(row.currency))aggregates.set(row.currency,{currency:row.currency,projected:null,confirmed:null,paid:0});
    const aggregate=aggregates.get(row.currency);
    for(const field of ['projected','confirmed','paid'])if(row[field]!=null)aggregate[field]=(aggregate[field]??0)+row[field];
  }
  const format=row=>Object.fromEntries(Object.entries(row).map(([field,value])=>
    [field,['projected','confirmed','paid'].includes(field)&&value!=null?value/100:value]));
  const uncertainPaid=ledger.issues.includes('conflicting_payment') ||
    ledger.payments.some(row=>cents(row.amount)==null);
  if(uncertainPaid&&!ledger.payments.some(row=>cents(row.amount)!=null)){
    // Preserve currency headings even if every ledger identity is disputed.
    for(const row of budget.currencies||[])if(!aggregates.has(row.currency))
      aggregates.set(row.currency,{currency:row.currency,projected:null,confirmed:null,paid:null});
    for(const row of aggregates.values())row.paid=null;
  }
  return {...budget,unknown_categories:unknown,reconciliationIssues:issues,uncertainPaid,mixed_payment_currency:mixed,
    currencies:[...aggregates.values()].map(format),categories:[...categories.values()].map(format)};
}

export async function saveDeadline(db, tripId, booking, dueDate, installments) {
  const key = {trip_id:tripId, kind:booking.kind, booking_id:booking.id};
  const deadlines = db.from('trip_budget_deadlines');
  const patch={due_date:dueDate};
  if (installments!==undefined) {
    patch.installments=installments;
    // The old dashboard prefilters this column before asking for the live
    // balance. A correction can reopen even the earliest paid instalment.
    if(installments.length)patch.due_date=installments.map(part=>part.due).filter(Boolean).sort()[0]||null;
  }
  const write = booking.revision == null
    ? deadlines.insert({...key,...patch})
    : deadlines.update(patch).match({...key, revision:booking.revision});
  const {data, error} = await write.select('revision');
  if (error) throw error;
  return data?.length === 1 ? data[0].revision : false;
}

export async function savePaymentRate(db, tripId, userId, payment, fields) {
  const {data, error} = await db.from('travel_expenses').update(fields).match({
    trip_id:tripId, id:payment.id, created_by:userId, split_revision:payment.split_revision,
  }).select('split_revision');
  if (error) throw error;
  return data?.length === 1;
}
