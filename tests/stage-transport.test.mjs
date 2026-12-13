import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const source=readFileSync(new URL("../api/telegram.js",import.meta.url),"utf8");
const factory=new Function("process","fetch","identityPresent",source.slice(source.indexOf("async function guestStorage"),source.indexOf("// Inform guests"))+";return guestStorage");
const token="test-only",scope={verified:true,token,subject:"ci-guest-a",expires:Date.now()+60000};
const url="https://chzwudzcocljcadlayus.supabase.co/functions/v1/gvs-guest-ai-session";
const env={VERCEL_ENV:"preview",GVS_CI_STAGE_PROJECT:"chzwudzcocljcadlayus",GVS_CI_STAGE_ENDPOINT:url,GVS_CI_STAGE_ENABLED:"1"};
async function run(overrides={},principal=scope,response={},payload={op:"load"}){
 const calls=[];
 const transport=factory({env:{...env,...overrides}},async (endpoint,opts)=>{
  calls.push(endpoint);assert.equal(opts.redirect,"error");
  return {url:endpoint,ok:true,json:async()=>({ok:true,version:1,epoch:1,subject:scope.subject}),...response};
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
