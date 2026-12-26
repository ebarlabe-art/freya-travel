import { readFile, writeFile, mkdir, copyFile } from 'node:fs/promises';

const root=new URL('../',import.meta.url);
for(const file of ['trip-brief.mjs','live-trip-brief.mjs','travel-builder.mjs','import-proposal.mjs','proposal-refinement.mjs','proposal-builder.mjs']){
  const source=await readFile(new URL('domain/'+file,root),'utf8');
  const browser=source
    .replaceAll("./trip-brief.mjs","./trip-brief.js")
    .replaceAll("./live-trip-brief.mjs","./live-trip-brief.js")
    .replaceAll("./proposal-refinement.mjs","./proposal-refinement.js");
  await writeFile(new URL('domain/'+file.replace(/\.mjs$/,'.js'),root),browser);
}
console.log('Generated browser runtime modules before Vite build.');

// Both Vite dev and Pages serve the same pinned cartography assets.
const leafletDir=new URL('public/vendor/leaflet/',root);
await mkdir(leafletDir,{recursive:true});
for(const [source,target] of [['dist/leaflet-src.esm.js','leaflet.mjs'],['dist/leaflet.css','leaflet.css'],['LICENSE','LICENSE']]){
  await copyFile(new URL('node_modules/leaflet/'+source,root),new URL(target,leafletDir));
}
await import('./memory-map-land.mjs');

// Serve the PDF text reader and its worker from the same Pages build.
const pdfDir=new URL('public/vendor/pdfjs/',root);
await mkdir(pdfDir,{recursive:true});
for(const file of ['pdf.min.mjs','pdf.worker.min.mjs','LICENSE']){
  const path=file==='LICENSE'?file:'legacy/build/'+file;
  await copyFile(new URL('node_modules/pdfjs-dist/'+path,root),new URL(file,pdfDir));
}
