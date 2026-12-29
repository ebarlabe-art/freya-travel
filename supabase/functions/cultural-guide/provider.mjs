// Fixed public Wikimedia hosts only. No caller supplied URL, token or private file.
// Wikimedia requires an identifiable client with a reachable project URL.
const wikiHeaders={'User-Agent':'FreyaTravel-CulturalGuide/1.1 (https://github.com/ebarlabe-art/freya-travel)'};
function upstreamFailure(response){
 const error=Error(response.status===429?'rate_limited':'source_unavailable');
 // Only the numeric upstream HTTP status is retained; never log URLs or article contents.
 error.providerStatus=response.status;
 return error;
}
async function publicRequest(url,fetcher){
 let response;
 try{response=await fetcher(url,{headers:wikiHeaders,signal:AbortSignal.timeout(12000)})}
 catch(error){throw Object.assign(Error('source_unavailable'),{cause:error})}
 if(!response.ok)throw upstreamFailure(response);
 try{return await response.json()}catch{throw Error('source_unavailable')}
}
async function wiki(language,params,fetcher=fetch){
 if(!['ca','it','en','fr','es','et','lv','de','pt','nl','pl'].includes(language))throw Error('source_unavailable');
 const url=new URL(`https://${language}.wikipedia.org/w/api.php`);url.search=new URLSearchParams({action:'query',format:'json',formatversion:'2',...params}).toString();
 return publicRequest(url,fetcher);
}
export async function searchCulturalArticles(place,language,fetcher=fetch){
 const term=place.canonical_name.replace(/["\\]/g,'');
 const includeCity=place.contextCity&&!term.toLowerCase().includes(place.contextCity.toLowerCase());
 const srsearch=includeCity?[term,place.contextCity].join(' '):'"'+term+'"';
 const result=await wiki(language,{list:'search',srsearch,srlimit:'6',srprop:''},fetcher);
 return (result.query?.search||[]).filter(p=>Number.isSafeInteger(p.pageid)&&typeof p.title==='string').map(p=>({pageid:p.pageid,title:p.title}));
}
export async function readCulturalArticle(language,pageid,fetcher=fetch,countryCode=null){
 if(!Number.isSafeInteger(pageid)||pageid<1)throw Error('source_unavailable');
 const data=await wiki(language,{pageids:String(pageid),prop:'extracts|coordinates|pageprops|revisions',explaintext:'1',exsectionformat:'plain',exlimit:'1',colimit:'1',rvprop:'ids',ppprop:'wikibase_item|disambiguation'},fetcher),page=data.query?.pages?.[0];
 if(!page||page.missing||page.pageprops?.disambiguation!==undefined||typeof page.extract!=='string'||!page.extract.trim()||!Number.isSafeInteger(page.revisions?.[0]?.revid))throw Error('source_unsuitable');
 const context={};
 const names=[page.title],qid=page.pageprops?.wikibase_item;let latitude=page.coordinates?.[0]?.lat,longitude=page.coordinates?.[0]?.lon;
 if(/^Q\d+$/.test(qid||'')){
  // Match a local provider name to a translated article without relaxing
  // the existing coordinate check or opening additional Wikipedia hosts.
  const languages=new Set(['ca','es','it','en','fr']);
  if(/^[A-Z]{2}$/.test(countryCode||'')){
   const local=new Intl.Locale('und-'+countryCode).maximize().language;
   if(local)languages.add(local);
  }
  const url=new URL('https://www.wikidata.org/w/api.php');url.search=new URLSearchParams({action:'wbgetentities',format:'json',ids:qid,props:'labels|aliases|claims',languages:[...languages].join('|')}).toString();
  const entity=(await publicRequest(url,fetcher)).entities?.[qid];
  for(const lang of languages){if(entity?.labels?.[lang]?.value)names.push(entity.labels[lang].value);for(const alias of entity?.aliases?.[lang]||[])names.push(alias.value)}
  // One bounded lookup for country, administrative area and explicit venue.
  // Never infer an event site from its city or from a nearby monument.
  const single=property=>{
   const ids=new Set((entity?.claims?.[property]||[]).filter(c=>c.rank!=='deprecated')
    .map(c=>c.mainsnak?.datavalue?.value?.id).filter(id=>/^Q\d+$/.test(id)));
   return ids.size===1?[...ids][0]:null;
  };
  const country=single('P17'),area=single('P131'),venue=single('P276');
  const ids=[country,area,venue].filter(Boolean);
  if(ids.length&&countryCode){
   const links=new URL(url);
   links.searchParams.set('ids',ids.join('|'));
   links.searchParams.set('props','labels|claims');
   try{
    const related=(await publicRequest(links,fetcher)).entities;
    const iso=related?.[country]?.claims?.P297?.[0]?.mainsnak?.datavalue?.value;
    if(/^[A-Z]{2}$/.test(iso))context.countryCode=iso;
    const labels=id=>Object.values(related?.[id]?.labels||{}).map(label=>label.value).filter(Boolean);
    context.localities=labels(area);
    const local=new Intl.Locale('und-'+countryCode).maximize().language;
    context.venue=related?.[venue]?.labels?.[local]?.value||related?.[venue]?.labels?.en?.value;
   }catch{ /* Existing article evidence remains usable on its own. */ }
  }
  const coord=entity?.claims?.P625?.[0]?.mainsnak?.datavalue?.value;if(latitude===undefined&&coord?.globe==='http://www.wikidata.org/entity/Q2'){latitude=coord.latitude;longitude=coord.longitude}
 }
 return {...context,language,pageid:page.pageid,title:page.title,names,latitude,longitude,revision:page.revisions[0].revid,extract:page.extract.slice(0,18000)};
}
