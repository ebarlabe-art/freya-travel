import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {mkdir,readFile} from 'node:fs/promises';
import {extname,resolve,sep} from 'node:path';
import {pathToFileURL} from 'node:url';

const dist=resolve(process.env.PAGES_DIST||'dist');
const screenshots=process.env.TRAVEL_BOOK_SCREENSHOTS;
const playwright=await import(process.env.PLAYWRIGHT_MODULE?pathToFileURL(process.env.PLAYWRIGHT_MODULE).href:'playwright');
const engine=process.env.TRAVEL_BOOK_ENGINE||'chromium';
const browser=await playwright[engine].launch({headless:true,...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{})});
const mime={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.webmanifest':'application/manifest+json'};
let photo;
const server=createServer(async(req,res)=>{
  const path=new URL(req.url,'http://localhost').pathname;
  if(path==='/freya-travel/fixture-photo.png'&&photo){
    res.writeHead(200,{'Content-Type':'image/png'}).end(photo);
    return;
  }
  const file=resolve(dist,path.slice('/freya-travel/'.length)||'index.html');
  if(!path.startsWith('/freya-travel/')||!file.startsWith(dist+sep)){res.writeHead(404).end();return}
  try{
    const body=await readFile(file);
    res.writeHead(200,{'Content-Type':mime[extname(file)]||'application/octet-stream'}).end(body);
  }catch{res.writeHead(404).end()}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const url='http://127.0.0.1:'+server.address().port+'/freya-travel/';

async function boot(locale='ca-ES',width=390){
  const context=await browser.newContext({locale,viewport:{width,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2,serviceWorkers:'block'});
  // Isolate network traffic while leaving the exporter's data and blob URLs local.
  await context.route(/^https?:\/\//,route=>{
    const target=route.request().url();
    if(target.startsWith(url))return route.continue();
    if(target==='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2'){
      return route.fulfill({path:'node_modules/@supabase/supabase-js/dist/umd/supabase.js',contentType:'text/javascript'});
    }
    return route.abort();
  });
  const page=await context.newPage();
  page.setDefaultTimeout(10000);
  await page.goto(url);
  return {context,page};
}

const capture=async(page,name)=>{
  if(screenshots){
    await mkdir(screenshots,{recursive:true});
    await page.screenshot({path:resolve(screenshots,name+'.png')});
  }
};

try{
  const {context,page}=await boot();
  const fixtureImage=await page.evaluate(()=>{
    const id=n=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0');
    session={user:{id:id(90)},access_token:'synthetic'};
    trip={id:id(91),name:'Eivissa i Formentera',experience_key:null};
    const documents=[1,2].map(n=>({id:id(n),title:'IMG_'+n,file_name:'IMG_'+n}));
    const assets=[],compositions=[],pages=[],versions=[];
    const canvas=document.createElement('canvas');canvas.width=360;canvas.height=240;
    const ctx=canvas.getContext('2d');
    const sky=ctx.createLinearGradient(0,0,0,240);
    sky.addColorStop(0,'#487bb7');sky.addColorStop(.52,'#f3ba90');sky.addColorStop(.53,'#418fa2');sky.addColorStop(1,'#23617a');
    ctx.fillStyle=sky;ctx.fillRect(0,0,360,240);
    ctx.fillStyle='#ffddb0';ctx.beginPath();ctx.arc(245,99,19,0,2*Math.PI);ctx.fill();
    ctx.fillStyle='#50627b';ctx.beginPath();ctx.moveTo(0,180);ctx.lineTo(58,145);ctx.lineTo(101,58);ctx.lineTo(150,129);ctx.lineTo(188,152);ctx.lineTo(0,203);ctx.fill();
    const image=new URL('fixture-photo.png',location.href).href;
    let book=null,edition=null;
    window.albumFixture={calls:[],allowSecond:false};
    const data=rows=>({data:rows,error:null});
    const tables={
      travel_documents:()=>documents,travel_books:()=>book?[book]:[],travel_book_editions:()=>edition?[edition]:[],
      travel_book_assets:()=>assets.filter(asset=>asset.status==='ready'),travel_book_compositions:()=>compositions,
      travel_book_pages:()=>pages,travel_book_composition_versions:()=>versions,
      travel_book_source_snapshots:()=>documents.map((doc,n)=>({id:id(40+n),payload:{local_date:'2026-09-0'+(n+1)}})),
      travel_book_asset_variants:()=>assets.filter(asset=>asset.status==='ready').flatMap(asset=>['thumbnail','preview'].map(kind=>({asset_id:asset.id,kind,storage_path:asset.id+kind,width_px:360,height_px:240})))
    };
    db.from=table=>{
      const query={then:resolve=>Promise.resolve(data(tables[table]?.()||[])).then(resolve)};
      for(const method of ['select','eq','order','limit','in','is','not'])query[method]=()=>query;
      return query;
    };
    Object.defineProperty(db,'storage',{value:{from:()=>({
      createSignedUrl:async()=>data({signedUrl:image}),
      createSignedUrls:async paths=>data(paths.map(path=>({path,signedUrl:image})))
    })}});
    db.rpc=async(name,args)=>{
      if(name==='get_travel_book_ingestion_v1'){
        const asset=assets.find(row=>row.id===args.p_asset_id);
        return data({snapshot_id:asset.snapshot_id,processing_state:asset.status});
      }
      window.albumFixture.calls.push([name,args]);
      if(name==='create_travel_book_v1')book={id:args.p_book_id,title:args.p_title};
      if(name==='create_travel_book_edition_v1')edition={id:args.p_edition_id,title:args.p_title,structure_version:1};
      if(name==='request_travel_book_photo_v1'){
        const index=documents.findIndex(doc=>doc.id===args.p_document_id);
        let asset=assets.find(row=>row.source_document_id_at_capture===args.p_document_id);
        if(!asset){
          asset={id:id(20+index),source_document_id_at_capture:args.p_document_id,snapshot_id:id(40+index),status:'pending'};
          assets.push(asset);
        }
        if(index===0||window.albumFixture.allowSecond)asset.status='ready';
        return data({asset_id:asset.id});
      }
      if(name==='change_travel_book_structure_v1'){
        for(const row of args.p_add){
          const composition={id:row.id,current_version:1};
          compositions.push(composition);
          pages.push({id:row.page_ids[0],composition_id:row.id,slot:0,position:pages.length});
          versions.push({composition_id:row.id,version:1,document:null});
        }
        edition.structure_version++;
        return data({structure_version:edition.structure_version});
      }
      if(name==='save_travel_book_compositions_v1'){
        const [{document}]=args.p_changes;
        const row=compositions.find(row=>row.id===document.composition_id);
        versions.push({composition_id:row.id,version:++row.current_version,document});
        return data({compositions:[{composition_id:row.id,version:row.current_version}]});
      }
      return data({});
    };
    hide('auth');
    for(let root=$('genericDashboardView').parentElement;root;root=root.parentElement)root.classList.remove('hidden');
    APP_VIEWS.forEach(view=>$(view).classList.toggle('hidden',view!=='genericDashboardView'));
    document.querySelectorAll('#genericDashboardView [data-open="travelBookView"]').forEach(button=>{
      for(let root=button;root&&root.id!=='genericDashboardView';root=root.parentElement)root.classList.remove('hidden');
    });
    return canvas.toDataURL('image/png').split(',')[1];
  });
  photo=Buffer.from(fixtureImage,'base64');
  const entry=page.locator('#genericDashboardView [data-open="travelBookView"]');
  const edit=page.locator('#travelBookEdit'),back=page.locator('#travelBookBack'),pdf=page.locator('#travelBookExport');
  const calls=()=>page.evaluate(()=>window.albumFixture.calls);
  const ready=()=>page.waitForFunction(()=>!document.getElementById('travelBookEdit').disabled);
  await entry.click();
  await ready();
  assert.match(await edit.textContent(),/Crea el teu àlbum/);
  assert.equal(await pdf.isDisabled(),true);
  assert.deepEqual(await calls(),[]);
  await capture(page,'01-crea-album');
  await edit.click();
  await page.waitForFunction(()=>!document.getElementById('travelBookEditor').inert);
  await page.getByText('Format de l’àlbum',{exact:true}).click();
  await capture(page,'03-editor');
  await page.locator('[data-tb-edit="title"]').first().fill('Capvespre a la costa');
  await page.locator('[data-tb-edit="title"]').first().press('Tab');
  await page.waitForFunction(()=>document.getElementById('travelBookMessage').textContent==='✓ Canvis desats.');
  await page.locator('.travel-book-personalization summary').first().click();
  assert.equal(await page.locator('[data-tb-appearance="0"]').first().isVisible(),true);
  await back.click();
  await page.locator('#travelBookBatchButton').waitFor();
  await capture(page,'06-fotos-pendents');
  const beforeRetry=await calls();
  assert.equal(beforeRetry.filter(([name])=>name==='create_travel_book_v1').length,1);
  assert.equal(beforeRetry.filter(([name])=>name==='create_travel_book_edition_v1').length,1);
  await page.goForward();
  await page.waitForFunction(()=>!document.getElementById('travelBookEditor').inert);
  await page.goBack();
  await ready();
  await back.click();
  await entry.waitFor();
  await entry.click();
  await ready();
  assert.deepEqual(await calls(),beforeRetry,'Opening an existing album does not write or ingest');
  assert.match(await edit.textContent(),/Edita el teu àlbum/);
  await page.evaluate(()=>{window.albumFixture.allowSecond=true});
  await page.locator('#travelBookBatchButton').click();
  await ready();
  assert.equal(await page.locator('#travelBookBatchCard').isVisible(),false);
  assert.match(await page.locator('#travelBookSummary').textContent(),/3 pàgines · 2 dies · 2 fotos/);
  assert.match(await page.locator('[data-tb-edit="title"]').first().textContent(),/Capvespre a la costa/);
  await capture(page,'02-album-existent');
  const afterRetry=await calls();
  assert.deepEqual(afterRetry.filter(([name])=>name==='request_travel_book_photo_v1').map(([,args])=>args.p_document_id.slice(-1)),['1','2','2']);
  assert.equal(new Set(afterRetry.map(([,args])=>args.p_book_id)).size,1);

  await page.locator('#travelBookDigital').click();
  await capture(page,'04-album-digital');
  await page.locator('#travelBookOpenReader').click();
  await page.locator('#travelBookReaderNext').click();
  assert.match(await page.locator('#travelBookReaderContent').textContent(),/Capvespre a la costa/);
  await capture(page,'07-lectura');
  await page.locator('#travelBookReaderClose').click();
  await page.locator('#travelBookDigital').click();
  await page.locator('#travelBookPortable').click();
  const portableButton=page.locator('#travelBookPortable');
  await page.waitForFunction(()=>!document.getElementById('travelBookPortable').disabled);
  assert.equal(await portableButton.textContent(),'Desa el fitxer HTML',await page.locator('#travelBookPortableStatus').textContent());
  const [book]=await Promise.all([page.waitForEvent('download'),portableButton.click()]);
  assert.match(await readFile(await book.path(),'utf8'),/Capvespre a la costa/);
  await page.locator('#travelBookDigitalDialog [data-open=memoryMapView]').click();
  await page.locator('#memoryMapTitle').waitFor();
  await page.waitForFunction(()=>document.getElementById('memoryMapCanvas').textContent===dashboardText('mapEmpty'));
  await page.locator('#memoryMapBack').click();
  await ready();
  await pdf.click();
  await capture(page,'05-pdf');
  await page.locator('#travelBookMakePdf').click();
  await page.locator('#travelBookPdfFile').waitFor();
  const [file]=await Promise.all([page.waitForEvent('download'),page.locator('#travelBookPdfFile').click()]);
  assert.match(await readFile(await file.path(),'latin1'),/^%PDF-/);
  await page.locator('#travelBookPdfClose').click();
  await back.click();
  await entry.waitFor();
  await page.evaluate(()=>setAppView('photosView'));
  await page.locator('#createTravelBookButton').click();
  await ready();
  await back.click();
  await page.locator('#photosView').waitFor();
  assert.deepEqual(await calls(),afterRetry,'Opening from Photos, reading, downloading and map navigation do not write');
  await context.close();

  for(const [locale,expected] of [['es-ES','Crea tu álbum'],['en-GB','Create your album'],['fr-FR','Créez votre album'],['it-IT','Crea il tuo album']]){
    const {context,page}=await boot(locale,320);
    const layout=await page.evaluate(()=>{
      hide('auth');
      hide('loading');
      hide('noTrip');
      APP_VIEWS.forEach(view=>$(view).classList.toggle('hidden',view!=='travelBookView'));
      for(let root=$('travelBookView');root;root=root.parentElement)root.classList.remove('hidden');
      $('travelBookTitle').textContent='Eivissa i Formentera';
      return {viewport:innerWidth,content:document.documentElement.scrollWidth,overflow:[...document.querySelectorAll('body *')].filter(el=>el.getBoundingClientRect().right>321).slice(0,12).map(el=>el.id||el.className)};
    });
    assert.equal(layout.viewport,320,JSON.stringify(layout));
    assert.ok(layout.content<=layout.viewport,JSON.stringify(layout));
    assert.equal(await page.locator('#travelBookEditLabel').textContent(),expected);
    assert.equal(await page.locator('#travelBookDigitalDialog h2').getAttribute('lang'),locale.slice(0,2));
    await context.close();
  }
  console.log('PASS mobile Travel Book: read-only entry, explicit create, edit, recovery, history, map and both downloads');
}finally{
  await browser.close();
  server.close();
}
