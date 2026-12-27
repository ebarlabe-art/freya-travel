import {createTripInsightsHandler} from '../supabase/functions/trip-insights/handler.mjs';
import assert from 'node:assert/strict';
import {mkdir,readFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {extname,resolve,sep} from 'node:path';
import {pathToFileURL} from 'node:url';

const engine=process.env.BROWSER_ENGINE||'chromium';
const playwright=await import(process.env.PLAYWRIGHT_MODULE
  ?pathToFileURL(process.env.PLAYWRIGHT_MODULE).href:'playwright');
const dist=resolve('dist'),captures=process.env.TRIP_DASHBOARD_CAPTURES;
if(captures)await mkdir(captures,{recursive:true});
const server=createServer(async(request,response)=>{
  const name=new URL(request.url,'http://local').pathname.replace(/^\/freya-travel\//,'');
  const path=resolve(dist,name||'index.html');
  if(!path.startsWith(dist+sep)){response.writeHead(404).end();return}
  try{
    const body=await readFile(path);
    const types={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css'};
    response.setHeader('Content-Type',types[extname(path)]||'application/octet-stream');
    response.end(body);
  }catch{response.writeHead(404).end()}
});
let browser,diagnosticPage,diagnosticMode,diagnosticStage;
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const url=`http://127.0.0.1:${server.address().port}/freya-travel/`;
// A valid src can still be occluded. Compare the painted hero with and without the photo.
async function assertPaintedCover(dashboard,key,mode){
  const hero=dashboard.locator('.me-trip-hero');
  const frame={animations:'disabled',scale:'css'};
  const visible=await hero.screenshot({...frame,path:captures?resolve(captures,mode+'-'+key+'-cover.png'):undefined});
  const hidden=await hero.screenshot({...frame,style:'.me-trip-cover{visibility:hidden!important}'});
  const ratio=await hero.evaluate(async(_,frames)=>{
    const [a,b]=await Promise.all(frames.map(async frame=>{
      const img=new Image(),canvas=document.createElement('canvas');
      img.src='data:image/png;base64,'+frame;
      await img.decode();
      canvas.width=img.width;
      canvas.height=img.height;
      const ctx=canvas.getContext('2d');
      ctx.drawImage(img,0,0);
      return ctx.getImageData(0,0,img.width,img.height).data;
    }));
    let changed=0;
    for(let i=0;i<a.length;i+=4){
      if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>60)changed++;
    }
    return changed*4/a.length;
  },[visible,hidden].map(buffer=>buffer.toString('base64')));
  console.log(engine,mode,key,'photo contribution',Math.round(ratio*100)+'%');
  assert.ok(ratio>0.25,'The photo must visibly contribute to the trip cover');
}
const user='00000000-0000-4000-8000-000000000001';
const day=offset=>new Date(Date.now()+offset*86_400_000).toISOString().slice(0,10);
const fixtures=[
  {key:'london',name:'Londres',zone:'Europe/London',range:[-40,-36],experience_key:'london-2026'},
  {key:'riga',name:'Riga i Tallinn',zone:'Europe/Riga',range:[14,18],stops:[['Riga','LV'],['Tallinn','EE']]},
  {key:'eivissa',name:'Eivissa',zone:'Europe/Madrid',range:[-2,2],stops:[['Eivissa','ES']]},
  {key:'records',name:'Vall d’Aran',zone:'Europe/Madrid',range:[-12,-6],stops:[['Vielha','ES']]}
].map(({key,name,zone,range,experience_key=null,stops=[]},index)=>({key,
  trip:{id:`10000000-0000-4000-8000-00000000000${index+1}`,name,experience_key,time_zone:zone,
    start_date:day(range[0]),end_date:day(range[1]),is_owner:key!=='records',owner_id:user,invite_code:'LOCAL'},
  stops:stops.map(([canonical_name,country_code],position)=>({id:String(position),position,
    canonical_name,country_code,time_zone:zone}))
}));
const planning=fixtures[1].trip.id;

try{
  const desktop=['desktop',{width:1280,height:900},'en-GB'];
  const modes=process.env.TRIP_DASHBOARD_DESKTOP_ONLY==='1'?[desktop]:[
    ['mobile',{width:390,height:844},'ca-ES'],
    engine==='webkit'?['tablet',{width:1024,height:768},'ca-ES']:desktop
  ];
  devices: for(const [mode,viewport,locale] of modes){
    diagnosticMode=mode;
    diagnosticStage='browser launch';
    // Isolate each device's worker and navigation lifecycle.
    browser=await playwright[engine].launch({headless:true,executablePath:engine==='chromium'?process.env.CHROME_PATH:undefined});
    const context=await browser.newContext({viewport,locale,isMobile:mode!=='desktop',hasTouch:mode!=='desktop',reducedMotion:'reduce'});

    const insights=createTripInsightsHandler({
      authorize:async()=>user,readTrip:async()=>fixtures[1].trip,readStops:async()=>fixtures[1].stops,
      generate:async({destinations})=>{
        const items=destinations.map(({name})=>({
          destination:name,topic:'transport',title:'Transport a '+name,
          detail:'Consulta els horaris del tramvia de '+name+' abans de sortir.',
          source_title:name,source_url:'https://example.org/'+name
        }));
        return {report:{items},sourceUrls:items.map(item=>item.source_url)};
      }
    });
    // WebKit can bypass context.route on service-worker-controlled pages.
    // Keep the SDK and the real handler, but isolate their transport in memory.
    await context.exposeFunction('fixtureInsights',async body=>{
      assert.equal(JSON.parse(body).trip_id,planning);
      const response=await insights(new Request(new URL('trip-insights',url),{method:'POST',body}));
      return {status:response.status,body:await response.text()};
    });
    await context.route('**/*',route=>{
      const target=new URL(route.request().url());
      if(target.origin===new URL(url).origin)return route.continue();
      if(target.hostname.endsWith('.supabase.co'))return route.fulfill({json:[]});
      return route.abort();
    });
    await context.routeWebSocket('**/*',socket=>socket.close());
    const page=await context.newPage(),errors=[];
    diagnosticPage=page;
    diagnosticStage='PWA startup';
    page.on('pageerror',error=>errors.push(error.message));
    page.setDefaultTimeout(12000);
    await page.goto(url);
    await page.waitForFunction(()=>typeof renderSession==='function'&&authInitializationResolved&&navigator.serviceWorker.controller!==null);
    await page.locator('#loginCard').waitFor({state:'visible'});
    await page.evaluate(async({fixtures,user,planning})=>{
      db.rpc=async name=>({data:name==='get_my_trips'?fixtures.map(item=>item.trip):[],error:null});
      db.from=table=>{
        let selected;
        const query=new Proxy({}, {get(_,key){
          if(key==='then')return (resolve,reject)=>{
            const at=minutes=>new Date(Date.now()+minutes*60000).toISOString();
            const agenda=['Passeig per Dalt Vila','Dinar al port'].map((title,i)=>({
              id:'manual-'+i,trip_id:selected,title,time_zone:'Europe/Madrid',timing_kind:'exact',
              starts_at:at(i?45:-30),ends_at:at(i?95:15),status:'planned'
            }));
            const data=table==='trip_itinerary_items'&&selected===fixtures[2].trip.id?agenda:table==='trip_stops'?(selected?fixtures.find(item=>item.trip.id===selected)?.stops||[]:
              fixtures.flatMap(item=>item.stops.map(stop=>({...stop,trip_id:item.trip.id})))):
              table==='trip_proposal_handoffs'?[{trip_id:planning}]:table==='checklist_items'?
                [{id:'check-a',text:'Test',done:false,category:'general'}]:[];
            return Promise.resolve({data,error:null}).then(resolve,reject);
          };
          if(key==='eq')return (field,value)=>{if(field==='trip_id')selected=value;return query};
          return ()=>query;
        }});
        return query;
      };
      db.channel=()=>{
        const channel={on:()=>channel,subscribe:()=>channel,unsubscribe:async()=>{}};
        return channel;
      };
      db.removeChannel=async()=>{};
      // Simulate an SDK waiting for auth before fetch can observe the abort.
      const functions=db.functions,invoke=functions.invoke.bind(functions);
      const transport=functions.fetch.bind(functions);
      functions.fetch=async(url,options)=>{
        if(!new URL(url).pathname.endsWith('/trip-insights'))return transport(url,options);
        if(JSON.parse(options.body).trip_id!==planning)return Response.json({error:'unavailable'},{status:503});
        const {status,body}=await window.fixtureInsights(options.body);
        return new Response(body,{status,headers:{'Content-Type':'application/json'}});
      };
      const schedule=window.setTimeout;
      window.setTimeout=(fn,ms,...args)=>{
        if(ms===90000){window.expireInsights=fn;window.setTimeout=schedule}
        return schedule(fn,ms,...args);
      };
      functions.invoke=(name,options)=>{
        if(name==='trip-insights'&&options.body.trip_id===planning){
          functions.invoke=invoke;
          return new Promise(()=>{});
        }
        return invoke(name,options);
      };
      Object.defineProperty(db,'functions',{value:functions,configurable:true});
      await renderSession({user:{id:user,email:'fixture@example.invalid'}});
    },{fixtures,user,planning});
    if(engine==='webkit'&&mode==='desktop'){
      page.on('console',message=>{if(message.text().startsWith('[desktop trace]'))console.log(message.text())});
      page.on('pageerror',error=>console.error('[desktop trace] pageerror',error.message));
      await page.evaluate(()=>{
        const trace=(...args)=>console.log('[desktop trace]',...args);
        for(const name of ['openHomeTrip','recordHomeTripEntry','selectTrip','clearGenericItineraryState','disconnectTripRealtime','clearTripScopedState','updateTripPresentation','renderTripsHome','renderTripCover','renderTripHome','setAppView','stopCatalanNarration','initGlobalSearch','initializeChecklistDefaults']){
          const original=window[name];
          if(typeof original!=='function'){trace('missing',name);continue}
          window[name]=function(...args){
            trace('enter',name);
            try{
              const result=original.apply(this,args);
              trace('return',name);
              if(result instanceof Promise)result.then(()=>trace('resolved',name),error=>trace('rejected',name,String(error)));
              return result;
            }catch(error){trace('threw',name,String(error));throw error}
          };
        }
        document.addEventListener('click',event=>trace('click',event.target?.closest('button')?.outerHTML.slice(0,200)||event.target?.tagName),true);
      });
    }
    diagnosticStage='authenticated Home';
    const home=page.locator('#tripsHomeView');
    await home.waitFor({state:'visible'});

    assert.equal(await home.locator('[data-trip-text="affiliateTerms"],[data-trip-text="insuranceLegal"]').count(),0);
    await page.evaluate(()=>{
      window.profileWrites=[];
      db.auth.getUser=async()=>({data:{user:session.user}});
      db.auth.updateUser=async attrs=>{
        profileWrites.push(Object.keys(attrs));
        const user={...session.user,user_metadata:{...session.user.user_metadata,...attrs.data}};
        return {data:{user}};
      };
    });
    await home.locator('#meNavProfile').click();
    const profile=page.locator('#meProfile');
    await profile.locator('[name=first]').fill('Synthetic');
    await profile.locator('[name=last]').fill('Traveller');
    await profile.locator('[data-profile-names] button').click();
    await page.waitForFunction(()=>session.user.user_metadata?.vola?.first==='Synthetic');
    assert.equal(await profile.locator('[name=last]').inputValue(),'Traveller');
    await profile.locator('[data-me-close]').click();
    await home.locator('#meNavProfile').click();
    assert.equal(await profile.locator('[name=first]').inputValue(),'Synthetic');
    assert.equal(await profile.locator('[name=last]').inputValue(),'Traveller');
    await profile.locator('details summary').click();
    await profile.locator('[name=secret]').fill('synthetic-123');
    await profile.locator('[name=repeat]').fill('different-123');
    await profile.locator('[data-profile-secret] button').click();
    assert.deepEqual(await page.evaluate(()=>profileWrites),[['data']]);
    assert.equal(await profile.locator('[name=secret]').inputValue(),'');
    assert.equal(await profile.evaluate(el=>el.scrollWidth<=el.clientWidth),true);
    await page.locator('#meLegalOpen').click();
    assert.equal(await page.locator('#meLegal p:visible').count(),2);
    await page.locator('#meLegal [data-me-close]').click();
    await page.locator('#meProfile [data-me-close]').click();
    for(const [index,category] of [[1,'upcomingTripsView'],[3,'pastTripsView'],[0,'pastTripsView'],[2,null]]){
      const {key,trip}=fixtures[index],generic=key!=='london';
      diagnosticStage=`open ${key} from Home`;
      if(category)await home.locator(`[data-home-view="${category}"]`).click();
      await page.locator(`[data-select-trip="${trip.id}"]:visible`).click();
      const dashboard=page.locator(generic?'#genericDashboardView':'#dashboardView');
      await dashboard.waitFor({state:'visible'});
      diagnosticStage=`dashboard ${key}`;
      if(process.env.TRIP_WEATHER_ONLY==='1'){
        await (await import('./check-trip-weather-browser.mjs')).checkTripWeather(page,captures);
        assert.deepEqual(errors,[]);
        break devices;
      }
      if(generic)await dashboard.locator('#genericChecklistModuleStatus').getByText(locale==='ca-ES'?'1 tasca pendent':'1 task left',{exact:true}).waitFor();
      const grid=dashboard.locator(generic?'#genericConfirmedSection .menu-grid':'.menu-grid');
      assert.equal(await grid.evaluate(node=>getComputedStyle(node).gridTemplateColumns.split(' ').length),
        generic?3:2);
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
      if(generic)assert.equal(await grid.locator('.menu-card').count(),6);
      const cards=await grid.locator('.menu-card').evaluateAll(nodes=>nodes.map(node=>{
        const style=getComputedStyle(node),icon=node.querySelector('.icon'),title=node.querySelector('strong'),copy=node.querySelector('small');
        return {height:node.getBoundingClientRect().height,border:style.borderRadius,
          ordered:(node.closest('#genericConfirmedSection')?
            icon.getBoundingClientRect().bottom<=title.getBoundingClientRect().top&&Math.abs(icon.getBoundingClientRect().x+icon.offsetWidth/2-node.getBoundingClientRect().x-node.offsetWidth/2)<1:
            icon.getBoundingClientRect().right<=title.getBoundingClientRect().left)&&title.getBoundingClientRect().bottom<=copy.getBoundingClientRect().top,
          overflow:node.scrollWidth>node.clientWidth};
      }));
      assert.ok(cards.every(card=>card.height>=(generic?94:65)&&card.border===(generic?'16px':'14px')&&card.ordered&&!card.overflow),JSON.stringify(cards));
      assert.equal(await dashboard.getAttribute('data-phase'),key==='riga'?'upcoming':key==='eivissa'?'active':'past');
      assert.equal(await dashboard.locator('.me-dock [aria-current=page]').getAttribute('id'),'meNavTrips');
      const photo=dashboard.locator('.me-trip-cover');
      await photo.evaluate(image=>image.decode());
      assert.equal(await photo.getAttribute('src'),await page.evaluate(id=>coverPath(trips.find(t=>t.id===id)),trip.id));
      assert.equal(await photo.getAttribute('src'),'./icons/me/'+({london:'london',riga:'baltic',eivissa:'eivissa',records:'valley'})[key]+'.webp');
      diagnosticStage=`painted cover ${key}`;
      if(key==='riga'||key==='records')await assertPaintedCover(dashboard,key,mode);
      if(generic)assert.equal(await dashboard.locator('.me-records:visible').count(),1);
      if(key==='riga'){
        assert.equal(await dashboard.locator('#tripHome').isVisible(),false);
        assert.equal(await dashboard.locator('#genericBuildCard').isVisible(),true);
        assert.equal(await dashboard.locator('#genericInsightsOpen').isVisible(),true);
        if(mode==='mobile'){
          diagnosticStage='mobile insights retry';
          await page.locator('#genericInsightsOpen').click();
          await page.locator('#insightsStatus.is-loading').waitFor();
          if(captures)await page.screenshot({path:resolve(captures,'carrega.png')});
          await page.evaluate(()=>window.expireInsights());
          await page.locator('#insightsStatus.is-error').waitFor({timeout:2000});
          if(captures)await page.screenshot({path:resolve(captures,'error.png')});
          await page.locator('#insightsRefresh').click();
          await page.getByText(/horaris del tramvia de Tallinn/).waitFor();
          await page.getByText(/horaris del tramvia de Riga/).waitFor();
          await page.locator('#insightsStatus.is-success').waitFor();
          assert.deepEqual(await page.locator('.generic-insights-item a').evaluateAll(links=>links.map(a=>a.href)),
            ['https://example.org/Riga','https://example.org/Tallinn']);
          console.log('PASS mobile insights: loading, timeout, retry, Riga + Tallinn and both sources');
          if(captures)await page.screenshot({path:resolve(captures,'consells.png'),fullPage:true});
          await page.locator('#insightsBack').click();
        }
        assert.match(await dashboard.locator('#genericTripMeta').innerText(),/Riga → Tallinn/);
      }else if(key==='eivissa'){
        await dashboard.locator('#tripHome').waitFor({state:'visible'});
        await dashboard.locator('#tripHome .trip-home-label').nth(1).waitFor();
        assert.deepEqual(await dashboard.locator('#tripHomeContent > .trip-home-card h3').allTextContents(),['Passeig per Dalt Vila','Dinar al port']);
        const labels=await dashboard.locator('#tripHomeContent > .trip-home-card .trip-home-label').allTextContents();
        assert.equal(labels[1],locale==='ca-ES'?'SEGÜENT':'NEXT');
        const live=await dashboard.locator('#tripHome').boundingBox();
        const prep=await dashboard.locator('#genericDashboardIntro').boundingBox();
        assert.ok(live.y<prep.y);
      }else if(key==='records'){
        assert.equal(await dashboard.locator('#genericPastRecordsSection').isVisible(),true);
        assert.equal(await dashboard.locator('#tripHome').isVisible(),false);
        assert.equal(await dashboard.locator('#genericDashboardIntro').isVisible(),false);
        assert.equal(await dashboard.locator('#genericPhotosModuleCard').isVisible(),false);
        assert.equal(await dashboard.locator('#genericTripSettingsToggle').isVisible(),false);
        assert.ok((await dashboard.locator('#genericPastRecordsSection').boundingBox()).y+
          (await dashboard.locator('#genericPastRecordsSection').boundingBox()).height<
          (await dashboard.locator('#genericConfirmedSection').boundingBox()).y);
      }else{
        assert.match(await grid.locator('[onclick]').getAttribute('onclick'),/freya-travel-v1\.5\/itinerary\.html/);
      }
      if(captures){
        await page.evaluate(()=>window.scrollTo(0,0));
        await page.screenshot({path:resolve(captures,`${mode}-${key}.png`),animations:'disabled'});
        if(key==='riga'){
          await dashboard.locator('#meNavMemories').click();
          await dashboard.locator('#genericToolsTitle').evaluate(node=>window.scrollBy(0,node.getBoundingClientRect().top-80));
          await page.screenshot({path:resolve(captures,`${mode}-tools.png`),animations:'disabled'});
        }
      }
      await dashboard.locator('#meNavProfile').click();
      await dashboard.locator('#meLegalOpen').click();
      assert.equal(await page.locator('#meLegal [data-trip-text="affiliateTerms"]').isVisible(),true);
      await page.locator('#meLegal [data-me-close]').click();
      await dashboard.locator('#meProfile [data-me-close]').click();
      diagnosticStage=`module navigation ${key}`;
      const entry=dashboard.locator(key==='riga'?'#genericItineraryModuleCard':
        key==='records'?'#genericPastRecordsSection [data-open="travelBookView"]':'[data-open="checklistView"]');
      await entry.click();
      const target=page.locator(key==='riga'?'#itineraryView':key==='records'?'#travelBookView':'#checklistView');
      await target.waitFor({state:'visible'});
      if(key==='riga'){
        assert.equal(await target.locator('#meNavTrips').isVisible(),true);
        const tabs=target.locator('#genericItineraryDayTabs');
        await tabs.locator('[aria-selected=true]').waitFor();
        assert.deepEqual(await target.locator('.generic-itinerary-hero-actions button:visible').allTextContents(),
          locale==='ca-ES'?['Importa itinerari','＋ Afegir activitat']:['Import itinerary','＋ Add activity']);
        await tabs.locator('[aria-selected=true]').press('End');
        assert.equal(await tabs.locator('[aria-selected=true]').getAttribute('data-generic-itinerary-day'),trip.end_date);
        await tabs.locator('[aria-selected=true]').press('Home');
        assert.equal(await tabs.locator('[aria-selected=true]').getAttribute('data-generic-itinerary-day'),trip.start_date);
      }
      await target.locator(key==='records'?'#travelBookBack':'[data-source-back]:visible,[data-back]:visible').first().click();
      await dashboard.waitFor({state:'visible'});
      if(key==='riga'){
        await dashboard.locator('#genericTravelersToggle').click();
        await dashboard.locator('#genericTravelersCard').waitFor({state:'visible'});
        await dashboard.locator('#genericTripSettingsToggle').click();
        await dashboard.locator('#genericTripSettingsCard').waitFor({state:'visible'});
      }
      await dashboard.locator('[data-trips-home],#backToTrips').click();
      await dashboard.waitFor({state:'hidden'});
      if(category)await page.locator(`#${category} [data-builder-back="tripsHomeView"]`).click();
      await home.waitFor({state:'visible'});
    }
    await page.setViewportSize({width:320,height:720});
    if(mode==='mobile'){
      await page.locator(`[data-select-trip="${fixtures[2].trip.id}"]:visible`).click();
      const narrowGrid=page.locator('#genericConfirmedSection .menu-grid');
      await narrowGrid.waitFor({state:'visible'});
      assert.equal(await narrowGrid.evaluate(node=>getComputedStyle(node).gridTemplateColumns.split(' ').length),2);
    }
    assert.deepEqual(errors,[]);
    await context.close();
    await browser.close();
    browser=null;
    console.log(`PASS ${mode} ${viewport.width}px: London, Riga/Tallinn, Eivissa active and Vall d’Aran past; headings, mosaic, access and return.`);
  }
}catch(error){
  console.error(`FAIL ${engine} ${diagnosticMode} at ${diagnosticStage}`);
  if(captures&&diagnosticPage)await diagnosticPage.screenshot({path:resolve(captures,`${diagnosticMode}-failure.png`),timeout:5000}).catch(()=>{});
  throw error;
}finally{
  await browser?.close();
  await new Promise(resolve=>server.close(resolve));
}
