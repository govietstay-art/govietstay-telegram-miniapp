import test from 'node:test';
import assert from 'node:assert/strict';
import {createWAFirstShadow,upstream} from '../integration/wa-ai-first-shadow.mjs';
const {GVS_AI_FIRST:core,GVS_AI_RETRIEVAL:retrieval,GVS_SHARED_KNOWLEDGE:knowledge}=globalThis;
const req={channel:'whatsapp',synthetic:true,verified:true,consented:true,night:true,humanTakeover:false,eventId:'synthetic:1',lang:'ru',text:'Посоветуй чистые пляжи на Фукуоке'};
const response=text=>({ok:true,json:async()=>({status:'completed',output:[{type:'message',content:[{type:'output_text',text}]}]})});
const make=(extras={})=>{let reserve=0,calls=0,bodies=[];const answer=createWAFirstShadow({now:()=>Date.parse('2026-12-07T04:00:00Z'),reserveSynthetic:async()=>{reserve++;return true},simulateModel:async b=>{calls++;bodies.push(b);return response('Я помогу вам с планированием поездки.')},...extras});return {answer,counts:()=>({reserve,calls}),bodies}};
test('exact current Telegram version and company rules',()=>{
 assert.equal(core.VERSION,upstream.version);
 assert.match(core.RULES,/company catalog and policy evidence/);
 assert.match(core.RULES,/complimentary eSIM/);
 assert.match(core.RULES,/latest request overrides/);
});
test('gates deny unverified, unconsented, daytime, takeover and non-synthetic traffic',async()=>{
 const m=make();
 for(const patch of [{verified:false},{consented:false},{night:false},{humanTakeover:true},{synthetic:false},{channel:'telegram'},{eventId:'wamid.real'},{lang:'xx'}])assert.equal((await m.answer({...req,...patch})).action,'handoff');
 assert.deepEqual(m.counts(),{reserve:0,calls:0});
});
test('RU regression questions reach shared core, not booking prompt',async()=>{
 const m=make();
 for(const text of ['Посоветуй чистые пляжи на Фукуоке','Где находится пляж со звездами','Стоимость проезда на местных автобусах','Какие есть экскурсии?']){
  const r=await m.answer({...req,text,context:{pendingQuestion:'travel_date',location:'phuquoc'}});assert.equal(r.action,'reply');
  const b=m.bodies.at(-1),input=JSON.parse(b.input);
  assert.equal(b.instructions,core.RULES);assert.equal(input.question,text);assert.equal(input.language,'ru');
 }
 assert.deepEqual(m.counts(),{reserve:4,calls:4});
});
test('identity, gratitude cost zero in 3 languages',async()=>{
 const m=make();
 for(const [lang,text] of [['ru','Что ты умеешь?'],['en','Who are you?'],['vi','Bạn là ai?'],['ru','Спасибо!']]){
  const r=await m.answer({...req,lang,text});assert.equal(r.reason,'free_social');assert.equal(r.paid,false);
 }
 assert.deepEqual(m.counts(),{reserve:0,calls:0});
});
test('company product question gets exact v4 rule; no fabricated inventory',async()=>{
 const m=make();const r=await m.answer({...req,text:'Какие экскурсии предлагает GoVietStay на Фукуоке?'});
 assert.equal(r.action,'reply');const b=m.bodies[0];assert.equal(b.instructions,core.RULES);
 assert.match(b.instructions,/Never present general recommendations as our confirmed products/);
 assert.deepEqual(JSON.parse(b.input).verified_evidence,[]);
});
test('local evidence matches exact shared retrieval, excludes unrelated cities',async()=>{
 const m=make();const text='Где супермаркет в Дананге?';await m.answer({...req,text});
 const expected=retrieval.retrieve({question:text,lang:'ru',records:knowledge.records,now:Date.parse('2026-12-07T04:00:00Z')});
 const received=JSON.parse(m.bodies[0].input).verified_evidence;
 assert.ok(expected.length>0);assert.deepEqual(received,expected.map(({id,text,source,checked})=>({id,text,source,checked})));
 assert.ok(received.every(x=>x.id==='P2-S3-010'));
});
test('short follow-up retains allowlisted trip context without identifiers',async()=>{
 const m=make();
 await m.answer({...req,text:'А если на три дня?',trip:{destination:'Phu Quoc',days:3,party:'two travelers',preferences:['sea','quiet','private'],hotel:'secret'},context:{location:'phuquoc',phone:'secret'}});
 const input=JSON.parse(m.bodies[0].input);
 assert.deepEqual(input.trip_context,{destination:'Phu Quoc',days:3,party:'two travelers',preferences:['sea','quiet']});
 assert.ok(!JSON.stringify(input).includes('secret'));
});
test('booking and sensitive content are handoff, no spend',async()=>{
 const m=make();
 for(const text of ['I want to book Ba Na Hills','How much is Ba Na Hills?','my passport number is 123456789','I need a refund'])assert.equal((await m.answer({...req,lang:'en',text})).action,'handoff');
 assert.deepEqual(m.counts(),{reserve:0,calls:0});
});
test('denied quota and provider failure cannot retry or send',async()=>{
 let n=0;const a=createWAFirstShadow({reserveSynthetic:async()=>false,simulateModel:async()=>{n++;return response('bad')}});
 assert.equal((await a(req)).reason,'budget');assert.equal(n,0);
 const b=createWAFirstShadow({reserveSynthetic:async()=>true,simulateModel:async()=>{n++;return {ok:false}}});
 assert.equal((await b(req)).action,'handoff');assert.equal(n,1);
});
test('reject model claiming commitment',async()=>{
 const a=createWAFirstShadow({reserveSynthetic:async()=>true,simulateModel:async()=>response('Booking confirmed')});
 assert.equal((await a(req)).reason,'unsafe_output');
});
