import assert from 'node:assert/strict';
import {resolve} from 'node:path';

// Reuse the dashboard's signed-in synthetic trip, offline guards and Pages build.
export async function checkTripWeather(page,captures){
  await page.evaluate(async()=>{
    await ensureTripAgenda();
    trip.start_date='2026-12-26';
    trip.end_date='2027-01-02';
    const dates=tripWeatherDates();
    const localFetch=window.fetch;
    window.weatherCalls=[];
    window.fetch=async(input,...args)=>{
      const url=new URL(input.url||input,location.href);
      const cities=['Riga','Tallinn','Sigulda'];
      if(url.hostname==='geocoding-api.open-meteo.com'){
        const city=url.searchParams.get('name');
        return Response.json({results:[{name:city,latitude:56+cities.indexOf(city),longitude:24,
          country_code:city==='Tallinn'?'EE':'LV',timezone:city==='Tallinn'?'Europe/Tallinn':'Europe/Riga'}]});
      }
      if(url.hostname!=='api.open-meteo.com')return localFetch(input,...args);
      window.weatherCalls.push(url.searchParams.get('timezone'));
      const n=Number(url.searchParams.get('latitude'))-56;
      return Response.json({daily:{time:dates,weather_code:dates.map(()=>n?71:2),
        temperature_2m_max:dates.map((_,i)=>2-n*4-i%3),temperature_2m_min:dates.map(()=>-5-n*4),
        precipitation_probability_max:dates.map((_,i)=>10+n*30+i*3),windspeed_10m_max:dates.map(()=>14),
        sunrise:dates.map(d=>d+'T09:05'),sunset:dates.map(d=>d+'T15:40')}});
    };
    accommodationRows=['Riga','Tallinn'].map((city,i)=>({id:'hotel'+i,trip_id:trip.id,city,
      check_in_date:dates[i?3:0],check_out_date:dates[i?7:3]}));
    activityRows=[{id:'bus',trip_id:trip.id,activity_type:'transport',transport_origin_city:'Riga',
      transport_destination_city:'Tallinn',time_zone:'Europe/Riga',transport_arrival_time_zone:'Europe/Tallinn',
      start_at:'2026-12-29T08:00:00Z',end_at:'2026-12-29T12:30:00Z'}];
  });
  await page.locator('#genericTripToolsSection [data-open="weatherView"]').click();
  const grid=page.locator('#weatherGrid');
  await grid.locator('.weather-card').nth(7).waitFor();
  const cities=()=>grid.locator('article').evaluateAll(cards=>cards.map(card=>Array.from(card.querySelectorAll('.weather-top strong'),n=>n.textContent).join('+')));
  assert.deepEqual(await cities(),['Riga','Riga','Riga','Riga+Tallinn','Tallinn','Tallinn','Tallinn','Tallinn']);
  const transfer=grid.locator('article').nth(3);
  assert.match(await transfer.innerText(),/10:00.*14:30/s);
  assert.equal(await page.locator('#hottestDayLabel').innerText(),'Riga');
  assert.equal(await page.locator('#rainiestDayLabel').innerText(),'Tallinn');
  assert.deepEqual(await page.evaluate(()=>weatherCalls),['Europe/Riga','Europe/Tallinn']);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  if(captures){
    await page.screenshot({path:resolve(captures,'viatge.png')});
    await transfer.screenshot({path:resolve(captures,'trasllat.png')});
  }
  await page.evaluate(()=>{
    manualItineraryRows=[{id:'day-trip',trip_id:trip.id,city:'Sigulda',local_date:'2026-12-27',timing_kind:'date'}];
    scheduleItineraryRebuild();
  });
  await grid.getByText('Sigulda',{exact:true}).waitFor();
  assert.equal((await cities())[1],'Sigulda+Riga');
  if(captures)await grid.locator('article').nth(1).screenshot({path:resolve(captures,'excursio.png')});
  await page.evaluate(()=>{
    manualItineraryRows[0].local_date='2026-12-28';
    scheduleItineraryRebuild();
  });
  await grid.locator('article').nth(2).getByText('Sigulda',{exact:true}).waitFor();
  assert.equal((await cities())[1],'Riga');
  assert.equal(await page.evaluate(()=>weatherCalls.length),3);
  await page.evaluate(()=>{
    tripStopRows=tripStopRows.slice(0,1);
    activityRows=[];manualItineraryRows=[];accommodationRows=[];
    scheduleItineraryRebuild();
  });
  await page.waitForFunction(()=>document.querySelectorAll('#weatherGrid .weather-top strong').length===8);
  assert.deepEqual(await cities(),Array(8).fill('Riga'));
  assert.equal(await page.evaluate(()=>weatherCalls.length),3);
  if(captures)await grid.locator('article').first().screenshot({path:resolve(captures,'unica.png')});
  console.log('PASS mobile weather: year boundary, transfer, summaries, excursion, edit and cache');
}
