// Bundle Natural Earth's physical land polygons by region so a day map only loads nearby coastlines.
import {feature} from 'topojson-client';
import {geoIdentity,geoPath} from 'd3-geo';
import {readFile,mkdir,writeFile,copyFile} from 'node:fs/promises';

const source=new URL('../node_modules/world-atlas/',import.meta.url);
const target=new URL('../public/vendor/memory-map-land/',import.meta.url);
await mkdir(target,{recursive:true});
await copyFile(new URL('LICENSE',source),new URL('LICENSE',target));
async function polygons(scale){
 const topo=JSON.parse(await readFile(new URL('land-'+scale+'.json',source),'utf8'));
 return feature(topo,topo.objects.land).features.flatMap(f=>f.geometry.coordinates.map(coordinates=>({type:'Polygon',coordinates})));
}
const land=await polygons('10m');
const projection=geoIdentity();
const path=geoPath(projection).digits(4);
const boxes=land.map(poly=>path.bounds(poly));
for(let west=-180;west<180;west+=10){
 for(let south=-90;south<90;south+=10){
  projection.clipExtent([[west,south],[west+10,south+10]]);
  const outline=land.flatMap((p,i)=>{
   const [[w,s],[e,n]]=boxes[i];
   return w<=west+10&&e>=west&&s<=south+10&&n>=south?[path(p)||'']:[];
  }).join('');
  await writeFile(new URL(west+'_'+south+'.json',target),JSON.stringify(outline));
 }
}
projection.clipExtent(null);
await writeFile(new URL('world.json',target),JSON.stringify((await polygons('110m')).map(path).join('')));
