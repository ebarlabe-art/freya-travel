// Explicit, read-only smoke check. No Supabase session, private text, writes,
// AI generation or retries. Two geocodes and one Wikipedia search + one article.
import {geoapifyAdapter} from '../supabase/functions/place-resolution/providers/geoapify.mjs';
import {searchCulturalArticles,readCulturalArticle} from '../supabase/functions/cultural-guide/provider.mjs';
import {chooseAutomaticPoint,extractActivityPoints} from '../domain/itinerary-place-points.mjs';

const key=process.env.GEOAPIFY_API_KEY;
const fail=message=>{console.error(message);process.exitCode=1};
if(!key)fail('Geoapify unavailable: GEOAPIFY_API_KEY missing');
else{
 const provider=geoapifyAdapter({key,config:{timeoutMs:8000,maxResults:5}});
 for(const {query} of extractActivityPoints({title:'Alberta iela i Elizabetes iela.'})){
  try{
   const options=await provider.search({text:query+', Riga',country_code:'LV',language:'ca'});
   const place=chooseAutomaticPoint(query,options,{canonical_name:'Riga',country_code:'LV'});
   if(place)console.log(query,place.canonical_name,place.locality,place.coordinate_role);
   else fail(query+': no unique verified match');
  }catch{fail('Geoapify read failed');break}
 }
}
try{
 const results=await searchCulturalArticles({canonical_name:'Baker Street',contextCity:'London'},'en');
 const result=results.find(r=>r.title==='Baker Street');
 if(!result)fail('Wikipedia: no exact article');
 else{
  const article=await readCulturalArticle('en',result.pageid,fetch,'GB');
  if(!article.extract.includes('London')||!article.names.includes('Baker Street'))fail('Wikimedia: context mismatch');
  else console.log('Wikimedia',article.title,article.revision);
 }
}catch(e){fail('Wikimedia read failed: '+e.message)}
