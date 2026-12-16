import html2canvas from 'html2canvas';
import {jsPDF} from 'jspdf';

const photoTimeout = 15000;

function abortWithParent(parent) {
 const controller = new AbortController();
 const abort = () => controller.abort(parent.reason);
 parent.addEventListener('abort', abort, {once:true});
 if(parent.aborted)abort();
 return {controller, detach:()=>parent.removeEventListener('abort', abort)};
}

function untilAbort(promise, signal) {
 return new Promise((resolve, reject) => {
  const abort = () => reject(signal.reason);
  signal.addEventListener('abort', abort, {once:true});
  if(signal.aborted)abort();
  promise.then(resolve, reject).finally(() => signal.removeEventListener('abort', abort));
 });
}

async function loadPhoto(src, parent) {
 const {controller, detach} = abortWithParent(parent);
 const {signal} = controller;
 const timer = setTimeout(() => controller.abort(new Error('photoTimeout')), photoTimeout);
 const image = new Image();
 let reader;
 try {
  if(signal.aborted)throw signal.reason;
  if(!src.startsWith('data:')) {
   const response = await fetch(src, {signal});
   if(!response.ok)throw new Error('photoUnavailable');
   const blob = await response.blob();
   reader = new FileReader();
   src = await untilAbort(new Promise((resolve, reject) => {
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
   }), signal);
  }
  image.src = src;
  await untilAbort(image.decode(), signal);
  if(!image.naturalWidth || !image.naturalHeight)throw new Error('photoUnavailable');
  return image;
 } catch(error) {
  const failure = signal.aborted ? signal.reason : new Error('photoUnavailable', {cause:error});
  controller.abort();
  image.removeAttribute('src');
  throw failure;
 } finally {
  if(reader?.readyState === FileReader.LOADING)reader.abort();
  clearTimeout(timer);
  detach();
 }
}

async function loadPagePhotos(source, signal) {
 const {controller, detach} = abortWithParent(signal);
 const originals = [...source.querySelectorAll('img')];
 const tasks = originals.map(img => loadPhoto(img.currentSrc || img.src, controller.signal));
 try {
  const photos = await Promise.all(tasks);
  return new Map(originals.map((img, index) => [img, photos[index]]));
 } finally {
  // On the first failure, stop the other downloads before allowing a retry.
  controller.abort();
  await Promise.allSettled(tasks);
  detach();
 }
}

async function renderPage(frame, photos, parent) {
 const {controller, detach} = abortWithParent(parent);
 const {signal} = controller;
 const timer = setTimeout(() => controller.abort(new Error('pdfRenderFailed')), 30000);
 const existingFrames = new Set(document.querySelectorAll('iframe.html2canvas-container'));
 let rendererFrame;
 // Give the renderer the decoded photos. Its default cache silently skips
 // images that fail a second load, even after the DOM images have decoded.
 const resources = new Map([...photos.values()].map(image => [image.src, Promise.resolve(image)]));
 const cache = {
  addImage(src) {
   if(!resources.has(src)){
    const resource = loadPhoto(src, signal);
    resource.catch(() => {});
    resources.set(src, resource);
   }
   return Promise.resolve();
  },
  match(src) {return resources.get(src)}
 };
 try {
  const render = html2canvas(frame, {
   scale:Math.min(3,1800/Math.max(frame.offsetWidth,frame.offsetHeight)),
   backgroundColor:'#ffffff',logging:false,cache,
   ignoreElements:el=>el.parentElement===document.body&&el!==frame,
   onclone:async (_, clone)=>{
    if(signal.aborted)throw signal.reason;
    for(const img of clone.querySelectorAll('img')){
     await untilAbort(img.decode(), signal);
     if(!img.naturalWidth)throw new Error('photoUnavailable');
    }
   }
  });
  // html2canvas 1.4 creates this iframe before its first await and only
  // removes it on success. Keep the handle to clean up failed renders too.
  rendererFrame = [...document.querySelectorAll('iframe.html2canvas-container')]
   .find(iframe => !existingFrames.has(iframe));
  render.then(canvas => {
   if(signal.aborted)canvas.width=canvas.height=0;
  }, () => {});
  const canvas = await untilAbort(render, signal);
  try {
   await Promise.all(resources.values());
   return canvas;
  } catch(error) {
   canvas.width=canvas.height=0;
   throw error;
  }
 } finally {
  controller.abort();
  clearTimeout(timer);
  rendererFrame?.remove();
  detach();
 }
}

// Render each editorial page separately to limit mobile canvas memory.
export async function albumPdf(sources, prepareSheet, signal, progress) {
 const fonts = abortWithParent(signal);
 const fontTimer = setTimeout(() => fonts.controller.abort(new Error('pdfRenderFailed')), 15000);
 try {
  await untilAbort(document.fonts.ready, fonts.controller.signal);
 } finally {
  clearTimeout(fontTimer);
  fonts.detach();
 }
 let pdf;
 for(const [index, source] of sources.entries()) {
  await new Promise(resolve => setTimeout(resolve, 0));
  progress(index+1, sources.length);
  const photos = await loadPagePhotos(source, signal);
  if(signal.aborted)throw signal.reason;
  const sheet = prepareSheet(source, photos);
  const stage = sheet.firstElementChild, frame = document.createElement('div');
  frame.style.cssText = 'position:fixed;left:0;top:0;z-index:-1;overflow:hidden;pointer-events:none';
  frame.style.width = stage.style.width;
  frame.style.height = stage.style.height;
  frame.style.backgroundColor = sheet.style.backgroundColor;
  frame.style.backgroundImage = sheet.style.backgroundImage;
  frame.append(stage.firstElementChild);
  document.body.append(frame);
  try {
   const canvas = await renderPage(frame, photos, signal);
   try {
    if(signal.aborted)throw signal.reason;
    if(!canvas.width || !canvas.height)throw new Error('pdfRenderFailed');
    const orientation=sheet.style.page==='tb-landscape'?'landscape':'portrait';
    if(pdf)pdf.addPage('a4',orientation);
    else pdf=new jsPDF({orientation,unit:'mm',format:'a4',compress:true});
    const width=pdf.internal.pageSize.getWidth(),height=pdf.internal.pageSize.getHeight();
    const factor=Math.min((width-16)/canvas.width,(height-16)/canvas.height);
    const w=canvas.width*factor,h=canvas.height*factor;
    pdf.addImage(canvas.toDataURL('image/jpeg',.94),'JPEG',(width-w)/2,(height-h)/2,w,h);
   } finally {
    canvas.width=canvas.height=0;
   }
  } finally {
   frame.remove();
  }
 }
 return pdf.output('blob');
}

export function operationalSummary(lines){
 const pdf=new jsPDF();
 pdf.setFontSize(14);
 pdf.text('Vola Vola | Resum / Summary',15,18);
 pdf.setFontSize(11);
 lines.forEach((line,i)=>{
  if(i&&i%30===0)pdf.addPage();
  pdf.text(line,15,30+i%30*8);
 });
 return new File([pdf.output('blob')],'vola-vola-summary.pdf',{type:'application/pdf'});
}
