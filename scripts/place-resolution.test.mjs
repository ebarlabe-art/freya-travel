import test from 'node:test';import assert from 'node:assert/strict';
import {normalizeGeoapify,geoapifyAdapter} from '../supabase/functions/place-resolution/providers/geoapify.mjs';
import {placeConfig} from '../supabase/functions/place-resolution/config.mjs';
import {signCandidate,verifyCandidate,createPlaceHandler} from '../supabase/functions/place-resolution/handler.mjs';
import {inheritPlace,primaryStop,validIana,PlaceClient} from '../domain/place-resolution.mjs';
const raw={name:'Synthetic place',result_type:'city',country_code:'de',lat:48,lon:11,timezone:{name:'Europe/Berlin'},place_id:'synthetic',datasource:{sourcename:'test',attribution:'Synthetic test only'}};
for(const label of ['city','homonym','typo','exonym','airport'])test('factual candidate retained without name heuristics: '+label,()=>{const p=normalizeGeoapify({...raw,name:label,result_type:label==='airport'?'amenity':'city'});assert.equal(p.canonical_name,label);assert.equal(p.timezone,'Europe/Berlin')});
for(const kind of ['region','island','country'])test(kind+' does not inherit centroid timezone',()=>{const p=normalizeGeoapify({...raw,result_type:kind});assert.equal(p.timezone,null);assert.equal(p.timezone_status,'needs_specific_location')});
for(const [name,kind,country,zone] of [
 ['Sri Lanka','country','lk','Asia/Colombo'],
 ['Italy','country','it','Europe/Rome'],
 ['Iceland','country','is','Atlantic/Reykjavik'],
 ['Tuscany','state','it','Europe/Rome'],
 ['Sicily','island','it','Europe/Rome'],
 ['Australia','country','au',null],
 ['Western Australia','state','au',null],
 ['North America','continent','ca',null],
]){
 test('trip destination preserves '+name+' and only assigns an evidenced timezone',()=>{
  const place=normalizeGeoapify({...raw,name,result_type:kind,country_code:country},true);
  assert.equal(place.canonical_name,name);
  assert.equal(place.timezone,zone);
  assert.equal(place.timezone_status,zone?'verified':'needs_specific_location');
  assert.equal(place.coordinate_role,'representative_point');
 });
}
test('natural island is identified even by a generic provider result type',()=>{
 const island=normalizeGeoapify({...raw,result_type:'unknown',category:'natural.island',country_code:'it',timezone:null},true);
 assert.equal(island.kind,'island');assert.equal(island.timezone,'Europe/Rome');
 assert.equal(normalizeGeoapify({...raw,result_type:'island',country_code:null},true).timezone,null);
 const peak=normalizeGeoapify({...raw,result_type:'amenity',category:'natural.peak'});
 assert.equal(peak.coordinate_role,'exact_location');
 assert.equal(peak.timezone,null);
});
test('trip destination search keeps its cache and time zone evidence separate from general lookup',async()=>{
 const adapter=geoapifyAdapter({key:'fixture',config:placeConfig(),fetcher:async url=>{
  assert.equal(url.searchParams.get('lang'),'it');
  return Response.json({results:[{...raw,result_type:'country',country_code:'it'}]});
 }});
 const queries=[];
 const handler=createPlaceHandler({tokenSecret:'synthetic',authenticate:async()=> 'owner',adapter,
  rpc:async(name,args)=>{
   if(name==='claim_place_query_v1'){
    queries.push(args.p_query);return {query_hash:'h',token:'t'};
   }
  }});
 const search=async purpose=>{
  const response=await handler(new Request('https://test',{method:'POST',
   body:JSON.stringify({action:'search',text:'Italy',language:'it',purpose})}));
  return response.json();
 };
 assert.equal((await search()).candidates[0].place.timezone,null);
 assert.equal((await search('trip_destination')).candidates[0].place.timezone,'Europe/Rome');
 assert.deepEqual(queries[1],{...queries[0],purpose:'trip_destination'});
 assert.equal((await search('unsupported')).error,'invalid_request');
 assert.equal(queries.length,2);
});
test('missing/invalid timezone never uses device or model',()=>{for(const timezone of [null,{name:'UTC+1'},{name:'fiction'}])assert.equal(normalizeGeoapify({...raw,timezone}).timezone_status,'unavailable');assert.equal(validIana('UTC+1'),false)});
test('same base inherits timezone without hotel coordinates; own activity and transport independent',()=>{const base=normalizeGeoapify(raw),own=normalizeGeoapify({...raw,result_type:'building',timezone:{name:'Europe/Helsinki'}});assert.deepEqual(inheritPlace({base,kind:'accommodation'}),{timezone:'Europe/Berlin',latitude:null,longitude:null,inherited:true});assert.equal(inheritPlace({own,base,kind:'activity'}).timezone,'Europe/Helsinki');assert.deepEqual(inheritPlace({from:base,to:own,kind:'transport'}),{origin:'Europe/Berlin',destination:'Europe/Helsinki'});assert.equal(inheritPlace({base,kind:'itinerary'}).timezone,'Europe/Berlin')});
test('DST uses IANA date rules and principal stop is first overnight',()=>{assert.notEqual(new Intl.DateTimeFormat('en',{timeZone:'Europe/Berlin',timeZoneName:'shortOffset'}).format(new Date('2026-01-01')),new Intl.DateTimeFormat('en',{timeZone:'Europe/Berlin',timeZoneName:'shortOffset'}).format(new Date('2026-07-01')));assert.equal(primaryStop({route:{stops:[{id:'transit',nights:null},{id:'base',nights:2}]}}),'base')});
for(const [status,error] of [[429,'rate_limited'],[503,'provider_unavailable']])test('provider '+status,async()=>{await assert.rejects(geoapifyAdapter({key:'synthetic',config:placeConfig(),fetcher:async()=>new Response('',{status})}).search({text:'query',language:'ca'}),new RegExp(error))});
for(const body of ['broken','{}','{"results":[{}]}'])test('invalid/incomplete response '+body,async()=>{await assert.rejects(geoapifyAdapter({key:'synthetic',config:placeConfig(),fetcher:async()=>new Response(body)}).search({text:'query',language:'ca'}),/invalid_response/)});
test('timeout is normalized without leaking URL/key; no retry',async()=>{let calls=0;await assert.rejects(geoapifyAdapter({key:'synthetic',config:placeConfig(),fetcher:async()=>{calls++;throw Error('secret URL')}}).search({text:'x',language:'ca'}),/provider_unavailable/);assert.equal(calls,1)});
test('candidate token rejects manipulation, expiry and other owner',async()=>{const t=await signCandidate({owner:'a',expires:200},'synthetic-secret');assert.equal((await verifyCandidate(t,'a','synthetic-secret',100)).owner,'a');for(const [value,owner,time]of [[t,'b',100],[t,'a',201],[{...t,payload:{...t.payload,index:2}},'a',100]])await assert.rejects(verifyCandidate(value,owner,'synthetic-secret',time));});
test('handler cache hit/miss and no-match cache; normalized input only',async()=>{let queries=0,provider=0,saved;const config=placeConfig();const handler=createPlaceHandler({config,tokenSecret:'synthetic',authenticate:async()=> 'owner',adapter:{search:async input=>{provider++;assert.deepEqual(Object.keys(input).sort(),['language','text']);return []}},rpc:async(name,args)=>{if(name==='claim_place_query_v1'){queries++;return queries===1?{token:'t',query_hash:'h'}:{token:'t',query_hash:'h',cached:true,results:[]}}saved=args;}});for(let i=0;i<2;i++){const r=await handler(new Request('https://test',{method:'POST',body:JSON.stringify({action:'search',text:'x',notes:'not forwarded'})}));assert.equal((await r.json()).error,'no_match')}assert.equal(provider,1);assert.equal(saved.p_seconds,300)});
test('unauthenticated caller never consumes provider quota',async()=>{const handler=createPlaceHandler({authenticate:async()=>null,rpc:()=>{throw Error('should not call')}});assert.equal((await handler(new Request('https://test',{method:'POST'}))).status,401)});

test('client transport error carries normalized code for offline UX',async()=>{const client=new PlaceClient({functions:{invoke:async()=>({error:{message:'offline'}})}});await assert.rejects(client.searchPlaces({text:'test'}),error=>error.code==='provider_unavailable'&&error.message==='provider_unavailable')});

test('v27 cache upgrade keeps legacy candidates intact and fetches locality once',async()=>{
 const query={text:'Synthetic place',language:'ca'},old=normalizeGeoapify(raw);
 delete old.locality;
 const oldKey=JSON.stringify(query),cache=new Map([[oldKey,[old]]]);let provider=0,claims=0;
 const resolved=normalizeGeoapify({...raw,result_type:'amenity',city:'Bologna',country_code:'it'});
 const handler=createPlaceHandler({tokenSecret:'synthetic',authenticate:async()=> 'owner',
  adapter:{search:async input=>{provider++;assert.deepEqual(input,query);return [resolved]}},
  rpc:async(name,args)=>{
   if(name==='claim_place_query_v1'){
    claims++;const key=JSON.stringify(args.p_query);
    return cache.has(key)?{cached:true,results:cache.get(key),token:'t',query_hash:key}:{token:'t',query_hash:key};
   }
   if(name==='finish_place_query_v1'){cache.set(args.p_hash,args.p_results);return {}}
   throw Error('unexpected RPC');
  }});
 for(let i=0;i<2;i++){
  const response=await handler(new Request('https://test',{method:'POST',body:JSON.stringify({action:'search',...query})}));
  assert.equal(response.status,200);assert.equal((await response.json()).candidates[0].place.locality,'Bologna');
 }
 assert.equal(provider,1);assert.equal(claims,2);assert.equal(cache.size,2);
 assert.deepEqual(cache.get(oldKey),[old]);assert.equal(Object.hasOwn(old,'locality'),false);
});

test('Maps links are expanded only within Google Maps and verified against exact Geoapify pins',async()=>{
 const {geoapifyAdapter}=await import('../supabase/functions/place-resolution/providers/geoapify.mjs');
 const calls=[];
 let redirect='https://www.google.com/maps/place/Museum/@1,2,15z/data=!3d50.83!4d4.37';
 const result={name:'Museum',city:'Bruxelles',country_code:'be',place_id:'candidate',result_type:'amenity',
  lat:50.83002,lon:4.37001,datasource:{sourcename:'fixture',attribution:'Synthetic'}};
 const adapter=geoapifyAdapter({key:'fixture',config:{maxResults:5,timeoutMs:1000},
  mapFetcher:async(url,options)=>{calls.push([url.hostname,options.redirect]);return new Response(null,{status:302,headers:{location:redirect}})},
  fetcher:async url=>{calls.push([url.pathname,url.searchParams.get('text')]);return Response.json({results:[result,{...result,place_id:'far',lat:51}]})}
 });
 const short='https://maps.app.goo.gl/AbCdE';
 const input={text:short,language:'ca',country_code:'BE'};
 const [verified]=await adapter.search(input);
 assert.equal(verified?.map_reference,short);
 assert.deepEqual(calls,[['maps.app.goo.gl','manual'],['/v1/geocode/search','Museum']]);
 redirect='https://unrelated.example/maps/place/Museum';
 calls.length=0;
 assert.deepEqual(await adapter.search(input),[]);
 assert.deepEqual(calls,[['maps.app.goo.gl','manual']]);
 calls.length=0;
 const pin='https://www.google.com/maps/search/?api=1&query=50.83%2C4.37';
 assert.equal((await adapter.search({...input,text:pin}))[0]?.map_reference,pin);
 assert.deepEqual(calls,[['/v1/geocode/reverse',null]]);
 calls.length=0;
 assert.deepEqual(await adapter.search({...input,text:'https://www.google.com/maps/@50.83,4.37,15z'}),[]);
 assert.deepEqual(calls,[]);
});
