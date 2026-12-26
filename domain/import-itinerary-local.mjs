import {itineraryPdfEnrichTimeZones} from './import-itinerary-timezones.mjs';
import {extractItineraryProposalFromPages} from './import-itinerary-text-extractor.mjs';

export function localProposal(pages,source){
  if(!pages.length||pages.some(p=>!p.text.trim()))throw Error('missing_text');
  const proposal=extractItineraryProposalFromPages(pages,source);
  if(!proposal.candidates.length||proposal.candidates.some(c=>!c.fields.local_date?.value))
    throw Error('missing_dates');
  const check=proposal.candidates.filter(({fields,warnings})=>{
    const title=fields.title.value;
    return warnings.length||!fields.start_local_time||/[■�]|\b(?:pendent|orientatiu|previst|alternativa|opcional|confirmar|pending|tentative|optional|provisional|pendiente|optionnel|opzionale)\b/i.test(title);
  }).map(c=>c.source_order);
  return {proposal,check};
}

export async function readLocalPdf(file,source,options={}){
  if(!file?.size||file.size>10*1024*1024)throw Error('invalid_file_size');
  const pdf=await import('../vendor/pdfjs/pdf.min.mjs');
  pdf.GlobalWorkerOptions.workerSrc=new URL('../vendor/pdfjs/pdf.worker.min.mjs',import.meta.url).href;
  const task=pdf.getDocument({data:new Uint8Array(await file.arrayBuffer()),isEvalSupported:false,
    useWorkerFetch:false,disableFontFace:true,enableXfa:false,stopAtErrors:true});
  const timer=setTimeout(()=>void task.destroy().catch(()=>{}),30000);
  try{
    const document=await task.promise;
    if(document.numPages>50)throw Error('too_many_pages');
    const pages=[];
    let length=0;
    for(let page=1;page<=document.numPages;page++){
      const sheet=await document.getPage(page);
      const {items}=await sheet.getTextContent();
      const lines=[];
      let line='';
      for(const item of items){
        if(typeof item.str!=='string')continue;
        line+=item.str;
        if(item.hasEOL){lines.push(line);line=''}
      }
      const text=[...lines,line].join('\n').trim();
      length+=text.length;
      if(length>120000)throw Error('too_long');
      pages.push({page,text});
      sheet.cleanup();
    }
    const result=localProposal(pages,source);
    if(typeof options.resolvePlace==='function')result.proposal=await itineraryPdfEnrichTimeZones(result.proposal,{...options,source,transcript:{pages}});
    return result;
  }finally{
    clearTimeout(timer);
    await task.destroy();
  }
}
