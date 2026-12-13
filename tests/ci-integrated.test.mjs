// New integration checks, not the external persona suite.
import test from "node:test";
import assert from "node:assert/strict";
process.env.TELEGRAM_BOT_TOKEN="mock";
const {default:handler}=await import("../api/telegram.js");
const branch="feature/chatgpt/ci-consent-epoch";
async function page(params={},env="preview",ref=branch,disabled="0"){
 Object.assign(process.env,{VERCEL_ENV:env,VERCEL_GIT_COMMIT_REF:ref,GVS_CI_PREVIEW_DISABLED:disabled});
 const response={headers:{},status(x){this.code=x;return this},setHeader(k,v){this.headers[k]=v},send(body){this.body=body},end(){}};
 await handler({method:"GET",query:{ci:"1",...params}},response);
 return response;
}
for(const lang of ["ru","en"])for(const [city,id] of [["Da Nang","010"],["Nha Trang","009"],["Hanoi","013"],["Mui Ne","011"],["Ho Chi Minh City","012"]]){
 test("matched public source "+city+" "+lang,async()=>{
  const r=await page({lang,city});
  assert.equal(r.code,200);assert.ok(r.body.includes("P2-S3-"+id));
  assert.match(r.headers["Cache-Control"],/no-store/);
 });
}
for(const mode of ["clear","expired","declined","unknown","revoked","other","withdraw","regrant"]){
 test("no evidence after "+mode,async()=>{
  const r=await page({mode});
  assert.doesNotMatch(r.body,/P2-S3-|Nại Nam/);
  assert.match(r.body,/KHÔNG ĐƯA RA/);
 });
}
test("destination override, no carryover, no query reflection",async()=>{
 assert.match((await page({mode:"switch"})).body,/P2-S3-013/);
 assert.match((await page()).body,/P2-S3-010/);
 assert.doesNotMatch((await page({city:"Hue"})).body,/P2-S3-/);
 assert.doesNotMatch((await page({city:"<script>private",actor:"private"})).body,/private/);
});
test("production, unrelated previews and rollback disable the demo",async()=>{
 for(const args of [["production"],["preview","main"],["preview",branch,"1"]])
  assert.equal((await page({},...args)).code,404);
});
function fixture(){
 const {authority,sessions}=globalThis.GVS_CI_PREVIEW;
 const auth=authority(),guest=auth.issue(),other=auth.issue();
 const engine={prepare:destination=>({destination}),facts:x=>x};
 const a=sessions(engine,auth),b=sessions(engine,auth);
 assert.equal(a.remember(guest,"Da Nang",1,0),false);
 auth.grant(guest,1,100,1);
 auth.grant(other,1,100,1);
 assert.ok(a.remember(guest,"Da Nang",2,1));
 assert.equal(b.read(guest,3).destination,"Da Nang");
 assert.equal(b.read(other,3),null);
 assert.equal(b.read({},3),null);
 return {auth,a,b,guest};
}
test("server identity, withdrawal then regrant without intermediate access",()=>{
 const {auth,a,b,guest}=fixture();
 assert.ok(auth.revoke(guest,2));
 assert.ok(auth.grant(guest,3,100,4));
 assert.equal(b.read(guest,5),null);
 assert.equal(a.remember(guest,"old",6,1),false);
 assert.ok(b.remember(guest,"new",7,3));
 assert.equal(auth.revoke(guest,2),false);
 assert.equal(auth.grant(guest,2,100,8),false);
 assert.equal(a.read(guest,9).destination,"new");
});
test("expired epoch and delayed grant fail closed",()=>{
 const {auth,a,b,guest}=fixture();
 assert.equal(auth.grant(guest,2,4,5),false);
 assert.equal(a.read(guest,6),null);
 assert.equal(auth.grant(guest,1,100,7),false);
 auth.grant(guest,3,10,8);
 a.remember(guest,"new",9,3);
 assert.equal(b.read(guest,10),null);
 assert.equal(a.read(guest,9),null);
});
test("clear invalidates outstanding writers across adapters",()=>{
 const {a,b,guest}=fixture();
 b.clear(guest,4);
 assert.equal(a.remember(guest,"old",5,1),false);
 assert.equal(a.read(guest,6),null);
});
