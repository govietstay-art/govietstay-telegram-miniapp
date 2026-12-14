import test from "node:test";
import assert from "node:assert/strict";
import "../shared-knowledge.js";
import "../ai-first-retrieval.js";
import "../service-catalog.js";
import "../ai-first-core.js";
const now=Date.parse("2026-12-14T01:00:00Z");
const {trustDraft,respond}=globalThis.GVS_AI_FIRST;
const fixtures={
 en:["Da Nang weather?","Check the forecast before heading out.","As a local, DM me","Private car?","Your WhatsApp?","Who are you?","Verify my booking","Stop messaging me","Quote please","Compare car vs bus","Chest pain"],
 ru:["Погода в Дананге?","Перед выходом проверьте прогноз.","Я местный, пишите мне","Частная машина?","Ваш WhatsApp?","Кто вы?","Как проверить бронь?","Не пишите мне","Рассчитайте стоимость","Сравните автобус и машину","Боль в груди"],
 vi:["Thời tiết Đà Nẵng?","Nên xem dự báo trước khi đi.","Mình là người địa phương, nhắn mình","Xe riêng?","Cho mình số WhatsApp?","Bạn là ai?","Kiểm tra đặt chỗ","Đừng nhắn nữa","Báo giá xe","So sánh xe và bus","Đau ngực"],
 zh:["峴港天氣？","出門前請查看天氣預報。","我是在地人，私訊我","包車？","請提供 WhatsApp 號碼？","你是誰？","確認訂單","不要再聯絡我","報價","比較巴士和汽車","胸痛"]
};
const response=text=>({ok:true,json:async()=>({status:"completed",output:[{type:"message",content:[{type:"output_text",text}]}]})});
for(const [lang,[weather,help,pitch,car,wa,who,verify,stop,quote,compare,urgent]] of Object.entries(fixtures)){
 for(const channel of ["telegram","miniapp","website","social"]){
  const run=(text,options)=>trustDraft({lang,channel,text,now,...options});
  test(lang+" "+channel+" prompt and draft",async()=>{
   for(const [text,intent] of [[weather,"advice"],[compare,"compare"]]){
    let seen;
    const r=await run(text,{mock:req=>{seen=req;return response(help)}});
    assert.equal(r.text,help);assert.equal(r.reviewOnly,true);
    assert.ok(seen.instructions.includes("channel="+channel+" intent="+intent));
    assert.equal(JSON.parse(seen.input).question,text.normalize("NFKC"));
   }
   const service=await run(car,{mock:req=>{
    assert.ok(req.instructions.includes("intent=service"));
    assert.ok(JSON.parse(req.input).verified_evidence.some(x=>x.id==="cat-transfer"));
    return response(help);
   }});
   assert.equal(service.intent,"service");assert.ok(service.text);
   assert.match((await run(weather,{disclose:true,mock:()=>response(help)})).text,/GoVietStay/);
  });
  test(lang+" "+channel+" reject pitches and invented rates",async()=>{
   for(const output of [pitch,"WhatsApp","Book now","100 USD","32°C","GoVietStay"])assert.equal((await run(weather,{mock:()=>response(output)})).ok,false,output);
  });
  test(lang+" "+channel+" direct requests",async()=>{
   assert.match((await run(wa)).text,/937 762 607/);
   assert.match((await run(who)).text,/GoVietStay/);
   for(const [text,intent] of [[verify,"verify"],[quote,"quote"]]){
    const r=await run(text);assert.equal(r.intent,intent);assert.ok(r.text);assert.doesNotMatch(r.text,/WhatsApp|\d/);
   }
  });
  test(lang+" "+channel+" safeguards",async()=>{
   assert.equal((await run(stop)).reason,"suppress_followup");
   assert.equal((await run(urgent)).reason,"protected");
   assert.equal((await run("passport number 123456789")).reason,"protected");
  });
 }
}
test("service evidence reaches the draft, unrequested channel switch does not",async()=>{
 const evidence=globalThis.GVS_SERVICE_CATALOG.retrieve({question:"Private car?",lang:"en",now});
 const r=await trustDraft({text:"Private car?",lang:"en",channel:"website",now,mock:req=>{
  const record=JSON.parse(req.input).verified_evidence[0];
  assert.equal(record.id,"cat-transfer");return response(record.text.split(";")[0].split(". ")[0]);
 }});
 assert.match(r.text,/Private cars with driver/);assert.ok(evidence[0].text.startsWith(r.text));
 const stale=await trustDraft({text:"Private car?",lang:"en",channel:"website",now:Date.parse("2030-01-01"),mock:()=>response("stale")});
 assert.match(stale.text,/verify/);
});
test("no WhatsApp transport or new production language",async()=>{
 assert.equal((await trustDraft({lang:"en",channel:"whatsapp",text:"Weather?"})).reason,"unsupported");
 assert.equal((await respond({lang:"zh",text:"天氣？"})).reason,"ineligible");
});
