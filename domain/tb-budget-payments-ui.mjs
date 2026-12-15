import {savePurchase} from './tb-budget.mjs';
import {createCurrencyRateStore, exchangeRate} from './trip-currency.mjs';
import {budgetPurchases, budgetSchedule, budgetEquivalents, manualRate, saveDeadline, savePaymentRate} from './tb-budget-payments.mjs';

const labels = {
  purchase:['Compra','Compra','Purchase','Achat','Acquisto'],
  manage:['Agrupa o separa reserves','Agrupa o separa reservas','Group or separate bookings','Regrouper ou séparer les réservations','Raggruppa o separa prenotazioni'],
  group:['Agrupa la selecció','Agrupar selección','Group selection','Regrouper la sélection','Raggruppa selezione'],
  separate:['Separa','Separar','Separate','Séparer','Separa'],
  jointPay:['Pagament conjunt','Pago conjunto','Joint payment','Paiement groupé','Pagamento unico'],
  allocation:['Import per servei en la moneda del pagament','Importe por servicio en la moneda del pago','Amounts by service in payment currency','Montant par service dans la devise du paiement','Importo per servizio nella valuta del pagamento'],
  mismatch:['La suma dels serveis ha de coincidir amb el pagament.','La suma de los servicios debe coincidir con el pago.','Service amounts must add up to the payment.','La somme des services doit correspondre au paiement.','La somma dei servizi deve coincidere con il pagamento.'],
  divide:['Reparteix igual entre serveis','Repartir por igual entre servicios','Divide equally across services','Répartir à parts égales entre services','Dividi equamente tra i servizi'],
  partial:['Subtotal conegut','Subtotal conocido','Known subtotal','Sous-total connu','Subtotale noto'],
  document:['Document','Documento','Document','Document','Documento'],
  missingService:['Imports per determinar','Importes por determinar','Amounts to determine','Montants à préciser','Importi da definire'],

  unpaid:['Pendent de pagar','Pendiente de pago','Payment pending','À payer','Da pagare'],
  plan:['Posa-hi una data per rebre avisos dins del viatge des de 7 dies abans. No cal indicar qui pagarà.','Indica una fecha para ver avisos en el viaje desde 7 días antes. No hace falta elegir quién pagará.','Set a date for in-trip alerts starting 7 days before payment. No payer needed.','Indiquez une date pour les rappels dans le voyage dès 7 jours avant. Aucun payeur requis.','Imposta una data per gli avvisi nel viaggio da 7 giorni prima. Non serve scegliere chi pagherà.'],
  joint:['Compte comú','Cuenta común','Joint account','Compte commun','Conto comune'],
  unassigned:['Indistint','Indistinto','Unassigned','Non attribué','Non assegnato'],
  main:['Moneda principal del viatge','Moneda principal del viaje','Main trip currency','Devise principale du voyage','Valuta principale del viaggio'],
  upcoming:['Propers pagaments','Próximos pagos','Upcoming payments','Prochains paiements','Prossimi pagamenti'],
  overdue:['Vençut','Vencido','Overdue','En retard','Scaduto'],
  imminent:['Venç en 7 dies o menys','Vence en 7 días o menos','Due within 7 days','Échéance sous 7 jours','Scade entro 7 giorni'],
  future:['Futur','Futuro','Upcoming','À venir','Futuro'],
  completed:['Completat','Completado','Completed','Réglé','Completato'],
  undated:['Sense venciment','Sin vencimiento','No due date','Sans échéance','Senza scadenza'],
  due:['Venciment del saldo','Vencimiento del saldo','Balance due date','Échéance du solde','Scadenza del saldo'],
  balance:['Pendent','Pendiente','Outstanding','Reste à payer','Residuo'],
  total:['Total','Total','Total','Total','Totale'],
  estimate:['Estimació','Estimación','Estimate','Estimation','Stima'],
  review:['Revisa l’import','Revisa el importe','Check amount','Vérifier le montant','Verifica importo'],
  pay:['Registra un pagament','Registra un pago','Record payment','Enregistrer un paiement','Registra pagamento'],
  open:['Obre la reserva','Abre la reserva','Open booking','Ouvrir la réservation','Apri prenotazione'],
  records:['Pagaments registrats','Pagos registrados','Recorded payments','Paiements enregistrés','Pagamenti registrati'],
  optionalRate:['Canvi real del pagament (opcional)','Cambio real del pago (opcional)','Actual payment rate (optional)','Taux réel du paiement (facultatif)','Cambio effettivo del pagamento (facoltativo)'],
  effective:['Canvi real aplicat','Cambio real aplicado','Actual exchange rate','Taux réel appliqué','Cambio effettivo'],
  manual:['Manual','Manual','Manual','Manuel','Manuale'],
  rateDate:['Data del canvi','Fecha del cambio','Exchange date','Date du change','Data del cambio'],
  clear:['Treu el canvi manual','Quita el cambio manual','Remove manual rate','Supprimer le taux manuel','Rimuovi cambio manuale'],
  consolidated:['Total consolidat estimat','Total consolidado estimado','Estimated trip total','Total consolidé estimé','Totale consolidato stimato'],
  missing:['Falten imports o tipus de canvi.','Faltan importes o tipos de cambio.','Missing amounts or rates.','Montants ou taux manquants.','Mancano importi o cambi.'],
  choose:['Tria la moneda principal a «Edita el pressupost».','Elige la moneda principal en «Editar presupuesto».','Choose the main currency in Edit budget.','Choisissez la devise principale dans « Modifier le budget ».','Scegli la valuta principale in «Modifica budget».'],
  alerts:['Venciments per revisar','Vencimientos por revisar','Due dates to check','Échéances à vérifier','Scadenze da verificare'],
  noDates:['Pots indicar el venciment a cada reserva.','Puedes indicar el vencimiento en cada reserva.','Set a due date on each booking.','Indiquez une échéance pour chaque réservation.','Puoi impostare la scadenza per ogni prenotazione.'],
  changed:['Les dades han canviat. Torna a obrir el pressupost.','Los datos han cambiado. Vuelve a abrir el presupuesto.','Data has changed. Reopen the budget.','Les données ont changé. Rouvrez le budget.','I dati sono cambiati. Riapri il budget.'],
  currencyChange:['Revisa l’objectiu i el màxim en la nova moneda abans de desar.','Revisa el objetivo y el máximo en la nueva moneda antes de guardar.','Check the target and maximum in the new currency before saving.','Vérifiez l’objectif et le plafond dans la nouvelle devise avant d’enregistrer.','Verifica obiettivo e massimo nella nuova valuta prima di salvare.'],
};
export function paymentCopy(language) {
  const index = ['ca','es','en','fr','it'].indexOf(language);
  return Object.fromEntries(Object.entries(labels).map(([key, values]) => [key, values[index] || values[0]]));
}

const rateStore = createCurrencyRateStore({getStorage:() => localStorage});
const tones = {overdue:'rose', imminent:'peach', future:'sky', completed:'mint', undated:'lilac'};

export function dueAlert(schedule, copy) {
  const count = schedule.filter(row => row.status === 'overdue' || row.status === 'imminent').length;
  return count ? '🔔 ' + copy.alerts + ' · ' + count : '';
}

export function renderBudgetPayments(root, options) {
  const {budget, language, copy, currencyCopy, today, current, offline, esc, openBooking, record, reload} = options;
  const {db, tripId, userId} = options;
  const source = p => (p.payment_source || (p.payer_unassigned && p.paid_by)) === 'Compte comú' ? ' · '+copy.joint :
    (p.payment_source || p.payer_unassigned) ? ' · '+copy.unassigned : '';
  const schedule = budgetSchedule(budget, today);
  const primary = budget.settings?.currency;
  const readOnly = offline() ? 'disabled' : '';
  const date = value => new Intl.DateTimeFormat(language, {dateStyle:'medium',timeZone:'UTC'}).format(new Date(value));
  const money = (amount, currency) => amount == null || !currency ? '—' :
    new Intl.NumberFormat(language, {style:'currency',currency,currencyDisplay:'code'}).format(amount / 100);
  const rateText = rate => new Intl.NumberFormat(language, {maximumFractionDigits:12}).format(rate);
  const foreign = primary && budget.currencies.some(row => row.currency !== primary);
  const snapshot = rateStore.latest();
  const totals = budgetEquivalents(budget, schedule, snapshot);

  function amounts(label, original, currency, equivalent, estimated = true) {
    const extra = primary && primary !== currency && equivalent != null
      ? '<small>' + (estimated ? '≈ ' : '= ') + money(equivalent, primary) + '</small>' : '';
    return '<div><dt>' + label + '</dt><dd>' + money(original,currency) + extra + '</dd></div>';
  }

  function bookingCard(row, index) {
    const title = [row.label || copy[row.category],row.passengers].filter(Boolean).join(' · ');
    const quality = row.confirmed ? copy.confirmed : copy.estimate;
    const review = row.remaining == null || row.unknown_extras > 0;
    const pending = review ? copy.review : copy.balance;
    const summary = [row.due_date && date(row.due_date),row.status === 'undated' && !row.entries.length && row.total !== 0 ? copy.unpaid+' · '+copy.undated : copy[row.status]].filter(Boolean).join(' · ');
    return `<details class="budget-tile budget-due ${tones[row.status]}" data-booking="${index}" data-source-id="${esc(row.id)}" data-kind="${esc(row.kind)}">
      <summary><small>${summary}</small><strong>${esc(title)}</strong>
        <span>${row.status === 'undated' ? '📅 '+copy.due+' › · ' : ''}${row.total==null?copy.priceUnknown:quality+' · '+copy.balance+' '+money(row.remaining,row.currency)}</span></summary>
      <div class="budget-due-body">
        ${row.booking_date ? '<small>' + copy[row.category] + ' · ' + date(row.booking_date) + '</small>' : ''}
        <dl>${amounts(copy.total + ' · ' + quality,row.total,row.currency,row.totalEquivalent)}
        ${amounts(copy.paid,row.paid,row.currency,row.paidEquivalent,row.paidEstimated)}
        ${amounts(pending,row.remaining,row.currency,row.remainingEquivalent)}</dl>
        ${review ? '<p>' + (row.paid == null && row.entries.length ? copy.mixed : copy.review) + '</p>' : ''}
        ${row.entries.map(entry => '<small>' + esc(entry.description) + source(entry) + ' · ' + money(Math.round(entry.amount*100),entry.currency) + '</small>').join('')}
        ${(row.documents||[]).map((id,i)=>'<button type="button" class="ghost" data-budget-doc="'+esc(id)+'">📎 '+copy.document+' '+(i+1)+'</button>').join('')}
        <form data-deadline><label>${copy.due}<input name="due" type="date" value="${esc(row.due_date || '')}" ${readOnly}></label>
          <button type="submit" class="secondary" ${readOnly}>${copy.save}</button></form>
        <button type="button" data-record ${readOnly}>${copy.pay}</button>
        <button type="button" class="ghost" data-source>${copy.open}</button>
      </div></details>`;
  }

  function rateForm(payment, index) {
    const linkedCurrencies = schedule.filter(row=>Object.hasOwn(payment.budget_parts || {},row.key)).map(row=>row.currency);
    const targets = [...new Set([payment.fx_currency, primary, payment.booking_currency,...linkedCurrencies])]
      .filter(code => code && code !== payment.currency);
    if (!payment.editable || !targets.length) return '';
    const rate = payment.fx_rate == null ? '' : new Intl.NumberFormat('en',{useGrouping:false,maximumFractionDigits:12}).format(payment.fx_rate);
    const currencies = targets.map(code => '<option>' + esc(code) + '</option>').join('');
    return `<details><summary>${copy.effective}</summary>
      <form data-rate="${index}">
        <label>1 ${esc(payment.currency)} = <input inputmode="decimal" name="rate" value="${esc(rate)}" required ${readOnly}></label>
        <label>${copy.currency}<select name="target" ${readOnly}>${currencies}</select></label>
        <label>${copy.rateDate}<input name="date" type="date" value="${esc(payment.fx_date || payment.expense_date || '')}" required ${readOnly}></label>
        <button type="submit" class="secondary" ${readOnly}>${copy.save}</button>
        ${payment.fx_rate ? '<button type="submit" name="clear" formnovalidate class="ghost" '+readOnly+'>'+copy.clear+'</button>' : ''}
      </form></details>`;
  }

  function paymentCard(payment, index) {
    const linked = payment.booking_id && schedule.find(row => row.id === payment.booking_id && row.kind === payment.booking_kind);
    return `<article><strong>${esc(payment.description)}${source(payment)}</strong>
      <small>${[payment.expense_date && date(payment.expense_date),linked && esc(linked.label || copy[linked.category])].filter(Boolean).join(' · ')}</small>
      ${payment.budget_parts ? '<details><summary>'+copy.jointPay+'</summary>'+Object.entries(payment.budget_parts).map(([key,value])=>{
        const row=schedule.find(item=>item.key===key);
        return '<small>'+esc(row?title(row):copy.unavailableBooking)+' · '+money(value,payment.currency)+'</small>';
      }).join('')+'</details>' : ''}
      <p>${money(payment.original,payment.currency)}
        ${primary && primary !== payment.currency && payment.equivalent != null ? (payment.estimated ? ' ≈ ' : ' = ') + money(payment.equivalent,primary) : ''}</p>
      ${payment.fx_rate ? '<small>'+copy.manual+' · '+date(payment.fx_date)+' · 1 '+esc(payment.currency)+' = '+rateText(payment.fx_rate)+' '+esc(payment.fx_currency)+'</small>' : ''}
      ${rateForm(payment,index)}</article>`;
  }

  function summary() {
    if (!primary) return budget.currencies.length ? '<p>' + copy.choose + '</p>' : '';
    if (!foreign && (totals.projected!=null || !schedule.length)) return '';
    const stamp = snapshot ? date(snapshot.updatedAt) : '';
    const state = offline() ? (snapshot ? currencyCopy.offline : currencyCopy.offlineEmpty) :
      !snapshot ? currencyCopy.unavailable : snapshot.nextUpdateAt <= Date.now() ? currencyCopy.stale : '';
    const quotes = budget.currencies.filter(row => row.currency !== primary).map(row => {
      const rate = exchangeRate(snapshot,row.currency,primary);
      return '<small>1 '+esc(row.currency)+' = '+(rate ? rateText(rate)+' '+esc(primary) : '—')+'</small>';
    });
    return `<details class="budget-tile budget-due lilac" data-consolidated>
      <summary><span>🌍 ${totals.projected==null?copy.partial:copy.consolidated}</span><strong>${money(totals.projected??totals.subtotal,primary)}</strong>
        ${totals.projected == null ? '<small>'+copy.missing+'</small>' : ''}</summary>
      <div class="budget-due-body">
        <dl>${amounts(copy.paid,totals.paid,primary)}${amounts(copy.balance,totals.remaining,primary)}</dl>
        ${quotes.join('')}
        ${stamp ? '<small>'+currencyCopy.updated+' '+stamp+' UTC · <a href="https://www.exchangerate-api.com" target="_blank" rel="noopener noreferrer">ExchangeRate-API</a></small>' : ''}
        ${state ? '<p>'+state+'</p>' : ''}<small>${currencyCopy.bank}</small>
      </div></details>`;
  }

  const purchases = budgetPurchases(totals.bookings);
  const title = row => [row.label || copy[row.category],row.passengers].filter(Boolean).join(' · ');
  function purchaseCard({reference,rows}, index) {
    const cards = rows.map(row=>bookingCard(row,totals.bookings.indexOf(row))).join('');
    if (rows.length === 1) return cards;
    const next = rows.find(row=>row.status!=='completed' && row.due_date);
    const heading = [copy.purchase,reference || rows[0].label,'('+rows.length+')'].filter(Boolean).join(' · ');
    const balances = new Map();
    for (const row of rows) if (row.remaining!=null && row.currency)
      balances.set(row.currency,(balances.get(row.currency)||0)+row.remaining);
    const amounts = [...balances].map(([iso,value])=>money(value,iso)).join(' · ');
    const missing = rows.filter(row=>row.remaining==null || row.unknown_extras).length;
    return `<details class="budget-group budget-purchase" data-purchase="${index}">
      <summary>🧾 ${esc(heading)}
        <small>${next?date(next.due_date)+' · ':''}${copy[rows[0].status]}</small>
        <small>${amounts?copy.balance+' '+amounts:''} ${missing?copy.missingService+' ('+missing+')':''}</small></summary>
      <button type="button" class="secondary" data-joint="${index}" ${readOnly}>${copy.jointPay}</button>
      ${cards}</details>`;
  }
  function section(status) {
    const selected = purchases.map((purchase,index)=>purchase.rows[0].status===status ? purchaseCard(purchase,index) : '').join('');
    return selected ? '<details class="budget-group"'+(status!=='completed'?' open':'')+'><summary>'+copy[status]+'</summary>'+selected+'</details>' : '';
  }
  const manager = budget.purchase_support && schedule.length>1 ? `<details class="budget-group"><summary>${copy.manage}</summary>
    <form data-purchases>${schedule.map((row,i)=>`<label><input type="checkbox" name="service" value="${i}" ${readOnly}>
      ${esc([title(row),row.reference,row.booking_date&&date(row.booking_date)].filter(Boolean).join(' · '))}</label>`).join('')}
      <button type="submit" name="group" ${readOnly}>${copy.group}</button>
      <button type="submit" name="separate" class="secondary" ${readOnly}>${copy.separate}</button>
    </form></details>` : '';
  const unknown = schedule.filter(row=>row.total==null || row.unknown_extras);
  const missingList = unknown.length ? '<details class="budget-group"><summary>'+copy.missingService+' ('+unknown.length+')</summary>'+
    unknown.map(row=>'<p>'+esc(title(row))+' · '+copy.priceUnknown+'</p>').join('')+'</details>' : '';
  const alert = dueAlert(schedule,copy);
  root.innerHTML = summary() + (schedule.length ? `
    <section class="card budget-schedule"><h3>📅 ${copy.upcoming}</h3>
      ${alert ? '<p role="status">'+alert+'</p>' : ''}
      ${schedule.some(row => row.status === 'undated') ? '<p>'+copy.plan+'</p>' : ''}
      ${manager}${missingList}${['overdue','imminent','future','undated','completed'].map(section).join('')}
    </section>` : '') + (totals.payments.length ? `
    <details class="card budget-group" data-payments><summary>🧾 ${copy.records}</summary>
      ${totals.payments.map(paymentCard).join('')}
    </details>` : '');

  for (const button of root.querySelectorAll('[data-joint]')) {
    button.onclick=()=>{if(current()&&!offline())record(null,purchases[button.dataset.joint].rows)};
  }
  for (const button of root.querySelectorAll('[data-budget-doc]')) {
    button.onclick=()=>{if(current())options.openDocument(button.dataset.budgetDoc)};
  }
  for (const card of root.querySelectorAll('[data-booking]')) {
    const row = schedule[card.dataset.booking];
    card.querySelector('[data-source]').onclick = () => { if (current()) openBooking(row); };
    card.querySelector('[data-record]').onclick = () => { if (current() && !offline()) record(row); };
  }
  for (const form of root.querySelectorAll('[data-rate]')) {
    form.elements.target.onchange = () => { form.elements.rate.value = ''; };
  }
  root.onsubmit = async event => {
    event.preventDefault();
    const form = event.target;
    if (!current() || offline() || root.getAttribute('aria-busy') === 'true') return;
    let message = form.querySelector('[role=alert]');
    if (!message) {
      message = document.createElement('p');
      message.setAttribute('role','alert');
      form.append(message);
    }
    root.setAttribute('aria-busy','true');
    try {
      let saved;
      if (form.hasAttribute('data-purchases')) {
        const rows = [...form.querySelectorAll(':checked')].map(input=>schedule[input.value]);
        const separate = event.submitter?.name==='separate';
        if (rows.length < (separate?1:2)) { message.textContent=copy.manage+' · '+(separate?'1+':'2+'); return; }
        saved = await savePurchase(db,tripId,rows,separate);
      } else if (form.hasAttribute('data-deadline')) {
        const booking = schedule[form.closest('[data-booking]').dataset.booking];
        const due = form.elements.due.value || null;
        if (due === booking.due_date) return;
        saved = await saveDeadline(db,tripId,booking,due);
      } else {
        const payment = totals.payments[form.dataset.rate];
        const clear = event.submitter?.name === 'clear';
        const rate = manualRate(form.elements.rate.value);
        if (!clear && !rate) { message.textContent = currencyCopy.invalid; return; }
        saved = await savePaymentRate(db,tripId,userId,payment,{
          fx_currency:clear ? null : form.elements.target.value,
          fx_rate:clear ? null : rate, fx_date:clear ? null : form.elements.date.value,
        });
      }
      if (!current()) return;
      if (saved) await reload();
      else message.textContent = copy.changed;
    } catch (error) {
      message.textContent = error.code === '23505' ? copy.changed : copy.saveError;
    } finally { root.removeAttribute('aria-busy'); }
  };
  return alert;
}

export async function refreshBudgetRates(budget) {
  const primary = budget.settings?.currency;
  if (primary && budget.currencies.some(row => row.currency !== primary)) await rateStore.refresh();
}
