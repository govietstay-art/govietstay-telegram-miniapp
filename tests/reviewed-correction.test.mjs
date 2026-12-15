import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {fingerprint,reviewReader,scopedCorrection} from "../scripts/reviewed-correction.mjs";
import "../shared-knowledge.js";
const read=path=>readFileSync(new URL("../"+path,import.meta.url),"utf8");
const html=read("index.html"),shared=read("shared-knowledge.js");
const merge=new Function("globalThis","shared","now","legacy",html.slice(html.indexOf("function mergeSharedGuides("),html.indexOf("const guideArticles="))+"\nreturn mergeSharedGuides(legacy,shared,now)");
const manifest=structuredClone(globalThis.GVS_SHARED_KNOWLEDGE);
const id="P2-S3-010",row=manifest.records.find(x=>x.id===id),today="2026-12-13";
row.source="https://example.invalid/synthetic-supermarket";
const translations={en:"Synthetic supermarket entrance B",ru:"Учебный супермаркет, вход Б",vi:"Siêu thị giả lập, cửa B"};
const base={language:"en",intent:"other",family_code:null};
const input={manifest,id,today,translations,
 replyCase:{...base,id:"private-case",status:"promoted",needs_owner_decision:false,guest_text:"private guest",draft_text:"incorrect entrance A",final_text:translations.en},
 template:{...base,id:"private-template",source_case_id:"private-case",active:true,body:translations.en},
 research:{id:"private-research",source_set:"synthetic",category:row.category,location:row.city,
  source_confidence:"high",source_verified:today,recheck_by:"2026-12-20",ru_review_needed:false,review_status:"approved",
  record:{audience:"public",language:"en",text:translations.en,contains_pii:false,source:{url:row.source},
   target_id:id,template_id:"private-template",case_id:"private-case"}}};
const now=Date.parse(today+"T05:00:00Z");
const approval={active:true,role:"knowledge_reviewer",reviewer:"reviewer",author:"editor",
 approvedAt:now-1000,piiReviewed:true,revision:3,baseVersion:manifest.version,
 caseId:input.replyCase.id,templateId:input.template.id,researchId:input.research.id,
 approvedLanguages:{ru:true,en:true,vi:true},digest:fingerprint(input)};
const reader=readCurrent=>reviewReader({readCurrent,clock:()=>now});
const previewCorrection=reader(()=>approval);
function readBoth(data,date=today,legacy=[]){
 const scope={GVS_SHARED_KNOWLEDGE:structuredClone(data)};
 new Function("globalThis",shared.slice(shared.indexOf("(() => {")))(scope);
 new Function("globalThis",read("ai-first-retrieval.js"))(scope);
 const now=Date.parse(date+"T05:00:00Z"),m=scope.GVS_SHARED_KNOWLEDGE;
 const bot=scope.GVS_AI_RETRIEVAL.retrieve({question:"Where can I buy groceries in Da Nang?",lang:"en",records:m.records,now}).find(x=>x.id===id);
 const guide=merge(scope,m,now,legacy).find(x=>x.id===row.articleId);
 return {bot,guide};
}
test("synthetic correction reaches real retrieval and Mini App adapters, replay, expiry and rollback",()=>{
 const before=readBoth(manifest);
 assert.equal(before.bot.text,row.en);
 const next=previewCorrection(input);
 assert.doesNotMatch(JSON.stringify(next),/private-|private guest|incorrect entrance/);
 const {bot,guide}=readBoth(next);
 assert.equal(bot.text,translations.en);
 assert.equal(guide.e[0],bot.text);
 assert.equal(guide.r[0],translations.ru);
 assert.equal(guide.source,bot.source);
 assert.equal(guide.sharedVersion,next.version);
 assert.deepEqual(previewCorrection(input),next);
 assert.deepEqual(readBoth(next,"2026-12-20"),{bot:undefined,guide:undefined});
 assert.deepEqual(readBoth(manifest),before);
});
for(const [path,value] of [
 ["research.review_status","pending"],["research.review_status","retired"],["research.record.contains_pii",true],
 ["research.record.audience","staff"],["research.record.source.url","https://example.invalid"],
 ["research.ru_review_needed",true],["research.source_verified","2026-12-14"],["research.recheck_by",today],
 ["research.location","pq"],["replyCase.status","draft"],["replyCase.needs_owner_decision",true],
 ["template.active",false],["template.source_case_id","wrong"],["translations.vi","changed after approval"],
 ["translations.ru","data:image/jpeg;base64,AAAA"],["translations.ru","паспорт AB1234567"]
])test("reject "+path+" "+value,()=>{
 const draft=structuredClone(input),keys=path.split("."),last=keys.pop();
 keys.reduce((o,k)=>o[k],draft)[last]=value;
 assert.throws(()=>previewCorrection(draft),/requires review/);
});

test("N6 independent reviewer and time are required",()=>{
 for(const overrides of [{reviewer:null},{reviewer:"editor"},{role:"guest"},{approvedAt:now+1},{piiReviewed:false},{approvedLanguages:{en:true}}])
  assert.throws(()=>reader(()=>({...approval,...overrides}))(input));
});
test("N7 IDs and N8 recomputed client digest do not grant approval",()=>{
 const edit=structuredClone(input);
 edit.translations.ru="Другой вход";
 edit.research.record.review_digest=fingerprint(edit);
 assert.throws(()=>previewCorrection(edit));
 for(const key of ["template","replyCase","research"]){
  const swapped=structuredClone(input);swapped[key].id="other";
  assert.throws(()=>previewCorrection(swapped));
 }
});
test("N9 name cue still fails even if marked reviewed",()=>{
 const edit=structuredClone(input);
 edit.translations.ru="Звоните менеджеру Ивану";
 assert.throws(()=>reader(()=>({...approval,digest:fingerprint(edit)}))(edit));
});
test("N10 rebuild rejects retired and superseded approvals even after rollback",()=>{
 let current=approval;
 const resolve=reader(()=>current);
 const next=resolve(input);
 assert.throws(()=>resolve({...input,manifest:next}));
 current={...approval,active:false};
 assert.throws(()=>resolve(input));
 current={...approval,revision:4,digest:"replacement"};
 assert.throws(()=>resolve(input));
 current=null;
 assert.throws(()=>resolve(input));
});

for(const [lang,question] of [
 ["en","Where can I buy groceries in Da Nang?"],
 ["ru","Где супермаркет в Дананге?"],
 ["vi","Ở Đà Nẵng có siêu thị nào?"],
 ["en","Is there a supermarket in Da Nang near the beach?"]
])test("AI off corrected handler "+question,async()=>{
 const scope={GVS_SHARED_KNOWLEDGE:previewCorrection(input)};
 new Function("globalThis",shared.slice(shared.indexOf("(() => {")))(scope);
 for(const filename of ["ai-first-core.js","consultant.js","service-catalog.js","ai-first-retrieval.js"])
  new Function("globalThis",read(filename))(scope);
 const src=read("api/telegram.js").replace('console.error("GoVietStay Assistant V8 webhook error");',"throw error;").replace(/^import .+;\s*$/gm,"").replace("export default async function handler","async function handler").replace("export function offlineTelegramReview","function offlineTelegramReview");
 const sent=[];
 const fetcher=async(url,opts)=>{
  if(String(url)==="https://api.telegram.org/botmock/sendChatAction")return {ok:true,json:async()=>({ok:true})};
  assert.ok(String(url).startsWith("https://api.telegram.org/botmock/sendMessage"));
  sent.push(JSON.parse(opts.body).text);
  return {ok:true,json:async()=>({ok:true})};
 };
 class Fixed extends Date{constructor(...args){super(...(args.length?args:[now]))}static now(){return now}}
 const handler=new Function("globalThis","process","fetch","Date",src+"\nreturn handler")(scope,
  {env:{VERCEL_ENV:"production",TELEGRAM_BOT_TOKEN:"mock",TELEGRAM_WEBHOOK_SECRET:"mock",GVS_AI_ENABLED:"0"}},fetcher,Fixed);
 await handler({method:"POST",headers:{"x-telegram-bot-api-secret-token":"mock"},body:{update_id:333,
  message:{message_id:1,text:question,chat:{id:12345,type:"private"},from:{id:12345,language_code:lang}}}},
  {status(){return this},json(x){return x}});
 assert.equal(sent.length,1);
 assert.ok(sent[0].includes(translations[lang]),sent[0]);
});

test("reviewed replay, withdrawal with cached guide, explicit base rollback",()=>{
 let decision=approval;
 const project=scopedCorrection({base:manifest,target:id,readCurrent:()=>decision,clock:()=>now});
 const corrected=readBoth(project(input));
 assert.equal(corrected.guide.e[0],translations.en);
 assert.equal(corrected.bot.text,translations.en);
 const prior=[corrected.guide];
 const missing={bot:undefined,guide:undefined};
 for(const override of [{active:false},{baseVersion:"other"},{digest:"superseded"}]){
  decision={...approval,...override};
  assert.deepEqual(readBoth(project(input),today,prior),missing);
 }
 decision=approval;
 const changed=structuredClone(input);
 changed.manifest.records.find(r=>r.id===id).source="https://example.invalid/changed";
 assert.deepEqual(readBoth(project(changed),today,prior),missing);
 assert.deepEqual(readBoth(manifest,today,prior),readBoth(manifest));
});
for(const patch of [{audience:"staff"},{review_status:"retired"},{review_status:"pending"},{contains_pii:true},{source_verified:false},{status:"pending"},{duplicate:true}]){
 test("reject at manifest load on both paths "+JSON.stringify(patch),()=>{
  const data=previewCorrection(input);
  const r=data.records.find(x=>x.id===id);
  if(patch.duplicate)data.records.push({...r,id:"another"});
  else Object.assign(r,patch);
  assert.deepEqual(readBoth(data),{bot:undefined,guide:undefined});
 });
}
