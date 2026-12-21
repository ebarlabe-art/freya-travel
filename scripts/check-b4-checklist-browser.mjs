import assert from 'node:assert/strict';
import {mkdir,readFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {resolve,extname,sep} from 'node:path';
import {pathToFileURL} from 'node:url';

const engine=process.env.CHECKLIST_ENGINE||'chromium';
const engines=await import(process.env.PLAYWRIGHT_MODULE?pathToFileURL(process.env.PLAYWRIGHT_MODULE).href:'playwright');
const browser=await engines[engine].launch({headless:true,...(engine==='chromium'&&process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{})});
const root=resolve('dist'),captures=process.env.CHECKLIST_CAPTURES;
if(captures)await mkdir(captures,{recursive:true});
const mime={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css'};
const server=createServer(async(req,res)=>{
  const route=new URL(req.url,'http://localhost').pathname.replace(/^\/freya-travel\//,'');
  const path=resolve(root,route||'index.html');
  if(!path.startsWith(root+sep)){res.writeHead(404).end();return}
  try{const body=await readFile(path);res.setHeader('content-type',mime[extname(path)]||'application/octet-stream');res.end(body)}
  catch{res.writeHead(404).end()}
});
await new Promise(ready=>server.listen(0,'127.0.0.1',ready));
const url=`http://127.0.0.1:${server.address().port}/freya-travel/`;
const trip={id:'fixture-trip',owner_id:'member',name:'Londres · viatge de mostra',start_date:'2027-03-26',end_date:'2027-03-30',time_zone:'Europe/London',is_owner:true};
const other={...trip,id:'other-trip',name:'Altre viatge de prova'};
try{
  const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,locale:'ca',serviceWorkers:'allow'});
  const externalWrites=[];
  await ctx.route('**/*',route=>{
    if(route.request().url().startsWith(url))return route.continue();
    if(['PATCH','DELETE','PUT'].includes(route.request().method()))externalWrites.push(route.request().url());
    return route.abort();
  });
  await ctx.routeWebSocket('**/*',socket=>socket.close());
  await ctx.addInitScript(()=>Object.defineProperty(navigator,'onLine',{get:()=>sessionStorage.getItem('b4Offline')!=='1'}));
  const page=await ctx.newPage(),errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.setDefaultTimeout(10000);
  await page.clock.setFixedTime(new Date('2027-03-26T12:00:00Z'));
  await page.goto(url);
  await page.locator('#loginCard').waitFor();
  await page.evaluate(async({fixtureTrip,fixtureOther})=>{
    window.fixture={writes:[],items:[
      {id:'legacy',trip_id:fixtureTrip.id,text:'Desa els bitllets de tren',category:'documents',done:true},
      ...[
        ['documents-review-personal','Revisar documentació personal necessària','documents'],
        ['documents-save-copies','Guardar còpies dels documents importants','documents'],
        ['luggage-prepare',"Preparar l'equipatge",'luggage'],
        ['technology-prepare-devices','Preparar mòbil i carregadors','technology']
      ].map(([key,text,category])=>({id:key,trip_id:fixtureTrip.id,text,category,phase:'outbound',template_key:'universal-'+key,done:false})),
      {id:'hidden-template',trip_id:fixtureOther.id,text:'Descartada',phase:'return',template_key:'return-documents',dismissed:true},
      {id:'other',trip_id:fixtureOther.id,text:'Tasca de l’altre viatge',category:'documents',done:true}
    ]};
    const insertReturn=(tripId,template_key,text,category)=>{
      if(!fixture.items.some(item=>item.trip_id===tripId&&item.template_key===template_key))
        fixture.items.push({id:crypto.randomUUID(),trip_id:tripId,phase:'return',template_key,text,category,done:false,dismissed:false});
    };
    db.rpc=async (name,args)=>{
      if(name==='initialize_generic_trip_checklist'){
        if(fixture.seedWait)await fixture.seedWait;
        insertReturn(args.p_trip_id,'return-pack','Recull l’equipatge i les teves pertinences','luggage');
        insertReturn(args.p_trip_id,'return-documents','Recull la documentació i els originals que hagis portat','documents');
      }
      return {data:name==='get_my_trips'?[fixtureTrip,fixtureOther]:[],error:null};
    };
    db.from=table=>{
      let action='select',payload,options,one=false;
      const filters=new Map();
      const query=new Proxy({}, {get(_,key){
        if(key==='then')return resolve=>{
          const matches=item=>[...filters].every(([field,value])=>(field==='dismissed'?!!item[field]:item[field])===value);
          if(table!=='checklist_items'){
            const primary=filters.get('trip_id')===fixtureTrip.id;
            const data=primary&&table==='trip_stops'?[{id:'london',canonical_name:'Londres',country_code:'GB',time_zone:'Europe/London'}]:
              primary&&table==='trip_flights'?[{id:'outgoing',trip_id:fixtureTrip.id,flight_status:'reserved',departure_at:'2027-03-26T14:00:00Z',arrival_at:'2027-03-26T16:30:00Z',departure_airport_code:'BCN',arrival_airport_code:'LHR',departure_time_zone:'Europe/Madrid',arrival_time_zone:'Europe/London'}]:[];
            return resolve({data:one?null:data,error:null});
          }
          if(action==='select')return resolve({data:fixture.items.filter(matches),error:null});
          fixture.writes.push({action,payload});
          if(action==='update')fixture.items.filter(matches).forEach(item=>{
            Object.assign(item,payload);
            if(item.phase==='outbound'&&item.done&&item.return_task_text&&!item.dismissed)
              insertReturn(item.trip_id,'return-item:'+item.id,item.return_task_text,item.category);
          });
          if(action==='delete'){
            const removed=fixture.items.find(matches);
            fixture.items=fixture.items.filter(item=>!matches(item));
            return resolve({data:removed||null,error:null});
          }
          if(action==='upsert'){
            const fields=options.onConflict.split(',');
            if(!fixture.items.some(item=>fields.every(field=>item[field]===payload[field])))
              fixture.items.push({id:payload.id||crypto.randomUUID(),done:false,dismissed:false,...payload});
          }
          return resolve({data:one?fixture.items.find(matches)||null:[],error:null});
        };
        return (...args)=>{
          if(key==='eq')filters.set(args[0],args[1]);
          if(key==='maybeSingle')one=true;
          if(['update','delete','upsert'].includes(key)){action=key;[payload,options]=args}
          return query;
        };
      }});
      return query;
    };
    db.channel=name=>{
      const channel={on:(event,filter,reload)=>{
        if(name==='checklist-'+fixtureTrip.id)fixture.refreshChecklist=reload;
        return channel;
      },subscribe:()=>channel,unsubscribe:async()=>{}};
      return channel;
    };
    db.removeChannel=async()=>{};
    Object.defineProperty(db,'functions',{configurable:true,value:{invoke:async name=>({error:null,data:name==='trip-insights'?{
      checked_at:'2027-03-26',items:[{destination:'Londres',topic:'entry',title:'Consulta els requisits d’entrada',detail:'Comprova la documentació segons el teu passaport.',source_title:'GOV.UK',source_url:'https://www.gov.uk/check-uk-visa'}]
    }:{}})}});
    await renderSession({access_token:'fixture-token',user:{id:fixtureTrip.owner_id,email:'b4@example.invalid'}});
    await selectTrip(fixtureTrip.id,{open:true});
  },{fixtureTrip:trip,fixtureOther:other});
  const shortcut=page.locator('#genericDashboardView [data-checklist-return]');
  assert.equal(await shortcut.isVisible(),false);
  await page.locator('#genericDashboardView [data-open="checklistView"]').click();
  const eta=page.locator('.checklist-row').filter({hasText:'Comprova si et cal ETA'});
  await page.locator('#checklistSuggestions summary').waitFor();
  assert.equal(await page.locator('[data-keep-suggestion="outbound-entry-us"]').count(),0);
  assert.equal(await page.locator('[data-keep-suggestion="outbound-baggage"]').count(),1);
  assert.equal(await page.locator('#checklistTrip').innerText(),trip.name);
  assert.equal(await page.locator('#checklistPercent').textContent(),'20%');
  assert.equal(await page.locator('#checklistCompleted').innerText(),'1 de 5 tasques fetes');
  assert.deepEqual(await page.locator('#items h3 small').allTextContents(),['1/3','0/1','0/1']);
  assert.equal(await page.locator('#checklistView #meNavTrips').getAttribute('aria-current'),'page');
  const suggestions=page.locator('#checklistSuggestions summary');
  assert.equal(await page.locator('#checklistSuggestionItems').isVisible(),false);
  assert.equal(await page.locator('#checklistTripSources').isVisible(),true);
  if(captures){
    await page.evaluate(()=>{
      fixture.originalRows=checklistViewState.rows;
      checklistViewState.rows=['DNI o passaport','Targetes d’embarcament','Roba d’abric','Carregador i adaptador','Guants i gorro','Claus','Equipatge','Bitllets'].map((text,i)=>({
        id:'sample-'+i,trip_id:trip.id,text,category:i<2?'documents':'luggage',phase:i<5?'outbound':'return',done:i<3
      }));
      renderChecklist();
    });
    assert.equal(await page.locator('#checklistPercent').textContent(),'60%');
    assert.deepEqual(await page.locator('#items h3 small').allTextContents(),['2/2','1/3']);
    await page.screenshot({path:resolve(captures,'b4-anada.png')});
    await page.setViewportSize({width:1280,height:1040});
    await page.screenshot({path:resolve(captures,'desktop.png')});
    await page.setViewportSize({width:390,height:844});
    await page.evaluate(()=>{checklistViewState.rows=fixture.originalRows;renderChecklist()});
  }
  await suggestions.click();
  assert.equal(await eta.getByRole('link',{name:'Font oficial'}).getAttribute('href'),'https://www.gov.uk/check-uk-visa');
  assert.equal(await page.locator('#checklistSuggestionItems').isVisible(),true);
  if(captures){
    await page.locator('#checklistSuggestions').scrollIntoViewIfNeeded();
    await page.screenshot({path:resolve(captures,'freia.png')});
  }
  await suggestions.click();
  assert.equal(await page.locator('#checklistSuggestionItems').isVisible(),false);
  await page.locator('#checklistTripSources').click();
  await page.locator('#insightsContent').getByText('Comprova la documentació segons el teu passaport.').waitFor();
  await page.locator('#insightsBack').click();
  assert.equal(await page.locator('#checklistOutboundTab').getAttribute('aria-selected'),'true');
  await suggestions.click();
  await page.locator('[data-keep-suggestion="outbound-entry-gb"]').click();
  await page.locator('#items').getByText('Comprova si et cal ETA o visat per al Regne Unit').waitFor();
  await page.locator('#items .checklist-row').filter({hasText:'Comprova si et cal ETA'}).locator('[data-remove-checklist]').click();
  await page.waitForFunction(()=>document.querySelector('#checklistOutboundCount').textContent==='1/5');
  assert.equal(await page.locator('[data-keep-suggestion="outbound-entry-gb"]').count(),0);
  await page.locator('#checklistReturnTab').click();
  assert.equal(await page.locator('#checklistReturnTab').getAttribute('aria-selected'),'true');
  assert.equal(await page.locator('#checklistTripSources').isVisible(),false);
  assert.equal(await page.locator('#checklistReturnCount').innerText(),'0/2');
  await page.locator('#items').getByText('Recull la documentació i els originals que hagis portat').waitFor();
  await page.locator('#checklistView [data-back]').click();
  await page.clock.setFixedTime(new Date('2027-03-29T12:00:00Z'));
  await page.evaluate(()=>updateTripHomeClock());
  await shortcut.click();
  assert.equal(await page.locator('#checklistReturnTab').getAttribute('aria-selected'),'true');
  assert.equal(await page.locator('#checklistTripSources').isVisible(),false);
  assert.equal(await page.locator('#checklistOutboundCount').innerText(),'1/5');
  assert.equal(await page.locator('[data-keep-suggestion="return-documents"]').count(),0);
  assert.equal(await page.locator('[data-keep-suggestion="return-pack"]').count(),0);
  await page.locator('#items').getByText('Recull l’equipatge i les teves pertinences').waitFor();
  await page.locator('#checklistAdd').click();
  assert.equal(await page.locator('#checklistCarryOption').isVisible(),false);
  await page.locator('#newItem').fill('Revisar els carregadors');
  await page.locator('#checklistSave').click();
  const task=page.locator('.checklist-row').filter({hasText:'Revisar els carregadors'});
  await task.getByRole('checkbox').check();
  await page.waitForFunction(()=>document.querySelector('#checklistReturnCount').textContent==='1/3');
  assert.equal(await page.locator('#checklistPercent').textContent(),'33%');
  assert.equal(await page.locator('#checklistOutboundCount').textContent(),'1/5');
  if(captures)await page.screenshot({path:resolve(captures,'b4-tornada.png')});
  await task.locator('[data-edit-checklist]').click();
  await page.locator('#newItem').fill('Recollir els carregadors');
  await page.locator('#checklistSave').click();
  const edited=page.locator('.checklist-row').filter({hasText:'Recollir els carregadors'});
  await edited.getByText('Recollir els carregadors').waitFor();
  assert.equal(await edited.getByRole('checkbox').isChecked(),true);
  await edited.getByRole('checkbox').uncheck();
  await page.waitForFunction(()=>document.querySelector('#checklistReturnCount').textContent==='0/3');
  await page.locator('.checklist-row').filter({hasText:'Recull l’equipatge i les teves pertinences'}).locator('[data-remove-checklist]').click();
  await page.waitForFunction(()=>document.querySelector('#checklistReturnCount').textContent==='0/2');
  assert.equal(await page.locator('[data-keep-suggestion="return-pack"]').count(),0);
  const cachedDiscard=await page.evaluate(()=>readOfflineTripSnapshot().checklistItems.find(item=>item.template_key==='return-pack'));
  assert.deepEqual(cachedDiscard,{template_key:'return-pack',dismissed:true});
  await edited.locator('[data-remove-checklist]').click();
  await page.waitForFunction(()=>document.querySelector('#checklistReturnCount').textContent==='0/1');
  await page.locator('#checklistReturnTab').focus();
  await page.keyboard.press('ArrowLeft');
  assert.equal(await page.locator('#checklistOutboundTab').getAttribute('aria-selected'),'true');
  await page.locator('#items').getByText('Desa els bitllets de tren').waitFor();
  assert.equal(await page.locator('#items [data-toggle="legacy"]').isChecked(),true);
  await page.evaluate(()=>{
    fixture.items.find(item=>item.id==='legacy').done=false;
    fixture.refreshChecklist();
  });
  await page.waitForFunction(()=>document.querySelector('#checklistOutboundCount').textContent==='0/5');
  await page.locator('#checklistAdd').click();
  await page.locator('#newItem').fill('Prepara la càmera');
  await page.locator('#newItemCarry').check();
  await page.locator('#newItemReturnTask').fill('Recull la càmera');
  await page.locator('#checklistSave').click();
  const personal=page.locator('#items .checklist-row').filter({hasText:'Prepara la càmera'});
  await personal.waitFor();
  assert.equal(await page.locator('#checklistReturnCount').innerText(),'0/1');
  await personal.getByRole('checkbox').check();
  await page.waitForFunction(()=>document.querySelector('#checklistReturnCount').textContent==='0/2');
  await page.locator('#checklistReturnTab').click();
  const camera=page.locator('#items .checklist-row').filter({hasText:'Recull la càmera'});
  await camera.waitFor();
  assert.equal(await camera.getByRole('checkbox').isChecked(),false);
  await page.evaluate(id=>{
    fixture.seedWait=new Promise(resolve=>{fixture.releaseSeed=resolve});
    void selectTrip(id,{open:true});
  },other.id);
  await page.locator('#genericDashboardView [data-open="checklistView"]').click();
  await page.locator('#checklistReturnTab').click();
  assert.equal(await page.locator('#checklistReturnCount').innerText(),'');
  assert.equal(await page.locator('#checklistAdd').isDisabled(),true);
  assert.equal(await page.locator('#checklistTrip').innerText(),other.name);
  assert.equal(await page.locator('#checklistPercent').isVisible(),false);
  await page.evaluate(()=>fixture.releaseSeed());
  await page.waitForFunction(()=>document.querySelector('#checklistReturnCount').textContent==='0/1');
  await page.locator('#checklistOutboundTab').click();
  await page.locator('#items').getByText('Tasca de l’altre viatge').waitFor();
  assert.equal(await page.locator('#items').getByText('Desa els bitllets de tren').count(),0);
  await page.evaluate(()=>sessionStorage.setItem('b4Offline','1'));
  await page.reload();
  await page.locator('#tripsHomeView').waitFor();
  await page.getByRole('button',{name:trip.name,exact:false}).first().click();
  await page.locator('#genericDashboardView [data-open="checklistView"]').click();
  await page.locator('#checklistOutboundTab').click();
  await page.locator('#items').getByText('Desa els bitllets de tren').waitFor();
  assert.equal(await page.locator('#items [data-toggle="legacy"]').isDisabled(),true);
  assert.equal(await page.locator('#checklistAdd').isDisabled(),true);
  await page.locator('#checklistReturnTab').click();
  assert.equal(await page.locator('[data-keep-suggestion]').count(),0,'Discarded suggestions stay hidden on offline reentry');
  assert.equal(await page.locator('#items').getByText('Recull l’equipatge i les teves pertinences').count(),0);
  assert.equal(await camera.getByRole('checkbox').isDisabled(),true);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  assert.deepEqual(errors,[]);
  assert.deepEqual(externalWrites,[]);
  console.log(`B4 ${engine}: phases, progress, CRUD, discard, trip switching and offline recovery passed`);
}finally{
  await browser.close();
  await new Promise(done=>server.close(done));
}
