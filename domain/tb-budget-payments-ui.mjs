import {loadOperationalBudget} from './tb-budget-view.mjs';
import {amountToCents, bookingParts, correctPayment} from './shared-trip-expenses.mjs';
import {savePurchase, readBookingPrice, editBookingPrice, savePurchasePriceScope} from './tb-budget.mjs';
import {createCurrencyRateStore, exchangeRate} from './trip-currency.mjs';
import {budgetPrimaryCurrency, canConfirmPaidTotal, eligiblePurchaseAnchor, purchaseScopeKey, installmentPlan, budgetPurchases, budgetPurchaseOverview, budgetSchedule, budgetEquivalents, manualRate, saveDeadline, savePaymentRate} from './tb-budget-payments.mjs';

const labels = {
  included:['Inclòs en el preu de la compra','Incluido en el precio de la compra','Included in purchase price','Inclus dans le prix de l’achat','Incluso nel prezzo dell’acquisto'],
  coverPurchase:['Confirma que el preu cobreix tota la compra','Confirma que el precio cubre toda la compra','Confirm price covers the entire purchase','Confirmer que le prix couvre tout l’achat','Conferma che il prezzo copre l’intero acquisto'],
  coverHint:['Només si aquest és el preu total de tots aquests serveis. No es modificarà cap pagament.','Solo si es el precio total de todos estos servicios. No se modificará ningún pago.','Only if this is the total price for all these services. No payment will be changed.','Uniquement si ce prix couvre tous ces services. Aucun paiement ne sera modifié.','Solo se è il prezzo totale di tutti questi servizi. Nessun pagamento verrà modificato.'],
  removeCoverage:['Torna a revisar els imports per separat','Vuelve a revisar los importes por separado','Review prices separately again','Vérifier à nouveau les montants séparément','Verifica nuovamente gli importi separatamente'],

  markPaid:['Marca com a pagat','Marcar como pagado','Mark as paid','Marquer comme payé','Segna come pagato'],
  editPart:['Edita','Editar','Edit','Modifier','Modifica'],
  deletePart:['Elimina','Eliminar','Delete','Supprimer','Elimina'],
  basePrice:['Confirma el total anterior','Confirma el total anterior','Confirm previous total','Confirmer le total précédent','Conferma totale precedente'],
  partialSave:['Revisa el preu i els terminis abans de tornar-ho a provar.','Revisa el precio y los plazos antes de repetir.','Review price and instalments before retrying.','Vérifiez le prix et les échéances avant de réessayer.','Controlla prezzo e rate prima di riprovare.'],
  partPaid:['Pagat parcialment','Pagado parcialmente','Partially paid','Partiellement payé','Pagato in parte'],
  settled:['Pagat íntegrament','Pagado íntegramente','Paid in full','Payé en totalité','Pagato per intero'],
  usePaid:['Utilitza el pagat com a total','Usar lo pagado como total','Use amount paid as total','Utiliser le montant payé comme total','Usa quanto pagato come totale'],
  confirmPaid:['Confirma que està íntegrament pagat','Confirmar que está íntegramente pagado','Confirm paid in full','Confirmer le paiement intégral','Conferma pagamento integrale'],
  extraOptional:['Afegir un cost addicional (opcional)','Añadir un coste adicional (opcional)','Add an extra cost (optional)','Ajouter un coût supplémentaire (facultatif)','Aggiungi un costo extra (facoltativo)'],
  reconcile:['Confirma el preu total, incloses les taxes. No es crearà cap altra despesa.','Confirma el precio total, incluidas las tasas. No se creará otro gasto.','Confirm the full price including taxes. No new expense will be created.','Confirmez le prix total, taxes comprises. Aucune dépense ne sera créée.','Conferma il prezzo totale, tasse incluse. Non verrà creata una nuova spesa.'],
  terms:['Pla de pagament','Plan de pago','Payment plan','Échéancier','Piano di pagamento'],
  termHint:['Inclou les bestretes. La suma ha de coincidir amb el total. Els pagaments cobreixen els terminis en l’ordre indicat.','Incluye los anticipos. La suma debe coincidir con el total. Los pagos cubren los plazos en el orden indicado.','Include deposits. Amounts must add up to the total. Payments cover instalments in the order shown.','Incluez les acomptes. La somme doit correspondre au total. Les paiements couvrent les échéances dans l’ordre indiqué.','Includi gli anticipi. La somma deve coincidere con il totale. I pagamenti coprono le rate nell’ordine indicato.'],
  addTerm:['Afegeix un termini','Añadir plazo','Add instalment','Ajouter une échéance','Aggiungi rata'],
  removeTerm:['Treu el termini','Quitar plazo','Remove instalment','Retirer l’échéance','Rimuovi rata'],
  termDate:['Venciment opcional','Vencimiento opcional','Optional due date','Échéance facultative','Scadenza facoltativa'],

  editPrice:['Edita l’import','Editar importe','Edit amount','Modifier le montant','Modifica importo'],
  unknownPrice:['Import desconegut','Importe desconocido','Unknown amount','Montant inconnu','Importo sconosciuto'],
  correct:['Corregeix el pagament','Corregir el pago','Correct payment','Corriger le paiement','Correggi pagamento'],
  voidPayment:['Anul·la el pagament','Anular el pago','Void payment','Annuler le paiement','Annulla pagamento'],
  confirmVoid:['Vols anul·lar aquest pagament sencer? Es conserven les reserves.','¿Anular todo este pago? Se conservan las reservas.','Void this entire payment? Bookings will be kept.','Annuler ce paiement en entier ? Les réservations seront conservées.','Annullare l’intero pagamento? Le prenotazioni saranno mantenute.'],
  proportional:['Les quotes dels viatgers es recalcularan proporcionalment.','Las cuotas de los viajeros se recalcularán proporcionalmente.','Traveller shares will be recalculated proportionally.','Les parts des voyageurs seront recalculées au prorata.','Le quote dei viaggiatori saranno ricalcolate in proporzione.'],
  unavailableEdit:['El canvi d’import del pagament encara no està disponible.','El cambio del importe del pago aún no está disponible.','Changing payment amounts is not yet available.','La modification du montant payé est encore indisponible.','La modifica del pagamento non è ancora disponibile.'],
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
  allocationReview:['Revisa el repartiment del pagament abans de registrar-ne un altre.','Revisa el reparto del pago antes de registrar otro.','Review the payment allocation before recording another payment.','Vérifiez la répartition du paiement avant d’en enregistrer un autre.','Verifica la ripartizione del pagamento prima di registrarne un altro.'],
  missingService:['Imports per determinar','Importes por determinar','Amounts to determine','Montants à préciser','Importi da definire'],

  unpaid:['Pendent de pagar','Pendiente de pago','Payment pending','À payer','Da pagare'],
  plan:['Posa-hi una data per rebre avisos dins del viatge des de 7 dies abans. No cal indicar qui pagarà.','Indica una fecha para ver avisos en el viaje desde 7 días antes. No hace falta elegir quién pagará.','Set a date for in-trip alerts starting 7 days before payment. No payer needed.','Indiquez une date pour les rappels dans le voyage dès 7 jours avant. Aucun payeur requis.','Imposta una data per gli avvisi nel viaggio da 7 giorni prima. Non serve scegliere chi pagherà.'],
  joint:['Compte comú','Cuenta común','Joint account','Compte commun','Conto comune'],
  unassigned:['Indistint','Indistinto','Unassigned','Non attribué','Non assegnato'],
  main:['Moneda principal del viatge','Moneda principal del viaje','Main trip currency','Devise principale du voyage','Valuta principale del viaggio'],
  paymentsTitle:['Pagaments','Pagos','Payments','Paiements','Pagamenti'],
  deadlinesTitle:['Propers venciments','Próximos vencimientos','Upcoming deadlines','Prochaines échéances','Prossime scadenze'],
  deadlinesHint:['Consulta les reserves i els pagaments','Consulta las reservas y los pagos','View bookings and payments','Voir les réservations et les paiements','Consulta le prenotazioni e i pagamenti'],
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
const tones = {overdue:'rose', imminent:'peach', future:'sky', completed:'mint', undated:'lilac', review:'lilac', estimate:'sky'};

export function dueAlert(schedule, copy) {
  const count=budgetPurchases(schedule).filter(group=>group.rows.some(row=>row.status==='overdue'||row.status==='imminent')).length;
  return count ? '🔔 ' + copy.alerts + ' · ' + count : '';
}

export function renderBudgetPayments(root, options) {
  const {budget, language, copy, currencyCopy, today, current, offline, esc, openBooking, record, reload} = options;
  const {db, tripId, userId} = options;
  const payerLabel=(member,i)=>member.label || (member.id===userId?copy.you:copy.traveler+' '+(i+1));
  const source = p => p.payer_user_id && p.paid_by ? ' · '+esc(p.paid_by) : (p.payment_source || (p.payer_unassigned && p.paid_by)) === 'Compte comú' ? ' · '+copy.joint :
    (p.payment_source || p.payer_unassigned) ? ' · '+copy.unassigned : '';
  const schedule = options.schedule ?? budgetSchedule(budget, today);
  const primary = budgetPrimaryCurrency(budget);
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

  const paymentIndex = new Map(totals.payments.map((payment,i)=>[payment.id,i]));
  function correctionButton(payment) {
    return payment.editable ? `<button type="button" class="secondary" data-correct="${paymentIndex.get(payment.id)}" aria-expanded="false" ${readOnly}>${copy.correct}</button>` : '';
  }
  function affected(payment) {
    return Object.entries(payment.budget_parts || {}).map(([key,cents])=>{
      const row=schedule.find(item=>item.key===key);
      return {label:row?[title(row),row.booking_date && date(row.booking_date)].filter(Boolean).join(' · '):copy.unavailableBooking+' · '+key,cents};
    });
  }
  const decimal = cents => (cents/100).toFixed(2);
  function paymentEditor(payment) {
    const info=budget.planSupport ? `
      <label>${copy.description}<input name="concept" maxlength="200" value="${esc(payment.description)}" required></label>
      <label>${copy.date}<input name="paidOn" type="date" value="${esc(payment.expense_date||'')}"></label>
      <label>${copy.currency}<input name="iso" pattern="[A-Za-z]{3}" maxlength="3" required value="${esc(payment.currency)}" ${payment.fx_rate?'readonly':''}></label>
      ${payment.payer_user_id?'<label>'+copy.payer+'<select name="payer" required><option value=""></option>'+
        (budget.payers||[]).map((member,i)=>'<option value="'+esc(member.id)+'" '+(member.id===payment.payer_user_id?'selected':'')+'>'+esc(payerLabel(member,i))+'</option>').join('')+'</select></label>':''}` : '';
    return `<p>${esc(payment.description)} · ${money(payment.original,payment.currency)}</p>${info}
      <label>${copy.amount} (${esc(payment.currency)})<input name="amount" inputmode="decimal" required value="${decimal(payment.original)}"></label>
      ${payment.budget_parts?'<strong>'+copy.allocation+'</strong>':''}
      ${affected(payment).map(part=>`<label>${esc(part.label)}<input name="part" inputmode="decimal" required value="${decimal(part.cents)}"></label>`).join('')}
      ${payment.payment_source?'':'<small>'+copy.proportional+'</small>'}
      <button type="submit">${copy.save}</button>
      <button type="submit" class="secondary" name="voidPayment" formnovalidate>${copy.voidPayment}</button>`;
  }

  function termFields(part) {
    if (!part || typeof part!=='object') part={};
    return `<fieldset data-term>
      <label>${copy.description}<input name="concept" maxlength="200" value="${esc(part.label||'')}" required></label>
      <label>${copy.amount}<input name="portion" inputmode="decimal" value="${part.cents?decimal(part.cents):''}" required></label>
      <label>${copy.termDate}<input name="when" type="date" value="${esc(part.due||'')}"></label>
      <button type="button" class="ghost" data-remove-term ${readOnly}>${copy.removeTerm}</button>
    </fieldset>`;
  }

  function planEditor(row) {
    if (!budget.planSupport || (!row.installments?.length && (!row.confirmed || !row.total || row.paid==null))) return '';
    return `<details><summary>${copy.terms} · ${money(row.total,row.currency)}</summary>
      <form data-plan>
        <small>${copy.termHint}</small>
        <div data-terms>${(row.installments||[]).map(termFields).join('')}</div>
        <button type="button" class="secondary" data-add-term ${readOnly}>${copy.addTerm}</button>
        <button type="submit" ${readOnly}>${copy.save}</button>
      </form></details>`;
  }

  function bookingCard(row, index) {
    const title = [row.label || copy[row.category],row.passengers].filter(Boolean).join(' · ');
    if(row.coveredBy)return `<details class="budget-tile budget-due mint" data-booking="${index}" data-source-id="${esc(row.id)}" data-kind="${esc(row.kind)}">
      <summary><small>${copy.included}</small><strong>${esc(title)}</strong></summary>
      <div class="budget-due-body"><button type="button" class="ghost" data-source>${copy.open}</button></div></details>`;
    const quality = row.confirmed ? copy.confirmed : copy.estimate;
    const review = row.state==='review';
    const pending = copy.balance;
    const stateLabel = row.allocationIssue ? copy.review : row.total==null || row.unknown_extras ? copy.priceUnknown : row.state==='completed'?copy.settled:copy[row.state];
    const summaryAmount=review || row.state==='completed'
      ? (row.entries.length ? copy.paid+' · '+money(row.paid,row.currency) : row.total===0 ? money(0,row.currency) : copy.review)
      : quality+' · '+copy.balance+' '+money(row.remaining,row.currency);
    const summary = [stateLabel,!review && row.due_date && date(row.due_date),
      row.status!==row.state && copy[row.status]].filter(Boolean).join(' · ');
    return `<details class="budget-tile budget-due ${tones[row.status]}" data-booking="${index}" data-source-id="${esc(row.id)}" data-kind="${esc(row.kind)}">
      <summary><small>${summary}</small><strong>${esc(title)}</strong>
        <span>${summaryAmount}</span></summary>
      <div class="budget-due-body">
        ${row.booking_date ? '<small>' + copy[row.category] + ' · ' + date(row.booking_date) + '</small>' : ''}
        <dl>${amounts(copy.total + ' · ' + quality,row.total,row.currency,row.totalEquivalent)}
        ${amounts(copy.paid,row.paid,row.currency,row.paidEquivalent,row.paidEstimated)}
        ${amounts(pending,row.remaining,row.currency,row.remainingEquivalent)}</dl>
        ${row.purchaseMembers?'<p>'+copy.included+' · '+row.purchaseMembers.length+'</p>':''}
        ${row.price_scope?.[purchaseScopeKey]!=null&&row.price_scope_revision!=null&&budget.priceScopeSupport?'<button type="button" class="secondary" data-remove-coverage '+readOnly+'>'+copy.removeCoverage+'</button>':''}
        ${row.allocationIssue ? '<p role="status">' + copy.allocationReview + '</p>' : review && row.paid == null && row.entries.length ? '<p>' + copy.mixed + '</p>' : ''}
        ${row.entries.map(entry => '<small>' + esc(entry.description) + source(entry) + (entry.expense_date?' · '+date(entry.expense_date):'') + ' · ' + money(Math.round(entry.amount*100),entry.currency) + '</small>' + correctionButton(entry)).join('')}
        ${(row.documents||[]).map((id,i)=>'<button type="button" class="ghost" data-budget-doc="'+esc(id)+'">📎 '+copy.document+' '+(i+1)+'</button>').join('')}
        ${canConfirmPaidTotal(row) ? '<button type="button" data-confirm-paid '+readOnly+'>'+copy.confirmPaid+' · '+money(row.paid,row.currency)+'</button>' : ''}
        <button type="button" class="secondary" data-price aria-expanded="false" ${readOnly}>${copy.editPrice}</button>
        ${budget.planSupport?'<button type="button" class="ghost" data-pending '+(row.allocationIssue?'disabled':readOnly)+'>'+copy.extraOptional+'</button><div data-slot></div>':''}
        ${(row.parts||[]).map((part,i)=>'<small>'+esc(part.label)+' · '+money(part.cents,row.currency)+' · '+
          (part.remaining?copy.balance+' '+money(part.remaining,row.currency)+(part.due?' · '+date(part.due):''):copy.settled)+'</small>'+
          (part.remaining?'<button type="button" class="secondary" data-edit-part="'+i+'" '+readOnly+'>'+copy.editPart+' · '+esc(part.label)+'</button>':'')).join('')}
        ${planEditor(row)}
        <form data-deadline ${row.installments?.length || review || row.status==='completed'?'hidden':''}><label>${copy.due}<input name="due" type="date" value="${esc(row.balanceDate || '')}" ${readOnly}></label>
          <button type="submit" class="secondary" ${readOnly}>${copy.save}</button></form>
        <button type="button" data-record ${row.status==='completed'?'hidden':''} ${row.allocationIssue?'disabled':readOnly}>${row.parts?.some(p=>p.remaining)?copy.markPaid+" · "+esc(row.parts.find(p=>p.remaining).label):copy.pay}</button>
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
      ${correctionButton(payment)}${rateForm(payment,index)}</article>`;
  }

  function summary() {
    if (!primary) return budget.currencies.length ? '<p>' + copy.choose + '</p>' : '';
    if (!foreign) return '';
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

  // Keep the entire reference together even if individual tickets have
  // different states. A sibling's unknown price is not an outstanding debt.
  const purchases=budgetPurchases(totals.bookings).map(budgetPurchaseOverview);
  const title = row => [row.label || copy[row.category],row.passengers].filter(Boolean).join(' · ');
  function purchaseCard({reference,rows,status,paid,balances,missing,actionable,next}, index) {
    const cards=rows.map(row=>bookingCard(row,totals.bookings.indexOf(row))).join('');
    if(rows.length===1)return cards;
    const heading=[copy.purchase,reference||rows[0].label,'('+rows.length+')'].filter(Boolean).join(' · ');
    const paidText=paid.map(([iso,value])=>money(value,iso)).join(' · ');
    const balanceText=balances.map(([iso,value])=>money(value,iso)).join(' · ');
    const anchor=budget.priceScopeSupport && !rows.some(row=>row.coveredBy||row.purchaseMembers||row.price_scope?.[purchaseScopeKey]!=null) && eligiblePurchaseAnchor(rows);
    const details=[paidText&&copy.paid+' '+paidText,balanceText&&copy.balance+' '+balanceText,
      missing&&copy.missingService+' ('+missing+')'].filter(Boolean).join(' · ');
    return `<details class="budget-group budget-purchase" data-purchase="${index}">
      <summary>🧾 ${esc(heading)}
        <small>${next?date(next.due_date)+' · ':''}${copy[status]}</small>
        <small>${details}</small></summary>
      ${anchor?.price_scope_revision!=null?`<button type="button" class="secondary" data-cover-purchase="${index}" ${readOnly}>${copy.coverPurchase} · ${money(anchor.total,anchor.currency)}</button>`:''}
      ${actionable.length>1?`<button type="button" class="secondary" data-joint="${index}" ${readOnly}>${copy.jointPay}</button>`:''}
      ${cards}</details>`;
  }
  function section(status) {
    const selected=purchases.map((purchase,index)=>purchase.status===status?purchaseCard(purchase,index):'').join('');
    const label=status==='review'?copy.missingService:status==='completed'?copy.settled:copy[status];
    return selected?'<details class="budget-group"'+(!['review','completed','estimate'].includes(status)?' open':'')+'><summary>'+label+'</summary>'+selected+'</details>':'';
  }
  const manager = budget.purchase_support && schedule.length>1 ? `<details class="budget-group"><summary>${copy.manage}</summary>
    <form data-purchases>${schedule.map((row,i)=>`<label><input type="checkbox" name="service" value="${i}" ${readOnly}>
      ${esc([title(row),row.reference,row.booking_date&&date(row.booking_date)].filter(Boolean).join(' · '))}</label>`).join('')}
      <button type="submit" name="group" ${readOnly}>${copy.group}</button>
      <button type="submit" name="separate" class="secondary" ${readOnly}>${copy.separate}</button>
    </form></details>` : '';
  const alert = dueAlert(schedule,copy);
  const consolidated = summary();
  const records = totals.payments.length ? `
    <details class="budget-group" data-payments><summary>${copy.records}</summary>
      ${totals.payments.map(paymentCard).join('')}
    </details>` : '';
  const dueGroups=['overdue','imminent','future','undated'].map(section).join('');
  const deadlines = dueGroups ? `
    <details class="budget-schedule"${options.scheduleOpen || alert ? ' open' : ''}>
      <summary><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M3 5h18v16H3ZM7 2v6m10-6v6M3 10h18"/></svg>
        <span>${copy.deadlinesTitle}<small>${copy.deadlinesHint}</small>
          ${alert ? '<small role="status">'+alert+'</small>' : ''}</span></summary>
      ${schedule.some(row => row.status === 'undated') ? '<p>'+copy.plan+'</p>' : ''}
       ${dueGroups}
    </details>` : '';
  const ledger=[section('review'),deadlines,section('estimate'),section('completed'),manager,records].join('');
  const access=budget.planSupport && schedule.some(row=>!row.coveredBy) ? `<details class="budget-group"><summary>${copy.extraOptional}</summary><div class="pending-access">
    <select aria-label="${copy.open}" data-select-booking>${schedule.map((row,i)=>row.coveredBy?'':'<option value="'+i+'">'+esc([title(row),row.booking_date,row.reference].filter(Boolean).join(' · '))+'</option>').join('')}</select>
    <button type="button" data-quick-pending ${readOnly}>${copy.addPending}</button></div></details>`:'';
  root.innerHTML = consolidated || ledger ? `<h2>${copy.paymentsTitle}</h2>${access}${consolidated}${ledger}` : '';

  const quick=root.querySelector('[data-quick-pending]');
  if(quick)quick.onclick=()=>root.querySelector('[data-booking="'+root.querySelector('[data-select-booking]').value+'"] [data-pending]').click();
  const extras=new WeakMap();
  function showExtra(card,row,index=-1){
    if(!current()||offline())return;
    for(let node=card;node!==root;node=node.parentElement)if(node.tagName==='DETAILS')node.open=true;
    if(row.invalidPlan || row.unknown_extras || (row.paid==null && row.entries.length) || row.paid>row.total && row.total!=null){
      card.querySelector('[data-price]').scrollIntoView({block:'center'});
      card.querySelector('[data-slot]').textContent=copy.review;
      return;
    }
    const part=row.parts?.[index];
    const form=document.createElement('form');
    form.dataset.extra='';
    card.querySelector('[data-slot]').replaceChildren(form);
    form.innerHTML=`<strong>${esc(row.label||copy[row.category])}</strong>
      ${!row.confirmed?'<label>'+copy.basePrice+'<input name="base" inputmode="decimal" required value="'+decimal(row.total??row.paid??0)+'"></label>':''}
      <label>${copy.description}<input required maxlength="200" name="concept" value="${esc(part?.label||'')}"></label>
      <label>${copy.amount}<input required inputmode="decimal" name="portion" value="${part?decimal(part.remaining):''}"></label>
      <label>${copy.currency}<select name="iso" required ${row.currency?'disabled':''}>${options.currencyOptions}</select></label>
      <label>${copy.termDate}<input type="date" name="when" value="${esc(part?.due||'')}"></label>
      <output aria-live="polite"></output>
      <button type="submit">${copy.save}</button>
      ${part?'<button class="ghost" type="submit" name="removePart" formnovalidate>'+copy.deletePart+' · '+esc(part.label)+'</button>':''}
      <button class="ghost" type="button" data-close>${copy.cancel}</button>`;
    const f=form.elements;
    f.iso.value=row.currency||primary||options.suggestedCurrency;
    const calculate=(remove=false)=>{
      const currency=f.iso.value, paid=row.paid??0;
      const base=row.confirmed?row.total:/^0([.,]00?)?$/.test(f.base.value.trim())?0:amountToCents(f.base.value);
      if(base<paid)throw Error();
      const parts=structuredClone(row.installments||[]);
      if(!parts.length && base)parts.push({label:(row.label||copy.total).slice(0,200),currency,cents:base,due:row.balanceDate||null});
      const cents=(remove?0:amountToCents(f.portion.value))+(part?part.cents-part.remaining:0);
      parts.splice(part?index:parts.length,part?1:0,...(cents?[{label:remove?part.label:f.concept.value.trim(),currency,cents,due:remove?part.due:f.when.value||null}]:[]));
      const total=parts.reduce((sum,p)=>sum+p.cents,0);
      return {total,paid,currency,parts};
    };
    extras.set(form,{calculate,row});
    form.oninput=()=>{
      const output=form.querySelector('output');
      try{
        const {total,paid,currency}=calculate();
        output.textContent=[copy.total+' '+money(total,currency),copy.paid+' '+money(paid,currency),copy.balance+' '+money(total-paid,currency)].join(' · ');
      }catch{output.textContent='';}
    };
    form.oninput();
    form.querySelector('[data-close]').onclick=()=>form.remove();
    form.scrollIntoView({block:'center'});
    f.concept.focus({preventScroll:true});
  }
  // The published backend stores the plan and price under separate revisions.
  async function savePlanPrice(row,parts,snapshot,total,currency){
    const revision=await saveDeadline(db,tripId,row,null,parts);
    if(!revision||!snapshot)return revision;
    try{
      await editBookingPrice(db,snapshot,total/100,currency,true);
      return true;
    }catch(error){
      // Only compensate a definite rejection. A lost response could mean success.
      if(/^[0-9A-Z]{5}$/.test(error.code||'')){
        const before=row.installments?.length?row.installments:undefined;
        try{
          await saveDeadline(db,tripId,{...row,revision},row.balanceDate,before||[]);
        }catch{/* Keep a concurrent revision intact and reload the authoritative values. */}
      }
      if(current()){await reload(row);globalThis.alert(copy.partialSave);}
      return null;
    }
  }
  const prices = new WeakMap();
  const paidIntent = new WeakSet();
  for (const button of root.querySelectorAll('[data-price],[data-correct]')) {
    button.onclick=async()=>{
      if (!current() || offline() || root.getAttribute('aria-busy')==='true') return;
      if (button.getAttribute('aria-expanded')==='true') {
        button.nextElementSibling.remove();
        button.setAttribute('aria-expanded','false');
        return;
      }
      const confirmIntent=paidIntent.delete(button);
      const form=document.createElement('form');
      form.dataset.correction='';
      button.after(form);
      button.setAttribute('aria-expanded','true');
      if (button.hasAttribute('data-correct')) {
        form.dataset.payment=button.dataset.correct;
        form.innerHTML=paymentEditor(totals.payments[button.dataset.correct]);
      } else {
        const row=schedule[button.closest('[data-booking]').dataset.booking];
        form.textContent=copy.loading;
        try {
          const snapshot=await readBookingPrice(db,tripId,row);
          if (!current() || !form.isConnected) return;
          prices.set(form,snapshot);
          const cost=snapshot.cost;
          const amount=cost ? cost.confirmed_amount ?? cost.expected_amount : row.total==null?null:decimal(row.total);
          form.innerHTML=`${row.paid>0?'<button type="button" data-use-paid class="secondary">'+copy.usePaid+' · '+money(row.paid,row.currency)+'</button>':''}
            <label>${copy.total}<input name="amount" required inputmode="decimal" value="${esc(amount??'')}"></label>
            <label>${copy.currency}<select name="currency" required></select></label>
            <label><input type="checkbox" name="unknown" ${amount==null?'checked':''}> ${copy.unknownPrice}</label>
            ${cost?.expected_amount!=null && cost.confirmed_amount==null?'<label><input type="checkbox" name="confirmEstimate"> '+copy.confirmed+'</label>':''}
            <button type="submit">${copy.save}</button>`;
          const fields=form.elements;
          fields.currency.innerHTML=options.currencyOptions;
          fields.currency.value=cost?.currency||row.currency||primary||options.suggestedCurrency;
          fields.unknown.onchange=()=>{fields.amount.disabled=fields.currency.disabled=fields.unknown.checked;};
          fields.unknown.onchange();
          const usePaid=form.querySelector('[data-use-paid]');
          if (usePaid) usePaid.onclick=()=>{
            fields.unknown.checked=false;
            fields.unknown.onchange();
            fields.amount.value=decimal(row.paid);
            fields.currency.value=row.currency;
            if (fields.confirmEstimate) fields.confirmEstimate.checked=true;
            fields.amount.focus({preventScroll:true});
          };
          if (confirmIntent && usePaid && canConfirmPaidTotal(row) &&
              cost?.confirmed_amount==null &&
              (cost?.expected_amount==null || (Math.round(cost.expected_amount*100)===row.paid && cost.currency===row.currency)) &&
              !cost?.unknown_required_costs?.length) {
            usePaid.click();
            form.insertAdjacentHTML('afterbegin','<p>'+copy.reconcile+'</p>');
          }
        } catch { form.textContent=copy.loadError; return; }
      }
      form.insertAdjacentHTML('beforeend','<button type="button" class="ghost">'+copy.cancel+'</button>');
      form.lastElementChild.onclick=()=>{button.click();button.focus();};
    };
  }
  for (const button of root.querySelectorAll('[data-joint]')) {
    button.onclick=()=>{if(current()&&!offline())record(null,purchases[button.dataset.joint].actionable)};
  }
  async function changeCoverage(button,anchor,rows,remove){
    if(!current()||offline()||root.getAttribute('aria-busy')==='true')return;
    const keys=rows.map(row=>row.key).sort();
    const prompt=remove?copy.removeCoverage: [copy.coverHint,money(anchor.total,anchor.currency),...rows.map(title)].join('\n');
    if(!globalThis.confirm(prompt))return;
    root.setAttribute('aria-busy','true');button.disabled=true;
    try{
      const latest=await loadOperationalBudget(db,tripId);
      const refreshed=budgetSchedule(latest,today);
      const fresh=refreshed.find(row=>row.key===anchor.key);
      const freshGroup=budgetPurchases(refreshed).find(group=>group.rows.some(row=>row.key===anchor.key));
      if(!current()||offline()||!latest.priceScopeSupport||!fresh||
          fresh.total!==anchor.total||fresh.currency!==anchor.currency||
          fresh.price_scope_revision!==anchor.price_scope_revision||
          (!remove&&(!freshGroup||eligiblePurchaseAnchor(freshGroup.rows)!==fresh||
          freshGroup.rows.some(row=>row.coveredBy||row.purchaseMembers||row.price_scope?.[purchaseScopeKey]!=null)||
          JSON.stringify(freshGroup.rows.map(row=>row.key).sort())!==JSON.stringify(keys))))throw Error(copy.changed);
      const snapshot=await readBookingPrice(db,tripId,fresh);
      if(!current()||offline()||snapshot.cost?.revision!==fresh.price_scope_revision||
          Math.round(Number(snapshot.cost?.confirmed_amount)*100)!==fresh.total||
          snapshot.cost?.currency!==fresh.currency)throw Error(copy.changed);
      await savePurchasePriceScope(db,snapshot,remove?null:keys);
      if(current())await reload();
    }catch{if(current())globalThis.alert(copy.changed);}
    finally{root.removeAttribute('aria-busy');button.disabled=offline();}
  }
  for(const button of root.querySelectorAll('[data-cover-purchase]')){
    const group=purchases[button.dataset.coverPurchase];
    button.onclick=()=>changeCoverage(button,eligiblePurchaseAnchor(group.rows),group.rows,false);
  }
  for(const button of root.querySelectorAll('[data-remove-coverage]')){
    const row=schedule[button.closest('[data-booking]').dataset.booking];
    button.onclick=()=>changeCoverage(button,row,[row],true);
  }
  for (const button of root.querySelectorAll('[data-budget-doc]')) {
    button.onclick=()=>{if(current())options.openDocument(button.dataset.budgetDoc)};
  }
  for (const card of root.querySelectorAll('[data-booking]')) {
    const row = schedule[card.dataset.booking];
    if(row.coveredBy){card.querySelector('[data-source]').onclick=()=>{if(current())openBooking(row);};continue;}
    const confirmPaid=card.querySelector('[data-confirm-paid]');
    if(confirmPaid)confirmPaid.onclick=()=>{
      if(!current()||offline()||root.getAttribute('aria-busy')==='true')return;
      const price=card.querySelector('[data-price]');
      if(price.getAttribute('aria-expanded')==='true')price.click();
      paidIntent.add(price);
      price.click();
    };
    const add=card.querySelector('[data-pending]');
    if(add)add.onclick=()=>showExtra(card,row);
    for(const button of card.querySelectorAll('[data-edit-part]'))button.onclick=()=>showExtra(card,row,Number(button.dataset.editPart));
    const plan=card.querySelector('[data-plan]');
    if (plan) plan.onclick=event=>{
      if (offline() || !current()) return;
      if (event.target.closest('[data-remove-term]')) event.target.closest('[data-term]').remove();
      if (event.target.closest('[data-add-term]') && plan.querySelectorAll('[data-term]').length<36)
        plan.querySelector('[data-terms]').insertAdjacentHTML('beforeend',termFields());
    };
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
      if(extras.has(form)){
        const {row,calculate}=extras.get(form);
        const remove=event.submitter?.name==='removePart';
        if(remove&&!globalThis.confirm(event.submitter.textContent+'?'))return;
        let change;
        try{change=calculate(remove);}catch{message.textContent=copy.review;return;}
        const {total,paid,currency,parts}=change;
        if(parts.length&&!installmentPlan(parts,total,currency,paid)){message.textContent=copy.termHint;return;}
        const priceChange=!row.confirmed||total!==row.total;
        const snapshot=priceChange?await readBookingPrice(db,tripId,row):null;
        if(!current())return;
        const stored=snapshot?.cost?.confirmed_amount??snapshot?.cost?.expected_amount;
        if(stored!=null && (Math.round(stored*100)!==row.total || snapshot.cost.currency!==currency)){
          message.textContent=copy.changed;return;
        }
        saved=await savePlanPrice(row,parts,snapshot,total,currency);
        if(saved===null)return;
        if(saved&&current()){await reload(row);return;}
      } else if (prices.has(form)) {
        const {unknown,amount,currency}=form.elements;
        let price=null;
        if (!unknown.checked) {
          try { price=/^0(?:[.,]00?)?$/.test(amount.value.trim())?0:amountToCents(amount.value)/100; }
          catch { message.textContent=copy.review; return; }
        }
        const row=schedule[form.closest('[data-booking]').dataset.booking];
        if(row.parts){
          // A total correction changes the base price and preserves all additions.
          const parts=structuredClone(row.installments);
          const total=Math.round(price*100);
          parts[0].cents+=total-row.total;
          if(price==null||currency.value!==row.currency||total<row.paid||!installmentPlan(parts,total,row.currency,row.paid)){
            message.textContent=copy.termHint;return;
          }
          saved=await savePlanPrice(row,parts,prices.get(form),total,row.currency);
          if(saved===null)return;
          if(saved&&current()){await reload(row);return;}
        }else saved=await editBookingPrice(db,prices.get(form),price,currency.value,!!form.elements.confirmEstimate?.checked);
      } else if (form.hasAttribute('data-payment')) {
        const payment=totals.payments[form.dataset.payment];
        const services=affected(payment);
        let change=null;
        if (event.submitter?.name==='voidPayment') {
          const lines=[copy.confirmVoid,payment.description+' · '+money(payment.original,payment.currency),
            ...services.map(part=>part.label+' · '+money(part.cents,payment.currency))];
          if (!globalThis.confirm(lines.join('\n'))) return;
        } else {
          let cents,parts=null;
          try { cents=amountToCents(form.elements.amount.value); }
          catch { message.textContent=copy.review; return; }
          if (services.length) {
            const values=[...form.querySelectorAll('[name=part]')].map(input=>input.value.trim());
            try { parts=bookingParts(Object.keys(payment.budget_parts),values,cents); } catch { parts=null; }
            if (!parts) { message.textContent=copy.mismatch; return; }
          }
          change={cents,parts};
          if (budget.planSupport) {
            const {concept,iso,paidOn,payer}=form.elements;
            if (!concept.value.trim()) { message.textContent=copy.invalidExpense;return; }
            change.details={description:concept.value.trim(),currency:iso.value.toUpperCase(),
              date:paidOn.value||null,payer:payer?.value||null};
          }
        }
        saved=await correctPayment(db,tripId,userId,payment,change);
      } else if (form.hasAttribute('data-purchases')) {
        const rows = [...form.querySelectorAll(':checked')].map(input=>schedule[input.value]);
        const separate = event.submitter?.name==='separate';
        if (rows.length < (separate?1:2)) { message.textContent=copy.manage+' · '+(separate?'1+':'2+'); return; }
        saved = await savePurchase(db,tripId,rows,separate);
      } else if (form.hasAttribute('data-plan')) {
        const booking=schedule[form.closest('[data-booking]').dataset.booking];
        let parts;
        try {
          parts=[...form.querySelectorAll('[data-term]')].map(field=>({
            label:field.elements.concept.value.trim(),cents:amountToCents(field.elements.portion.value),
            currency:booking.currency,due:field.elements.when.value||null
          }));
        } catch { message.textContent=copy.review;return; }
        if (parts.length && !installmentPlan(parts,booking.total,booking.currency,booking.paid)) {
          message.textContent=copy.termHint;return;
        }
        saved=await saveDeadline(db,tripId,booking,null,parts);
      } else if (form.hasAttribute('data-deadline')) {
        const booking = schedule[form.closest('[data-booking]').dataset.booking];
        const due = form.elements.due.value || null;
        if (booking.installments?.length || due === booking.balanceDate) return;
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
      message.textContent = error.code==='PGRST202' ? copy.unavailableEdit : ['23505','40001'].includes(error.code) ? copy.changed : copy.saveError;
    } finally { root.removeAttribute('aria-busy'); }
  };
  return alert;
}

export async function refreshBudgetRates(budget) {
  const primary = budgetPrimaryCurrency(budget);
  if (primary && budget.currencies.some(row => row.currency !== primary)) await rateStore.refresh();
}
