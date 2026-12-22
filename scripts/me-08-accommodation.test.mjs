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
