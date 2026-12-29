import {canonicalPlanningFlights,groupJourneyTickets,stableJourneyTicketId} from './flight-journey-identity.mjs';

const key = value => String(value??'').normalize('NFD').replace(/\p{M}/gu,'')
  .toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const instant = value => value && Number.isFinite(Date.parse(value)) ? Date.parse(value) : null;
const active = row => row.reservation_status !== 'cancelled';
const terminal = (row, side) => key(row['transport_'+side+'_name']);
const city = (row, side) => key(row['transport_'+side+'_city'] ?? (side==='origin'?row.city:null));
const sameEndpoint = (a,b,side) => {
 const ac=city(a,side),bc=city(b,side),at=terminal(a,side),bt=terminal(b,side);
 if(ac&&bc&&ac!==bc)return false;
 return !!((at&&bt&&at===bt)||(ac&&bc&&ac===bc));
};

// Route, operator and a service identifier are needed for a confident match.
// Seats, passenger names, localizers and prices are ticket details, not service keys.
export function transportMatch(a,b){
 if(!a||!b||!active(a)||!active(b)||a.id&&a.id===b.id||!a.trip_id||a.trip_id!==b.trip_id)return null;
 const fields=['transport_mode','provider','transport_service_number'];
 const values=fields.map(field=>[key(a[field]),key(b[field])]);
 const mismatch=values.some(([x,y])=>x&&y&&x!=='other'&&y!=='other'&&x!==y);
 const start=instant(a.start_at),otherStart=instant(b.start_at),end=instant(a.end_at),otherEnd=instant(b.end_at);
 if(mismatch||start===null||otherStart===null||start!==otherStart||(end!==null&&otherEnd!==null&&end!==otherEnd))return null;
 const ends=['origin','destination'];
 if(ends.some(side=>city(a,side)&&city(b,side)&&city(a,side)!==city(b,side)))return null;
 const sameRoute=ends.every(side=>sameEndpoint(a,b,side));
 const sameTitle=/→|↔|\s[–—-]\s/.test(a.title||'')&&key(a.title)===key(b.title);
 const [mode,operator,service]=values.map(([x,y])=>!!x&&x===y&&x!=='other');
 if(sameRoute&&mode&&operator&&service)return 'exact';
 return sameRoute||(operator&&service)||sameTitle?'possible':null;
}

export function groupStoredTransportCards(rows){
 return groupJourneyTickets(rows,row=>row.trip_id+'|'+(row.transport_journey_id||row.id))
  .map(({tickets})=>({journey:tickets.find(row=>!row.transport_journey_id)||tickets[0],tickets}));
}

export function transportCandidates(ticket,rows){
 return groupStoredTransportCards(rows).flatMap(({journey,tickets})=>{
  if(journey.transport_journey_id||!active(journey)||tickets.some(row=>row.id===ticket.id))return [];
  const match=transportMatch(ticket,journey);
  return match?[{journey,match}]:[];
 }).sort((a,b)=>Number(b.match==='exact')-Number(a.match==='exact'));
}

export function transportTicketId(tripId,documentId){
 return stableJourneyTicketId([tripId,documentId,'local_transport']);
}

export function canonicalPlanningTransports(items){
 const roots=new Set(items.filter(item=>item.transportTicket&&!item.transportJourneyId).map(item=>item.tripId+'|'+item.sourceId));
 return groupJourneyTickets(items,item=>{
  if(!item.transportTicket)return null;
  const key=item.tripId+'|'+(item.transportJourneyId||item.sourceId);
  return roots.has(key)?key:null;
 }).map(({tickets})=>{
  if(tickets.length===1)return tickets[0];
  const root=tickets.find(ticket=>!ticket.transportJourneyId);
  const journey=root.isCancelled||root.status==='cancelled'?
   tickets.find(ticket=>!ticket.isCancelled&&ticket.status!=='cancelled')||root:root;
  const documents=tickets.flatMap(ticket=>ticket.documents||[]);
  return {...journey,relatedKeys:tickets.map(ticket=>ticket.key),documents};
 });
}

export function canonicalPlanningJourneys(items,{requireArrival=true}={}){
 return canonicalPlanningTransports(canonicalPlanningFlights(items,{requireArrival}));
}

const labels = ['add','group','addExisting','newJourney','import','tickets','passengers','ticket','seat','reference',
 'included','confirm','cancel','saved','changed','journey','choices','duplicate','booking','transport','samePrice',
 'reopen','includedCard','newTicket','ownPrice','edit','remove','open','separate','separateConfirm','separated','incompatible'];
const messages = {
 ca:['Afegeix un bitllet','Agrupa bitllets','Afegir bitllet al trajecte existent','Crear un trajecte nou','Importa un bitllet','Passatgers i bitllets','Passatgers','Bitllet','Seient','Localitzador','El preu del bitllet ja està inclòs en la reserva principal','Confirma l’agrupació','Cancel·la','Bitllets agrupats.','El trajecte ha canviat. Torna’l a obrir i revisa els bitllets.','Trajecte compartit','Tria el trajecte','Aquest document ja té un bitllet associat.','Reserva','Transport','Mantén el preu de cada bitllet si s’han pagat per separat.','Obre el bitllet existent','Inclòs en la reserva principal','Nou bitllet','Preu propi','Edita','Retira','Obre el transport','Separa el bitllet','Vols tornar a mostrar aquest bitllet com un trajecte propi?','Bitllet separat.','El nou horari o servei és incompatible amb algun bitllet vinculat. Surt de l’edició, obre «Passatgers i bitllets» i separa els bitllets afectats abans de tornar-ho a provar.'],
 es:['Añade un billete','Agrupa billetes','Añadir billete al trayecto existente','Crear un trayecto nuevo','Importa un billete','Pasajeros y billetes','Pasajeros','Billete','Asiento','Localizador','El precio del billete ya está incluido en la reserva principal','Confirma la agrupación','Cancelar','Billetes agrupados.','El trayecto ha cambiado. Ábrelo de nuevo y revisa los billetes.','Trayecto compartido','Elige el trayecto','Este documento ya tiene un billete asociado.','Reserva','Transporte','Conserva el precio de cada billete si se pagaron por separado.','Abre el billete existente','Incluido en la reserva principal','Nuevo billete','Precio propio','Editar','Retirar','Abrir el transporte','Separar el billete','¿Quieres volver a mostrar este billete como un trayecto propio?','Billete separado.','El nuevo horario o servicio es incompatible con algún billete vinculado. Sal de la edición, abre «Pasajeros y billetes» y separa los billetes afectados antes de volver a intentarlo.'],
 en:['Add a ticket','Group tickets','Add ticket to the existing journey','Create a new journey','Import a ticket','Passengers and tickets','Passengers','Ticket','Seat','Booking reference','The main booking already covers this ticket','Confirm grouping','Cancel','Tickets grouped.','The journey has changed. Reopen it and review the tickets.','Shared journey','Choose a journey','This document already has a ticket linked to it.','Booking','Transport','Keep each ticket price if the tickets were paid for separately.','Open existing ticket','Included in the main booking','New ticket','Individual price','Edit','Remove','Open transport','Separate ticket','Show this ticket as its own journey again?','Ticket separated.','The new time or service conflicts with a linked ticket. Close the editor, open “Passengers and tickets” and separate the affected tickets before trying again.'],
 fr:['Ajouter un billet','Regrouper les billets','Ajouter le billet au trajet existant','Créer un nouveau trajet','Importer un billet','Passagers et billets','Passagers','Billet','Siège','Référence de réservation','Le prix du billet est déjà inclus dans la réservation principale','Confirmer le regroupement','Annuler','Billets regroupés.','Le trajet a changé. Rouvrez-le et vérifiez les billets.','Trajet partagé','Choisissez un trajet','Un billet est déjà associé à ce document.','Réservation','Transport','Conservez le prix de chaque billet s’ils ont été payés séparément.','Ouvrir le billet existant','Inclus dans la réservation principale','Nouveau billet','Prix individuel','Modifier','Retirer','Ouvrir le trajet','Séparer le billet','Afficher de nouveau ce billet comme un trajet distinct ?','Billet séparé.','Le nouvel horaire ou service est incompatible avec un billet associé. Quittez la modification, ouvrez « Passagers et billets » et séparez les billets concernés avant de réessayer.'],
 it:['Aggiungi un biglietto','Raggruppa i biglietti','Aggiungi il biglietto al tragitto esistente','Crea un nuovo tragitto','Importa un biglietto','Passeggeri e biglietti','Passeggeri','Biglietto','Posto','Codice di prenotazione','Il prezzo del biglietto è già incluso nella prenotazione principale','Conferma il raggruppamento','Annulla','Biglietti raggruppati.','Il tragitto è cambiato. Riaprilo e controlla i biglietti.','Tragitto condiviso','Scegli il tragitto','Questo documento è già associato a un biglietto.','Prenotazione','Trasporto','Mantieni il prezzo di ogni biglietto se sono stati pagati separatamente.','Apri il biglietto esistente','Incluso nella prenotazione principale','Nuovo biglietto','Prezzo individuale','Modifica','Rimuovi','Apri il tragitto','Separa il biglietto','Vuoi mostrare di nuovo questo biglietto come un tragitto distinto?','Biglietto separato.','Il nuovo orario o servizio è incompatibile con un biglietto associato. Esci dalla modifica, apri «Passeggeri e biglietti» e separa i biglietti interessati prima di riprovare.'],
};
export function transportJourneyCopy(language){
 const strings=messages[language]||messages.ca;
 return Object.fromEntries(labels.map((label,index)=>[label,strings[index]]));
}

// A second upload has a new document ID. A journey alone does not identify a ticket.
export function existingPassengerTicket(draft,rows){
 const passengers=key(draft.transport_passengers),seats=key(draft.transport_seat);
 if(!passengers||!seats)return null;
 const matches=rows.filter(row=>transportMatch(draft,row)==='exact'&&
  key(row.transport_passengers)===passengers&&key(row.transport_seat)===seats);
 return matches.length===1?matches[0]:null;
}
