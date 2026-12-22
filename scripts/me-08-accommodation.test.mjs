import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const helpers=html.slice(html.indexOf('function accommodationNightCount('),html.indexOf('function renderAccommodations(){'));
const {accommodationNightCount,stayDisplayDate}=new Function('isoToZonedLocal','insightsLanguage',helpers+';return {accommodationNightCount,stayDisplayDate}')(value=>value||'','ca');
test('ME-08 counts calendar nights across daylight saving changes',()=>{
  assert.equal(accommodationNightCount({check_in_date:'2027-03-27',check_out_date:'2027-03-29'}),2);
  assert.equal(accommodationNightCount({check_in_date:'2027-10-30',check_out_date:'2027-11-01'}),2);
});
test('ME-08 excludes invalid, missing, zero and reversed dates',()=>{
  for(const [a,b] of [['2027-02-29','2027-03-01'],['2027-01-02','2027-01-01'],['','2027-01-01'],['2027-01-01','2027-01-01']])assert.equal(accommodationNightCount({check_in_date:a,check_out_date:b}),null);
  assert.equal(accommodationNightCount({check_in_at:'2027-01-02T00:00:00Z',check_out_at:'2027-01-04T00:00:00Z'}),null);
});
test('ME-08 date-only stays do not invent check-in times',()=>{
  assert.ok(stayDisplayDate('2027-03-27',null,null));
  assert.equal(stayDisplayDate(null,'2027-03-27T00:00:00Z',null),'');
});
test('ME-08 keeps accommodation navigation and existing actions',()=>{
  for(const marker of ['id="buildOpenAccommodationSearch"','data-import-reservation="accommodation"','id="addAccommodation"','data-accommodation-voucher=','data-hotel-balance=','data-edit-accommodation=','data-delete-accommodation=','id="accommodationNights"','class="accommodation-card me-stay-card"'])assert.ok(html.includes(marker),marker);
  assert.ok(html.includes("visibleRows.filter(row=>row.reservation_status!=='cancelled')"));
});

test('ME-08.1 compact stay ranges preserve the year boundary and omit incomplete dates',()=>{
  const range=new Function('insightsLanguage',helpers+';return stayDateRange')('en');
  assert.equal(range(['','2027-01-02'],null),'');
  assert.match(range(['2026-12-30','2027-01-02'],3),/2026.*2027/);
});

test('ME-08.1 only changes the selected cover, with trip and revision guards',async()=>{
  const body=html.slice(html.indexOf('let stayObserver;'),html.indexOf('function accommodationNightCount('));
  const controls={'[data-cover]':{querySelector:key=>controls[key],setAttribute(){}},img:{removeAttribute(){delete this.src}},
    span:{},input:{},'[data-remove]':{},'[data-replace]':{},'[role=status]':{},h3:{textContent:'Test'}};
  const card={isConnected:true,dataset:{accommodationId:'stay-a'},querySelector:key=>controls[key]};
  const calls=[];
  const preview='data:image/jpeg;base64,/9j/AAAA';
  const query={
    select(){return this},eq(field,value){calls.push([field,value]);return this},
    maybeSingle:async()=>({data:{preview,revision:'initial'}}),
    update({preview}){calls.push(['update',preview]);return this},
    delete(){calls.push(['delete']);return this},
    single:async()=>({data:{revision:'new'}})
  };
  const db={from(table){
    if(table==='trip_component_costs')return {select(){return this},eq(){return this},then(){}};
    assert.equal(table,'trip_accommodation_covers');return query;
  }};
  const session={user:{id:'member'}};
  const deps={db,session,trip:{id:'trip-a'},tripLoadGeneration:1,tripRequestIsCurrent:()=>true,
    $:()=>({classList:{contains:()=>false}}),dashboardText:k=>k,confirm:()=>true,
    compactPreview:async()=>preview+'BBBB',
    IntersectionObserver:class{constructor(cb){this.cb=cb}observe(target){this.cb([{isIntersecting:true,target}])}unobserve(){}}
  };
  const bind=new Function(...Object.keys(deps),body+';return bindStayCovers')(...Object.values(deps));
  const settle=()=>new Promise(resolve=>setImmediate(resolve));
  bind({querySelectorAll:()=>[card]});await settle();
  assert.equal(controls.img.src,preview);
  controls.input.files=[{type:'image/jpeg',size:2000}];
  controls.input.onchange();await settle();
  assert.equal(controls.img.src,preview+'BBBB');
  controls['[data-remove]'].onclick();await settle();
  assert.equal(controls.img.src,undefined);
  assert.equal(controls['[data-remove]'].hidden,true);
  const scope=[['trip_id','trip-a'],['accommodation_id','stay-a']];
  assert.deepEqual(calls,[...scope,['update',preview+'BBBB'],...scope,['revision','initial'],['delete'],...scope,['revision','new']]);
  session.user.id='other';
  controls.input.onchange();await settle();
  assert.equal(controls.img.src,undefined);
});
