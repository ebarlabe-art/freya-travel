import {extractItineraryProposalFromPages} from './import-itinerary-text-extractor.mjs';
import {extractImportProposalFromText} from './import-text-extractor.mjs';

const asset=name=>new URL('../vendor/local-import/'+name,import.meta.url).href;
function reject(){throw Error('private_document')}
function lines(items){
 const rows=[];
 for(const item of items.filter(i=>i.str?.trim()).sort((a,b)=>b.transform[5]-a.transform[5])){
  const y=item.transform[5];
  let row=rows.at(-1);
  // Clocks in a separate column can sit below the title baseline.
  const tolerance=/^\d{1,2}[:.]\d{2}$/.test(item.str.trim())?6:2;
  if(!row||row.y-y>tolerance)rows.push(row={y,items:[]});
  row.items.push(item);
 }
 return rows.map(row=>row.items.sort((a,b)=>a.transform[4]-b.transform[4]).map(i=>i.str.trim()).join(' ')).join('\n');
}

async function extract(file){
 if(!file.size||file.size>15*1024*1024)reject();
 let worker,task;
 async function ocr(canvas){
  if(!worker){
   const {default:tesseract}=await import(/* @vite-ignore */ asset('tesseract.esm.min.js'));
   worker=await tesseract.createWorker('eng',1,{
    workerPath:asset('worker.min.js'),corePath:asset('tesseract-core-lstm.wasm.js'),
    langPath:asset('.').replace(/\/$/,''),workerBlobURL:false,cacheMethod:'none',errorHandler:()=>{}
   });
   await worker.setParameters({tessedit_pageseg_mode:'6'});
  }
  const {data}=await worker.recognize(canvas);
  if(data.confidence<55)reject();
  return data.text;
 }
 try{
  const canvas=document.createElement('canvas');
  const pages=[];
  if(file.type==='application/pdf'){
   const pdf=await import(/* @vite-ignore */ asset('pdf.min.mjs'));
   pdf.GlobalWorkerOptions.workerSrc=asset('pdf.worker.min.mjs');
   task=pdf.getDocument({data:new Uint8Array(await file.arrayBuffer()),isEvalSupported:false,
    useWorkerFetch:false,disableFontFace:true,useSystemFonts:true,verbosity:0,maxImageSize:16000000,stopAtErrors:true});
   const doc=await task.promise;
   if(doc.numPages>40)reject();
   let total=0;
   for(let page=1;page<=doc.numPages;page++){
    const p=await doc.getPage(page);
    let text=lines((await p.getTextContent()).items);
    if(text.replace(/\s/g,'').length<12){
     const view=p.getViewport({scale:2});
     if(!view.width||!view.height||view.width*view.height>8000000)reject();
     canvas.width=view.width;canvas.height=view.height;
     await p.render({canvas,viewport:view}).promise;
     text=await ocr(canvas);
    }
    total+=text.length;
    if(total>500000)reject();
    pages.push({page,text});p.cleanup();
   }
   return pages;
  }
  if(!['image/jpeg','image/webp','image/png'].includes(file.type))reject();
  const image=await createImageBitmap(file);
  try{
   if(image.width*image.height>16000000)reject();
   canvas.width=image.width;canvas.height=image.height;
   canvas.getContext('2d').drawImage(image,0,0);
  }finally{image.close()}
  return [{page:1,text:await ocr(canvas)}];
 }finally{await worker?.terminate();await task?.destroy()}
}

// Only an entire closed-format UTF-8 flight receipt can be shared byte for byte.
// Never promote text-layer inspection or OCR confidence to permission to share.
export async function receipt(file){
 if(file.type!=='text/plain'||file.size>100)return null;
 const text=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(await file.arrayBuffer());
 const m=/^Flight: ([A-Z]{2}\d{2,4})\r?\nRoute: ([A-Z]{3})-([A-Z]{3})\r?\nDate: (20\d\d-\d\d-\d\d)(?:\r?\n)?$/.exec(text);
 if(!m||m[0]!==text||m[2]===m[3]||!Number.isFinite(Date.parse(m[4]))||new Date(m[4]).toISOString().slice(0,10)!==m[4])return null;
 return text;
}

export async function readLocal(file,source,target){
 const pages=file.type==='text/plain'?[{page:1,text:await receipt(file)||reject()}]:await extract(file);
 const text=pages.map(p=>p.text).join('\n');
 const normalized=text.normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase();
 if(/\b(?:personal|dni|nie|nif|passa?port\w*|pasaporte|passeport|identit\w*|identidad|health\w*|medic\w*|sanitar\w*|sante|patient|pacient\w*|diagnos\w*|prescri\w*|vaccin\w*|driving licen[cs]e|perm[iy]s\w* (?:de |di )?condu\w*|patente|birth|naixement|nacimiento|dob|[xyz]?\d{7,8}[a-z])\b|[a-z]<[a-z]{3}|<<|[\w.+-]+@[\w.-]+/u.test(normalized))reject();
 if(!target)return extractItineraryProposalFromPages(pages,source,{localLayout:true});
 const proposal=extractImportProposalFromText(text,source);
 if(proposal.target_type!==target)reject();
 delete proposal.fields.booking_reference;
 if(target==='flight'){
  const route=text.match(/^(?:[Rr]oute|[Rr]uta|[Tt]rajecte):\s*([A-Z]{3})\s*[-→]\s*([A-Z]{3})\s*$/m);
  if(route&&route[1]!==route[2]){
   const code=value=>({value,confidence:'high',evidence:[{kind:'text',excerpt:route[0].trim()}]});
   proposal.fields.departure_airport_code=code(route[1]);
   proposal.fields.arrival_airport_code=code(route[2]);
  }
 }
 if(!Object.keys(proposal.fields).length)reject();
 return proposal;
}

export async function scopedId(tripId,kind,file){
 const hash=await crypto.subtle.digest('SHA-256',await new Blob([JSON.stringify([tripId,kind]),file]).arrayBuffer());
 const bytes=new Uint8Array(hash,0,16);
 bytes[6]=bytes[6]&15|128;bytes[8]=bytes[8]&63|128;
 const hex=Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
 return hex.replace(/^(.{8})(.{4})(.{4})(.{4})/,'$1-$2-$3-$4-');
}

// No titles, names, filenames, references, excerpts, metadata or source pages.
export function summaryLines(kind,rows){
 if(kind==='itinerary')return rows.filter(r=>['add','update'].includes(r.action)).map((r,i)=>{
  const time=t=>/^([01]\d|2[0-3]):[0-5]\d$/.test(t)?t:'';
  return [String(i+1),/^20\d\d-\d\d-\d\d$/.test(r.date)?r.date:'',time(r.values.start_local_time),time(r.values.end_local_time)].filter(Boolean).join('   ');
 });
 if(!['flight','activity','car_rental','accommodation','local_transport'].includes(kind))reject();
 const flight=rows.flight_number?.value;
 const result=[kind];
 if(kind==='flight'&&/^[A-Z]{2}\d{2,4}$/.test(flight)){
  result.push(flight);
  const route=[rows.departure_airport_code?.value,rows.arrival_airport_code?.value];
  if(route.every(code=>/^[A-Z]{3}$/.test(code)))result.push(route.join('-'));
 }
 return [result.join(' ')];
}
