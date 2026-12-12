// The actual Pages build with an in-memory adapter. External traffic is blocked.
import assert from 'node:assert/strict';
import {mkdir,readFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {resolve,extname,sep} from 'node:path';
import {pathToFileURL} from 'node:url';

const {chromium}=await import(process.env.PLAYWRIGHT_MODULE?pathToFileURL(process.env.PLAYWRIGHT_MODULE).href:'playwright');
const browser=await chromium.launch({headless:true,...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{})});
const root=resolve('dist');
const captures=process.env.BUDGET_CAPTURES;
if(captures)await mkdir(captures,{recursive:true});
const mime={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css'};
const server=createServer(async(req,res)=>{
  const path=resolve(root,new URL(req.url,'http://localhost').pathname.replace(/^\/freya-travel\//,'')||'index.html');
  if(!path.startsWith(root+sep)){res.writeHead(404).end();return}
  try{const body=await readFile(path);res.setHeader('content-type',mime[extname(path)]||'application/octet-stream');res.end(body)}
  catch{res.writeHead(404).end()}
});
await new Promise(ready=>server.listen(0,'127.0.0.1',ready));
const url=`http://127.0.0.1:${server.address().port}/freya-travel/`;
const userId='10610000-0000-4000-8000-000000000001';
const trip={id:'10610000-0000-4000-8000-000000000002',name:'Riga + Tallinn · Viatge de mostra',
  start_date:'2027-03-26',end_date:'2027-03-30',time_zone:'Europe/Riga',is_owner:true,owner_id:userId};
const other={...trip,id:'10610000-0000-4000-8000-000000000003',name:'Viatge de mostra buit'};
const stay={id:'10610000-0000-4000-8000-000000000004',trip_id:trip.id,kind:'accommodation',category:'accommodation',label:'Hotel del centre',booking_date:'2027-03-26'};
const fixtures={
  currencies:[{currency:'EUR',projected:684,confirmed:576,paid:436}],
  categories:[
    ['flight',268],['accommodation',308],['transport',44],['activity',24],['food',40],
  ].map(([category,projected])=>({category,currency:'EUR',projected})),
  unknown_categories:{car_rental:1},mixed_payment_currency:false,
  settings:{target_amount:850,maximum_amount:950,currency:'EUR',revision:1},
};
try{
  const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,locale:'ca',serviceWorkers:'allow'});
  await ctx.route('**/*',route=>route.request().url().startsWith(url)?route.continue():route.abort());
  await ctx.routeWebSocket('**/*',socket=>socket.close());
  const page=await ctx.newPage(),errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.on('dialog',dialog=>dialog.accept());
  page.setDefaultTimeout(10000);
  await page.clock.setFixedTime(new Date('2027-03-26T12:00:00Z'));
  await page.goto(url);
  await page.locator('#loginCard').waitFor();
  await page.evaluate(async({trip,other,stay,fixtures,userId})=>{
    window.budgetFixture={writes:[],expenses:[],current:fixtures};
    db.rpc=async(name,args)=>{
      if(name==='get_my_trips')return {data:[trip,other],error:null};
      if(name==='get_trip_budget_v2')return {data:args.p_trip_id===trip.id?budgetFixture.current:
        {currencies:[],categories:[],unknown_categories:{},mixed_payment_currency:false,settings:null},error:null};
      if(name==='set_trip_budget_settings_v1'){
        budgetFixture.writes.push({name,args});
        budgetFixture.current.settings={target_amount:args.p_target_amount,maximum_amount:args.p_maximum_amount,currency:args.p_currency,revision:args.p_expected_revision+1};
      }
      return {data:[],error:null};
    };
    db.from=table=>{
      let action,payload;
      const filters=new Map();
      const query=new Proxy({}, {get(_,key){
        if(key==='then')return resolve=>{
          if(action==='insert'&&table==='travel_expenses'){
            budgetFixture.expenses.push(payload);
            budgetFixture.current.currencies[0].paid+=Number(payload.amount);
          }
          const data={trip_budget_bookings:[stay],trip_members:[{user_id:userId,trip_id:trip.id}],
            trip_expense_member_labels:[{user_id:userId,trip_id:trip.id,display_name:'Viatgera'}],
            travel_expenses:budgetFixture.expenses}[table]||[];
          return resolve({data:data.filter(row=>[...filters].every(([field,value])=>row[field]===value)),error:null});
        };
        return (...args)=>{
          if(key==='eq')filters.set(args[0],args[1]);
          if(key==='insert'){action=key;[payload]=args}
          return query;
        };
      }});
      return query;
    };
    db.channel=()=>{
      const channel={on:()=>channel,subscribe:()=>channel,unsubscribe:async()=>{}};
      return channel;
    };
    db.removeChannel=async()=>{};
    await renderSession({access_token:'fixture-token',user:{id:userId,email:'budget@example.invalid'}});
    await selectTrip(trip.id,{open:true});
  },{trip,other,stay,fixtures,userId});
  await page.locator('[data-open="budgetView"]').click();
  await page.waitForFunction(()=>document.querySelector('#budgetTotals').textContent.includes('684'));
  assert.equal(await page.locator('#budgetTotals summary').count(),4);
  assert.match(await page.locator('.budget-tile.peach strong').innerText(),/248/);
  await page.locator('.budget-tile.sky summary').click();
  assert.match(await page.locator('.budget-tile.sky dl').innerText(),/576/);
  await page.locator('.budget-tile.sky summary').click();
  assert.match(await page.locator('#budgetObjective').innerText(),/Marge fins a l’objectiu\s+166/);
  assert.match(await page.locator('#budgetCategories').innerText(),/Lloguer de cotxes\s+Import pendent/);
  assert.match(await page.locator('#budgetNotices').innerText(),/provisionals/);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  if(captures)await page.screenshot({path:resolve(captures,'pressupost.png'),fullPage:true,animations:'disabled'});

  await page.locator('#budgetEdit').click();
  await page.locator('#budgetTarget').fill('900');
  await page.locator('#saveBudgetSettings').click();
  await page.waitForFunction(()=>document.querySelector('#budgetMsg').textContent==='Pressupost desat.');
  assert.equal(await page.evaluate(()=>budgetFixture.writes[0].args.p_expected_revision),1);
  assert.match(await page.locator('#budgetObjective').innerText(),/216/);

  await page.locator('#budgetAddExpense').click();
  const form=page.locator('[data-shared-expense]');
  await form.waitFor();
  const selection=stay.kind+'|'+stay.id;
  await form.locator('[name=booking]').selectOption(selection);
  await form.locator('[name=description]').fill('Segon pagament de l’hotel');
  await form.locator('[name=amount]').fill('45');
  if(captures)await page.screenshot({path:resolve(captures,'despesa-vinculada.png'),fullPage:true,animations:'disabled'});
  await form.locator('[data-shared-save]').click();
  await page.waitForFunction(()=>document.querySelector('[data-shared-status]')?.textContent==='Despesa desada.');
  assert.equal(await page.evaluate(()=>budgetFixture.expenses[0].budget_booking_id),stay.id);

  await page.goBack();
  await page.waitForFunction(()=>document.querySelector('#budgetTotals').textContent.includes('481'));
  assert.match(await page.locator('#budgetTotals').innerText(),/684/);
  await page.goForward();
  await form.waitFor();
  await page.locator('#sharedExpensesBack').click();
  await page.locator('#budgetView').waitFor();
  await page.locator('#budgetBack').click();
  await page.locator('#genericDashboardView').waitFor();
  await page.evaluate(id=>selectTrip(id,{open:true}),other.id);
  await page.locator('[data-open="budgetView"]').click();
  await page.waitForFunction(()=>document.querySelector('#budgetNotices').textContent.includes('Encara no hi ha'));
  assert.equal(await page.locator('#budgetTotals').innerText(),'');
  assert.equal(await page.locator('#budgetCategoriesPanel').isVisible(),false);
  assert.deepEqual(errors,[]);
  console.log('PASS mobile operational budget: totals, provisional margin, categories, settings, linked EXP-01 expense, Back/Forward, trip switch and empty state');
}finally{
  await browser.close();
  await new Promise(ready=>server.close(ready));
}
