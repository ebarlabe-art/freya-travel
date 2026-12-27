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
  let accept=true,lastPrompt='';
  page.on('dialog',dialog=>{lastPrompt=dialog.message();return accept?dialog.accept():dialog.dismiss()});
  page.setDefaultTimeout(10000);
  await page.clock.setFixedTime(new Date('2027-03-26T12:00:00Z'));
  await page.goto(url);
  await page.locator('#loginCard').waitFor();
  const installFixture=async({trip,other,stay,fixtures,userId})=>{
    window.budgetFixture={writes:[],expenses:[],current:fixtures};
    db.rpc=async(name,args)=>{
      if(name==='get_my_trips')return {data:[trip,other],error:null};
      if(name==='get_trip_budget_v2'){
        if(budgetFixture.readGate)await budgetFixture.readGate;
        return {data:args.p_trip_id===trip.id?structuredClone(budgetFixture.current):
          {currencies:[],categories:[],unknown_categories:{},mixed_payment_currency:false,settings:null},error:null};
      }
      if(name==='ensure_trip_standalone_component_v1'){
        if(args.p_source_id!==stay.id || args.p_trip_id!==trip.id)throw Error('Incorrect price source');
        return {data:{component_id:'stay'}};
      }
      if(name==='set_trip_component_cost_v1'){
        const groupCost=budgetFixture.costs?.find(row=>row.component_id===args.p_component_id);
        if(groupCost){
          if(groupCost.revision!==args.p_expected_revision||groupCost.confirmed_amount!==args.p_confirmed_amount)
            throw Error('Incorrect scope revision or price');
          Object.assign(groupCost,{scope:args.p_scope,revision:groupCost.revision+1});
          return {data:{revision:groupCost.revision}};
        }
        if(args.p_component_id!=='stay'||args.p_expected_revision!==0)throw Error('Incorrect cost revision');
        const state=budgetFixture.current;
        const amount=args.p_confirmed_amount,currency=args.p_currency;
        Object.assign(state.bookings[0],{currency,confirmed:amount,projected:amount});
        const paid=state.payments.reduce((sum,p)=>sum+Number(p.amount),0);
        state.currencies=[{currency,confirmed:amount,projected:amount,paid:paid||null}];
        state.categories=state.currencies.map(row=>({...row,category:'accommodation'}));
        state.unknown_categories=amount==null?{accommodation:1}:{};
        return {data:{revision:1}};
      }
      if(name==='correct_trip_payment_v1'||name==='correct_trip_payment_v2'){
        const row=budgetFixture.current.payments.find(p=>p.id===args.p_id);
        if(!row||args.p_trip_id!==trip.id||args.p_revision!==row.split_revision)throw Error('Stale correction');
        if(name==='correct_trip_payment_v2'){
          const {description,currency,date,payer}=args.p_details;
          Object.assign(row,{description,currency,expense_date:date,payer_user_id:payer});
        }
        const delta=args.p_cents/100-Number(row.amount);
        Object.assign(row,{amount:args.p_cents/100,budget_parts:args.p_parts,split_revision:row.split_revision+1});
        budgetFixture.current.currencies[0].paid+=delta;
        return {data:row.id,error:null};
      }
      if(name==='set_trip_budget_settings_v1'){
        budgetFixture.writes.push({name,args});
        budgetFixture.current.settings={target_amount:args.p_target_amount,maximum_amount:args.p_maximum_amount,currency:args.p_currency,revision:args.p_expected_revision+1};
      }
      return {data:[],error:null};
    };
    db.from=table=>{
      let action,payload,single=false;
      const filters=new Map();
      const query=new Proxy({}, {get(_,key){
        if(key==='then')return resolve=>{
          if(['insert','update'].includes(action)&&table==='trip_budget_deadlines'){
            if(action==='update')payload={...payload,...Object.fromEntries(filters)};
            const row=budgetFixture.current.bookings.find(item=>item.id===payload.booking_id&&item.kind===payload.kind);
            if(!row||payload.trip_id!==trip.id)throw Error('Incorrect booking');
            if(action==='update'&&row.revision!==payload.revision)throw Error('Stale plan');
            Object.assign(row,{due_date:payload.due_date,installments:payload.installments,revision:(row.revision||0)+1});
            return resolve({data:[{revision:row.revision}],error:null});
          }
          if(action==='delete'&&table==='travel_expenses'){
            const state=budgetFixture.current;
            const row=state.payments.find(p=>p.id===filters.get('id'));
            if(!row||row.created_by!==userId||filters.get('created_by')!==userId||filters.get('trip_id')!==trip.id||
               row.split_revision!==filters.get('split_revision'))throw Error('Unauthorized deletion');
            state.payments=state.payments.filter(p=>p!==row);
            state.currencies[0].paid=state.payments.length?state.currencies[0].paid-row.amount:null;
            return resolve({data:[{id:row.id}],error:null});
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
          const data={trip_component_costs:budgetFixture.costs||[],
            trip_proposal_component_links:(budgetFixture.costs||[]).map(row=>({trip_id:row.trip_id,flight_id:row.source_id,component_id:row.component_id})),
            trip_budget_bookings:budgetFixture.current.bookings||[stay],
            trip_accommodations:[{id:stay.id,name:stay.label,trip_id:trip.id,time_zone:trip.time_zone,
              accommodation_type:'hotel',reservation_status:'confirmed',check_in_at:'2027-03-26T14:00:00Z'}],trip_members:[{user_id:userId,trip_id:trip.id}],
            trip_expense_member_labels:[{user_id:userId,trip_id:trip.id,display_name:'Viatgera'}],
            travel_expenses:budgetFixture.expenses}[table]||[];
          const matching=data.filter(row=>[...filters].every(([field,value])=>row[field]===value));
          return resolve({data:single&&(table==='trip_component_costs'||table==='trip_proposal_component_links')?matching[0]||null:matching,error:null});
        };
        return (...args)=>{
          if(key==='maybeSingle')single=true;
          if(key==='eq')filters.set(args[0],args[1]);
          if(key==='match')for(const [field,value] of Object.entries(args[0]))filters.set(field,value);
          if(key==='delete'||key==='insert'||key==='update'||key==='upsert'){action=key;[payload]=args}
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
  };
  await page.evaluate(installFixture,{trip,other,stay,fixtures,userId});
  await page.locator('[data-open="budgetView"]').click();
  await page.waitForFunction(()=>document.querySelector('#budgetTotals').textContent.includes('684'));
  // Refresh the same trip without blanking tiles or enabling stale payment controls.
  await page.evaluate(()=>{
    budgetFixture.readGate=new Promise(resolve=>budgetFixture.releaseRead=resolve);
    window.budgetReload=loadBudgetView();
  });
  assert.equal(await page.locator('#budgetTotals summary').count(),4);
  assert.match(await page.locator('#budgetTotals').innerText(),/684/);
  assert.equal(await page.locator('#budgetPayments').evaluate(node=>node.inert),true);
  await page.evaluate(async()=>{
    budgetFixture.releaseRead();budgetFixture.readGate=null;
    await window.budgetReload;
  });
  assert.equal(await page.locator('#budgetPayments').evaluate(node=>node.inert),false);
  assert.equal(await page.locator('#budgetTotals summary').count(),4);

  assert.equal(await page.locator('#budgetTotals summary').count(),4);
  assert.match(await page.locator('.budget-tile.peach strong').innerText(),/248/);
  await page.locator('.budget-tile.sky summary').click();
  assert.match(await page.locator('.budget-tile.sky dl').innerText(),/576/);
  await page.locator('.budget-tile.sky summary').click();
  assert.match(await page.locator('#budgetObjective').innerText(),/Marge fins a l’objectiu\s+166/);
  assert.match(await page.locator('#budgetCategories').innerText(),/Lloguer de cotxes\s+Import per determinar/);
  assert.match(await page.locator('#budgetNotices').innerText(),/provisionals/);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  assert.equal(await page.locator('#budgetObjective progress,#budgetCategories i').count(),0);
  assert.equal(await page.locator('#budgetTrip').innerText(),trip.name);
  assert.equal(await page.locator('#budgetView #meNavTrips').getAttribute('aria-current'),'page');
  if(captures)await page.screenshot({path:resolve(captures,'provisional.png'),animations:'disabled'});
  await page.evaluate(async()=>{
    const categories=[['flight',440,440,440],['accommodation',540,540,520],['activity',280,250,0],['transport',200,null,0]]
      .map(([category,projected,confirmed,paid])=>({category,projected,confirmed,paid,currency:'EUR'}));
    budgetFixture.current={
      settings:{currency:'EUR',target_amount:1500,maximum_amount:1800},unknown_categories:{},categories,
      currencies:[{currency:'EUR',projected:1460,confirmed:1230,paid:960}],
      bookings:[...categories.map((row,i)=>({...row,projected:row.confirmed??row.projected,id:'sample-'+i,kind:row.category,due_date:'2027-04-15'})),
        {kind:'activity',category:'activity',currency:'EUR',id:'sample-extra',projected:30,confirmed:null}],
      payments:categories.filter(row=>row.paid).map((row,i)=>({id:'pay-'+i,currency:'EUR',amount:row.paid,booking_id:'sample-'+i,booking_kind:row.category,expense_date:'2027-03-20'}))
    };
    await loadBudgetView();
  });
  assert.match(await page.locator('#budgetObjective').innerText(),/97\s*%/);
  assert.equal(await page.locator('#budgetCategories i').count(),4);
  assert.match(await page.locator('#budgetTotals .sky summary').innerText(),/Preus confirmats.*1.?230/);
  if(captures){
    await page.screenshot({path:resolve(captures,'pressupost.png'),animations:'disabled'});
    await page.setViewportSize({width:1280,height:960});
    await page.screenshot({path:resolve(captures,'desktop.png'),animations:'disabled'});
    await page.setViewportSize({width:390,height:844});
  }
  await page.locator('#budgetCategories summary').first().click();
  assert.match(await page.locator('#budgetCategories dl').first().innerText(),/Pagat/);
  await page.locator('.budget-schedule>summary').click();
  await page.locator('[data-booking]:visible').first().waitFor();
  await page.evaluate(async fixtures=>{budgetFixture.current=fixtures;await loadBudgetView()},fixtures);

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
  assert.equal(await page.locator('#budgetObjective progress,#budgetCategories i').count(),0);
  assert.match(await total.innerText(),/80,00/);
  await page.locator('.budget-schedule>summary').click();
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
  // Another device posts a receipt while the joint form is open. Do not write a second payment.
  await page.evaluate(()=>{
    const row=budgetFixture.current.bookings[0];
    budgetFixture.current.payments.push({id:'other-device',currency:'EUR',amount:5,booking_id:row.id,booking_kind:row.kind});
  });
  await form.locator('[data-shared-save]').tap();
  await page.waitForFunction(()=>document.querySelector('[data-shared-status]')?.textContent?.includes('Les dades han canviat'));
  assert.equal(await page.evaluate(()=>budgetFixture.expenses.length),0);
  await page.evaluate(()=>{budgetFixture.current.payments=[]});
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
  await payments.locator('[data-payments]>summary').tap();
  await payments.locator('article [data-correct]').tap();
  const editor=payments.locator('[data-payment]');
  assert.equal(await editor.locator('[name=part]').count(),4);
  await editor.locator('[name=amount]').fill('80');
  await editor.locator('[type=submit]').first().tap();
  await editor.locator('[role=alert]').waitFor();
  assert.equal(await page.evaluate(()=>budgetFixture.current.payments[0].amount),'90.00');
  for(const field of await editor.locator('[name=part]').all())await field.fill('20');
  await editor.locator('[type=submit]').first().tap();
  await page.waitForFunction(()=>document.querySelector('[data-purchase]>summary')?.innerText.includes('20,00'));
  assert.equal(await page.evaluate(()=>budgetFixture.current.payments.length),1);
  assert.match(await page.locator('#budgetTotals .mint strong').innerText(),/80,00/);

  // Two passenger records with a common purchase reference: one confirmed paid
  // amount does not establish a second fare or a new debt.
  await page.evaluate(async trip=>{
    const a='13300000-0000-4000-8000-000000000050',b='13300000-0000-4000-8000-000000000051';
    const common={kind:'flight',category:'flight',trip_id:trip.id,reference:'SYNTHETIC',airline:'Synthetic',
      label:'IB7848 BCN → RIX',booking_date:'2027-03-26'};
    budgetFixture.current={settings:null,purchase_support:true,unknown_categories:{flight:1},
      currencies:[{currency:'EUR',projected:216,confirmed:216,paid:216}],categories:[],
      bookings:[{...common,id:a,passengers:'A',currency:'EUR',confirmed:216,projected:216},{...common,id:b,passengers:'B',currency:null,confirmed:null,projected:null}],
      payments:[{id:'one-216',amount:216,currency:'EUR',booking_id:a,booking_kind:'flight'}]};
    budgetFixture.costs=[{trip_id:trip.id,component_id:'flight-cost',source_kind:'flight',source_id:a,
      currency:'EUR',confirmed_amount:216,expected_amount:null,scope:{},unknown_required_costs:[],excluded_costs:[],revision:1}];
    await loadBudgetView();
  },trip);
  assert.equal(await payments.locator('[data-purchase]').count(),1);
  assert.equal(await payments.locator('[data-purchase] [data-booking]').count(),2);
  assert.match(await payments.locator('[data-purchase] > summary').textContent(),/216,00/);
  assert.match(await payments.locator('[data-purchase] > summary').textContent(),/Imports per determinar/);
  assert.equal(await payments.locator('[data-purchase] [data-joint]').count(),0);
  assert.equal(await page.locator('#budgetTotals .peach strong').innerText(),'—');
  // Explicitly confirm scope, retain both tickets and the original movement,
  // then remove it to restore uncertainty. No fake individual zero-price writes.
  const scoped=payments.locator('[data-purchase]');
  await payments.locator('details:has(> [data-purchase]) > summary').tap();
  await scoped.locator(':scope > summary').tap();
  await scoped.locator('[data-cover-purchase]').tap();
  await page.waitForFunction(()=>document.querySelector('#budgetPayments')?.textContent.includes('Inclòs en el preu de la compra'));
  assert.equal(await scoped.locator('[data-booking]').count(),2);
  assert.match(await page.locator('#budgetTotals .peach strong').innerText(),/0,00/);
  assert.deepEqual(await page.evaluate(()=>[budgetFixture.costs[0].revision,budgetFixture.current.payments.length,budgetFixture.current.bookings[1].confirmed]),[2,1,null]);
  await payments.locator('details:has(> [data-purchase]) > summary').tap();
  await scoped.locator(':scope > summary').tap();
  await scoped.locator('[data-booking]:has([data-remove-coverage]) > summary').tap();
  await scoped.locator('[data-remove-coverage]').tap();
  await page.waitForFunction(()=>budgetFixture.costs[0].revision===3 && document.querySelector('#budgetTotals .peach strong')?.textContent==='—');
  assert.equal(await page.evaluate(()=>budgetFixture.current.payments.length),1);
  console.log('PASS ME-06 explicit shared purchase scope, reversal and unchanged ledger');
  const hotel={...stay,label:'Ever Green Mount (synthetic)',documents:['doc-139'],due_date:'2027-03-27',
    projected:139,confirmed:139,currency:'EUR',revision:4};
  await page.evaluate(async({hotel,userId})=>{
    budgetFixture.current={
      settings:{currency:'EUR'},categories:[],unknown_categories:{},bookings:[hotel],
      currencies:[{currency:'EUR',projected:139,confirmed:139,paid:139}],
      payments:[{id:'payment139',booking_kind:hotel.kind,booking_id:hotel.id,editable:true,created_by:userId,
        currency:'EUR',amount:139,description:'Hotel',split_revision:2}]
    };
    await loadBudgetView();
  },{hotel,userId});
  await payments.locator('details:has(> [data-booking].mint)>summary').tap();
  await booking.locator('summary').tap();
  await booking.locator('[data-price]').tap();
  await booking.locator('[name=amount]').waitFor();
  assert.equal(await booking.locator('[name=amount]').inputValue(),'139.00');
  await booking.locator('[name=unknown]').check();
  assert.ok(await booking.locator('[name=amount]').isDisabled());
  await booking.locator('[data-price]').tap();
  await booking.locator('[data-correct]').tap();
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  accept=false;
  await editor.locator('[name=voidPayment]').tap();
  assert.match(lastPrompt,/139,00/);
  assert.equal(await page.evaluate(()=>budgetFixture.current.payments.length),1);
  accept=true;
  await editor.locator('[name=voidPayment]').tap();
  const checkPending=async()=>{
    await payments.locator('[data-booking].peach').waitFor();
    assert.match(await payments.innerText(),/Venciments per revisar · 1/);
    for(const [tone,value] of [['sky','139,00'],['mint','0,00'],['peach','139,00']])
      assert.equal((await page.locator('#budgetTotals .'+tone+' strong').innerText()).split(/\s/)[0],value);
    assert.deepEqual(await page.evaluate(()=>budgetFixture.current.bookings),[hotel]);
    assert.equal(await page.evaluate(()=>budgetFixture.current.payments.length),0);
  };
  await checkPending();
  const persisted=await page.evaluate(()=>budgetFixture.current);
  await page.evaluate(()=>{clearOfflineSessionGrant();history.replaceState(null,'',location.pathname)});
  await page.reload();
  await page.locator('#loginCard').waitFor();
  await page.evaluate(installFixture,{trip,other,stay,fixtures:persisted,userId});
  await page.locator('[data-open="budgetView"]').click();
  await checkPending();
  console.log('PASS v133.1 corrected joint payment and 139/0/139 after page reload');
  await booking.locator('summary').tap();
  await booking.locator('[data-price]').tap();
  await booking.locator('[name=amount]').fill('121,50');
  await booking.locator('[name=currency]').selectOption('USD');
  await booking.locator('[data-correction] [type=submit]').tap();
  await page.waitForFunction(()=>document.querySelector('#budgetTotals .peach strong')?.innerText.includes('121,50'));
  assert.match(await booking.locator('summary').innerText(),/121,50\s*USD/);
  assert.deepEqual(await page.evaluate(()=>budgetFixture.current.bookings[0]),{...hotel,confirmed:121.5,projected:121.5,currency:'USD'});
  // Linked receipt, unknown reservation price. Confirm once without posting a second expense.
  await page.evaluate(async({stay,userId})=>{
    budgetFixture.current={
      planSupport:true,payers:[{id:userId,label:'Viatgera'}],settings:{currency:'EUR'},
      unknown_categories:{accommodation:1},mixed_payment_currency:false,
      categories:[{category:'accommodation',currency:'EUR',projected:150,paid:150,confirmed:null}],
      currencies:[{currency:'EUR',projected:150,paid:150,confirmed:null}],
      bookings:[{...stay,confirmed:null,projected:null,currency:null,due_date:null,revision:null}],
      payments:[{id:'advance',currency:'EUR',amount:150,description:'Bestreta',booking_id:stay.id,
        booking_kind:stay.kind,expense_date:'2027-03-20',payer_user_id:userId,paid_by:'Viatgera',editable:true,split_revision:0}]
    };
    await loadBudgetView();
  },{stay,userId});
  assert.equal(await payments.locator('.budget-schedule').count(),0);
  assert.equal(await page.locator('#budgetTotals .peach strong').innerText(),'—');
  const category=page.locator('#budgetCategories strong').first();
  assert.equal(await category.innerText(),'Allotjaments');
  assert.equal(await category.evaluate(el=>{const r=document.createRange();r.selectNodeContents(el);return r.getClientRects().length}),1);
  await payments.locator('details:has(> [data-booking])>summary').tap();
  await booking.locator(':scope > summary').tap();
  await booking.locator('[data-confirm-paid]').tap();
  await booking.locator('[name=amount]').waitFor();
  assert.equal(await booking.locator('[name=amount]').inputValue(),'150.00');
  await booking.locator('[data-correction] [type=submit]').tap();
  await payments.locator('[data-booking].mint').waitFor({state:'attached'});
  assert.equal(await payments.locator('.budget-schedule').count(),0);
  assert.equal(await page.evaluate(()=>budgetFixture.current.payments.length),1);
  assert.match(await page.locator('#budgetTotals .mint strong').innerText(),/150,00/);
  await payments.locator('details:has(> [data-booking])>summary').tap();
  await booking.locator(':scope > summary').tap();
  await booking.locator('[data-price]').tap();
  await booking.locator('[name=amount]').fill('500');
  await booking.locator('[data-correction] [type=submit]').tap();
  await page.locator('.budget-schedule>summary').tap();
  assert.match(await booking.innerText(),/Pagat parcialment/);
  assert.match(await booking.innerText(),/350,00/);
  await booking.locator(':scope > summary').tap();
  await booking.locator('details:has(> form[data-plan])>summary').tap();
  const plan=booking.locator('[data-plan]');
  for(const [label,value,due] of [['Bestreta','150','2027-03-20'],['Segon','200','2027-03-27'],['Final','150','']]){
    await plan.locator('[data-add-term]').tap();
    const term=plan.locator('fieldset').last();
    await term.locator('[name=concept]').fill(label);
    await term.locator('[name=portion]').fill(value);
    if(due)await term.locator('[name=when]').fill(due);
  }
  await plan.locator('[type=submit]').tap();
  await payments.locator('[data-booking].peach').waitFor();
  const savedPlan=await page.evaluate(()=>budgetFixture.current);
  assert.equal(savedPlan.bookings[0].installments.length,3);
  assert.equal(savedPlan.payments.length,1);
  await page.evaluate(()=>{clearOfflineSessionGrant();history.replaceState(null,'',location.pathname)});
  await page.reload();
  await page.locator('#loginCard').waitFor();
  await page.evaluate(installFixture,{trip,other,stay,fixtures:savedPlan,userId});
  await page.locator('[data-open="budgetView"]').click();
  await payments.locator('[data-booking].peach').waitFor();
  assert.match(await booking.innerText(),/350,00/);
  await booking.locator(':scope > summary').tap();
  await booking.locator('[data-record]').tap();
  assert.equal(await form.locator('[name=amount]').inputValue(),'200.00');
  assert.equal(await form.locator('[name=description]').inputValue(),'Segon');
  await page.goBack();
  await payments.locator('[data-booking].peach').waitFor();
  await booking.locator(':scope > summary').tap();
  await booking.locator('[data-correct]').tap();
  await editor.locator('[name=concept]').fill('Bestreta hotel');
  await editor.locator('[name=paidOn]').fill('2027-03-19');
  await editor.locator('[type=submit]').first().tap();
  await page.waitForFunction(()=>budgetFixture.current.payments[0].split_revision===1);
  const updated=await page.evaluate(()=>budgetFixture.current.payments);
  assert.equal(updated.length,1);
  assert.deepEqual([updated[0].booking_id,updated[0].payer_user_id,updated[0].amount,updated[0].expense_date,updated[0].description],
    [stay.id,userId,150,'2027-03-19','Bestreta hotel']);
  console.log('PASS ME-06.1 linked payment, price reconciliation, installments and reload');
  await page.setViewportSize({width:390,height:844});
  await page.evaluate(async()=>{
    const b=budgetFixture.current;
    Object.assign(b.bookings[0],{confirmed:515.70,projected:515.70,installments:[],revision:null,due_date:null});
    Object.assign(b.payments[0],{amount:515.70,description:'Habitació'});
    for(const row of [...b.currencies,...b.categories])Object.assign(row,{paid:515.70,confirmed:515.70,projected:515.70});
    await loadBudgetView();
  });
  const snap=async (locator,name)=>{
    await locator.evaluate(el=>{el.scrollIntoView({block:'start',behavior:'instant'});window.scrollBy({top:-28,behavior:'instant'})});
    assert(await locator.isVisible());
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    if(captures)await page.screenshot({path:resolve(captures,name+'.png'),animations:'disabled'});
  };
  const quick=payments.locator('[data-quick-pending]');
  await snap(payments,'pressupost-pendent');
  assert.equal(await quick.isVisible(),false);
  await payments.locator('details:has(> .pending-access) > summary').tap();
  await quick.tap();
  const extra=booking.locator('[data-extra]');
  await extra.locator('[data-close]').tap();
  await booking.locator('[data-source]').tap();
  const source=page.locator('#accommodationForm [data-pending-source]');
  await source.waitFor();
  await snap(page.locator('#accommodationFormCard'),'reserva');
  await source.tap();
  const add=async(label,amount)=>{
    await extra.locator('[name=concept]').fill(label);
    await extra.locator('[name=portion]').fill(amount);
    assert.equal(await extra.locator('[name=iso]').inputValue(),'EUR');
    assert((await extra.locator('[name=portion]').boundingBox()).width>200);
    if(label==='Taxa turística')await snap(extra,'afegir');
    await extra.locator('[type=submit]').first().tap();
    await extra.waitFor({state:'detached'});
  };
  await add('Taxa turística','6');
  const checkTax=async()=>{
    await booking.locator('[data-edit-part]').waitFor();
    assert.deepEqual(await page.evaluate(()=>[budgetFixture.current.bookings[0].confirmed,...budgetFixture.current.payments.map(p=>p.amount)]),[521.7,515.7]);
    const totals=await booking.locator('dl').first().innerText();
    for(const amount of ['521,70','515,70','6,00'])assert(totals.includes(amount),totals);
  };
  await checkTax();
  await snap(booking,'saldo');
  await booking.locator('[data-pending]').tap();
  await extra.locator('[name=when]').fill('2027-03-29');
  await add('Extra','3');
  await booking.locator('[data-edit-part]').last().tap();
  await add('Extra','4');
  assert.equal(await page.evaluate(()=>budgetFixture.current.bookings[0].confirmed),525.7);
  for(const price of ['526.70','525.70']){
    await booking.locator('[data-price]').tap();
    const correction=booking.locator('[data-correction]');
    await correction.locator('[name=amount]').fill(price);
    await correction.locator('[type=submit]').tap();
    await correction.waitFor({state:'detached'});
    assert.equal(await page.evaluate(()=>budgetFixture.current.bookings[0].confirmed),Number(price));
    // Raising the base by one euro reopens one euro on the room itself.
    const extraEuro=price==='526.70';
    assert.deepEqual(await booking.locator('[data-edit-part]').allTextContents(),[
      ...(extraEuro?['Edita · Hotel del centre']:[]),'Edita · Taxa turística','Edita · Extra'
    ]);
    assert.deepEqual(await page.evaluate(()=>budgetFixture.current.bookings[0].installments.map(p=>p.cents)),
      [extraEuro?51670:51570,600,400]);
    assert.match(await booking.locator('dl').first().innerText(),extraEuro?/11,00/:/10,00/);
  }
  await booking.locator('[data-edit-part]').last().tap();
  await extra.locator('[name=removePart]').tap();
  await extra.waitFor({state:'detached'});
  await checkTax();
  await booking.getByRole('button',{name:'Marca com a pagat · Taxa turística'}).tap();
  assert.equal(await form.locator('[name=amount]').inputValue(),'6.00');
  assert.equal(await form.locator('[name=description]').inputValue(),'Taxa turística');
  await form.locator('[name=payer]').selectOption('unassigned');
  await form.locator('[data-shared-save]').tap();
  await page.waitForFunction(()=>document.querySelector('[data-shared-status]')?.textContent==='Despesa desada.');
  await page.goBack();
  await payments.locator('[data-booking].mint').waitFor({state:'attached'});
  assert.deepEqual(await page.evaluate(()=>budgetFixture.current.payments.map(p=>Number(p.amount))),[515.7,6]);
  console.log('PASS mobile pending amount from booking and budget, edit, delete, settle once');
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
