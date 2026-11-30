import test from 'node:test';
import assert from 'node:assert/strict';
import {journalOperation,journalWritingSource} from '../domain/trip-journal.mjs';
import {createJournalTranscriptionHandler,improveJournalText,WRITING_MODEL} from '../supabase/functions/trip-journal-transcribe/handler.mjs';

const id=n=>'23000000-0000-4000-8000-'+String(n).padStart(12,'0');
const original='vam passejar per l’Alguer';
const suggestion='Vam passejar per l’Alguer.';
const completed=text=>({status:'completed',output:[{type:'message',content:[{type:'output_text',text}]}]});
const send=(handler,body,auth='Bearer author')=>handler(new Request('https://fixture.invalid',{
  method:'POST',headers:{Authorization:auth},body:JSON.stringify({entry:id(1),trip:id(2),id:id(3),...body})
})).then(async reply=>({status:reply.status,body:await reply.json()}));

test('picks the correction first and preserves its exact Unicode text and source revision',()=>{
  const entry={body:'Text manual',transcript_original:'Text original',transcript_edit:' Editat · ',
    operation_id:id(1),transcript_request_id:id(2),writing_accepted:{text:suggestion,source:original,kind:'manual'}};
  assert.deepEqual(journalWritingSource(entry),{source:' Editat · ',kind:'correction',base:id(1),transcript:id(2)});
  assert.equal(journalWritingSource({...entry,transcript_edit:null}).kind,'manual');
  assert.equal(journalWritingSource({...entry,body:' ',transcript_edit:null}).kind,'transcript');
  assert.equal(journalWritingSource({body:' '}),undefined);
  const deleted=journalOperation({...entry,writing_job:{id:id(3),text:suggestion},
    pending:[{id:id(4),base:id(1),action:'writing_accept'}]},{body:'',deleted:true},id(5));
  assert.equal(deleted.writing_job,null);
  assert.equal(deleted.writing_accepted,null);
  assert.deepEqual(deleted.pending.map(operation=>operation.id),[id(5)]);
});

test('sends one text and bounded copyediting instructions to Responses using a synthetic reply',async()=>{
  assert.equal(await improveJournalText(original,'fixture-key',async(url,options)=>{
    assert.equal(url,'https://api.openai.com/v1/responses');
    assert.equal(options.headers.Authorization,'Bearer fixture-key');
    assert.ok(options.signal instanceof AbortSignal);
    const body=JSON.parse(options.body);
    const {instructions,...params}=body;
    assert.deepEqual(params,{model:WRITING_MODEL,store:false,reasoning:{effort:'none'},max_output_tokens:2200,input:original});
    assert.match(instructions,/original language, names, meaning and author’s voice/);
    assert.match(instructions,/Preserve ambiguity/);
    assert.match(instructions,/Never add places, activities, dates, people, emotions, experiences/);
    return Response.json(completed(suggestion));
  }),suggestion);
  for(const text of ['', 'x'.repeat(4001), 'a\0b']){
    await assert.rejects(improveJournalText(text,'fixture-key',()=>assert.fail('invalid input must never reach the provider')));
  }
  for(const result of [{...completed(suggestion),status:'incomplete'},completed('x'.repeat(12001)),completed('  '),
    {status:'completed',output:[{type:'message',content:[{type:'refusal'}]}]}]){
    await assert.rejects(improveJournalText(original,'fixture-key',async()=>Response.json(result)));
  }
});

test('only a verified, fresh claim can reach the provider; status and mutations are cost-free',async()=>{
  const calls=[];
  let charges=0,state='missing',allowed=true,release;
  const handler=createJournalTranscriptionHandler({
    authorize:async auth=>({ 'Bearer author':id(4),'Bearer other':id(5) }[auth]??null),
    rpc:async(name,args)=>{
      calls.push(args);
      if(name==='finish_trip_journal_writing_v1'){state='done';return state}
      if(args.p_actor!==id(4))return {status:'gone'};
      if(args.p_action==='writing_accept'||args.p_action==='writing_edit'||args.p_action==='writing_remove')
        return {id:args.p_request};
      if(args.p_action==='writing_status'||state!=='missing')return {status:state,...(state==='done'?{text:suggestion}:{})};
      if(!allowed)return {status:'restricted'};
      state='running';
      return {status:'claimed',text:original,audio:'never forwarded'};
    },
    improve:async text=>{
      assert.equal(text,original);charges++;
      await new Promise(resolve=>{release=resolve});
      return suggestion;
    }
  });
  const start={action:'writing_start',base:id(7),transcript:null,source:'manual',sourceHash:'0'.repeat(64),
    requestedAt:'2026-11-30T10:00:00Z'};
  const status={action:'writing_status'};
  assert.equal((await send(handler,start,'unverified')).status,401);
  assert.equal((await send(handler,{...start,sourceHash:'malformed'})).status,400);
  assert.equal(calls.length,0);
  assert.deepEqual((await send(handler,{...start,actor:id(4)},'Bearer other')).body,{status:'gone'});
  allowed=false;
  assert.deepEqual((await send(handler,start)).body,{status:'restricted'});
  assert.deepEqual((await send(handler,status)).body,{status:'missing'});
  assert.equal(charges,0);
  allowed=true;
  const first=send(handler,{...start,text:'client input ignored',audio:'client audio ignored'});
  while(!release)await new Promise(resolve=>setImmediate(resolve));
  assert.equal(calls.at(-1).p_text,null);
  assert.deepEqual((await send(handler,start)).body,{status:'running'});
  assert.deepEqual((await send(handler,status)).body,{status:'running'});
  release();
  assert.deepEqual((await first).body,{status:'done',text:suggestion});
  allowed=false;
  assert.deepEqual((await send(handler,status)).body,{status:'done',text:suggestion});
  for(const action of ['writing_accept','writing_edit','writing_remove']){
    assert.deepEqual((await send(handler,{action,revision:null,proposal:id(3),text:suggestion,id:id(9)})).body,{id:id(9)});
  }
  assert.equal(charges,1);
});
