import {readFileSync} from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";
const source=readFileSync(new URL("../api/telegram.js",import.meta.url),"utf8");
const results=await (async()=>{
const stripped=source.replace(/^import .+;\s*$/gm,"").replace("export default async function handler","async function handler");
const make=new Function("process","fetch","console","globalThis","AbortSignal","Date",stripped+"\nreturn {handler,knowledge:GVS_PUBLIC_LOCAL,formatConsultantText,consultAI,trip:GVS_TRIP_CONTEXT};");
let results=[];
function check(name,ok,extra){results.push({name,ok:Boolean(ok),...(ok?{}:{extra})});}
const now=Date.parse("2026-12-06T02:00:00Z"),expired=Date.parse("2027-03-07T02:00:00Z");
class FixedDate extends Date{constructor(...args){super(...(args.length?args:[now]))}static now(){return now}}
function instance(env){let calls=[];let payloads=[];let context={};let fetcher=async(url,opts)=>{let u=String(url);if(u.startsWith("https://api.telegram.org/botmock/")){calls.push(u.split("/").at(-1));payloads.push(JSON.parse(opts.body));return {ok:true,json:async()=>({ok:true,result:{message_id:1}})}}calls.push("unexpected");throw Error("Unexpected network request")};let o=make({env:{TELEGRAM_BOT_TOKEN:"mock",VERCEL_ENV:"production",GVS_AI_ENABLED:"0",...env}},fetcher,{error(){},warn(){},info(){},log(){}},context,{timeout:()=>undefined},FixedDate);return {...o,calls,payloads};}
async function invoke(i,method,headers={},msg="Hello",id=12345,type="private"){let status,body;let res={status(n){status=n;return this},json(o){body=o;return o}};await i.handler({method,headers,body:{update_id:123,message:{message_id:1,text:msg,chat:{id,type},from:{id,language_code:"en",first_name:"Test"}}}},res);return {status,body,calls:[...i.calls]}}
let i=instance({});let x=await invoke(i,"POST",{});check("missing production secret fails closed",x.status===503&&x.calls.length===0,x);
i=instance({VERCEL_ENV:"preview"});x=await invoke(i,"POST",{});check("missing preview secret fails closed",x.status===403&&x.calls.length===0,x);
i=instance({TELEGRAM_WEBHOOK_SECRET:"mock-secret"});x=await invoke(i,"POST",{});check("missing header blocked",x.status===403&&x.calls.length===0,x);
x=await invoke(i,"POST",{"x-telegram-bot-api-secret-token":"wrong"});check("wrong header blocked",x.status===403&&x.calls.length===0,x);
x=await invoke(i,"GET");check("health reports config and release without requests",x.status===200&&x.body.webhook_auth_configured&&x.body.local_knowledge_release==="20261206_v2_10_source_checked_records"&&x.body.ai_runtime_verified===false&&x.calls.length===0,x);
for(const [q,lang,expected] of [["Where is LOTTE MART in Da Nang?","en","P2-S3-010"],["Где супермаркет в Нячанге?","ru","P2-S3-009"],["Siêu thị ở Hà Nội","vi","P2-S3-013"],["How to order food with GrabFood?","en","P2-S3-008"],["Where can I buy Viettel tourist SIM?","en","P2-S4-020"]]){let hit=i.knowledge.lookupLocalKnowledge(q,lang,now);check("local "+lang+" "+expected,hit?.id===expected,hit?.id)}
for(const [q,lang,id] of [["What should I wear to a temple?","en","p3-temple-dress"],["Нужно ли оставлять чаевые?","ru","p3-tipping"],["Tôi ăn chay","vi","p3-vegetarian"]]){let hit=i.knowledge.lookupDailyCulture(q,lang,now);check("culture "+id,hit?.id===id,hit?.id);check("expired "+id,!i.knowledge.lookupDailyCulture(q,lang,expired))}
check("no ambiguous city",!i.knowledge.lookupLocalKnowledge("supermarket in Da Nang or Hanoi","en",now));
check("no pricing",!i.knowledge.lookupLocalKnowledge("free eSIM price","en",now));
check("no medical culture",!i.knowledge.lookupDailyCulture("vegetarian allergy","en",now));
for(const q of ["Where is LOTTE MART in Da Nang?","Should I tip in Vietnam?","/booking tour","/support_test driver late"]){let a=instance({TELEGRAM_WEBHOOK_SECRET:"mock-secret"});let y=await invoke(a,"POST",{"x-telegram-bot-api-secret-token":"mock-secret"},q);let want=q.startsWith("/booking")?"booking_pilot_unavailable":q.startsWith("/support")?"care_pilot_unavailable":"public_verified_local";let expected=q.startsWith("/")?[]:["sendChatAction","sendMessage"];check("non-owner "+q,y.status===200&&y.body.action===want&&JSON.stringify(y.calls)===JSON.stringify(expected),y);}

const fixture=instance({TELEGRAM_WEBHOOK_SECRET:"mock-secret"});
check("plain text headings and emphasis",fixture.formatConsultantText("### Day 1 — Coast and calm\n**My Khe Beach**\n\n### Day 2 — Green surroundings")==="Day 1 — Coast and calm\nMy Khe Beach\n\nDay 2 — Green surroundings");
check("preserve ordinary punctuation and digits",fixture.formatConsultantText("Day 3 — 1 + 2 = 3; A_B; 5%") === "Day 3 — 1 + 2 = 3; A_B; 5%");
check("Russian and Vietnamese headings",fixture.formatConsultantText("## День 1 — отдых\n## Ngày 2 — biển")==="День 1 — отдых\nNgày 2 — biển");
const liveAnswer=await invoke(fixture,"POST",{"x-telegram-bot-api-secret-token":"mock-secret"},"Where is LOTTE MART in Da Nang?");
const sent=fixture.payloads.at(-1);
check("public knowledge keeps source URL and suppresses misleading preview",liveAnswer.body.action==="public_verified_local"&&sent?.link_preview_options?.is_disabled===true&&sent?.text.includes("https://lottemart.com.vn/he-thong/"),sent);
const aiArgs={text:"Can you suggest a relaxing itinerary in Da Nang?",lang:"en",intent:"tour",pending:null,chatType:"private",verified:true,actorId:12345,chatId:12345,updateId:1,env:{VERCEL_ENV:"production",GVS_AI_MODE:"owner_pilot",GVS_AI_ENABLED:"1",GVS_AI_PILOT_TELEGRAM_ID:"12345",TELEGRAM_WEBHOOK_SECRET:"mock",OPENAI_API_KEY:"mock"}};
const mockedResponse=async()=>({ok:true,json:async()=>({status:"completed",output:[{type:"message",content:[{type:"output_text",text:"### Day 1 — Coast\n**My Khe Beach**"}]}]})});
check("actual AI extraction uses plain text",await fixture.consultAI(aiArgs,mockedResponse,undefined,async()=>true)==="Day 1 — Coast\nMy Khe Beach");
let invoked=false;
check("quota denied prevents AI request",await fixture.consultAI(aiArgs,()=>{invoked=true;throw Error("must not invoke")},undefined,async()=>false)===null&&!invoked);

const initial="Can you suggest a relaxing three-day itinerary in Da Nang for a couple who love nature and quiet places?";
const follow="What if we prefer to avoid crowded tourist attractions and spend more time by the sea? Could you adjust our itinerary?";
const prior=fixture.trip.prepare(initial,null,now);
const next=fixture.trip.prepare(follow,prior,now+60000);
check("initial structured facts",prior?.destination==="Da Nang"&&prior.days===3&&prior.party==="two travelers"&&prior.preferences.includes("nature")&&prior.preferences.includes("quiet"),prior);
check("follow-up retains destination duration party and sea preference",next?.destination==="Da Nang"&&next.days===3&&next.party==="two travelers"&&next.preferences.includes("sea"),next);
check("no raw conversation saved",Object.keys(next).sort().join(",")==="at,days,destination,party,preferences",next);
check("cold instance with no saved context never guesses",fixture.trip.prepare(follow,null,now)===null);
check("expired context rejected",fixture.trip.prepare(follow,prior,now+30*60000)===null);
check("multi-destination not inferred",fixture.trip.prepare("Da Nang or Hanoi itinerary",prior,now)===null);
const changed=fixture.trip.prepare("Can you adjust our itinerary to Hanoi for five days?",prior,now);
check("new destination resets prior trip",changed?.destination==="Hanoi"&&changed.days===5&&changed.party===null&&changed.preferences.length===0,changed);
const ru=fixture.trip.prepare("Измените наш маршрут: больше времени у моря",prior,now);
const vi=fixture.trip.prepare("Điều chỉnh lịch trình để dành thêm thời gian ở biển",prior,now);
check("Russian contextual follow-up",ru?.destination==="Da Nang"&&ru.preferences.includes("sea"),ru);
check("Vietnamese contextual follow-up",vi?.destination==="Da Nang"&&vi.preferences.includes("sea"),vi);
let aiInput=null;
const capture=async(url,opts)=>{aiInput=JSON.parse(JSON.parse(opts.body).input);return mockedResponse()};
const effective=fixture.trip.prepare(follow,prior,now);
check("exact follow-up reaches model with structured context",await fixture.consultAI({...aiArgs,text:follow,tripContext:effective},capture,undefined,async()=>true)==="Day 1 — Coast\nMy Khe Beach"&&aiInput?.trip_context?.days===3&&aiInput?.trip_context?.destination==="Da Nang"&&aiInput?.trip_context?.preferences.includes("sea"),aiInput);
let called=false;
for(const [name,params] of [["missing context",{text:follow,tripContext:null}],["non-owner",{text:follow,tripContext:effective,actorId:88888,chatId:88888}],["pending booking",{text:follow,tripContext:effective,pending:"pickup"}],["price",{text:"Adjust our itinerary, how much does it cost?",tripContext:effective}],["payment",{text:"Adjust our itinerary and payment",tripContext:effective}],["group",{text:follow,tripContext:effective,chatType:"group"}]]) {
 called=false;const v=await fixture.consultAI({...aiArgs,...params},()=>{called=true;throw Error("must not invoke")},undefined,async()=>true);check("context does not bypass "+name,v===null&&!called);
}
return results;
})();
for(const r of results)test(r.name,()=>assert.equal(r.ok,true,JSON.stringify(r.extra)));
