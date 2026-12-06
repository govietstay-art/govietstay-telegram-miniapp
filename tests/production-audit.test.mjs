import {readFileSync} from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";
const source=readFileSync(new URL("../api/telegram.js",import.meta.url),"utf8");
const results=await (async()=>{
const stripped=source.replace(/^import .+;\s*$/gm,"").replace("export default async function handler","async function handler");
const make=new Function("process","fetch","console","globalThis","AbortSignal","Date",stripped+"\nreturn {handler,knowledge:GVS_PUBLIC_LOCAL};");
let results=[];
function check(name,ok,extra){results.push({name,ok:Boolean(ok),...(ok?{}:{extra})});}
const now=Date.parse("2026-12-06T02:00:00Z"),expired=Date.parse("2027-03-07T02:00:00Z");
class FixedDate extends Date{constructor(...args){super(...(args.length?args:[now]))}static now(){return now}}
function instance(env){let calls=[];let context={};let fetcher=async(url,opts)=>{let u=String(url);if(u.startsWith("https://api.telegram.org/botmock/")){calls.push(u.split("/").at(-1));return {ok:true,json:async()=>({ok:true,result:{message_id:1}})}}calls.push("unexpected");throw Error("Unexpected network request")};let o=make({env:{TELEGRAM_BOT_TOKEN:"mock",VERCEL_ENV:"production",GVS_AI_ENABLED:"0",...env}},fetcher,{error(){},warn(){},info(){},log(){}},context,{timeout:()=>undefined},FixedDate);return {...o,calls};}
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
return results;
})();
for(const r of results)test(r.name,()=>assert.equal(r.ok,true,JSON.stringify(r.extra)));
