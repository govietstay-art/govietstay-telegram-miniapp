import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const source=readFileSync(new URL("../api/telegram.js",import.meta.url),"utf8");
const factory=new Function("process","fetch","identityPresent",source.slice(source.indexOf("async function guestStorage"),source.indexOf("// Inform guests"))+";return guestStorage");
const token="test-only",scope={verified:true,token,subject:"ci-guest-a",expires:Date.now()+60000};
const fixture={destination:"Da Nang",days:2,party:"solo",preferences:[]};
const url="https://chzwudzcocljcadlayus.supabase.co/functions/v1/gvs-guest-ai-session";
const env={VERCEL_ENV:"preview",GVS_CI_STAGE_PROJECT:"chzwudzcocljcadlayus",GVS_CI_STAGE_ENDPOINT:url,GVS_CI_STAGE_ENABLED:"1"};
async function run(overrides={},principal=scope,response={},payload={op:"load"}){
 const calls=[];
 const transport=factory({env:{...env,...overrides}},async (endpoint,opts)=>{
  calls.push(endpoint);assert.equal(opts.redirect,"error");
  return {url:endpoint,ok:true,json:async()=>({ok:true,version:1,epoch:payload.op==="load"||payload.op==="save"?1:payload.epoch+1,subject:scope.subject,enabled:payload.op!=="off",learning_consent:payload.op==="grant",facts:payload.op==="save"?payload.facts:null}),...response};
 },x=>x===token);
 return {result:await transport(token,payload,principal),calls};
}
test("no network unless project, endpoint, identity and preview opt-in match",async()=>{
 for(const change of [{VERCEL_ENV:"development"},{VERCEL_ENV:undefined},{GVS_CI_STAGE_ENABLED:"0"},
 {GVS_CI_STAGE_PROJECT:""},{GVS_CI_STAGE_PROJECT:"wrong"},{GVS_CI_STAGE_ENDPOINT:url.replace("chzwudzcocljcadlayus","vscffgnxaexestnayvae")},
 {GVS_CI_STAGE_ENDPOINT:url+".evil"},{GVS_CI_STAGE_ENDPOINT:"https://example.invalid/"}])
  assert.deepEqual((await run(change)).calls,[]);
 for(const bad of [null,{verified:false},{...scope,token:"other"},{...scope,subject:"stranger"},{...scope,expires:1}])
  assert.deepEqual((await run({},bad)).calls,[]);
 assert.deepEqual((await run({},scope,{},{op:"load",actor:123})).calls,[]);
});
test("approved synthetic scope, redirects, subject mismatch and legacy route",async()=>{
 const ok=await run();assert.equal(ok.result.ok,true);assert.deepEqual(ok.calls,[url]);
 for(const bad of [{redirected:true},{url:"https://example.invalid/"},{json:async()=>({ok:true,version:1,subject:"other",epoch:1})}])
  assert.equal((await run({},scope,bad)).result.ok,false);
 assert.deepEqual((await run({VERCEL_ENV:"production"})).calls,[url.replace("chzwudzcocljcadlayus","vscffgnxaexestnayvae")]);
});
test("nonproduction webhook stops before callback, model, storage and delivery",async()=>{
 const handler=(await import("../api/telegram.js")).default;
 globalThis.fetch=()=>assert.fail("outbound");
 for(const mode of ["preview","development"]){
  process.env.VERCEL_ENV=mode;
  let status;
  await handler({method:"POST",headers:{},get body(){assert.fail("processed")}},
   {status(n){status=n;return this},json(){}});
  assert.equal(status,403);
 }
});


test("staging mutation requires bounded revision, epoch and update before network",async()=>{
 const valid={op:"save",expected:0,epoch:1,update:10,facts:fixture};
 for(const bad of [{expected:undefined},{epoch:undefined},{update:undefined},{expected:-1},{epoch:1.5},{update:-1},{expected:Number.MAX_SAFE_INTEGER}]){
  assert.deepEqual((await run({},scope,{}, {...valid,...bad})).calls,[]);
 }
 assert.equal((await run({},scope,{},valid)).result.ok,true);
});
test("staging mutation rejects stale and mismatched response epochs or revisions",async()=>{
 const save={op:"save",expected:0,epoch:1,update:10,facts:fixture};
 for(const result of [{version:0,epoch:1},{version:2,epoch:1},{version:1,epoch:0},{version:1,epoch:2}]){
  const r=await run({},scope,{json:async()=>({ok:true,subject:scope.subject,enabled:true,learning_consent:false,facts:null,...result})},save);
  assert.equal(r.result.ok,false);
 }
 const grant={op:"grant",expected:0,epoch:1,update:10};
 assert.equal((await run({},scope,{json:async()=>({ok:true,version:1,epoch:2,subject:scope.subject,enabled:true,learning_consent:true,facts:null})},grant)).result.ok,true);
 assert.equal((await run({},scope,{json:async()=>({ok:true,version:1,epoch:1,subject:scope.subject,enabled:true,learning_consent:true,facts:null})},grant)).result.ok,false);
});
test("staging response is rejected when synthetic authority expires during fetch",async()=>{
 const mutable={...scope,expires:Date.now()+60000};
 const r=await run({},mutable,{json:async()=>{mutable.expires=1;return {ok:true,version:1,epoch:1,subject:scope.subject,enabled:true,learning_consent:false,facts:null}}});
 assert.equal(r.result.ok,false);
});

test("stage accepts only synthetic facts and no extra load or consent fields",async()=>{
 const save={op:"save",expected:0,epoch:1,update:10,facts:fixture};
 for(const facts of [undefined,null,{...fixture,destination:"Phu Quoc"},{...fixture,days:7},{...fixture,preferences:["private"]},{...fixture,guest:"synthetic-private"}]){
  assert.deepEqual((await run({},scope,{}, {...save,facts})).calls,[]);
 }
 assert.deepEqual((await run({},scope,{},{op:"load",facts:fixture})).calls,[]);
 assert.deepEqual((await run({},scope,{},{...save,op:"grant"})).calls,[]);
 assert.equal((await run({},scope,{},save)).result.ok,true);
});
test("stage rejects malformed or nonfixture response data",async()=>{
 const base={ok:true,version:1,epoch:1,subject:scope.subject,enabled:true,learning_consent:false,facts:null};
 for(const bad of [{facts:{...fixture,destination:"private"}},{facts:undefined},{enabled:undefined},{learning_consent:undefined},{enabled:false,learning_consent:true},{enabled:false,facts:fixture},{extra:"synthetic-private"}]){
  assert.equal((await run({},scope,{json:async()=>({...base,...bad})})).result.ok,false);
 }
 assert.equal((await run({},scope,{json:async()=>({...base,facts:fixture})})).result.ok,true);
});

test("stage consent transitions require the exact resulting state",async()=>{
 const base={ok:true,version:1,epoch:2,subject:scope.subject,enabled:true,learning_consent:false,facts:null};
 for(const [op,bad] of [
  ["on",{enabled:false}],["on",{learning_consent:true}],["off",{enabled:true}],
  ["grant",{learning_consent:false}],["clear",{learning_consent:true}],["revoke",{learning_consent:true}],
  ["revoke",{facts:fixture}],["clear",{facts:fixture}],["grant",{learning_consent:true,facts:fixture}]
 ]){
  const req={op,expected:0,epoch:1,update:10};
  assert.equal((await run({},scope,{json:async()=>({...base,...bad})},req)).result.ok,false,op);
 }
 for(const op of ["on","off","grant","revoke","clear"]){
  assert.equal((await run({},scope,{}, {op,expected:0,epoch:1,update:10})).result.ok,true,op);
 }
});
test("stage save rejects missing, different or disabled returned facts",async()=>{
 const req={op:"save",expected:0,epoch:1,update:10,facts:fixture};
 const base={ok:true,version:1,epoch:1,subject:scope.subject,enabled:true,learning_consent:false,facts:fixture};
 for(const bad of [{facts:null},{facts:{...fixture,destination:"Hanoi"}},{enabled:false,facts:null}]){
  assert.equal((await run({},scope,{json:async()=>({...base,...bad})},req)).result.ok,false);
 }
 assert.equal((await run({},scope,{},req)).result.ok,true);
});
