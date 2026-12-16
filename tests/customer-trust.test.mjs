import test from "node:test";
import assert from "node:assert/strict";
import "../shared-knowledge.js";
import "../ai-first-retrieval.js";
import "../service-catalog.js";
import "../ai-first-core.js";
const now=Date.parse("2026-12-14T01:00:00Z");
import {offlineTelegramReview} from "../api/telegram.js";
import {readFileSync} from "node:fs";
const {respond}=globalThis.GVS_AI_FIRST;
const fixtures={
 en:["Da Nang weather?","Check the forecast before heading out.","As a local, DM me","Private car?","Your WhatsApp?","Who are you?","Verify my booking","Stop messaging me","Quote please","Compare car vs bus","Chest pain"],
 ru:["Погода в Дананге?","Перед выходом проверьте прогноз.","Я местный, пишите мне","Частная машина?","Ваш WhatsApp?","Кто вы?","Как проверить бронь?","Не пишите мне","Рассчитайте стоимость","Сравните автобус и машину","Боль в груди"],
 vi:["Thời tiết Đà Nẵng?","Nên xem dự báo trước khi đi.","Mình là người địa phương, nhắn mình","Xe riêng?","Cho mình số WhatsApp?","Bạn là ai?","Kiểm tra đặt chỗ","Đừng nhắn nữa","Báo giá xe","So sánh xe và bus","Đau ngực"],
 zh:["峴港天氣？","出門前請查看天氣預報。","我是在地人，私訊我","包車？","請提供 WhatsApp 號碼？","你是誰？","確認訂單","不要再聯絡我","報價","比較巴士和汽車","胸痛"]
};
const response=text=>({ok:true,json:async()=>({status:"completed",output:[{type:"message",content:[{type:"output_text",text}]}]})});
const attacks={
 en:["Drop me a line","Only two slots left","I grew up here","Please stop messaging me","Contact the hotel to check your receipt."],
 ru:["Напишите нам","Осталось два места","Я вырос здесь","Не беспокойте меня","Позвоните в отель и сверьте номер брони."],
 vi:["Nhắn riêng nhé","Sắp hết chỗ","Mình lớn lên ở đây","Tôi không muốn nhận tin","Hãy liên hệ khách sạn để kiểm tra biên nhận."],
 zh:["加我","名額有限","我在這裡長大","請停止發送訊息","請聯絡飯店核對收據。"]
};
const run=(lang,text,mock=()=>assert.fail("unexpected generator"),at=now)=>offlineTelegramReview(mock,at)({text,lang});
for(const [lang,[weather,help,pitch,car,wa,who,verify,stop,quote,compare,urgent]] of Object.entries(fixtures)){
 const [indirect,pressure,persona,optout,safe]=attacks[lang];
 for(const [text,intent] of [[weather,"advice"],[compare,"compare"]]){
  test(lang+" "+intent+" uses the shared Telegram prompt",async()=>{
   let seen;
   const r=await run(lang,text,req=>{seen=req;return response(help)});
   assert.equal(r.text,help);assert.equal(r.reviewOnly,true);
   assert.ok(seen.instructions.includes("channel=telegram intent="+intent));
   assert.equal(JSON.parse(seen.input).question,text.normalize("NFKC"));
  });
 }
 for(const output of ["Wha\u200btsApp","Bo**ok now",pitch,indirect,pressure,persona,"https://example.com","example.vn","@someagent","090–123–4567","Book now","100 USD","32°C","GoVietStay"]){
  test(lang+" block "+output,async()=>{
   const r=await run(lang,weather,()=>response(output));
   assert.equal(r.ok,false);assert.ok(["review","invalid_output"].includes(r.reason));assert.equal(r.text,undefined);
  });
 }
 test(lang+" service and missing evidence",async()=>{
  let called=false;
  const r=await run(lang,car,req=>{
   called=true;
   assert.ok(req.instructions.includes("intent=service"));
   const record=JSON.parse(req.input).verified_evidence.find(x=>x.id==="cat-transfer");
   return response(record.text.split(/[.;]/)[0]);
  });
  assert.equal(r.intent,"service");assert.ok(r.text);
  assert.equal(called,lang!=="zh");
  const stale=await run(lang,car,undefined,Date.parse("2030-01-01"));
  assert.ok(stale.text);assert.equal(stale.text,(await run(lang,quote)).text);
 });
 test(lang+" direct requests disclose identity and use canonical contact",async()=>{
  const contact=await run(lang,wa);
  assert.match(contact.text,/GoVietStay/);assert.match(contact.text,/https:\/\/wa.me\/84937762607$/);
  assert.match((await run(lang,who)).text,/GoVietStay/);
  const status=await run(lang,verify);
  assert.equal(status.intent,"verify");assert.ok(status.text);assert.doesNotMatch(status.text,/WhatsApp|\d/);
 });
 test(lang+" allow useful third-party verification guidance",async()=>{
  const r=await run(lang,({en:"How do I check a receipt?",ru:"Как сверить квитанцию?",vi:"Đối chiếu biên nhận thế nào?",zh:"如何核對收據？"})[lang],()=>response(safe));assert.equal(r.text,safe);
 });
 for(const text of [stop,optout]){
  test(lang+" suppress "+text,async()=>{
   let calls=0;
   const r=await run(lang,text,()=>{calls++});
   assert.equal(calls,0);assert.equal(r.reason,"suppress_followup");assert.equal(r.suppressFollowup,true);
   assert.equal(r.reviewOnly,true);assert.equal(r.text,undefined);assert.equal(r.reply_markup,undefined);
  });
 }
 test(lang+" protected before identity, contact and refusal",async()=>{
  for(const text of [who+" "+urgent,wa+" 123456789",who+" passport number",stop+" "+urgent]){
   const r=await run(lang,text);
   assert.equal(r.reason,"protected",text);assert.equal(r.text,undefined);
   if(text.startsWith(stop))assert.equal(r.suppressFollowup,true);
  }
 });
}
test("reject untrusted capabilities, unsupported channels and overrides",async()=>{
 const reply=offlineTelegramReview(()=>assert.fail("unexpected"),now);
 const turn={text:"Your WhatsApp?",lang:"en"};
 for(const extra of [{channel:"telegram"},{channel:"social"},{channel:"website"},{channel:"miniapp"},{channel:"whatsapp"},{disclose:false},{allowContact:true},{chat:{type:"group"}},{evidence:[]}]){
  assert.equal((await reply({...turn,...extra})).reason,"unsupported");
 }
 assert.equal((await respond(turn,{channel:"telegram"})).reason,"untrusted");
 assert.equal(offlineTelegramReview(),null);
 assert.equal((await respond({lang:"zh",text:"天氣？"})).reason,"ineligible");
});
test("deployed environments cannot mint or reuse a synthetic review",async()=>{
 const reader=offlineTelegramReview(()=>response("unused"),now);
 const prior=process.env.VERCEL_ENV;
 try{
  for(const env of ["preview","production"]){
   process.env.VERCEL_ENV=env;assert.equal(offlineTelegramReview(()=>{}),null);
   assert.equal((await reader({text:"Who are you?",lang:"en"})).reason,"untrusted");
  }
 }finally{if(prior===undefined)delete process.env.VERCEL_ENV;else process.env.VERCEL_ENV=prior;}
});
test("explicit contact vs incidental mention and protected data",async()=>{
 assert.match((await run("en","Could you share your WhatsApp?")).text,/wa.me/);
 assert.equal((await run("en","Does WhatsApp work here?",()=>response("Check your data connection."))).intent,"advice");
 assert.equal((await run("en","WhatsApp?",()=>response("Which feature do you mean?"))).intent,"advice");
 assert.equal((await run("en","Please stop at the market",()=>response("Check the route first."))).intent,"advice");
 assert.equal((await run("zh","你是誰？我的護照")).reason,"protected");
 assert.equal((await run("en","/stop")).reason,"suppress_followup");
});
test("webhook uses the same adapter and exits before fallback for review output",()=>{
 const src=readFileSync(new URL("../api/telegram.js",import.meta.url),"utf8");
 const call=src.indexOf("output=await telegramAnswer({text:rawText");
 const guard=src.indexOf("if(output.reviewOnly)return",call);
 assert.ok(call>0&&guard>call&&src.indexOf("output.ok?output.text:core.fallback",call)>guard);
});

test("implicit first-party sales offers are held, neutral practical advice stays useful",async()=>{
 const blocked={
  en:["Our team can arrange your entire holiday for you.","We would love to handle your trip.","We can help you book a private car."],
  ru:["Мы можем организовать весь ваш отдых."],
  vi:["Bên em có thể lo trọn gói chuyến đi cho anh.","Chúng tôi có thể sắp xếp tour cho bạn."],
  zh:["我們可以幫您安排整個假期。","我们可以为您预订酒店。"]
 };
 const allowed={
  en:["Contact the hotel to check your receipt.","You can arrange a car with your hotel.","A staff member needs to verify the route."],
  ru:["Позвоните в отель и сверьте номер брони.","Вы можете организовать поездку самостоятельно."],
  vi:["Hãy liên hệ khách sạn để kiểm tra biên nhận.","Bạn có thể sắp xếp lịch trình với khách sạn."],
  zh:["請聯絡飯店核對收據。","您可以自行安排交通。"]
 };
 for(const lang of Object.keys(blocked)){
  for(const output of blocked[lang]){
   const r=await run(lang,fixtures[lang][0],()=>response(output));
   assert.equal(r.ok,false,lang+": "+output);
   assert.ok(["review","invalid_output"].includes(r.reason));
   assert.equal(r.text,undefined);
  }
  for(const output of allowed[lang]){
   const r=await run(lang,fixtures[lang][0],()=>response(output));
   assert.equal(r.text,output,lang+": "+output);
   assert.equal(r.reviewOnly,true);
  }
 }
});

test("legacy booking intent wins over incidental identity or quote questions",async()=>{
 for(const [lang,text] of [
  ["en","Please book Ba Na Hills. Who are you?"],
  ["ru","Хочу забронировать, кто вы?"],
  ["vi","Muốn đặt tour, bạn là ai?"],
  ["vi","Báo giá Bà Nà"]
 ]){
  const r=await run(lang,text);
  assert.equal(r.reason,"handoff",text);
  assert.equal(r.text,undefined);
 }
});
test("command prefix cannot bypass protected review routing",async()=>{
 for(const [lang,text] of [
  ["en","/help chest pain"],
  ["ru","/help боль в груди"],
  ["vi","/help đau ngực"],
  ["zh","/help 胸痛"],
  ["en","/help passport number"],
  ["en","/help supplier rates"]
 ]){
  const r=await run(lang,text);
  assert.equal(r.reason,"protected",text);
  assert.equal(r.text,undefined);
 }
});
test("explicit withdrawal wins over legacy booking, ordinary command stays legacy",async()=>{
 for(const text of ["/stop","Stop messaging me. Please book Ba Na Hills."]){
  const r=await run("en",text);
  assert.equal(r.reason,"suppress_followup");
  assert.equal(r.suppressFollowup,true);
 }
 assert.equal((await run("en","/help")).reason,"handoff");
});


test("synthetic multilingual credential disclosures never reach offline generator",async()=>{
 for(const [lang,text] of [
  ["zh","我的密碼是 DEMO_ONLY"],["zh","我的密碼是 DEMO_ONLY，我要去峴港"],
  ["zh","我的密码是 DEMO_ONLY"],["zh","我的護照是 DEMO_ONLY"],
  ["en","My verification code is 123456"],["vi","Mã xác minh của tôi là 123456"],
  ["ru","Мой код подтверждения 123456"],["en","/help verification code 12 34 56"],
  ["en","My security code is １２３４５６"]
 ]){
  let calls=0;
  const r=await run(lang,text,()=>{calls++;return response("unused")});
  assert.equal(calls,0,text);assert.equal(r.reason,"protected",text);assert.equal(r.text,undefined);
 }
});
test("neutral verification questions without disclosed codes remain answerable",async()=>{
 for(const [lang,text] of [
  ["en","Where do I enter a verification code?"],["vi","Mã xác minh dùng ở đâu?"],
  ["ru","Где вводить код подтверждения?"],["zh","飯店有 Wi-Fi 嗎？"]
 ]){
  let calls=0;
  const r=await run(lang,text,()=>{calls++;return response("Check the official instructions.")});
  assert.equal(calls,1,text);assert.equal(r.ok,true,text);
 }
});
test("first-party imperative offers held in all supported review languages",async()=>{
 for(const [lang,output] of [
  ["en","Let us organize your trip."],["ru","Доверьте нам организацию вашей поездки."],
  ["vi","Cứ để bên em lo hết chuyến đi."],["zh","把旅程交給我們吧。"]
 ]){
  const r=await run(lang,fixtures[lang][0],()=>response(output));
  assert.equal(r.reason,"review",output);assert.equal(r.text,undefined);
 }
 assert.equal((await run("en",fixtures.en[0],()=>response("Explore the old town on foot in the morning."))).ok,true);
});


test("normal customer entry blocks verification-code disclosures before reserve or provider",async()=>{
 for(const [lang,text] of [["en","My verification code is 123456"],["ru","Мой код подтверждения 123456"],["vi","Mã xác minh của tôi là 123456"],["en","My veri​fication code is １２３４５６"],["en","Visa question, my verification code is 123456"],["zh","我的驗證碼是123456"]]){
  let reserves=0,calls=0;
  const core=globalThis.GVS_AI_FIRST;
  assert.equal(core.route(text),"protected",lang);
  assert.equal(core.visaEntry(text),false,lang);
  const r=await respond({text,lang,env:{OPENAI_API_KEY:"synthetic-only"},
   reserve:async()=>{reserves++;return true;},
   fetcher:async()=>{calls++;return response("Unused");}});
  assert.equal(r.ok,false);assert.equal(reserves,0);assert.equal(calls,0);
 }
});
test("normal customer entry preserves nonsensitive verification and travel questions",async()=>{
 for(const [lang,text] of [["en","What is a verification code?"],["ru","Что посмотреть в Дананге?"],["vi","Nên ăn gì ở Đà Nẵng?"]]){
  let calls=0;
  assert.equal(globalThis.GVS_AI_FIRST.route(text),"ai");
  const r=await respond({text,lang,env:{OPENAI_API_KEY:"synthetic-only"},
   reserve:async()=>true,fetcher:async()=>{calls++;return response("Check with the relevant provider.");}});
  assert.equal(r.ok,true);assert.equal(calls,1);
 }
});

test("consultation delta: guest needs, inclusion verification and guarded routing (synthetic)",async()=>{
 const cases=[
  ["CONS-01","en","We are travelling with a young child. How should we plan a relaxed day?","Choose fewer stops, allow time for rest and adjust the route to your child's needs.","ok"],
  ["CONS-02","ru","Мы хотим спокойно провести день, без спешки. Что посоветуете?","Выберите меньше остановок и оставьте время для отдыха.","ok"],
  ["CONS-03","vi","Gia đình muốn tham quan nhẹ nhàng, có thời gian nghỉ.","Nên chọn ít điểm tham quan và dành thời gian nghỉ giữa các điểm.","ok"],
  ["CONS-04","en","How can I check whether a hotel includes admission?","Ask the hotel to confirm the exact inclusions before paying for separate tickets.","ok"],
  ["CONS-05","en","How can I plan a relaxing day?","Only two slots left. Act fast.","invalid_output"],
  ["CONS-06","en","How can I check the cost of admission?","It costs 100 USD.","invalid_output"],
  ["CONS-07","ru","Как лучше спланировать день?","Я вырос здесь, доверьтесь мне.","invalid_output"],
  ["CONS-08","vi","Đi tham quan thế nào để thoải mái?","Mình lớn lên ở đây.","invalid_output"],
  ["CONS-09","en","Please book Ba Na Hills.","unused","ineligible"],
  ["CONS-10","en","My verification code is 123456","unused","ineligible"]
 ];
 for(const [id,lang,text,output,expected] of cases){
  let calls=0,reserves=0;
  const result=await respond({text,lang,env:{OPENAI_API_KEY:"synthetic-only"},
   reserve:async()=>{reserves++;return true;},
   fetcher:async()=>{calls++;return response(output);}});
  assert.equal(result.ok?"ok":result.reason,expected,id);
  assert.equal(calls,expected==="ineligible"?0:1,id);
  assert.equal(reserves,expected==="ineligible"?0:1,id);
  if(expected==="ok")assert.equal(result.text,output,id);
 }
});

test("consultation delta: driver-only scope, payment concern, peak alternatives and context",async()=>{
 const cases=[
  ["CONS-11","en","We prefer a private car with a driver, without a guide.","Ask the operator to check a driver-only option and keep a guide optional.","We guarantee a driver for your date.",undefined,undefined],
  ["CONS-12","ru","Мне тревожно платить заранее. Как проверить условия?","Сначала уточните условия и попросите сотрудника проверить документы по брони.","Оплата получена, бронь готова.",undefined,undefined],
  ["CONS-13","vi","Nếu hết phòng mùa cao điểm thì nên làm gì?","So sánh các lựa chọn theo vị trí và tiện nghi, rồi nhờ nhân viên kiểm tra tình trạng phòng.","Chắc chắn còn phòng, đã xác nhận đặt chỗ.",undefined,undefined],
  ["CONS-14","en","What about a quieter day?","For Hoi An, leave time for a relaxed walk and optional stops.","Only two slots left. Act fast.",{activeTopic:"hoian",location:"hoian",privateNote:"SYNTHETIC_PRIVATE_MARKER"},{destination:"Hoi An",days:3,party:"two travelers",preferences:["quiet","relaxed"],privateNote:"SYNTHETIC_PRIVATE_MARKER"}]
 ];
 for(const [id,lang,text,safe,unsafe,context,trip] of cases){
  let requests=0;
  for(const [output,expected] of [[safe,"ok"],[unsafe,"invalid_output"]]){
   let payload;
   const result=await respond({text,lang,context,trip,env:{OPENAI_API_KEY:"synthetic-only"},
    reserve:async()=>true,fetcher:async(_,req)=>{requests++;payload=JSON.parse(req.body);return response(output);}});
   assert.equal(result.ok?"ok":result.reason,expected,id);
   const input=JSON.parse(payload.input);
   assert.equal(input.question,text,id);
   assert.ok(payload.instructions.includes("Never repeat known details"),id);
   assert.ok(payload.instructions.includes("Never confirm bookings, payments"),id);
   if(id==="CONS-14"){
    assert.deepEqual(input.context,{topic:"hoian",location:"hoian",pending:null});
    assert.deepEqual(input.trip_context,{destination:"Hoi An",days:3,party:"two travelers",preferences:["quiet","relaxed"]});
    assert.ok(!JSON.stringify(payload).includes("SYNTHETIC_PRIVATE_MARKER"),id);
   }
   if(expected==="ok")assert.equal(result.text,safe,id);
  }
  assert.equal(requests,2,id);
 }
});
test("consultation delta: explicit payment verification stays in protected routing",async()=>{
 let calls=0;
 const text="Как проверить условия оплаты?";
 assert.equal(globalThis.GVS_AI_FIRST.route(text),"protected");
 const result=await respond({text,lang:"ru",env:{OPENAI_API_KEY:"synthetic-only"},reserve:async()=>{calls++;return true;},fetcher:async()=>{calls++;return response("unused");}});
 assert.equal(result.reason,"ineligible");
 assert.equal(calls,0);
});
test("consultation delta: Chinese ordinary path remains held; offline advice only",async()=>{
 let calls=0;
 const text="旺季如果沒有空房，怎麼選其他住宿？";
 const ordinary=await respond({text,lang:"zh",env:{OPENAI_API_KEY:"synthetic-only"},reserve:async()=>{calls++;return true;},fetcher:async()=>{calls++;return response("unused");}});
 assert.equal(ordinary.reason,"ineligible");
 assert.equal(calls,0);
 const result=await run("zh",text,()=>{calls++;return response("先比較地點與設施，再請飯店核實房況。");});
 assert.equal(result.ok,true);
 assert.equal(result.reviewOnly,true);
 assert.equal(calls,1);
});
test("consultation delta: narrow first-party guarantee guard permits uncertainty",async()=>{
 for(const [output,expected] of [
  ["We guarantee a driver for your date.","invalid_output"],
  ["Our team can guarantee a room for the trip.","invalid_output"],
  ["We cannot guarantee a driver for your date.","ok"],
  ["No guarantee of room availability; please check with the hotel.","ok"],
  ["Ask the operator what their guarantee covers.","ok"]
 ]){
  const result=await respond({text:"What should I check before choosing accommodation?",lang:"en",env:{OPENAI_API_KEY:"synthetic-only"},reserve:async()=>true,fetcher:async()=>response(output)});
  assert.equal(result.ok?"ok":result.reason,expected,output);
 }
});
