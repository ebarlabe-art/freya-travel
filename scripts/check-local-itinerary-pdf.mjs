import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

// Optional private fixture. Run via SIGULDA_PDF=... node scripts/check-import-flash-browser.mjs.
export async function checkLocalPdf(page,path,capture){
 await page.evaluate(()=>{
  trip.start_date='2026-12-26';trip.end_date='2027-01-02';
  tripStopRows=[{canonical_name:'Riga',time_zone:'Europe/Riga'}];
  const base={...fixture.existing[0],local_date:'2026-12-27',timing_kind:'approximate',starts_at:null,ends_at:null,approximate_start_time:'13:45:00',city:null,location_name:null};
  fixture.existing.splice(0,fixture.existing.length,
   {...base,title:'Bobsleigh a Sigulda, Šveices iela 13. Franja orientativa.'},
   {...base,id:crypto.randomUUID(),title:'Hotel reservat',is_fixed:true},
   {...base,id:crypto.randomUUID(),title:'Museu',local_date:'2026-12-28'});
  fixture.before=JSON.stringify(fixture.existing);
  db.functions.invoke=async(name,{body})=>{
   if(name!=='import-itinerary'||!body.file)throw Error('Unexpected request');
   fixture.importCalls++;
   return {error:{context:Response.json({error:'provider_error'},{status:503})}};
  };
 });
 await page.locator('#openItineraryImport').tap();
 const input=page.locator('#itineraryImportUploadFile'),button=page.locator('#itineraryImportAnalyze');
 async function send(buffer){
  await input.setInputFiles({name:'Itinerari_Sigulda_27_desembre_2026.pdf',mimeType:'application/pdf',buffer});
  await page.locator('#itineraryImportConsent').check();
  await button.tap();
 }
 await send(Buffer.from('%PDF-1.4\n%%EOF'));
 await page.locator('#itineraryImportStatus').filter({hasText:'lectura local'}).waitFor();
 assert.equal(await button.textContent(),'Torna-ho a provar');
 assert.ok(await button.isEnabled());
 await send(await readFile(path));
 await page.locator('#itineraryLocalNotice').filter({hasText:'Interpretació local'}).waitFor();
 const guide=page.locator('#itineraryImportGuided');
 await guide.locator('input[name="guided-import-mode"][value="replace"]').check();
 const result=await page.evaluate(()=>{
  const s=itineraryImportState,r=s.reconciliation;
  return {days:s.guided.days,titles:s.review.items.map(i=>i.original.title),checks:s.review.localCheck,
    retired:r.retire,old:fixture.existing[0].id,writes:fixture.writes,calls:fixture.importCalls,
    unchanged:JSON.stringify(fixture.existing)===fixture.before&&JSON.stringify(itineraryProjection)===fixture.agenda};
 });
 assert.deepEqual(result.days,['2026-12-27']);
 assert.equal(result.titles.length,10);
 assert.equal(result.titles.filter(t=>/bobsleigh/i.test(t)).length,1);
 assert.ok(result.checks.length);
 assert.deepEqual(result.retired,[result.old]);
 assert.ok(result.unchanged);
 assert.equal(result.writes,0);
 assert.equal(result.calls,2);
 const write=page.locator('#itineraryImportWrite');
 assert.ok(await write.isDisabled());
 if(capture)await page.screenshot({path:capture+'/local.png'});
 for(let i=0;i<10&&await guide.locator('[data-guide-zone-input]').count();i++){
  await guide.locator('[data-guide-zone-input]').first().fill('Riga');
  await guide.locator('[data-guide-zone]').first().tap();
 }
 for(const order of result.checks){
  const choice=guide.locator('[data-guide-choice-select="'+order+'"]');
  await choice.selectOption('add',{timeout:2000});
 }
 if(await guide.locator('[data-guide-ack]').count())await guide.locator('[data-guide-ack]').tap();
 assert.ok(await write.isEnabled(),(await guide.innerText()).slice(0,480));
 await write.tap();
 await page.locator('#itineraryImportConfirm').waitFor({state:'visible'});
 await page.locator('#itineraryImportConfirmNo').tap();
 assert.equal(await page.evaluate(()=>fixture.writes),0);
 console.log('PASS local PDF: insufficient text, retry, 503, ten activities, one day, former bobsleigh retired in preview only, no writes');
}
