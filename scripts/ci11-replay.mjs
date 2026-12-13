// Node 24 offline only. GVS_OPS points to trusted Ops #20 and GVS_SITE to
// the reviewed website checkout. No webhook imports or live rates.
import {registerHooks} from "node:module";
import {readFileSync} from "node:fs";
import {resolve} from "node:path";
import {pathToFileURL} from "node:url";
import {createHash} from "node:crypto";
import assert from "node:assert/strict";
import "../ci-preview.js";

const file=resolve(process.env.GVS_OPS,"scripts/quote-preview.mjs");
const sha=x=>createHash("sha256").update(x).digest("hex");
assert.equal(sha(readFileSync(file)),"6e50d30337c51321c22bd5436002679e517cbaad03daa8843fa3a1317371444a");
const {preview,guestSummary}=await import(pathToFileURL(file).href);
const root=pathToFileURL(resolve(process.env.GVS_SITE,"lib/planner")+"/").href;
registerHooks({resolve(s,c,next){
 if(c.parentURL?.startsWith(root)&&["./contract","./validate"].includes(s))return next(s+".ts",c);
 return next(s,c);
}});
const planner={...await import(root+"engine.ts"),...await import(root+"validate.ts")};
const now=Date.parse("2026-12-13T04:00Z"),expiry=now+3600000;
const terms={product:"fixture",variant:"A",region:"da-nang",season:"winter",mode:"private",adults:2,
 ages:[],heights:[],childPolicy:"height",vehicle:"van",guide:"en",inclusions:"A",exclusions:"B",transport:"private_car",fees:"included"};
const price={status:"verified",currency:"VND",basis:"per_person",adult:500000,verifiedAt:"2026-12-12"};
const product={productId:"fixture",destination:terms.region,private:true,guideLanguages:["en"],price};
const request={destination:terms.region,arrival:"2027-01-13",departure:"2027-01-14",adults:2,childAges:[],interests:[],transport:terms.transport};
const retail={terms,approved:true,currency:"VND",version:"r1",start:"2027-01-01",end:"2027-01-31",validUntil:expiry,priceVersion:sha(JSON.stringify(price))};
const guest={},other={};
// Load only the checked-in pure trip parser, without webhook side effects.
const source=readFileSync(new URL("../api/telegram.js",import.meta.url),"utf8");
const start=source.indexOf("const GVS_TRIP_CONTEXT =");
const end=source.indexOf("// Separate server-authorized",start);
assert.ok(start>=0 && end>start);
const engine=new Function(source.slice(start,end)+"\nreturn GVS_TRIP_CONTEXT;")();
const sessions=globalThis.GVS_CI_PREVIEW.sessions(engine,id=>id===guest||id===other);
sessions.remember(guest,"Two adults in Da Nang for 2 days",now);
function quote(identity,overrides={}){
 const trip=sessions.read(identity,now);
 if(trip?.destination!=="Da Nang"||trip.party!=="two travelers"||trip.days!==2)return null;
 const q=preview(planner,{actor:"fixture",booking:"fixture",revision:"v1",channel:"telegram",
  riskCleared:true,terms,request,product,now,expiry,retail,...overrides});
 return guestSummary(q,"vi");
}
const expected={label:"Báo giá",amount:1000000,currency:"VND",expires:expiry};
assert.deepEqual(quote(guest),expected);
assert.deepEqual(quote(guest),expected);
assert.equal(quote(other),null);
for(const invalid of [{expiry:now},{riskCleared:false},{retail:{...retail,approved:false}},
 {retail:{...retail,currency:"USD"}},{request:{...request,adults:3}},{retail:{...retail,priceVersion:"old"}}])
 assert.equal(quote(guest,invalid),null);
sessions.clear(guest);
assert.equal(quote(guest),null);
console.log(JSON.stringify({synthetic:true,quote:expected,paymentEnabled:false}));
