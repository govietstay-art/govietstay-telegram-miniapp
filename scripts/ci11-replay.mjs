// Node 24 offline only. GVS_OPS points to trusted Ops #21 and GVS_SITE to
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
assert.equal(sha(readFileSync(file)),"5bf0177419c7bd9c2a7c6e5ea51213e9150633a6e52b1a2ceeee5498b368f8cb");
const {preview,guestSummary,applicability,reservePreview,paymentPreview}=await import(pathToFileURL(file).href);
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
const product={conditions:{includes:["ride"],excludes:["food"],depositPercent:30},productId:"fixture",destination:terms.region,private:true,guideLanguages:["en"],price};
const request={language:"en",destination:terms.region,arrival:"2027-01-13",departure:"2027-01-14",adults:2,childAges:[],interests:[],transport:terms.transport};
const itinerary="trip1";
const localized={vi:{includes:["Xe"],excludes:["Ăn"]}};
const retail={localized,depositBps:3000,fixedTotal:1000000,commercialApproved:true,
 applicability:applicability({request,terms,product,itinerary}),terms,approved:true,currency:"VND",version:"r1",start:"2027-01-01",end:"2027-01-31",validUntil:expiry,priceVersion:sha(JSON.stringify(price))};
const auth=globalThis.GVS_CI_PREVIEW.authority(),guest=auth.issue(),other=auth.issue();
auth.grant(guest,1,expiry,now);
auth.grant(other,1,expiry,now);
// Load only the checked-in pure trip parser, without webhook side effects.
const source=readFileSync(new URL("../api/telegram.js",import.meta.url),"utf8");
const start=source.indexOf("const GVS_TRIP_CONTEXT =");
const end=source.indexOf("// Separate server-authorized",start);
assert.ok(start>=0 && end>start);
const engine=new Function(source.slice(start,end)+"\nreturn GVS_TRIP_CONTEXT;")();
const sessions=globalThis.GVS_CI_PREVIEW.sessions(engine,auth);
sessions.remember(guest,"Two adults in Da Nang for 2 days",now,1);
function issue(identity,overrides={}){
 const trip=sessions.read(identity,now);
 if(identity!==guest||trip?.destination!=="Da Nang"||trip.party!=="two travelers"||trip.days!==2)return null;
 return preview(planner,{epoch:auth.current(identity,now).epoch,itinerary,actor:"fixture",booking:"fixture",revision:"v1",channel:"telegram",
  riskCleared:true,terms,request,product,now,expiry,retail,...overrides});
}
function quote(identity,overrides){
 const q=issue(identity,overrides);
 return q?guestSummary(q,"vi"):null;
}
const expected={label:"Báo giá",amount:1000000,currency:"VND",expires:expiry,...localized.vi};
assert.deepEqual(quote(guest),expected);
assert.deepEqual(quote(guest),expected);
assert.equal(quote(other),null);
for(const invalid of [{expiry:now},{riskCleared:false},{retail:{...retail,approved:false}},
 {retail:{...retail,currency:"USD"}},{request:{...request,adults:3}},{retail:{...retail,priceVersion:"old"}}])
 assert.equal(quote(guest,invalid),null);
const old=issue(guest);
auth.revoke(guest,2);
auth.grant(guest,3,expiry,now);
assert.equal(quote(guest),null);
sessions.remember(guest,"Two adults in Da Nang for 2 days",now,3);
const current=issue(guest);
assert.notEqual(old.version,current.version);
const stale={...old,epoch:auth.current(guest,now).epoch,requested:true,language:"vi",consented:true,accepted:true,
 eligible:true,supplierRequired:false,link:{id:"test",booking_id:old.booking,amount_vnd:old.deposit,currency:"VND",
 provider:"vietqr",status:"active",purpose:"deposit",expires_at:expiry}};
assert.equal(reservePreview(old,{now,readRequest:()=>stale,claimOnce:()=>assert.fail()}).state,"review");
assert.equal(paymentPreview(old,{now,readBinding:()=>stale}).state,"review");
sessions.clear(guest,now);
assert.equal(quote(guest),null);
console.log(JSON.stringify({synthetic:true,quote:expected,paymentEnabled:false}));
