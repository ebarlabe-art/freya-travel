// ON-02: own Auth profile only; no trip tables, photos, wallet or local persistence.
const languages=['ca','es','en','fr','it'];
const words={
 first:['Nom','Nombre','First name','Prénom','Nome'],
 last:['Cognoms','Apellidos','Last name','Nom de famille','Cognome'],
 email:['Correu electrònic','Correo electrónico','Email','Adresse e-mail','E-mail'],
 password:['Nova contrasenya','Nueva contraseña','New password','Nouveau mot de passe','Nuova password'],
 repeat:['Repeteix la contrasenya','Repite la contraseña','Repeat password','Répétez le mot de passe','Ripeti la password'],
 save:['Desa','Guardar','Save','Enregistrer','Salva'],
 security:['Accés i seguretat','Acceso y seguridad','Sign-in and security','Accès et sécurité','Accesso e sicurezza'],
 saved:['Dades desades.','Datos guardados.','Details saved.','Données enregistrées.','Dati salvati.'],
 verify:['Sol·licitud enviada. Comprova si has de confirmar el canvi per correu.','Solicitud enviada. Comprueba si debes confirmar el cambio por correo.','Request submitted. Check whether email confirmation is required.','Demande envoyée. Vérifiez si une confirmation par e-mail est nécessaire.','Richiesta inviata. Verifica se è necessaria la conferma via e-mail.'],
 mismatch:['Les contrasenyes no coincideixen.','Las contraseñas no coinciden.','Passwords do not match.','Les mots de passe ne correspondent pas.','Le password non coincidono.'],
 failed:['No s’ha pogut verificar el canvi. Revisa la connexió i, si cal, inicia sessió de nou.','No se ha podido verificar el cambio. Revisa la conexión y, si es necesario, vuelve a iniciar sesión.','Could not verify the change. Check your connection and sign in again if needed.','Impossible de vérifier la modification. Vérifiez la connexion et reconnectez-vous si nécessaire.','Impossibile verificare la modifica. Controlla la connessione e accedi nuovamente se necessario.'],
 offline:['Connecta’t per editar el perfil.','Conéctate para editar el perfil.','Connect to edit your profile.','Connectez-vous pour modifier le profil.','Connettiti per modificare il profilo.'],
 loading:['Carregant…','Cargando…','Loading…','Chargement…','Caricamento…']
};
export const profileCopy=lang=>Object.fromEntries(Object.entries(words).map(([k,v])=>[k,v[Math.max(0,languages.indexOf(lang))]]));
export function namePatch(user,first,last){
 if(typeof first!=='string'||typeof last!=='string'||first.trim().length>70||last.trim().length>100||/[\p{Cc}\u202A-\u202E\u2066-\u2069]/u.test(first+last)||[first,last].some(v=>v.length&&!/\p{L}/u.test(v)))throw Error('invalid names');
 const existing=user.user_metadata?.vola;
 return {data:{vola:{...(existing&&typeof existing==='object'&&!Array.isArray(existing)?existing:{}),first:first.trim(),last:last.trim()}}};
}
export async function updateOwnProfile({auth,owner,current,offline,redirect,change}){
 if(!owner||!current()||offline())throw Error('inactive');
 const verified=await auth.getUser();
 if(verified.error||verified.data?.user?.id!==owner||!current()||offline())throw Error('inactive');
 let attrs=typeof change==='function'?change(verified.data.user):change;
 const keys=Object.keys(attrs||{});
 if(keys.length!==1)throw Error('invalid change');
 if(keys[0]==='email'){
  if(typeof attrs.email!=='string'||attrs.email.length>254||!/^[^\s@]+@[^\s@]+$/u.test(attrs.email))throw Error('invalid email');
 }else if(keys[0]==='password'){
  if(typeof attrs.password!=='string'||attrs.password.length<6||!attrs.password.trim())throw Error('invalid password');
 }else if(keys[0]==='data'&&typeof change==='function'){
  attrs=namePatch(verified.data.user,attrs.data?.vola?.first,attrs.data?.vola?.last);
 }else throw Error('invalid change');
 const response=await auth.updateUser(attrs,{emailRedirectTo:redirect});
 if(response.error||response.data?.user?.id!==owner||!current())throw Error('unverified');
 if(attrs.data){
  const saved=response.data.user.user_metadata?.vola;
  if(saved?.first!==attrs.data.vola.first||saved?.last!==attrs.data.vola.last)throw Error('unsaved names');
 }
 return response.data.user;
}
export function mountProfile(root,{auth,user,lang,current,offline,redirect,apply}){
 const t=profileCopy(lang),owner=user.id;
 root.lang=lang;
 root.innerHTML=`
 <form data-profile-names><label>${t.first}<input name="first" autocomplete="given-name" maxlength="70"></label>
 <label>${t.last}<input name="last" autocomplete="family-name" maxlength="100"></label>
 <button type="submit">${t.save}</button></form>
 <details><summary>${t.security}</summary>
 <form data-profile-email><label>${t.email}<input name="email" type="email" autocomplete="email" required></label><button type="submit">${t.save}</button></form>
 <form data-profile-secret><label>${t.password}<input type="password" name="secret" autocomplete="new-password" minlength="6" required></label>
 <label>${t.repeat}<input type="password" name="repeat" autocomplete="new-password" minlength="6" required></label><button type="submit">${t.save}</button></form>
 </details><div role="status" aria-live="polite"></div>`;
 const find=selector=>root.querySelector(selector);
 const names=find('[data-profile-names]'),email=find('[data-profile-email]'),secret=find('[data-profile-secret]'),status=find('[role=status]');
 const p=user.user_metadata?.vola||{};
 names.elements.first.value=typeof p.first==='string'?p.first:'';
 names.elements.last.value=typeof p.last==='string'?p.last:'';
 email.elements.email.value=user.email||'';
 const controls=root.querySelectorAll('input,button');
 const alive=()=>current()&&root.contains(names);
 const lock=busy=>{for(const node of controls)node.disabled=busy||offline()};
 let busy=false;
 if(offline())status.textContent=t.offline;
 lock(false);
 async function save(change,message=t.saved){
  if(busy||!alive())return;
  if(offline()){status.textContent=t.offline;lock(false);return}
  busy=true;lock(true);status.textContent=t.loading;
  try{
   const next=await updateOwnProfile({auth,owner,current:alive,offline,redirect,change});
   if(alive()){
    user=next;apply(next);
    if(typeof change==='function'){
     names.elements.first.value=next.user_metadata.vola.first;
     names.elements.last.value=next.user_metadata.vola.last;
    }
    if(change.email)email.elements.email.value=next.email||'';
    status.textContent=change.email===next.email&&change.email?t.saved:message;
   }
  }catch{if(alive())status.textContent=t.failed}
  finally{busy=false;if(alive())lock(false)}
 }
 names.onsubmit=e=>{e.preventDefault();const first=names.elements.first.value,last=names.elements.last.value;void save(u=>namePatch(u,first,last))};
 email.onsubmit=e=>{e.preventDefault();const value=email.elements.email.value.trim();if(value!==user.email)void save({email:value},t.verify)};
 secret.onsubmit=e=>{
  e.preventDefault();const password=secret.elements.secret.value,repeat=secret.elements.repeat.value;secret.reset();
  if(password!==repeat){status.textContent=t.mismatch;return}
  if(password.length>=6)void save({password});
 };
}
