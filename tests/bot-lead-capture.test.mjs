import test from "node:test";import assert from "node:assert/strict";import fs from "node:fs";import vm from "node:vm";import crypto from "node:crypto";
import {verifyInitData,leadPayload} from "../api/lead.js";
// Bot/Mini App lead capture (ops-hub #12).
const src=fs.readFileSync(new URL("../api/telegram.js",import.meta.url),"utf8");
const grab=(name)=>{const i=src.indexOf(`function ${name}(`);return src.slice(src.lastIndexOf("\n",i)+1,src.indexOf("\n}\n",i)+2);};
const ctx={AbortSignal,JSON,Number,String};vm.createContext(ctx);
vm.runInContext([grab("marketingSource"),grab("identityPresent"),grab("botLeadPayload"),grab("captureBotLead")].join("\n")+";this.f={botLeadPayload,captureBotLead};",ctx);
const {botLeadPayload,captureBotLead}=ctx.f;
const token="a".repeat(40)+"."+"b".repeat(40)+"."+"c".repeat(40);
test("bot payload is allowlisted and carries Google Maps only when whitelisted",()=>{
 const p=botLeadPayload({activeTopic:"cham",travelDate:"2026-12-20",guestCount:2,source:"ru_google_maps",hotel:"Secret Hotel"},"ru",123);
 assert.deepEqual({...p},{actor:123,channel:"telegram_bot",service:"cham",travel_date:"2026-12-20",guests:2,lang:"ru",source:"google_maps"});
 const q=botLeadPayload({activeTopic:"Ba Na <x>",travelDate:"<script>",guestCount:500,source:"ru_saigon"},"de",5);
 assert.equal(q.service,null);assert.equal(q.travel_date,null);assert.equal(q.guests,null);assert.equal(q.lang,null);assert.equal(q.source,null);
 assert.ok(!JSON.stringify(p).includes("Secret"));
});
test("captureBotLead never throws and fails closed without identity",async()=>{
 let calls=0;const ok=async()=>{calls++;return {ok:true}};
 assert.equal(await captureBotLead(undefined,{actor:1},ok),false);
 assert.equal(await captureBotLead(token,{actor:0},ok),false);
 assert.equal(calls,0);
 assert.equal(await captureBotLead(token,{actor:1},ok),true);
 assert.equal(await captureBotLead(token,{actor:1},async()=>{throw new Error("down")}),false);
});
test("lead flag is set only by the request summary and capture runs after delivery",()=>{
 assert.match(src,/result\.lead = true;\n  return result;\n\}\n\n\/\/ Durable lead/);
 assert.match(src,/if \(result\.lead && delivery\?\.ok === true && message\.chat\?\.type === "private"/);
 assert.ok(!/\/start[^\n]*captureBotLead/.test(src));
});
const BOT="123456:TEST-token";
function sign(fields,bot=BOT){const p=new URLSearchParams(fields);const check=[...p.entries()].map(([k,v])=>`${k}=${v}`).sort().join("\n");const secret=crypto.createHmac("sha256","WebAppData").update(bot).digest();p.set("hash",crypto.createHmac("sha256",secret).update(check).digest("hex"));return p.toString();}
test("Mini App initData: valid signature accepted; forged, stale or wrong-bot rejected",()=>{
 const now=Date.now(),auth=String(Math.floor(now/1000)-60);
 const good=sign({auth_date:auth,user:JSON.stringify({id:42,first_name:"A"})});
 assert.equal(verifyInitData(good,BOT,now),42);
 assert.equal(verifyInitData(good,"999:other",now),null);
 assert.equal(verifyInitData(good.replace("42","43"),BOT,now),null);
 assert.equal(verifyInitData(sign({auth_date:String(Math.floor(now/1000)-90000),user:JSON.stringify({id:42})}),BOT,now),null);
 assert.equal(verifyInitData("",BOT,now),null);
});
test("Mini App payload keeps only allowlisted fields",()=>{
 const p=leadPayload({service:"combo_c2",lang:"ru",source:"google_maps",phone:"+7999",text:"hi"},42);
 assert.deepEqual(p,{actor:42,channel:"telegram_miniapp",service:"combo_c2",lang:"ru",source:"google_maps"});
 assert.equal(leadPayload({service:"x y",source:"fb"},1).service,null);
});
test("Mini App hook fires only for WhatsApp request links inside Telegram",()=>{
 const html=fs.readFileSync(new URL("../index.html",import.meta.url),"utf8");
 const i=html.indexOf("Lead capture (ops-hub #12)");const block=html.slice(html.indexOf("<script>",i-200)+8,html.indexOf("</script>",i));
 let handler,posts=[];
 const sb={document:{addEventListener:(t,h)=>{handler=h}},sessionStorage:{getItem:()=>"google_maps"},fetch:(u,o)=>{posts.push([u,JSON.parse(o.body)]);return Promise.resolve()},tab:"combo",topic:"c2",lang:"ru",String,JSON};
 sb.window=sb;vm.createContext(sb);vm.runInContext(block,sb);
 const click=(href,initData)=>{sb.Telegram=initData===undefined?undefined:{WebApp:{initData}};sb.window.Telegram=sb.Telegram;handler({target:{closest:()=>href?{href}:null}});};
 click("https://wa.me/84937762607","signed");assert.equal(posts.length,0,"plain contact link is not a request");
 click("https://wa.me/84937762607?text=Hi",undefined);assert.equal(posts.length,0,"outside Telegram");
 click("https://wa.me/84937762607?text=Hi","signed");assert.equal(posts.length,1);
 assert.deepEqual(posts[0],["/api/lead",{initData:"signed",service:"combo_c2",lang:"ru",source:"google_maps"}]);
 click("https://wa.me/84937762607?text=Hi","signed");assert.equal(posts.length,1,"once per screen");
});
