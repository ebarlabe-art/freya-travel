import assert from 'node:assert/strict';
import {mkdir,readFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {extname,resolve,sep} from 'node:path';
import {pathToFileURL} from 'node:url';
import {pointSnapshot} from '../domain/itinerary-place-points.mjs';

const engine=process.env.DINING_ENGINE||'chromium';
const playwright=await import(process.env.PLAYWRIGHT_MODULE?pathToFileURL(process.env.PLAYWRIGHT_MODULE).href:'playwright');
const browser=await playwright[engine].launch({headless:true,...(engine==='chromium'&&process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{})});
const dist=resolve('dist'),captures=process.env.DINING_CAPTURES;
if(captures)await mkdir(captures,{recursive:true});
const mime={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css'};
const server=createServer(async(request,response)=>{
 const path=resolve(dist,new URL(request.url,'http://local').pathname.replace(/^\/freya-travel\//,'')||'index.html');
 if(!path.startsWith(dist+sep)){response.writeHead(404).end();return}
 try{response.setHeader('content-type',mime[extname(path)]||'application/octet-stream');response.end(await readFile(path))}
 catch{response.writeHead(404).end()}
});
await new Promise(ready=>server.listen(0,'127.0.0.1',ready));
const url=`http://127.0.0.1:${server.address().port}/freya-travel/`;
const id=n=>`15000000-0000-4000-8000-${String(n).padStart(12,'0')}`;
const user=id(1),otherUser=id(2);
const trip={id:id(3),name:'Riga i Tallinn',owner_id:user,is_owner:true,time_zone:'Europe/Tallinn',
 start_date:'2026-12-06',end_date:'2026-12-11'};
const empty={...trip,id:id(4),name:'Segon viatge'};
const london={...trip,id:id(5),name:'Londres',experience_key:'london-2026',time_zone:'Europe/London',
 start_date:'2026-08-06',end_date:'2026-08-11'};
const stops=[['Riga','LV','Europe/Riga'],['Tallinn','EE','Europe/Tallinn']]
 .map(([canonical_name,country_code,time_zone],index)=>({id:id(6+index),trip_id:trip.id,position:index+1,canonical_name,country_code,time_zone}));
const visit={id:id(8),trip_id:trip.id,title:'Museu de Tallinn',activity_type:'attraction',reservation_status:'confirmed',
 venue_name:'Museu de Tallinn',city:'Tallinn',time_zone:trip.time_zone,start_at:'2026-12-08T11:00:00Z',end_at:'2026-12-08T12:00:00Z',
 updated_at:'2026-12-07T10:00:00Z'};
visit.location_points=pointSnapshot(visit,[{id:'door',query:visit.venue_name,place:{provider:'geoapify',provider_place_id:'museum-tallinn',
 canonical_name:visit.venue_name,locality:'Tallinn',country_code:'EE',latitude:59.4369,longitude:24.7535,
 coordinate_role:'exact_location',attribution:'Synthetic fixture'}}]);
const transport={...visit,id:id(9),title:'Trasllat en autobús',activity_type:'transport',start_at:'2026-12-08T10:00:00Z',location_points:null};
const hotels=[
 {id:id(10),trip_id:trip.id,name:'Hotel del Daugava',city:'Riga',country:'Letònia',time_zone:'Europe/Riga',address:'Carrer de Prova 4',
  check_in_date:'2026-12-06',check_out_date:'2026-12-08',reservation_status:'confirmed'},
 {id:id(11),trip_id:trip.id,name:'Hotel del Barri Vell',city:'Tallinn',country:'Estònia',time_zone:trip.time_zone,address:'Viru 12',
  check_in_date:'2026-12-08',check_out_date:'2026-12-11',reservation_status:'confirmed',latitude:1,longitude:2,booking_reference:'PRIVATE-REF'},
];
const context=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true,locale:'ca',reducedMotion:'reduce'});
await context.addInitScript(()=>{
 window.b5GeoCalls=0;window.b5GeoMode='denied';
 navigator.geolocation.getCurrentPosition=(ok,bad,options)=>{
  window.b5GeoCalls++;window.b5GeoOptions=options;
  if(window.b5GeoMode==='denied'){bad({code:1});return}
  if(window.b5GeoMode==='no-coordinates'){ok({timestamp:Date.now()});return}
  const receive=()=>ok({timestamp:Date.now(),coords:{latitude:59.44,longitude:24.75,accuracy:650}});
  if(window.b5GeoMode==='pending')window.b5FinishPosition=receive;else receive();
 };
});
const externalRequests=[];
await context.route('**/*',route=>{
 const target=new URL(route.request().url());
 if(target.origin===new URL(url).origin)return route.continue();
 externalRequests.push(target.href);
 if(target.hostname.endsWith('.supabase.co'))return route.fulfill({json:[]});
 return route.abort();
});
await context.routeWebSocket('**/*',socket=>socket.close());
const page=await context.newPage(),errors=[];
page.on('pageerror',error=>errors.push(error.message));
page.setDefaultTimeout(12000);
async function signIn(owner){
 await page.waitForFunction(()=>typeof renderSession==='function'&&authInitializationResolved);
 await page.evaluate(async({owner,fixtures,tables})=>{
  db.rpc=async name=>({data:name==='get_my_trips'?fixtures.map(trip=>({...trip,is_owner:trip.owner_id===owner})):[],error:null});
  db.from=table=>{
   let data=tables[table]||[];
   const query=new Proxy({}, {get(_,key){
    if(['insert','update','delete','upsert'].includes(key))return ()=>{throw Error('Unexpected database write')};
    if(key==='then')return (resolve,reject)=>Promise.resolve({data,error:null}).then(resolve,reject);
    if(key==='eq')return (field,value)=>{data=data.filter(row=>row[field]===value);return query};
    return ()=>query;
   }});
   return query;
  };
  db.channel=()=>{const channel={on:()=>channel,subscribe:()=>channel,unsubscribe:async()=>{}};return channel};
  db.removeChannel=async()=>{};
  await renderSession({user:{id:owner,email:'fixture@example.invalid'}});
 },{owner,fixtures:[trip,empty,london],tables:{trip_stops:stops,trip_activities:[visit,transport],trip_accommodations:hotels}});
}
const dashboard=page.locator('#genericDashboardView'),view=page.locator('#tripDiningView'),home=page.locator('#tripsHomeView');
async function openTrip(selected){
 await page.locator(`[data-select-trip="${selected.id}"]:visible`).click();
 await dashboard.waitFor();
}
async function openDining(){
 await dashboard.locator('#genericDiningCard').click();
 await view.locator('#tripDiningBody').waitFor();
}
const mapQuery=async locator=>{
 const url=new URL(await locator.getAttribute('href'));
 assert.equal(url.origin,'https://www.google.com');assert.equal(url.pathname,'/maps/search/');
 assert.equal(url.searchParams.get('api'),'1');return url.searchParams.get('query');
};
try{
 await page.clock.install({time:new Date('2026-12-08T09:00:00Z')});
 await page.goto(url);await signIn(user);await openTrip(trip);
 if(captures){
  await dashboard.locator('#genericDiningCard').scrollIntoViewIfNeeded();
  await page.screenshot({path:resolve(captures,'acces-tauler.png'),animations:'disabled'});
 }
 await openDining();
 const next=view.locator('#diningNext a'),stay=view.locator('#diningStay a');
 await next.waitFor();
 assert.equal(await mapQuery(next),'restaurants a prop de 59.4369,24.7535');
 await stay.waitFor();
 assert.equal(await mapQuery(stay),'restaurants a prop de Hotel del Barri Vell, Viru 12, Tallinn, Estònia');
 assert.equal(await page.evaluate(()=>window.b5GeoCalls),0);
 const nearby=view.getByRole('link',{name:'Cerca a prop meu a Google Maps'});
 assert.equal(await mapQuery(nearby),'restaurants a prop meu');
 assert.equal(await nearby.getAttribute('target'),'_blank');
 if(captures)await page.screenshot({path:resolve(captures,'on-mengem.png'),fullPage:true,animations:'disabled'});

 await view.locator('#diningNear').click();
 await view.getByText('Permet la ubicació als ajustos del lloc web o de l’iPhone i torna-ho a provar.').waitFor();
 assert.equal(await page.evaluate(()=>window.b5GeoCalls),1);
 assert.equal(await page.evaluate(()=>window.b5GeoOptions.enableHighAccuracy),false);
 assert.equal(await mapQuery(nearby),'restaurants a prop meu');
 const choice=view.locator('#diningAreaSelect'),area=view.locator('#diningManualArea'),query=view.locator('#diningAreaQuery');
 await choice.selectOption({label:'Riga'});
 assert.equal(await query.inputValue(),'restaurants a prop de Riga, LV');
 await area.fill('Plaça de la Vila, Tallinn');
 assert.equal(await query.inputValue(),'restaurants a prop de Plaça de la Vila, Tallinn');
 assert.equal(await view.locator('#diningAreaForm').getAttribute('action'),'https://www.google.com/maps/search/');
 assert.equal(await choice.inputValue(),'');
 // The browser persists the denial until the user changes its permission.
 const retry=view.getByRole('button',{name:'A prop meu Torna a provar la ubicació'});
 await retry.click();
 assert.equal(await page.evaluate(()=>window.b5GeoCalls),2);
 assert.equal(await mapQuery(nearby),'restaurants a prop meu');
 await page.evaluate(()=>window.b5GeoMode='no-coordinates');
 await retry.click();
 await view.getByText('No s’ha pogut obtenir una ubicació prou precisa. Pots triar una zona.').waitFor();
 assert.equal(await mapQuery(nearby),'restaurants a prop meu');
 await page.evaluate(()=>window.b5GeoMode='allowed');
 await retry.click();
 assert.equal(await mapQuery(view.locator('#diningGeoMap')),'restaurants a prop de 59.44,24.75');
 assert.equal(await page.evaluate(()=>window.b5GeoCalls),4);
 assert.equal(await view.locator('#diningGeoStatus').textContent(),'');
 await view.getByRole('button',{name:'A prop meu Utilitza la ubicació del dispositiu'}).waitFor();

 // WebKit can leave the request pending. The link opens Maps independently of it.
 await page.evaluate(()=>window.b5GeoMode='pending');
 await view.locator('#diningNear').click();
 assert.equal(await mapQuery(nearby),'restaurants a prop meu');
 assert.equal(await view.locator('#diningNear').isDisabled(),true);
 await page.clock.fastForward(12_000);
 await retry.waitFor();
 assert.equal(await retry.isEnabled(),true);
 await page.evaluate(()=>window.b5FinishPosition());
 assert.equal(await mapQuery(nearby),'restaurants a prop meu');

 await view.locator('#diningFavorites summary').click();
 await view.locator('#diningFavoriteName').fill('Cafè del Passatge');
 await view.locator('#diningFavoriteArea').fill('Barri vell, Tallinn');
 await view.locator('#diningFavoriteForm button').click();
 await view.getByText('Restaurant desat.').waitFor();
 assert.equal(await mapQuery(view.locator('#diningFavoriteList a')),'Cafè del Passatge, Barri vell, Tallinn');
 assert.equal(await page.evaluate(()=>getFavorites()[0].type),'Restaurant');
 if(captures)await page.screenshot({path:resolve(captures,'zones-i-restaurants.png'),fullPage:true,animations:'disabled'});
 await page.setViewportSize({width:320,height:720});
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 await page.setViewportSize({width:390,height:844});

 await page.evaluate(()=>history.back());await dashboard.waitFor();
 await page.evaluate(()=>history.forward());await view.locator('#tripDiningBody').waitFor();
 assert.equal(await mapQuery(nearby),'restaurants a prop meu');
 await view.locator('#diningFavorites summary').click();
 await view.locator('#diningFavoriteList').getByText('Cafè del Passatge').waitFor();
 await page.evaluate(()=>window.b5GeoMode='pending');
 await view.locator('#diningNear').click();
 await view.locator('#tripDiningBack').click();await dashboard.waitFor();
 await page.evaluate(()=>window.b5FinishPosition());
 assert.equal(await view.locator('#diningGeoMap').getAttribute('href'),null);
 await dashboard.locator('[data-trips-home]').click();await home.waitFor();

 await openTrip(empty);await openDining();
 await view.locator('#diningNext button').filter({hasText:'Falta una visita'}).click();
 assert.equal(await area.isVisible(),true);assert.equal(await choice.isVisible(),false);
 await view.locator('#diningFavorites summary').click();
 await view.locator('#diningFavoriteEmpty').waitFor();
 await view.locator('#tripDiningBack').click();await dashboard.waitFor();
 await dashboard.locator('[data-trips-home]').click();await home.waitFor();

 await page.reload();await signIn(user);await openTrip(trip);await openDining();
 await view.locator('#diningFavorites summary').click();
 await view.locator('#diningFavoriteList').getByText('Cafè del Passatge').waitFor();
 await view.locator('#tripDiningBack').click();await dashboard.waitFor();
 await page.evaluate(()=>{offlineReadOnlySession=true});
 await openDining();await view.locator('#diningFavorites summary').click();
 await view.locator('#diningFavoriteList').getByText('Cafè del Passatge').waitFor();
 assert.equal(await view.locator('#diningFavoriteForm button').isDisabled(),true);
 assert.equal(await view.getByRole('button',{name:'Retira Cafè del Passatge'}).isDisabled(),true);
 await view.locator('#tripDiningBack').click();await dashboard.waitFor();
 await page.evaluate(()=>{offlineReadOnlySession=false});
 await openDining();await view.locator('#diningFavorites summary').click();
 await view.getByRole('button',{name:'Retira Cafè del Passatge'}).click();
 await view.getByText('Restaurant retirat.').waitFor();
 await view.locator('#diningFavoriteName').fill('Cafè del Passatge');
 await view.locator('#diningFavoriteArea').fill('Barri vell, Tallinn');
 await view.locator('#diningFavoriteForm button').click();
 await view.getByText('Restaurant desat.').waitFor();
 await signIn(otherUser);await openTrip(trip);await openDining();
 await view.locator('#diningFavorites summary').click();await view.locator('#diningFavoriteEmpty').waitFor();
 await view.locator('#tripDiningBack').click();await dashboard.waitFor();
 await dashboard.locator('[data-trips-home]').click();await home.waitFor();

 await home.locator('[data-home-view=pastTripsView]').click();
 await page.locator(`[data-select-trip="${london.id}"]:visible`).click();
 const legacy=page.locator('#dashboardView');
 await legacy.waitFor();await legacy.locator('[data-open=restaurantsView]').click();
 await page.locator('#restaurantsView #foodFilters button').first().waitFor();
 assert.equal(await view.isVisible(),false);
 assert.equal(externalRequests.some(url=>new URL(url).hostname==='www.google.com'),false,'no Maps transfer until deliberate activation');
 assert.deepEqual(errors,[]);
 console.log(`PASS B5 ${engine}: nearby Maps fallback, approximate location, bounded retry, visit, lodging, manual search, favorites and London isolation`);
}finally{
 await browser.close();await new Promise(ready=>server.close(ready));
}
