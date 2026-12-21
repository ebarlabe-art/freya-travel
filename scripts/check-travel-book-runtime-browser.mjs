// Exercises the actual Pages build, not an extracted or rewritten HTML fixture.
// Playwright is test tooling only; CI installs it outside the application package.
import assert from 'node:assert/strict';
import {readFile,mkdir} from 'node:fs/promises';
import {createServer} from 'node:http';
import {resolve,extname,sep} from 'node:path';
import {pathToFileURL,fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
const dist=resolve(process.env.PAGES_DIST||resolve(root,'dist'));
const engines=await import(process.env.PLAYWRIGHT_MODULE?pathToFileURL(process.env.PLAYWRIGHT_MODULE).href:'playwright');
const mime={'.html':'text/html','.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.png':'image/png','.webmanifest':'application/manifest+json'};
const missing=[];
const server=createServer(async(req,res)=>{
  const pathname=new URL(req.url,'http://localhost').pathname;
  const file=resolve(dist,decodeURIComponent(pathname.replace(/^\/freya-travel\//,''))||'index.html');
  if(!pathname.startsWith('/freya-travel/')||!file.startsWith(dist+sep)){res.writeHead(404).end();return}
  try{const body=await readFile(file);res.writeHead(200,{'Content-Type':mime[extname(file)]||'application/octet-stream','Cache-Control':'no-store'}).end(body)}
  catch{missing.push(pathname);res.writeHead(404,{'Content-Type':'text/html'}).end('Not found')}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const origin=`http://127.0.0.1:${server.address().port}`,url=origin+'/freya-travel/';
const browser=await engines[process.env.TRAVEL_BOOK_ENGINE||'chromium'].launch({headless:true,...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{})});
const apis=['travelBookProposalApi','travelBookBatchApi','travelBookEditorApi'];
async function context(options={}){
  const ctx=await browser.newContext(options);
  // Keep this packaging test independent of CDN availability and never access production data.
  await ctx.route('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2',route=>route.fulfill({path:resolve(root,'node_modules/@supabase/supabase-js/dist/umd/supabase.js'),contentType:'text/javascript'}));
  await ctx.route('https://otueskpksylzvkhldoft.supabase.co/**',route=>route.abort());
  return ctx;
}
try{
  // #213: real DOM events and encrypted browser storage; synthetic RPC receipts only.
  const saveCtx=await context({locale:'ca-ES',serviceWorkers:'block',viewport:{width:390,height:844}}),savePage=await saveCtx.newPage();
  let saved=null,version=1,failing=false,loseReceipt=false;const receipts=new Map(),requests=[];
  await saveCtx.route('**/rest/v1/rpc/save_travel_book_compositions_v1',async route=>{
   if(route.request().method()==='OPTIONS')return route.fulfill({status:204,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'POST, OPTIONS'}});
   const body=route.request().postDataJSON();requests.push(body);
   const reply=data=>route.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify(data)});
   if(failing)return route.fulfill({status:503,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify({message:'Synthetic unavailable'})});
   if(receipts.has(body.p_operation_id))return reply(receipts.get(body.p_operation_id));
   assert.equal(body.p_changes[0].expected_version,version);
   saved=structuredClone(body.p_changes[0].document);version++;
   const result={compositions:[{composition_id:saved.composition_id,version}]};receipts.set(body.p_operation_id,result);
   if(loseReceipt){loseReceipt=false;return route.abort('failed')}
   return reply(result);
  });
  async function openEditor(recover=false){
   await savePage.evaluate(async({saved,version,recover})=>{
    const id=n=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0');
    session={user:{id:id(90)}};trip={id:id(91),experience_key:null};
    const api=await travelBookProposalApi(),editor=await travelBookEditorApi(),book={id:id(92)};
    let proposal=api.buildInitialTravelBookProposal({trip_id:trip.id,book_id:book.id,photos:[93,97,98].map(n=>({asset_id:id(n),status:'ready'}))});
    proposal.sections.forEach(s=>s.pages.forEach(p=>delete p.editorial_format));
    const visuals=new Map([93,97,98].map((n,i)=>[id(n),'data:image/svg+xml,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="120" height="90"><rect width="120" height="90" fill="${['#b6c9a3','#e2bf95','#bba7cf'][i]}"/><text x="12" y="48" font-size="18">Foto ${i+1}</text></svg>`)]));
    let persistence={book,edition:{id:id(94)},records:[{composition_id:id(95),page_id:id(96),current_version:version,document:saved}]};
    const recovered=recover?await recoverTravelBookEdits(book,api):null;
    if(recovered){proposal=recovered.proposal;persistence=recovered.persistence;travelBookProposalState={...recovered,visuals,totalGallery:3};travelBookPendingEdits.set(travelBookEditKey(travelBookProposalState),travelBookProposalState)}
    else{proposal=editor.applyTravelBookDocuments(proposal,persistence.records);travelBookProposalState=null}
    renderTravelBookProposal(proposal,visuals,3,persistence);travelBookProposalState.api=api;
    // Match setAppView visibility; the synthetic loader bypasses its remote data fetch.
    APP_VIEWS.forEach(view=>document.getElementById(view)?.classList.toggle('hidden',view!=='travelBookView'));
    for(let el=document.getElementById('travelBookView');el;el=el.parentElement)el.classList.remove('hidden');
    document.getElementById('travelBookEditor').inert=false;
    document.querySelector('.tb-editor-settings').open=true;
    document.getElementById('travelBookDigital').disabled=false;
    if(recovered){travelBookSaveStatus(travelBookProposalState);document.getElementById('travelBookRetrySave').classList.remove('hidden')}
   },{saved,version,recover});
  }
  await savePage.goto(url,{waitUntil:'load'});await openEditor();
  // C2.5: real mobile editor using only a synthetic previously published photo excerpt.
  const journalPage=await saveCtx.newPage();
  await journalPage.goto(url,{waitUntil:'load'});
  await journalPage.evaluate(async()=>{
    const id=n=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0');
    session={user:{id:id(90)}};trip={id:id(91),experience_key:null};
    const api=await travelBookProposalApi();await travelBookEditorApi();
    const photoId=id(800),published='Una tarda per recordar';
    const proposal=api.buildInitialTravelBookProposal({trip_id:trip.id,book_id:id(801),photos:[{asset_id:photoId,status:'ready',published_caption:published,private_diary:'NO_PUBLICAR'}]});
    if(proposal.sections[0].pages[0].subtitle!==published)throw Error('Published excerpt missing in generated page');
    renderTravelBookProposal(proposal,new Map(),1,null,new Map([[photoId,[published]]]));
    travelBookProposalState.api=api;
    APP_VIEWS.forEach(view=>document.getElementById(view)?.classList.toggle('hidden',view!=='travelBookView'));
    for(let el=document.getElementById('travelBookView');el;el=el.parentElement)el.classList.remove('hidden');
    document.getElementById('travelBookEditor').inert=false;
  });
  assert.equal(await journalPage.locator('[data-tb-journal-apply]').count(),1);
  assert.equal(await journalPage.getByText('NO_PUBLICAR').count(),0);
  await journalPage.locator('.travel-book-journal-import summary').click();
  assert.match(await journalPage.locator('.travel-book-journal-import p').textContent(),/Una tarda per recordar/);
  await journalPage.locator('[data-tb-journal-draft]').fill('Text editorial revisat');
  journalPage.once('dialog',dialog=>dialog.accept());
  await journalPage.locator('[data-tb-journal-apply]').click();
  await journalPage.waitForFunction(()=>travelBookProposalState?.proposal?.sections?.[0]?.pages?.[0]?.subtitle==='Text editorial revisat');
  assert.match(await journalPage.locator('[data-tb-edit="subtitle"]').textContent(),/Text editorial revisat/);
  await journalPage.close();
  console.log('PASS C2.5 authorized photo excerpt -> editable Travel Book page, no private diary');
  // Digital album: one read-only, mobile-first reader over the same persisted proposal.
  const readerRequests=requests.length,readerSaved=structuredClone(saved);
  await savePage.locator('#travelBookDigital').click();
  await savePage.locator('#travelBookOpenReader').click();
  assert.equal(await savePage.locator('#travelBookReader').evaluate(el=>el.open),true);
  assert.equal(await savePage.locator('#travelBookReaderCounter').textContent(),'1 / 2');
  await savePage.locator('#travelBookReaderNext').click();
  assert.equal(await savePage.locator('#travelBookReaderCounter').textContent(),'2 / 2');
  assert.ok(await savePage.locator('#travelBookReaderContent .tb-reader-tile img').count()>0);
  assert.match(await savePage.locator('#travelBookReaderContent .tb-reader-paper-head h2').textContent(),/./);
  await savePage.locator('[data-tb-reader-photo]').first().click();
  assert.equal(await savePage.locator('#travelBookReaderZoom').getAttribute('aria-hidden'),'false');
  await savePage.waitForFunction(()=>{const img=document.getElementById('travelBookReaderZoomImage');return img.complete&&img.naturalWidth>0});
  await savePage.locator('#travelBookReaderZoomClose').click();
  await savePage.locator('#travelBookReaderPrev').click();
  assert.equal(await savePage.locator('#travelBookReaderCounter').textContent(),'1 / 2');
  await savePage.locator('#travelBookReaderClose').click();
  assert.equal(await savePage.locator('#travelBookReader').evaluate(el=>el.open),false);
  assert.equal(requests.length,readerRequests);
  assert.deepEqual(saved,readerSaved);
  console.log('PASS digital Travel Book: cover, reader, page navigation, full photo, close, zero writes');
  // Portable book: actual app export handler, raster fixtures only, no real user data.
  let unavailablePreviewRequests=0;
  await saveCtx.route('**/unavailable-portable-preview',route=>{
    unavailablePreviewRequests++;
    return route.fulfill({status:404,body:''});
  });
  const portableOriginalVisuals=await savePage.evaluate(()=>{
    const state=travelBookProposalState,original=[...state.visuals];
    const canvas=document.createElement('canvas');canvas.width=96;canvas.height=64;
    const ctx=canvas.getContext('2d');let i=0;
    for(const key of state.visuals.keys()){
      ctx.fillStyle=['#6750a4','#b6c9a3','#e2bf95'][i++%3];ctx.fillRect(0,0,96,64);
      state.visuals.set(key,canvas.toDataURL('image/png'));
    }
    const cover=state.proposal.cover.asset_id;
    state.visuals.set(cover,{preview:'/unavailable-portable-preview',thumbnail:state.visuals.get(cover)});
    return original;
  });
  await savePage.locator('#travelBookDigital').click();
  await savePage.locator('#travelBookPortable').click();
  await savePage.waitForFunction(()=>document.getElementById('travelBookPortable').textContent==='Desa el fitxer HTML');
  assert.equal(unavailablePreviewRequests,1);
  const portableHTML=await savePage.evaluate(()=>fetch(travelBookPortableJob.url).then(r=>r.text()));
  assert.doesNotMatch(portableHTML,/https?:\/\//);
  const portableCtx=await browser.newContext({offline:true,serviceWorkers:'block',viewport:{width:390,height:844}});
  try{
    const book=await portableCtx.newPage(),external=[];book.on('request',r=>{if(/^https?:/.test(r.url()))external.push(r.url())});
    await book.setContent(portableHTML);
    assert.equal(await book.locator('#count').textContent(),'1 / 2');
    await book.waitForFunction(()=>{const image=document.querySelector('#content img');return image?.complete&&image.naturalWidth>0});
    await book.locator('#next').click();assert.equal(await book.locator('#count').textContent(),'2 / 2');
    await book.locator('[data-tb-reader-photo]').first().click();
    await book.waitForFunction(()=>{const image=document.getElementById('zoomImage');return image.complete&&image.naturalWidth>0});
    await book.locator('#zoomClose').click();await book.locator('#prev').click();
    assert.equal(await book.locator('#count').textContent(),'1 / 2');assert.deepEqual(external,[]);
  }finally{await portableCtx.close()}
  await savePage.evaluate(()=>{
    clearTravelBookPortable();const state=travelBookProposalState;
    state.visuals.delete(state.proposal.cover.asset_id);
  });
  await savePage.locator('#travelBookPortable').click();
  await savePage.waitForFunction(()=>document.getElementById('travelBookPortableStatus').textContent.includes('Falta una fotografia'));
  assert.equal(await savePage.evaluate(()=>travelBookPortableJob),null);
  await savePage.evaluate(original=>{travelBookProposalState.visuals=new Map(original);clearTravelBookPortable()},portableOriginalVisuals);
  assert.equal(requests.length,readerRequests);assert.deepEqual(saved,readerSaved);
  console.log('PASS portable Travel Book: offline reader, embedded photos, navigation, zoom, missing-image guard, zero writes');
  // Full-size Portable regression also runs in the WebKit save-only suite.
  {
    const fixture=await savePage.evaluate(()=>{
      const canvas=document.createElement('canvas');
      canvas.width=1800;canvas.height=1200;
      const ctx=canvas.getContext('2d'),pixels=ctx.createImageData(canvas.width,canvas.height);
      let seed=12345;
      for(let y=0;y<canvas.height;y++)for(let x=0;x<canvas.width;x++){
        const offset=4*(y*canvas.width+x);
        seed=(Math.imul(seed,1664525)+1013904223)>>>0;
        const detail=(x+y)%400<120?seed>>>24:Math.floor(35+145*x/canvas.width);
        pixels.data.set([detail,Math.round(detail*0.65+65*y/canvas.height),230-detail,255],offset);
      }
      ctx.putImageData(pixels,0,0);
      return canvas.toDataURL('image/jpeg',0.98).split(',')[1];
    });
    const preview=Buffer.from(fixture,'base64'),limit=24*1024*1024;
    assert.ok(preview.length*108>limit,'The previews must exceed the old binary budget before compression');
    const fetched=[];
    await saveCtx.route('**/portable-fixture/**',route=>{
      const path=new URL(route.request().url()).pathname;
      fetched.push(path);
      return route.fulfill({status:200,contentType:'image/jpeg',body:preview});
    });
    await savePage.evaluate(()=>{
      const state=travelBookProposalState;
      window.originalPortableFixture={proposal:state.proposal,visuals:state.visuals};
      const item=i=>({asset_id:'photo-'+i,overlay_text:'Text de la foto '+i});
      const pages=Array.from({length:21},(_,index)=>({
        title:'Pàgina '+(index+1),subtitle:'Subtítol '+(index+1),creative_style:'hero_editorial',
        items:Array.from({length:index===20?8:5},(_,offset)=>item(index*5+offset+1))
      }));
      state.proposal={...state.proposal,title:'Àlbum de 108 fotos',cover:item(1),sections:[{local_date:'2026-11-26',pages}]};
      state.visuals=new Map(Array.from({length:108},(_,index)=>{
        const id='photo-'+(index+1);
        return [id,{preview:'/portable-fixture/preview/'+id,thumbnail:'/portable-fixture/thumbnail/'+id}];
      }));
      clearTravelBookPortable();
    });
    await savePage.locator('#travelBookPortable').click();
    await savePage.waitForFunction(()=>document.getElementById('travelBookPortable').textContent==='Desa el fitxer HTML',null,{timeout:120000});
    assert.deepEqual(fetched,Array.from({length:108},(_,index)=>'/portable-fixture/preview/photo-'+(index+1)));
    const [download]=await Promise.all([savePage.waitForEvent('download'),savePage.locator('#travelBookPortable').click()]);
    const path=await download.path();
    const html=await readFile(path,'utf8');
    assert.ok(Buffer.byteLength(html)<=limit,'Budget applies to the entire HTML file');
    assert.doesNotMatch(html,/https?:\/\/|portable-fixture/);
    const model=JSON.parse(html.match(/<script type="application\/json" id="bookData">([^<]+)<\/script>/)[1]);
    assert.equal(model.images.length,108);
    assert.equal(model.pages.length,22);
    assert.equal(model.pages[0].photos[0].image,0);
    assert.deepEqual(model.pages.slice(1).flatMap(page=>page.photos.map(photo=>photo.image)),Array.from({length:108},(_,i)=>i));
    assert.deepEqual(model.pages.slice(1).flatMap(page=>page.photos.map(photo=>photo.caption)),Array.from({length:108},(_,i)=>'Text de la foto '+(i+1)));
    assert.deepEqual(model.pages.slice(1).map(page=>[page.title,page.subtitle]),Array.from({length:21},(_,i)=>['Pàgina '+(i+1),'Subtítol '+(i+1)]));
    const largeOfflineCtx=await browser.newContext({offline:true,serviceWorkers:'block',viewport:{width:390,height:844}});
    try{
      const book=await largeOfflineCtx.newPage(),external=[];
      book.on('request',request=>{if(/^https?:/.test(request.url()))external.push(request.url())});
      await book.setContent(html);
      assert.equal(await book.locator('#count').textContent(),'1 / 22');
      for(let i=0;i<21;i++)await book.locator('#next').click();
      assert.equal(await book.locator('#count').textContent(),'22 / 22');
      await book.locator('[data-tb-reader-photo]').last().click();
      const zoom=await book.locator('#zoomImage').evaluate(async image=>{await image.decode();return [image.naturalWidth,image.naturalHeight]});
      assert.ok(Math.max(...zoom)>=640&&Math.max(...zoom)<=1600,'The resized photo remains suitable for zoom');
      assert.equal(await book.locator('#zoomCaption').textContent(),'Text de la foto 108');
      assert.deepEqual(external,[]);
      console.log('PASS portable large album: 108 photos, 22 pages, '+(preview.length*108/1048576).toFixed(1)+' MiB previews → '+(Buffer.byteLength(html)/1048576).toFixed(1)+' MiB HTML, offline zoom '+zoom.join('×'));
    }finally{
      await largeOfflineCtx.close();
      await download.delete();
    }
    await savePage.evaluate(()=>{
      Object.assign(travelBookProposalState,window.originalPortableFixture);
      delete window.originalPortableFixture;
      clearTravelBookPortable();
    });
    assert.equal(requests.length,readerRequests);assert.deepEqual(saved,readerSaved);
  }
  await savePage.locator('#travelBookDigitalClose').click();
  for(const [selector,value] of [['[data-tb-edit="title"]','Títol desat'],['[data-tb-edit="subtitle"]','Comentari desat'],['[data-tb-photo-edit]','Text de fotografia']]){
   await savePage.locator(selector).first().fill(value);await savePage.locator(selector).first().press('Tab');
   await savePage.waitForFunction(()=>document.getElementById('travelBookMessage').textContent==='✓ Canvis desats.');
  }
  await savePage.locator('[data-tb-template="scrapbook"]').click();
  await savePage.waitForFunction(()=>travelBookProposalState.persistence.records.every(r=>!r.dirty&&!r.pending)&&!travelBookProposalState.saving);
  await savePage.reload();await openEditor();
  assert.equal(await savePage.locator('[data-tb-edit="title"]').textContent(),'Títol desat');
  assert.equal(await savePage.locator('[data-tb-edit="subtitle"]').textContent(),'Comentari desat');
  assert.equal(await savePage.locator('[data-tb-photo-edit]').first().textContent(),'Text de fotografia');
  assert.equal(await savePage.locator('[data-tb-template="scrapbook"]').getAttribute('aria-pressed'),'true');
  console.log('PASS #213 real input/focusout: title, comment, photo text and composition survive reopening');
  // Template changes retain the persisted physical document, even with a custom crop.
  saved.elements.find(e=>e.type==='image').crop={x:.1,y:.1,width:.8,height:.8};
  saved.elements.find(e=>e.type==='image').geometry.rotation=12;
  const editorial=structuredClone(saved);
  await savePage.reload();await openEditor();
  for(const style of ['hero_editorial','narrative','scrapbook']){
   const card=savePage.locator(`[data-tb-template="${style}"]`),box=await card.boundingBox();assert.ok(box&&box.height>=44);
   await card.click();
   await savePage.waitForFunction(()=>!travelBookProposalState.saving&&travelBookProposalState.persistence.records.every(r=>!r.dirty&&!r.pending));
   assert.deepEqual({...saved,metadata:editorial.metadata},editorial);
   await savePage.reload();await openEditor();
   assert.equal(await savePage.locator(`[data-tb-template="${style}"]`).getAttribute('aria-pressed'),'true');
   assert.equal(await savePage.locator('.travel-book-page').first().getAttribute('data-creative'),style);
  }
  assert.equal(await savePage.evaluate(()=>{const tools=document.querySelector('.travel-book-page-tools').getBoundingClientRect(),page=document.querySelector('.travel-book-page').getBoundingClientRect();return tools.bottom<=page.top}),true,'Decorations must not cover the template controls');
  assert.equal(await savePage.locator('.travel-book-template-preview img').count(),9);
  await savePage.locator('.travel-book-templates').scrollIntoViewIfNeeded();
  await savePage.waitForFunction(()=>[...document.querySelectorAll('.travel-book-template-preview img')].every(img=>img.complete&&img.naturalWidth>0));

  if(process.env.RUNNER_TEMP){const directory=resolve(process.env.RUNNER_TEMP,'browser-install-logs');await mkdir(directory,{recursive:true});await savePage.locator('.travel-book-templates').screenshot({path:resolve(directory,'travel-book-templates.png')})}
  const widthEvidence=await savePage.evaluate(()=>({viewport:innerWidth,width:document.documentElement.scrollWidth,overflow:[...document.querySelectorAll('body *')].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&(r.right>innerWidth+1||r.left< -1)}).map(e=>({tag:e.tagName,id:e.id,cls:e.className,left:e.getBoundingClientRect().left,right:e.getBoundingClientRect().right})).slice(0,25)}));
  assert.ok(widthEvidence.width<=widthEvidence.viewport,JSON.stringify(widthEvidence));
  console.log('PASS #213 mobile width: '+JSON.stringify(widthEvidence));
  const beforeAppearance=structuredClone(saved),beforePreview=requests.length;
  await savePage.locator('.travel-book-personalization summary').click();
  await savePage.locator('[data-tb-appearance="0"]').selectOption('2');
  await savePage.locator('[data-tb-appearance="1"]').selectOption('2');
  await savePage.locator('[data-tb-appearance="2"]').selectOption('3');
  assert.equal(requests.length,beforePreview,'Preview must not persist');
  assert.equal(await savePage.locator('.travel-book-page').getAttribute('data-palette'),'2');
  assert.equal(await savePage.locator('.travel-book-page').evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(255, 248, 235)');
  assert.ok(await savePage.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await savePage.locator('[data-tb-appearance-save]').click();
  await savePage.waitForFunction(()=>!travelBookProposalState.saving&&travelBookProposalState.persistence.records.every(r=>!r.dirty&&!r.pending));
  assert.deepEqual({...saved,metadata:beforeAppearance.metadata},beforeAppearance);
  await savePage.reload();await openEditor();
  assert.deepEqual(JSON.parse(saved.metadata.label).v,[2,2,3]);
  assert.equal(await savePage.locator('.travel-book-page').getAttribute('data-fonts'),'3');
  await savePage.locator('.travel-book-personalization summary').click();
  await savePage.locator('[data-tb-appearance-reset]').click();
  assert.equal(await savePage.locator('.travel-book-page').getAttribute('data-fonts'),'0');
  await savePage.locator('[data-tb-appearance-save]').click();
  await savePage.waitForFunction(()=>!travelBookProposalState.saving&&travelBookProposalState.persistence.records.every(r=>!r.dirty&&!r.pending));
  assert.deepEqual(saved,beforeAppearance);
  console.log('PASS #213 personalization: preview without writes, mobile width, save/reopen, exact editorial preservation and template defaults');
  await savePage.locator('.travel-book-personalization summary').click();
  await savePage.locator('[data-tb-appearance="0"]').selectOption('4');
  await savePage.locator('[data-tb-appearance="1"]').selectOption('8');
  await savePage.locator('[data-tb-appearance-save]').click();
  await savePage.waitForFunction(()=>!travelBookProposalState.saving&&travelBookProposalState.persistence.records.every(r=>!r.dirty&&!r.pending));
  await savePage.reload();await openEditor();
  assert.deepEqual(JSON.parse(saved.metadata.label).v,[4,8,0]);
  const beforeCustom=structuredClone(saved),customWrites=requests.length;
  await savePage.locator('.travel-book-personalization summary').click();
  await savePage.locator('[data-tb-appearance="0"]').selectOption('custom');
  await savePage.locator('[data-tb-appearance="1"]').selectOption('custom');
  await savePage.locator('[data-tb-custom-color="0"]').fill('#ffffff');
  await savePage.locator('[data-tb-custom-color="1"]').fill('#ffffff');
  assert.equal(await savePage.locator('[data-tb-appearance-save]').isDisabled(),true);
  assert.match(await savePage.locator('[data-tb-appearance-status]').textContent(),/Contrast insuficient/);
  assert.equal(await savePage.evaluate(async()=>{try{await travelBookApplyPageEdit(0,0,{visual:['#ffffff','#ffffff',0]});return false}catch(e){return e.message.includes('Contrast insuficient')}}),true);
  assert.equal(requests.length,customWrites);
  assert.deepEqual(saved,beforeCustom);
  await savePage.locator('[data-tb-custom-color="1"]').fill('#123456');
  assert.equal(await savePage.locator('[data-tb-appearance-save]').isDisabled(),false);
  assert.equal(await savePage.locator('.travel-book-creative-copy h4').evaluate(el=>getComputedStyle(el).color),'rgb(255, 255, 255)');
  assert.equal(requests.length,customWrites);
  assert.ok(await savePage.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await savePage.locator('[data-tb-appearance-save]').click();
  await savePage.waitForFunction(()=>!travelBookProposalState.saving&&travelBookProposalState.persistence.records.every(r=>!r.dirty&&!r.pending));
  await savePage.reload();await openEditor();
  assert.deepEqual(JSON.parse(saved.metadata.label).v,['#ffffff','#123456',0]);
  assert.equal(await savePage.locator('.travel-book-page').evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(18, 52, 86)');
  assert.deepEqual({...saved,metadata:beforeCustom.metadata},beforeCustom);
  console.log('PASS #213 colors: expanded presets, custom preview/save/reopen, contrast rejects without writes, metadata preserved, 390px mobile');
  const writes=requests.length;saved.locks.layout=true;
  await savePage.reload();await openEditor();
  assert.equal(await savePage.locator('[data-tb-template="narrative"]').isDisabled(),true);
  assert.match(await savePage.locator('.travel-book-template-hint').textContent(),/bloquejada/);
  assert.equal(await savePage.evaluate(async()=>{try{await travelBookApplyPageEdit(0,0,{creative_style:'narrative'});return false}catch(e){return e.message.includes('bloquejada')}}),true);
  assert.equal(await savePage.locator('[data-tb-appearance="0"]').isDisabled(),true);
  assert.equal(await savePage.evaluate(async()=>{try{await travelBookApplyPageEdit(0,0,{visual:[1,1,1]});return false}catch(e){return e.message.includes('bloquejada')}}),true);
  assert.equal(await savePage.evaluate(async()=>{try{await travelBookApplyPageEdit(0,0,{visual:['#000000','#ffffff',0]});return false}catch(e){return e.message.includes('bloquejada')}}),true);
  assert.equal(requests.length,writes);
  saved.locks.layout=false;await savePage.reload();await openEditor();
  console.log('PASS #213 templates: three visual choices, mobile target size, reload persistence, exact editorial preservation and lock rejection without writes');

  failing=true;
  await savePage.locator('[data-tb-edit="title"]').fill('Pendent recuperable');await savePage.locator('[data-tb-edit="title"]').press('Tab');
  await savePage.waitForFunction(()=>!!travelBookProposalState.persistence.records[0].error&&!travelBookProposalState.saving);
  assert.match(await savePage.locator('#travelBookMessage').textContent(),/No s’han desat/);
  await savePage.evaluate(async()=>{await travelBookProposalState.localSave});
  savePage.on('dialog',dialog=>dialog.accept());
  await savePage.reload();await openEditor(true);
  assert.equal(await savePage.locator('[data-tb-edit="title"]').textContent(),'Pendent recuperable');
  failing=false;await savePage.locator('#travelBookRetrySave').click();
  await savePage.waitForFunction(()=>document.getElementById('travelBookMessage').textContent==='✓ Canvis desats.');
  assert.equal(saved.elements.find(e=>e.role==='title').text,'Pendent recuperable');
  console.log('PASS #213 failure retains encrypted pending edits through reload; retry persists them');
  loseReceipt=true;const beforeVersion=version;
  await savePage.locator('[data-tb-edit="title"]').fill('Resposta perduda');await savePage.locator('[data-tb-edit="title"]').press('Tab');
  await savePage.waitForFunction(()=>!!travelBookProposalState.persistence.records[0].error&&!travelBookProposalState.saving);
  const original=requests.at(-1);await savePage.locator('#travelBookRetrySave').click();
  await savePage.waitForFunction(()=>document.getElementById('travelBookMessage').textContent==='✓ Canvis desats.');
  assert.deepEqual(requests.at(-1),original);assert.equal(version,beforeVersion+1);
  console.log('PASS #213 lost server receipt retries the same operation without duplicate version');
  // Use wide glyphs within the caption limit so the mobile collage clips across fonts.
  const clippedCaption=savePage.locator('[data-tb-photo-edit]').first();
  const wideCaption='WWWWW '.repeat(20).trim();
  await clippedCaption.fill(wideCaption);
  await clippedCaption.press('Tab');
  await savePage.waitForFunction(()=>document.getElementById('travelBookMessage').textContent==='✓ Canvis desats.');
  const clipWrites=requests.length;
  await savePage.locator('#travelBookExport').click();
  const clip=await clippedCaption.evaluate(async el=>{
   await document.fonts.ready;
   return {text:el.textContent,height:el.clientHeight,contentHeight:el.scrollHeight,overflow:getComputedStyle(el).overflowY};
  });
  assert.equal(clip.text,wideCaption);
  assert.ok(clip.overflow!=='visible'&&clip.contentHeight>clip.height+2,JSON.stringify(clip));
  await savePage.locator('#travelBookPreparePrint').click();
  await savePage.waitForFunction(()=>document.getElementById('travelBookMessage').textContent.includes('text que no cap'));
  assert.equal(await savePage.locator('#travelBookPrintNow').count(),0);
  assert.equal(await savePage.locator('#travelBookPrintDialog[open] [role="status"]').textContent(),await savePage.locator('#travelBookMessage').textContent());
  assert.equal(requests.length,clipWrites,'A rejected export must not save changes');
  await savePage.locator('#travelBookPrintClose').click();
  await savePage.locator('[data-tb-photo-edit]').first().fill('Foto');
  await savePage.locator('[data-tb-photo-edit]').first().press('Tab');
  await savePage.waitForFunction(()=>document.getElementById('travelBookMessage').textContent==='✓ Canvis desats.');
  // v69: print the real visible DOM, including saved generic geometry and custom colors.
  const output=resolve(process.env.RUNNER_TEMP||'/tmp','browser-install-logs');await mkdir(output,{recursive:true});
  for(const style of ['hero_editorial','scrapbook','narrative']){
   saved.metadata.label=JSON.stringify({...JSON.parse(saved.metadata.label),style});
   saved.locks.layout=true; // Export is read-only and is allowed on locked pages.
   await savePage.reload();await openEditor();
   const snapshot=structuredClone(saved),beforePrint=requests.length,printedVersion=version;
   await savePage.locator('.travel-book-page').screenshot({path:resolve(output,'travel-book-'+style+'-screen.png')});
   await savePage.locator('#travelBookExport').click();
   await savePage.locator('#travelBookPreparePrint').click();
   await savePage.waitForFunction(()=>document.getElementById('travelBookPrintNow')||document.getElementById('travelBookMessage').classList.contains('error'));
   assert.equal(await savePage.locator('#travelBookPrintNow').count(),1,await savePage.locator('#travelBookMessage').textContent());
   assert.equal(await savePage.locator('.travel-book-print-sheet').count(),2);
   assert.equal(await savePage.evaluate(()=>{
    const source=document.querySelector('#travelBookSections .travel-book-page'),copy=document.querySelector('#travelBookPrintPages .travel-book-page');
    return ['gridTemplateColumns','width','height','transform'].every(key=>getComputedStyle(source)[key]===copy.style[key])&&source.querySelectorAll('img').length===copy.querySelectorAll('img').length;
   }),true);
   await savePage.evaluate(()=>{window.print=()=>{window.testPrintCalled=true}});
   await savePage.locator('#travelBookPrintNow').click();
   assert.equal(await savePage.evaluate(()=>window.testPrintCalled),true);
   await savePage.emulateMedia({media:'print'});
   await savePage.locator('.travel-book-print-sheet').nth(1).screenshot({path:resolve(output,'travel-book-'+style+'-print.png')});
   if((process.env.TRAVEL_BOOK_ENGINE||'chromium')==='chromium'){
   const pdf=await savePage.pdf({path:resolve(output,'travel-book-'+style+'.pdf'),preferCSSPageSize:true,printBackground:true,displayHeaderFooter:false});
   assert.equal((pdf.toString('latin1').match(/\/Type\s*\/Page\b/g)||[]).length,2,'One cover and one unbroken album page');
   }
   await savePage.emulateMedia({media:'screen'});
   await savePage.evaluate(()=>closeTravelBookPrint());
   assert.equal(requests.length,beforePrint);assert.equal(version,printedVersion);assert.deepEqual(saved,snapshot);
  }
  // One actual multi-page album: cover + all three templates, at mobile width.
  await savePage.evaluate(()=>{
   const state=travelBookProposalState,base=state.proposal.sections[0].pages[0];
   state.proposal.sections[0].pages=['hero_editorial','scrapbook','narrative'].map(style=>({...structuredClone(base),creative_style:style}));
   renderTravelBookProposal(state.proposal,state.visuals,state.totalGallery,state.persistence);
  });
  const multiSnapshot=structuredClone(saved),multiRequests=requests.length,multiVersion=version;
  await savePage.locator('#travelBookExport').click();
  await savePage.locator('#travelBookPreparePrint').click();
  await savePage.locator('#travelBookPrintNow').waitFor({state:'visible'});
  await savePage.locator('#travelBookPrintNow').click();
  await savePage.emulateMedia({media:'print'});
  assert.equal(await savePage.locator('.travel-book-print-sheet').count(),4);
  for(let i=0;i<4;i++){
   const sheet=savePage.locator('.travel-book-print-sheet').nth(i);

   assert.equal(await sheet.evaluate(el=>{
    const stage=el.firstElementChild,copy=stage.firstElementChild,b=el.getBoundingClientRect(),c=copy.getBoundingClientRect();
    const photos=[...copy.querySelectorAll('img')];
    return getComputedStyle(stage).position==='absolute'&&b.width>680&&b.height>950&&
     c.left>=b.left-1&&c.right<=b.right+1&&c.top>=b.top-1&&c.bottom<=b.bottom+1&&
     (c.width/b.width>.99||c.height/b.height>.99)&&photos.length>0&&photos.every(p=>p.naturalWidth>0)&&
     [...copy.querySelectorAll('.travel-book-page-label,.travel-book-cover-copy small')].every(p=>getComputedStyle(p).visibility==='hidden');
   }),true,'Full page, centred proportional composition, no controls or blank content');
   if(i)assert.equal(await sheet.evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(18, 52, 86)');
   await sheet.screenshot({path:resolve(output,'travel-book-full-page-'+i+'.png')});
  }
  if((process.env.TRAVEL_BOOK_ENGINE||'chromium')==='chromium'){
  const multiPdf=await savePage.pdf({path:resolve(output,'travel-book-full-page.pdf'),preferCSSPageSize:true,printBackground:true,displayHeaderFooter:false});
  assert.equal((multiPdf.toString('latin1').match(/\/Type\s*\/Page\b/g)||[]).length,4,'No interleaved blank pages');
  }
  assert.deepEqual(saved,multiSnapshot);assert.equal(requests.length,multiRequests);assert.equal(version,multiVersion);
  await savePage.emulateMedia({media:'screen'});await savePage.evaluate(()=>closeTravelBookPrint());
  await savePage.reload();await openEditor();
  console.log('PASS v69.1: four-page album, full backgrounds, centred proportional content, no editor labels, no blank pages, zero writes');
  await savePage.locator('#travelBookSections .travel-book-photo img').first().evaluate(img=>img.src='data:image/png;base64,broken');
  await savePage.locator('#travelBookExport').click();
  await savePage.locator('#travelBookPreparePrint').click();
  await savePage.waitForFunction(()=>document.getElementById('travelBookMessage').textContent.includes('fotografia'));
  assert.equal(await savePage.locator('#travelBookPrintNow').count(),0);
  assert.equal(await savePage.locator('#travelBookPrintDialog[open] [role="status"]').textContent(),await savePage.locator('#travelBookMessage').textContent());
  await savePage.locator('#travelBookPrintClose').click();
  await savePage.reload();await openEditor();
  await savePage.locator('[data-tb-photo-edit]').first().evaluate(el=>{el.style.height='1px';el.style.maxHeight='1px'});
  await savePage.locator('#travelBookExport').click();
  await savePage.locator('#travelBookPreparePrint').click();
  await savePage.waitForFunction(()=>document.getElementById('travelBookMessage').textContent.includes('text que no cap'));
  assert.equal(await savePage.locator('#travelBookPrintNow').count(),0);
  assert.equal(await savePage.locator('#travelBookPrintDialog[open] [role="status"]').textContent(),await savePage.locator('#travelBookMessage').textContent());
  await savePage.locator('#travelBookPrintClose').click();
  console.log('PASS export:',process.env.TRAVEL_BOOK_ENGINE||'chromium','three templates, full-page print layout, native print activation, missing photos and clipped text blocked, zero export writes; PDF generation verified on Chromium only');
  // v70: explicit migration preview, durable metadata only, real DOM and native PDF.
  saved.locks.layout=false;
  await savePage.reload();await openEditor();
  const legacyDocument=structuredClone(saved),beforeFormat=requests.length;
  await savePage.locator('[data-tb-format]').selectOption('landscape');
  assert.equal(requests.length,beforeFormat);
  await savePage.locator('#travelBookExport').click();
  await savePage.locator('#travelBookPreparePrint').click();
  await savePage.waitForFunction(()=>document.getElementById('travelBookMessage').textContent.includes('previsualització'));
  assert.equal(await savePage.locator('#travelBookPrintNow').count(),0);
  assert.equal(await savePage.locator('#travelBookPrintDialog[open] [role="status"]').textContent(),await savePage.locator('#travelBookMessage').textContent());
  await savePage.locator('#travelBookPrintClose').click();
  await savePage.locator('[data-tb-format-cancel]').click();
  assert.equal(await savePage.locator('.travel-book-page').getAttribute('data-editorial'),null);
  assert.deepEqual(saved,legacyDocument);
  // The entire album can be previewed and cancelled without any write.
  await savePage.locator('#travelBookFormatAllPreview').click();
  assert.equal(await savePage.locator('.travel-book-page').getAttribute('data-editorial'),'landscape');
  assert.equal(requests.length,beforeFormat);
  assert.deepEqual(saved,legacyDocument);
  await savePage.locator('#travelBookFormatAllCancel').click();
  assert.equal(await savePage.locator('.travel-book-page').getAttribute('data-editorial'),null);
  assert.deepEqual(saved,legacyDocument);
  // One explicit confirmation persists through the existing page save queue.
  await savePage.locator('#travelBookFormatAllPreview').click();
  await savePage.locator('#travelBookFormatAllSave').click();
  await savePage.waitForFunction(()=>!travelBookProposalState.saving&&travelBookProposalState.persistence.records.every(r=>!r.dirty&&!r.pending));
  await savePage.locator('#travelBookFormatAllStatus').filter({hasText:'Àlbum horitzontal desat'}).waitFor();
  assert.deepEqual({...saved,metadata:legacyDocument.metadata},legacyDocument);
  await savePage.reload();await openEditor();
  assert.equal(await savePage.locator('.travel-book-page').getAttribute('data-editorial'),'landscape');
  await savePage.locator('[data-tb-zoom]').click();
  assert.equal(await savePage.locator('.travel-book-page').evaluate(el=>el.getBoundingClientRect().width),1122);
  await savePage.locator('[data-tb-zoom]').click();
  assert.ok(await savePage.locator('.travel-book-page').evaluate(el=>el.getBoundingClientRect().width<=390));
  for(const format of ['landscape','portrait']){
   await savePage.reload();await openEditor();
   await savePage.evaluate(format=>{
    const state=travelBookProposalState,base=state.proposal.sections[0].pages[0];
    base.title='Dies de llum';base.subtitle='Records entre el mar i la muntanya';base.items.forEach(item=>item.overlay_text=null);
    state.proposal.sections[0].pages=['hero_editorial','scrapbook','narrative'].map((style,index)=>({...structuredClone(base),index,creative_style:style,editorial_format:format}));
    // Deterministic synthetic landscape images: no private photographs or network.
    for(const [i,item] of base.items.entries())state.visuals.set(item.asset_id,'data:image/svg+xml,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800"><defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="${['#6ba9bd','#d79173','#8cabb0'][i]}"/><stop offset="1" stop-color="#f9e6bb"/></linearGradient></defs><rect width="1200" height="800" fill="url(#sky)"/><circle cx="900" cy="180" r="75" fill="#fff0c0"/><path d="M0 470L270 180 560 460 810 260 1200 500V800H0Z" fill="#55756d"/><path d="M0 530Q300 450 600 550T1200 520V800H0Z" fill="${['#478397','#b5a67d','#668c86'][i]}"/><path d="M0 720Q400 530 740 700T1200 720V800H0Z" fill="#394f49"/></svg>`));
    renderTravelBookProposal(state.proposal,state.visuals,state.totalGallery,state.persistence);
   },format);
   for(let i=0;i<3;i++){await savePage.locator('.travel-book-page').nth(i).scrollIntoViewIfNeeded();await savePage.locator('.travel-book-page').nth(i).evaluate(async el=>{await Promise.all([...el.querySelectorAll('img')].map(img=>{img.loading='eager';return img.decode()}))})}
   await savePage.evaluate(()=>document.querySelectorAll('.travel-book-page').forEach(sizeTravelBookPage));
   const exportRequests=requests.length,exportVersion=version,exportDocument=structuredClone(saved);
   for(let i=0;i<3;i++)await savePage.locator('.travel-book-page').nth(i).screenshot({path:resolve(output,`v70-${format}-${i}-screen.png`)});
   assert.ok(await savePage.evaluate(()=>document.documentElement.scrollWidth<=390));
   const normalized=await savePage.locator('#travelBookSections .travel-book-page').evaluateAll(els=>els.map(el=>{const p=el.getBoundingClientRect();return [...el.querySelectorAll('.travel-book-photo')].map(photo=>{const b=photo.getBoundingClientRect();return [(b.x-p.x)/p.width,(b.y-p.y)/p.height,b.width/p.width,b.height/p.height]})}));
   await savePage.locator('#travelBookExport').click();
   await savePage.locator('#travelBookPreparePrint').click();
   await savePage.waitForFunction(()=>document.getElementById('travelBookPrintNow')||document.getElementById('travelBookMessage').classList.contains('error'));
   assert.equal(await savePage.locator('#travelBookPrintNow').count(),1,await savePage.locator('#travelBookMessage').textContent());
   await savePage.evaluate(()=>{window.print=()=>{}});await savePage.locator('#travelBookPrintNow').click();
   await savePage.emulateMedia({media:'print'});
   assert.equal(await savePage.locator('.travel-book-print-sheet').count(),4);
   const printed=await savePage.locator('#travelBookPrintPages .travel-book-page').evaluateAll(els=>els.map(el=>{const p=el.getBoundingClientRect();return [...el.querySelectorAll('.travel-book-photo')].map(photo=>{const b=photo.getBoundingClientRect();return [(b.x-p.x)/p.width,(b.y-p.y)/p.height,b.width/p.width,b.height/p.height]})}));
   normalized.forEach((page,i)=>page.forEach((photo,j)=>photo.forEach((n,k)=>assert.ok(Math.abs(n-printed[i][j][k])<.002,'Screen and PDF photo proportions match'))));
   for(let i=0;i<4;i++){
    const sheet=savePage.locator('.travel-book-print-sheet').nth(i);
    assert.equal(await sheet.evaluate((el,format)=>{const b=el.getBoundingClientRect();return Math.abs(b.width/b.height-(format==='landscape'?297/209.8:210/296.8))<.002&&!!el.querySelector('img')},format),true);
    await sheet.screenshot({path:resolve(output,`v70-${format}-${i}-print.png`)});
   }
   if((process.env.TRAVEL_BOOK_ENGINE||'chromium')==='chromium'){
    const pdf=await savePage.pdf({path:resolve(output,`v70-${format}.pdf`),preferCSSPageSize:true,printBackground:true,displayHeaderFooter:false});
    assert.equal((pdf.toString('latin1').match(/\/Type\s*\/Page\b/g)||[]).length,4);
    // Approximate AirPrint reserving 12 mm on every side for headers/footers:
    // the album must still yield one complete PDF sheet per source page.
    const reserved=await savePage.addStyleTag({content:'@media print{@page tb-'+format+'{margin:12mm}}'});
    try{
     const inset=await savePage.pdf({path:resolve(output,`v70-${format}-safari-margins.pdf`),preferCSSPageSize:true,printBackground:true,displayHeaderFooter:true});
     assert.equal((inset.toString('latin1').match(/\/Type\s*\/Page\b/g)||[]).length,4,'One source page per physical A4 sheet with Safari-like margins');
    }finally{await reserved.evaluate(el=>el.remove())}
    if(format==='landscape'){
     // iPhone Safari may paginate with portrait width even after the user
     // selects horizontal orientation. Print layout must not split pages.
     const portraitFallback=await savePage.addStyleTag({content:'@media print{@page tb-landscape{size:A4 portrait;margin:12mm}}'});
     try{
      const fallback=await savePage.pdf({path:resolve(output,'v70-landscape-portrait-pagination.pdf'),preferCSSPageSize:true,printBackground:true,displayHeaderFooter:true});
     assert.equal((fallback.toString('latin1').match(/\/Type\s*\/Page\b/g)||[]).length,4,'No landscape sheet split under portrait-width Safari pagination');
     }finally{await portraitFallback.evaluate(el=>el.remove())}
    }
   }
   assert.equal(requests.length,exportRequests);assert.equal(version,exportVersion);assert.deepEqual(saved,exportDocument);
   await savePage.emulateMedia({media:'screen'});await savePage.evaluate(()=>closeTravelBookPrint());
  }
  console.log('PASS v70: explicit legacy preview/cancel/confirm/reopen, unchanged crops and elements, mobile zoom, six editorial layouts, screen/print geometry parity, four sheets per orientation, zero export writes');
  await saveCtx.close();
  if(!process.env.TRAVEL_BOOK_SAVE_ONLY){

  const ctx=await context({serviceWorkers:'block'}),page=await ctx.newPage(),errors=[],modules=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.on('response',response=>{if(/travel-book.*\.mjs/.test(response.url()))modules.push({url:response.url(),status:response.status(),type:response.headers()['content-type']})});
  await page.goto(url,{waitUntil:'load'});
  for(const api of apis)await page.evaluate(async name=>{const a=window[name](),b=window[name]();if(a!==b)throw Error('Concurrent imports are not shared');await a},api);
  assert.equal(modules.length,3,JSON.stringify(modules));
  for(const module of modules){assert.equal(module.status,200);assert.match(module.type,/javascript/);assert.ok(new URL(module.url).pathname.startsWith('/freya-travel/domain/'),module.url)}
  assert.deepEqual(errors,[]);
  console.log('PASS fresh browser: all Travel Book entry modules load from domain/ with the editor dependency bundled');
  await ctx.close();


  // Functional encrypted vault regression: real IndexedDB + WebCrypto, no
  // external Supabase requests, no real documents or credentials.
  const vaultCtx=await context({serviceWorkers:'block'}),vaultPage=await vaultCtx.newPage();
  await vaultPage.goto(url,{waitUntil:'load'});
  const vaultResult=await vaultPage.evaluate(async()=>{
    session={user:{id:'test-vault-owner'}};
    trip={id:'test-vault-trip',experience_key:null};
    tripLoadGeneration++;
    const scope=offlineDocScope();
    const bytes=new Uint8Array([37,80,68,70,45,49,46,52,10,65,66,67]);
    const doc={id:'test-ticket',file_path:'test-vault-trip/boarding.pdf',file_name:'boarding.pdf',mime_type:'application/pdf'};
    await offlineDocSaveBlob(scope,doc,new Blob([bytes],{type:'application/pdf'}));
    const database=await offlineDocDatabase(),encrypted=await offlineDocRead(database,'records',offlineDocId(scope.userId,scope.tripId,doc.id));
    if(!encrypted?.ciphertext||encrypted.ciphertext.byteLength<=bytes.byteLength)throw Error('No encrypted bytes stored');
    const restored=await offlineDocGetBlob(scope,doc);
    const actual=new Uint8Array(await restored.blob.arrayBuffer());
    if(actual.join(',')!==bytes.join(','))throw Error('Offline document contents differ');
    const alternate=offlineDocId('another-user',scope.tripId,doc.id);
    if(alternate===encrypted.key)throw Error('Vault keys are not user scoped');
    const wrongPath=await offlineDocGetBlob(scope,{...doc,file_path:'another-path.pdf'});
    if(wrongPath)throw Error('Changed document path must invalidate cached bytes');
    const beforeClose=await offlineDocRead(database,'keys',scope.userId);
    if(!beforeClose)throw Error('No account key');
    // A real in-app logout revokes the active local scope, but must no longer
    // remove encrypted copies. The same account can reopen them without download.
    clearOfflineUserData(scope.userId);
    session=null;trip=null;
    if(offlineDocScope())throw Error('Signed-out account retained an offline document scope');
    const stillStored=await offlineDocRead(database,'records',encrypted.key);
    const stillKey=await offlineDocRead(database,'keys',scope.userId);
    if(!stillStored||!stillKey)throw Error('Logout deleted a previously saved offline document');
    if(stillKey.extractable||stillKey.algorithm?.name!=='AES-GCM'||stillKey.algorithm?.length!==256)
      throw Error('Persistent document key is not non-exportable AES-256-GCM');
    let exportBlocked=false;
    try{await crypto.subtle.exportKey('raw',stillKey)}catch(_){exportBlocked=true}
    if(!exportBlocked)throw Error('Document key was exported');
    if(await offlineDocGetBlob(scope,doc))throw Error('Old scope survived explicit logout');
    session={user:{id:'test-vault-other'}};
    trip={id:'test-vault-trip',experience_key:null};
    if(await offlineDocGetBlob(offlineDocScope(),doc))throw Error('Other account read private PDF');
    const otherKey=await offlineDocKey(database,'test-vault-other',true);
    let wrongKeyBlocked=false;
    try{await crypto.subtle.decrypt({name:'AES-GCM',iv:new Uint8Array(encrypted.iv)},otherKey,encrypted.ciphertext)}
    catch(_){wrongKeyBlocked=true}
    if(!wrongKeyBlocked)throw Error('Other account decrypted private PDF');
    session={user:{id:'test-vault-owner'}};
    trip={id:'test-vault-trip',experience_key:null};
    const restoredAfterLogin=await offlineDocGetBlob(offlineDocScope(),doc);
    if(!restoredAfterLogin)throw Error('Same account cannot reopen offline document after login');
    if(new Uint8Array(await restoredAfterLogin.blob.arrayBuffer()).join(',')!==bytes.join(','))
      throw Error('Preserved offline document contents changed after logout');
    // Purging one account must not erase another account's encrypted copies.
    session={user:{id:'test-vault-other'}};tripLoadGeneration++;
    const otherScope=offlineDocScope(),otherDoc={id:'other-document',file_path:'test-vault-trip/other.pdf',file_name:'other.pdf',mime_type:'application/pdf'};
    await offlineDocSaveBlob(otherScope,otherDoc,new Blob([bytes],{type:'application/pdf'}));
    const otherId=offlineDocId(otherScope.userId,otherScope.tripId,otherDoc.id);
    session={user:{id:'test-vault-owner'}};tripLoadGeneration++;
    const purgeButton=document.getElementById('purgeOfflineDocuments');
    if(purgeButton?.onclick!==purgeOfflineDocumentCopies)throw Error('Purge UI button not connected');
    const originalConfirm=window.confirm;
    window.confirm=()=>false;
    await purgeOfflineDocumentCopies();
    if(!await offlineDocRead(database,'records',encrypted.key))throw Error('Cancel erased a saved document');
    window.confirm=()=>true;
    await purgeOfflineDocumentCopies();
    window.confirm=originalConfirm;
    if(!document.getElementById('offlinePurgeMsg').textContent.includes('S’han esborrat'))
      throw Error('Purge UI did not confirm removal');
    if(await offlineDocRead(database,'records',encrypted.key))throw Error('Purge retained owner encrypted bytes');
    if(await offlineDocRead(database,'keys',scope.userId))throw Error('Purge retained owner key');
    if(!await offlineDocRead(database,'records',otherId)||!await offlineDocRead(database,'keys',otherScope.userId))
      throw Error('Purge erased a different account');
    session={user:{id:'test-vault-other'}};tripLoadGeneration++;
    if(!await offlineDocGetBlob(offlineDocScope(),otherDoc))throw Error('Other account lost its document');
    await clearOfflineDocumentUserData(otherScope.userId);
    return {bytes:actual.length,encrypted:true,cleaned:true};
  });
  assert.ok(vaultResult.encrypted&&vaultResult.cleaned);
  console.log('PASS functional encrypted offline PDF vault and account data removal');
  await vaultCtx.close();

  for(const api of apis){
    const retryCtx=await context({serviceWorkers:'block'}),retryPage=await retryCtx.newPage();
    const file={travelBookProposalApi:'proposal',travelBookBatchApi:'batch',travelBookEditorApi:'editor-state'}[api];
    let attempts=0;
    await retryCtx.route(`**/domain/travel-book-${file}.mjs*`,route=>++attempts===1?route.abort('failed'):route.continue());
    await retryPage.goto(url,{waitUntil:'load'});
    assert.equal(await retryPage.evaluate(async name=>{try{await window[name]();return false}catch{return true}},api),true);
    await retryPage.evaluate(async name=>{await window[name]()},api);
    assert.equal(attempts,2);
    console.log('PASS failed import retries without reload: '+api);
    await retryCtx.close();
  }


  // Functional regression: render one real Travel Book page and drag a sticker.
  const dragCtx=await context({serviceWorkers:'block'}),dragPage=await dragCtx.newPage();
  await dragPage.goto(url,{waitUntil:'load'});
  await dragPage.evaluate(()=>{
    const proposal={
      title:'Drag test',
      stats:{ready_photos:1},
      cover:null,
      warnings:[],
      sections:[{
        key:'day:2026-10-06',role:'day',local_date:'2026-10-06',items:[{asset_id:'11111111-1111-1111-1111-111111111111'}],
        pages:[{index:0,layout_hint:'hero',creative_style:'hero_editorial',title:'Test',subtitle:null,stickers:['sparkle'],sticker_positions:{sparkle:{x:82,y:18,rotation:0}},items:[{asset_id:'11111111-1111-1111-1111-111111111111',overlay_text:null}]}]
      }]
    };
    renderTravelBookProposal(proposal,new Map(),1,{});
    for(let el=document.getElementById('travelBookView');el;el=el.parentElement)el.classList.remove('hidden');
    document.getElementById('travelBookEditor').inert=false;
  });
  const sticker=dragPage.locator('.travel-book-sticker').first();
  await sticker.waitFor({state:'visible'});
  await sticker.scrollIntoViewIfNeeded();
  const before=await sticker.evaluate(el=>({left:el.style.left,top:el.style.top}));
  const box=await sticker.boundingBox(); assert.ok(box);
  const hit=await dragPage.evaluate(({x,y})=>{const el=document.elementFromPoint(x,y);return {tag:el?.tagName||null,cls:el?.className||null,sticker:el?.dataset?.sticker||null};},{x:box.x+box.width/2,y:box.y+box.height/2});
  console.log('DRAG hit target',JSON.stringify(hit));
  assert.equal(hit.sticker,'sparkle',`Sticker drag is blocked by ${JSON.stringify(hit)}`);
  await dragPage.mouse.move(box.x+box.width/2,box.y+box.height/2);
  await dragPage.mouse.down();
  await dragPage.mouse.move(box.x-80,box.y+90,{steps:8});
  await dragPage.mouse.up();
  const after=await sticker.evaluate(el=>({left:el.style.left,top:el.style.top}));
  assert.notDeepEqual(after,before,JSON.stringify({before,after}));
  console.log('PASS functional sticker drag changes rendered position');
  await dragCtx.close();

  // Isolated responsive rendering check, independent of offline auth startup.
  const narrowCtx=await context({serviceWorkers:'block'}),narrowPage=await narrowCtx.newPage();
  await narrowPage.goto(url,{waitUntil:'load'});
  await narrowPage.evaluate(()=>{
    session={user:{id:'responsive-fixture'}};
    trip={id:'responsive-trip',experience_key:null};
    document.getElementById('tripView').classList.remove('hidden');
    document.getElementById('documentsView').classList.remove('hidden');
    renderDocuments([{id:'responsive-document',title:'Bitllet molt llarg per a una pantalla estreta',
      file_name:'document-amb-un-nom-extraordinariament-llarg-per-provar-amplada.pdf',
      file_path:'fixture/test.pdf',mime_type:'application/pdf',category:'Reserva'}]);
    document.querySelector('#docsSettings').open=true;
    document.querySelector('#documentsList details').open=true;
    document.querySelector('#documentsList [data-offline-forget]')?.classList.remove('hidden');
  });
  for(const width of [320,375,430]){
    await narrowPage.setViewportSize({width,height:700});
    const layout=await narrowPage.evaluate(()=>{
      const buttons=[...document.querySelectorAll('#documentsView .doc-open,#documentsView .doc-actions button,#purgeOfflineDocuments')]
        .filter(el=>el.getClientRects().length);
      return {count:buttons.length,purgeVisible:buttons.some(el=>el.id==='purgeOfflineDocuments'),overflow:buttons.filter(el=>{
        const rect=el.getBoundingClientRect(),card=el.closest('.doc-card,.card').getBoundingClientRect();
        return rect.left<card.left-1||rect.right>card.right+1||rect.right>innerWidth+1;
      }).map(el=>el.textContent.trim())};
    });
    assert.ok(layout.count>=4&&layout.purgeVisible,JSON.stringify({width,layout}));
    assert.deepEqual(layout.overflow,[],JSON.stringify({width,layout}));
  }
  console.log('PASS document actions and offline purge fit 320/375/430px iPhone layouts');
  await narrowCtx.close();


  // Automatic document preparation uses the real encrypted vault and does not
  // download the same reservation twice. Ordinary travel photos never enter it.
  const autoCtx=await context({serviceWorkers:'block'}),autoPage=await autoCtx.newPage();
  await autoPage.goto(url,{waitUntil:'load'});
  await autoPage.waitForFunction(()=>authInitializationResolved===true);
  const autoResult=await autoPage.evaluate(async()=>{
    session={user:{id:'test-auto-document-owner'}};
    trip={id:'test-auto-document-trip',experience_key:null};
    tripLoadGeneration++;
    const scope=offlineDocScope();
    const reservation={id:'auto-reservation',file_path:'test-auto-document-trip/parking.pdf',
      file_name:'parking.pdf',mime_type:'application/pdf',category:'Reserva'};
    const travelPhoto={id:'album-photo',file_path:'test-auto-document-trip/holiday.jpg',
      file_name:'holiday.jpg',mime_type:'image/jpeg',category:'Foto'};
    documentRows=[reservation,travelPhoto];
    let downloads=0;const paths=[];
    const originalFrom=db.storage.from;
    db.storage.from=()=>({download:async path=>{
      downloads++;paths.push(path);
      return {data:new Blob([new Uint8Array([37,80,68,70,45,49,46,52,10])],{type:'application/pdf'}),error:null};
    }});
    try{
      await autoPrepareOfflineDocuments(scope,[reservation,travelPhoto]);
      await autoPrepareOfflineDocuments(scope,[reservation,travelPhoto]);
      const cached=await offlineDocGetBlob(scope,reservation);
      const missingPhoto=await offlineDocGetBlob(scope,travelPhoto);
      const crypted=await offlineDocRead(await offlineDocDatabase(),'records',offlineDocId(scope.userId,scope.tripId,reservation.id));
      if(!cached||missingPhoto||!crypted?.ciphertext)throw Error('Expected encrypted reservation but no ordinary photo');
      await clearOfflineDocumentUserData(scope.userId);
      return {downloads,paths,encrypted:crypted.ciphertext.byteLength>cached.blob.size};
    }finally{db.storage.from=originalFrom}
  });
  assert.equal(autoResult.downloads,1,'Automatic sync must never re-download saved documents');
  assert.deepEqual(autoResult.paths,['test-auto-document-trip/parking.pdf']);
  assert.equal(autoResult.encrypted,true);
  console.log('PASS auto offline preparation encrypts reservation once and excludes ordinary photos');
  await autoCtx.close();

  const pwaCtx=await context(),pwa=await pwaCtx.newPage();
  // Seed the prior cache before the real new worker installs.
  await pwa.addInitScript(async()=>{if(!sessionStorage.getItem('seeded-old-cache')){sessionStorage.setItem('seeded-old-cache','1');await Promise.all([caches.open('freya-travel-release-6444-v4'),caches.open('another-app-unrelated-cache')])}});
  await pwa.goto(url,{waitUntil:'load'});
  await pwa.waitForFunction(()=>!!navigator.serviceWorker.controller);
  // The app may reload once when the new worker takes control. Treat that as
  // part of the upgrade path instead of racing evaluate() against navigation.
  await pwa.waitForTimeout(250);
  await pwa.waitForLoadState('load');
  const workerSource=await readFile(resolve(dist,'sw.js'),'utf8');
  const currentCacheName=workerSource.match(/const CACHE='([^']+)'/)?.[1];
  assert.ok(currentCacheName,'Service worker must declare a named cache');
  const cacheNames=await pwa.evaluate(()=>caches.keys());
  assert.ok(cacheNames.includes(currentCacheName));
  assert.ok(!cacheNames.includes('freya-travel-release-6444-v4'));
  assert.ok(cacheNames.includes('another-app-unrelated-cache'),'A Freya upgrade must not remove another app cache');
  const cached=await pwa.evaluate(async name=>{const c=await caches.open(name);return (await c.keys()).map(r=>new URL(r.url).pathname)},currentCacheName);
  for(const file of ['proposal','batch','editor-state','composition'])assert.ok(cached.includes(`/freya-travel/domain/travel-book-${file}.mjs`));
  assert.ok(cached.includes('/freya-travel/vendor/supabase.js'),'Bundled Supabase runtime must be precached');
  // Seed one private PDF under an explicitly simulated valid local account
  // while network is available. Do not use real accounts or Supabase data.
  await pwa.waitForFunction(()=>authInitializationResolved===true);
  await pwa.evaluate(async()=>{
    session={user:{id:'test-offline-cold-owner'}};
    trip={id:'test-offline-cold-trip',experience_key:null};
    tripLoadGeneration++;
    const scope=offlineDocScope();
    const doc={id:'cold-pass',file_path:'test-offline-cold-trip/pass.pdf',file_name:'pass.pdf',mime_type:'application/pdf'};
    await offlineDocSaveBlob(scope,doc,new Blob([new Uint8Array([37,80,68,70,45,49,46,55,10])],{type:'application/pdf'}));
  });
  await pwaCtx.setOffline(true);
  for(const api of apis)await pwa.evaluate(async name=>{await window[name]()},api);
  // Force a cold navigation with network completely unavailable: testing
  // imports in an already-open page does not cover the PWA bootstrap.
  const offlineErrors=[];
  pwa.on('pageerror',error=>offlineErrors.push(error.message));
  await pwa.reload({waitUntil:'load'});
  await pwa.waitForFunction(()=>typeof window.supabase?.createClient==='function');
  assert.equal(await pwa.evaluate(()=>navigator.onLine),false);
  assert.deepEqual(offlineErrors,[],'Cold offline PWA bootstrap should have no uncaught JS errors');
  await pwa.waitForFunction(()=>authInitializationResolved===true);
  const reopenedDocument=await pwa.evaluate(async()=>{
    // The app still requires a valid account session. The test simulates
    // that condition without ever storing real user credentials.
    session={user:{id:'test-offline-cold-owner'}};
    trip={id:'test-offline-cold-trip',experience_key:null};
    tripLoadGeneration++;
    const doc={id:'cold-pass',file_path:'test-offline-cold-trip/pass.pdf',file_name:'pass.pdf',mime_type:'application/pdf'};
    const cached=await offlineDocGetBlob(offlineDocScope(),doc);
    if(!cached)throw Error('Cold reopened PWA cannot decrypt its cached document');
    await openDocument(doc.id,[doc]);
    const iframe=document.querySelector('#documentViewerBody iframe');
    if(!iframe?.src?.startsWith('blob:'))throw Error('Cached PDF was not opened locally');
    const raw=new Uint8Array(await cached.blob.arrayBuffer());
    const localUrl=iframe.src;
    closeDocumentViewer();
    if(!document.getElementById('documentViewer').classList.contains('hidden'))throw Error('Cached PDF viewer did not close');
    await clearOfflineDocumentUserData(session.user.id);
    return {localUrl:localUrl.startsWith('blob:'),byteCount:raw.length,offline:navigator.onLine===false};
  });
  assert.equal(reopenedDocument.offline,true);
  assert.equal(reopenedDocument.localUrl,true);
  assert.equal(reopenedDocument.byteCount,9);
  console.log('PASS PWA cold reopens encrypted PDF in mode avio with simulated authenticated user scope');
  console.log('PASS PWA cold reopens offline with locally bundled Supabase runtime');
  assert.deepEqual(missing.filter(path=>/\.m?js$/.test(path)),[]);
  console.log('PASS PWA old cache retired; current cache contains full graph and loads modules offline');
  await pwaCtx.close();


async function visibleOfflineTripCard(page,tripId,timeout=15000){
  const card=page.locator('[data-select-trip="'+tripId+'"]');
  await card.waitFor({state:'attached',timeout});
  // Home classifies trips by their date relative to today. A dated fixture
  // eventually moves from En curs to Passats; navigate via the real UI.
  const destination=await card.evaluate(element=>{
    if(element.closest('#pastTripsList'))return 'pastTripsView';
    if(element.closest('#upcomingTripsList'))return 'upcomingTripsView';
    if(element.closest('#undatedTripsList'))return 'upcomingTripsView';
    if(element.closest('#activeTripsList'))return 'tripsHomeView';
    return null;
  });
  assert.ok(destination,'Offline trip must appear in exactly one expected Home category');
  const current=await page.evaluate(()=>visibleAppView());
  if(current!==destination){
    if(current!=='tripsHomeView')throw Error('Unexpected Home view before selecting offline trip');
    await page.locator('[data-home-view="'+destination+'"]').click();
  }
  await card.waitFor({state:'visible',timeout});
  return card;
}

  // E2E: a pre-authorized local account must restore its own trip, document
  // cards and itinerary after an entirely new page opens without a network.
  // Seed only while online; do NOT inject session/trip after reopening.
  const coldCtx=await context(),coldOnline=await coldCtx.newPage();
  await coldOnline.goto(url,{waitUntil:'load'});
  await coldOnline.waitForFunction(()=>!!navigator.serviceWorker.controller&&authInitializationResolved===true);
  await coldOnline.locator('#loginCard').waitFor({state:'visible'});
  await coldOnline.evaluate(async()=>{
    const userId='test-offline-ui-owner',tripId='test-offline-ui-trip';
    // Simulated previously authenticated online session (no real credentials).
    session={user:{id:userId,email:'offline-test@example.invalid'},access_token:'test-only-online-token'};
    const row={id:tripId,name:'Viatge fictici offline',start_date:'2026-10-09',end_date:'2026-10-10',time_zone:'Europe/Madrid',is_owner:true,experience_key:null};
    if(!rememberOfflineTrips([row],userId)||readOfflineSessionGrant()?.userId!==userId)
      throw Error('Online trip snapshot did not establish the genuine local read grant');
    const agenda={
      flightRows:[],flightDocumentLinks:[],accommodationRows:[],accommodationDocumentLinks:[],
      activityRows:[],activityDocumentLinks:[],dayMetadataRows:[],
      manualItineraryRows:[{id:'test-offline-plan',trip_id:tripId,title:'Passeig fictici offline',timing_kind:'all_day',local_date:'2026-10-09',time_zone:'Europe/Madrid',status:'planned'}]
    };
    const parkingDoc={id:'parking-reservation-offline',trip_id:tripId,title:'Reserva aparcament de proves',
      category:'Reserva',file_name:'reserva-parquing.pdf',file_path:tripId+'/parking/reserva.pdf',mime_type:'application/pdf'};
    const documentRows=[
      {id:'test-offline-doc',trip_id:tripId,title:'Reserva ficticia offline',category:'Reserva',file_name:'reserva-test.pdf',file_path:'test-only/reserva-test.pdf',mime_type:'application/pdf'},
      parkingDoc
    ];
    const parkingRow={trip_id:tripId,parking_name:'Aparcament de proves',floor:'P6',zone:'Zona taronja',spot:'219'};
    if(!mergeOfflineTripSnapshot({agenda,documentRows,tripStopRows:[],checklistItems:[],parkingRow,parkingSummary:parkingRow},tripId,userId))
      throw Error('Could not prepare offline trip data while online');
    trip={id:tripId,experience_key:null};tripLoadGeneration++;
    await offlineDocSaveBlob(offlineDocScope(),parkingDoc,new Blob([new Uint8Array([37,80,68,70,45,49,46,52,10])],{type:'application/pdf'}));
  });
  await coldCtx.setOffline(true);
  await coldOnline.close(); // A fresh page must bootstrap without the previous JS globals.
  const coldReopen=await coldCtx.newPage();
  await coldReopen.goto(url,{waitUntil:'load'});
  try{
    await visibleOfflineTripCard(coldReopen,'test-offline-ui-trip');
  }catch(error){
    // Diagnose hidden cards without weakening the access gate or injecting a session.
    const diagnostic=await coldReopen.evaluate(()=>({
      online:navigator.onLine,authReady:authInitializationResolved,
      user:session?.user?.id||null,readOnly:offlineReadOnlySession,
      localGrantUser:readOfflineSessionGrant()?.userId||null,
      storedTripCount:readOfflineTrips('test-offline-ui-owner')?.rows?.length??null,
      loadedTripCount:trips.length,selectedTrip:trip?.id||null,
      selectedView:visibleAppView(),
      tripViewVisible:!document.getElementById('tripView').classList.contains('hidden'),
      authVisible:!document.getElementById('auth').classList.contains('hidden'),
      noTripVisible:!document.getElementById('noTrip').classList.contains('hidden')
    }));
    console.error('OFFLINE_COLD_REOPEN_DIAGNOSTIC',JSON.stringify(diagnostic));
    throw error;
  }
  assert.deepEqual(await coldReopen.evaluate(()=>({
    userId:session?.user?.id,readOnly:offlineReadOnlySession,hasToken:!!session?.access_token,online:navigator.onLine
  })),{userId:'test-offline-ui-owner',readOnly:true,hasToken:false,online:false});
  await coldReopen.locator('[data-select-trip="test-offline-ui-trip"]').click();
  await coldReopen.locator('#genericDashboardView [data-open="itineraryView"]').click();
  await coldReopen.locator('#genericItineraryDayTabs [data-generic-itinerary-day="2026-10-09"]').click();
  await coldReopen.locator('#genericItineraryDays').getByText('Passeig fictici offline').waitFor({state:'visible',timeout:15000});
  await coldReopen.evaluate(()=>setAppView('genericDashboardView')); // Navigate only; never inject the account or trip.
  await coldReopen.locator('#genericDashboardView [data-open="documentsView"]').click();
  await coldReopen.locator('#documentsList .doc-card h3').getByText('Reserva ficticia offline').waitFor({state:'visible',timeout:15000});
  assert.equal(await coldReopen.evaluate(()=>trip?.id),'test-offline-ui-trip');
  console.log('PASS new offline page automatically restores local session, trip, itinerary and document cards');
  // True end-to-end regression: navigate to Parking and click its REAL button.
  // Earlier mocks only invoked onclick, missing the disabled form button.
  await coldReopen.evaluate(()=>setAppView('genericDashboardView'));
  await coldReopen.locator('#genericDashboardView [data-open="parkingView"]').click();
  const reservationButton=coldReopen.locator('#parkingViewReservation');
  await reservationButton.waitFor({state:'visible',timeout:15000});
  assert.equal(await reservationButton.isEnabled(),true,'Veure reserva must stay enabled offline');
  await reservationButton.click();
  await coldReopen.locator('#documentViewerBody iframe').waitFor({state:'attached',timeout:10000});
  assert.equal(await coldReopen.locator('#documentViewerBody iframe').evaluate(el=>el.src.startsWith('blob:')),true,
    'Parking reservation must use the existing encrypted offline PDF');
  await coldReopen.locator('#documentViewerClose').click();
  console.log('PASS cold offline Parking Veure reserva button opens prepared encrypted PDF');
  await coldReopen.close();
  // iOS can report navigator.onLine=true despite no server connectivity.
  // Reopen from scratch with network still blocked and do not inject a session.
  const unreliableNetwork=await coldCtx.newPage();
  await unreliableNetwork.addInitScript(()=>{
    Object.defineProperty(navigator,'onLine',{configurable:true,get:()=>true});
  });
  await unreliableNetwork.goto(url,{waitUntil:'load'});
  assert.equal(await unreliableNetwork.evaluate(()=>navigator.onLine),true);
  try{
    await visibleOfflineTripCard(unreliableNetwork,'test-offline-ui-trip',8000);
  }catch(error){
    const diagnostic=await unreliableNetwork.evaluate(()=>({
      online:navigator.onLine,authReady:authInitializationResolved,
      activeUser:session?.user?.id||null,readOnly:offlineReadOnlySession,
      grantUser:readOfflineSessionGrant()?.userId||null,
      storedTripCount:readOfflineTrips('test-offline-ui-owner')?.rows?.length??null,
      loadedTripCount:trips.length,selectedTrip:trip?.id||null,
      authVisible:!document.getElementById('auth').classList.contains('hidden'),
      tripVisible:!document.getElementById('tripView').classList.contains('hidden'),
      noTripVisible:!document.getElementById('noTrip').classList.contains('hidden'),
      loadMessage:document.getElementById('tripLoadError')?.textContent||''
    }));
    console.error('OFFLINE_FALSE_ONLINE_COLD_START_DIAGNOSTIC',JSON.stringify(diagnostic));
    throw error;
  }
  assert.deepEqual(await unreliableNetwork.evaluate(()=>({
    userId:session?.user?.id,readOnly:offlineReadOnlySession,tripCount:trips.length
  })),{userId:'test-offline-ui-owner',readOnly:true,tripCount:1});
  console.log('PASS local recovery with unavailable Internet and misleading navigator.onLine');
  // Security gate: an explicit UI logout must revoke the local grant even
  // when the browser falsely claims Internet connectivity.
  await unreliableNetwork.locator('.logout:visible').first().click();
  await unreliableNetwork.locator('#loginCard').waitFor({state:'visible',timeout:10000});
  assert.deepEqual(await unreliableNetwork.evaluate(()=>({
    userId:session?.user?.id||null,offlineGrant:readOfflineSessionGrant(),
    savedTrips:readOfflineTrips('test-offline-ui-owner')
  })),{userId:null,offlineGrant:null,savedTrips:null});
  await unreliableNetwork.close();
  const loggedOutColdOpen=await coldCtx.newPage();
  await loggedOutColdOpen.addInitScript(()=>Object.defineProperty(navigator,'onLine',{configurable:true,get:()=>true}));
  await loggedOutColdOpen.goto(url,{waitUntil:'load'});
  await loggedOutColdOpen.locator('#loginCard').waitFor({state:'visible',timeout:10000});
  assert.equal(await loggedOutColdOpen.locator('[data-select-trip="test-offline-ui-trip"]').count(),0);
  assert.equal(await loggedOutColdOpen.evaluate(()=>!!session||offlineReadOnlySession),false);
  console.log('PASS explicit logout revokes offline access across cold restart with misleading online signal');
  // Security gate: a grant older than 30 days cannot unlock local data,
  // even though the trip snapshot is still stored on this same device.
  await loggedOutColdOpen.close();
  await coldCtx.setOffline(false);
  const expiredSeed=await coldCtx.newPage();
  await expiredSeed.goto(url,{waitUntil:'load'});
  await expiredSeed.waitForFunction(()=>authInitializationResolved===true);
  await expiredSeed.evaluate(()=>{
    const userId='test-expired-owner';
    session={user:{id:userId,email:'expired-test@example.invalid'},access_token:'test-only-online-token'};
    if(!rememberOfflineTrips([{
      id:'test-expired-trip',name:'Viatge amb concessio caducada',
      start_date:'2026-10-09',end_date:'2026-10-10',time_zone:'Europe/Madrid',
      is_owner:true,experience_key:null
    }],userId))throw Error('Could not seed expiring offline grant');
    const grant=JSON.parse(localStorage.getItem(OFFLINE_AUTH_GRANT_KEY));
    grant.verifiedAt=Date.now()-OFFLINE_AUTH_GRANT_MAX_AGE_MS-1000;
    localStorage.setItem(OFFLINE_AUTH_GRANT_KEY,JSON.stringify(grant));
    if(readOfflineSessionGrant())throw Error('Expired grant was accepted');
    if(!readOfflineTrips(userId))throw Error('Trip snapshot was unexpectedly removed');
  });
  await coldCtx.setOffline(true);
  await expiredSeed.close();
  const expiredReopen=await coldCtx.newPage();
  await expiredReopen.goto(url,{waitUntil:'load'});
  await expiredReopen.waitForFunction(()=>authInitializationResolved===true);
  await expiredReopen.locator('#loginCard').waitFor({state:'visible',timeout:10000});
  assert.deepEqual(await expiredReopen.evaluate(()=>({
    userId:session?.user?.id||null,readOnly:offlineReadOnlySession,
    grantAccepted:!!readOfflineSessionGrant(),
    cachedTripExists:!!readOfflineTrips('test-expired-owner'),
    tripCardCount:document.querySelectorAll('[data-select-trip="test-expired-trip"]').length
  })),{userId:null,readOnly:false,grantAccepted:false,cachedTripExists:true,tripCardCount:0});
  console.log('PASS expired local grant denies offline entry while retaining cached trip metadata');
  await expiredReopen.close();
  await coldCtx.setOffline(false);
  // Two account snapshots coexist on one device. Only beta has the latest
  // valid online grant; do not inject user or trip after offline reopening.
  const switchSeed=await coldCtx.newPage();
  await switchSeed.goto(url,{waitUntil:'load'});
  await switchSeed.waitForFunction(()=>authInitializationResolved===true);
  await switchSeed.evaluate(()=>{
    for(const name of ['alpha','beta']){
      const userId='account-'+name,tripId='trip-'+name;
      session={user:{id:userId,email:name+'@example.invalid'},access_token:'test-only-online-token'};
      const rows=[{id:tripId,name:'Viatge privat '+name,start_date:'2026-10-09',
        end_date:'2026-10-10',time_zone:'Europe/Madrid',is_owner:true,experience_key:null}];
      const agenda={flightRows:[],flightDocumentLinks:[],accommodationRows:[],
        accommodationDocumentLinks:[],activityRows:[],activityDocumentLinks:[],
        dayMetadataRows:[],manualItineraryRows:[{id:'manual-'+name,trip_id:tripId,
          title:'Pla privat '+name,timing_kind:'all_day',local_date:'2026-10-09',
          time_zone:'Europe/Madrid',status:'planned'}]};
      const documentRows=[{id:'doc-'+name,trip_id:tripId,title:'Document privat '+name,
        category:'Reserva',file_name:name+'.pdf',file_path:'test-only/'+name+'.pdf',
        mime_type:'application/pdf'}];
      if(!rememberOfflineTrips(rows,userId)||
        !mergeOfflineTripSnapshot({agenda,documentRows,tripStopRows:[],checklistItems:[]},tripId,userId))
        throw Error('Could not prepare isolated account '+name);
    }
    if(readOfflineSessionGrant()?.userId!=='account-beta'||
      !readOfflineTrips('account-alpha')||!readOfflineTripSnapshot('trip-alpha','account-alpha'))
      throw Error('Expected two cached accounts with only beta authorized');
  });
  await coldCtx.setOffline(true);
  await switchSeed.close();
  const isolatedReopen=await coldCtx.newPage();
  await isolatedReopen.goto(url,{waitUntil:'load'});
  await visibleOfflineTripCard(isolatedReopen,'trip-beta');
  assert.deepEqual(await isolatedReopen.evaluate(()=>({
    owner:session?.user?.id,readOnly:offlineReadOnlySession,hasToken:!!session?.access_token,
    visibleTrips:trips.map(row=>row.id),alphaStillStored:!!readOfflineTrips('account-alpha'),
    forbiddenRead:readOfflineTripSnapshot('trip-alpha')===null
  })),{owner:'account-beta',readOnly:true,hasToken:false,
    visibleTrips:['trip-beta'],alphaStillStored:true,forbiddenRead:true});
  assert.equal(await isolatedReopen.locator('[data-select-trip="trip-alpha"]').count(),0);
  await isolatedReopen.locator('[data-select-trip="trip-beta"]').click();
  await isolatedReopen.locator('#genericDashboardView [data-open="documentsView"]').click();
  await isolatedReopen.locator('#documentsList .doc-card h3').getByText('Document privat beta').waitFor({state:'visible'});
  assert.equal(await isolatedReopen.locator('#documentsList').getByText('Document privat alpha').count(),0);
  await isolatedReopen.evaluate(()=>setAppView('genericDashboardView'));
  await isolatedReopen.locator('#genericDashboardView [data-open="itineraryView"]').click();
  await isolatedReopen.locator('#genericItineraryDayTabs [data-generic-itinerary-day="2026-10-09"]').click();
  await isolatedReopen.locator('#genericItineraryDays').getByText('Pla privat beta').waitFor({state:'visible'});
  assert.equal(await isolatedReopen.locator('#genericItineraryContent').getByText('Pla privat alpha').count(),0);
  console.log('PASS same-device accounts isolate cached trips, document cards and itinerary after cold offline start');
  // A deliberately expired SDK session must not defeat the valid offline grant.
  await isolatedReopen.evaluate(()=>{
    const key=db.auth.storageKey;
    if(!key||readOfflineSessionGrant()?.userId!=='account-beta')throw Error('Missing verified SDK fixture scope');
    localStorage.setItem(key,JSON.stringify({
      access_token:'expired-fixture-access',refresh_token:'expired-fixture-refresh',
      token_type:'bearer',expires_in:3600,expires_at:Math.floor(Date.now()/1000)-120,
      user:{id:'account-beta',email:'beta@example.invalid',role:'authenticated',aud:'authenticated'}
    }));
  });
  await isolatedReopen.close();
  const expiredSdkPage=await coldCtx.newPage();
  await expiredSdkPage.goto(url,{waitUntil:'load'});
  await visibleOfflineTripCard(expiredSdkPage,'trip-beta');
  assert.deepEqual(await expiredSdkPage.evaluate(()=>({
    account:session?.user?.id,readOnly:offlineReadOnlySession,serverToken:!!session?.access_token,
    storedAccessExpired:JSON.parse(localStorage.getItem(db.auth.storageKey)).expires_at<Date.now()/1000
  })),{account:'account-beta',readOnly:true,serverToken:false,storedAccessExpired:true});
  console.log('PASS expired Supabase SDK session fixture cold-opens cached trip in read-only mode');
  // Final browser gate: a *reachable* auth server rejects the expired token.
  // No production network, user data, or token is used. This runs after the
  // existing offline and cross-account cold-start tests, without invalidating
  // their prepared snapshots.
  await coldCtx.route('https://otueskpksylzvkhldoft.supabase.co/auth/v1/health',route=>
    route.fulfill({status:200,contentType:'application/json',
      headers:{'access-control-allow-origin':'*'},body:'{"status":"ok"}'}));
  await expiredSdkPage.evaluate(()=>{
    db.auth.getSession=async()=>({data:{session:null},error:null});
    db.auth.getUser=async()=>{throw Error('getUser must not run without a session')};
  });
  await coldCtx.setOffline(false);
  await expiredSdkPage.waitForFunction(()=>!offlineReadOnlySession&&session===null&&
    !document.getElementById('loginCard').classList.contains('hidden'),{timeout:15000});
  const revoked=await expiredSdkPage.evaluate(async()=>{
    const owner='account-beta';
    return {
      grant:readOfflineSessionGrant(),
      snapshots:readOfflineTrips(owner),
      principal:session?.user?.id||null,
      viewerClosed:document.getElementById('documentViewer').classList.contains('hidden'),
      signedOut:!document.getElementById('loginCard').classList.contains('hidden')
    };
  });
  assert.deepEqual(revoked,{grant:null,snapshots:null,principal:null,viewerClosed:true,signedOut:true},
    'Expired session rejected online must close and revoke its local offline grant');
  console.log('PASS expired SDK session revoked after reconnect: no token, offline grant or private trip access');
  await coldCtx.close();
  }
}finally{await browser.close();await new Promise(resolve=>server.close(resolve))}
