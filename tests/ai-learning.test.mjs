import {readFileSync} from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";

const source = readFileSync(new URL("../learning-engine.js",import.meta.url),"utf8");
function sandbox(env) {
 const calls=[], logs=[], scope={};
 const fetch=async(url,init)=>{
  calls.push(JSON.parse(init.body));
  return {ok:true};
 };
 new Function("globalThis","process","console","fetch",source)(scope,{env},
  {info:(tag,payload)=>logs.push(JSON.parse(payload)),warn:()=>{}},fetch);
 return {engine:scope.GVS_LEARNING,calls,logs};
}
const synthetic={language:"ru",action:"ai_first_answer",delivered:true,
 topic:"unlisted-identifier",text:"Неправильно, номер AB123456 +84999999999",actor:123456};
const enabled={GVS_AI_FIRST_LEARNING_ENABLED:"1"};
test("AI signals require both permissions and reject protected turns",async()=>{
 for(const env of [{},enabled,{GVS_LEARNING_MODE:"anonymous_log"}]){
  const s=sandbox(env);
  assert.equal(await s.engine.recordAiTurn(synthetic),false);
  assert.deepEqual([...s.logs,...s.calls],[]);
 }
 const s=sandbox({...enabled,GVS_LEARNING_MODE:"anonymous_log"});
 assert.equal(await s.engine.recordAiTurn({...synthetic,action:"ai_first_protected"}),false);
 assert.deepEqual(s.logs,[]);
});
test("mock storage and log receive only the same six aggregate fields",async()=>{
 for(const mode of ["database","anonymous_log"]){
  const s=sandbox({...enabled,GVS_LEARNING_MODE:mode,
    GVS_LEARNING_SUPABASE_URL:"https://example.supabase.co",GVS_LEARNING_SERVER_KEY:"mock"});
  assert.equal(await s.engine.recordAiTurn(synthetic),true);
  assert.deepEqual([...s.calls,...s.logs],[{v:1,language:"ru",topic:"other",
    kind:"negative_feedback",outcome:"answer_attempted",priority:"review"}]);
 }
});
test("handoff, provider failure and delivery failure cannot reinforce a reply",()=>{
 const {engine}=sandbox({});
 for(const action of ["catalog_handoff","ai_first_unavailable","ai_first_answer"]){
  const delivered=action!=="ai_first_answer";
  const result=engine.classifyLearning({action,delivered,text:"Спасибо!"});
  assert.equal(result.outcome,delivered?"unanswered":"delivery_failed");
  assert.equal(result.priority,"review");
 }
});
