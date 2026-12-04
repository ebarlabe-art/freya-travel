import html2canvas from 'html2canvas';
import {jsPDF} from 'jspdf';

// Render each prepared editorial page separately to limit mobile canvas memory.
export async function albumPdf(root,current,progress){
 const sheets=[...root.children];
 let pdf;
 for(const [index,sheet] of sheets.entries()){
  if(!current())throw new Error('Exportació cancel·lada.');
  progress(index+1,sheets.length);
  const stage=sheet.firstElementChild,frame=document.createElement('div');
  frame.style.cssText='position:fixed;left:0;top:0;z-index:-1;overflow:hidden;pointer-events:none';
  frame.style.width=stage.style.width;frame.style.height=stage.style.height;
  frame.style.background=getComputedStyle(sheet).background;
  const page=stage.firstElementChild.cloneNode(true);
  frame.append(page);document.body.append(frame);
  try{
   // Embed remote photographs first: a failed cross-origin load must not silently print blank.
   await Promise.all([...page.querySelectorAll('img')].map(async img=>{
    if(!img.src.startsWith('data:')){
     const response=await fetch(img.src);
     if(!response.ok)throw Error('No s’ha pogut carregar una fotografia.');
     const blob=await response.blob();
     img.src=await new Promise((resolve,reject)=>{
      const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(reader.error);reader.readAsDataURL(blob);
     });
    }
    await img.decode();
   }));
   if(!current())throw Error('Exportació cancel·lada.');
   const canvas=await html2canvas(frame,{scale:Math.min(3,1800/Math.max(frame.offsetWidth,frame.offsetHeight)),backgroundColor:'#ffffff',logging:false,ignoreElements:el=>el.parentElement===document.body&&el!==frame});
   try{
    const orientation=sheet.style.page==='tb-landscape'?'landscape':'portrait';
    if(pdf)pdf.addPage('a4',orientation);
    else pdf=new jsPDF({orientation,unit:'mm',format:'a4',compress:true});
    const width=pdf.internal.pageSize.getWidth(),height=pdf.internal.pageSize.getHeight();
    const factor=Math.min((width-16)/canvas.width,(height-16)/canvas.height);
    const w=canvas.width*factor,h=canvas.height*factor;
    pdf.addImage(canvas.toDataURL('image/jpeg',.94),'JPEG',(width-w)/2,(height-h)/2,w,h);
   }finally{canvas.width=canvas.height=0}
  }finally{frame.remove()}
 }
 return pdf.output('blob');
}
