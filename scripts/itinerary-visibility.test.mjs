import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';

const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const code=html.slice(html.indexOf('let agendaVisibilityRead='),html.indexOf('function agendaVisibilityButtons('));
const key='flight:33100000-0000-4000-8000-000000000001:departure';

function device(id,flags,authorized=true){
 const messages=[],cache=new Map();
 const ctx=vm.createContext({
  trip:{id:'trip'},session:{user:{id}},tripLoadGeneration:1,itineraryProjection:[{key,tripId:'trip'}],
  itineraryRequestIsCurrent:(trip,generation,user)=>trip==='trip'&&generation===1&&user===id,
  localStorage:{getItem:k=>cache.get(k),setItem:(k,v)=>cache.set(k,v)},
  isLondonTrip:()=>false,connectionUnavailable:()=>false,confirm:()=>true,
  visibleAppView:()=>'itineraryView',renderGenericItinerary:()=>{},agendaCopy:()=>({error:'failed'}),
  msg:(_,message)=>messages.push(message),
  db:{from(table){
   assert.equal(table,'trip_itinerary_visibility');
   const filters={};
   return {
    select(){return this},eq(k,v){filters[k]=v;return this},
    then(resolve){resolve({data:[...flags.values()].filter(r=>[id,'shared'].includes(r.audience)&&Object.entries(filters).every(([k,v])=>r[k]===v))})},
    async upsert(rows){
     if(!authorized)return {error:{code:'42501'}};
     for(const row of rows)flags.set(JSON.stringify([row.trip_id,row.audience,row.event_key]),row);
     return {error:null};
    }
   };
  }}
 });
 vm.runInContext(code,ctx);
 return {messages,read:async()=>{await ctx.refreshAgendaVisibility();return ctx.agendaVisibility().get(key)},
  set:(state,restore=false)=>ctx.changeAgendaVisibility([key],state,restore,{})};
}

test('personal visibility follows the account and survives shared removal and restoration',async()=>{
 const flags=new Map(),a=device('a',flags),second=device('a',flags),b=device('b',flags);
 await a.set('hidden');
 assert.equal(await second.read(),'hidden');
 assert.equal(await b.read(),undefined);
 await b.set('removed');
 assert.equal(await second.read(),'removed');
 assert.equal(await b.read(),'removed');
 await b.set('removed',true);
 assert.equal(await second.read(),'hidden');
 assert.equal(await b.read(),undefined);
 await second.set('hidden',true);
 assert.equal(await a.read(),undefined);
});

test('a refused update never hides a reservation locally',async()=>{
 const flags=new Map(),denied=device('denied',flags,false);
 await denied.set('removed');
 assert.deepEqual(denied.messages,['failed']);
 assert.equal(flags.size,0);
 assert.equal(await denied.read(),undefined);
});
