import test from 'node:test';import assert from 'node:assert/strict';
import {culturalPlaces,guidePlaceKey,sourceMatchesPlace,emptyCulturalGuide,validateCulturalGuide,guideProposal,culturalNarration,culturalTravelBookSnapshot} from '../domain/cultural-guide.mjs';
import {createCulturalGuideHandler} from '../supabase/functions/cultural-guide/handler.mjs';
import {readCulturalArticle,searchCulturalArticles} from '../supabase/functions/cultural-guide/provider.mjs';
import {bolognaPlaces,cultureId,cultureRow,culturalArticle,proposedSections,storedGuide} from './fixtures/cultural-guide.mjs';
for(const [i,place]of bolognaPlaces.entries())test(place.canonical_name+' keeps its own guide even beside other Bologna monuments',()=>{
 const row=cultureRow(place,i),article=culturalArticle(place,i);assert.equal(culturalPlaces(row)[0].provider_place_id,place.provider_place_id);
 for(const other of bolognaPlaces)assert.equal(sourceMatchesPlace(place,culturalArticle(other)),other===place);
 const doc=guideProposal(place,article,proposedSections(article));assert.equal(doc.place_key,guidePlaceKey(place));assert.equal(doc.language,'ca');assert.equal(doc.sections.history.origin,'proposal');
 assert.match(culturalNarration(doc),/Suggeriments de visita/);assert.equal(culturalTravelBookSnapshot(storedGuide(place,doc)).source_id,cultureId(70));
});
test('stale identities never auto-link, but a persisted provider choice is authoritative',()=>{
 const row=cultureRow(bolognaPlaces[4]);row.location_points.points[0].place=bolognaPlaces[3];assert.deepEqual(culturalPlaces(row).map(guidePlaceKey),[guidePlaceKey(bolognaPlaces[3])]);
 row.title='Changed';assert.equal(culturalPlaces(row).length,0);
 assert.equal(culturalPlaces({title:'Fontana del Nettuno'}).length,0);
 assert.equal(sourceMatchesPlace(bolognaPlaces[0],{...culturalArticle(bolognaPlaces[0]),latitude:40}),false);
});
test('forged citations, unsupported fact provenance and nonpublic/private URLs rejected; manual edits stay unverified',()=>{
 const place=bolognaPlaces[0],article=culturalArticle(place),doc=guideProposal(place,article,proposedSections(article));
 for(const mutate of [d=>d.sections.history.evidence[0].quote='Invented fact',d=>d.sources[0].url='https://private.invalid/reservation',d=>d.sections.history.origin='verified',d=>d.sections.history.origin='source',d=>d.reservation='SECRET',d=>d.sources[0].document_id='SECRET']){
  const altered=structuredClone(doc);mutate(altered);if(altered.sections.history.origin==='source')altered.sections.history.text='Invented history';assert.throws(()=>validateCulturalGuide(altered,doc.place_key));
 }
 const blank=emptyCulturalGuide(place);blank.sections.history.text='User text';assert.equal(validateCulturalGuide(blank,blank.place_key).sections.history.origin,'user');
});
const request=data=>new Request('http://synthetic',{method:'POST',headers:{authorization:'Bearer synthetic'},body:JSON.stringify(data)});
function setup(options={}){
 const calls=[],place=bolognaPlaces[4],article=culturalArticle(place),row={...cultureRow(place),notes:'PRIVATE NOTE',booking_reference:'PRIVATE RESERVATION',document_id:'PRIVATE DOC'};
 const handler=createCulturalGuideHandler({authenticate:async()=>cultureId(9),readItem:async()=>row,search:async p=>{calls.push({search:p});return [article]},readArticle:async()=>article,generate:async payload=>{calls.push({generate:payload});return proposedSections(article)},...options});
 const data={action:'propose',trip_id:cultureId(1),source_type:'manual',source_id:row.id,place_key:guidePlaceKey(place),language:'it',pageid:article.pageid};return {handler,calls,data};
}
test('provider receives only public source; requests cannot carry personal documents or trip notes',async()=>{
 const {handler,calls,data}=setup();assert.equal((await handler(request(data))).status,200);
 assert.deepEqual(Object.keys(calls[0].generate).sort(),['place_name','source_language','source_text','source_title']);assert.doesNotMatch(JSON.stringify(calls),/PRIVATE|trip_id|booking|document_id/);
 assert.equal((await handler(request({...data,documents:['PRIVATE']}))).status,400);assert.equal(calls.length,1);
});
test('auth, membership, source changes, wrong monument and wrong methods stop before generation',async()=>{
 for(const options of [{authenticate:async()=>null},{readItem:async()=>null},{readItem:async()=>cultureRow(bolognaPlaces[3])},{readArticle:async()=>culturalArticle(bolognaPlaces[3])}]){
  const {handler,calls,data}=setup(options);assert.ok((await handler(request(data))).status>=400);assert.equal(calls.length,0);
 }
 const {handler}=setup();assert.equal((await handler(new Request('http://synthetic'))).status,405);
});
test('public adapter fixes hosts, respects aliases and pins revisions without forwarding auth',async()=>{
 const urls=[],place=bolognaPlaces[4];const fake=async(url,opts)=>{urls.push([String(url),opts]);if(String(url).includes('wikidata'))return Response.json({entities:{Q100:{labels:{it:{value:place.canonical_name}},aliases:{},claims:{}}}});return Response.json({query:{pages:[{pageid:100,title:'Teatre anatòmic',extract:'Synthetic source',pageprops:{wikibase_item:'Q100'},coordinates:[{lat:place.latitude,lon:place.longitude}],revisions:[{revid:500}]}]}})};
 const article=await readCulturalArticle('ca',100,fake);assert.equal(sourceMatchesPlace(place,article),true);assert.equal(article.revision,500);assert.ok(urls.every(([url])=>['ca.wikipedia.org','www.wikidata.org'].includes(new URL(url).host)));assert.doesNotMatch(JSON.stringify(urls),/Bearer|PRIVATE/);
 await assert.rejects(readCulturalArticle('http://private',1,fake));
 let searchUrl;await searchCulturalArticles(place,'it',async url=>{searchUrl=String(url);return Response.json({query:{search:[]}})});assert.equal(new URL(searchUrl).host,'it.wikipedia.org');
});

 test('compound Archiginnasio and Teatro Anatomico visits retain two distinct place identities',()=>{
  const row=cultureRow(bolognaPlaces[3]);
  row.location_points.points.push({id:'point-1',query:bolognaPlaces[4].canonical_name,status:'resolved',place:bolognaPlaces[4]});
  assert.deepEqual(culturalPlaces(row).map(guidePlaceKey),[guidePlaceKey(bolognaPlaces[3]),guidePlaceKey(bolognaPlaces[4])]);
 });

test('automatic preparation chooses the only exact public identity, ignoring nearby search results',async()=>{
 const {handler,data,calls}=setup({search:async()=>[culturalArticle(bolognaPlaces[0],0),culturalArticle(bolognaPlaces[4],4)],readArticle:async(_,id)=>culturalArticle(bolognaPlaces[id===104?4:0],id===104?4:0)});
 const response=await handler(request({...data,action:'prepare'}));assert.equal(response.status,200);assert.equal((await response.json()).document.place_key,data.place_key);assert.equal(calls.length,1);
});
test('automatic ambiguity requires confirmation before the model; wrong identity never generates',async()=>{
 for(const ambiguous of [true,false]){
  const article=culturalArticle(bolognaPlaces[4]);
  const {handler,data,calls}=setup({search:async()=>ambiguous?[article,{...article,pageid:101}]:[culturalArticle(bolognaPlaces[3])],readArticle:async(_,id)=>ambiguous?{...article,pageid:id}:culturalArticle(bolognaPlaces[3])});
  const response=await handler(request({...data,action:'prepare'})),body=await response.json();assert.equal(calls.length,0);
  if(ambiguous){assert.equal(response.status,200);assert.equal(body.confirmation_required,true);assert.equal(body.candidates.length,2)}else{assert.equal(response.status,422);assert.equal(body.error,'source_not_found')}
 }
});
test('automatic preparation falls back to Italian and never falls back after a source timeout',async()=>{
 const article=culturalArticle(bolognaPlaces[4]),languages=[];
 const {handler,data}=setup({search:async(_,lang)=>{languages.push(lang);return lang==='ca'?[]:[article]}});
 assert.equal((await handler(request({...data,action:'prepare',language:'ca'}))).status,200);assert.deepEqual(languages,['ca','it']);
 const events=[];const timed=setup({readArticle:async()=>{throw new DOMException('private upstream contents','TimeoutError')},diagnose:e=>events.push(e)});
 const response=await timed.handler(request({...timed.data,action:'prepare'})),body=await response.json();assert.equal(response.status,503);assert.equal(body.error,'source_timeout');assert.equal(body.stage,'read_source');assert.match(body.request_id,/^[a-f0-9-]{36}$/);assert.doesNotMatch(JSON.stringify(events),/private|Bearer|place_key|trip_id/);
});
test('regression #226: a French town can use its French Wikipedia article when Catalan has no source',async()=>{
 const place={...bolognaPlaces[0],canonical_name:'Saint-Bertrand-de-Comminges',provider_place_id:'fr-saint-bertrand',country_code:'FR',locality:'Saint-Bertrand-de-Comminges',kind:'city',coordinate_role:'representative_point'};
 const row=cultureRow(place),article={...culturalArticle(place,72),language:'fr'},languages=[];
 const handler=createCulturalGuideHandler({authenticate:async()=>cultureId(9),readItem:async()=>row,
  search:async(_place,language)=>{languages.push(language);return language==='fr'?[article]:[]},
  readArticle:async()=>article,generate:async payload=>proposedSections({title:payload.source_title,extract:payload.source_text})});
 const data={action:'prepare',trip_id:cultureId(1),source_type:'manual',source_id:row.id,place_key:guidePlaceKey(place),language:'ca'};
 const response=await handler(request(data)),body=await response.json();
 assert.equal(response.status,200,JSON.stringify(body));
 assert.deepEqual(languages,['ca','fr']);
 assert.equal(body.document.sources[0].url.startsWith('https://fr.wikipedia.org/'),true);
 assert.equal(validateCulturalGuide(body.document,data.place_key).language,'ca');
});
test('generation and citation failures return safe stage and correlation instead of a blank guide',async()=>{
 for(const options of [{generate:async()=>{throw Error('invalid_response')}},{generate:async()=>({})}]){
  const {handler,data}=setup(options);const response=await handler(request(data)),body=await response.json();assert.equal(response.status,503);assert.equal(body.error,'invalid_response');assert.ok(['generate','validate'].includes(body.stage));
 }
});

test('Wikimedia requests identify Freya Travel and preserve upstream HTTP status without leaking response bodies',async()=>{
 const place=bolognaPlaces[4];
 const calls=[];
 const fetcher=async (url,options)=>{
  calls.push({host:url.hostname,agent:options.headers['User-Agent']});
  return {ok:false,status:403};
 };
 await assert.rejects(searchCulturalArticles(place,'it',fetcher),error=>{
  assert.equal(error.message,'source_unavailable');
  assert.equal(error.providerStatus,403);
  assert.doesNotMatch(JSON.stringify(error),/PRIVATE/);
  return true;
 });
 assert.equal(calls.length,1);
 assert.equal(calls[0].host,'it.wikipedia.org');
 assert.ok(calls[0].agent.includes('https://github.com/ebarlabe-art/freya-travel'));
 await assert.rejects(searchCulturalArticles(place,'it',async()=>({ok:false,status:429})),error=>error.message==='rate_limited'&&error.providerStatus===429);
});

test('a rejected quotation does not leak content or invalidate independently supported sections',async()=>{
 const article=culturalArticle(bolognaPlaces[4]),events=[];
 const {handler,data}=setup({diagnose:e=>events.push(e),generate:async()=>{
  const sections=proposedSections(article);
  sections.history.quote='a made-up citation PRIVATE_DO_NOT_LOG';
  return sections;
 }});
 const response=await handler(request(data)),body=await response.json();
 assert.equal(response.status,200);
 assert.equal(body.document.sections.history.text,'');
 assert.ok(body.document.sections.context.text);
 assert.deepEqual(events,[]);
 assert.doesNotMatch(JSON.stringify(body),/PRIVATE_DO_NOT_LOG|trip_id|Bearer/);
});

test('one inaccurate model quote drops only its section, preserving verified evidence',()=>{
 const place=bolognaPlaces[4],article=culturalArticle(place),sections=proposedSections(article);
 sections.history.quote='not a literal source quote';
 const doc=guideProposal(place,article,sections);
 assert.equal(doc.sections.history.text,'');
 assert.deepEqual(doc.sections.history.evidence,[]);
 assert.ok(doc.sections.context.text);
 assert.ok(doc.sections.context.evidence[0].quote);
 assert.doesNotThrow(()=>validateCulturalGuide(doc,guidePlaceKey(place)));
});
test('all inaccurate model quotes fail closed instead of creating an ungrounded guide',()=>{
 const place=bolognaPlaces[4],article=culturalArticle(place),sections=proposedSections(article);
 for(const section of Object.values(sections))section.quote='invented quote';
 assert.throws(()=>guideProposal(place,article,sections),/sense cites verificables/);
});

// Regression: keep citation checks strict while allowing supported sections.

test('new Vall d Aran trip uses the universal cultural guide identity contract',()=>{
 const aran={...bolognaPlaces[0],canonical_name:'Esglesia de Sant Miquèu',provider_place_id:'synthetic-aran-les-1',country_code:'ES',locality:'Vielha',latitude:42.701,longitude:0.795,kind:'building',coordinate_role:'exact_location'};
 const newTrip=cultureId(3),row=cultureRow(aran,44,newTrip);
 const places=culturalPlaces(row);
 assert.equal(places.length,1,'a new trip must expose its verified place');
 assert.equal(places[0].canonical_name,aran.canonical_name);
 assert.equal(guidePlaceKey(places[0]),'geoapify:synthetic-aran-les-1');
 const article={...culturalArticle(aran,44),language:'en'};
 assert.equal(sourceMatchesPlace(places[0],article),true);
 const guide=guideProposal(places[0],article,proposedSections(article));
 assert.equal(guide.place_key,guidePlaceKey(places[0]));
 assert.equal(validateCulturalGuide(guide,guide.place_key).language,'ca');
 const noLocation={...row,location_points:null,resolved_location:null};
 assert.deepEqual(culturalPlaces(noLocation),[],'an imported name alone must not silently become a verified place');
 const mismatched={...row,location_points:structuredClone(row.location_points)};
 mismatched.location_points.points[0].query='Un altre monument';
 assert.deepEqual(culturalPlaces(mismatched).map(guidePlaceKey),[guidePlaceKey(aran)],'a saved provider identity remains valid when its search alias differs');
});

// A real-world name is not itself a provider-verified identity. These Aran examples
// must remain visible to the place-resolution workflow without fabricating guide keys.
test('Aran named visits remain identifiable for resolution, but require a verified provider identity for guides',async()=>{
 const {extractActivityPoints}=await import('../domain/itinerary-place-points.mjs');
 for(const title of ['Saint-Bertrand-de-Comminges','Luchon','Bosc de Carlac','Passeig pel bosc de Carlac','Caminada pel bosc de Carlac']){
  const row={title};const points=extractActivityPoints(row);
  assert.equal(points.length,1,title+' should be offered for geocoding');
  assert.ok(points[0].query.length>0);
  if(title.toLowerCase().includes('passeig')||title.toLowerCase().includes('caminada'))assert.equal(points[0].query.toLowerCase(),'bosc de carlac');
  assert.equal(culturalPlaces(row).length,0,'A name alone must not forge a verified place');
 }
});

test('a verified legacy location still opens its guide when imported ordered points are pending',()=>{
 const place=bolognaPlaces[0],row=cultureRow(place,88);
 row.location_points.points=[{id:'point-0',query:place.canonical_name,status:'pending',place:null}];
 row.resolved_location={title:row.title,address:row.address??null,city:row.city??null,location_name:row.location_name??null,place};
 assert.deepEqual(culturalPlaces(row).map(guidePlaceKey),[guidePlaceKey(place)]);
 const stale={...row,title:'A different monument'};
 assert.deepEqual(culturalPlaces(stale),[],'changed activity must not inherit old identity');
 const selected={...row,resolved_location:{...row.resolved_location,place:bolognaPlaces[1]}};
 assert.deepEqual(culturalPlaces(selected).map(guidePlaceKey),[guidePlaceKey(bolognaPlaces[1])],'the persisted selected identity wins over the activity prose');
});


test('regression #226: a confirmed town opens its cultural guide for lunch, even when the title is not the town name',()=>{
 const town={...bolognaPlaces[0],canonical_name:'Saint-Bertrand-de-Comminges',provider_place_id:'synthetic-saint-bertrand-town',country_code:'FR',locality:'Saint-Bertrand-de-Comminges',kind:'city',coordinate_role:'representative_point'};
 const row={title:'Dinar a Sant Bertrand du Conninges a Chez Simone',city:'Arties',address:null,location_name:null,venue_name:null,location_points:null};
 row.resolved_location={title:row.title,city:row.city,address:row.address,location_name:null,place:town};
 assert.deepEqual(culturalPlaces(row).map(guidePlaceKey),[guidePlaceKey(town)],'confirmed town is a valid guide subject, not just a monument');
 const stale={...row,title:'Una altra activitat'};
 assert.deepEqual(culturalPlaces(stale),[],'an old location must not attach to an edited activity with a changed fingerprint');
 const forest={...town,canonical_name:'Bòsc de Carlac',provider_place_id:'synthetic-carlac',country_code:'ES',locality:'Bausen',kind:'natural.forest'};
 const walk={...row,title:'Passeig pel bosc de Carlac',resolved_location:null};
 walk.resolved_location={title:walk.title,city:walk.city,address:walk.address,location_name:null,place:forest};
 assert.deepEqual(culturalPlaces(walk).map(guidePlaceKey),[guidePlaceKey(forest)],'natural areas are valid guide subjects');
});

test('Aran forest extracted from imported compound prose and verified legacy walks opens its own guide',async()=>{
 const {extractActivityPoints,pointSnapshot,chooseAutomaticPoint}=await import('../domain/itinerary-place-points.mjs');
 const forest={...bolognaPlaces[0],canonical_name:'Bòsc de Carlac',provider_place_id:'synthetic-carlac',country_code:'ES',locality:'Bausen',kind:'natural.forest',coordinate_role:'representative_point'};
 const compound={title:'Bausen i excursió al Bòsc de Carlac.'};
 assert.equal(extractActivityPoints(compound)[0].query,'Bòsc de Carlac');
 const row={title:'Passeig pel bosc de Carlac',city:null,location_name:null,address:null};
 row.resolved_location={...row,place:forest};
 assert.equal(culturalPlaces(row)[0].provider_place_id,forest.provider_place_id);
 row.location_points=pointSnapshot(row,[{id:'point-0',query:'bosc de Carlac',place:forest}]);
 assert.equal(culturalPlaces(row)[0].provider_place_id,forest.provider_place_id);
 assert.equal(chooseAutomaticPoint('Bosc de Carlac',[forest],{canonical_name:'Arties',country_code:'ES'}),null,'base town cannot authorize another locality');
 const wrong={...forest,canonical_name:'Bòsc de Varicauba'};
 assert.deepEqual(culturalPlaces({...row,location_points:pointSnapshot(row,[{id:'point-0',query:'bosc de Carlac',place:wrong}]),resolved_location:null}).map(guidePlaceKey),[guidePlaceKey(wrong)],'the stored provider identity, not a stale search string, determines the guide');
});

import {ActivityPointQueue,extractActivityPoints,pointSnapshot,resolveGuidePoints} from '../domain/itinerary-place-points.mjs';
import {extractItineraryProposalFromText} from '../domain/import-itinerary-text-extractor.mjs';

test('GC-01.1 translated PDF and old pending visits yield separate guide proposals with verified public evidence',async()=>{
 const context={canonical_name:'Riga',country_code:'LV',time_zone:'Europe/Riga'};
 const cases=[
  ['Mercat Central (Rīgas Centrāltirgus).',['Mercat Central'],['Rīgas Centrāltirgus']],
  ['Exterior de la Casa dels Caps Negres i plaça de l’Ajuntament.',['plaça de l’Ajuntament'],['Melngalvju nams','Rātslaukums']],
  ['Catedral de Riga',['Catedral de Riga'],['Rīgas Doms']]
 ];
 const queue=new ActivityPointQueue(async(text,country)=>{
  assert.equal(country,'LV');
  const name=text.split(',')[0];
  const canonical_name=name==='Town Hall Square'?'Rātslaukums':name;
  if(!cases.some(c=>c[2].includes(canonical_name)))return [];
  return [{...bolognaPlaces[0],country_code:'LV',locality:'Rīga',canonical_name,provider_place_id:'fixture-'+canonical_name,
   latitude:57,longitude:24,coordinate_role:name==='Town Hall Square'?'representative_point':'exact_location',kind:name==='Town Hall Square'?'square':'amenity'}];
 });
 for(const [title,previous,names] of cases){
  const pdf=extractItineraryProposalFromText('27/12/2026\n10:00 '+title).candidates[0];
  const old={title};
  old.location_points=pointSnapshot(old,previous.map((query,i)=>({query,id:'point-'+i})));
  for(const row of [old,{title,location_name:pdf.fields.location_name?.value}]){
   const snapshot=await resolveGuidePoints(row,context,queue,()=>true);
   assert.ok(snapshot,title);
   const visit={...row,location_points:snapshot};
   const places=culturalPlaces(visit);
   assert.deepEqual(places.map(p=>p.canonical_name),names);
   for(const place of places){
    const article=culturalArticle(place);
    const {handler,data}=setup({readItem:async()=>visit,search:async()=>[article],
     readArticle:async(lang,id,fetcher,country)=>{assert.equal(country,'LV');return article},
     generate:async()=>proposedSections(article)});
    const result=await handler(request({...data,action:'prepare',place_key:guidePlaceKey(place)}));
    assert.equal(result.status,200);
    const {document}=await result.json();
    assert.equal(document.place_key,guidePlaceKey(place));
    assert.ok(document.sections.history.text.includes(place.canonical_name));
   }
  }
 }
});
test('GC-01.1 translated article retains local names and distance verification',async()=>{
 const fake=async url=>{
  if(url.hostname==='www.wikidata.org'){
   const languages=url.searchParams.get('languages').split('|');
   assert.ok(languages.includes('es')&&languages.includes('de'));
   return Response.json({entities:{Q100:{labels:{de:{value:'Rathausplatz'}}}}});
  }
  return Response.json({query:{pages:[{pageid:100,title:'Town Hall Square',extract:'Synthetic',pageprops:{wikibase_item:'Q100'},coordinates:[{lat:48,lon:16}],revisions:[{revid:500}]}]}});
 };
 const article=await readCulturalArticle('en',100,fake,'AT');
 const place={...bolognaPlaces[0],country_code:'AT',canonical_name:'Rathausplatz',latitude:48,longitude:16};
 assert.equal(sourceMatchesPlace(place,article),true);
 assert.equal(sourceMatchesPlace({...place,latitude:49},article),false);
});

test('GC-02 independent reading checks city, country and identity without requiring coordinates or generating text',async()=>{
 const row={title:'Baker Street',city:'London'};
 const article={pageid:123,revision:42,title:'Baker Street',names:['Baker Street'],extract:'Baker Street is in London, United Kingdom.'};
 let results=[article],count=0;
 const {handler,data}=setup({readItem:async()=>row,search:async p=>{count++;assert.equal(p.contextCity,'London');return results},readArticle:async(_,id)=>results.find(a=>a.pageid===id),generate:()=>assert.fail()});
 const args={...data,action:'identify',place_key:'point-0',city:'London',country:'GB',language:'en'};
 const read=async()=>await (await handler(request(args))).json();
 assert.equal((await read()).reading.excerpt,article.extract);
 results=[article,{...article,pageid:124}];
 assert.equal((await read()).reading,null);
 results=[{...article,extract:'Baker Street in Manchester, United Kingdom.'}];
 assert.equal((await read()).reading,null);
 results=[{...article,names:['Baker Square']}];
 assert.equal((await read()).reading,null);
 assert.equal((await handler(request({...args,city:'Berlin'}))).status,400);
 assert.equal((await handler(request({...args,place_key:'private note'}))).status,400);
 assert.equal(count,4);
});

test('GC-02.1 independent public readings for a themed walk without map points',async()=>{
 const row={title:'Barri modernista: Alberta iela i Elizabetes iela.',time_zone:'Europe/Riga'};
 const names=['Alberta iela','Elizabetes iela'];
 const {handler,data}=setup({readItem:async()=>row,search:async p=>[{pageid:names.indexOf(p.canonical_name)+1}],
  readArticle:async(_,id)=>({pageid:id,revision:10,title:names[id-1],names:[names[id-1]],
   extract:names[id-1]+' in Riga, Latvia.\n'+'Details. '.repeat(120)+'\nHistory\nHistorical context.\nArchitecture\nBuilding styles.'})});
 for(const [i,name] of names.entries()){
  const {reading}=await (await handler(request({...data,action:'identify',place_key:'point-'+i,city:'Riga',country:'LV',language:'en'}))).json();
  assert.equal(reading.title,name);
  assert.match(reading.excerpt,/Historical context.*Building styles/);
  assert.equal(reading.latitude,undefined);
 }
});

test('GC-02.1 representative urban places accept contextual articles without coordinates',async()=>{
 for(const [name,locality,country_code,country,kind] of [
  ['Via Roma','Torino','IT','Italy','street'],['Avenida da Liberdade','Lisboa','PT','Portugal','street'],
  ['Promenade des Anglais','Nice','FR','France','street'],['Kreuzberg','Berlin','DE','Germany','district'],
  ['Bath architectural ensemble','Bath','GB','United Kingdom','building']]){
  const place={...bolognaPlaces[0],canonical_name:name,locality,country_code,kind};
  const article={...culturalArticle(place),language:'en',names:[name+', '+locality],latitude:null,longitude:null,extract:name+' in '+locality+', '+country+'. Synthetic text.'};
  const {handler,data}=setup({readItem:async()=>cultureRow(place),search:async p=>p.contextCity===locality?[article]:[],readArticle:async()=>article,generate:async()=>proposedSections(article)});
  const result=await (await handler(request({...data,place_key:guidePlaceKey(place),action:'prepare',language:'en'}))).json();
  assert.equal(result.document?.place_key,guidePlaceKey(place),JSON.stringify(result));
  assert.equal(sourceMatchesPlace(place,{...article,extract:'Elsewhere in '+country}),false);
  assert.equal(sourceMatchesPlace(place,{...article,latitude:0,longitude:0}),false);
  assert.equal(sourceMatchesPlace(place,{...article,names:['Other Street']}),false);
 }
});

test('GC-02.3 source failures are traceable before generation and local articles need no pin',async()=>{
 const place={...bolognaPlaces[0],locality:'Tallinn',country_code:'EE',canonical_name:'Porta de Viru'};
 const events=[],terms=[];
 let found=false;
 const {handler,data}=setup({diagnose:e=>events.push(e),readItem:async()=>cultureRow(place),
  search:async(p,l)=>{terms.push(p.canonical_name.toLowerCase());return found&&l==='et'?[{pageid:1}]:[]},
  readArticle:async()=>({language:'et',pageid:1,revision:10,title:'Viru värav',names:['Viru värav'],extract:'Viru värav Tallinnas.',countryCode:'EE',localities:['Tallinn']}),
  generate:()=>assert.fail()});
 const run=()=>handler(request({...data,action:'prepare',language:'ca',place_key:guidePlaceKey(place)}));
 const failure=await run();assert.equal(failure.status,422);
 assert.equal(events[0].request_id,(await failure.json()).request_id);
 found=true;
 const result=await (await run()).json();
 assert.ok(terms.includes('viru gate'),terms.join(','));
 assert.equal(result.reading?.language,'et',JSON.stringify(result));
});
test('GC-02.3 pending imported walk and event use different sources and only explicit venues',async()=>{
 for(const [title,name,venue] of [['Passejada pel carrer Pikk','Pikk Street'],['Mercat de Nadal de Tallinn','Tallinn Christmas Market','Town Hall Square']]){
  const row={title,location_name:title,time_zone:'Europe/Tallinn'};
  row.location_points=pointSnapshot(row,[{id:'point-0',query:title}]);
  const {handler,data}=setup({readItem:async()=>row,search:async p=>p.canonical_name.toLowerCase()===name.toLowerCase()?[{pageid:1}]:[],
   readArticle:async()=>({pageid:1,revision:10,title:name,names:[name],extract:name+' in Tallinn, Estonia.'+(venue?' It is held annually in Town Hall Square.':'')}),
   generate:()=>assert.fail()});
  const result=await (await handler(request({...data,action:'identify',place_key:'point-0',city:'Tallinn',country:'EE',language:'en'}))).json();
  assert.equal(result.reading?.title,name,JSON.stringify(result));
  assert.equal(result.reading.venue,venue);
 }
});
test('GC-02.3 Wikidata locality and country distinguish gates without coordinates',async()=>{
 const claim=id=>[{mainsnak:{datavalue:{value:{id}}}}];
 const responses=[{query:{pages:[{pageid:1,title:'Toledo Gate',extract:'Historic gateway.',pageprops:{wikibase_item:'Q1'},revisions:[{revid:2}]}]}},
  {entities:{Q1:{claims:{P17:claim('Q2'),P131:claim('Q3')}}}},
  {entities:{Q2:{claims:{P297:[{mainsnak:{datavalue:{value:'ES'}}}]}},Q3:{labels:{es:{value:'Madrid'}}}}}];
 const article=await readCulturalArticle('en',1,async()=>Response.json(responses.shift()),'ES');
 const place={...bolognaPlaces[0],locality:'Madrid',country_code:'ES',canonical_name:'Puerta de Toledo'};
 assert.equal(sourceMatchesPlace(place,article),true);
 assert.equal(sourceMatchesPlace({...place,locality:'Valencia'},article),false);
 assert.equal(sourceMatchesPlace({...place,country_code:'PT'},article),false);
});
