import {usualCurrencyForLocale} from './trip-currency.mjs';

const languages=['ca','es','en','fr','it'];
const words={
 account:'El meu compte|Mi cuenta|My account|Mon compte|Il mio account',
 close:'Tanca|Cerrar|Close|Fermer|Chiudi',
 profile:'Perfil i preferències|Perfil y preferencias|Profile and preferences|Profil et préférences|Profilo e preferenze',
 first:'Nom|Nombre|First name|Prénom|Nome',last:'Cognoms|Apellidos|Last name|Nom de famille|Cognome',
 portrait:'Foto de perfil|Foto de perfil|Profile photo|Photo de profil|Foto del profilo',
 remove:'Elimina la foto|Eliminar foto|Remove photo|Supprimer la photo|Elimina foto',
 language:'Idioma|Idioma|Language|Langue|Lingua',
 currency:'Moneda habitual|Moneda habitual|Usual currency|Devise habituelle|Valuta abituale',
 units:'Unitats meteorològiques|Unidades meteorológicas|Weather units|Unités météo|Unità meteo',
 alerts:'Avisos de pagaments al tauler|Avisos de pagos en el panel|Dashboard payment alerts|Alertes de paiement sur le tableau de bord|Avvisi di pagamento nel pannello',
 push:'Les notificacions del dispositiu es gestionen a cada viatge.|Las notificaciones del dispositivo se gestionan en cada viaje.|Manage device notifications in each trip.|Gérez les notifications de l’appareil dans chaque voyage.|Gestisci le notifiche del dispositivo in ogni viaggio.',
 access:'Accés i seguretat|Acceso y seguridad|Sign-in and security|Accès et sécurité|Accesso e sicurezza',
 email:'Correu electrònic|Correo electrónico|Email|Adresse e-mail|E-mail',
 verify:'Revisa el correu per confirmar el canvi.|Revisa el correo para confirmar el cambio.|Check your email to confirm the change.|Consultez vos e-mails pour confirmer la modification.|Controlla la posta per confermare la modifica.',
 password:'Nova contrasenya|Nueva contraseña|New password|Nouveau mot de passe|Nuova password',
 repeat:'Repeteix la contrasenya|Repite la contraseña|Repeat password|Répétez le mot de passe|Ripeti la password',
 mismatch:'Les contrasenyes no coincideixen.|Las contraseñas no coinciden.|Passwords do not match.|Les mots de passe diffèrent.|Le password non coincidono.',
 logout:'Tanca la sessió|Cerrar sesión|Sign out|Se déconnecter|Esci',
 save:'Desa|Guardar|Save|Enregistrer|Salva',saved:'Desat|Guardado|Saved|Enregistré|Salvato',
 failed:'No s’ha pogut desar. Revisa les dades i la connexió.|No se ha podido guardar. Revisa los datos y la conexión.|Could not save. Check the details and connection.|Échec de l’enregistrement. Vérifiez les données et la connexion.|Salvataggio non riuscito. Controlla dati e connessione.',
 unavailable:'Foto no disponible|Foto no disponible|Photo unavailable|Photo indisponible|Foto non disponibile',
 offline:'Connecta’t per editar el perfil.|Conéctate para editar el perfil.|Connect to edit your profile.|Connectez-vous pour modifier le profil.|Connettiti per modificare il profilo.',
 wallet:'La meva documentació de viatge|Mis documentos de viaje|My travel documents|Mes documents de voyage|I miei documenti di viaggio',
 preview:'Vista prèvia privada i opcional. Encara no es poden afegir documents ni còpies.|Vista previa privada y opcional. Aún no se pueden añadir documentos ni copias.|Optional private preview. Documents and copies cannot be added yet.|Aperçu privé facultatif. L’ajout de documents et de copies est indisponible.|Anteprima privata facoltativa. Non è ancora possibile aggiungere documenti o copie.',
 identity:'DNI|DNI|National ID|Carte d’identité|Carta d’identità',
 passport:'Passaport|Pasaporte|Passport|Passeport|Passaporto',
 licence:'Permís de conduir nacional|Permiso de conducir nacional|Domestic driving licence|Permis de conduire national|Patente nazionale',
 international:'Permís internacional|Permiso internacional|International driving permit|Permis international|Patente internazionale',
 health:'Targetes i documents sanitaris|Tarjetas y documentos sanitarios|Health cards and documents|Cartes et documents de santé|Tessere e documenti sanitari',
 loyalty:'Fidelització · vols, hotels i serveis|Fidelización · vuelos, hoteles y servicios|Loyalty · flights, hotels and services|Fidélité · vols, hôtels et services|Fedeltà · voli, hotel e servizi',
 example:'Exemple fictici · caduca el|Ejemplo ficticio · caduca el|Sample only · expires on|Exemple fictif · expire le|Esempio fittizio · scade il',
 before:'Caduca abans del viatge|Caduca antes del viaje|Expires before departure|Expire avant le départ|Scade prima del viaggio',
 during:'Caduca durant el viatge|Caduca durante el viaje|Expires during the trip|Expire pendant le voyage|Scade durante il viaggio',
 after:'Caduca després del viatge|Caduca después del viaje|Expires after the trip|Expire après le voyage|Scade dopo il viaggio',
 unknown:'Dates incompletes|Fechas incompletas|Missing dates|Dates incomplètes|Date incomplete',
 dates:'Només es comparen dates. Consulta els requisits oficials d’entrada.|Solo se comparan fechas. Consulta los requisitos oficiales de entrada.|Dates only. Check official entry requirements.|Comparaison de dates uniquement. Consultez les conditions officielles d’entrée.|Solo confronto delle date. Consulta i requisiti ufficiali di ingresso.',
 future:'Previst · privacitat, exportació, baixa i suport|Previsto · privacidad, exportación, baja y soporte|Planned · privacy, export, account deletion and support|À venir · confidentialité, exportation, suppression et assistance|In programma · privacy, esportazione, eliminazione e assistenza'
};
export const accountCopy=lang=>Object.fromEntries(Object.entries(words).map(([k,v])=>[k,v.split('|')[Math.max(0,languages.indexOf(lang))]]));

// Schema preview only. No document inputs, serialization or network adapter.
export const walletTypes={
 identity:['country','issuer'],passport:['country','nationality'],licence:['country','classes'],
 international:['convention','nationalLicence'],health:['issuer','coverage'],loyalty:['provider','programme','tier']
};
export const walletFields=['id','type','number','issued','expires','copies'];
export function expiryStatus(expires,start,end){
 for(const d of [expires,start,end]){
  if(typeof d!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(d)||!Number.isFinite(Date.parse(d))||new Date(d).toISOString().slice(0,10)!==d)return 'unknown';
 }
 return start>end?'unknown':expires<start?'before':expires<=end?'during':'after';
}

async function portrait(file){
 if(!file || file.size>8*1024*1024 || !['image/png','image/jpeg','image/webp'].includes(file.type))throw Error();
 const image=await createImageBitmap(file);
 try{
  const side=Math.min(image.width,image.height);
  const c=document.createElement('canvas');
  c.width=c.height=192;
  c.getContext('2d').drawImage(image,(image.width-side)/2,(image.height-side)/2,side,side,0,0,192,192);
  return c.toDataURL('image/jpeg',.84).split(',')[1];
 }finally{image.close()}
}

export function mountAccount(root,{db,user,lang,current,offline,close,logout,apply,currencies,redirect}){
 const t=accountCopy(lang),owner=user.id,p=user.user_metadata?.vola||{};
 root.lang=lang;
 root.innerHTML=`<header><h2 id="accountTitle">${t.account}</h2><button type="button" class="ghost" data-close>${t.close} ×</button></header>
 <section class="card"><h3>👤 ${t.profile}</h3>
 <div data-photo><img hidden alt="" width="68" height="68"><small>${t.portrait}</small>
 <label hidden>${t.portrait}<input type="file" accept="image/jpeg,image/png,image/webp"></label>
 <button hidden class="ghost" data-remove>${t.remove}</button></div>
 <form data-profile><label>${t.first}<input name="first" autocomplete="given-name" maxlength="70"></label>
 <label>${t.last}<input name="last" autocomplete="family-name" maxlength="100"></label>
 <label>${t.language}<select name="lang"><option value="ca">Català</option><option value="es">Español</option><option value="en">English</option><option value="fr">Français</option><option value="it">Italiano</option></select></label>
 <label>${t.currency}<select name="currency" required>${currencies}</select></label>
 <label>${t.units}<select name="units"><option value="metric">°C · km/h</option><option value="imperial">°F · mph</option></select></label>
 <label class="account-check"><input type="checkbox" name="alerts"> ${t.alerts}</label><small>${t.push}</small>
 <button>${t.save}</button></form></section>
 <details class="card"><summary>🔐 ${t.access}</summary>
 <form data-email><label>${t.email}<input type="email" name="email" required autocomplete="email"></label><button>${t.save}</button></form>
 <form data-password><label>${t.password}<input type="password" name="secret" required minlength="6" autocomplete="new-password"></label>
 <label>${t.repeat}<input type="password" name="repeat" required minlength="6" autocomplete="new-password"></label><button>${t.save}</button></form></details>
 <details class="card" data-wallet><summary>🪪 ${t.wallet}</summary><p>${t.preview}</p>
 <ul>${Object.keys(walletTypes).map(k=>'<li>'+t[k]+'</li>').join('')}</ul>
 <p>${t.passport} · •••• 0000<br>${t.example} 15/07/2030</p>
 <select aria-label="${t.example}" data-sample>
 <option value="06">10/06/2030 – 20/06/2030</option>
 <option value="07" selected>10/07/2030 – 20/07/2030</option>
 <option value="08">10/08/2030 – 20/08/2030</option>
 </select><p data-expiry aria-live="polite"></p><small>${t.dates}</small></details>
 <p class="muted">${t.future}</p><button class="secondary" data-logout>${t.logout}</button>
 <div role="status" aria-live="polite"></div>`;
 const find=selector=>root.querySelector(selector);
 const sample=find('[data-sample]');
 sample.onchange=()=>{
  const month='2030-'+sample.value;
  find('[data-expiry]').textContent=t[expiryStatus('2030-07-15',month+'-10',month+'-20')];
 };
 sample.onchange();
 const status=find('[role=status]'),form=find('[data-profile]'),fields=form.elements;
 fields.first.value=p.first||'';fields.last.value=p.last||'';
 fields.lang.value=lang;fields.units.value=p.units==='imperial'?'imperial':'metric';fields.alerts.checked=p.alerts!==false;
 const key='freya-currency-usual-v1:'+owner;
 let local;
 try{local=localStorage.getItem(key)}catch{}
 fields.currency.value=local||p.currency||usualCurrencyForLocale(navigator.language);
 find('[name=email]').value=user.email||'';
 find('[data-close]').onclick=close;
 find('[data-logout]').onclick=logout;
 const controls=root.querySelectorAll('form button,form input,form select,[data-photo] input,[data-remove]');
 function lock(busy){for(const node of controls)node.disabled=busy}
 if(offline()){lock(true);status.textContent=t.offline;return}
 let busy=false;
 async function save(action){
  if(busy||!current())return;
  if(offline()){status.textContent=t.offline;return}
  busy=true;lock(true);status.textContent='…';
  try{
   const result=await action();
   if(current())status.textContent=result||t.saved;
  }catch{if(current())status.textContent=t.failed}
  finally{busy=false;if(current())lock(false)}
 }
 async function update(attrs){
  const auth=await db.auth.getSession();
  if(!current()||auth.error||auth.data?.session?.user?.id!==owner)throw Error();
  const {data,error}=await db.auth.updateUser(attrs,{emailRedirectTo:redirect});
  if(error||data?.user?.id!==owner)throw Error();
  if(current()){user=data.user;apply(user)}
 }
 form.onsubmit=e=>{
  e.preventDefault();
  const vola={first:fields.first.value.trim(),last:fields.last.value.trim(),currency:fields.currency.value,
    units:fields.units.value,alerts:fields.alerts.checked};
  const language=fields.lang.value;
  save(async()=>{
   await update({data:{vola,language}});
   if(current())try{localStorage.setItem(key,vola.currency)}catch{}
   if(current()&&lang!==language){
    mountAccount(root,{db,user,lang:language,current,offline,close,logout,apply,currencies,redirect});
    find('[role=status]').textContent=accountCopy(language).saved;
   }
  });
 };
 find('[data-email]').onsubmit=e=>{
  e.preventDefault();const email=e.target.elements.email.value.trim();
  if(email!==user.email)save(async()=>{await update({email});return t.verify});
 };
 find('[data-password]').onsubmit=e=>{
  e.preventDefault();const f=e.target.elements,password=f.secret.value;
  if(password!==f.repeat.value){status.textContent=t.mismatch;return}
  e.target.reset();save(()=>update({password}));
 };
 const photo=find('[data-photo]'),input=photo.querySelector('input'),img=photo.querySelector('img'),remove=find('[data-remove]');
 const active=()=>current()&&root.contains(photo);
 function show(jpeg){
  if(!active())return;
  img.hidden=remove.hidden=!jpeg;
  if(jpeg)img.src='data:image/jpeg;base64,'+jpeg;else img.removeAttribute('src');
  photo.querySelector('small').hidden=true;photo.querySelector('label').hidden=false;
 }
 const table=()=>db.from('account_portraits');
 Promise.resolve(table().select('jpeg').eq('owner_id',owner).maybeSingle()).then(({data,error})=>{
  if(error)throw Error();
  show(data?.jpeg);
 }).catch(()=>{if(active())photo.querySelector('small').textContent=t.unavailable});
 input.onchange=()=>save(async()=>{
  const file=input.files[0];input.value='';
  const jpeg=await portrait(file);
  if(!active()||offline())return;
  const {error}=await table().upsert({owner_id:owner,jpeg});
  if(error)throw Error();
  show(jpeg);
 });
 remove.onclick=()=>save(async()=>{
  const {error}=await table().delete().eq('owner_id',owner);
  if(error)throw Error();
  show(null);
 });
}
