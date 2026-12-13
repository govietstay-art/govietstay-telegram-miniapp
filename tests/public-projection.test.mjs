import test from "node:test";
import assert from "node:assert/strict";
import "../shared-knowledge.js";
import "../ai-first-retrieval.js";
const {records,version}=globalThis.GVS_SHARED_KNOWLEDGE;
const dn=records.find(x=>x.city==="dn"&&x.category==="supermarket");
const now=Date.parse("2026-12-13T05:00Z");
const merge=globalThis.GVS_MERGE_GUIDES;
function both(rows,v=version,time=now){
 const bot=globalThis.GVS_AI_RETRIEVAL.retrieve({records:rows,version:v,now:time,question:"supermarket in Da Nang",lang:"en"});
 const app=merge([],{records:rows,version:v},time);
 return [bot.length,app.length];
}
test("exact public release",()=>assert.deepEqual(both([dn]),[1,1]));
test("expired release",()=>assert.deepEqual(both([dn],version,Date.parse(dn.reviewBy)),[0,0]));
test("version mismatch",()=>assert.deepEqual(both([dn],"other"),[0,0]));
test("conflicting article IDs",()=>assert.deepEqual(both([dn,{...dn,id:"different"}]),[0,0]));
for(const patch of [{audience:"staff"},{review_status:"pending"},{review_status:"retired"},{contains_pii:true},{source:"https://example.invalid/"},{source_verified:false},{}])
 test("untrusted projection "+JSON.stringify(patch),()=>assert.deepEqual(both([{...dn,...patch}]),[0,0]));
test("withdrawal removes projected guides outside aliases and keeps unrelated legacy",()=>{
 const row=records.find(r=>r.category==="sim");
 const old=merge([],{version,records:[row]},now);
 assert.equal(old.length,1);
 const unrelated={id:"unrelated"};
 assert.deepEqual(merge([...old,unrelated],{version,records:[]},now),[unrelated]);
});
