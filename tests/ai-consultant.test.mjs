import test from 'node:test';
import assert from 'node:assert/strict';
import {canConsult,extractText,consultAI} from '../ai-consultant.mjs';
const env={GVS_AI_ENABLED:'1',TELEGRAM_WEBHOOK_SECRET:'mock',OPENAI_API_KEY:'mock',VERCEL_ENV:'preview',VERCEL_GIT_COMMIT_REF:'feature/openai-pilot-20261205'};
const base={text:'I want to explore Vietnam',lang:'en',intent:null,pending:null,chatType:'private',verified:true,env};
test('supports English Russian Vietnamese travel planning',()=>{
 for(const [lang,text] of [['en',base.text],['ru','Хочу путешествовать по Вьетнаму'],['vi','Muốn khám phá Việt Nam']])assert.equal(canConsult({...base,lang,text}),true);
});
for(const [name,p] of [['pending',{pending:'date'}],['intent',{intent:'price'}],['group',{chatType:'group'}],['unauthenticated',{verified:false}],['payment',{text:'Vietnam payment'}],['visa',{text:'Vietnam visa'}],['medical',{text:'Vietnam medical advice'}],['personal information',{text:'Vietnam contact 123456789'}],['command',{text:'/travel Vietnam'}],['unrelated',{text:'write a poem'}],['disabled',{env:{...env,GVS_AI_ENABLED:'0'}}],['production',{env:{...env,VERCEL_ENV:'production'}}],['missing secret',{env:{...env,TELEGRAM_WEBHOOK_SECRET:''}}]])test('blocks '+name,()=>assert.equal(canConsult({...base,...p}),false));
const reserve=async()=>true;
const fake=text=>({status:'completed',output:[{type:'message',content:[{type:'output_text',text}]}]});
test('bounded request and no conversation storage',async()=>{
 const answer=await consultAI(base,async(url,opts)=>{
 const b=JSON.parse(opts.body);assert.equal(b.model,'gpt-6-luna');assert.equal(b.store,false);assert.equal(b.max_output_tokens,320);assert.deepEqual(Object.keys(JSON.parse(b.input)),['language','question']);return {ok:true,json:async()=>fake('Explore at your own pace.')};
 },undefined,reserve);assert.equal(answer,'Explore at your own pace.');
});
test('blocked path does not call OpenAI',async()=>{let calls=0;assert.equal(await consultAI({...base,pending:'date'},async()=>{calls++;}),null);assert.equal(calls,0)});
test('API 429 and network error fall back',async()=>{assert.equal(await consultAI(base,async()=>({ok:false}),undefined,reserve),null);assert.equal(await consultAI(base,async()=>{throw Error('mock')},undefined,reserve),null)});
test('rejects incomplete response, prices and links',()=>{assert.equal(extractText({...fake('Hello'),status:'incomplete'}),null);assert.equal(extractText(fake('100 USD')),null);assert.equal(extractText(fake('https://example.org')),null)});

test('missing or exhausted quota never reaches model',async()=>{let calls=0;const f=async()=>{calls++};assert.equal(await consultAI(base,f,undefined,async()=>false),null);assert.equal(await consultAI(base,f,undefined,async()=>{throw Error('offline')}),null);assert.equal(await consultAI(base,f),null);assert.equal(calls,0)});

test('owner-only production pilot requires verified matching account and update ID',()=>{
 const e={...env,VERCEL_ENV:'production',GVS_AI_MODE:'owner_pilot',GVS_AI_PILOT_TELEGRAM_ID:'77777'};
 const a={...base,env:e,actorId:77777,chatId:77777,updateId:80000};
 assert.equal(canConsult(a),true);
 for(const patch of [{actorId:88888},{chatId:88888},{updateId:undefined},{verified:false},{chatType:'group'},{env:{...e,GVS_AI_ENABLED:'0'}},{env:{...e,GVS_AI_MODE:'public'}},{env:{...e,GVS_AI_PILOT_TELEGRAM_ID:''}}])assert.equal(canConsult({...a,...patch}),false);
});
test('general itinerary permitted, commercial questions remain deterministic',()=>{
 assert.equal(canConsult({...base,text:'Suggest an itinerary to explore Vietnam',intent:'tour'}),true);
 for(const text of ['Suggest a Vietnam itinerary with ticket cost','Как оплатить поездку во Вьетнам?','Chi phí lịch trình khám phá Việt Nam'])assert.equal(canConsult({...base,text,intent:'tour'}),false);
});
