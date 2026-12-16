import test from "node:test";
import assert from "node:assert/strict";
import "../ai-first-core.js";
const core=globalThis.GVS_AI_FIRST;
for(const [question,pending,want] of [
 ["Посоветуй чистые пляжи на Фукуоке",null,"ai"],
 ["Где находится пляж со звездами","travel_date","ai"],
 ["Стоимость проезда на местных автобусах","travel_date","ai"],
 ["Какие есть экскурсии?",null,"ai"],
 ["Что ты умеешь?","guest_count","ai"],
 ["Как тебя зовут?",null,"ai"],
 ["Em tên gì?","travel_date","ai"],
 ["What is your name?",null,"ai"],
 ["завтра","travel_date","legacy"],
 ["2 adults","guest_count","legacy"],
 ["7, 12","child_ages","legacy"],
 ["I want to book Ba Na Hills",null,"legacy"],
 ["How much is Ba Na Hills?",null,"legacy"],
 ["How much is the bus to Ba Na Hills?",null,"ai"],
 ["my passport number is 123456789",null,"protected"],
 ["I need a refund",null,"protected"],
 ["/start",null,"legacy"]
]) test(question,()=>assert.equal(core.route(question,pending),want));
test("context never forwards hotel, identity or payment details",()=>{
 assert.deepEqual(core.contextFor({activeTopic:"phuquoc",location:"phuquoc",pendingQuestion:"travel_date",hotel:"private",phone:"private"}),{topic:"phuquoc",location:"phuquoc",pending:"travel_date"});
});
const base={text:"Where can I go for a quiet walk?",lang:"en",env:{OPENAI_API_KEY:"test"},context:{pendingQuestion:"travel_date"},reserve:async()=>true};
test("one paid request with rules and verified context",async()=>{
 let calls=0;
 const result=await core.respond({...base,evidence:{text:"verified fact"},fetcher:async(_url,init)=>{
  calls++; const req=JSON.parse(init.body); assert.equal(req.store,false); assert.equal(req.max_output_tokens,320);
  assert.match(req.instructions,/Help first/);assert.match(req.instructions,/newest question/);
  assert.equal(JSON.parse(req.input).verified_evidence,"verified fact");
  return {ok:true,json:async()=>({status:"completed",output:[{type:"message",content:[{type:"output_text",text:"I am GoVietStay Smart Assistant."}]}]})};
 }});
 assert.equal(calls,1);assert.equal(result.ok,true);
});
test("quota denial never calls model",async()=>{
 const result=await core.respond({...base,reserve:async()=>false,fetcher:async()=>assert.fail("paid request")});
 assert.deepEqual(result,{ok:false,reason:"budget"});
});
test("provider failure does not trigger legacy routing or retry",async()=>{
 let calls=0;const result=await core.respond({...base,fetcher:async()=>{calls++;return {ok:false}}});
 assert.equal(calls,1);assert.equal(result.reason,"provider");
});
test("protected data never goes to provider",async()=>{
 const result=await core.respond({...base,text:"password 123456789",fetcher:async()=>assert.fail("private data sent")});
 assert.equal(result.reason,"ineligible");
});
test("reject unsupported numeric prices",async()=>{
 const result=await core.respond({...base,fetcher:async()=>({ok:true,json:async()=>({status:"completed",output:[{type:"message",content:[{type:"output_text",text:"It costs 90000 VND."}]}]})})});
 assert.equal(result.reason,"invalid_output");
});
test("exact social turns cost zero, even when quota or API unavailable",async()=>{
 for(const [text,lang] of [["What is your name?","en"],["Как тебя зовут?","ru"],["Em tên gì?","vi"],["Спасибо!","ru"],["Thank you","en"]]){
  const result=await core.respond({...base,text,lang,env:{},reserve:async()=>assert.fail("quota reserved"),fetcher:async()=>assert.fail("paid request")});
  assert.equal(result.ok,true);assert.equal(result.reason,"free_social");
 }
});
test("mixed questions never use a social shortcut",()=>assert.equal(core.freeReply("Thank you, where is the beach?","en"),null));


test("normal replies reject fabricated lived experience and sales pressure in EN/RU/VI",async()=>{
 for(const [lang,text,reply] of [
  ["en","What can I see in Da Nang?","Only two slots left. Act fast."],
  ["ru","Что посмотреть в Дананге?","Осталось два места, успейте."],
  ["vi","Nên đi đâu ở Đà Nẵng?","Sắp hết chỗ, chốt sớm nhé."],
  ["en","What can I see in Da Nang?","I grew up here. Let us organize your trip."],
  ["ru","Что посмотреть в Дананге?","Я вырос здесь. Доверьте нам организацию вашей поездки."],
  ["vi","Nên đi đâu ở Đà Nẵng?","Mình lớn lên ở đây. Cứ để bên em lo hết chuyến đi."],
  ["en","What can I see in Da Nang?","Act fa\u200bst."]
 ]){
  const r=await core.respond({...base,text,lang,fetcher:async()=>({ok:true,json:async()=>({status:"completed",output:[{type:"message",content:[{type:"output_text",text:reply}]}]})})});
  assert.equal(r.reason,"invalid_output",lang+":"+reply);assert.equal(r.text,undefined);
 }
});
test("normal replies keep useful travel advice and requested staff support",async()=>{
 for(const [lang,text,reply] of [
  ["en","What can I see in Da Nang?","Explore the old town on foot in the morning."],
  ["ru","Что посмотреть в Дананге?","Прогуляйтесь по старому городу утром."],
  ["vi","Nên đi đâu ở Đà Nẵng?","Bạn có thể đi bộ khám phá phố cổ vào buổi sáng."],
  ["en","Can your team help arrange my trip?","Our team can help arrange a trip; staff must check the details."]
 ]){
  const r=await core.respond({...base,text,lang,fetcher:async()=>({ok:true,json:async()=>({status:"completed",output:[{type:"message",content:[{type:"output_text",text:reply}]}]})})});
  assert.equal(r.ok,true,lang+":"+reply);
 }
});

test("explicit standalone stop never reserves quota or invokes provider",async()=>{
 for(const [lang,text] of [["en","Please stop messaging me."],["ru","Не пишите мне больше."],["vi","Đừng nhắn tin cho tôi nữa."],["en","/stop"]]){
  const r=await core.respond({...base,text,lang,reserve:async()=>assert.fail("quota"),fetcher:async()=>assert.fail("provider")});
  assert.equal(r.reason,"suppress_followup");
 }
});
test("ordinary refusal and questions about stopping are not suppressed",()=>{
 for(const q of ["No thanks","I don't want a tour, where can I eat?","How do I stop messaging you?","Я не хочу экскурсию","Tôi không cần tour"])assert.equal(core.stopRequested(q),false);
});
test("only standalone unambiguous quoted warning is exempt from pressure guard",async()=>{
 for(const [lang,reply,want] of [["en",'Avoid sellers who say "act fast".',true],["ru",'Избегайте продавцов, которые говорят «успейте».',true],["vi",'Tránh người bán nói "chốt sớm".',true],["en",'Avoid sellers who say "act fast". Only two slots left.',false],["en",'"Act fast."',false]]){
  const r=await core.respond({...base,lang,fetcher:async()=>({ok:true,json:async()=>({status:"completed",output:[{type:"message",content:[{type:"output_text",text:reply}]}]})})});
  assert.equal(r.ok,want,reply);
 }
});
