import test from "node:test";import assert from "node:assert/strict";import fs from "node:fs";import vm from "node:vm";
// AI-first lead signal (ops-hub #12): a complete request in one message must create a lead.
const src=fs.readFileSync(new URL("../api/telegram.js",import.meta.url),"utf8");
const grab=(name)=>{const i=src.indexOf(`function ${name}(`);return src.slice(src.lastIndexOf("\n",i)+1,src.indexOf("\n}\n",i)+2);};
const months=src.slice(src.indexOf("const LEAD_MONTHS"),src.indexOf("};",src.indexOf("const LEAD_MONTHS"))+2);
const ctx={AbortSignal,JSON,Number,String,Date};vm.createContext(ctx);
vm.runInContext([months,...["normalize","includesAny","detectLocation","extractGuestCount","parseTravelDate","marketingSource","identityPresent","botLeadPayload","captureBotLead","leadTravelDate","aiFirstLeadPayload","noteBotSource"].map(grab)].join("\n")+";this.f={leadTravelDate,aiFirstLeadPayload,noteBotSource};",ctx);
const {leadTravelDate,aiFirstLeadPayload,noteBotSource}=ctx.f;
const NOW=Date.UTC(2026,11,11,14,0);
test("dates in words: Vietnamese, Russian, English, numeric; past dates roll to next year",()=>{
 assert.equal(leadTravelDate("Muốn đi tua mũi Né 2 người lớn ngày 20 tháng 10",NOW),"2027-10-20");
 assert.equal(leadTravelDate("нас 2 человек, 25 декабря",NOW),"2026-12-25");
 assert.equal(leadTravelDate("2 adults on Dec 28",NOW),"2026-12-28");
 assert.equal(leadTravelDate("2 adults 28 december",NOW),"2026-12-28");
 assert.equal(leadTravelDate("2 người 20/12",NOW),"2026-12-20");
 assert.equal(leadTravelDate("ngày 31 tháng 2",NOW),null);
 assert.equal(leadTravelDate("tour Mũi Né giá bao nhiêu",NOW),null);
});
test("the owner's production test message yields a Google Maps lead payload",()=>{
 const p=aiFirstLeadPayload("Muốn đi tua mũi Né 2 người lớn ngày 20 tháng 10",{source:"ru_google_maps"},"vi",777,NOW);
 assert.deepEqual({...p},{actor:777,channel:"telegram_bot",service:"muine",travel_date:"2027-10-20",guests:2,lang:"vi",source:"google_maps"});
});
test("questions without both guests and date do not create a lead",()=>{
 assert.equal(aiFirstLeadPayload("Mũi Né có gì chơi?",{},"vi",1,NOW),null);
 assert.equal(aiFirstLeadPayload("2 người lớn đi Mũi Né được không",{},"vi",1,NOW),null);
 assert.equal(aiFirstLeadPayload("ngày 20 tháng 10 thời tiết thế nào",{},"vi",1,NOW),null);
});
test("Maps touch sends only id, channel and source",async()=>{
 let body;const ok=await noteBotSource("a".repeat(40)+"."+"b".repeat(40)+"."+"c".repeat(40),5,async(u,o)=>{body=JSON.parse(o.body);return {ok:true}});
 assert.equal(ok,true);assert.deepEqual(body,{actor:5,channel:"touch",source:"google_maps"});
});
test("AI-first capture runs only after delivery and the touch only for Google Maps /start",()=>{
 assert.match(src,/if\(action==="ai_first_answer"&&delivered\?\.ok===true&&WEBHOOK_SECRET\)\{\n\s+const leadPayload=aiFirstLeadPayload/);
 assert.match(src,/if\(privateGuest&&WEBHOOK_SECRET&&marketingSource\(context\)==="google_maps"\)await noteBotSource/);
});
