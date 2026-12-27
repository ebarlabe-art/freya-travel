import {budgetProjection,budgetSchedule,purchaseScopeKey} from './tb-budget-payments.mjs';
import {usualCurrencyForLocale} from './trip-currency.mjs';

export function suggestedBudgetCurrency(settings,userId,locale,getStorage) {
  if (settings?.currency) return settings.currency;
  try {
    const saved = getStorage().getItem('freya-currency-usual-v1:'+userId);
    if (/^[A-Z]{3}$/.test(saved||'')) return saved;
  } catch {}
  return usualCurrencyForLocale(locale);
}

const labels = [
  'title','back','projected','confirmed','paid','target','maximum','margin','over','atTarget',
  'categories','add','edit','save','cancel','currency','empty','unpriced','foreign','mixed',
  'loading','loadError','saveError','saved','invalid','flight','accommodation','transport','activity','car_rental',
  'food','shopping','other','booking','noBooking','unavailableBooking','editBooking','bookingSaved',
  'description','amount','payer','date','category','split','equal','custom','expenseSave','expenseSaved','expenseError',
  'solo','part','invalidExpense','conflict','priceUnknown','overMaximum','backBudget','connection','you','traveler','selectCurrency','commonCurrencies','otherCurrencies',
];

const translations = {
  ca: [
    'Pressupost','Torna al tauler','Total previst','Confirmat','Pagat','Objectiu','Màxim','Marge fins a l’objectiu','Per sobre de l’objectiu','Objectiu assolit',
    'Per categories','Afegeix una despesa','Edita el pressupost','Desa','Cancel·la','Moneda','Encara no hi ha despeses ni reserves.','Falten preus de reserves o extres. El total i el marge són provisionals.','Imports separats per moneda.','Hi ha pagaments en una moneda diferent de la reserva.',
    'Carregant el pressupost…','No s’ha pogut carregar el pressupost.','No s’ha pogut desar el pressupost.','Pressupost desat.','Tria una moneda i comprova que el màxim sigui igual o superior a l’objectiu.','Vols','Allotjaments','Transport','Activitats','Lloguer de cotxes',
    'Menjar','Compres','Altres','Reserva vinculada','Cap reserva','Reserva que ja no està disponible','Vincula una reserva','Vincle de reserva actualitzat.',
    'Concepte','Import','Ha pagat','Data','Categoria','Repartiment','A parts iguals','Imports personalitzats','Desa la despesa','Despesa desada.','No s’ha pogut desar la despesa.',
    'Com que ets l’únic participant, la despesa quedarà assignada a tu. Vols desar-la?','Part de {name}','Revisa el concepte, l’import, la moneda i el repartiment.','La despesa ha canviat. Actualitza-la i torna-ho a provar.','Import per determinar','Se supera el màxim del pressupost.','Torna al pressupost','Connecta’t per obrir les despeses.','Tu','Viatger','Selecciona moneda…','Més habituals','Altres monedes',
  ],
  es: [
    'Presupuesto','Volver al panel','Total previsto','Confirmado','Pagado','Objetivo','Máximo','Margen hasta el objetivo','Por encima del objetivo','Objetivo alcanzado',
    'Por categorías','Añadir un gasto','Editar el presupuesto','Guardar','Cancelar','Moneda','Aún no hay gastos ni reservas.','Faltan precios de reservas o extras. El total y el margen son provisionales.','Importes separados por moneda.','Hay pagos en una moneda distinta a la de la reserva.',
    'Cargando el presupuesto…','No se ha podido cargar el presupuesto.','No se ha podido guardar el presupuesto.','Presupuesto guardado.','Elige una moneda y comprueba que el máximo sea igual o superior al objetivo.','Vuelos','Alojamientos','Transporte','Actividades','Alquiler de coches',
    'Comida','Compras','Otros','Reserva vinculada','Ninguna reserva','Reserva que ya no está disponible','Vincular una reserva','Vínculo de la reserva actualizado.',
    'Concepto','Importe','Quién pagó','Fecha','Categoría','Reparto','A partes iguales','Importes personalizados','Guardar el gasto','Gasto guardado.','No se ha podido guardar el gasto.',
    'Como eres el único participante, el gasto se te asignará a ti. ¿Quieres guardarlo?','Parte de {name}','Revisa el concepto, el importe, la moneda y el reparto.','El gasto ha cambiado. Actualízalo y vuelve a intentarlo.','Importe por determinar','Se supera el máximo del presupuesto.','Volver al presupuesto','Conéctate para abrir los gastos.','Tú','Viajero','Selecciona la moneda…','Más habituales','Otras monedas',
  ],
  en: [
    'Budget','Back to trip','Projected total','Confirmed','Paid','Target','Maximum','Left against target','Over target','On target',
    'By category','Add an expense','Edit budget','Save','Cancel','Currency','There are no expenses or bookings yet.','Some amounts are missing. The total and remaining budget are provisional.','Amounts are shown by currency.','Some payments use a different currency from the booking.',
    'Loading budget…','Could not load the budget.','Could not save the budget.','Budget saved.','Choose a currency and check that the maximum is at least the target.','Flights','Stays','Transport','Activities','Car rentals',
    'Food','Shopping','Other','Linked booking','No booking','Booking no longer available','Link a booking','Booking link updated.',
    'Description','Amount','Paid by','Date','Category','Split','Equal shares','Custom shares','Save expense','Expense saved.','Could not save the expense.',
    'You’re the only participant, so this expense will be assigned to you. Save it?','Share for {name}','Check the description, amount, currency and split.','The expense has changed. Refresh and try again.','Amount to determine','The budget maximum has been exceeded.','Back to budget','Connect to open expenses.','You','Traveler','Select currency…','Common currencies','Other currencies',
  ],
  fr: [
    'Budget','Retour au voyage','Total prévisionnel','Confirmé','Payé','Objectif','Maximum','Marge avant l’objectif','Au-dessus de l’objectif','Objectif atteint',
    'Par catégorie','Ajouter une dépense','Modifier le budget','Enregistrer','Annuler','Devise','Aucune dépense ni réservation pour l’instant.','Des montants manquent. Le total et la marge sont provisoires.','Les montants sont séparés par devise.','Certains paiements utilisent une autre devise que la réservation.',
    'Chargement du budget…','Impossible de charger le budget.','Impossible d’enregistrer le budget.','Budget enregistré.','Choisissez une devise et vérifiez que le maximum est au moins égal à l’objectif.','Vols','Hébergements','Transports','Activités','Locations de voiture',
    'Repas','Achats','Autres','Réservation associée','Aucune réservation','Réservation indisponible','Associer une réservation','Lien de réservation mis à jour.',
    'Libellé','Montant','Payé par','Date','Catégorie','Répartition','À parts égales','Parts personnalisées','Enregistrer la dépense','Dépense enregistrée.','Impossible d’enregistrer la dépense.',
    'Vous êtes la seule personne à participer. La dépense vous sera attribuée. Enregistrer ?','Part de {name}','Vérifiez le libellé, le montant, la devise et la répartition.','La dépense a changé. Actualisez et réessayez.','Montant à préciser','Le plafond du budget est dépassé.','Retour au budget','Connectez-vous pour ouvrir les dépenses.','Vous','Voyageur','Sélectionnez une devise…','Devises courantes','Autres devises',
  ],
  it: [
    'Budget','Torna al viaggio','Totale previsto','Confermato','Pagato','Obiettivo','Massimo','Margine rispetto all’obiettivo','Oltre l’obiettivo','Obiettivo raggiunto',
    'Per categoria','Aggiungi una spesa','Modifica il budget','Salva','Annulla','Valuta','Non ci sono ancora spese o prenotazioni.','Mancano alcuni importi. Il totale e il margine sono provvisori.','Gli importi sono separati per valuta.','Alcuni pagamenti usano una valuta diversa dalla prenotazione.',
    'Caricamento del budget…','Impossibile caricare il budget.','Impossibile salvare il budget.','Budget salvato.','Scegli una valuta e verifica che il massimo sia almeno pari all’obiettivo.','Voli','Alloggi','Trasporti','Attività','Noleggi auto',
    'Cibo','Acquisti','Altro','Prenotazione associata','Nessuna prenotazione','Prenotazione non disponibile','Associa una prenotazione','Collegamento aggiornato.',
    'Descrizione','Importo','Pagato da','Data','Categoria','Ripartizione','Quote uguali','Quote personalizzate','Salva la spesa','Spesa salvata.','Impossibile salvare la spesa.',
    'Sei l’unica persona a partecipare. La spesa sarà assegnata a te. Vuoi salvarla?','Quota di {name}','Controlla descrizione, importo, valuta e ripartizione.','La spesa è cambiata. Aggiorna e riprova.','Importo da definire','Il limite di spesa è stato superato.','Torna al budget','Connettiti per aprire le spese.','Tu','Viaggiatore','Seleziona la valuta…','Valute comuni','Altre valute',
  ],
};

export function budgetCopy(language) {
  const copy = Object.fromEntries(labels.map((label, index) => [label, (translations[language] || translations.ca)[index]]));
  copy.shortMargin = ({ca:'Marge',es:'Margen',en:'Headroom',fr:'Marge',it:'Margine'})[language] || copy.margin;
  return copy;
}

export async function loadOperationalBudget(db, tripId) {
  const {data, error} = await db.rpc('get_trip_budget_v2', {p_trip_id:tripId});
  if (error) throw error;
  // SUM is NULL when the last movement in this currency has been voided.
  if (Array.isArray(data?.payments)) {
    const paidCurrencies=new Set(data.payments.map(p=>p.currency));
    for (const row of data.currencies) if (!paidCurrencies.has(row.currency)) row.paid ??= 0;
  }
  // The existing cost contract already stores explicit price scope. Read it
  // through RLS, not by altering reservation or ledger records. Ambiguous
  // component rows are intentionally never interpreted as a shared price.
  if(Array.isArray(data?.bookings) && data.bookings.some(row=>row.confirmed!=null)){
    try{
      const result=await db.from('trip_component_costs')
        .select('source_kind,source_id,confirmed_amount,expected_amount,currency,scope,revision')
        .eq('trip_id',tripId);
      if(!result.error&&Array.isArray(result.data)){
        data.priceScopeSupport=true;
        for(const row of data.bookings){
          const matches=result.data.filter(cost=>cost.source_kind===row.kind&&cost.source_id===row.id&&
            cost.confirmed_amount!=null&&row.confirmed!=null&&Number(cost.confirmed_amount)===Number(row.confirmed)&&cost.currency===row.currency);
          if(matches.length===1){row.price_scope=matches[0].scope;row.price_scope_revision=matches[0].revision;}
          else if(matches.some(cost=>cost.scope?.[purchaseScopeKey]!=null))row.price_scope={[purchaseScopeKey]:{}};
        }
      }
    }catch{/* Old or unavailable cost API: preserve individual uncertainty. */}
  }
  return data;
}

export function budgetPresentation(budget, language, today=new Date().toISOString().slice(0,10)) {
  const schedule=Array.isArray(budget.bookings) && Array.isArray(budget.payments) ? budgetSchedule(budget,today) : null;
  const copy = budgetCopy(language);
  const format = (amount, currency) => amount == null ? '—' :
    new Intl.NumberFormat(language, {style:'currency', currency, currencyDisplay:currency === 'EUR' ? 'symbol' : 'code'}).format(Number(amount));
  const projection=budgetProjection(budget,schedule);
  const {settings, currencies, categories, unknown_categories: unknown, mixed_payment_currency: mixed, reconciliationIssues:issues} = projection;
  const targetCurrency = settings?.currency;
  const orderedCurrencies = [...currencies].sort((a,b) => Number(b.currency === targetCurrency) - Number(a.currency === targetCurrency));
  const hasUnknown = Object.keys(unknown).length > 0 || !!issues;
  const splitCurrency = currencies.length > 1 || (targetCurrency && currencies.some(row => row.currency !== targetCurrency));
  const comparable = !splitCurrency && !mixed ? orderedCurrencies[0]?.projected : null;
  // The RPC can return a provisional margin. Only complete, comparable figures support bars.
  const projected = !hasUnknown && comparable != null && Number.isFinite(Number(comparable)) && comparable >= 0
    ? Number(comparable) : null;
  const target = Number(settings?.target_amount);
  const ratio = projected != null && target > 0 ? projected / target : null;
  const margin = comparable != null && settings?.target_amount != null && (!schedule || !hasUnknown) ? Math.round((settings.target_amount - comparable) * 100) / 100 : null;
  return {
    schedule,projection,
    targetRatio: Number.isFinite(ratio) && Number.isFinite(target) ? ratio : null,
    currencies: orderedCurrencies.map(row => ({
      currency:row.currency, projected:format(row.projected,row.currency),
      confirmed:format(row.confirmed,row.currency), paid:format(row.paid,row.currency),
    })),
    objective: [
      settings?.target_amount != null && [copy.target, format(settings.target_amount,targetCurrency)],
      settings?.maximum_amount != null && [copy.maximum, format(settings.maximum_amount,targetCurrency)],
      margin != null && [margin === 0 ? copy.atTarget : margin < 0 ? copy.over : copy.margin, format(Math.abs(margin),targetCurrency)],
    ].filter(Boolean),
    categories: ['flight','accommodation','activity','transport','car_rental','food','shopping','other'].flatMap(category => {
      const rows = categories.filter(row => row.category === category);
      const amounts = rows.filter(row => row.projected != null).map(row => format(row.projected,row.currency));
      const extraPaid = rows.filter(row => row.projected == null && row.paid != null)
        .map(row => copy.paid + ' ' + format(row.paid,row.currency));
      if (!rows.length && !unknown[category]) return [];
      const value = rows.length === 1 && rows[0].currency === orderedCurrencies[0]?.currency ? rows[0].projected : null;
      const share = projected > 0 && value != null && value >= 0 && value <= projected ? value / projected : null;
      const lines = rows.flatMap(row => ['projected','confirmed','paid'].filter(key => row[key] != null)
        .map(key => [copy[key],format(row[key],row.currency)]));
      if (schedule) for (const row of rows) {
        const services=schedule.filter(item=>item.category===category && item.currency===row.currency);
        if (!services.length) continue;
        const known=services.filter(item=>item.confirmed && item.remaining!=null);
        if (known.length) lines.push([balanceLabels[language]||balanceLabels.ca,
          format(known.reduce((sum,item)=>sum+item.remaining,0)/100,row.currency)]);
      }
      return [{category, label:copy[category], amounts:[...amounts, ...extraPaid], unknown:!!unknown[category], share, lines}];
    }),
    notices: [
      !currencies.length && !hasUnknown && copy.empty,
      Object.keys(unknown).length>0 && (schedule ? [copy.unpriced,...Object.keys(unknown).map(key=>copy[key]||copy.other)].join(' · ') : copy.unpriced),
      !!issues && (reconciliationLabels[language]||reconciliationLabels.ca),
      splitCurrency && copy.foreign,
      mixed && copy.mixed,
      comparable != null && settings?.maximum_amount != null && comparable > settings.maximum_amount && copy.overMaximum,
    ].filter(Boolean),
  };
}

const reconciliationLabels={
  ca:'Hi ha pagaments o vincles per revisar. No s’han assignat imports dubtosos.',
  es:'Hay pagos o vínculos por revisar. No se han asignado importes dudosos.',
  en:'Some payments or links need review. Uncertain amounts have not been allocated.',
  fr:'Des paiements ou des liens sont à vérifier. Les montants incertains n’ont pas été attribués.',
  it:'Alcuni pagamenti o collegamenti sono da verificare. Gli importi incerti non sono stati assegnati.',
};

const balanceLabels = {
  ca:'Pendent de pagar', es:'Pendiente de pago', en:'Left to pay', fr:'Reste à payer', it:'Da pagare',
};

const remainingLabels = {
  ca:'Pendent estimat', es:'Pendiente estimado', en:'Estimated remaining',
  fr:'Reste estimé', it:'Residuo stimato',
};

export function budgetTiles(budget, view, language) {
  const copy = budgetCopy(language);
  budget=view.projection||budget;
  const {settings, mixed_payment_currency:mixed} = budget;
  const partial = !!budget.reconciliationIssues || Object.keys(budget.unknown_categories || {}).length || mixed ||
    view.schedule?.some(item=>!item.coveredBy && (item.total==null || item.unknown_extras || item.remaining==null));
  const prefix = partial ? ({ca:'Parcial',es:'Parcial',en:'Partial',fr:'Partiel',it:'Parziale'}[language] || 'Parcial')+' · ' : '';
  const subtotal = ({ca:'Subtotal conegut',es:'Subtotal conocido',en:'Known subtotal',fr:'Sous-total connu',it:'Subtotale noto'})[language] || 'Subtotal conegut';
  const paidKnown=({ca:'Pagat verificable',es:'Pagado verificable',en:'Verified paid amount',fr:'Montant payé vérifiable',it:'Pagato verificabile'})[language]||'Pagat verificable';
  const confirmedPrices = ({ca:'Preus confirmats',es:'Precios confirmados',en:'Confirmed prices',fr:'Prix confirmés',it:'Prezzi confermati'})[language] || 'Preus confirmats';
  const remaining = remainingLabels[language] || remainingLabels.ca;
  const money = (value, currency) => new Intl.NumberFormat(language, {
    style:'currency', currency, currencyDisplay:currency === 'EUR' ? 'symbol' : 'code',
  }).format(value);
  return view.currencies.map(row => {
    const raw = budget.currencies.find(item => item.currency === row.currency);
    const limit = settings?.currency === row.currency ? settings.maximum_amount : null;
    const comparable = !mixed && raw.projected != null && budget.currencies.length === 1;
    const over = comparable && limit != null && Number(raw.projected) > Number(limit);
    const services=view.schedule?.filter(item=>item.currency===row.currency);
    const estimated=services?.some(item=>!item.confirmed && item.remaining>0);
    let gap=null;
    if (services) {
      const missingRate=services.some(item=>item.total!=null && item.remaining==null);
      if (!missingRate) gap=services.reduce((sum,item)=>sum+(item.remaining??0),0);
    } else if (!mixed && raw.projected!=null && raw.paid!=null) {
      gap=Math.round(Number(raw.projected)*100)-Math.round(Number(raw.paid)*100);
    }
    const balance = gap == null || gap < 0 || (partial && gap===0) ? '—' : money(gap/100,row.currency);
    const breakdown = key => budget.categories
      .filter(item => item.currency === row.currency && item[key] != null)
      .map(item => [copy[item.category] || copy.other, money(item[key], row.currency)]);
    const target = view.objective.filter(([label]) => label !== copy.maximum);
    return {currency:row.currency, tiles:[
      {tone:over?'rose':'lilac', icon:'🎯', label:copy.maximum,
        amount:limit == null?'—':money(limit,row.currency),
        lines:over ? [[copy.overMaximum,money(raw.projected-limit,row.currency)],...target] :
          settings?.currency === row.currency && target.length ? target : [[copy.currency,row.currency]]},
      {tone:'sky', icon:'🧳', label:partial?subtotal:copy.projected, amount:row.projected,
        lines:[[view.schedule?confirmedPrices:copy.confirmed,row.confirmed],...breakdown('projected')]},
      {tone:'mint', icon:'✓', label:budget.uncertainPaid?paidKnown:copy.paid, amount:row.paid,
        lines:breakdown('paid').length ? breakdown('paid') : [[copy.paid,row.paid]]},
      {tone:'peach', icon:'🧾', label:prefix+(estimated?remaining:balanceLabels[language] || balanceLabels.ca), amount:balance,
        lines:services ? [...services.filter(item=>item.remaining>0).map(item=>[item.label||copy[item.category],money(item.remaining/100,row.currency)]),
          ...(mixed?[[copy.mixed,'']]:[]),[estimated?remaining:balanceLabels[language]||balanceLabels.ca,balance]] : mixed ? [[copy.mixed,'']] : [[copy.projected,row.projected],['− '+copy.paid,row.paid],[remaining,balance]]},
    ]};
  });
}
