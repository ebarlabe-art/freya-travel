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

// Same-origin, lazy loading only. No remote OCR worker, wasm, language or PDF code.
const readers=new URL('public/vendor/local-import/',root);
await mkdir(readers,{recursive:true});
for(const path of ['pdfjs-dist/legacy/build/pdf.min.mjs','pdfjs-dist/legacy/build/pdf.worker.min.mjs',
 'tesseract.js/dist/tesseract.esm.min.js','tesseract.js/dist/worker.min.js',
 'tesseract.js-core/tesseract-core-lstm.wasm.js','@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz']){
 await copyFile(new URL('node_modules/'+path,root),new URL(path.split('/').pop(),readers));
}
