import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as vmModule from 'node:vm';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const fallback=readFileSync(new URL('../404.html',import.meta.url),'utf8');
const worker=readFileSync(new URL('../sw.js',import.meta.url),'utf8');

test('Offline V2 retains V1 user-scoped snapshots and parity',()=>{
  assert.match(html,/const OFFLINE_CACHE_VERSION=1;/);
  assert.match(html,/freya-offline-trip-v/);
  assert.match(html,/value\?.userId===userId&&value\?.tripId===tripId/);
  assert.equal(html,fallback);
});

test('Checklist online reads prime the offline cache, and offline reads never invoke Supabase',()=>{
  const load=html.slice(html.indexOf('async function loadItems(){'),html.indexOf('function updateChecklistLabels('));
  assert.match(load,/usingOfflineCache=connectionUnavailable\(\);\s*if\(!usingOfflineCache\)\{\s*try\{.*db\.from\('checklist_items'\)/);
  assert.match(load,/Array\.isArray\(cached\?\.checklistItems\)/);
  assert.match(load,/mergeOfflineTripSnapshot\(\{checklistItems\},tripId,userId\)/);
  assert.match(html,/checklistReadOnly\(\)\{return connectionUnavailable\(\)\|\|checklistViewState\.usingCache/);
  assert.match(html,/async function writeChecklist\(change\)\{[\s\S]{1,160}if\(!trip\|\|!session\|\|checklistReadOnly\(\)\|\|state\.busy\)return false/);
});

test('Parking summary and full details use cached data and block offline saves',()=>{
  assert.match(html,/mergeOfflineTripSnapshot\(\{parkingSummary:data\|\|\{\},parkingRow:data\|\|null\}\)/);
  assert.match(html,/mergeOfflineTripSnapshot\(\{parkingRow\}\)/);
  assert.match(html,/setParkingControlsDisabled\(connectionUnavailable\(\)\|\|usingOfflineParking\)/);
  assert.match(html,/No s’ha desat res; torna-ho a provar/);
  assert.match(html,/No es pot eliminar la foto/);
});


test('Opening a trip online caches full parking details automatically',async()=>{
  const code=html.slice(html.indexOf('async function loadParkingSummary(){'),html.indexOf('async function loadParking(){'));
  const row={parking_name:'Aeroport',floor:'P6',zone:'Zona taronja',spot:'219',notes:'A tocar de la sortida',reservation_code:'ABC'};
  let queried=null,stored=null;const status={textContent:''};
  const ctx=vmModule.createContext({
    trip:{id:'trip-1'},session:{user:{id:'user-1'}},tripLoadGeneration:1,
    isLondonTrip:()=>false,connectionUnavailable:()=>false,readOfflineTripSnapshot:()=>null,
    tripRequestIsCurrent:()=>true,
    db:{from:table=>{assert.equal(table,'travel_parking');return {select:fields=>{queried=fields;return {eq:()=>({maybeSingle:async()=>({data:row,error:null})})}}}}},
    $:id=>id==='genericParkingModuleStatus'?status:null,
    mergeOfflineTripSnapshot:patch=>{stored=patch;return true},
    updateConnectivityBanner:()=>{},offlineSnapshotActive:false,offlineSnapshotSavedAt:null
  });
  vmModule.runInContext(code,ctx);
  await ctx.loadParkingSummary();
  assert.equal(queried,'*','The default trip load must request the complete parking row');
  assert.equal(stored.parkingSummary.spot,'219');
  assert.equal(stored.parkingRow.notes,'A tocar de la sortida');
  assert.equal(stored.parkingRow.reservation_code,'ABC');
  assert.equal(status.textContent,'P6 · Zona taronja · 219');
  assert.match(html,/loadParkingSummary\(\)/);
});

test('Older offline snapshots with only parking summary show the spot within detail view',async()=>{
  const code=html.slice(html.indexOf('async function loadParking(){'),html.indexOf('function parkingPayload('));
  const values={};const messages=[];let networkCalls=0,disabled=false;
  const summary={parking_name:'Aeroport',floor:'P6',zone:'Zona taronja',spot:'219'};
  const ctx=vmModule.createContext({
    trip:{id:'trip-1'},session:{user:{id:'user-1'}},tripLoadGeneration:1,
    parkingLoadsPending:0,parkingRow:null,offlineSnapshotActive:false,offlineSnapshotSavedAt:null,documentRows:[],
    isLondonTrip:()=>false,connectionUnavailable:()=>true,
    readOfflineTripSnapshot:()=>({parkingSummary:summary,savedAt:'2026-10-08T20:00:00Z'}),
    tripRequestIsCurrent:()=>true,
    setParkingControlsDisabled:value=>{disabled=value},
    parkingMessage:message=>messages.push(message),
    parkingValue:(id,value)=>{values[id]=value},
    parkingText:(id,value)=>{values[id]=value},
    parkingSpotLabel:row=>[row.floor,row.zone,row.spot].filter(Boolean).join(' · '),
    updateParkingMap:()=>{},renderParkingPhoto:async()=>{},loadDocuments:async()=>[],updateParkingReservationUi:async()=>{},
    updateConnectivityBanner:()=>{},mergeOfflineTripSnapshot:()=>{},
    $:()=>({classList:{toggle:()=>{}}}),
    db:{from:()=>{networkCalls++;throw Error('Network access not permitted offline')}}
  });
  vmModule.runInContext(code,ctx);
  await ctx.loadParking();
  assert.equal(values.parkingFloor,'P6');
  assert.equal(values.parkingZone,'Zona taronja');
  assert.equal(values.parkingSpot,'219');
  assert.equal(values.parkingReturnSpot,'P6 · Zona taronja · 219');
  assert.equal(disabled,true);
  assert.equal(networkCalls,0);
  assert.match(messages.at(-1),/resum desat/);
});

test('Offline V2 shell includes locally bundled Supabase',()=>{
  assert.match(worker,/\.\/vendor\/supabase\.js/);
  assert.match(html,/https:\/\/cdn\.jsdelivr\.net\/npm\/@supabase\/supabase-js@2/);
});

test('Service worker removes only Freya-owned cache generations',async()=>{
  const vm=await import('node:vm');
  let onActivate,deleted=[],claimed=false;
  const names=['freya-travel-release-6444-v4','freya-travel-release-6444-v5','freya-travel-release-6444-v7','freya-travel-release-6444-v8','freya-travel-release-6444-v9' ,'freya-travel-release-6444-v10','freya-travel-release-6444-v11','another-app-unrelated-cache'];
  const sandbox=vm.createContext({URL,self:{location:new URL('https://example.test/freya-travel/sw.js'),addEventListener(type,fn){if(type==='activate')onActivate=fn},clients:{claim:async()=>{claimed=true}}},caches:{keys:async()=>names,delete:async key=>{deleted.push(key);return true}}});
  vm.runInContext(worker,sandbox);
  let pending;onActivate({waitUntil:p=>pending=p});await pending;
  assert.equal(claimed,true);
  assert.deepEqual(deleted.sort(),['freya-travel-release-6444-v10','freya-travel-release-6444-v11','freya-travel-release-6444-v4','freya-travel-release-6444-v5','freya-travel-release-6444-v7','freya-travel-release-6444-v8','freya-travel-release-6444-v9']);
});

test('Offline V2 logout clears only current account metadata and no-trip fallback is explicit',()=>{
  const vm=requireVm();
  const begin=html.indexOf('function clearOfflineUserData('),end=html.indexOf('function rememberOfflineTrips(',begin);
  assert.ok(begin!==-1&&end>begin);
  const values=new Map([
    ['freya-offline-trips-v1:eva','{}'],
    ['freya-offline-trip-v1:eva:trip-a','{}'],
    ['freya-offline-trip-v1:xesc:trip-b','{}'],
    ['freya-offline-trips-v1:xesc','{}'],
    ['freya-selected-trip-eva','trip-a'],
    ['another-app','keep']
  ]);
  const store={get length(){return values.size},key:index=>[...values.keys()][index]||null,removeItem:key=>values.delete(key)};
  let privateVaultDeletes=0;
  const scope=vm.createContext({localStorage:store,session:{user:{id:'eva'}},OFFLINE_CACHE_VERSION:1,offlineTripsKey:id=>'freya-offline-trips-v1:'+id,offlineDocEpoch:0,offlineReadOnlySession:false,clearOfflineSessionGrant:()=>true,closeDocumentViewer(){},clearOfflineDocumentUserData:async()=>{privateVaultDeletes++}});
  vm.runInContext(html.slice(begin,end),scope);
  assert.equal(scope.clearOfflineUserData(),true);
  assert.equal(privateVaultDeletes,0,'Logout must not delete encrypted document bytes or keys');
  assert.deepEqual([...values.keys()].sort(),['another-app','freya-offline-trip-v1:xesc:trip-b','freya-offline-trips-v1:xesc'].sort());
  assert.match(html,/Sense connexió i sense cap viatge desat en aquest dispositiu/);
  assert.match(html,/clearOfflineUserData\(logoutUserId\)/);
});
function requireVm(){return vmModule}

test('Logout preserves encrypted account vault while denying signed-out reads',()=>{
  const logout=html.slice(html.indexOf("document.querySelectorAll('.logout')"),html.indexOf("let manualTripStops="));
  const cleanup=html.slice(html.indexOf('function clearOfflineUserData('),html.indexOf('// Offline document vault.'));
  const vault=html.slice(html.indexOf('async function offlineDocForget('),html.indexOf('async function offlineDocStatus('));
  assert.match(logout,/clearOfflineUserData\(logoutUserId\)/);
  assert.doesNotMatch(logout,/clearOfflineDocumentUserData\(/);
  assert.doesNotMatch(cleanup,/clearOfflineDocumentUserData\(/);
  assert.match(cleanup,/offlineDocEpoch\+\+/);
  assert.match(cleanup,/closeDocumentViewer\(\)/);
  assert.match(vault,/async function clearOfflineDocumentUserData\(userId\)/,
    'Account-wide vault purge stays available for an explicit delete action');
  assert.match(html,/async function offlineDocGetBlob\(scope,doc\)\{\s*if\(!offlineDocScopeCurrent\(scope\)\)return null/);
  assert.match(html,/row\.userId!==scope\.userId\|\|row\.tripId!==scope\.tripId/);
  assert.match(html,/await offlineDocEnqueue\(async\(\)=>\{\s*if\(!await offlineDocForget\(scope,id\)\)return/);
  assert.match(html,/const key=await offlineDocKey\(database,scope\.userId\)/);
});

test('Offline V2 keeps user-switch teardown and handles rejected auth initialization',()=>{
  const auth=html.slice(html.indexOf('function handleAuthStateChange('));
  assert.match(auth,/if\(event==='SIGNED_OUT'\)\{/);
  assert.match(auth,/if\(event==='INITIAL_SESSION'&&\(!next\|\|authInitializationResolved\)\)return/);
  assert.match(auth,/if\(restoreOfflineReadOnlySession\(\)\)return/);
  assert.match(auth,/clearOfflineUserData\(session\?\.user\?\.id\|\|lastAuthenticatedUserId\)/);
  assert.match(auth,/if\(passwordRecoveryMode\)\{session=next/);
  assert.match(auth,/renderSession\(next\);/);
  assert.doesNotMatch(auth,/onAuthStateChange\(\(event,next\)=>\{\s*session=next;/);
  assert.match(auth,/getSession\(\)\.then\(applyInitialSession,\(\)=>applyInitialSession\(\{error:\{status:0\}\}\)\)/);
  assert.match(auth,/if\(authInitializationResolved\|\|!current\(\)\)return/);
  assert.match(auth,/if\(generation!==authEventGeneration\|\|restored\|\|offlineReadOnlySession\)return/);
});

test('Intermittent network failures must fall back to cached document metadata',async()=>{
  const snippet=html.slice(html.indexOf('async function loadDocuments('),html.indexOf('function renderDocuments('));
  const existing=[{id:'one',title:'Boarding pass'}];
  let restored=0;
  const ctx=vmModule.createContext({
    trip:{id:'t'},documentRows:existing,
    session:{user:{id:'u'}},isLondonTrip:()=>false,connectionUnavailable:()=>false,
    tripLoadGeneration:4,tripRequestIsCurrent:()=>true,
    db:{from:()=>({select:()=>({eq:()=>({neq:()=>({order:()=>Promise.reject(Error('network down'))})})})})},
    clearAccommodationVoucherFocus:()=>{},restoreOfflineDocuments:()=>{restored++;return true},
    msg:()=>{},console
  });
  vmModule.runInContext(snippet,ctx);
  assert.equal(await ctx.loadDocuments(true),existing);
  assert.equal(restored,1);
});
test('Trip stop and car-rental reads fall back on network exceptions without wiping cache',()=>{
  assert.match(html,/mergeOfflineTripSnapshot\(\{tripStopRows:stops\}/);
  assert.match(html,/Array\.isArray\(cached\?\.tripStopRows\)/);
  assert.match(html,/catch\(fetchError\)\{rentals=\{error:fetchError\}/);
});


function offlineAuthScope({online=false,withTrips=true,sessionToken=true}={}){
  const values=new Map();
  const store={
    getItem:key=>values.get(key)||null,
    setItem:(key,value)=>{values.set(key,value)},
    removeItem:key=>values.delete(key)
  };
  const restored=[];
  const mock={
    navigator:{onLine:online},localStorage:store,passwordRecoveryMode:false,
    session:sessionToken?{user:{id:'user-a',email:'tester@example.test'},access_token:'verified-token'}:null,
    readOfflineTrips:userId=>withTrips&&userId==='user-a'?{rows:[{id:'trip-a'}]}:null,
    safeOfflineWrite:(key,val)=>{store.setItem(key,JSON.stringify(val));return true},
    renderSession:next=>{restored.push(next);return Promise.resolve()},
    Date,offlineDocEpoch:0,
    clearOfflineDocumentUserData:async()=>{},closeDocumentViewer:()=>{}
  };
  const context=vmModule.createContext(mock);
  const start=html.indexOf('const OFFLINE_AUTH_GRANT_KEY=');
  const end=html.indexOf('function clearOfflineUserData(',start);
  assert.ok(start>0&&end>start,'Offline grant helpers must be present');
  vmModule.runInContext(html.slice(start,end),context);
  return {context,values,restored,mock};
}

test('Offline grant is issued ONLY after an online authenticated read and is scoped to cached trips',()=>{
  const s=offlineAuthScope({online:true});
  assert.equal(s.context.rememberOfflineSessionGrant('user-a'),true);
  const grant=JSON.parse(s.values.get('freya-offline-session-grant-v1'));
  assert.equal(grant.userId,'user-a');
  assert.equal(s.context.readOfflineSessionGrant().userId,'user-a');
  assert.equal(s.context.rememberOfflineSessionGrant('user-b'),false);
  s.mock.navigator.onLine=false;
  assert.equal(s.context.rememberOfflineSessionGrant('user-a'),false);
  const noTrips=offlineAuthScope({online:true,withTrips:false});
  noTrips.context.rememberOfflineSessionGrant('user-a');
  assert.equal(noTrips.context.readOfflineSessionGrant(),null);
  const noToken=offlineAuthScope({online:true,sessionToken:false});
  assert.equal(noToken.context.rememberOfflineSessionGrant('user-a'),false);
});

test('Cold expired-token recovery permits ONLY local read-only reentry; stale or missing grants fail closed',()=>{
  const s=offlineAuthScope({online:true});
  s.context.rememberOfflineSessionGrant('user-a');
  assert.equal(s.context.restoreOfflineReadOnlySession(),false,'Online cannot use local grant to bypass sign-in');
  s.mock.navigator.onLine=false;s.mock.session=null;
  assert.equal(s.context.restoreOfflineReadOnlySession(),true);
  assert.equal(s.restored.length,1);
  assert.equal(s.restored[0].offlineOnly,true);
  assert.equal(s.restored[0].user.id,'user-a');
  assert.equal(s.restored[0].access_token,undefined);
  assert.equal(s.context.restoreOfflineReadOnlySession(),true);
  const expired=JSON.parse(s.values.get('freya-offline-session-grant-v1'));
  expired.verifiedAt=Date.now()-31*24*60*60*1000;
  s.values.set('freya-offline-session-grant-v1',JSON.stringify(expired));
  assert.equal(s.context.readOfflineSessionGrant(),null);
  const bad=offlineAuthScope({online:false});
  bad.values.set('freya-offline-session-grant-v1',JSON.stringify({version:1,userId:'other',verifiedAt:Date.now()}));
  assert.equal(bad.context.restoreOfflineReadOnlySession(),false);
});

test('Explicit logout revokes the local grant even when offline; no auto reentry',()=>{
  const s=offlineAuthScope({online:true});
  s.context.rememberOfflineSessionGrant('user-a');
  s.mock.navigator.onLine=false;
  assert.equal(s.context.restoreOfflineReadOnlySession(),true);
  assert.equal(s.context.clearOfflineSessionGrant('user-a'),true);
  assert.equal(s.context.readOfflineSessionGrant(),null);
  // Storage release in another tab must also block a read-only session.
  assert.match(html,/event\.key===OFFLINE_AUTH_GRANT_KEY&&!event\.newValue&&offlineReadOnlySession/);
  assert.match(html,/if\(event==='SIGNED_OUT'\)\{\s*if\(restoreOfflineReadOnlySession\(\)\)return/);
  assert.match(html,/clearOfflineSessionGrant\(userId\)/);
  assert.match(html,/if\(offlineReadOnlySession\)\{/);
  assert.match(html,/if\(navigator\.onLine!==false\)void validateOfflineSessionAfterReconnect\(\)/);
});

test('Offline read-only mode blocks write paths until Supabase getUser has validated reconnection',()=>{
  assert.match(html,/function connectionUnavailable\(\)\{return .*offlineReadOnlySession/);
  assert.match(html,/if\(checked\.error\)throw checked\.error/);
  assert.match(html,/checked\.data\?\.user\?\.id!==previousId/);
  assert.match(html,/offlineReadOnlySession=false;\s*await renderSession\(data\.session\)/);
  assert.match(html,/offlineAuthNetworkError\(error\)/);
  assert.match(html,/Per iniciar sessió cal connexió a Internet/);
  assert.match(html,/const networkAbsent=navigator\.onLine===false/);
  assert.match(html,/await db\.auth\.signOut\(\{scope:networkAbsent\?'local':'global'\}\)/);
  assert.match(html,/finally\{\s*offlineReadOnlySession=false;\s*await renderSession\(null\)/);
  assert.match(html,/const OFFLINE_AUTH_GRANT_MAX_AGE_MS=30\*24\*60\*60\*1000/);
});

test('Offline documents require explicit download, encrypted account-scoped IndexedDB and bounded storage',()=>{
  assert.match(html,/const OFFLINE_DOC_DB='freya-offline-private-documents-v1'/);
  assert.match(html,/crypto\.subtle\.generateKey\(\{name:'AES-GCM',length:256\},false/);
  assert.match(html,/crypto\.subtle\.encrypt\(\{name:'AES-GCM',iv\},key,bytes\)/);
  assert.match(html,/crypto\.subtle\.decrypt\(\{name:'AES-GCM',iv:new Uint8Array\(row.iv\)\},key,row.ciphertext\)/);
  assert.match(html,/const OFFLINE_DOC_PER_FILE=15\*1024\*1024/);
  assert.doesNotMatch(html,/const OFFLINE_DOC_(?:ACCOUNT_LIMIT|TRIP_LIMIT|MAX_COUNT)=/);
  assert.match(html,/data-offline-save/);
  assert.match(html,/\.download\(doc\.file_path,\{\},\s*\{signal:controller\.signal\}\)/);
  assert.doesNotMatch(html.slice(html.indexOf('async function offlineDocSaveBlob'),html.indexOf('async function offlineDocGetBlob')),/signedUrl|createSignedUrl/);
});
test('Offline documents are not served by the service worker, and blob links are revoked',()=>{
  assert.doesNotMatch(worker,/offline-private-documents|offline-docs\/.*cache/);
  assert.match(html,/URL\.revokeObjectURL\(documentViewerObjectUrl\)/);
  const auth=html.slice(html.indexOf('function handleAuthStateChange('));
  assert.match(auth,/if\(event==='SIGNED_OUT'\)\{/);
  assert.match(auth,/if\(restoreOfflineReadOnlySession\(\)\)return;/);
  assert.match(auth,/restoreOfflineWhenAuthServerUnreachable\(\)\.then\(restored=>/);
  assert.match(auth,/if\(generation!==authEventGeneration\|\|restored\|\|offlineReadOnlySession\)return;/);
  assert.match(auth,/clearOfflineUserData\(session\?\.user\?\.id\|\|lastAuthenticatedUserId\|\|grant\.userId\)/);
  assert.match(html,/if\(!grant\|\|\(session\?\.user\?\.id&&session\.user\.id!==grant\.userId\)\)return false;/);
  assert.match(html,/clearOfflineDocumentUserData\(userId\)/);
  assert.match(html,/offlineDocEpoch\+\+/);
});

test('Concurrent tabs elect one CryptoKey atomically and enforce quotas in IDB transaction',()=>{
  const start=html.indexOf('async function offlineDocKey('),end=html.indexOf('function offlineDocType(',start);
  const source=html.slice(start,end);
  assert.match(source,/store\.get\(userId\)/);
  assert.match(source,/if\(request\.result\)output\(request\.result\)/);
  assert.match(source,/store\.add\(generated,userId\)/);
  const atomic=html.slice(html.indexOf('function offlineDocAtomicSave('),html.indexOf('async function offlineDocSaveBlob('));
  assert.match(atomic,/store\.get\(row\.key\)/);
  assert.match(atomic,/extra>available/);
  assert.match(atomic,/QuotaExceededError/);
  assert.match(atomic,/offlineDocPruneTrip/);
  assert.match(html,/offlineDocPruneTrip\(vaultScope,serverDocs\)/);
  assert.match(html,/id="parkingSavePhotoOffline"/);
  assert.match(html,/offlineDocSaveBlob\(scope,parkingOfflinePhotoDocument\(path\),data\)/);
  assert.match(html,/offlineDocGetBlob\(scope,parkingOfflinePhotoDocument\(path\)\)/);
  assert.match(html,/await renderParkingPhoto\(row\.photo_path,tripId,generation\)/);
  assert.match(html,/row\.documentId!=='freya-parking-photo-v1'/);
});

test('Offline parking loads cached document metadata and restores its reservation action',async()=>{
  const snippet=html.slice(html.indexOf('async function loadParking(){'),html.indexOf('function parkingPayload('));
  const doc={id:'res-1',title:'Reserva aparcament',file_path:'t/reserva.pdf',mime_type:'application/pdf'};
  let metadataLoads=0,renderCalls=0,remoteCalls=0;
  const $=()=>({classList:{toggle(){}},textContent:'',disabled:false});
  const ctx=vmModule.createContext({
    trip:{id:'t'},session:{user:{id:'u'}},tripLoadGeneration:1,parkingLoadsPending:0,
    parkingRow:null,documentRows:[],offlineSnapshotActive:false,offlineSnapshotSavedAt:null,
    isLondonTrip:()=>false,connectionUnavailable:()=>true,
    readOfflineTripSnapshot:()=>({parkingRow:{parking_name:'Aeroport'}}),
    tripRequestIsCurrent:()=>true,setParkingControlsDisabled:()=>{},parkingMessage:()=>{},
    parkingValue:()=>{},parkingText:()=>{},parkingSpotLabel:()=>'',updateParkingMap:()=>{},
    renderParkingPhoto:async()=>{},updateConnectivityBanner:()=>{},$,
    loadDocuments:async()=>{metadataLoads++;ctx.documentRows=[doc];return [doc]},
    updateParkingReservationUi:async()=>{renderCalls++;assert.equal(ctx.documentRows[0]?.id,'res-1')},
    db:{from:()=>{remoteCalls++;throw Error('unexpected network')}} 
  });
  vmModule.runInContext(snippet,ctx);
  await ctx.loadParking();
  assert.equal(metadataLoads,1);assert.equal(renderCalls,1);assert.equal(remoteCalls,0);
});

test('Encrypted parking reservation preview opens offline without a second download, and is cleared',async()=>{
  const helper=html.slice(html.indexOf('function clearParkingReservationPreview(){'),html.indexOf('function parkingOfflinePhotoDocument('));
  const fn=html.slice(html.indexOf('async function updateParkingReservationUi('),html.indexOf("$('parkingOpenDocuments').onclick=",html.indexOf('async function updateParkingReservationUi(')));
  const doc={id:'res-1',title:'Reserva aparcament',file_path:'t/reserva.png',mime_type:'image/png'};
  const elems=new Map(),flags=new Map();
  function $(id){
    if(!elems.has(id)){
      const present=new Set();flags.set(id,present);
      elems.set(id,{src:'',textContent:'',onclick:null,
        classList:{add:v=>present.add(v),remove:v=>present.delete(v)},
        removeAttribute(name){if(name==='src')this.src=''}
      });
    }
    return elems.get(id);
  }
  let downloads=0,opens=0;const revoked=[];
  const ctx=vmModule.createContext({
    parkingReservationObjectUrl:null,parkingReservationRenderSequence:0,documentRows:[doc],
    $,findParkingReservationDocument:()=>doc,parkingText:(id,v)=>{$(id).textContent=v},
    connectionUnavailable:()=>true,offlineDocScope:()=>({userId:'u',tripId:'t'}),
    offlineDocScopeCurrent:()=>true,tripRequestIsCurrent:()=>true,
    offlineDocGetBlob:async()=>({blob:{},mime:'image/png'}),
    openDocument:()=>{opens++},URL:{createObjectURL:()=> 'blob:local-private',revokeObjectURL:v=>revoked.push(v)},
    db:{storage:{from:()=>{downloads++;throw Error('unexpected network')}}},DOC_BUCKET:'documents'
  });
  vmModule.runInContext(helper+fn,ctx);
  await ctx.updateParkingReservationUi('t',1,true);
  assert.equal($('parkingReservationImage').src,'blob:local-private');
  assert.equal(flags.get('parkingReservationPreview').has('visible'),true);
  assert.equal(flags.get('parkingViewReservation').has('hidden'),false);
  $('parkingViewReservation').onclick();
  assert.equal(opens,1);assert.equal(downloads,0);
  ctx.clearParkingReservationPreview();
  assert.deepEqual(revoked,['blob:local-private']);
  assert.equal($('parkingReservationImage').src,'');
  assert.match(html,/if\(nextUserId!==session\?\.user\?\.id\)\{homeTripsConfirmedOwner=null;closeTripJournal\(\);closeOfflineDocManager\(\);resetBuilderUi\(\);clearParkingReservationPreview\(\)\}/);
});

test('Cold offline without a prior valid grant must show login even if Supabase auth never resolves',async()=>{
  const begin=html.lastIndexOf('if(navigator.onLine===false&&!passwordRecoveryMode){');
  const end=html.indexOf('}else if(startupSignInRequired){',begin)+1;
  assert.ok(begin>0&&end>begin);
  const piece=html.slice(begin,end),calls=[];
  const context=vmModule.createContext({
    window:{freyaBoot:{step(){}}},navigator:{onLine:false},passwordRecoveryMode:false,authInitializationResolved:false,
    restoreOfflineReadOnlySession:()=>false,
    renderSession:async(value)=>{calls.push(['renderSession',value])},
    msg:(id,message,isError)=>calls.push(['msg',id,message,isError])
  });
  vmModule.runInContext(piece,context);
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(context.authInitializationResolved,true);
  assert.equal(calls[0][0],'renderSession');
  assert.equal(calls[0][1],null,'Fail closed: do not synthesize a session');
  assert.match(calls.find(x=>x[0]==='msg')[2],/No hi ha una sessió offline autoritzada/);
});
test('Valid offline grant still opens cached data without showing login',()=>{
  const begin=html.lastIndexOf('if(navigator.onLine===false&&!passwordRecoveryMode){');
  const end=html.indexOf('}else if(startupSignInRequired){',begin)+1;
  const calls=[];
  const context=vmModule.createContext({
    window:{freyaBoot:{step(){}}},navigator:{onLine:false},passwordRecoveryMode:false,authInitializationResolved:false,
    restoreOfflineReadOnlySession:()=>{calls.push('grant');return true},
    renderSession:()=>{calls.push('login');return Promise.resolve()},
    msg:()=>calls.push('error')
  });
  vmModule.runInContext(html.slice(begin,end),context);
  assert.equal(context.authInitializationResolved,true);
  assert.deepEqual(calls,['grant']);
});
test('A stalled health probe is bounded and cannot restore over a newer auth event',async()=>{
  const begin=html.indexOf('let offlineAuthConnectivityProbe=');
  const end=html.indexOf('function offlineAuthNetworkError(',begin);
  let deadline,restored=0,lastSignal;
  const context=vmModule.createContext({
    navigator:{onLine:true},passwordRecoveryMode:false,session:null,authEventGeneration:0,
    readOfflineSessionGrant:()=>({userId:'participant'}),
    restoreOfflineReadOnlySession:confirmed=>{assert.equal(confirmed,true);restored++;return true},
    SUPABASE_URL:'https://auth.example.invalid',AbortController,
    fetch:(url,{signal})=>{assert.match(url,/\/auth\/v1\/health$/);lastSignal=signal;return new Promise(()=>{})},
    setTimeout:fn=>{deadline=fn;return 1},clearTimeout(){}
  });
  vmModule.runInContext(html.slice(begin,end),context);
  const old=context.restoreOfflineWhenAuthServerUnreachable();
  context.authEventGeneration+=1;
  context.session={user:{id:'participant'}};
  deadline();
  assert.equal(await old,false);
  assert.equal(lastSignal.aborted,true);
  assert.equal(restored,0);
  const current=context.restoreOfflineWhenAuthServerUnreachable();
  deadline();assert.equal(await current,true);assert.equal(restored,1);
});
test('An SDK/bootstrap failure cannot keep an infinite splash on the iPhone',()=>{
  const sdkIndex=html.indexOf('<script id="freyaSdk"');
  const fallbackIndex=html.indexOf('// Runs before SDK/application parsing.');
  assert.ok(fallbackIndex>0&&fallbackIndex<sdkIndex);
  assert.match(html.slice(fallbackIndex,sdkIndex),/setTimeout\(/);
  assert.match(html.slice(fallbackIndex,sdkIndex),/No cal esborrar l’app ni les còpies offline/);
  assert.match(worker,/const CACHE='freya-travel-release-6444-v133\.1'/);
});

test('Parking offline leaves read-only Veure reserva enabled while disabling edits',()=>{
  const source=html.slice(html.indexOf('function setParkingControlsDisabled('),html.indexOf('function parkingSpotLabel('));
  assert.match(source,/#parkingForm button:not\(#parkingViewReservation\)/);
  const selectors=[];
  const edits=[{id:'parkingName',disabled:false},{id:'parkingSave',disabled:false}];
  const preview={id:'parkingViewReservation',disabled:false};
  const ctx=vmModule.createContext({
    document:{querySelectorAll(selector){
      selectors.push(selector);
      return selector.includes(':not(#parkingViewReservation)')?edits:[...edits,preview];
    }}
  });
  vmModule.runInContext(source,ctx);
  ctx.setParkingControlsDisabled(true);
  assert.ok(edits.every(e=>e.disabled));
  assert.equal(preview.disabled,false,'The offline reservation viewer is never a write action');
  ctx.setParkingControlsDisabled(false);
  assert.ok(edits.every(e=>!e.disabled));
  assert.equal(selectors.length,2);
  assert.match(html,/button\.classList\.remove\('hidden'\);button\.disabled=false;\s*button\.onclick=\(\)=>openDocument\(doc\.id,documentRows,'parkingMsg'\)/);
  assert.match(worker,/const CACHE='freya-travel-release-6444-v133\.1'/);
});

test('Automatic encrypted document rules include useful screenshots and exclude travel photos',()=>{
  const a=html.indexOf('function offlineAutoEligible(');
  const b=html.indexOf('function offlineAutoExclusionKey(',a);
  assert.ok(a>0&&b>a);
  const ctx=vmModule.createContext({});
  const typeStart=html.indexOf('function offlineDocMediaType(');
  const typeEnd=html.indexOf('async function offlineDocValidBytes',typeStart);
  vmModule.runInContext(html.slice(typeStart,typeEnd)+html.slice(a,b),ctx);
  const pdf={id:'1',file_path:'a/pdf',file_name:'ticket.pdf',category:'Entrada',mime_type:'application/pdf'};
  const screenshot={id:'2',file_path:'a/img',file_name:'reserva.png',category:'Reserva',mime_type:'image/png'};
  assert.equal(ctx.offlineAutoEligible(pdf),true);
  assert.equal(ctx.offlineAutoEligible(screenshot),true);
  assert.equal(ctx.offlineDocType(pdf,{type:'application/pdf; charset=binary'}),'application/pdf');
  assert.equal(ctx.offlineDocType(screenshot,{type:'application/octet-stream; name=reserva.png'}),'image/png');
  assert.equal(ctx.offlineDocType(pdf,{type:'text/html; charset=utf-8'}),null);
  assert.equal(ctx.offlineAutoEligible({...screenshot,category:'Foto'}),false);
  assert.equal(ctx.offlineAutoEligible({...pdf,mime_type:'application/zip',file_name:'trip.zip'}),false);
});
test('Automatic saves skip already encrypted files, never request ordinary photos, and honor account exclusions',async()=>{
  const start=html.indexOf('async function offlineDocPrepareCopy(');
  const end=html.indexOf('async function prepareOfflineDocument(',start);
  assert.ok(start>=0&&end>start);
  const paths=[],written=[],records=new Map(),errors=new Map(),busy=new Map();
  const docs=[
    {id:'pdf',file_path:'trip/a.pdf',mime_type:'application/pdf',category:'Reserva'},
    {id:'photo',file_path:'trip/photo.jpg',mime_type:'image/jpeg',category:'Foto'},
    {id:'excluded',file_path:'trip/skip.png',mime_type:'image/png',category:'Reserva'}
  ];
  const scope={userId:'u',tripId:'trip',generation:1,epoch:0};
  const ctx=vmModule.createContext({
    offlineDocScopeCurrent:()=>true,connectionUnavailable:()=>false,offlineAutoEnabled:()=>true,
    offlineAutoEligible:d=>d.category!=='Foto',offlineDocMayAutoPrepare:(_s,d)=>d.id!=='excluded',
    offlineAutoTag:(_s,d)=>d.id+':'+d.file_path,
    offlineAutoErrors:errors,offlineAutoBusy:busy,offlineDocStatus:async()=>{},
    offlineDocDatabase:async()=>({}),offlineDocId:(_u,_t,id)=>id,
    offlineDocRead:async(_db,_store,key)=>records.get(key)||null,
    offlineDocKey:async()=>({}),offlineDocHasCopy:async(_scope,doc,row)=>row?.filePath===doc.file_path,
    offlineDocEnqueue:job=>job(),offlineDocRememberCard(){},offlineDocErrorMessage:error=>{throw error},
    documentRows:docs,AbortController,setTimeout,clearTimeout,parkingDocumentScore:()=>0,dashboardText:key=>key,
    DOC_BUCKET:'trip-documents',
    db:{storage:{from:()=>({download:async path=>{paths.push(path);return {data:{size:10},error:null}}})}},
    offlineDocSaveBlob:async(_scope,doc)=>{written.push(doc.id);records.set(doc.id,{filePath:doc.file_path})}
  });
  vmModule.runInContext(html.slice(start,end),ctx);
  await ctx.autoPrepareOfflineDocuments(scope,docs);
  await ctx.autoPrepareOfflineDocuments(scope,docs);
  assert.deepEqual(paths,['trip/a.pdf']);
  assert.deepEqual(written,['pdf']);
});
test('Offline auto-save is opt-out per account and removes no cloud originals',()=>{
  assert.match(html,/offlineAutoEnabled\(\)/);
  assert.match(html,/OFFLINE_AUTO_DOCS_PREF\+session\.user\.id/);
  assert.match(html,/offlineAutoSetIgnored\(scope,id,true\)/);
  assert.match(html,/offlineDocEnqueue\(\(\)=>offlineDocPruneTrip\(vaultScope,serverDocs\)\)/);
  assert.match(html,/offlineDocSaveBlob\(vaultScope,visibleInserted,file\)/);
  assert.match(html,/id="parkingSaveReservationOffline"/);
  assert.match(html,/save\.onclick=\(\)=>prepareOfflineDocument\(doc.id,'parkingMsg'\)/);
  assert.match(html,/data-offline-state=/);
});

test('Auto-save errors are retried after reconnection and parking refreshes its viewer',()=>{
  assert.match(html,/offlineAutoErrors\.clear\(\); \/\/ Retry pending downloads after reconnection/);
  assert.match(html,/await offlineDocPrepareCopy\(scope,doc\);\s*if\(offlineDocScopeCurrent\(scope\)&&parkingDocumentScore\(doc\)>0\)void updateParkingReservationUi/);
  assert.match(html,/await offlineDocEnqueue\(async\(\)=>\{\s*if\(!await offlineDocForget\(scope,id\)\)return/);
});

test('Offline storage follows the current browser estimate with headroom and falls back to IndexedDB',async()=>{
  const start=html.indexOf('async function offlineDocAvailableBytes(');
  const end=html.indexOf('function offlineDocSize(',start);
  const storage={estimate:async()=>({quota:100*1048576,usage:40*1048576})};
  const ctx=vmModule.createContext({navigator:{storage}});
  vmModule.runInContext(html.slice(start,end),ctx);
  assert.equal(await ctx.offlineDocAvailableBytes(),50*1048576);
  storage.estimate=async()=>({quota:100*1048576,usage:99*1048576});
  assert.equal(await ctx.offlineDocAvailableBytes(),0);
  storage.estimate=async()=>({quota:1024*1048576,usage:700*1048576});
  assert.equal(await ctx.offlineDocAvailableBytes(),292*1048576);
  storage.estimate=async()=>{throw Error('unavailable')};
  assert.equal(await ctx.offlineDocAvailableBytes(),null);
});
test('A document can override the trip protection and protected copies ignore the auto-save preference',()=>{
  const start=html.indexOf('function offlineDocProtected(');
  const end=html.indexOf('async function offlineDocAvailableBytes(',start);
  const ctx=vmModule.createContext({offlineDocPolicy:()=>({always:true,docs:{unprotected:false}}),
    offlineAutoEnabled:()=>false,offlineAutoIgnored:()=>true});
  vmModule.runInContext(html.slice(start,end),ctx);
  assert.equal(ctx.offlineDocMayAutoPrepare({}, {id:'inherited'}),true);
  assert.equal(ctx.offlineDocMayAutoPrepare({}, {id:'unprotected'}),false);
  assert.equal(ctx.offlineDocProtected({always:false,docs:{pin:true}},'pin'),true);
});

test('Reconnection retains read-only mode until getUser confirms the same user',async()=>{
  const begin=html.indexOf('async function validateOfflineSessionAfterReconnect(){');
  const end=html.indexOf("window.addEventListener('online'",begin);
  const finish=html.indexOf('function finishStartupSignIn(){');
  assert.ok(begin>=0&&end>begin);
  const validate=html.slice(begin,end);
  let resolveUser;
  const userCheck=new Promise(resolve=>{resolveUser=resolve});
  const events=[];
  const ctx=vmModule.createContext({
    offlineReadOnlySession:true,offlineSessionRevalidating:false,tripJournalController:null,
    navigator:{onLine:true},session:{user:{id:'local-owner'}},
    startupSignInRequired:true,URL,location:{href:'https://test/freya-travel/?view=tickets&freya_auth_recovery=1#saved'},
    history:{replaceState:(_state,_title,url)=>events.push(['route',url])},setTimeout:fn=>fn(),
    restoreOfflineWhenAuthServerUnreachable:async()=>false,
    db:{auth:{
      getSession:async()=>({data:{session:{user:{id:'local-owner'},access_token:'fresh-online-token'}},error:null}),
      getUser:()=>userCheck,initialize:async()=>events.push(['initialize'])
    }},
    renderSession:async value=>events.push(['render',value?.user?.id]),
    refreshAfterReconnect:async()=>events.push(['refresh']),
    connectionUnavailable:()=>false,updateConnectivityBanner:()=>events.push(['status']),
    clearOfflineUserData:id=>events.push(['clear',id]),
    msg:()=>events.push(['message']),
    offlineAuthNetworkError:()=>false
  });
  vmModule.runInContext(validate+html.slice(finish,html.indexOf('db.auth.onAuthStateChange(',finish)),ctx);
  const pending=ctx.validateOfflineSessionAfterReconnect();
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(ctx.offlineReadOnlySession,true,'A token from getSession alone must not grant writes');
  assert.deepEqual(events,[],'No online data may render before getUser verification');
  resolveUser({data:{user:{id:'local-owner'}},error:null});
  await pending;
  assert.equal(ctx.offlineReadOnlySession,false);
  assert.equal(ctx.startupSignInRequired,false);
  assert.deepEqual(events.slice(0,4),[['route','https://test/freya-travel/?view=tickets#saved'],['initialize'],['render','local-owner'],['refresh']]);
  assert.equal(ctx.offlineSessionRevalidating,false);
});

test('Reconnection rejects a different account and never restores old local access',async()=>{
  const begin=html.indexOf('async function validateOfflineSessionAfterReconnect(){');
  const end=html.indexOf("window.addEventListener('online'",begin);
  const events=[];
  const ctx=vmModule.createContext({
    offlineReadOnlySession:true,offlineSessionRevalidating:false,
    navigator:{onLine:true},session:{user:{id:'owner'}},
    restoreOfflineWhenAuthServerUnreachable:async()=>false,
    db:{auth:{
      getSession:async()=>({data:{session:{user:{id:'owner'},access_token:'jwt'}},error:null}),
      getUser:async()=>({data:{user:{id:'other'}},error:null})
    }},
    renderSession:async value=>events.push(['render',value]),
    refreshAfterReconnect:async()=>events.push(['refresh']),
    connectionUnavailable:()=>false,updateConnectivityBanner:()=>{},
    clearOfflineUserData:id=>events.push(['clear',id]),
    msg:()=>events.push(['message']),
    offlineAuthNetworkError:()=>false
  });
  vmModule.runInContext(html.slice(begin,end),ctx);
  await ctx.validateOfflineSessionAfterReconnect();
  assert.deepEqual(events.filter(e=>e[0]==='clear'),[['clear','owner']]);
  assert.equal(events.filter(e=>e[0]==='render')[0][1],null);
  assert.equal(events.some(e=>e[0]==='refresh'),false);
  assert.equal(ctx.offlineReadOnlySession,false);
});

test('Reconnection network failure never destroys the authorized local grant',async()=>{
  const begin=html.indexOf('async function validateOfflineSessionAfterReconnect(){');
  const end=html.indexOf("window.addEventListener('online'",begin);
  const calls=[];
  const ctx=vmModule.createContext({
    offlineReadOnlySession:true,offlineSessionRevalidating:false,
    navigator:{onLine:true},session:{user:{id:'owner'}},
    restoreOfflineWhenAuthServerUnreachable:async()=>false,
    db:{auth:{getSession:async()=>{throw Error('Failed to fetch')},getUser:async()=>{throw Error('Should not verify')}}},
    renderSession:async()=>calls.push('render'),refreshAfterReconnect:async()=>calls.push('refresh'),
    connectionUnavailable:()=>true,updateConnectivityBanner:()=>{},
    clearOfflineUserData:()=>calls.push('clear'),msg:()=>calls.push('message'),
    offlineAuthNetworkError:e=>/fetch/i.test(e.message)
  });
  vmModule.runInContext(html.slice(begin,end),ctx);
  await ctx.validateOfflineSessionAfterReconnect();
  assert.equal(ctx.offlineReadOnlySession,true);
  assert.deepEqual(calls,[]);
  assert.equal(ctx.offlineSessionRevalidating,false);
});
