export {LiveBriefEditor,blockFor} from './live-trip-brief.mjs';
import {prepareBriefPatch, applyBriefPatch, readBrief, resolveBriefDecision} from './trip-brief.mjs';
import {fieldCommand, formCommand, validateFamilies} from './live-trip-brief.mjs';

export const builderModes = {
  inspire: {title:'✨ Inspira’m', description:'No sé on anar. Ajuda’m a trobar el viatge.', prompt:'Quin viatge et ve de gust? No cal que sàpigues la destinació.'},
  destination: {title:'📍 Ja sé on vull anar', description:'Tinc destinació. Ajuda’m a construir-lo.', prompt:'On t’agradaria anar i què hi voldries fer?'},
  idea: {title:'🧭 Tinc una idea', description:'Sé més o menys què vull. Ajuda’m a donar-li forma.', prompt:'Explica’ns la idea que tens al cap.'},
};
export function briefKnownFacts(row) {
  const facts=[];
  for (const field of ['destination','dates','origin']) {
    const resolved=resolveBriefDecision(row.document,field);
    const d=resolved?.decision;
    if (!d || d.knowledge!=='known' || resolved.requiresConfirmation) continue;
    if ((field==='destination'||field==='origin') && d.value.places?.length) facts.push(d.value.places.join(' + '));
    if (field==='dates') facts.push(d.value.mode==='exact'?`${d.value.start} – ${d.value.end}`:`${d.value.earliest} – ${d.value.latest} (marge)`);
  }
  return facts;
}
export function briefLabel(row) {return briefKnownFacts(row).join(' · ')||'Viatge en preparació'}
export function briefNotes(row) {return resolveBriefDecision(row.document,'notes')}
export async function listOpenBriefs(client,owner,current=()=>true) {
  const rows=[];
  for(let offset=0;;offset+=100){
    const {data,error}=await client.from('trip_briefs').select('*').eq('owner_id',owner).is('trip_id',null).order('updated_at',{ascending:false}).order('id',{ascending:true}).range(offset,offset+99);
    if(error)throw error;if(!current())return [];
    rows.push(...(data||[]).filter(row=>row.owner_id===owner&&row.trip_id===null&&row.schema_version===1));
    if((data||[]).length<100)break;
  }
  return rows.sort((a,b)=>b.updated_at.localeCompare(a.updated_at)||a.id.localeCompare(b.id));
}
export async function loadOwnedBrief(client,owner,id) {
  const row=await readBrief(client,id);
  if(!row||row.owner_id!==owner||row.schema_version!==1){const error=new Error('Aquest esborrany ja no està disponible.');error.code='BRIEF_UNAVAILABLE';throw error}
  return row;
}
export function notesPatch(row,text,confirmHard=false,strength) {
  const previous=briefNotes(row),id=previous?.id||`notes_${crypto.randomUUID().replaceAll('-','')}`;
  if(text.length>2000)throw new Error('El text pot tenir com a màxim 2.000 caràcters.');
  if(previous?.decision.strength==='hard'&&!confirmHard)throw new Error('Cal confirmar el canvi de les notes protegides.');
  return prepareBriefPatch({briefId:row.id,expectedRevision:row.revision,
    set:text.trim()?{decisions:{[id]:{field:'notes',scope:'global',knowledge:'known',origin:'explicit_user',strength:strength||previous?.decision.strength||'preference',value:text}}}:{},
    remove:!text.trim()&&previous?{decisions:[id]}:{},
    confirmHard:previous?.decision.strength==='hard'?[id]:[]});
}
const entryKeys=[
  'back','start','inspire','inspireCopy','design','designCopy','organize','organizeCopy',
  'resume','refresh','loadingDrafts','emptyDrafts','draftsError','draft','updated','remove','created','openTrip','editDraft',
  'backToStart','wish','placeholder','examples','exampleRail','promptRail','exampleCoast','promptCoast',
  'when','from','to','days','budget','amount','currency','preferences','nature','culture','gastronomy','spa_relaxation',
  'advanced','save','saved','verifying','protected','invalid','advancedFirst','pending','verify','retry','reload','review',
  'leave','conflict','saveError','reviewHelp','reloadConfirm',
  'destinations','destinationHint','destinationPlaceholder','verifyDestinations','destinationRequired',
  'pieces','flights','accommodation','itinerary','activities','transport','food',
  'designNotes','designPlaceholder','hardNotes','designInvalid','placeError',
];
const entryTranslations={
 ca:[
  'Els meus viatges','Com vols començar?','Inspira’m','Ajuda’m a descobrir destinacions a partir del que em ve de gust.','Dissenya’m el viatge','Ja sé on vull anar. Ajuda’m a construir el meu viatge.','Organitza’m el viatge','Ja tinc el viatge preparat o el vull preparar pel meu compte. Ajuda’m a tenir-ho tot a mà i acompanya’m durant l’aventura.',
  'Reprèn un projecte de viatge','Actualitza','Carregant esborranys…','Encara no tens cap idea desada.','No s’han pogut carregar els esborranys.','Idea en esborrany','Actualitzat','Elimina esborrany','Viatge creat','Obre el viatge','Edita la idea',
  'Torna a les opcions','Quin viatge et ve de gust?','M’agradaria escapar-me uns dies i…','Prova una idea','Un cap de setmana en tren','Un cap de setmana en tren, amb bon menjar i un centre per passejar.','Natura a tocar del mar','Uns dies de natura i mar, amb caminades fàcils i temps per desconnectar.',
  'Quan?','Inici','Final','Durada en dies','Pressupost','Import','Moneda','Preferències','Natura','Cultura','Gastronomia','Relax',
  'Detalls del viatge','Desa l’esborrany','Esborrany desat.','Verificant el desament…','Confirmes el canvi de les preferències imprescindibles?','Revisa les dates, la durada, l’import i les preferències abans de desar.','Desa o descarta els canvis del bloc obert.','Hi ha un desament pendent de verificar.','Verifica l’operació pendent','Reintenta el mateix desament','Recarrega l’esborrany','Revisa els canvis',
  'Vols sortir sense desar els canvis?','L’esborrany s’ha actualitzat en un altre lloc. Revisa els canvis o recarrega’l.','No s’ha pogut desar l’esborrany.','Revisa els canvis i copia el text que vulguis conservar abans de recarregar.','Vols recarregar i descartar els canvis pendents?',
  'On vols anar?','Una destinació per línia. Si en tens més d’una, escriu-les en l’ordre del viatge.','Ex. Riga, Letònia','Verifica les destinacions','Indica almenys una destinació.',
  'Què vols preparar?','Vols','Allotjament','Itinerari','Activitats','Transport','Gastronomia',
  'Preferències i imprescindibles','Ex. Allotjament cèntric i vespre lliure per passejar.','Aquestes notes són imprescindibles','Revisa les destinacions, les dates, la durada i el pressupost abans de desar.','No s’ha pogut obrir la verificació de destinacions.',
 ],
 es:[
  'Mis viajes','¿Cómo quieres empezar?','Inspírame','Ayúdame a descubrir destinos a partir de lo que me apetece.','Diseña mi viaje','Ya sé adónde quiero ir. Ayúdame a construir mi viaje.','Organiza mi viaje','Ya tengo el viaje preparado o quiero prepararlo por mi cuenta. Ayúdame a tenerlo todo a mano y acompáñame durante la aventura.',
  'Retoma un proyecto de viaje','Actualizar','Cargando borradores…','Aún no tienes ideas guardadas.','No se han podido cargar los borradores.','Idea en borrador','Actualizado','Eliminar borrador','Viaje creado','Abrir viaje','Editar la idea',
  'Volver a las opciones','¿Qué viaje te apetece?','Me gustaría escaparme unos días y…','Prueba una idea','Un fin de semana en tren','Un fin de semana en tren, con buena comida y un centro por el que pasear.','Naturaleza junto al mar','Unos días de naturaleza y mar, con paseos fáciles y tiempo para desconectar.',
  '¿Cuándo?','Inicio','Fin','Duración en días','Presupuesto','Importe','Moneda','Preferencias','Naturaleza','Cultura','Gastronomía','Relax',
  'Detalles del viaje','Guardar borrador','Borrador guardado.','Verificando el guardado…','¿Confirmas el cambio de las preferencias imprescindibles?','Revisa las fechas, la duración, el importe y las preferencias antes de guardar.','Guarda o descarta los cambios del bloque abierto.','Hay un guardado pendiente de verificar.','Verifica la operación pendiente','Reintenta el mismo guardado','Recargar borrador','Revisar los cambios',
  '¿Quieres salir sin guardar los cambios?','El borrador se ha actualizado en otro lugar. Revisa los cambios o recárgalo.','No se ha podido guardar el borrador.','Revisa los cambios y copia el texto que quieras conservar antes de recargar.','¿Quieres recargar y descartar los cambios pendientes?',
  '¿Adónde quieres ir?','Un destino por línea. Si tienes varios, escríbelos en el orden del viaje.','P. ej. Riga, Letonia','Verifica los destinos','Indica al menos un destino.',
  '¿Qué quieres preparar?','Vuelos','Alojamiento','Itinerario','Actividades','Transporte','Gastronomía',
  'Preferencias e imprescindibles','P. ej. Alojamiento céntrico y una tarde libre para pasear.','Estas notas son imprescindibles','Revisa los destinos, las fechas, la duración y el presupuesto antes de guardar.','No se ha podido abrir la verificación de destinos.',
 ],
 en:[
  'My trips','How would you like to start?','Inspire me','Help me discover destinations based on what I feel like doing.','Design my trip','I know where I want to go. Help me build my trip.','Organize my trip','I already have a trip planned or want to plan it myself. Help me keep everything to hand and support me along the way.',
  'Resume a trip project','Refresh','Loading drafts…','You have no saved ideas yet.','Could not load drafts.','Draft idea','Updated','Delete draft','Trip created','Open trip','Edit idea',
  'Back to options','What kind of trip sounds good?','I’d love to get away for a few days and…','Try an idea','A weekend by train','A weekend by train, with good food and a town centre I can explore on foot.','Nature by the sea','A few days of nature and coast, with easy walks and time to unwind.',
  'When?','Start','End','Duration in days','Budget','Amount','Currency','Preferences','Nature','Culture','Food','Relaxation',
  'Trip details','Save draft','Draft saved.','Checking the save…','Confirm changes to your must-have preferences?','Check the dates, duration, amount and preferences before saving.','Save or discard your changes in the open section.','A save still needs to be verified.','Verify the pending operation','Retry the same save','Reload draft','Review changes',
  'Leave without saving your changes?','The draft was updated elsewhere. Review your changes or reload the draft.','Could not save the draft.','Review your changes and copy any text you want to keep before reloading.','Reload and discard unsaved changes?',
  'Where do you want to go?','One destination per line. If you have several, enter them in trip order.','E.g. Riga, Latvia','Verify destinations','Enter at least one destination.',
  'What would you like to plan?','Flights','Accommodation','Itinerary','Activities','Transport','Food',
  'Preferences and must-haves','E.g. A central hotel and a free evening for a walk.','These notes are must-haves','Check the destinations, dates, duration and budget before saving.','Could not open destination verification.',
 ],
 fr:[
  'Mes voyages','Comment voulez-vous commencer ?','Inspirez-moi','Aidez-moi à trouver des destinations qui correspondent à mes envies.','Concevez mon voyage','Je sais où je veux aller. Aidez-moi à construire mon voyage.','Organisez mon voyage','Mon voyage est déjà prêt ou je veux le préparer moi-même. Aidez-moi à tout garder à portée de main et accompagnez-moi pendant le voyage.',
  'Reprendre un projet de voyage','Actualiser','Chargement des brouillons…','Vous n’avez pas encore d’idée enregistrée.','Impossible de charger les brouillons.','Idée en brouillon','Mis à jour','Supprimer le brouillon','Voyage créé','Ouvrir le voyage','Modifier l’idée',
  'Retour aux options','Quel voyage vous fait envie ?','J’aimerais m’évader quelques jours et…','Essayez une idée','Un week-end en train','Un week-end en train, avec de bonnes adresses et un centre-ville à parcourir à pied.','La nature au bord de la mer','Quelques jours de nature en bord de mer, avec des balades faciles et du temps pour se détendre.',
  'Quand ?','Début','Fin','Durée en jours','Budget','Montant','Devise','Préférences','Nature','Culture','Gastronomie','Détente',
  'Détails du voyage','Enregistrer le brouillon','Brouillon enregistré.','Vérification de l’enregistrement…','Confirmez-vous la modification des préférences indispensables ?','Vérifiez les dates, la durée, le montant et les préférences avant d’enregistrer.','Enregistrez ou annulez les changements de la section ouverte.','Un enregistrement reste à vérifier.','Vérifier l’opération en attente','Réessayer le même enregistrement','Recharger le brouillon','Revoir les changements',
  'Quitter sans enregistrer vos modifications ?','Le brouillon a été mis à jour ailleurs. Vérifiez vos modifications ou rechargez le brouillon.','Impossible d’enregistrer le brouillon.','Vérifiez vos modifications et copiez le texte à conserver avant de recharger.','Recharger et abandonner les modifications en cours ?',
  'Où voulez-vous aller ?','Une destination par ligne, dans l’ordre du voyage.','Ex. Riga, Lettonie','Vérifier les destinations','Indiquez au moins une destination.',
  'Que voulez-vous préparer ?','Vols','Hébergement','Itinéraire','Activités','Transport','Gastronomie',
  'Préférences et indispensables','Ex. Un hôtel central et une soirée libre pour se promener.','Ces notes sont indispensables','Vérifiez les destinations, les dates, la durée et le budget avant d’enregistrer.','Impossible d’ouvrir la vérification des destinations.',
 ],
 it:[
  'I miei viaggi','Come vuoi iniziare?','Ispirami','Aiutami a scoprire destinazioni a partire da quello che mi va di fare.','Progetta il mio viaggio','So già dove voglio andare. Aiutami a costruire il mio viaggio.','Organizza il mio viaggio','Ho già preparato il viaggio o voglio organizzarlo da me. Aiutami a tenere tutto a portata di mano e accompagnami durante il viaggio.',
  'Riprendi un progetto di viaggio','Aggiorna','Caricamento delle bozze…','Non hai ancora idee salvate.','Impossibile caricare le bozze.','Idea in bozza','Aggiornato','Elimina bozza','Viaggio creato','Apri il viaggio','Modifica l’idea',
  'Torna alle opzioni','Che viaggio ti piacerebbe fare?','Vorrei staccare per qualche giorno e…','Prova un’idea','Un fine settimana in treno','Un fine settimana in treno, con buon cibo e un centro da esplorare a piedi.','Natura vicino al mare','Qualche giorno di natura e mare, con passeggiate facili e tempo per rilassarmi.',
  'Quando?','Inizio','Fine','Durata in giorni','Budget','Importo','Valuta','Preferenze','Natura','Cultura','Gastronomia','Relax',
  'Dettagli del viaggio','Salva bozza','Bozza salvata.','Verifica del salvataggio…','Confermi la modifica delle preferenze indispensabili?','Controlla date, durata, importo e preferenze prima di salvare.','Salva o annulla le modifiche della sezione aperta.','C’è un salvataggio da verificare.','Verifica l’operazione in sospeso','Riprova lo stesso salvataggio','Ricarica la bozza','Rivedi le modifiche',
  'Uscire senza salvare le modifiche?','La bozza è stata aggiornata altrove. Rivedi le modifiche o ricarica la bozza.','Impossibile salvare la bozza.','Rivedi le modifiche e copia il testo da conservare prima di ricaricare.','Ricaricare e annullare le modifiche in sospeso?',
  'Dove vuoi andare?','Una destinazione per riga, nell’ordine del viaggio.','Es. Riga, Lettonia','Verifica le destinazioni','Indica almeno una destinazione.',
  'Cosa vuoi preparare?','Voli','Alloggio','Itinerario','Attività','Trasporto','Gastronomia',
  'Preferenze e requisiti essenziali','Es. Un hotel in centro e una serata libera per passeggiare.','Queste note sono imprescindibili','Controlla destinazioni, date, durata e budget prima di salvare.','Impossibile aprire la verifica delle destinazioni.',
 ],
};
export function builderEntryCopy(language) {
  const copy=entryTranslations[language]||entryTranslations.ca;
  return Object.fromEntries(entryKeys.map((key,index)=>[key,copy[index]]));
}

const inspirationInterests=['nature','culture','gastronomy','spa_relaxation'];
function explicitValue(row,field) {
  const resolved=resolveBriefDecision(row.document,field);
  return !resolved?.requiresConfirmation&&resolved?.decision.knowledge==='known'?resolved.decision.value:null;
}
export function inspirationDraft(row) {
  const dates=explicitValue(row,'dates'),duration=explicitValue(row,'duration'),budget=explicitValue(row,'budget');
  return {
    start:dates?.start||dates?.earliest||'',end:dates?.end||dates?.latest||'',
    days:duration?.unit==='days'&&duration.min===duration.max?String(duration.min):'',
    amount:budget?.amount==null?'':String(budget.amount),currency:budget?.amount==null?'':budget.currency,
    interests:inspirationInterests.filter(key=>explicitValue(row,'interest.'+key)===true),
  };
}
export function inspirationInterestsEditable(row) {
  return !Object.values(row.document.decisions).some(decision=>decision.field==='interests');
}
const planningFocus='custom.planning_focus';
const planningPieces=['flights','accommodation','itinerary','activities','transport','food'];
export function designDraft(row) {
  const stored=(explicitValue(row,planningFocus)||'').split(',');
  return {...inspirationDraft(row),places:explicitValue(row,'destination')?.places?.join('\n')||'',
    pieces:planningPieces.filter(piece=>stored.includes(piece)),hardNotes:briefNotes(row)?.decision.strength==='hard'};
}
export function designPatch(row,input) {return compactBuilderPatch(row,input,true);}
export function inspirationPatch(row,{text,draft}) {
  return compactBuilderPatch(row,{text,draft},false);
}
function compactBuilderPatch(row,{text,draft},design) {
  const old=design?designDraft(row):inspirationDraft(row),commands=[];
  const oldText=briefNotes(row)?.decision.value||'';
  if(design){
    const destinations=value=>value.split('\n').map(place=>place.trim()).filter(Boolean);
    const places=destinations(draft.places);
    if(places.length>30||places.some(place=>[...place].length>120)||new Set(places.map(place=>place.toLocaleLowerCase())).size!==places.length)
      throw Error('Invalid destinations');
    if(places.join('\n')!==old.places)commands.push(places.length?fieldCommand(row,'destination',{value:{mode:'known',places}}):
      fieldCommand(row,'destination',{remove:true}));
    const pieces=planningPieces.filter(piece=>draft.pieces.includes(piece));
    if(pieces.join(',')!==old.pieces.join(','))commands.push(pieces.length?fieldCommand(row,planningFocus,{value:pieces.join(',')}):
      fieldCommand(row,planningFocus,{remove:true}));
  }
  if(text!==oldText||design&&text.trim()&&draft.hardNotes!==old.hardNotes){
    const strength=design?(draft.hardNotes?'hard':old.hardNotes?'preference':undefined):undefined;
    commands.push(notesPatch(row,text,true,strength));
  }
  if(draft.start!==old.start||draft.end!==old.end) {
    const dates=explicitValue(row,'dates');
    commands.push(draft.start||draft.end?formCommand(row,'dates',{start:draft.start,end:draft.end,mode:dates?.mode||'exact'}):
      fieldCommand(row,'dates',{remove:true}));
  }
  if(draft.days!==old.days) {
    const days=Number(draft.days);
    if(draft.days&&(!Number.isInteger(days)||days<1||days>730))throw Error('Indica una durada d’entre 1 i 730 dies.');
    commands.push(draft.days?fieldCommand(row,'duration',{value:{unit:'days',min:days,max:days}}):
      fieldCommand(row,'duration',{remove:true}));
  }
  if(draft.amount!==old.amount||draft.currency!==old.currency) {
    const budget=explicitValue(row,'budget');
    commands.push(draft.amount?formCommand(row,'budget',{
      mode:budget?.amount==null?'target':budget.mode,amount:draft.amount,currency:draft.currency,stretch:budget?.stretch??'',
    }):fieldCommand(row,'budget',{remove:true}));
  }
  if(!design&&inspirationInterestsEditable(row))for(const key of inspirationInterests){
    const checked=draft.interests.includes(key);
    if(checked!==old.interests.includes(key))commands.push(fieldCommand(row,'interest.'+key,checked?{value:true}:{remove:true}));
  }
  const decisions={},remove=[],confirmHard=[];
  for(const command of commands.filter(Boolean)){
    Object.assign(decisions,command.p_set.decisions);
    remove.push(...(command.p_remove.decisions||[]));confirmHard.push(...command.p_confirm_hard);
  }
  if(!Object.keys(decisions).length&&!remove.length)return null;
  const candidate=structuredClone(row.document);
  Object.assign(candidate.decisions,decisions);
  for(const id of remove)delete candidate.decisions[id];
  validateFamilies(candidate);
  return prepareBriefPatch({briefId:row.id,expectedRevision:row.revision,set:{decisions},remove:{decisions:remove},confirmHard});
}

export function withBriefTimeout(promise,ms=30000){
  let timer;return Promise.race([promise,new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error('La resposta triga massa. Reintenta la mateixa operació.')),ms)})]).finally(()=>clearTimeout(timer));
}
// Only identifiers, mode and a pending immutable TB-01 command live in tab storage.
// Persist before sending so refresh/lost responses reuse the original operation ID.
export class BuilderSession {
  constructor(client,owner,storage){
    this.client=client;this.owner=owner;this.storage=storage;this.key=`freya-builder-v1:${owner}`;
    const stored=storage.getItem(this.key);
    try{this.state=JSON.parse(stored)||{}}catch{throw new Error('No es pot llegir l’operació local pendent. No s’ha iniciat cap esborrany nou.')}
    if(typeof this.state!=='object'||Array.isArray(this.state))throw new Error('Estat local del Builder no vàlid.');
  }
  persist(){this.storage.setItem(this.key,JSON.stringify(this.state))}
  route(id,mode='resume'){this.state.route={id,mode};this.persist()}
  clearRoute(){delete this.state.route;this.persist()}
  prepareStart(mode){
    if(!builderModes[mode])throw new Error('Mode desconegut.');
    if(this.state.pending)throw new Error('Verifica primer l’operació pendent abans de començar un altre viatge.');
    this.state.pending={kind:'create',mode,command:prepareBriefPatch()};this.persist();return this.state.pending;
  }
  prepareSave(row,text,confirmed){
    if(this.state.pending)throw new Error('Hi ha un desament pendent de verificar.');
    this.state.pending={kind:'notes',mode:this.state.route?.mode||'resume',command:notesPatch(row,text,confirmed)};this.persist();
  }
  prepareCommand(row,command){
    if(this.state.pending)throw new Error('Hi ha un desament pendent de verificar.');
    if(row.owner_id!==this.owner||command.p_brief_id!==row.id||command.p_expected_revision!==row.revision)throw new Error('La sessió o revisió ha canviat.');
    this.state.pending={kind:'structured',mode:this.state.route?.mode||'resume',command:structuredClone(command)};this.persist();
  }
  async execute(){
    const pending=this.state.pending;if(!pending)throw new Error('No hi ha cap operació pendent.');
    this.persist(); // Fail closed if the pending identity cannot survive refresh.
    const result=await withBriefTimeout(applyBriefPatch(this.client,pending.command));
    const row=result.brief;
    if(row?.owner_id!==this.owner||row.schema_version!==1)throw new Error('Resposta del resum del viatge no vàlida.');
    const next={...this.state,route:{id:row.id,mode:pending.mode}};delete next.pending;
    this.storage.setItem(this.key,JSON.stringify(next));this.state=next;return row;
  }
  discardRejected(){delete this.state.pending;this.persist()}
}
