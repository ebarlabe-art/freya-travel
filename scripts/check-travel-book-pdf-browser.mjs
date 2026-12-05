import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createServer} from 'node:http';
import {mkdtemp, readFile, readdir, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {extname, join, resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {setTimeout as delay} from 'node:timers/promises';

const dist = resolve(process.env.PAGES_DIST || 'dist');
const baseline = resolve(process.env.PDF_BASELINE_DIST || '');
assert.ok(process.env.PDF_BASELINE_DIST, 'Set PDF_BASELINE_DIST to the packaged build of PR #295.');
const playwright = await import(process.env.PLAYWRIGHT_MODULE ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href : 'playwright');
const engine = process.env.TRAVEL_BOOK_ENGINE || 'chromium';
const browser = await playwright[engine].launch({headless:true,...(process.env.CHROME_PATH ? {executablePath:process.env.CHROME_PATH} : {})});
const output = await mkdtemp(join(tmpdir(), 'travel-book-pdf-'));
const mime = {'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.webmanifest':'application/manifest+json'};
let mode = 'healthy';
let photo;
let requests = [];
let peakDownloads = 0;
const server = createServer(async (req, res) => {
 const url = new URL(req.url, 'http://localhost');
 if(url.pathname.startsWith('/photo/')){
  const number = Number(url.pathname.split('/').at(-1));
  if(req.headers['sec-fetch-dest'] === 'image'){
   res.writeHead(200, {'Content-Type':'image/png','Cache-Control':'no-store'}).end(photo);
   return;
  }
  const attempt = {number,closed:false,aborted:false};
  requests.push(attempt);
  peakDownloads = Math.max(peakDownloads,requests.filter(request=>!request.closed).length);
  let timer;
  res.on('close', ()=>{
   clearTimeout(timer);
   attempt.closed = true;
   attempt.aborted = !res.writableEnded;
  });
  const reply=()=>res.writeHead(200, {'Content-Type':'image/png','Cache-Control':'no-store'}).end(photo);
  if(mode==='missing' && number===3){
   timer=setTimeout(()=>res.writeHead(404).end(), 250);
  }else if((mode==='missing' && number===4) || (mode==='timeout' && number===3) || mode==='cancel'){
   // An incomplete body proves that abort also covers response.blob().
   res.writeHead(200, {'Content-Type':'image/png','Content-Length':photo.length});
   res.write(photo.subarray(0, 30));
  }else{
   timer=setTimeout(reply, mode==='long' ? 1000 : 150);
  }
  return;
 }
 const match=url.pathname.match(/^\/(base|current|freya-travel)\/(.*)$/);
 if(!match){res.writeHead(404).end();return}
 const file=join(match[1]==='base' ? baseline : dist, match[2] || 'index.html');
 try{
  const body=await readFile(file);
  res.writeHead(200,{'Content-Type':mime[extname(file)]||'application/octet-stream'}).end(body);
 }catch{res.writeHead(404).end()}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const origin='http://127.0.0.1:'+server.address().port;
const context = await browser.newContext({serviceWorkers:'block',viewport:{width:390,height:844},deviceScaleFactor:2,locale:'ca-ES',isMobile:true,hasTouch:true});
await context.route('**/*', route => route.request().url().startsWith(origin+'/') ? route.continue() : route.abort());
const page = await context.newPage();
page.setDefaultTimeout(65000);
const make=page.locator('#travelBookMakePdf');
const link=page.locator('#travelBookPdfFile');
const status=page.locator('#travelBookPrintDialog [role=status]');

async function openBook(build='current', count=2) {
 await page.goto(origin+'/'+build+'/');
 photo ??= Buffer.from(await page.evaluate(()=>{
  const canvas=document.createElement('canvas');canvas.width=160;canvas.height=120;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#1478d0';ctx.fillRect(0,0,160,120);
  ctx.fillStyle='#ec8620';ctx.fillRect(10,15,85,80);
  ctx.fillStyle='#164630';ctx.fillRect(100,50,45,65);
  return canvas.toDataURL('image/png').split(',')[1];
 }), 'base64');
 await page.evaluate(async count=>{
  const id=n=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0');
  session={user:{id:id(90)}};
  trip={id:id(91),experience_key:null};
  const api=await travelBookProposalApi();
  await travelBookEditorApi();
  const proposal=api.buildInitialTravelBookProposal({
   trip_id:trip.id,book_id:id(92),title:'Àlbum de prova',
   photos:[1,2,3,4].map(n=>({asset_id:id(n),status:'ready'}))
  });
  proposal.cover={asset_id:id(1)};
  const section=proposal.sections[0], template=section.pages[0];
  section.pages=Array.from({length:count},(_,i)=>({
   ...structuredClone(template),index:i,title:'Pàgina '+(i+1),subtitle:'Text editorial',
   creative_style:['hero_editorial','scrapbook','narrative'][i%3],
   editorial_format:i%2 ? 'landscape' : 'portrait',
   visual:['#ffffff','#123456',1],
   items:(i===0 ? [2] : [3,4]).map(asset=>({
    ...structuredClone(template.items[0]),asset_id:id(asset),overlay_text:'Record '+asset,
    editor_crop:{x:.08,y:.12,width:.8,height:.7}
   }))
  }));
  const visuals=new Map([1,2,3,4].map(n=>[id(n),location.origin+'/photo/'+n]));
  renderTravelBookProposal(proposal,visuals,4,null);
  travelBookProposalState.api=api;
  APP_VIEWS.forEach(view=>document.getElementById(view)?.classList.toggle('hidden',view!=='travelBookView'));
  for(let el=document.getElementById('travelBookView');el;el=el.parentElement)el.classList.remove('hidden');
  // The trip is open in an authenticated session. Keep the synthetic login form
  // out of the viewport so the export click starts at the same scroll position.
  document.getElementById('auth').classList.add('hidden');
  window.scrollTo(0,0);
 },count);
 await page.locator('#travelBookExport').click();
 await make.waitFor({state:'visible'});
}

async function waitForStatus(pattern) {
 await page.waitForFunction(source=>new RegExp(source).test(document.querySelector('#travelBookPrintDialog [role=status]')?.textContent),pattern.source);
 assert.match(await status.textContent(),pattern);
}
async function waitForRequests(predicate) {
 for(let i=0;i<100;i++){
  if(predicate())return;
  await delay(50);
 }
 assert.fail('Unexpected photo requests: '+JSON.stringify(requests));
}
async function noPdf() {
 assert.equal(await link.isVisible(),false);
 assert.equal(await link.getAttribute('href'),null);
 assert.equal(await make.isEnabled(),true);
 assert.equal(await page.locator('iframe.html2canvas-container').count(),0);
}
async function download() {
 await link.waitFor({state:'visible'});
 const downloaded=page.waitForEvent('download');
 await link.click();
 const file=await downloaded;
 assert.match(file.suggestedFilename(),/\.pdf$/);
 return readFile(await file.path());
}

function ppm(file) {
 const header=file.subarray(0,128).toString('ascii').match(/^P6\s+(\d+)\s+(\d+)\s+255\n/);
 assert.ok(header,'Expected an 8-bit RGB PPM');
 const dimensions=header.slice(1).map(Number);
 const pixels=file.subarray(header[0].length);
 assert.equal(pixels.length,dimensions[0]*dimensions[1]*3);
 return {dimensions,pixels};
}
function compareRasters(expected,actual,name) {
 assert.deepEqual(actual.dimensions,expected.dimensions,name);
 let different=0, maximum=0;
 for(let i=0;i<actual.pixels.length;i+=3){
  const delta=Math.max(
   Math.abs(actual.pixels[i]-expected.pixels[i]),
   Math.abs(actual.pixels[i+1]-expected.pixels[i+1]),
   Math.abs(actual.pixels[i+2]-expected.pixels[i+2])
  );
  if(delta)different++;
  maximum=Math.max(maximum,delta);
 }
 // Independent browser decodes and JPEG rounding can differ by one RGB level.
 assert.ok(maximum<=1 && different<=actual.pixels.length/3*.0001,
  name+': '+different+' different pixels, maximum channel delta '+maximum);
 return different;
}

try {
 await openBook();
 assert.equal(requests.length,0,'Opening the PDF dialog must not start a batch download');
 await make.click();
 const healthy=await download();
 assert.equal((healthy.toString('latin1').match(/\/Type\s*\/Page\b/g)||[]).length,3);

 mode='timeout';requests=[];
 await openBook();
 await make.click();
 await waitForRequests(()=>requests.some(r=>r.number===3));
 await waitForStatus(/triga massa/);
 await waitForRequests(()=>requests.some(r=>r.number===3&&r.aborted));
 await noPdf();
 console.log('PASS slow connection: delayed photos succeed, 15 s timeout closes a stalled body, no partial PDF');

 mode='missing';requests=[];
 await make.click();
 await waitForStatus(/No s’ha pogut carregar una fotografia/);
 await waitForRequests(()=>requests.some(r=>r.number===4&&r.aborted));
 await noPdf();
 console.log('PASS inaccessible photo: a late 404 aborts sibling downloads and prevents a partial file');

 mode='healthy';requests=[];
 await make.click();
 const retried=await download();
 assert.equal((retried.toString('latin1').match(/\/Type\s*\/Page\b/g)||[]).length,3);
 assert.equal(requests[0].number,1);
 console.log('PASS retry: fresh attempt in the same dialog, all three pages generated');

 for(const action of ['#travelBookCancelPdf','#travelBookPdfClose','Escape']){
  mode='cancel';requests=[];
  await openBook();
  await make.click();
  await waitForRequests(()=>requests.length===1);
  if(action==='Escape')await page.keyboard.press('Escape');
  else await page.locator(action).click();
  await waitForRequests(()=>requests[0].aborted);
  if(action==='#travelBookCancelPdf'){await waitForStatus(/cancel·lat/);await noPdf()}
  else assert.equal(await page.locator('#travelBookPrintDialog').count(),0);
  assert.equal(requests.length,1);
 }
 console.log('PASS cancellation: Cancel, Close and Escape terminate the in-flight response and stop the album');

 mode='long';requests=[];peakDownloads=0;
 await openBook('current',24);
 const started=Date.now();
 await make.click();
 await waitForRequests(()=>requests.length===1);
 assert.equal(requests[0].number,1);
 assert.equal(await page.locator('#travelBookPrintPages').count(),0);
 const longPdf=await download();
 assert.equal((longPdf.toString('latin1').match(/\/Type\s*\/Page\b/g)||[]).length,25);
 assert.equal(requests.length,48);
 assert.equal(peakDownloads,2);
 assert.equal(await page.locator('iframe.html2canvas-container').count(),0);
 assert.equal(await page.evaluate(()=>[...document.body.children].some(el=>el.style.pointerEvents==='none'&&el.querySelector('.travel-book-page'))),false);
 console.log('PASS long album: 25 pages, 48 fetches, no full print tree or retained render frame, '+Math.round((Date.now()-started)/1000)+' s');

 mode='healthy';requests=[];
 await openBook('current',3);
 await make.click();
 const currentPdf=await download();
 assert.equal(await page.locator('#travelBookSharePdf').count(),0);
 assert.equal(await page.locator('#travelBookPdfClose').isVisible(),true);
 await page.locator('#travelBookPreparePrint').click();
 await page.evaluate(()=>{window.print=()=>{window.printActivated=navigator.userActivation.isActive}});
 await page.locator('#travelBookPrintNow').click();
 assert.equal(await page.evaluate(()=>window.printActivated),true);
 assert.equal(await page.locator('.travel-book-print-sheet').count(),4);
 await page.locator('#travelBookPrintReadyClose').click();
 assert.equal(await page.locator('#travelBookPrintDialog').count(),0);
 assert.equal(await page.locator('#travelBookPrintPages').count(),0);

 await openBook('base',3);
 await make.click();
 const oldPdf=await download();
 let original, roundingPixels=0;
 for (const [label,pdf] of [['old',oldPdf],['new',currentPdf]]){
  const dir=await mkdtemp(join(output,label));
  const file=join(dir,'album.pdf');
  await writeFile(file,pdf);
  execFileSync('pdfimages',[file,join(dir,'image')]);
  execFileSync('pdftoppm',['-r','96',file,join(dir,'page')]);
  const artifacts=(await readdir(dir)).filter(name=>name.startsWith('page-')||name.startsWith('image-')).sort();
  assert.equal(artifacts.filter(name=>name.startsWith('page-')).length,4);
  assert.equal(artifacts.filter(name=>name.startsWith('image-')).length,4);
  const rasters=await Promise.all(artifacts.map(async name=>ppm(await readFile(join(dir,name)))));
  if(label==='old')original=rasters;
  else for(const [index,name] of artifacts.entries())roundingPixels+=compareRasters(original[index],rasters[index],name);
 }
 console.log('PASS PDF regression against #295: four A4 pages in mixed orientations, matching image resolution and layout ('+roundingPixels+' pixels differ by 1/255), native print activation retained');
}catch(error){
 console.error('PDF dialog:', await status.textContent({timeout:1000}).catch(()=>null));
 throw error;
}finally{
 await browser.close();
 await new Promise(resolve=>server.close(resolve));
 await rm(output,{recursive:true,force:true});
}
