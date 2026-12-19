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
  const context={URL,insightsLanguage:['ca','es','en','fr','it'][language],session:{user:{id:'A'}},trip:{id:'private'},tripStopRows:[{canonical_name:'Test',country_code:'XX'}],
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

test('PE05 reserves four identities and blocks both channels even with a configured beta',async()=>{
  const ids=['discovercars','yesim','saily','holafly'];
  const registry=commercialPartners(ids.map(brand=>({...program,brand})));
  assert.deepEqual(registry,commercialPartners());
  for(const id of ids){
    const partner=registry.find(p=>p.id===id);
    assert.equal(partner.activation,'off');
    assert.equal(partner.host,null);
    assert.equal(partner.category,id==='discovercars'?'cars':'esim');
    let invoked=false;
    const offers=await pilotOffers('Bearer synthetic',()=>settings([sample]),async()=>{invoked=true},partner.category);
    assert.deepEqual(offers,[]);
    const ui=screen(async()=>{invoked=true});
    await ui.context.loadActivityOffers(id==='discovercars'?'carRentalView':'insightsView');
    assert.equal(invoked,false);
    assert.equal(ui.root.hidden,true);
    assert.equal(ui.context.activityOfferCards([{...sample,provider:id,countries:['XX'],deeplink:networkLink}],ui.context.tripStopRows,partner.category),'');
  }
});

test('one multi-country eSIM card, verified fields only, no destination sent',async()=>{
  const programs=[{...program,category:'esim'}];
  const plan={id:'synthetic',title:'Test',countries:['LK','MV'],href:networkLink,campaign:'test',
    price:'unverified',verifiedPlan:{validUntil:'2099-01-01T00:00:00Z',coverage:'Test coverage',
      duration:'7 d',data:'1 GB',compatibility:'<test>',price:'1 EUR',private:'excluded'}};
  const get=item=>networkCall(programs,'esim','A',[item]);
  const offers=await get(plan);
  assert.deepEqual(offers[0].facts,{coverage:'Test coverage',duration:'7 d',data:'1 GB',compatibility:'<test>',price:'1 EUR'});
  assert.deepEqual((await get({...plan,verifiedPlan:{...plan.verifiedPlan,validUntil:'2000-01-01'}}))[0].facts,{});
  assert.deepEqual((await get({...plan,verifiedPlan:null}))[0].facts,{});
  assert.deepEqual(await get({...plan,countries:[]}),[]);
  assert.deepEqual(await networkCall(programs,'esim','B',[plan]),[]);
  for(let i=0;i<5;i++){
    const calls=[];
    const ui=screen(async(name,{body})=>{calls.push(JSON.stringify(body));return {data:{offers}}},i);
    ui.context.visibleAppView=()=>'insightsView';
    vm.runInContext("travelpayoutsBrands.sample={name:'Synthetic',category:'esim',host:'links.example.invalid'}",ui.context);
    ui.context.tripStopRows=['LK','LK','MV','GB'].map(country_code=>({country_code}));
    await ui.context.loadActivityOffers('insightsView');
    assert.deepEqual(calls,['{"action":"partner_offers","service":"esim"}']);
    assert.equal(ui.root.innerHTML.match(/<article/g)?.length,1);
    const names=new Intl.DisplayNames([ui.context.insightsLanguage],{type:'region'});
    assert.ok(ui.root.innerHTML.includes(names.of('LK')+' · '+names.of('MV')));
    assert.match(ui.root.innerHTML,/&lt;test&gt;/);
    assert.match(ui.root.innerHTML,/1 EUR/);
    assert.doesNotMatch(ui.root.innerHTML,/undefined|excluded|unverified/);
    ui.context.tripStopRows=[{country_code:'GB'}];
    await ui.context.loadActivityOffers('insightsView');
    assert.equal(ui.root.hidden,true);
  }
});

test('rental offers require matching city and country and leave manual entry intact',()=>{
  const ui=screen();
  assert.match(html,/id="carRentalBrowse"[\s\S]*?id="carRentalOffers" hidden[\s\S]*?id="carRentalForm"/);
  vm.runInContext("directOfferBrands.discovercars.host='links.example.invalid'",ui.context);
  const card={...sample,provider:'discovercars',deeplink:networkLink};
  const render=(canonical_name,country_code)=>ui.context.activityOfferCards([card],[{canonical_name,country_code}],'cars');
  assert.match(render('Test','XX'),/Discover Cars/);
  assert.equal(render('Other','XX'),'');
  assert.equal(render('Test','YY'),'');
});

test('hotel affiliates stay blocked independently of network, beta and Expedia B2B settings',async()=>{
  const ids=['expedia','agoda','tripcom'];
  const registry=commercialPartners(ids.map(brand=>({...program,brand,category:'hotels'})));
  assert.deepEqual(registry,commercialPartners());
  for(const id of ids){
    const matches=registry.filter(p=>p.id===id);
    assert.equal(matches.length,1);
    const [partner]=matches;
    assert.equal(partner.category,'hotels');
    assert.equal(partner.mode,'affiliate_link');
    assert.equal(partner.activation,'off');
    assert.equal(partner.host,null);
    assert.deepEqual(partner.linkHashes,[]);
  }
  const reads=[];
  const offers=await pilotOffers('Bearer synthetic',key=>{reads.push(key);return settings([sample])},async()=>Response.error(),'hotels');
  assert.deepEqual(offers,[]);
  assert.deepEqual(reads,[]);
  const calls=[];
  const ui=screen(async()=>calls.push('unexpected'));
  await ui.context.loadActivityOffers('accommodationView');
  assert.deepEqual(calls,[]);
  assert.equal(ui.root.hidden,true);
  assert.match(html,/id="accommodationBrowse"[\s\S]*?id="accommodationOffers" hidden[\s\S]*?id="accommodationForm"/);
});

test('each hotel card matches a local destination and omits unverified commercial facts',()=>{
  for(const [provider,name] of Object.entries({expedia:'Expedia',agoda:'Agoda',tripcom:'Trip.com'})){
    const card={...sample,provider,deeplink:networkLink,price:'unverified',rating:'unverified',availability:'unverified',conditions:'unverified'};
    const ui=screen();
    const render=(city,country)=>ui.context.activityOfferCards([card],[{canonical_name:city,country_code:country}],'hotels');
    assert.equal(render('Test','XX'),'');
    vm.runInContext(`directOfferBrands.${provider}.host='links.example.invalid'`,ui.context);
    assert.equal(render('Test','YY'),'');
    assert.equal(render('Other','XX'),'');
    const result=render('Test','XX');
    assert.ok(result.includes(name));
    assert.ok(result.includes(networkLink.replaceAll('&','&amp;')));
    assert.doesNotMatch(result,/unverified/);
    assert.equal(ui.context.activityOfferCards([{...card,provider:'travelpayouts_'+provider,brand:provider,network:'travelpayouts',service:'hotels'}],ui.context.tripStopRows,'hotels'),'');
  }
  assert.equal(html.match(/Expedia, Agoda, Trip\.com/g)?.length,5);
});

test('PE07 keeps one blocked identity per brand and makes no requests',async()=>{
  const ids=['kayak','ferryhopper','omio'];
  const registry=commercialPartners(ids.map(brand=>({...program,brand})));
  assert.deepEqual(registry,commercialPartners());
  for(const id of ids){
    const matches=registry.filter(p=>p.id===id);
    assert.equal(matches.length,1);
    assert.equal(matches[0].host,null);
    assert.equal(matches[0].activation,'off');
    assert.deepEqual(matches[0].linkHashes,[]);
  }
  const calls=[];
  const ui=screen(async()=>calls.push('request'));
  for(const [view,category] of [['genericFlightsView','flights'],['localTransportView','mobility']]){
    assert.deepEqual(await pilotOffers('Bearer synthetic',key=>{calls.push(key);return settings([sample])},async()=>Response.error(),category),[]);
    await ui.context.loadActivityOffers(view);
    assert.equal(ui.root.hidden,true);
  }
  assert.deepEqual(calls,[]);
  assert.equal(html.match(/KAYAK, Ferryhopper, Omio/g)?.length,5);
  for(const form of ['flightForm','localTransportForm'])assert.ok(html.includes('id="'+form+'"'));
});

test('synthetic pilot matches only approved modes and ordered endpoints locally',async()=>{
  const from={canonical_name:'Start',country_code:'YY'},to={canonical_name:'Test',country_code:'XX'};
  for(const [id,mode] of [['ferryhopper','ferry'],['omio','train'],['omio','bus'],['kayak',null]]){
    const partner=commercialPartners().find(p=>p.id===id);
    const original={...partner};
    const service=partner.category;
    const item={...sample,originCity:'Start',originCountry:'YY',transportMode:mode};
    const invoke=product=>pilotOffers('Bearer synthetic',key=>key==='PILOT_'+id.toUpperCase()?settings([product]):config[key],
      async()=>Response.json({id:'A'}),service);
    // Temporary synthetic approval in this test process only.
    try{
      Object.assign(partner,{host:program.host,linkHashes:program.linkHashes});
      if(mode){
        assert.deepEqual(await invoke({...item,transportMode:'other'}),[]);
        assert.deepEqual(await invoke({...item,originCity:''}),[]);
      }
      const offers=await invoke(item);
      assert.equal(offers.length,1);
      const calls=[];
      const ui=screen(async(name,{body})=>{calls.push(JSON.stringify(body));return {data:{offers}}});
      const view=mode?'localTransportView':'genericFlightsView';
      ui.context.visibleAppView=()=>view;
      ui.context.tripStopRows=[from,to];
      vm.runInContext(`directOfferBrands.${id}.host='links.example.invalid'`,ui.context);
      await ui.context.loadActivityOffers(view);
      assert.deepEqual(calls,[JSON.stringify({action:'partner_offers',service})]);
      assert.equal(ui.root.hidden,false);
      assert.ok(ui.root.innerHTML.includes(networkLink.replaceAll('&','&amp;')));
      assert.doesNotMatch(ui.root.innerHTML,/private|commission|123/);
      const render=stops=>ui.context.activityOfferCards(offers,stops,service);
      assert.equal(render([from]),'');
      assert.equal(render([from,{...to,country_code:'ZZ'}]),'');
      if(mode){
        assert.match(ui.root.innerHTML,/Start → Test/);
        assert.equal(render([to,from]),'');
        assert.equal(render([from,{canonical_name:'Other',country_code:'YY'},to]),'');
        assert.equal(render([{...from,country_code:'ZZ'},to]),'');
      }else{
        assert.match(render([to]),/KAYAK/);
        assert.equal(ui.context.activityOfferCards(offers,[to],'hotels'),'');
      }
    }finally{Object.assign(partner,original)}
  }
});

test('PE08 blocks both restaurant brands and network aliases without touching dining',async()=>{
  const ids=['thefork','opentable'];
  const registry=commercialPartners(ids.map(brand=>({...program,brand,category:'restaurants'})));
  assert.deepEqual(registry,commercialPartners());
  const calls=[];
  const ui=screen(async()=>calls.push('request'));
  for(const id of ids){
    const partner=registry.find(p=>p.id===id);
    assert.equal(partner.category,'restaurants');
    assert.equal(partner.activation,'off');
    assert.equal(partner.host,null);
    assert.equal(ui.context.activityOfferCards([{...sample,provider:id,deeplink:networkLink}],ui.context.tripStopRows,'restaurants'),'');
  }
  assert.deepEqual(await pilotOffers('Bearer synthetic',key=>{calls.push(key);return settings([sample])},async()=>Response.error(),'restaurants'),[]);
  await ui.context.loadActivityOffers('tripDiningView');
  assert.equal(ui.root.hidden,true);
  assert.deepEqual(calls,[]);
  assert.match(html,/id="diningFavoriteForm"[\s\S]*?<\/form>[\s\S]*?id="diningOffers" hidden/);
  assert.equal(html.match(/TheFork, OpenTable/g)?.length,5);
});

test('restaurant cards filter locally, deduplicate venues and preserve independent beta access',async()=>{
  const brands=commercialPartners().filter(p=>p.category==='restaurants');
  const originals=brands.map(p=>({...p}));
  const env={...config,PILOT_THEFORK:settings([sample]),PILOT_OPENTABLE:settings([sample],'B')};
  const get=id=>pilotOffers('Bearer synthetic',key=>env[key],async()=>Response.json({id}),'restaurants');
  try{
    for(const partner of brands)Object.assign(partner,{host:program.host,linkHashes:program.linkHashes});
    const a=await get('A'),b=await get('B');
    assert.deepEqual(a.map(o=>o.provider),['thefork']);
    assert.deepEqual(b.map(o=>o.provider),['opentable']);
    assert.deepEqual(await get('C'),[]);
    for(let i=0;i<5;i++){
      const calls=[];
      const ui=screen(async(name,{body})=>{calls.push(JSON.stringify(body));return {data:{offers:[...a,...b]}}},i);
      ui.context.visibleAppView=()=>'tripDiningView';
      vm.runInContext("directOfferBrands.thefork.host=directOfferBrands.opentable.host='links.example.invalid'",ui.context);
      await ui.context.loadActivityOffers('tripDiningView');
      assert.deepEqual(calls,['{"action":"partner_offers","service":"restaurants"}']);
      assert.equal(ui.root.innerHTML.match(/<article/g)?.length,1);
      assert.match(ui.root.innerHTML,/TheFork/);
      assert.match(ui.root.innerHTML,/sponsored noopener noreferrer/);
      assert.doesNotMatch(ui.root.innerHTML,/undefined|synthetic|private|123/);
      assert.match(ui.context.activityOfferCards(b,ui.context.tripStopRows,'restaurants'),/OpenTable/);
      for(const stop of [{canonical_name:'Other',country_code:'XX'},{canonical_name:'Test',country_code:'YY'}]){
        ui.context.tripStopRows=[stop];
        await ui.context.loadActivityOffers('tripDiningView');
        assert.equal(ui.root.hidden,true);
      }
    }
  }finally{brands.forEach((p,i)=>Object.assign(p,originals[i]))}
});

test('PE09 blocks both brands and reserves their identities on Travelpayouts',async()=>{
  const programs=['byfood','autoreserve'].map(brand=>({...program,brand,category:brand==='byfood'?'activities':'restaurants'}));
  const registry=commercialPartners(programs);
  assert.deepEqual(registry,commercialPartners());
  for(const {brand,category} of programs){
    const partner=registry.find(p=>p.id===brand);
    assert.equal(partner.category,category);
    assert.equal(partner.activation,'off');
    assert.equal(partner.host,null);
    assert.deepEqual(partner.linkHashes,[]);
    const offers=await pilotOffers('Bearer synthetic',k=>k==='PILOT_'+brand.toUpperCase()?settings([sample]):undefined,async()=>Response.json({id:'A'}),category);
    assert.deepEqual(offers,[]);
    const ui=screen();
    assert.equal(ui.context.activityOfferCards([{...sample,experienceId:'food',provider:brand,deeplink:networkLink}],ui.context.tripStopRows,category),'');
  }
  assert.equal(html.match(/byFood, AutoReserve/g)?.length,5);
});

test('gastronomy uses independent beta access, local destinations and shared catalog IDs',async()=>{
  for(const [provider,name,category,view] of [['byfood','byFood','activities','activitiesView'],['autoreserve','AutoReserve','restaurants','tripDiningView']]){
    const partner=commercialPartners().find(p=>p.id===provider);
    const original={...partner};
    const get=(id,item)=>pilotOffers('Bearer synthetic',k=>k==='PILOT_'+provider.toUpperCase()?settings([item]):k==='SUPABASE_URL'?config.SUPABASE_URL:undefined,
      async()=>Response.json({id}),category);
    try{
      Object.assign(partner,{host:program.host,linkHashes:program.linkHashes});
      const item={...sample,experienceId:'shared'};
      assert.deepEqual(await get('B',item),[]);
      if(provider==='byfood')assert.deepEqual(await get('A',sample),[]);
      const offers=await get('A',item);
      assert.equal(offers.length,1);
      const calls=[];
      const ui=screen(async(_,args)=>{calls.push(JSON.stringify(args.body));return {data:{offers}}});
      ui.context.visibleAppView=()=>view;
      vm.runInContext(`directOfferBrands.${provider}.host='links.example.invalid';directOfferBrands.thefork.host='links.example.invalid'`,ui.context);
      await ui.context.loadActivityOffers(view);
      assert.deepEqual(calls,[JSON.stringify(provider==='byfood'?{action:'activity_offers'}:{action:'partner_offers',service:'restaurants'})]);
      assert.ok(ui.root.innerHTML.includes(name));
      assert.doesNotMatch(ui.root.innerHTML,/private|123|commission/);
      const other=provider==='byfood'?{...offers[0],id:'different',provider:'viator',deeplink:href}:{...offers[0],provider:'thefork'};
      const cards=ui.context.activityOfferCards([...offers,other],ui.context.tripStopRows,category);
      assert.equal(cards.match(/<article/g)?.length,1);
      ui.context.tripStopRows=[{canonical_name:'Other',country_code:'XX'}];
      await ui.context.loadActivityOffers(view);
      assert.equal(ui.root.hidden,true);
    }finally{Object.assign(partner,original)}
  }
});

test('PE10 reserves nine insurers and stays hidden without approval',async()=>{
  const ids=['intermundial','iati','heymondo','chapka','allianztravel','axaassistance','worldnomads','safetywing','europassistance'];
  const registry=commercialPartners(ids.map(brand=>({...program,brand})).concat({...program,category:'insurance'}));
  assert.deepEqual(registry,commercialPartners());
  const insurers=registry.filter(p=>p.category==='insurance');
  assert.deepEqual(insurers.map(p=>p.id),ids);
  assert.ok(insurers.every(p=>!p.host&&!p.linkHashes.length&&p.activation==='off'));
  assert.deepEqual(await pilotOffers('Bearer synthetic',()=>settings([sample]),async()=>Response.json({id:'A'}),'insurance'),[]);
  let calls=0;
  const ui=screen(async()=>{calls++});
  ui.context.visibleAppView=()=>'insightsView';
  await ui.context.loadActivityOffers('insightsView');
  assert.equal(calls,0);
  assert.equal(ui.root.hidden,true);
  for(const id of ids)assert.equal(vm.runInContext('directOfferBrands.'+id+'.host',ui.context),null);
});

test('insurance referrals are static, selective and informational in five languages',async()=>{
  const partner=commercialPartners().find(p=>p.id==='iati'),original={...partner};
  const get=(id,item)=>pilotOffers('Bearer synthetic',k=>k==='PILOT_IATI'?settings([item,item]):undefined,
    async()=>Response.json({id}),'insurance');
  try{
    Object.assign(partner,{host:program.host,linkHashes:program.linkHashes});
    assert.deepEqual(await get('B',sample),[]);
    assert.deepEqual(await get('A',{...sample,href:networkLink+'&extra=1'}),[]);
    const offers=await get('A',sample);
    assert.deepEqual(offers,[{provider:'iati',id:'iati',deeplink:networkLink}]);
    for(let i=0;i<5;i++){
      const calls=[];
      const ui=screen(async(_,args)=>{calls.push(JSON.stringify(args.body));return {data:{offers:[...offers,{...offers[0],title:'private',description:'private'}]}}},i);
      ui.context.visibleAppView=()=>'insightsView';
      ui.context.tripStopRows=[];
      vm.runInContext("directOfferBrands.iati.host='links.example.invalid'",ui.context);
      await ui.context.loadActivityOffers('insightsView');
      assert.deepEqual(calls,['{"action":"partner_offers","service":"insurance"}']);
      const markup=ui.root.innerHTML;
      assert.equal(markup.match(/<article/g)?.length,1);
      assert.match(markup,/IATI/);
      assert.ok(markup.includes(networkLink.replaceAll('&','&amp;')));
      for(const key of ['insuranceTitle','insuranceLegal','insuranceLink','affiliateLabel'])assert.ok(markup.includes(ui.context.dashboardText(key)));
      assert.doesNotMatch(markup,/private|123|undefined/);
      assert.match(markup,/sponsored noopener noreferrer/);
    }
  }finally{Object.assign(partner,original)}
});
