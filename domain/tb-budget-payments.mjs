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

export function budgetSchedule({bookings, payments}, today) {
  const linked = new Map();
  for (const payment of payments) {
    if (!payment.booking_id) continue;
    const key = payment.booking_kind + '|' + payment.booking_id;
    if (!linked.has(key)) linked.set(key, []);
    linked.get(key).push(payment);
  }
  return bookings.map(booking => {
    const key = booking.kind + '|' + booking.id;
    const entries = linked.get(key) || [];
    const total = cents(booking.confirmed ?? booking.projected);
    const paid = booking.currency ? sum(entries.map(payment =>
      convert(cents(payment.amount), appliedRate(payment, booking.currency)))) : null;
    const remaining = total == null || paid == null ? null : Math.max(0, total - paid);
    const confirmed = booking.confirmed != null;
    const complete = confirmed && remaining === 0 && !booking.unknown_extras;
    let status = 'undated';
    if (complete) status = 'completed';
    else if (booking.due_date) {
      const days = (Date.parse(booking.due_date) - Date.parse(today)) / 86400000;
      status = days < 0 ? 'overdue' : days <= 7 ? 'imminent' : 'future';
    }
    return {...booking, key, total, paid, remaining, confirmed, status, entries};
  }).sort((a,b) => Number(a.status === 'completed') - Number(b.status === 'completed') ||
    (a.due_date || '9999-12-31').localeCompare(b.due_date || '9999-12-31'));
}

export function budgetEquivalents(budget, schedule, snapshot) {
  const primary = budget.settings?.currency;
  const quote = (amount, currency) => convert(amount, exchangeRate(snapshot, currency, primary));
  const payments = budget.payments.map(payment => {
    const rate = appliedRate(payment, primary);
    const amount = cents(payment.amount);
    const equivalent = rate == null ? quote(amount, payment.currency) : convert(amount, rate);
    return {...payment, original:amount, equivalent, estimated:rate == null};
  });
  const byId = new Map(payments.map(payment => [payment.id, payment]));
  const bookings = schedule.map(row => {
    const paid = sum(row.entries.map(entry => byId.get(entry.id).equivalent));
    const remaining = row.remaining === 0 ? 0 : quote(row.remaining, row.currency);
    const totalEquivalent = row.paid > row.total ? quote(row.total, row.currency) : sum([paid, remaining]);
    const paidEstimated = row.entries.some(entry => byId.get(entry.id).estimated);
    return {...row, totalEquivalent, paidEquivalent:paid, remainingEquivalent:remaining, paidEstimated};
  });
  // Count every ledger row once, irrespective of its split. Only add the unpaid
  // balance of an active reservation. Settlements never enter get_trip_budget_v2.
  const paid = sum(payments.map(row => row.equivalent));
  const remaining = sum(bookings.map(row => row.remainingEquivalent));
  const incomplete = Object.keys(budget.unknown_categories).length > 0 ||
    bookings.some(row => row.unknown_extras || row.total == null);
  const projected = incomplete || !(payments.length || bookings.length) ? null : sum([paid, remaining]);
  return {primary, payments, bookings, paid, remaining:incomplete ? null : remaining, projected};
}

export async function saveDeadline(db, tripId, booking, dueDate) {
  const key = {trip_id:tripId, kind:booking.kind, booking_id:booking.id};
  const deadlines = db.from('trip_budget_deadlines');
  const write = booking.revision == null
    ? deadlines.insert({...key, due_date:dueDate})
    : deadlines.update({due_date:dueDate}).match({...key, revision:booking.revision});
  const {data, error} = await write.select('revision');
  if (error) throw error;
  return data?.length === 1;
}

export async function savePaymentRate(db, tripId, userId, payment, fields) {
  const {data, error} = await db.from('travel_expenses').update(fields).match({
    trip_id:tripId, id:payment.id, created_by:userId, split_revision:payment.split_revision,
  }).select('split_revision');
  if (error) throw error;
  return data?.length === 1;
}
