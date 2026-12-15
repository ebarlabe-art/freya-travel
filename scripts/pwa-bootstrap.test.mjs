import test from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import {readFile} from 'node:fs/promises';
const html=await readFile(new URL('../index.html',import.meta.url),'utf8'),worker=await readFile(new URL('../sw.js',import.meta.url),'utf8');
function shell(fetch,source=worker){
 const handlers={},cached={status:200,body:'known shell'},puts=[];
 let abort;
 const c=vm.createContext({URL,AbortController,fetch,setTimeout:fn=>{abort=fn;return 1},clearTimeout(){},
  self:{location:new URL('https://test/freya-travel/sw.js'),addEventListener:(n,h)=>handlers[n]=h},
  caches:{open:async()=>({match:async()=>cached,put:async(...args)=>puts.push(args)})}});
 vm.runInContext(source,c);return {c,handlers,cached,puts,abort:()=>abort()};
}
test('shell/SDK HTTP errors return known cached response, never cache a 503',async()=>{
 const h=shell(async()=>({ok:false,status:503}));
 assert.equal(await h.c.shellResponse('request','key'),h.cached);assert.equal(h.puts.length,0);
});
test('stalled shell request is aborted and recovers cache within the bounded deadline',async()=>{
 const h=shell((_r,{signal})=>new Promise((_resolve,reject)=>signal.addEventListener('abort',()=>reject(Error('aborted')))));
 const pending=h.c.shellResponse('request','key');h.abort();assert.equal(await pending,h.cached);
});
test('navigation falls back when the HTML body stalls after successful headers',async()=>{
 let bodyOpened;
 const started=new Promise(resolve=>{bodyOpened=resolve});
 const h=shell(async(_request,{signal})=>new Response(new ReadableStream({
  start(controller){
   signal.addEventListener('abort',()=>controller.error(signal.reason),{once:true});
   bodyOpened();
  },
 }),{status:200,headers:{'Content-Type':'text/html'}}));
 h.c.caches.open=async()=>({
  match:async()=>h.cached,
  put:async(key,response)=>{await response.text();h.puts.push([key,response])},
 });
 let pending;
 h.handlers.fetch({request:{method:'GET',mode:'navigate',destination:'document',url:'https://test/freya-travel/'},respondWith:value=>pending=value});
 await started;
 h.abort();
 assert.equal(await pending,h.cached);
 assert.equal(h.puts.length,0);
});
test('worker does not intercept sibling app resources',()=>{
 const h=shell(()=>{throw Error('unexpected fetch')});let captured=false;
 h.handlers.fetch({request:{method:'GET',url:'https://test/another-app/app.js',destination:'script'},respondWith:()=>{captured=true}});assert.equal(captured,false);
});
function bootstrap(){
 const listeners={},timers=[],children=[];let redirected;
 const splash={classList:{remove(){},add(){}},replaceChildren(){children.length=0},appendChild:c=>children.push(c)};
 const ctx=vm.createContext({URL,Promise,Date,navigator:{},location:{href:'https://test/freya-travel/?view=password-recovery#type=recovery',replace:u=>redirected=u},
  document:{getElementById:()=>splash,createElement:()=>({style:{}})},setTimeout:fn=>{timers.push(fn);return timers.length},clearTimeout(){}});
 ctx.window=ctx;ctx.addEventListener=(name,fn)=>listeners[name]=fn;
 const start=html.indexOf('// Runs before SDK/application parsing.');vm.runInContext(html.slice(start,html.indexOf('</script>',start)),ctx);
 return {ctx,listeners,timers,children,redirect:()=>redirected};
}
test('pre-SDK watchdog identifies pending session without inventing auth or exposing errors',()=>{
 const h=bootstrap();h.ctx.freyaBoot.step('session');h.timers.at(-1)();
 const text=h.children.map(c=>c.textContent).join(' ');
 assert.match(text,/sessió no ha acabat/);assert.match(text,/pwa-session-recovery-v133\.1 · session/);
 assert.equal(h.children.at(-1).id,'retryFreyaBoot');
 h.children.at(-1).onclick();const u=new URL(h.redirect());assert.equal(u.searchParams.get('view'),'password-recovery');assert.equal(u.hash,'#type=recovery');assert.ok(u.searchParams.has('freya_boot_retry'));
 assert.equal(u.searchParams.has('freya_auth_recovery'),false);
});
test('session timeout invokes local recovery and provides a deliberate fresh-sign-in entry',()=>{
 const h=bootstrap();let calls=0;
 h.ctx.location.href='https://test/freya-travel/?view=itinerary#saved-tab';
 h.ctx.freyaBoot.allowSessionRecovery();h.ctx.freyaBoot.step('session',()=>calls++);h.timers.at(-1)();
 assert.equal(calls,1);assert.equal(h.redirect(),undefined,'no automatic reload');
 assert.equal(h.children.at(-1).textContent,'Inicia sessió de nou');
 h.children.at(-1).onclick();const target=new URL(h.redirect());
 assert.equal(target.searchParams.get('freya_auth_recovery'),'1');
 assert.equal(target.searchParams.get('view'),'itinerary');assert.equal(target.hash,'#saved-tab');
});
test('parse/init error recovery never prints exception content and stops after successful entry',()=>{
 const h=bootstrap();h.ctx.freyaBoot.step('app');h.listeners.error({error:Error('secret-personal-data')});
 const text=h.children.map(c=>c.textContent).join(' ');assert.match(text,/iniciar aquesta versió/);assert.doesNotMatch(text,/secret-personal-data/);
 h.ctx.freyaBoot.ready();h.children.length=0;h.listeners.error({error:Error('later')});assert.equal(h.children.length,0);
});
test('legacy worker retirement preserves caches; bootstrap never deletes local state',async()=>{
 const old=await readFile(new URL('../freya-travel-v1.5/sw.js',import.meta.url),'utf8');assert.doesNotMatch(old,/caches\.delete/);assert.match(old,/registration\.unregister/);
 const start=html.indexOf('// Runs before SDK/application parsing.');assert.doesNotMatch(html.slice(start,html.indexOf('</script>',start)),/localStorage\.(clear|removeItem)|indexedDB\.deleteDatabase|caches\.delete/);
});

test('storage quota/cache failure cannot discard a successful online shell response',async()=>{
 const response=new Response('complete online shell'),h=shell(async()=>response);
 h.c.caches.open=async()=>{throw Error('quota')};
 assert.equal(await (await h.c.shellResponse('request','key',true)).text(),'complete online shell');
});

test('regression reproduced: previous worker delivered HTTP 503 instead of its cached entry',async()=>{
 const previous=await readFile(new URL('./fixtures/pwa-sw-v20.js',import.meta.url),'utf8');
 const response={ok:false,status:503};
 for(const [source,expected] of [[previous,503],[worker,200]]){
  const h=shell(async()=>response,source);let pending;
  h.handlers.fetch({request:{method:'GET',mode:'navigate',destination:'document',url:'https://test/freya-travel/'},respondWith:value=>pending=value});
  assert.equal((await pending).status,expected);
 }
});

test('PWA browser harness waits for resolved async conditions and fails on false/errors',async()=>{
 const source=await readFile(new URL('./check-pwa-bootstrap-browser.mjs',import.meta.url),'utf8');
 const helper=source.slice(source.indexOf('async function waitForAsyncCondition('),source.indexOf('let writes=0;'));
 const wait=vm.runInNewContext(helper+';waitForAsyncCondition',{assert,Date,setTimeout});
 let attempts=0;
 const page={evaluate:async(predicate,arg)=>predicate(arg)};
 await wait(page,async expected=>++attempts>=expected,3,{timeout:1000});
 assert.equal(attempts,3,'a Promise resolving false must not finish the wait');
 await assert.rejects(wait(page,async()=>false,null,{timeout:1}),/Timed out/);
 await assert.rejects(wait(page,async()=>{throw Error('synthetic browser failure')}),/synthetic browser failure/);
});
