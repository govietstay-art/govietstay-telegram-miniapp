import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {fingerprint,previewCorrection} from "../scripts/reviewed-correction.mjs";
import "../shared-knowledge.js";
const read=path=>readFileSync(new URL("../"+path,import.meta.url),"utf8");
const html=read("index.html"),shared=read("shared-knowledge.js");
const merge=new Function("shared","now",html.slice(html.indexOf("function mergeSharedGuides("),html.indexOf("const guideArticles="))+"\nreturn mergeSharedGuides([],shared,now)");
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
   target_id:id,template_id:"private-template",review_digest:fingerprint(row,translations)}}};
function readBoth(data,date=today){
 const scope={GVS_SHARED_KNOWLEDGE:structuredClone(data)};
 new Function("globalThis",shared.slice(shared.indexOf("(() => {")))(scope);
 new Function("globalThis",read("ai-first-retrieval.js"))(scope);
 const now=Date.parse(date+"T05:00:00Z"),m=scope.GVS_SHARED_KNOWLEDGE;
 const bot=scope.GVS_AI_RETRIEVAL.retrieve({question:"Where can I buy groceries in Da Nang?",lang:"en",records:m.records,now}).find(x=>x.id===id);
 const guide=merge(m,now).find(x=>x.id===row.articleId);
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
 assert.equal(previewCorrection({...input,manifest:next}),next);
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
