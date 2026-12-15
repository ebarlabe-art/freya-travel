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
          if(action==='insert'&&table==='trip_budget_deadlines'){
            const row=budgetFixture.current.bookings.find(item=>item.id===payload.booking_id&&item.kind===payload.kind);
            if(!row||payload.trip_id!==trip.id)throw Error('Incorrect booking');
            Object.assign(row,{due_date:payload.due_date,revision:1});
            return resolve({data:[{revision:1}],error:null});
          }
          if(action==='update'&&table==='travel_expenses'){
            const row=budgetFixture.current.payments.find(item=>item.id===filters.get('id'));
            if(!row||filters.get('created_by')!==userId||filters.get('trip_id')!==trip.id||
               row.split_revision!==filters.get('split_revision'))throw Error('Incorrect payment revision');
            Object.assign(row,payload,{split_revision:row.split_revision+1});
            return resolve({data:[{split_revision:row.split_revision}],error:null});
          }
          if(action==='insert'&&table==='travel_expenses'){
            budgetFixture.expenses.push(payload);
            budgetFixture.current.currencies[0].paid+=Number(payload.amount);
            if(budgetFixture.current.payments)budgetFixture.current.payments.push({
              ...payload,booking_id:payload.budget_booking_id,booking_kind:payload.budget_booking_kind,
              booking_currency:'USD',editable:true,split_revision:0
            });
          }
          if(action==='upsert'&&table==='trip_budget_purchases'){
            for(const change of payload){
              const row=budgetFixture.current.bookings.find(item=>item.id===change.booking_id&&item.kind===change.kind);
              if(!row||trip.id!==change.trip_id)throw Error('Incorrect purchase');
              Object.assign(row,{manual_purchase:true,purchase_id:change.purchase_id});
            }
            return resolve({error:null});
          }
          const data={trip_budget_bookings:budgetFixture.current.bookings||[stay],
            trip_accommodations:[{id:stay.id,name:stay.label,trip_id:trip.id,time_zone:trip.time_zone,
              accommodation_type:'hotel',reservation_status:'confirmed',check_in_at:'2027-03-26T14:00:00Z'}],trip_members:[{user_id:userId,trip_id:trip.id}],
            trip_expense_member_labels:[{user_id:userId,trip_id:trip.id,display_name:'Viatgera'}],
            travel_expenses:budgetFixture.expenses}[table]||[];
          return resolve({data:data.filter(row=>[...filters].every(([field,value])=>row[field]===value)),error:null});
        };
        return (...args)=>{
          if(key==='eq')filters.set(args[0],args[1]);
          if(key==='match')for(const [field,value] of Object.entries(args[0]))filters.set(field,value);
          if(key==='insert'||key==='update'||key==='upsert'){action=key;[payload]=args}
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
  // The new read adds details to the same totals. Older servers above still show v128.
  await page.evaluate(async stay=>{
    localStorage.setItem('freya-currency-rates-v1',JSON.stringify({
      rates:{EUR:1,USD:1.25},updatedAt:Date.now()-60000,nextUpdateAt:Date.now()+3600000,
    }));
    budgetFixture.current={
      settings:{currency:'EUR',revision:3},unknown_categories:{},mixed_payment_currency:false,
      currencies:[{currency:'USD',projected:100,confirmed:100,paid:50}],
      categories:[{currency:'USD',category:'accommodation',projected:100,confirmed:100,paid:50}],
      bookings:[{...stay,currency:'USD',projected:100,confirmed:100,due_date:null,revision:null,unknown_extras:0}],
      payments:[{id:'10610000-0000-4000-8000-000000000005',description:'Bestreta',expense_date:'2027-03-24',
        amount:50,currency:'USD',booking_kind:stay.kind,booking_id:stay.id,booking_currency:'USD',
        editable:true,split_revision:0,fx_currency:null,fx_date:null,fx_rate:null}],
    };
    await loadBudgetView();
  },stay);
  const payments=page.locator('#budgetPayments');
  const booking=payments.locator('[data-booking]');
  const total=payments.locator('[data-consolidated] strong');
  assert.match(await total.innerText(),/80,00/);
  await payments.locator('[data-consolidated] summary').click();
  assert.match(await payments.innerText(),/ExchangeRate-API/);
  assert.ok(await booking.locator('summary').isVisible());
  await booking.locator('summary').click();
  await booking.locator('[name=due]').fill('2027-03-27');
  await booking.locator('[data-deadline] button').click();
  await payments.locator('.budget-due.peach').waitFor();
  assert.match(await payments.innerText(),/Venciments per revisar · 1/);
  await booking.locator('summary').click();
  assert.match(await booking.innerText(),/Pendent\s+50,00\s*USD/);
  await booking.locator('[data-record]').click();
  await form.waitFor();
  assert.equal(await form.locator('[name=booking]').inputValue(),selection);
  assert.equal(await form.locator('[name=currency]').inputValue(),'USD');
  await page.goBack();
  await booking.locator('summary').click();
  await booking.locator('[data-source]').click();
  await page.locator('#accommodationFormCard').waitFor();
  assert.equal(await page.locator('#accommodationForm').getAttribute('data-edit-id'),stay.id);
  await page.locator('#accommodationView [data-source-back]').click();
  await payments.locator('[data-payments]>summary').click();
  await payments.locator('article summary').click();
  const rate=payments.locator('[data-rate]');
  await rate.locator('[name=rate]').fill('0,90');
  await rate.locator('button[type=submit]').first().click();
  await page.waitForFunction(()=>document.querySelector('[data-consolidated] strong')?.textContent.includes('85,00'));
  assert.equal(await page.evaluate(()=>budgetFixture.current.payments[0].fx_date),'2027-03-24');
  await page.setViewportSize({width:320,height:720});
  await booking.locator('summary').click();
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  assert.match(await booking.locator('dd').first().innerText(),/85,00/);
  if(captures)await page.screenshot({path:resolve(captures,'venciments.png'),fullPage:true,animations:'disabled'});
  await page.evaluate(async()=>{offlineReadOnlySession=true;await loadBudgetView()});
  assert.match(await total.innerText(),/85,00/);
  assert.equal(await booking.locator('[data-record]').isDisabled(),true);
  await page.evaluate(async()=>{offlineReadOnlySession=false;await loadBudgetView()});
  await booking.locator('summary').click();
  await booking.locator('[data-record]').click();
  await form.locator('[name=payer]').selectOption('unassigned');
  assert.equal(await form.locator('fieldset').isVisible(),false);
  await form.locator('[name=payer]').selectOption('joint');
  assert.equal(await form.locator('fieldset').isVisible(),false);
  await form.locator('[name=amount]').fill('25');
  await form.locator('[name=actualRate]').fill('0,88');
  await form.locator('[data-shared-save]').click();
  await page.waitForFunction(()=>document.querySelector('[data-shared-status]')?.textContent==='Despesa desada.');
  await page.goBack();
  await total.waitFor();
  assert.match(await total.innerText(),/87,00/);
  const unassigned=await page.evaluate(()=>budgetFixture.current.payments[1]);
  assert.equal(unassigned.paid_by,'Compte comú');
  assert.equal(unassigned.payer_unassigned,true);
  assert.equal(unassigned.payer_user_id,null);
  assert.equal(unassigned.split_shares,null);
  assert.match(await booking.locator('summary').innerText(),/25,00/);
  assert.equal(await page.evaluate(()=>budgetFixture.current.payments[1].fx_currency),'EUR');
  await page.locator('#budgetEdit').click();
  await page.locator('#budgetCurrency').selectOption('USD');
  await page.locator('#saveBudgetSettings').click();
  await page.waitForFunction(()=>document.querySelector('#budgetMsg').textContent==='Pressupost desat.');
  assert.equal(await page.evaluate(()=>budgetFixture.current.settings.currency),'USD');
  assert.equal(await page.evaluate(()=>budgetFixture.current.payments[0].fx_rate),0.9);
  // Four individual tickets, one expense. Undoing and rebuilding the group is display-only.
  await page.evaluate(async trip=>{
    budgetFixture.expenses=[];
    budgetFixture.current={
      purchase_support:true,settings:{currency:'EUR'},payments:[],categories:[],unknown_categories:{},
      currencies:[{currency:'EUR',projected:100,confirmed:100,paid:0}],
      bookings:['A','B','A','B'].map((passengers,i)=>({
        id:'13300000-0000-4000-8000-00000000000'+i,kind:'flight',category:'flight',trip_id:trip.id,
        passengers,reference:'ABC123',airline:'Synthetic',label:i<2?'BCN → CMB':'CMB → MLE',
        projected:25,confirmed:25,currency:'EUR',documents:['doc'+i],due_date:'2027-03-27'
      }))
    };
    await loadBudgetView();
  },trip);
  const purchase=payments.locator('[data-purchase]');
  await purchase.locator(':scope > summary').tap();
  assert.equal(await purchase.locator('[data-booking]').count(),4);
  assert.equal(await purchase.locator('[data-budget-doc]').count(),4);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  await purchase.locator('[data-joint]').tap();
  await form.waitFor();
  assert.equal(await form.locator('[name=amount]').inputValue(),'100.00');
  await form.locator('[name=payer]').selectOption('unassigned');
  await form.locator('[name=amount]').fill('90');
  await form.locator('[data-shared-save]').tap();
  assert.equal(await page.evaluate(()=>budgetFixture.expenses.length),0);
  await form.locator('[data-divide]').tap();
  await form.locator('[data-shared-save]').tap();
  await page.waitForFunction(()=>document.querySelector('[data-shared-status]')?.textContent==='Despesa desada.');
  await page.goBack();
  await purchase.waitFor();
  assert.match(await purchase.locator(':scope > summary').innerText(),/10,00/);
  const expense=await page.evaluate(()=>budgetFixture.expenses[0]);
  assert.equal(expense.paid_by,'Indistint');
  assert.equal(expense.split_shares,null);
  assert.deepEqual(Object.values(expense.budget_parts),[2250,2250,2250,2250]);
  for(const action of ['separate','group']){
    const manage=payments.locator('details:has(> form[data-purchases])');
    await manage.locator(':scope > summary').tap();
    for(const input of await manage.locator('input').all())await input.check();
    await manage.locator('[name='+action+']').tap();
    await page.waitForFunction(action=>document.querySelectorAll('[data-purchase]').length===(action==='group'?1:0),action);
    assert.deepEqual(await page.evaluate(()=>budgetFixture.expenses),[expense]);
    assert.match(await page.locator('#budgetTotals .mint strong').innerText(),/90,00/);
  }
  console.log('PASS v133 joint payment, partial balance, undo and regroup');
  await page.locator('#budgetBack').click();
  await page.locator('#genericDashboardView').waitFor();
  await page.evaluate(id=>selectTrip(id,{open:true}),other.id);
  await page.locator('[data-open="budgetView"]').click();
  await page.waitForFunction(()=>document.querySelector('#budgetNotices').textContent.includes('Encara no hi ha'));
  assert.equal(await page.locator('#budgetTotals').innerText(),'');
  assert.equal(await page.locator('#budgetCategoriesPanel').isVisible(),false);
  assert.equal(await payments.innerText(),'');
  assert.deepEqual(errors,[]);
  console.log('PASS mobile operational budget: totals, provisional margin, categories, settings, linked EXP-01 expense, deadlines, booking, effective rates, partial payments, offline read, Back/Forward, trip switch and empty state');
}finally{
  await browser.close();
  await new Promise(ready=>server.close(ready));
}
