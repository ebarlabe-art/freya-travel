// Real built shell and SDK. Only HTTP fixtures, never production accounts/data.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {resolve,extname,sep} from 'node:path';
import {pathToFileURL} from 'node:url';
const engine=process.env.PWA_ENGINE||'chromium';
const authOnly=process.env.PWA_AUTH_ONLY==='1';
const pw=await import(process.env.PLAYWRIGHT_MODULE?pathToFileURL(process.env.PLAYWRIGHT_MODULE).href:'playwright');
const dist=resolve('dist'),legacy=await readFile(new URL('./fixtures/pwa-sw-v20.js',import.meta.url),'utf8');
// The v52–v57 fixtures use the same policy with distinct cache names.
const currentWorker=await readFile(new URL('../sw.js',import.meta.url),'utf8');
const workerCache=/^(const CACHE='freya-travel-release-6444-v)\d+(?:\.\d+)?(';)/m;
assert.match(currentWorker,workerCache,'Missing cache declaration for the versioned worker fixtures');
const expectedWorker='freya-travel-release-6444-v133.1';
const expectedRelease='pwa-session-recovery-v133.1';
const previousWorker=version=>currentWorker.replace(workerCache,(_,prefix,suffix)=>prefix+version+suffix);
let fault='',oldWorker=null;
const serve=async(req,res)=>{
 if(fault==='offline'){req.socket.destroy();return}
 const name=new URL(req.url,'http://local').pathname.replace(/^\/freya-travel\//,''),path=resolve(dist,name||'index.html');
 if(!path.startsWith(dist+sep)){res.writeHead(404).end();return}
 if(fault==='shell503'&&(name==='vendor/supabase.js'||!name||name==='index.html')){res.writeHead(503).end();return}
 if(fault==='sdk'&&name==='vendor/supabase.js'){res.writeHead(503).end();return}
 if(fault==='worker'&&name==='sw.js'){res.writeHead(503).end();return}
 try{
  let body=await readFile(path);
  if(name==='sw.js'&&oldWorker)body=[52,53,54,55,56,57].includes(oldWorker)?previousWorker(oldWorker):legacy.replaceAll('6444-v20','6444-v'+oldWorker);
  if(fault==='syntax'&&(!name||name==='index.html')){
   const marker="window.freyaBoot.step(window.supabase?.createClient?'app':'sdk');";
   const source=body.toString(),app=source.lastIndexOf(marker);
   assert.ok(app>source.indexOf(marker),'Missing separate application script');
   body=source.slice(0,app)+'const deliberatelyBroken = ; '+source.slice(app);
  }
  if(['sdk','init','session'].includes(fault)&&(!name||name==='index.html')){
   const marker="window.freyaBoot.step(window.supabase?.createClient?'app':'sdk');";
   const inject=fault==='sdk'?"window.supabase=undefined;window.freyaBoot.fail('sdk');":
    fault==='init'?"window.supabase.createClient=function(){throw Error('synthetic init')};":
    "const originalCreate=window.supabase.createClient;window.supabase.createClient=function(...args){const client=originalCreate(...args);client.auth.getSession=()=>new Promise(()=>{});client.auth.onAuthStateChange=()=>({data:{subscription:{unsubscribe(){}}}});return client};";
   const text=body.toString();if(!text.includes(marker))throw Error('Missing inline SDK marker');
   body=text.replace(marker,inject+'\n'+marker);
  }
  res.setHeader('Cache-Control','no-store');res.setHeader('Content-Type',({'.js':'text/javascript','.mjs':'text/javascript','.html':'text/html','.css':'text/css','.webmanifest':'application/manifest+json'})[extname(path)]||'application/octet-stream');res.end(body);
 }catch{res.writeHead(404).end()}
};
const servers=[];
async function newFixtureOrigin(){
 const server=createServer(serve);
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 servers.push(server);
 return `http://127.0.0.1:${server.address().port}/freya-travel/`;
}
let url=await newFixtureOrigin();
const browser=await pw[engine].launch({headless:true,...(engine==='chromium'&&process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{})});
const uid='13200000-0000-4000-8000-000000000001',tid='13200000-0000-4000-8000-000000000002';
// Keep the synthetic trip upcoming regardless of the CI execution date.
const trip={id:tid,name:'Synthetic Baltic trip',owner_id:uid,is_owner:true,start_date:'2099-12-26',end_date:'2100-01-02',time_zone:'Europe/Riga'};
const guestTrip={...trip,name:'Synthetic shared trip',owner_id:'13200000-0000-4000-8000-000000000003',is_owner:false};
const offlinePdf='%PDF-1.4\nSynthetic private document\n%%EOF';
const guestDoc={id:'13200000-0000-4000-8000-000000000004',trip_id:tid,category:'Documents',title:'Synthetic private document',file_name:'fixture.pdf',file_path:'fixtures/private.pdf',mime_type:'application/pdf'};
const sessionKey='sb-otueskpksylzvkhldoft-auth-token';
function guestSession(seconds,refreshToken){
 const expires=Math.floor(Date.now()/1000)+seconds;
 const claims=Buffer.from(JSON.stringify({sub:uid,exp:expires,role:'authenticated'})).toString('base64url');
 return {access_token:'eyJhbGciOiJIUzI1NiJ9.'+claims+'.synthetic',refresh_token:refreshToken,expires_at:expires,
  expires_in:seconds,token_type:'bearer',user:{id:uid,email:'synthetic@example.invalid'}};
}
const rows=Array.from({length:13},(_,i)=>({id:`13200000-0000-4000-8000-${String(i+10).padStart(12,'0')}`,trip_id:tid,title:'Synthetic plan '+i,timing_kind:'exact',starts_at:`2099-12-${i<7?'27':'28'}T07:00:00Z`,time_zone:'Europe/Riga',location_name:null,status:'planned',sort_order:i}));
// Playwright's waitForFunction treats a returned Promise as truthy before its
// boolean resolves. Poll the resolved browser result for asynchronous SW checks.
async function waitForAsyncCondition(page,predicate,arg,{timeout=12000}={}){
 const deadline=Date.now()+timeout;
 do{
  if(await page.evaluate(predicate,arg)===true)return;
  await new Promise(resolve=>setTimeout(resolve,50));
 }while(Date.now()<deadline);
 assert.fail('Timed out waiting for the resolved service-worker condition');
}
let writes=0;
async function context({sw=false,persisted=false,tablet=false,guest=null,authCalls=null}={}){
 const ctx=await browser.newContext({...(authCalls?{locale:'en-US'}:{}),viewport:tablet?{width:1024,height:768}:{width:390,height:844},hasTouch:true,isMobile:!tablet,serviceWorkers:sw?'allow':'block'});
 await ctx.addInitScript(({persisted,uid,sw})=>{
  sessionStorage.boots=String(Number(sessionStorage.boots||0)+1);
  Object.defineProperty(navigator,'standalone',{get:()=>true});
  if(!sw)localStorage.setItem('freya-unsynced-test-draft','preserve');
  if(persisted&&!sessionStorage.seeded){
   const token='eyJhbGciOiJIUzI1NiJ9.'+btoa(JSON.stringify({sub:uid,exp:Math.floor(Date.now()/1000)+3600,role:'authenticated'}))+'.synthetic';
   localStorage.setItem('sb-otueskpksylzvkhldoft-auth-token',JSON.stringify({access_token:token,refresh_token:'synthetic',expires_at:Math.floor(Date.now()/1000)+3600,token_type:'bearer',user:{id:uid,email:'synthetic@example.invalid'}}));sessionStorage.seeded='1';
  }
 },{persisted,uid,sw});
 await ctx.route('**/*',async route=>{
  const request=route.request(),u=new URL(request.url());if(u.origin===new URL(url).origin)return route.continue();
  if(u.hostname==='otueskpksylzvkhldoft.supabase.co'){
   const headers={'access-control-allow-origin':new URL(url).origin,'access-control-allow-credentials':'true','access-control-allow-headers':request.headers()['access-control-request-headers']||'authorization,apikey,x-client-info,content-type','access-control-allow-methods':'GET,POST,HEAD,OPTIONS,PUT'};
   if(request.method()==='OPTIONS')return route.fulfill({status:204,headers});
   if(authCalls&&u.pathname.startsWith('/auth/v1/')){
    const name=u.pathname.split('/').pop();
    if(name==='health')return route.fulfill({headers,json:{}});
    if(request.method()!=='GET')authCalls.push(name);
    if(name==='signup'){
     assert.equal(request.postDataJSON().data.language,'en');
     return route.fulfill({headers,json:{id:uid,email:'beta@example.invalid',identities:[]}});
    }
    if(name==='recover'){
     assert.equal(u.searchParams.get('redirect_to'),'https://ebarlabe-art.github.io/freya-travel/?view=password-recovery');
     return route.fulfill({status:429,headers,json:{code:'over_email_send_rate_limit',message:'rate limited'}});
    }
    if(name==='user')return route.fulfill({headers,json:{id:uid,email:'beta@example.invalid',email_confirmed_at:'2026-01-01T00:00:00Z'}});
    if(name==='logout'){
     assert.equal(u.searchParams.get('scope'),'local');
     return route.fulfill({headers,status:204});
    }
    throw Error('Unexpected auth request '+name);
   }
   if(guest&&request.method()==='POST'&&u.pathname==='/auth/v1/token'){
    const grant=u.searchParams.get('grant_type');
    if(grant==='refresh_token'){
     // Leave the native SDK's refresh pending across the recovery. It must not
     // be the request which releases the second page or logs in the participant.
     guest.refreshRequests++;
     assert.equal(request.postDataJSON().refresh_token,'expired-fixture');
     return;
    }
    if(grant==='password'){
     guest.signIns++;
     assert.equal(request.postDataJSON().email,'synthetic@example.invalid');
     guest.fresh=guestSession(3600,'fresh-fixture');
     return route.fulfill({status:200,headers,json:guest.fresh});
    }
   }
   if(guest&&u.pathname==='/auth/v1/health'){
    guest.healthProbes++;
    if(guest.unreachableAuth)return route.abort();
   }
   if(!['GET','HEAD'].includes(request.method())&&!u.pathname.includes('/rpc/')&&!u.pathname.includes('/functions/')){writes++;throw Error('Unexpected data mutation')}
   if(guest&&u.pathname.endsWith('/rpc/join_trip_v2')){
    assert.equal(request.postDataJSON().p_invite_code,'FIXTURE-INVITE');
    assert.equal(request.headers().authorization,'Bearer '+guest.fresh?.access_token);
    guest.joins++;
    return route.fulfill({status:200,headers,json:[guestTrip]});
   }
   if(guest?.fresh&&u.pathname.endsWith('/rpc/get_my_trips'))
    assert.equal(request.headers().authorization,'Bearer '+guest.fresh.access_token);
   const data=u.pathname.endsWith('/rpc/get_my_trips')?[guest?guestTrip:trip]:
    u.pathname.endsWith('/trip_itinerary_items')?rows:u.pathname.endsWith('/travel_documents')&&guest?[guestDoc]:
    u.pathname.endsWith('/user')?{id:uid}:[];
   return route.fulfill({status:200,headers,contentType:'application/json',body:JSON.stringify(data)});
  }return route.abort();
 });
 await ctx.routeWebSocket('**/*',s=>s.close());return ctx;
}
try{
 // v132: the bundled SDK handles callbacks, with only synthetic Auth HTTP responses.
 {
  const calls=[],ctx=await context({authCalls:calls}),page=await ctx.newPage();
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.setViewportSize({width:320,height:680});
  await page.goto(url+'#error=access_denied&error_code=otp_expired&error_description=PRIVATE');
  await page.locator('#authLinkNotice').waitFor();
  assert.match(await page.locator('#authLinkStatus').innerText(),/already used/);
  assert.ok(!page.url().includes('PRIVATE'));
  await page.locator('#authContinue').tap();
  await page.locator('#email').fill('beta@example.invalid');
  await page.locator('#password').fill('synthetic-password');
  await page.evaluate(()=>{document.querySelector('#signup').click();document.querySelector('#resendConfirmation').click();document.querySelector('#forgotPassword').click()});
  await page.waitForFunction(()=>document.querySelector('#authWait').textContent.length>0);
  assert.deepEqual(calls,['signup']);
  assert.equal(await page.locator('#login').isEnabled(),true);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  await page.reload();await page.locator('#loginCard').waitFor();
  assert.equal(await page.locator('#resendConfirmation').isDisabled(),true);
  await page.evaluate(()=>{localStorage.removeItem(authWaitKey);authUntil=0;refreshAuthButtons()});
  await page.locator('#email').fill('beta@example.invalid');
  await page.locator('#forgotPassword').tap();
  await page.waitForFunction(()=>document.querySelector('#authMsg').textContent.includes('Too many requests'));
  assert.equal(await page.locator('#signup').isDisabled(),true);
  assert.deepEqual(calls,['signup','recover']);
  const fresh=guestSession(3600,'fixture-refresh');
  const hash='#'+new URLSearchParams({access_token:fresh.access_token,refresh_token:fresh.refresh_token,expires_in:3600,token_type:'bearer'});
  await page.goto(url+'?test=confirm'+hash+'&type=signup');
  await page.locator('#authLinkNotice').waitFor();
  assert.match(await page.locator('#authLinkStatus').innerText(),/Email confirmed/);
  assert.ok(!page.url().includes('access_token'));
  await page.locator('#authContinue').tap();
  await page.goto(url+'?view=password-recovery#error=access_denied&error_code=otp_expired');
  await page.locator('#passwordRecoveryCard').waitFor();
  assert.equal(await page.locator('#updatePassword').isDisabled(),true);
  await page.locator('#requestAnotherRecovery').tap();
  await page.waitForFunction(()=>!passwordRecoveryMode&&!!session?.user);
  assert.equal(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).user.id,sessionKey),uid);
  await page.goto(url+'?view=password-recovery&test=valid'+hash+'&type=recovery');
  await page.waitForFunction(()=>passwordRecoverySessionValid);
  await page.locator('#newPassword').fill('new-password-123');
  await page.locator('#confirmNewPassword').fill('new-password-123');
  await page.locator('#updatePassword').tap();
  await page.locator('#loginCard').waitFor();
  assert.deepEqual(calls,['signup','recover','user','logout']);
  assert.deepEqual(errors,[]);
  await ctx.close();
  console.log('PASS '+engine+' v132 callback errors, cooldown, confirmation, preserved session and password recovery');
 }
 for(const kind of ['sdk','init','syntax','session']){
  fault=kind;const ctx=await context(),page=await ctx.newPage();page.setDefaultTimeout(20000);
  await page.goto(url);await page.locator('#retryFreyaBoot').waitFor();
  assert.match(await page.locator('#loading').innerText(),new RegExp(kind==='sdk'?'component d’accés':kind==='session'?'sessió':'iniciar aquesta versió'));
  assert.ok((await page.locator('#loading').innerText()).includes(expectedRelease+' · '+(kind==='init'||kind==='syntax'?'app':kind)));
  assert.equal(await page.evaluate(()=>localStorage.getItem('freya-unsynced-test-draft')),'preserve');
  // Keep the unresolved SDK promises on the second load for the session case.
  if(kind!=='session')fault='';
  await page.locator('#retryFreyaBoot').click();await page.locator('#loginCard').waitFor({state:'visible'});
  if(kind==='session')assert.equal(new URL(page.url()).searchParams.get('freya_auth_recovery'),'1');
  assert.equal(await page.locator('#loading').isVisible(),false);await ctx.close();console.log('PASS '+engine+' inline SDK failure/retry '+kind);
 }
 // Use the real packaged SDK, an invitee account and an actually expired
 // persisted session. Only the live service responses are fixtures.
 {
  fault='';
  const guest={refreshRequests:0,signIns:0,healthProbes:0,joins:0};
  const ctx=await context({persisted:true,guest}),page=await ctx.newPage();
  page.setDefaultTimeout(20000);
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  const guestDashboard=page.locator('#genericDashboardView');
  const waitForTripList=()=>page.waitForFunction(userId=>authInitializationResolved&&!coldStartNavigationPending&&
   session?.user?.id===userId&&trips.length===1,uid);
  const waitForGuest=async()=>{
   await guestDashboard.waitFor({state:'visible'});
   assert.deepEqual(await page.evaluate(()=>({id:trip.id,isOwner:trip.is_owner})),{id:tid,isOwner:false});
   assert.equal(await page.locator('#genericTripSettingsToggle').isVisible(),false);
  };
  await page.goto(url);await waitForTripList();
  await page.locator('[data-home-view="upcomingTripsView"]').click();
  await page.locator('[data-select-trip="'+tid+'"]').click();await waitForGuest();
  assert.equal(guest.signIns,0);
  assert.equal(await page.evaluate(async({doc,pdf})=>{
   const scope=offlineDocScope();
   await offlineDocSaveBlob(scope,doc,new Blob([pdf],{type:doc.mime_type}));
   const database=await offlineDocDatabase();
   const key=await offlineDocKey(database,scope.userId);
   const row=await offlineDocRead(database,'records',offlineDocId(scope.userId,scope.tripId,doc.id));
   return key?.extractable===false&&row.ciphertext.byteLength===row.size+16;
  },{doc:guestDoc,pdf:offlinePdf}),true);
  const expireSession=()=>page.evaluate(({key,session})=>localStorage.setItem(key,JSON.stringify(session)),
   {key:sessionKey,session:guestSession(-60,'expired-fixture')});
  await expireSession();
  const probe=page.waitForResponse(response=>new URL(response.url()).pathname==='/auth/v1/health');
  await page.reload();
  const retry=page.locator('#retryFreyaBoot');
  await retry.waitFor();await probe;
  assert.ok(guest.refreshRequests>=1);
  assert.ok(guest.healthProbes>=1,'The startup deadline independently probes the healthy auth server');
  assert.match(await page.locator('#loading').innerText(),/pwa-session-recovery-v133\.1 · session/);
  assert.match(await retry.innerText(),/Inicia sessió de nou/);
  await retry.click();await page.locator('#loginCard').waitFor({state:'visible'});
  assert.equal(new URL(page.url()).searchParams.get('freya_auth_recovery'),'1');
  assert.deepEqual(await page.evaluate(key=>({
   refresh:JSON.parse(localStorage.getItem(key))?.refresh_token,
   grant:readOfflineSessionGrant()?.userId,
   draft:localStorage.getItem('freya-unsynced-test-draft'),
   offline:offlineReadOnlySession
  }),sessionKey),{refresh:'expired-fixture',grant:uid,draft:'preserve',offline:false});
  await page.locator('#email').fill('synthetic@example.invalid');
  await page.locator('#password').fill('synthetic-password');
  await page.locator('#authForm button[type=submit]').click();
  await waitForTripList();
  assert.equal(guest.signIns,1);
  assert.equal(new URL(page.url()).searchParams.has('freya_auth_recovery'),false);
  assert.equal(await page.evaluate(()=>Number(sessionStorage.boots)),3,'Recovery must not automatically reload the entry');
  // Use the invitation UI against the synthetic join RPC. An invitee must
  // retain member permissions after sign-in and returning via the join route.
  await page.locator('[data-home-view="joinTripView"]').click();
  await page.locator('#inviteInput').fill('FIXTURE-INVITE');
  await page.locator('#joinTrip').click();await waitForGuest();
  assert.equal(guest.joins,1);
  const readPrivateCopy=()=>page.evaluate(async doc=>{
   const recovered=await offlineDocGetBlob(offlineDocScope(),doc);
   return recovered&&recovered.blob.text();
  },guestDoc);
  assert.equal(await readPrivateCopy(),offlinePdf);
  // The same pending refresh on a deceptive online connection must make
  // the existing private copy available only through the prior read grant.
  guest.unreachableAuth=true;
  await expireSession();await page.reload();
  await page.waitForFunction(userId=>navigator.onLine&&offlineReadOnlySession&&session?.offlineOnly&&
   session.user.id===userId&&coldStartNavigationPending===false,uid);
  await page.locator('[data-home-view="upcomingTripsView"]').click();
  await page.locator('[data-select-trip="'+tid+'"]').click();await waitForGuest();
  assert.equal(await readPrivateCopy(),offlinePdf);
  assert.equal(await page.evaluate(()=>session.access_token),undefined);
  assert.deepEqual(errors,[]);
  await ctx.close();
  console.log('PASS '+engine+' invited participant: existing session, stuck expired refresh, fresh sign-in, invitation and encrypted copy online and read-only');
 }
 // Browser-level regression for the actual iPhone screenshot (also runs on WebKit).
 if(!authOnly){
  fault='';const ctx=await context(),page=await ctx.newPage();page.setDefaultTimeout(20000);
  await page.goto(url);await page.locator('#loginCard').waitFor({state:'visible'});
  await page.evaluate(async()=>{
   const {mountQuickItineraryPlace}=await import('/freya-travel/domain/itinerary-quick-place.mjs');
   const host=document.createElement('div');host.id='quickPlacePhoneFixture';
   host.style.cssText='width:260px;max-width:100%;padding:8px;box-sizing:border-box';
   document.body.append(host);
   const place=name=>({canonical_name:name,administrative_area:'Emília-Romanya',country_code:'IT',
    coordinate_role:'exact_location',latitude:44.493,longitude:11.344});
   window.quickPlaceFixture=mountQuickItineraryPlace({
    host,row:{id:'bolonya-poi',title:'Archiginnasio i Teatro Anatomico (entrada subjecta a horaris i disponibilitat).'},
    query:'Archiginnasio, Bolonya',current:()=>true,
    initialOptions:[place("Biblioteca Comunale dell'Archiginnasio"),place("Via dell'Archiginnasio"),
     place("Archiginnasio Palace and Anatomical Theater"),place('Archiginnasio di Bologna')],
    search:async()=>({options:[]}),save:async()=>true
   });
  });
  const panel=page.locator('#quickPlacePhoneFixture');
  assert.equal(await panel.locator('button:visible').count(),3,'Only close, search and recommended place are visible; alternatives remain collapsed');
  assert.match(await panel.locator('[data-quick-place-results] > button').innerText(),/Confirma: Archiginnasio Palace and Anatomical Theater/);
  assert.equal(await panel.locator('[data-quick-place-results] details button').count(),3);
  assert.equal(await panel.locator('button.ghost').evaluate(button=>{
   const rect=button.getBoundingClientRect();
   return getComputedStyle(button).whiteSpace==='nowrap'&&rect.width>=84&&button.scrollWidth<=button.clientWidth+1;
  }),true,'Close button must never appear vertically stacked on 260px iPhone-like card');
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  await panel.locator('button.ghost').click();
  assert.equal(await panel.locator('[data-quick-itinerary-place]').count(),0);
  await ctx.close();console.log('PASS '+engine+' 260px compound place picker + non-vertical close button');
 }
 for(const tablet of authOnly?[]:[false,true]){
  const ctx=await context({persisted:true,tablet}),page=await ctx.newPage();page.setDefaultTimeout(20000);const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(url);await page.locator('#tripsHomeView').waitFor({state:'visible'});
  // The cold-start shell is visible before authenticated trip loading finishes.
  // Wait for that real initialization, otherwise its final render races the first navigation click.
  await page.waitForFunction(uid=>authInitializationResolved&&!coldStartNavigationPending&&session?.user?.id===uid&&trips.length>0,uid);
  await page.locator('[data-home-view="upcomingTripsView"]').click();await page.locator('[data-select-trip]').click();await page.locator('#genericItineraryModuleCard').click();
  for(const [day,count] of [['27',7],['28',6]]){await page.locator(`[data-generic-itinerary-day="2099-12-${day}"]`).click();await page.waitForFunction(count=>document.querySelectorAll('#genericItineraryDays [data-itinerary-key]').length===count,count)}
  await page.waitForFunction(()=>!itineraryAutoPlaceContext||[...itineraryAutoPlaceContext.days.values()].every(day=>!day.running));
  await page.reload();await page.locator('#tripsHomeView').waitFor({state:'visible'});assert.equal(await page.locator('#loading').isVisible(),false);
  assert.deepEqual(errors,[]);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);await ctx.close();console.log('PASS '+engine+' persisted auth/13 plans/reload '+(tablet?'tablet':'390px'));
 }
 // Real old SW scripts, shell/SDK caches and activation. Never delete the legacy data cache.
 for(const version of authOnly?[]:[18,19,20,52,53,54,55,56,57,58,59]){
  // Keep the earlier ports bound until the run ends so the OS cannot reuse
  // an origin still known to a WebKit service-worker process.
  url=await newFixtureOrigin();
  oldWorker=version;const ctx=await context({sw:true}),page=await ctx.newPage();page.setDefaultTimeout(25000);
  const oldCache='freya-travel-release-6444-v'+version;
  await page.goto(url);
  // Seed once on the fixture origin. Never recreate the draft on reload.
  await page.evaluate(()=>localStorage.setItem('freya-unsynced-test-draft','preserve'));
  assert.equal(await page.evaluate(()=>localStorage.getItem('freya-unsynced-test-draft')),'preserve');
  try{
   await waitForAsyncCondition(page,async name=>{
    const r=await navigator.serviceWorker.getRegistration();
    return r?.active?.state==='activated'&&await caches.has(name);
   },oldCache);
   // Once the fixture worker has actually activated, a first navigation
   // still outside its control can acquire it through normal navigation.
   if(!await page.evaluate(()=>!!navigator.serviceWorker.controller))await page.reload();
   await page.waitForFunction(()=>navigator.serviceWorker.controller?.state==='activated');
  }catch(error){
   console.error('Initial worker fixture state',version,await page.evaluate(async()=>{
    const r=await navigator.serviceWorker.getRegistration();
    return {origin:location.origin,installing:r?.installing?.state,waiting:r?.waiting?.state,active:r?.active?.state,controller:navigator.serviceWorker.controller?.state,keys:await caches.keys()};
   }).catch(()=>null));
   throw error;
  }
  await page.locator('#loginCard').waitFor({state:'visible'});
  assert.ok(await page.evaluate(async name=>await caches.has(name),oldCache),'The installed worker must use its fixture cache');
  await page.evaluate(async()=>{const c=await caches.open('freya-travel-v1.5');await c.put('/freya-travel/local-copy',new Response('keep'));});
  assert.equal(await page.evaluate(async()=>await (await (await caches.open('freya-travel-v1.5')).match('/freya-travel/local-copy')).text()),'keep','Legacy fixture must be readable before upgrade');
  assert.equal(await page.locator('#updateToast').isVisible(),false,'First installation is not an app update');
  const boots=await page.evaluate(()=>sessionStorage.boots);
  oldWorker=null;await page.evaluate(async()=>{const r=await navigator.serviceWorker.getRegistration();await r.update()});
  await waitForAsyncCondition(page,async({version,expectedWorker})=>{const keys=await caches.keys(),r=await navigator.serviceWorker.getRegistration();return keys.includes(expectedWorker)&&!keys.includes('freya-travel-release-6444-v'+version)&&r?.active?.state==='activated'&&!r.installing&&!r.waiting&&navigator.serviceWorker.controller?.state==='activated'},{version,expectedWorker});
  assert.equal(await page.evaluate(()=>sessionStorage.boots),boots,'An activated update must not reload a usable app or lose drafts');
  await waitForAsyncCondition(page,expectedWorker=>new Promise(resolve=>{
   const channel=new MessageChannel(),timer=setTimeout(()=>resolve(false),500);
   channel.port1.onmessage=e=>{clearTimeout(timer);resolve(e.data?.cache===expectedWorker)};
   navigator.serviceWorker.controller?.postMessage({type:'FREYA_BOOT_VERSION'},[channel.port2]);
  }),expectedWorker);
  await page.reload();await page.locator('#loginCard').waitFor({state:'visible'});
  await page.waitForFunction(()=>navigator.serviceWorker.controller?.state==='activated');
  // WebKit may report worker activation before its precached shell is queryable.
  // Wait for the actual stored index; this never fabricates a cached response.
  await waitForAsyncCondition(page,async cache=>!!(await (await caches.open(cache)).match(new URL('index.html',location.href).href)),expectedWorker,{timeout:12000});
  assert.equal(await page.evaluate(async cache=>!!(await (await caches.open(cache)).match(new URL('index.html',location.href).href)),expectedWorker),true);
  // 503 is not an offline exception: the previous worker returned the error instead of its SDK cache.
  fault='shell503';await page.reload().catch(async error=>{console.error('SW fallback failure',version,await page.evaluate(async cache=>({keys:await caches.keys(),controller:navigator.serviceWorker.controller?.state,cache:!!(await (await caches.open(cache)).match('./index.html'))}),expectedWorker).catch(()=>null));throw error});await page.locator('#loginCard').waitFor({state:'visible'});fault='';
  assert.equal(await page.evaluate(async()=>{
   const response=await (await caches.open('freya-travel-v1.5')).match('/freya-travel/local-copy');
   return response?await response.text():null;
  }),'keep','Original legacy data must survive the worker upgrade and 503 reload');
  await page.goto(url+'freya-travel-v1.5/');await page.waitForURL(url);await page.locator('#loginCard').waitFor({state:'visible'});
  // WebKit's automation-level setOffline rejects navigation before dispatching to SW.
  // Drop actual server connections and set the offline hint instead; Chromium also uses native emulation.
  if(engine==='webkit'){await page.addInitScript(()=>Object.defineProperty(navigator,'onLine',{get:()=>false}));fault='offline'}
  else await ctx.setOffline(true);
  await page.reload();await page.locator('#loginCard').waitFor({state:'visible'});fault='';
  assert.equal(await page.evaluate(()=>localStorage.getItem('freya-unsynced-test-draft')),'preserve');await ctx.close();console.log('PASS '+engine+' SW v'+version+' upgrade, cached 503 recovery, legacy entry, cold offline');
 }
 assert.equal(writes,0);console.log('PASS '+engine+' bootstrap; no remote writes. Physical installed iPhone pending.');
}finally{fault='';await browser.close();await Promise.all(servers.map(server=>new Promise(r=>server.close(r))))}
