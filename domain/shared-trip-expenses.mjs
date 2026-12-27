import {budgetPrimaryCurrency,budgetSchedule,manualRate} from './tb-budget-payments.mjs';
import {budgetCopy,loadOperationalBudget} from './tb-budget-view.mjs';

// Shared expenses for generic trips. No automatic FX or bank transfer.
const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const isoCurrency = value => /^[A-Z]{3}$/.test(value);
const readNumber = value => String(value ?? '').trim().replace(',', '.');

export function amountToCents(input) {
  const raw = readNumber(input);
  if (!/^\d{1,12}(?:\.\d{1,2})?$/.test(raw)) throw Error('Indica un import amb un màxim de dos decimals.');
  const [whole, fraction = ''] = raw.split('.');
  const cents = Number(whole) * 100 + Number((fraction + '00').slice(0, 2));
  if (!Number.isSafeInteger(cents) || cents <= 0) throw Error('L’import ha de ser superior a zero.');
  return cents;
}

export function equalShares(cents, ids) {
  const unique = [...new Set(ids)];
  if (!Number.isSafeInteger(cents) || cents <= 0 || unique.length === 0 || unique.length !== ids.length || !unique.every(id => uuidPattern.test(id))) {
    throw Error('Tria almenys un participant vàlid.');
  }
  const base = Math.floor(cents / unique.length);
  const remainder = cents % unique.length;
  if (base === 0) throw Error('L’import és massa petit per repartir-lo entre tantes persones.');
  return unique.map((user_id, index) => ({ user_id, amount_cents: base + (index < remainder ? 1 : 0) }));
}

export function customShares(cents, values) {
  const shares = values.map(row => ({ user_id: row.user_id, amount_cents: amountToCents(row.amount) }));
  if (shares.length === 0 || new Set(shares.map(row => row.user_id)).size !== shares.length ||
      !shares.every(row => uuidPattern.test(row.user_id)) ||
      shares.reduce((sum, row) => sum + row.amount_cents, 0) !== cents) {
    throw Error('La suma de les parts ha de coincidir exactament amb la despesa.');
  }
  return shares;
}

export function summarizeSharedExpenses(expenses, settlements, memberIds) {
  const ids = new Set(memberIds);
  const currencies = new Map();
  const group = currency => {
    if (!currencies.has(currency)) currencies.set(currency, { currency, balances: new Map(memberIds.map(id => [id, 0])), expenseCents: 0, settlementCents: 0, movements: 0 });
    return currencies.get(currency);
  };
  for (const row of expenses) {
    if (!ids.has(row.payer_user_id) || !isoCurrency(row.currency) || !Array.isArray(row.split_shares)) continue;
    const cents = amountToCents(String(row.amount));
    const parts = row.split_shares;
    if (!parts.length || parts.reduce((sum, part) => sum + Number(part.amount_cents), 0) !== cents ||
        new Set(parts.map(part => part.user_id)).size !== parts.length ||
        !parts.every(part => ids.has(part.user_id) && Number.isSafeInteger(Number(part.amount_cents)) && Number(part.amount_cents) > 0)) continue;
    const g = group(row.currency);
    g.expenseCents += cents;
    g.movements += 1;
    g.balances.set(row.payer_user_id, (g.balances.get(row.payer_user_id) || 0) + cents);
    for (const part of parts) g.balances.set(part.user_id, (g.balances.get(part.user_id) || 0) - Number(part.amount_cents));
  }
  for (const row of settlements) {
    if (!ids.has(row.payer_user_id) || !ids.has(row.receiver_user_id) || !isoCurrency(row.currency)) continue;
    const cents = amountToCents(String(row.amount));
    const g = group(row.currency);
    g.settlementCents += cents;
    g.balances.set(row.payer_user_id, (g.balances.get(row.payer_user_id) || 0) + cents);
    g.balances.set(row.receiver_user_id, (g.balances.get(row.receiver_user_id) || 0) - cents);
  }
  return [...currencies.values()].sort((a,b) => a.currency.localeCompare(b.currency)).map(g => {
    if ([...g.balances.values()].reduce((sum, n) => sum + n, 0) !== 0) throw Error('Els saldos no quadren.');
    const creditors = [...g.balances].filter(([, cents]) => cents > 0).map(([id, cents]) => ({ id, cents }));
    const debtors = [...g.balances].filter(([, cents]) => cents < 0).map(([id, cents]) => ({ id, cents: -cents }));
    const suggestions = [];
    let i = 0, j = 0;
    while (i < debtors.length && j < creditors.length) {
      const cents = Math.min(debtors[i].cents, creditors[j].cents);
      suggestions.push({ from: debtors[i].id, to: creditors[j].id, amount_cents: cents, currency: g.currency });
      debtors[i].cents -= cents;
      creditors[j].cents -= cents;
      if (debtors[i].cents === 0) i++;
      if (creditors[j].cents === 0) j++;
    }
    return { ...g, suggestions };
  });
}

export function needsSharedExpenseReview(expense, participants) {
  if (!expense?.payer_user_id || !Array.isArray(expense.split_shares) || !expense.created_at) return false;
  const recordedAt = Date.parse(expense.created_at);
  if (!Number.isFinite(recordedAt)) return false;
  const originalMembers = new Set(expense.split_shares.map(part => part.user_id));
  return participants.some(member => !originalMembers.has(member.user_id) &&
    Number.isFinite(Date.parse(member.created_at)) && Date.parse(member.created_at) > recordedAt);
}

export function sameSharedAllocation(a, b) {
  return Array.isArray(a) && Array.isArray(b) && a.length === b.length &&
    a.every(part => b.some(other => part.user_id === other.user_id &&
      Number(part.amount_cents) === Number(other.amount_cents)));
}

export function formatSharedMoney(cents, currency) {
  return new Intl.NumberFormat('ca-ES', { style: 'currency', currency, minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(cents / 100);
}

// Independent of split_shares: these cents allocate the same payment to services.
export function bookingParts(keys, amounts, total) {
  if (keys.length<2 || keys.length!==amounts.length || new Set(keys).size!==keys.length) return null;
  const values = amounts.map(value=>/^0(?:[.,]00?)?$/.test(value) ? 0 : amountToCents(value));
  if (values.reduce((sum,value)=>sum+value,0)!==total) return null;
  return Object.fromEntries(keys.map((key,i)=>[key,values[i]]));
}

// A payment form may outlive the budget snapshot from which it was opened.
export function paymentTargetUnchanged(expected,current) {
  return !!current && current.key===expected.key &&
    current.total===expected.total && current.paid===expected.paid &&
    current.currency===expected.currency && current.state===expected.state &&
    current.confirmed===expected.confirmed && (current.unknown_extras||0)===(expected.unknown_extras||0) &&
    !current.coveredBy && current.state!=='completed' && !current.allocationIssue && !current.invalidPlan &&
    JSON.stringify(current.installments??[])===JSON.stringify(expected.installments??[]) &&
    JSON.stringify(current.purchaseMembers??[])===JSON.stringify(expected.purchaseMembers??[]);
}

export function expenseBookingLabel(booking,copy,formatDate) {
  const date=booking.booking_date&&formatDate(booking.booking_date);
  return [booking.label||copy[booking.category],booking.passengers,booking.reference,date].filter(Boolean).join(' · ');
}

export function mountSharedExpenses({root, db, tripId, userId, current, language = 'ca', copy = budgetCopy(language), fromBudget = false, selected = null, purchase = null, primary = null}) {
  let alive = true;
  let busy = false;
  let rows = [];
  let settlements = [];
  let bookings = [];
  let linksAvailable = false;
  let selectedSnapshot=null,purchaseInvalid=false;
  let focusOnOpen = fromBudget;
  let members = [];
  let labels = [];
  let mode = 'equal';
  let meTab = 'summary';
  let editingExpenseId = null;
  let currency = 'EUR';
  let request = 0;
  const active = () => alive && current();
  const neutralLabel = ({ca:'Indistint',es:'Indistinto',en:'Unassigned',fr:'Non attribué',it:'Non assegnato'})[language] || 'Indistint';
  const jointLabel = ({ca:'Compte comú',es:'Cuenta común',en:'Joint account',fr:'Compte commun',it:'Conto comune'})[language] || 'Compte comú';
  const sourceLabel = row => row.paid_by==='Compte comú' ? jointLabel : neutralLabel;
  const neutralHint = ({ca:'Compta al pressupost sense generar deutes entre viatgers.',es:'Cuenta en el presupuesto sin generar deudas entre viajeros.',en:'Counts towards the budget without creating debts between travellers.',fr:'Inclus dans le budget sans créer de dettes entre voyageurs.',it:'Incluso nel budget senza creare debiti tra viaggiatori.'})[language] || neutralLabel;
  const name = id => labels.find(l => l.user_id === id)?.display_name ||
    (id === userId ? copy.you : copy.traveler + ' ' + (members.findIndex(m => m.user_id === id) + 1 || id.slice(0,6)));
  const option = (id, selected = false) => '<option value="' + escapeHtml(id) + '"' + (selected ? ' selected' : '') + '>' + escapeHtml(name(id)) + '</option>';
  const money = (cents, iso) => fromBudget ? new Intl.NumberFormat(language, {style:'currency',currency:iso}).format(cents / 100) : formatSharedMoney(cents, iso);
  const status = (message, error = false) => {
    const el = root.querySelector('[data-shared-status]');
    if (el) { el.textContent = message; el.classList.toggle('error', error); }
  };
  const memberOptions = selected => members.map(m => option(m.user_id, m.user_id === selected)).join('');

  const bookingValue = row => row.budget_booking_id ? row.budget_booking_kind + '|' + row.budget_booking_id : '';

  const expenseCategories = {Menjar:'food',Vols:'flight',Transport:'transport',Entrades:'activity',
    Allotjament:'accommodation','Lloguer de cotxes':'car_rental',Compres:'shopping',Altres:'other'};
  const bookingDate = new Intl.DateTimeFormat(language,{month:'short',day:'numeric',timeZone:'UTC'});
  const selectedBooking = value => bookings.find(booking => booking.kind + '|' + booking.id === value);

  function bookingLabel(booking) {
    return expenseBookingLabel(booking,copy,value=>bookingDate.format(new Date(value)));
  }

  function bookingSelect(selected = '') {
    if (!linksAvailable || (!bookings.length && !selected)) return '';
    const options = bookings.map(booking => {
      const value = booking.kind + '|' + booking.id;
      return '<option value="' + escapeHtml(value) + '"' + (value === selected ? ' selected' : '') + '>' + escapeHtml(bookingLabel(booking)) + '</option>';
    });
    if (selected && !selectedBooking(selected)) {
      options.push('<option value="' + escapeHtml(selected) + '" selected>' + copy.unavailableBooking + '</option>');
    }
    return '<label>' + copy.booking + '<select name="booking"><option value="">' + copy.noBooking + '</option>' + options.join('') + '</select></label>';
  }

  function expenseBooking(form) {
    const [kind, id] = (form.elements.booking?.value || '').split('|');
    return {budget_booking_kind:kind || null, budget_booking_id:id || null};
  }

  function renderParticipantChoices() {
    const target = root.querySelector('[data-shared-participants]');
    if (!target) return;
    target.innerHTML = members.map(m => '<label class="shared-expense-participant"><span><input type="checkbox" data-split-member="' + escapeHtml(m.user_id) + '" checked> ' + escapeHtml(name(m.user_id)) + '</span><input type="number" inputmode="decimal" min="0.01" step="0.01" data-split-amount="' + escapeHtml(m.user_id) + '" aria-label="' + escapeHtml(copy.part.replace('{name}',name(m.user_id))) + '" disabled></label>').join('');
    const update = () => {
      for (const input of target.querySelectorAll('[data-split-amount]')) {
        const checkbox = [...target.querySelectorAll('[data-split-member]')].find(x => x.dataset.splitMember === input.dataset.splitAmount);
        input.disabled = mode !== 'custom' || !checkbox?.checked;
      }
    };
    target.querySelectorAll('[data-split-member]').forEach(input => input.addEventListener('change', update));
    update();
  }


  function editSplitMarkup(row) {
    const former = row.split_shares.some(part => !members.some(member => member.user_id === part.user_id));
    if (former) return '<p class="muted">Aquest repartiment inclou antics participants. No es pot editar des d’aquesta pantalla.</p>';
    const selectedIds = row.split_shares.map(part => part.user_id);
    const total = amountToCents(String(row.amount));
    const equal = sameSharedAllocation(row.split_shares, equalShares(total,selectedIds));
    return '<form class="shared-expense-form shared-expense-editor" data-edit-split="' + escapeHtml(row.id) + '">' +
      '<h4>Revisa el repartiment de ' + escapeHtml(row.description) + '</h4>' +
      '<p class="muted">Només canviarem qui assumeix els ' + money(total,row.currency) + '. La despesa, el pagador i la moneda es conservaran.</p>' +
      '<fieldset><legend>Nou repartiment</legend><label><input type="radio" name="edit-mode" value="equal"' + (equal?' checked':'') + '> A parts iguals</label> ' +
      '<label><input type="radio" name="edit-mode" value="custom"' + (!equal?' checked':'') + '> Imports personalitzats</label><div data-edit-participants>' +
      members.map(member => {
        const part = row.split_shares.find(s => s.user_id === member.user_id);
        return '<label class="shared-expense-participant"><span><input type="checkbox" data-edit-member="' + escapeHtml(member.user_id) + '"' + (part?' checked':'') + '> ' +
          escapeHtml(name(member.user_id)) + '</span><input type="number" inputmode="decimal" step="0.01" min="0.01" data-edit-amount="' +
          escapeHtml(member.user_id) + '" aria-label="Part de ' + escapeHtml(name(member.user_id)) + '"' +
          (equal||!part?' disabled':'') + ' value="' + (part?(Number(part.amount_cents)/100).toFixed(2):'') + '"></label>';
      }).join('') + '</div></fieldset>' +
      '<p class="muted" data-edit-preview aria-live="polite"></p>' +
      '<div class="shared-expense-inline"><button type="submit">Desa el nou repartiment</button><button type="button" class="secondary" data-cancel-edit>Cancel·la</button></div></form>';
  }

  function updateSplitPreview(form, editedRow = null) {
    if (!form) return;
    const out = form.querySelector(editedRow?'[data-edit-preview]':'[data-new-preview]');
    if (!out) return;
    if (!editedRow && ['unassigned','joint'].includes(form.elements.payer.value)) { out.textContent=neutralHint; return; }
    const prefix = editedRow?'edit':'split';
    const inputs = [...form.querySelectorAll(editedRow?'[data-edit-member]':'[data-split-member]')];
    const selected = inputs.filter(x=>x.checked).map(x=>editedRow?x.dataset.editMember:x.dataset.splitMember);
    const selectionMode = form.querySelector('input[name="' + (editedRow?'edit-mode':'mode') + '"]:checked')?.value;
    for (const input of form.querySelectorAll(editedRow?'[data-edit-amount]':'[data-split-amount]')) {
      const memberId = editedRow ? input.dataset.editAmount : input.dataset.splitAmount;
      input.disabled = selectionMode !== 'custom' || !selected.includes(memberId);
    }
    if (!editedRow && !form.elements.amount.value) { out.textContent = ''; return; }
    try {
      const cents = editedRow ? amountToCents(String(editedRow.amount)) : amountToCents(form.elements.amount.value);
      const parts = selectionMode === 'custom' ? customShares(cents,selected.map(user_id=>({
        user_id, amount: form.querySelector('[data-' + prefix + '-amount="' + user_id + '"]').value
      }))) : equalShares(cents,selected);
      const iso = editedRow?.currency || form.elements.currency.value.trim().toUpperCase();
      if (!isoCurrency(iso)) throw Error('Indica una moneda ISO vàlida.');
      out.textContent = copy.split + ' · ' + parts.map(part=>name(part.user_id)+' '+money(part.amount_cents,iso)).join(' · ');
    } catch (error) {
      out.textContent = fromBudget ? copy.invalidExpense : error?.message || 'Revisa el repartiment abans de desar.';
    }
  }

  async function requireCurrentMembers() {
    const {data,error} = await db.from('trip_members').select('user_id').eq('trip_id',tripId);
    if (error) throw error;
    const same = data?.length === members.length && data.every(member=>members.some(m=>m.user_id===member.user_id));
    if (!same) throw Error('Han canviat els participants del viatge. Prem «Actualitza» abans de desar per revisar el repartiment.');
  }

  function render() {
    if (!active()) return;
    const accountingIds = [...new Set([...members.map(x => x.user_id), ...rows.flatMap(x => [x.payer_user_id,...(x.split_shares||[]).map(part => part.user_id)]), ...settlements.flatMap(x => [x.payer_user_id,x.receiver_user_id])].filter(id => uuidPattern.test(id||'')))];
    const summaries = summarizeSharedExpenses(rows, settlements, accountingIds);
    const legacyCount = rows.filter(x => !x.payer_unassigned && (!x.payer_user_id || !x.split_shares)).length;
    const needsReview = rows.filter(row => needsSharedExpenseReview(row,members));
    mode = 'equal';
    root.innerHTML = '<p class="message" data-shared-status role="status" aria-live="polite"></p><section class="card"><h2>💸 Despeses compartides</h2><p class="muted">Cada persona apunta el que ha pagat. Freya calcula els saldos del grup, per moneda, sense barrejar pressupost i pagaments.</p><button type="button" class="secondary" data-shared-refresh>↻ Actualitza</button> <button type="button" class="secondary" data-shared-csv>📤 Exporta CSV</button></section>' +
      (needsReview.length ? '<section class="card"><h3>Revisa les despeses anteriors</h3><p>Des que es van registrar ' + needsReview.length + ' despesa(es), s’han incorporat nous participants. <strong>No hem canviat cap repartiment automàticament.</strong> Pots revisar-los a «Moviments».</p></section>' : '') +
      '<section class="card"><h3>👥 Participants (' + members.length + ')</h3><p class="muted">Es reutilitzen els membres d’aquest viatge. Cadascú pot posar el seu nom visible al grup.</p><form data-shared-label class="shared-expense-inline"><label>El meu nom<input data-shared-my-name type="text" maxlength="60" placeholder="Nom visible" value="' + escapeHtml(labels.find(l => l.user_id === userId)?.display_name || '') + '" required></label><button type="submit">Desa el nom</button></form><p class="muted">Si falta algú, convida’l des de «Viatgers» al tauler.</p></section>' +
      '<section class="card"><h3>📊 Com van els comptes?</h3>' + (summaries.length ? summaries.map(g => '<section class="shared-expense-currency"><h4>' + escapeHtml(g.currency) + ' · ' + money(g.expenseCents, g.currency) + ' gastats</h4>' +
        [...g.balances].map(([id, cents]) => '<p><strong>' + escapeHtml(name(id)) + '</strong>: ' + (cents > 0 ? 'li deuen ' : cents < 0 ? 'deu ' : 'al dia ') + money(Math.abs(cents), g.currency) + '</p>').join('') +
        '<h4>Per saldar els comptes</h4>' + (g.suggestions.length ? g.suggestions.map(s => '<div class="shared-expense-settle"><span>' + escapeHtml(name(s.from)) + ' → ' + escapeHtml(name(s.to)) + ': <strong>' + money(s.amount_cents, s.currency) + '</strong></span>' + ((s.from === userId || s.to === userId) && members.some(m => m.user_id === s.from) && members.some(m => m.user_id === s.to) ? '<button type="button" class="secondary" data-propose-payment="' + escapeHtml(s.from + '|' + s.to + '|' + s.amount_cents + '|' + s.currency) + '">Registra el pagament</button>' : '<small>Participant antic: liquidació manual pendent</small>') + '</div>').join('') : '<p>Tot saldat en aquesta moneda. ✅</p>') + '</section>').join('') : '<p class="muted">Quan afegiu la primera despesa, aquí veureu què deu cadascú.</p>') +
      (legacyCount ? '<p class="muted">Hi ha ' + legacyCount + ' despeses antigues sense repartiment: es conserven i no es compten com a deutes.</p>' : '') + '</section>' +
      '<section class="card" data-expense-card><h3 tabindex="-1">' + copy.add + '</h3>' +
      '<form data-shared-expense class="shared-expense-form">' +
      '<label>' + copy.description + '<input name="description" maxlength="200" required></label>' +
      '<div class="shared-expense-inline"><label>' + copy.amount + '<input name="amount" type="number" inputmode="decimal" min="0.01" max="999999999.99" step="0.01" required></label><label>' + copy.currency + '<input name="currency" maxlength="3" pattern="[A-Za-z]{3}" value="' + escapeHtml(currency) + '" required></label></div>' +
      (purchase ? '<section data-allocation><strong>'+copy.allocation+'</strong>'+
        purchase.map(row=>'<label>'+escapeHtml([row.label||copy[row.category],row.passengers,row.booking_date].filter(Boolean).join(' · '))+
         '<input data-service-amount type="number" step="0.01" min="0" inputmode="decimal" required></label>').join('')+
        '<button type="button" class="secondary" data-divide>'+copy.divide+'</button></section>' : bookingSelect()) +
      (primary ? '<label data-actual-rate hidden>' + copy.optionalRate + '<span></span><input name="actualRate" inputmode="decimal"></label>' : '') +
      '<div class="shared-expense-inline"><label>' + copy.payer + '<select name="payer" required>' + memberOptions(userId) + '<option value="joint">' + jointLabel + '</option><option value="unassigned">' + neutralLabel + '</option>' + '</select></label><label>' + copy.date + '<input name="date" type="date" value="' + new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10) + '"></label></div>' +
      '<label data-expense-category>' + copy.category + '<select name="category">' + Object.entries(expenseCategories).map(([value,label]) => '<option value="' + value + '">' + copy[label] + '</option>').join('') + '</select></label>' +
      '<fieldset' + (fromBudget && members.length===1 ? ' class="hidden"' : '') + '><legend>' + copy.split + '</legend><label><input type="radio" name="mode" value="equal" checked> ' + copy.equal + '</label> <label><input type="radio" name="mode" value="custom"> ' + copy.custom + '</label><div data-shared-participants></div></fieldset>' +
      '<p class="muted" data-new-preview aria-live="polite"></p><button type="submit" data-shared-save>' + copy.expenseSave + '</button></form></section>' +
      '<section class="card"><h3>💸 Registrar un pagament ja fet</h3><p class="muted">Només registra un Bizum, transferència o pagament en efectiu que ja s’ha realitzat. Freya no mou diners.</p>' +
      '<form data-shared-payment class="shared-expense-form"><div class="shared-expense-inline"><label>Qui ha pagat<select name="payer" required>' + memberOptions(userId) + '</select></label><label>Qui ha rebut<select name="receiver" required>' + memberOptions(members.find(m => m.user_id !== userId)?.user_id) + '</select></label></div>' +
      '<div class="shared-expense-inline"><label>Import<input name="amount" type="number" min="0.01" max="999999999.99" inputmode="decimal" step="0.01" required></label><label>Moneda ISO<input name="currency" maxlength="3" pattern="[A-Z]{3}" value="' + escapeHtml(currency) + '" required></label></div><button type="submit" data-shared-pay>Registra la liquidació</button></form></section>' +
      '<section class="card"><h3>🧾 Moviments</h3>' + ([...rows.filter(r => r.payer_unassigned || (r.payer_user_id && r.split_shares)).map(r => ({ kind:'expense',...r })), ...settlements.map(r => ({ kind:'settlement',...r }))].sort((a,b) => (b.created_at || '').localeCompare(a.created_at || '')).map(r => {
        const cents = amountToCents(String(r.amount));
        const description = r.kind === 'expense' ? r.description : 'Liquidació · ' + name(r.payer_user_id) + ' → ' + name(r.receiver_user_id);
        const isExpense = r.kind === 'expense';
        const canEdit = isExpense && !r.payer_unassigned && r.created_by === userId;
        const oldSplit = isExpense && needsSharedExpenseReview(r,members);
        const parts = r.payer_unassigned ? neutralHint : isExpense ? r.split_shares.map(part=>name(part.user_id)+' '+money(Number(part.amount_cents),r.currency)).join(' · ') : '';
        return '<div class="shared-expense-entry"><div class="shared-expense-movement"><div><strong>' + escapeHtml(description) + '</strong><small>' + escapeHtml(r.payer_unassigned ? sourceLabel(r) : name(r.payer_user_id)) + ' · ' + escapeHtml(r.expense_date || r.created_at?.slice(0,10) || '') + '</small></div><strong>' + money(cents,r.currency) + '</strong>' +
          (canEdit ? '<button type="button" class="secondary" data-open-edit="' + escapeHtml(r.id) + '">Edita repartiment</button>' : '') +
          (r.created_by === userId ? '<button type="button" class="secondary" data-shared-remove="' + escapeHtml(r.kind + '|' + r.id) + '">Elimina</button>' : '') + '</div>' +
          (isExpense ? '<p class="muted">Repartiment: ' + escapeHtml(parts) + '</p>' : '') +
          (bookingValue(r) ? '<p class="muted">' + escapeHtml(copy.booking + ' · ' + (selectedBooking(bookingValue(r)) ? bookingLabel(selectedBooking(bookingValue(r))) : copy.unavailableBooking)) + '</p>' : '') +
          (r.budget_parts ? '<p class="muted">'+escapeHtml(copy.booking)+' · '+Object.keys(r.budget_parts).map(key=>escapeHtml(selectedBooking(key)?bookingLabel(selectedBooking(key)):copy.unavailableBooking)).join(' / ')+'</p>' : '') +
          (canEdit && !r.budget_parts && linksAvailable && (bookings.length || bookingValue(r)) ?
            '<details><summary>' + copy.editBooking + '</summary><form class="shared-expense-form" data-edit-booking="' + escapeHtml(r.id) + '">' + bookingSelect(bookingValue(r)) + '<button type="submit">' + copy.save + '</button></form></details>' : '') +
          (oldSplit ? '<p class="muted">Una persona s’ha incorporat després d’aquesta despesa. Revisa si cal incloure-la.</p>' : '') +
          (isExpense && editingExpenseId === r.id ? editSplitMarkup(r) : '') +
          '</div>';
      }).join('') || '<p class="muted">Encara no hi ha moviments.</p>') + '</section>';
    if (!fromBudget) {
      const words = ({ca:['Fem comptes?','Resum','Despesa','Liquidació','Participants'],es:['¿Hacemos cuentas?','Resumen','Gasto','Liquidación','Participantes'],en:['Let’s settle up','Summary','Expense','Settlement','Participants'],fr:['On fait les comptes ?','Résumé','Dépense','Règlement','Participants'],it:['Facciamo i conti?','Riepilogo','Spesa','Saldo','Partecipanti']})[language] || ['Fem comptes?','Resum','Despesa','Liquidació','Participants'];
      const cards = [...root.querySelectorAll(':scope > section.card')];
      const hero = cards[0];
      const expense = root.querySelector('[data-expense-card]');
      const payment = root.querySelector('[data-shared-payment]').closest('section.card');
      hero.classList.add('me-shared-hero');
      hero.querySelector('h2').textContent = words[0];
      const nav = document.createElement('nav');
      nav.className = 'me-shared-nav';
      nav.setAttribute('aria-label', words[0]);
      const tabs = ['summary','expense','payment'];
      nav.innerHTML = tabs.map((key,i)=>'<button type="button" data-me-shared-tab="'+key+'">'+words[i+1]+'</button>').join('');
      hero.after(nav);
      const tiles = document.createElement('div');
      tiles.className = 'me-shared-tiles';
      tiles.innerHTML = '<div><small>'+words[4]+'</small><strong>'+members.length+'</strong></div><div><small>'+words[2]+'</small><strong>'+ (summaries.length ? summaries.map(g=>escapeHtml(money(g.expenseCents,g.currency))).join('<br>') : '0')+'</strong></div>';
      nav.after(tiles);
      const show = key => {
        meTab = key;
        for (const card of cards) card.hidden = card !== hero && (key === 'summary' ? card === expense || card === payment : card !== (key === 'expense' ? expense : payment));
        tiles.hidden = key !== 'summary';
        nav.querySelectorAll('button').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.meSharedTab===key)));
      };
      nav.addEventListener('click',event=>{const button=event.target.closest('[data-me-shared-tab]');if(button)show(button.dataset.meSharedTab);});
      root.querySelectorAll('[data-propose-payment]').forEach(button=>button.addEventListener('click',()=>show('payment')));
      show(meTab);
    }
    renderParticipantChoices();
    if (focusOnOpen) {
      focusOnOpen = false;
      root.querySelector('[data-expense-card] h3')?.focus();
    }
    root.querySelectorAll('[data-edit-booking]').forEach(form => form.onsubmit = saveBookingEdit);
    const newExpenseForm = root.querySelector('[data-shared-expense]');
    newExpenseForm.elements.payer.addEventListener('change',()=>{
      const neutral = ['unassigned','joint'].includes(newExpenseForm.elements.payer.value);
      const fields = newExpenseForm.querySelector('fieldset');
      fields.hidden = fields.disabled = neutral;
      fields.classList.toggle('hidden',neutral || (fromBudget && members.length===1));
      updateSplitPreview(newExpenseForm);
    });
    if (purchase) {
      newExpenseForm.querySelector('[data-expense-category]').classList.add('hidden');
      const fields=[...newExpenseForm.querySelectorAll('[data-service-amount]')];
      const codes=new Set(purchase.map(row=>row.currency).filter(Boolean));
      const iso=codes.size===1?[...codes][0]:primary||'';
      newExpenseForm.elements.currency.value=iso;
      newExpenseForm.elements.description.value=(copy.jointPay+' · '+purchase.map(row=>row.label||copy[row.category]).join(' / ')).slice(0,200);
      if (purchaseInvalid || purchase.some(row=>!selectedBooking(row.key) || row.allocationIssue || row.status==='completed')) {
        newExpenseForm.querySelector('[data-shared-save]').disabled=true;
        status(copy.unavailableBooking,true);
      }
      if (iso && purchase.every(row=>row.currency===iso && row.remaining!=null)) {
        const total=purchase.reduce((sum,row)=>sum+row.remaining,0);
        if (total) {
          newExpenseForm.elements.amount.value=(total/100).toFixed(2);
          fields.forEach((field,i)=>field.value=(purchase[i].remaining/100).toFixed(2));
        }
      }
      newExpenseForm.elements.currency.addEventListener('input',()=>{
        newExpenseForm.elements.amount.value='';
        fields.forEach(field=>field.value='');
      });
      newExpenseForm.querySelector('[data-divide]').onclick=()=>{
        if (!newExpenseForm.elements.amount.reportValidity()) return;
        const total=amountToCents(newExpenseForm.elements.amount.value);
        fields.forEach((field,i)=>field.value=((Math.floor(total/fields.length)+(i<total%fields.length?1:0))/100).toFixed(2));
      };
    }
    if (selected) {
      const key = selected.kind + '|' + selected.id;
      if (!selectedBooking(key) || selected.allocationIssue || selected.status==='completed') {
        newExpenseForm.querySelector('[data-shared-save]').disabled = true;
        status(copy.unavailableBooking,true);
      } else {
        selectedSnapshot=selected;
        newExpenseForm.elements.booking.value = key;
        newExpenseForm.elements.description.value = (selected.label || copy[selected.category]).slice(0,200);
        newExpenseForm.elements.currency.value = selected.currency || primary || currency;
        const next=selected.parts?.find(part=>part.remaining>0);
        if (next) {
          newExpenseForm.elements.description.value=next.label;
          newExpenseForm.elements.amount.value=(next.remaining/100).toFixed(2);
        }
        newExpenseForm.querySelector('[data-expense-category]').classList.add('hidden');
      }
      selected = null;
    }
    if (primary) {
      const rateField = newExpenseForm.querySelector('[data-actual-rate]');
      const updatePair = () => {
        const iso = newExpenseForm.elements.currency.value.trim().toUpperCase();
        const available = isoCurrency(iso) && iso !== primary;
        rateField.classList.toggle('hidden',!available);
        rateField.hidden = !available;
        rateField.querySelector('span').textContent = '1 ' + iso + ' → ' + primary;
        newExpenseForm.elements.actualRate.value = '';
      };
      newExpenseForm.elements.currency.addEventListener('input',updatePair);
      updatePair();
    }
    newExpenseForm.addEventListener('input',()=>updateSplitPreview(newExpenseForm));
    newExpenseForm.addEventListener('change',()=>{
      newExpenseForm.querySelector('[data-expense-category]').classList.toggle('hidden',!!purchase||!!newExpenseForm.elements.booking?.value);
      updateSplitPreview(newExpenseForm);
    });
    updateSplitPreview(newExpenseForm);
    root.querySelectorAll('[data-open-edit]').forEach(button=>button.onclick=()=>{
      editingExpenseId = button.dataset.openEdit;
      render();
      root.querySelector('[data-edit-split]')?.scrollIntoView({behavior:'smooth',block:'center'});
    });
    const editForm = root.querySelector('[data-edit-split]');
    if (editForm) {
      const row = rows.find(r=>r.id===editForm.dataset.editSplit);
      if (row) {
        editForm.addEventListener('input',()=>updateSplitPreview(editForm,row));
        editForm.addEventListener('change',()=>updateSplitPreview(editForm,row));
        editForm.onsubmit = saveSplitEdit;
        editForm.querySelector('[data-cancel-edit]').onclick=()=>{editingExpenseId=null;render();};
        updateSplitPreview(editForm,row);
      }
    }
    root.querySelector('[data-shared-refresh]').onclick = () => void load();
    root.querySelector('[data-shared-csv]').onclick = exportCSV;
    root.querySelectorAll('input[name="mode"]').forEach(input => input.onchange = () => {
      mode = input.value;
      root.querySelectorAll('[data-split-amount]').forEach(amount => { const box = root.querySelector('[data-split-member="' + amount.dataset.splitAmount + '"]'); amount.disabled = mode !== 'custom' || !box?.checked; });
    });
    root.querySelector('[data-shared-label]').onsubmit = saveLabel;
    root.querySelector('[data-shared-expense]').onsubmit = saveExpense;
    root.querySelector('[data-shared-payment]').onsubmit = savePayment;
    for (const form of [root.querySelector('[data-shared-expense]'),root.querySelector('[data-shared-payment]')]) {
      form.addEventListener('input', () => { delete form.dataset.pendingId; });
      form.addEventListener('change', () => { delete form.dataset.pendingId; });
    }
    root.querySelectorAll('[data-propose-payment]').forEach(button => button.onclick = () => {
      const [from, to, cents, iso] = button.dataset.proposePayment.split('|');
      const form = root.querySelector('[data-shared-payment]');
      form.elements.payer.value = from;
      form.elements.receiver.value = to;
      form.elements.amount.value = (Number(cents) / 100).toFixed(2);
      form.elements.currency.value = iso;
      form.scrollIntoView({ behavior:'smooth', block:'center' });
    });
    root.querySelectorAll('[data-shared-remove]').forEach(button => button.onclick = () => void remove(button.dataset.sharedRemove));
  }

  async function load() {
    const serial = ++request;
    if (!active()) return;
    root.textContent = '';
    const expenseFields = 'id,payer_unassigned,description,amount,currency,paid_by,payer_user_id,split_shares,split_revision,expense_date,created_at,created_by';
    const loadExpenses = fields => db.from('travel_expenses').select(fields).eq('trip_id',tripId).order('created_at',{ascending:false});
    const queries = await Promise.all([
      db.from('trip_members').select('user_id,created_at').eq('trip_id',tripId).order('created_at'),
      db.from('trip_expense_member_labels').select('user_id,display_name').eq('trip_id',tripId),
      loadExpenses(expenseFields + ',budget_booking_kind,budget_booking_id,budget_parts'),
      db.from('trip_expense_settlements').select('id,trip_id,payer_user_id,receiver_user_id,amount,currency,created_by,created_at').eq('trip_id',tripId).order('created_at',{ascending:false}),
      db.from('trip_budget_bookings').select('id,kind,category,label,booking_date').eq('trip_id',tripId).order('booking_date').order('category').order('label').order('id'),
      fromBudget?loadOperationalBudget(db,tripId).then(data=>({data}),error=>({error})):Promise.resolve(null)
    ]);
    if (!active() || serial !== request) return;
    const details=queries.pop();
    const detailed=!details?.error && Array.isArray(details?.data?.bookings) && Array.isArray(details?.data?.payments);
    const booked=queries.pop();
    if (selected || purchase) {
      if (!detailed) {root.textContent=copy.loadError;return;}
      const schedule=budgetSchedule(details.data,new Date().toISOString().slice(0,10));
      if (selected) {
        const refreshed=schedule.find(row=>row.key===selected.key);
        if (!refreshed || !paymentTargetUnchanged(selected,refreshed) || refreshed.status==='completed') {
          root.textContent=copy.changed;return;
        }
        selected=refreshed;
      }
      if(purchase){
        const refreshed=purchase.map(row=>schedule.find(next=>next.key===row.key));
        purchaseInvalid=refreshed.some((row,i)=>!row || !paymentTargetUnchanged(purchase[i],row) || row.status==='completed');
        if(purchaseInvalid){root.textContent=copy.changed;return;}
        purchase=refreshed;
      }
    }
    if(detailed)primary=budgetPrimaryCurrency(details.data);
    if (['42703','PGRST204'].includes(queries[2].error?.code)) queries[2] = await loadExpenses(expenseFields+',budget_booking_kind,budget_booking_id');
    const hasBudgetColumns = !queries[2].error;
    if (['42703','PGRST204'].includes(queries[2].error?.code)) queries[2] = await loadExpenses(expenseFields);
    if (!active() || serial !== request) return;
    if (fromBudget && ((!detailed && booked.error) || !hasBudgetColumns)) {
      root.textContent = copy.loadError;
      return;
    }
    linksAvailable = (detailed || !booked.error) && hasBudgetColumns;
    bookings = linksAvailable ? detailed?details.data.bookings:booked.data || [] : [];
    const error = queries.find(q => q.error)?.error;
    if (error) {
      if (fromBudget) { root.textContent = copy.loadError; return; }
      root.innerHTML = '<section class="card"><h2>Despeses compartides</h2><p class="message error" role="alert">No hem pogut carregar el mòdul. Cal que la migració de despeses compartides estigui aplicada i que tinguis connexió.</p><p class="muted">' + escapeHtml(error.message) + '</p><button type="button" data-shared-retry>Torna-ho a provar</button></section>';
      root.querySelector('[data-shared-retry]').onclick = () => void load();
      return;
    }
    members = queries[0].data || [];
    labels = queries[1].data || [];
    rows = queries[2].data || [];
    settlements = queries[3].data || [];
    render();
  }

  async function action(run, text) {
    if (busy || !active()) return;
    busy = true;
    const buttons = root.querySelectorAll('button[type="submit"]');
    buttons.forEach(button => button.disabled = true);
    try {
      await run();
      if (active()) { meTab = 'summary'; await load(); status(text); }
    } catch (error) {
      if (active()) status(fromBudget ? (error?.code==='budget_changed'?copy.changed:copy.expenseError) : (error?.message || 'No s’ha pogut desar.') + ' Comprova els moviments abans de tornar-ho a intentar.',true);
    } finally {
      busy = false;
      buttons.forEach(button => { if (button.isConnected) button.disabled = false; });
    }
  }

  function saveLabel(event) {
    event.preventDefault();
    const display_name = root.querySelector('[data-shared-my-name]').value.trim();
    if (!display_name || display_name.length > 60) { status('Indica un nom vàlid.',true); return; }
    void action(async () => {
      const {error} = await db.from('trip_expense_member_labels').upsert({trip_id:tripId,user_id:userId,display_name},{onConflict:'trip_id,user_id'});
      if (error) throw error;
    }, 'Nom desat.');
  }

  function saveExpense(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const description = form.elements.description.value.trim();
    const amount = readNumber(form.elements.amount.value);
    const iso = form.elements.currency.value.trim().toUpperCase();
    const payerValue=form.elements.payer.value;
    const neutral = ['unassigned','joint'].includes(payerValue);
    const payer = neutral ? null : payerValue;
    const included = [...root.querySelectorAll('[data-split-member]')].filter(el => el.checked).map(el => el.dataset.splitMember);
    let shares, cents;
    try {
      cents = amountToCents(amount);
      if (!description || description.length > 200 || !isoCurrency(iso) || (!neutral && !members.some(m => m.user_id === payer))) throw Error('Revisa el concepte, la moneda i qui ha pagat.');
      shares = neutral ? null : mode === 'equal' ? equalShares(cents,included) : customShares(cents,included.map(user_id => ({user_id,amount:root.querySelector('[data-split-amount="' + user_id + '"]').value})));
    } catch (error) { status(copy.invalidExpense,true); return; }
    const rate = form.elements.actualRate?.value.trim();
    const date = form.elements.date.value || null;
    if (rate && (!manualRate(rate) || iso === primary || !date)) {
      status(copy.effective + ' · ' + copy.invalidExpense,true);
      return;
    }
    if(!neutral && members.length===1 && !globalThis.confirm(copy.solo)) return;
    currency = iso;
    const booking = expenseBooking(form);
    let parts;
    if (purchase) {
      if(purchaseInvalid){status(copy.changed,true);return;}
      const values=[...form.querySelectorAll('[data-service-amount]')].map(field=>field.value);
      try { parts=bookingParts(purchase.map(row=>row.key),values,cents); } catch { parts=null; }
      if (!parts) {status(copy.mismatch,true);return;}
    }
    const linkedCategory = purchase ? purchase[0].category : selectedBooking(bookingValue(booking))?.category;
    const category = Object.keys(expenseCategories).find(key=>expenseCategories[key]===linkedCategory) || form.elements.category.value;
    const operationId = form.dataset.pendingId || crypto.randomUUID();
    form.dataset.pendingId = operationId;
    void action(async () => {
      await requireCurrentMembers();
      const expected=purchase || (selectedSnapshot && bookingValue(booking)===selectedSnapshot.key?[selectedSnapshot]:[]);
      if(expected.length){
        const latest=await loadOperationalBudget(db,tripId).then(data=>({data}),error=>({error}));
        const data=latest.data;
        if(!active() || latest.error || !Array.isArray(data?.bookings) || !Array.isArray(data?.payments))
          throw Object.assign(Error(copy.changed),{code:'budget_changed'});
        const schedule=budgetSchedule(data,new Date().toISOString().slice(0,10));
        if(expected.some(row=>!paymentTargetUnchanged(row,schedule.find(next=>next.key===row.key))))
          throw Object.assign(Error(copy.changed),{code:'budget_changed'});
      }
      if(!active())return;
      const payload = {id:operationId,trip_id:tripId,description,amount:(cents/100).toFixed(2),currency:iso,paid_by:neutral ? (payerValue==='joint' ? 'Compte comú' : 'Indistint') : name(payer),...(neutral ? {payer_unassigned:true} : {}),payer_user_id:payer,split_shares:shares,category,expense_date:date,created_by:userId};
      if (booking.budget_booking_id) Object.assign(payload,booking);
      if (parts) payload.budget_parts=parts;
      if (rate) Object.assign(payload,{fx_rate:manualRate(rate),fx_currency:primary,fx_date:date});
      const {error} = await db.from('travel_expenses').insert(payload);
      if (error?.code === '23505') {
        const found = await db.from('travel_expenses').select('id,description,amount,currency,paid_by,payer_user_id,payer_unassigned,split_shares' + (linksAvailable?',budget_booking_kind,budget_booking_id':'') + (rate?',fx_currency,fx_rate,fx_date':'')+(parts?',budget_parts':'')).eq('trip_id',tripId).eq('id',operationId).maybeSingle();
        const sameRate = !rate || (found.data?.fx_currency === primary && Number(found.data.fx_rate) === payload.fx_rate && found.data.fx_date === date);
        const stored=found.data?.budget_parts;
        const sameParts=!parts || (stored && Object.keys(stored).length===purchase.length && purchase.every(row=>stored[row.key]===parts[row.key]));
        if (sameParts && sameRate && !found.error && found.data?.id === operationId && found.data.description === description && found.data.currency === iso && found.data.payer_user_id === payer && bookingValue(found.data) === bookingValue(booking) && amountToCents(String(found.data.amount)) === cents && (neutral ? found.data.payer_unassigned===true && found.data.paid_by===payload.paid_by && found.data.split_shares==null : Array.isArray(found.data.split_shares) && found.data.split_shares.length === shares.length && found.data.split_shares.every((part,i) => part.user_id === shares[i].user_id && Number(part.amount_cents) === shares[i].amount_cents))) { purchase=null; selectedSnapshot=null; return; }
      }
      if (error) throw error;
      purchase=null;selectedSnapshot=null;
    }, copy.expenseSaved);
  }


  function saveBookingEdit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const row = rows.find(expense => expense.id === form.dataset.editBooking && expense.created_by === userId);
    if (!row || !linksAvailable) return;
    const booking = expenseBooking(form);
    if (bookingValue(row) === bookingValue(booking)) return;
    void action(async () => {
      const {data, error} = await db.from('travel_expenses').update(booking)
        .eq('trip_id',tripId).eq('id',row.id).eq('created_by',userId).eq('split_revision',row.split_revision).select('id');
      if (error) throw error;
      if (data?.length !== 1) throw Error(copy.conflict);
    }, copy.bookingSaved);
  }

  function saveSplitEdit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const row = rows.find(r=>r.id===form.dataset.editSplit);
    if (!row || row.created_by !== userId) return;
    const chosen = [...form.querySelectorAll('[data-edit-member]')].filter(el=>el.checked).map(el=>el.dataset.editMember);
    let shares;
    try {
      const cents = amountToCents(String(row.amount));
      const custom = form.querySelector('input[name="edit-mode"]:checked')?.value==='custom';
      shares = custom ? customShares(cents,chosen.map(user_id=>({user_id,amount:form.querySelector('[data-edit-amount="'+user_id+'"]').value}))) : equalShares(cents,chosen);
    } catch (error) {status(error.message,true);return;}
    if (sameSharedAllocation(row.split_shares,shares)) {status('El repartiment ja és aquest. No hi ha canvis.');return;}
    if (!globalThis.confirm('Vols canviar el repartiment d’aquesta despesa? Es recalcularan els saldos del grup, però no es modificarà l’import pagat ni cap liquidació anterior.')) return;
    void action(async () => {
      await requireCurrentMembers();
      const result = await db.from('travel_expenses')
        .update({split_shares:shares})
        .eq('trip_id',tripId).eq('id',row.id).eq('created_by',userId)
        .eq('split_revision',row.split_revision)
        .select('id,split_revision');
      if (result.error) throw result.error;
      if (result.data?.length !== 1) throw Error('Aquest repartiment ha canviat des de l’última actualització. Prem «Actualitza» i revisa’l abans de tornar a desar.');
      editingExpenseId = null;
    }, 'Repartiment actualitzat. Els saldos s’han recalculat.');
  }

  function savePayment(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const payer = form.elements.payer.value, receiver = form.elements.receiver.value;
    const iso = form.elements.currency.value.trim().toUpperCase();
    let cents;
    try {
      cents = amountToCents(form.elements.amount.value);
      if (!isoCurrency(iso) || payer === receiver || !members.some(m => m.user_id === payer) || !members.some(m => m.user_id === receiver))
        throw Error('Indica dos participants diferents i una moneda vàlida.');
      if (userId !== payer && userId !== receiver) throw Error('Només pots registrar pagaments en què hagis participat.');
    } catch (error) { status(error.message,true); return; }
    if (!globalThis.confirm('Confirma que el pagament ja s’ha fet realment?')) return;
    currency = iso;
    const operationId = form.dataset.pendingId || crypto.randomUUID();
    form.dataset.pendingId = operationId;
    void action(async () => {
      const {error} = await db.from('trip_expense_settlements').insert({id:operationId,trip_id:tripId,payer_user_id:payer,receiver_user_id:receiver,amount:(cents/100).toFixed(2),currency:iso,created_by:userId});
      if (error?.code === '23505') {
        const found = await db.from('trip_expense_settlements').select('id,amount,currency,payer_user_id,receiver_user_id').eq('trip_id',tripId).eq('id',operationId).maybeSingle();
        if (!found.error && found.data?.id === operationId && found.data.currency === iso && found.data.payer_user_id === payer && found.data.receiver_user_id === receiver && amountToCents(String(found.data.amount)) === cents) return;
      }
      if (error) throw error;
    }, 'Liquidació registrada.');
  }

  function remove(value) {
    const [kind,id] = value.split('|');
    const record = (kind === 'expense' ? rows : settlements).find(r => r.id === id);
    if (!record || record.created_by !== userId) return;
    const services=Object.keys(record.budget_parts || {}).map(key=>{
      const booking=selectedBooking(key);
      return booking?bookingLabel(booking):copy.unavailableBooking+' · '+key;
    });
    if (!globalThis.confirm([copy.confirmVoid || 'Eliminar aquest moviment?',...services].join('\n'))) return;
    void action(async () => {
      if (kind==='expense' && Number.isInteger(record.split_revision)) {
        if (!await voidExpense(db,tripId,userId,record)) throw Error(copy.conflict);
        return;
      }
      const table = kind === 'expense' ? 'travel_expenses' : 'trip_expense_settlements';
      const {error} = await db.from(table).delete().eq('trip_id',tripId).eq('id',id).eq('created_by',userId);
      if (error) throw error;
    }, 'Moviment eliminat.');
  }

  function exportCSV() {
    const csvField = value => '"' + String(value ?? '').replaceAll('"','""') + '"';
    const records = [['Tipus','Data','Concepte','Import','Moneda','Pagador','Destinatari','Repartiment']];
    rows.filter(x => x.payer_unassigned).forEach(x => records.push(['Despesa',x.expense_date||'',x.description,x.amount,x.currency,sourceLabel(x),'','']));
    rows.filter(x => x.payer_user_id && x.split_shares).forEach(x => records.push(['Despesa',x.expense_date||'',x.description,x.amount,x.currency,name(x.payer_user_id),'',x.split_shares.map(s => name(s.user_id) + ':' + (Number(s.amount_cents)/100).toFixed(2)).join('; ')]));
    settlements.forEach(x => records.push(['Liquidació',x.created_at?.slice(0,10)||'','',x.amount,x.currency,name(x.payer_user_id),name(x.receiver_user_id),'']));
    const blob = new Blob(['\ufeff' + records.map(row => row.map(csvField).join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'});
    const url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.download = 'despeses-compartides.csv'; a.click(); URL.revokeObjectURL(url);
  }

  void load();
  return {dispose() { alive = false; request++; root.replaceChildren(); }};
}

async function voidExpense(db,tripId,userId,payment) {
  const {data,error}=await db.from('travel_expenses').delete()
    .eq('trip_id',tripId).eq('id',payment.id).eq('created_by',userId)
    .eq('split_revision',payment.split_revision).select('id');
  if (error) throw error;
  return data?.length===1 && data[0].id===payment.id;
}

// One ledger movement, even when opened from a single leg of a joint purchase.
export async function correctPayment(db,tripId,userId,payment,change) {
  if (!payment.editable || !userId || !Number.isInteger(payment.split_revision)) return false;
  if (change===null) return voidExpense(db,tripId,userId,payment);
  const {data,error}=await db.rpc(change.details?'correct_trip_payment_v2':'correct_trip_payment_v1',{
    p_trip_id:tripId,p_id:payment.id,p_revision:payment.split_revision,
    p_cents:change.cents,p_parts:change.parts,...(change.details?{p_details:change.details}:{})
  });
  if (error) throw error;
  return data===payment.id;
}
