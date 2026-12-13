// New integration checks, not the external persona suite.
import test from "node:test";
import assert from "node:assert/strict";
process.env.TELEGRAM_BOT_TOKEN="mock";
const {default:handler}=await import("../api/telegram.js");
const branch="feature/chatgpt/ci-integrated-preview";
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
for(const mode of ["clear","expired","declined","unknown","revoked"]){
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
