import { createHash } from 'node:crypto';
import { commercialPartners, travelpayouts } from '../supabase/functions/travel-search/providers/partners.ts';
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { pilotOffers } from '../supabase/functions/travel-search/providers/pilot.ts';

const href='https://www.viator.com/test?x=a%2Bb&x=c+z&y=%2f';
const product={id:'test',title:'Z <test>',city:'Test',country:'XX',href,campaign:'test',
  approvedDescription:'<synthetic>',price:123,photo:'private',commission:100};
const settings=(products,tester='A')=>JSON.stringify({activation:'beta',testers:[tester],products});
const config={PILOT_VIATOR:settings([product]),PILOT_CIVITATIS:settings([{...product,
  title:'A',href:'https://www.civitatis.com/test',commission:0,approvedDescription:null}],'B')};
const call=(id,env=config)=>pilotOffers('Bearer synthetic',k=>env[k],async(url,options)=>{
  if(url!=='https://test.invalid/auth/v1/user'||options.headers.Authorization!=='Bearer synthetic')return Response.error();
  return Response.json({id});
});
config.SUPABASE_URL='https://test.invalid';

test('pilot fails closed without configuration or verified server identity',async()=>{
  let calls=0;
  assert.deepEqual(await pilotOffers('Bearer synthetic',()=>undefined,async()=>{calls++}),[]);
  assert.equal(calls,0);
  assert.deepEqual(await pilotOffers(null,k=>config[k],async()=>Response.json({id:'A'})),[]);
  assert.deepEqual(await pilotOffers('Bearer A',k=>config[k],async()=>Response.error()),[]);
  assert.deepEqual(await call('C'),[]);
  assert.deepEqual((await call('B')).map(o=>o.provider),['civitatis']);
  assert.deepEqual(await call('A'),[{provider:'viator',id:'test',title:product.title,description:'<synthetic>',city:'Test',country:'XX',deeplink:href}]);
});

test('server ordering ignores commissions and isolates malformed partners and links',async()=>{
  const both={...config,PILOT_CIVITATIS:config.PILOT_CIVITATIS.replace('["B"]','["A"]')};
  const offers=await call('A',both);
  assert.deepEqual(offers.map(o=>o.provider),['civitatis','viator']);
  assert.deepEqual(await call('A',{...both,PILOT_VIATOR:settings([{...product,commission:0}]),
    PILOT_CIVITATIS:both.PILOT_CIVITATIS.replace('"commission":0','"commission":100')}),offers);
  for(const entry of ['{',settings([{...product,href:'https://www.viator.com.evil.invalid/'}])]){
    assert.deepEqual(await call('A',{...both,PILOT_VIATOR:entry}),offers.slice(0,1));
  }
});

const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
function screen(invoke,language=0){
  const root={replaceChildren(){this.innerHTML=''}};
  const context={URL,session:{user:{id:'A'}},trip:{id:'private'},tripStopRows:[{canonical_name:'Test',country_code:'XX'}],
    $:()=>root,db:{functions:{invoke}},connectionUnavailable:()=>false,visibleAppView:()=>'activitiesView'};
  const copy=html.slice(html.indexOf('const tripDashboardCopy={'),html.indexOf('  affiliateTerms:'));
  vm.runInNewContext(copy+'};function dashboardText(key){return tripDashboardCopy[key]['+language+']}\n'+
    html.match(/function esc\(s\).*\n/)[0]+html.slice(html.indexOf('let offerRequest='),html.indexOf('function renderLondonGuides()')),context);
  return {context,root,open:()=>context.loadActivityOffers('activitiesView')};
}

test('cards match locally in five languages, escape content and retain the official parameters',async()=>{
  const offers=await call('A');
  for(let i=0;i<5;i++){
    const calls=[];
    const ui=screen(async(...args)=>{calls.push(JSON.stringify(args));return {data:{offers}}},i);
    await ui.open();
    assert.deepEqual(calls,['["travel-search",{"body":{"action":"activity_offers"}}]']);
    assert.equal(ui.root.hidden,false);
    assert.ok(ui.root.innerHTML.includes(href.replaceAll('&','&amp;')));
    assert.match(ui.root.innerHTML,/rel="sponsored noopener noreferrer" referrerpolicy="no-referrer"/);
    assert.match(ui.root.innerHTML,/&lt;synthetic&gt;/);
    assert.doesNotMatch(ui.root.innerHTML,/undefined|<test>|123|private/);
    ui.context.tripStopRows[0].country_code='YY';
    await ui.open();
    assert.equal(ui.root.innerHTML,'');
  }
});

test('no empty panels, calls outside planning, or late results after account change',async()=>{
  for(const invoke of [async()=>({data:{offers:[]}}),async()=>{throw Error('offline')}]){
    const ui=screen(invoke);
    await ui.open();
    assert.equal(ui.root.hidden,true);
    assert.equal(ui.root.innerHTML,'');
  }
  let calls=0;
  const ui=screen(async()=>{calls++;return {data:{offers:await call('A')}}});
  await ui.context.loadActivityOffers('budgetView');
  assert.equal(calls,0);
  const pending=ui.open();
  ui.context.session.user.id='B';
  await pending;
  assert.equal(ui.root.hidden,true);
});

test('FHDN cannot surface through configuration or injected cards in any language',async()=>{
  const blocked={...product,href:'https://www.fareharbor.com/test?x=a%2Bb&x=c+z'};
  const env={...config,PILOT_FAREHARBOR:settings([blocked])};
  const offers=await call('A',env);
  assert.deepEqual(offers,await call('A'));
  assert.deepEqual(await call('B',env),await call('B'));
  const injected={...blocked,provider:'fareharbor',deeplink:blocked.href};
  for(let i=0;i<5;i++){
    const ui=screen(async()=>({data:{offers:[injected,...offers,...await call('B')]}}),i);
    await ui.open();
    assert.doesNotMatch(ui.root.innerHTML,/fareharbor/i);
    assert.match(ui.root.innerHTML,/Viator/);
    assert.match(ui.root.innerHTML,/Civitatis/);
    assert.equal(ui.context.activityOfferCards([injected],ui.context.tripStopRows),'');
  }
  assert.equal(html.slice(html.indexOf('  affiliateTerms:['),html.indexOf('  ],',html.indexOf('  affiliateTerms:['))).match(/FareHarbor/g)?.length,5);
});

const networkLink='https://links.example.invalid/test?a=1&a=%2B&b=x+y';
const program={brand:'sample',category:'flights',host:'links.example.invalid',
  linkHashes:[createHash('sha256').update(networkLink).digest('hex')]};
const sample={...product,href:networkLink};
function networkCall(programs,service='flights',id='A',items=[sample]){
  const env={SUPABASE_URL:config.SUPABASE_URL,PILOT_TRAVELPAYOUTS_SAMPLE:settings(items),
    PILOT_TRAVELPAYOUTS_SECOND:settings([sample],'B')};
  return pilotOffers('Bearer synthetic',k=>env[k],async url=>{
    if(url!=='https://test.invalid/auth/v1/user')throw Error('external request');
    return Response.json({id});
  },service,programs);
}

test('network is not a brand, reserves direct providers and ignores unreviewed configuration',async()=>{
  assert.equal(travelpayouts.activation,'off');
  assert.deepEqual(await networkCall(undefined),[]);
  const reserved=['viator','civitatis','fareharbor','skyscanner','booking','expedia','kayak','travelpayouts'];
  const candidates=reserved.map(brand=>({...program,brand}));
  assert.deepEqual(commercialPartners(candidates),commercialPartners());
  assert.equal(commercialPartners([program,program]).length,commercialPartners().length+1);
});

test('one beta per brand and service, exact URL approval and commission-neutral order',async()=>{
  const programs=[program,{...program,brand:'second'}];
  assert.deepEqual(await networkCall(programs,'hotels'),[]);
  assert.deepEqual(await networkCall(programs,'flights','C'),[]);
  assert.deepEqual((await networkCall(programs,'flights','B')).map(o=>o.brand),['second']);
  for(const url of [networkLink+'&extra=1',networkLink.replace('%2B','%2b')]){
    assert.deepEqual(await networkCall(programs,'flights','A',[{...sample,href:url}]),[]);
  }
  const sorted=commission=>networkCall(programs,'flights','A',[
    {...sample,commission},{...sample,id:'other',title:'A',commission:100-commission}]);
  const offers=await sorted(0);
  assert.deepEqual(offers,await sorted(100));
  assert.deepEqual(offers.map(o=>o.id),['other','test']);
  assert.ok(offers.every(o=>o.brand==='sample'&&o.network==='travelpayouts'&&o.deeplink===networkLink));
});

test('existing sections stay empty by default and reuse localized cards only for a reviewed brand',async()=>{
  for(const [view,category] of Object.entries({genericFlightsView:'flights',accommodationView:'hotels',
    localTransportView:'mobility',carRentalView:'cars',activitiesView:'activities'})){
    const offers=await networkCall([{...program,category}],category);
    for(let i=0;i<5;i++){
      const calls=[];
      const ui=screen(async(name,{body})=>{calls.push(JSON.stringify(body));return {data:{offers}}},i);
      ui.context.visibleAppView=()=>view;
      await ui.context.loadActivityOffers(view);
      assert.equal(ui.root.hidden,true);
      if(category!=='activities')assert.equal(calls.length,0);
      vm.runInContext(`travelpayoutsBrands.sample={name:'Synthetic',category:'${category}',host:'links.example.invalid'}`,ui.context);
      await ui.context.loadActivityOffers(view);
      assert.equal(ui.root.hidden,false);
      assert.match(ui.root.innerHTML,/Synthetic/);
      assert.ok(ui.root.innerHTML.includes(networkLink.replaceAll('&','&amp;')));
      assert.doesNotMatch(ui.root.innerHTML,/undefined|private/);
      assert.equal(calls.at(-1),JSON.stringify(category==='activities'?{action:'activity_offers'}:{action:'partner_offers',service:category}));
    }
  }
});
