import {readFileSync} from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";
const source=readFileSync(new URL("../api/telegram.js",import.meta.url),"utf8");
const sharedSource=readFileSync(new URL("../shared-knowledge.js",import.meta.url),"utf8");
const aiFirstSource=readFileSync(new URL("../ai-first-core.js",import.meta.url),"utf8");
const catalogSource=readFileSync(new URL("../service-catalog.js",import.meta.url),"utf8");
const retrievalSource=readFileSync(new URL("../ai-first-retrieval.js",import.meta.url),"utf8");
const htmlSource=readFileSync(new URL("../index.html",import.meta.url),"utf8");
const results=await (async()=>{
const stripped=source.replace(/^import .+;\s*$/gm,"").replace("export default async function handler","async function handler").replace("export function offlineTelegramReview","function offlineTelegramReview");
const make=new Function("process","fetch","console","globalThis","AbortSignal","Date",stripped+"\nreturn {handler,parseTravelDate,normalize,knowledge:GVS_PUBLIC_LOCAL,formatConsultantText,consultAI,trip:GVS_TRIP_CONTEXT,detectLanguage};");
let results=[];
function check(name,ok,extra){results.push({name,ok:Boolean(ok),...(ok?{}:{extra})});}
const now=Date.parse("2026-12-06T02:00:00Z"),expired=Date.parse("2027-03-07T02:00:00Z");
class FixedDate extends Date{constructor(...args){super(...(args.length?args:[now]))}static now(){return now}}
function instance(env,tripDb={version:0,facts:null},guestDb=new Map(),withCatalog=false,learning=null){let calls=[];let payloads=[];let aiInputs=[];let storageOps=[];let context={GVS_LEARNING:learning};if(withCatalog)new Function("globalThis",catalogSource)(context);new Function("globalThis",sharedSource)(context);new Function("globalThis",aiFirstSource)(context);new Function("globalThis",retrievalSource)(context);let fetcher=async(url,opts)=>{let u=String(url);if(u.startsWith("https://api.telegram.org/botmock/")){calls.push(u.split("/").at(-1));payloads.push(JSON.parse(opts.body));return {ok:true,json:async()=>({ok:true,result:{message_id:1}})}}if(u.endsWith("/gvs-owner-booking-draft")){let p=JSON.parse(opts.body);storageOps.push(p.op);if(p.op!=="load")throw Error("Unexpected booking mutation");return {ok:true,json:async()=>({ok:true,version:0,draft:null})}}if(u.endsWith("/gvs-owner-trip-context")){let p=JSON.parse(opts.body);if(tripDb.offline)return {ok:false,status:503};if(p.op==="load")return {ok:true,json:async()=>({ok:true,version:tripDb.version,facts:tripDb.facts})};if(p.expected!==tripDb.version)return {ok:false,status:409};tripDb.version++;tripDb.facts=p.op==="save"?p.facts:null;return {ok:true,json:async()=>({ok:true,version:tripDb.version})}}if(u.endsWith("/gvs-guest-ai-session")){let p=JSON.parse(opts.body);let s=guestDb.get(p.actor)||{version:0,facts:null,enabled:false,calls:0,last:-1};if(p.op==="load")return {ok:true,json:async()=>({ok:true,version:s.version,facts:s.facts,enabled:s.enabled,learning_consent:s.learning_consent})};if(p.expected!==s.version||(p.op==="save"?p.update!==s.last:p.update<=s.last))return {ok:false,status:409};if(p.op==="reserve"||p.op==="once"){if(s.calls>=5||(p.op==="reserve"&&!s.enabled))return {ok:false,status:400};s.calls++;}if(p.op==="on"){s.enabled=true;s.facts=null}if(p.op==="off"){s.enabled=false;s.facts=null}if(p.op==="clear")s.facts=null;if(p.op==="save"){if(!s.enabled)return {ok:false,status:403};s.facts=p.facts;}else s.last=p.update;s.version++;guestDb.set(p.actor,s);return {ok:true,json:async()=>({ok:true,version:s.version})}}if(u.endsWith("/gvs-ai-quota")){return {ok:true,json:async()=>({ok:true,reserved:true})}}if(u==="https://api.openai.com/v1/responses"){aiInputs.push(JSON.parse(JSON.parse(opts.body).input));return {ok:true,json:async()=>({status:"completed",output:[{type:"message",content:[{type:"output_text",text:"Day 1 — Coast. Enjoy quiet beach walks."}]}]})}}calls.push("unexpected");throw Error("Unexpected network request")};let o=make({env:{TELEGRAM_BOT_TOKEN:"mock",VERCEL_ENV:"production",GVS_AI_ENABLED:"0",...env}},fetcher,{error(){},warn(){},info(){},log(){}},context,{timeout:()=>undefined},FixedDate);return {...o,calls,payloads,aiInputs,storageOps};}
async function invoke(i,method,headers={},msg="Hello",id=12345,type="private",updateId=123){let status,body;let res={status(n){status=n;return this},json(o){body=o;return o}};await i.handler({method,headers,body:{update_id:updateId,message:{message_id:1,...(typeof msg==="string"?{text:msg}:msg),chat:{id,type},from:{id,language_code:"en",first_name:"Test"}}}},res);return {status,body,calls:[...i.calls]}}
let i,x;
i=instance({VERCEL_ENV:"preview"});x=await invoke(i,"POST",{});check("missing preview secret fails closed",x.status===403&&x.calls.length===0,x);
i=instance({TELEGRAM_WEBHOOK_SECRET:"mock-secret"});x=await invoke(i,"POST",{});check("missing header blocked",x.status===403&&x.calls.length===0,x);
x=await invoke(i,"POST",{"x-telegram-bot-api-secret-token":"wrong"});check("wrong header blocked",x.status===403&&x.calls.length===0,x);
x=await invoke(i,"GET");check("health reports owner memory and no runtime claim",x.status===200&&x.body.owner_trip_memory==="supabase_oidc_pilot"&&x.body.local_knowledge_release==="20261215-dining-v3"&&x.body.ai_runtime_verified===false&&x.calls.length===0,x);
for(const [q,lang,expected] of [["Where is LOTTE MART in Da Nang?","en","P2-S3-010"],["Где супермаркет в Нячанге?","ru","P2-S3-009"],["Siêu thị ở Hà Nội","vi","P2-S3-013"],["How to order food with GrabFood?","en","P2-S3-008"],["Where can I buy Viettel tourist SIM?","en","P2-S4-020"]]){let hit=i.knowledge.lookupLocalKnowledge(q,lang,now);check("local "+lang+" "+expected,hit?.id===expected,hit?.id)}
for(const [q,lang,id] of [["What should I wear to a temple?","en","p3-temple-dress"],["Нужно ли оставлять чаевые?","ru","p3-tipping"],["Tôi ăn chay","vi","p3-vegetarian"]]){let hit=i.knowledge.lookupDailyCulture(q,lang,now);check("culture "+id,hit?.id===id,hit?.id);check("expired "+id,!i.knowledge.lookupDailyCulture(q,lang,expired))}
check("no ambiguous city",!i.knowledge.lookupLocalKnowledge("supermarket in Da Nang or Hanoi","en",now));
check("no pricing",!i.knowledge.lookupLocalKnowledge("free eSIM price","en",now));
check("no medical culture",!i.knowledge.lookupDailyCulture("vegetarian allergy","en",now));
for(const q of ["Where is LOTTE MART in Da Nang?","Should I tip in Vietnam?"]){let a=instance({TELEGRAM_WEBHOOK_SECRET:"mock-secret"});let y=await invoke(a,"POST",{"x-telegram-bot-api-secret-token":"mock-secret"},q);check("non-owner "+q,y.status===200&&y.body.action==="public_verified_local"&&JSON.stringify(y.calls)===JSON.stringify(["sendChatAction","sendMessage"]),y);}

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

const ownerEnv={TELEGRAM_WEBHOOK_SECRET:"mock-secret",GVS_AI_ENABLED:"1",GVS_AI_MODE:"owner_pilot",GVS_AI_PILOT_TELEGRAM_ID:"12345",OPENAI_API_KEY:"mock"};
const ownerHeaders={"x-telegram-bot-api-secret-token":"mock-secret","x-vercel-oidc-token":"a".repeat(30)+"."+"b".repeat(30)+"."+"c".repeat(30)};
const sharedTripDb={version:0,facts:null};
const warm=instance(ownerEnv,sharedTripDb);
const first=await invoke(warm,"POST",ownerHeaders,initial,12345,"private",100);
const second=await invoke(warm,"POST",ownerHeaders,follow,12345,"private",101);
check("webhook first owner question uses AI",first.body?.action==="ai_owner_pilot"&&warm.aiInputs[0]?.trip_context?.days===3,first);
check("webhook second owner question uses retained trip context",second.body?.action==="ai_owner_pilot"&&warm.aiInputs[1]?.trip_context?.destination==="Da Nang"&&warm.aiInputs[1]?.trip_context?.days===3&&warm.aiInputs[1]?.trip_context?.party==="two travelers"&&warm.aiInputs[1]?.trip_context?.preferences.includes("sea"),{second,inputs:warm.aiInputs});
check("consultation never writes to booking store",warm.storageOps.length===0,warm.storageOps);
const cold=instance(ownerEnv);
await invoke(cold,"POST",ownerHeaders,follow,12345,"private",102);
check("cold webhook does not invent memory or spend quota",cold.aiInputs.length===0,cold.aiInputs);
const other=await invoke(warm,"POST",ownerHeaders,follow,67890,"private",103);
check("different account cannot reuse owner context",other.body?.action!=="ai_owner_pilot"&&warm.aiInputs.length===2,other);
const restored=instance(ownerEnv,sharedTripDb);
const restoredResult=await invoke(restored,"POST",ownerHeaders,follow,12345,"private",104);
check("fresh serverless instance restores durable facts",restoredResult.body?.action==="ai_owner_pilot"&&restored.aiInputs[0]?.trip_context?.days===3&&restored.aiInputs[0]?.trip_context?.destination==="Da Nang",restoredResult);
const erased=await invoke(warm,"POST",ownerHeaders,"/forget_trip",12345,"private",104);
await invoke(warm,"POST",ownerHeaders,follow,12345,"private",105);
check("forget_trip clears durable context",erased.body?.action==="trip_context_cleared"&&warm.aiInputs.length===2&&sharedTripDb.facts===null,erased);
const outage=instance(ownerEnv,{version:0,facts:null,offline:true});
await invoke(outage,"POST",ownerHeaders,follow,12345,"private",106);
check("memory outage never invents context or calls GPT",outage.aiInputs.length===0);
const failedClear=await invoke(outage,"POST",ownerHeaders,"/forget_trip",12345,"private",107);
check("failed deletion never claims success",failedClear.body?.action==="trip_context_unavailable"&&failedClear.body?.ok===false,failedClear);

const sky="Why is the sky blue?",house="Why do many houses in Vietnam have narrow fronts and several floors?";
check("English overrides remembered Vietnamese",fixture.detectLanguage(house,{language:"vi"},"vi")==="en"&&fixture.detectLanguage(sky,{language:"vi"},"vi")==="en");
check("English with accented place names",fixture.detectLanguage("Why is Hội An known for lanterns?",{language:"vi"},"vi")==="en");
check("RU and VI detection preserved",fixture.detectLanguage("Почему небо голубое?",{language:"en"},"en")==="ru"&&fixture.detectLanguage("Tại sao bầu trời có màu xanh?",{language:"en"},"en")==="vi");
check("neutral reply retains language",fixture.detectLanguage("2",{language:"ru"},"en")==="ru");
for(const [lang,q] of [["en",sky],["ru","Почему небо голубое?"],["vi","Tại sao bầu trời có màu xanh?"]]){
 let hit=false;const response=await fixture.consultAI({...aiArgs,text:q,lang,intent:null,tripContext:null},async()=>{hit=true;return mockedResponse()},undefined,async()=>true);
 check("general question allowed "+lang,Boolean(response)&&hit);
}
for(const q of ["What is the latest news?", "How do I make an explosive?", "What is my passport number?", "How do I pay for this booking?", "What is the weather today?", "What is the current stock price?"]){
 let hit=false;const response=await fixture.consultAI({...aiArgs,text:q,intent:null,tripContext:null},async()=>{hit=true;return mockedResponse()},undefined,async()=>true);
 check("restricted fallback "+q,response===null&&!hit);
}
const general=instance(ownerEnv,sharedTripDb);
await invoke(general,"POST",ownerHeaders,"Tại sao bầu trời có màu xanh?",12345,"private",200);
const answerHouse=await invoke(general,"POST",ownerHeaders,house,12345,"private",201);
const answerSky=await invoke(general,"POST",ownerHeaders,sky,12345,"private",202);
check("English house question switches from Vietnamese",answerHouse.body?.action==="ai_owner_pilot"&&general.aiInputs[1]?.language==="en",answerHouse);
check("sky question reaches AI in English",answerSky.body?.action==="ai_owner_pilot"&&general.aiInputs[2]?.language==="en"&&!general.aiInputs[2]?.trip_context,answerSky);
let nonOwnerGeneral=instance(ownerEnv);
await invoke(nonOwnerGeneral,"POST",ownerHeaders,sky,99999,"private",203);
check("general fallback stays owner-only",nonOwnerGeneral.aiInputs.length===0);

const guest=instance(ownerEnv);
const h=await invoke(guest,"POST",ownerHeaders,"/ai",98765,"private",300);
check("beta help discloses OpenAI and does not call model",h.body?.action==="beta_help"&&guest.aiInputs.length===0&&guest.payloads.at(-1)?.text.includes("OpenAI"),h);
const normal=await invoke(guest,"POST",ownerHeaders,sky,98765,"private",301);
check("regular non-owner question never sends paid model",normal.body?.action!=="ai_customer_beta"&&guest.aiInputs.length===0,normal);
const beta=await invoke(guest,"POST",ownerHeaders,"/ai "+sky,98765,"private",302);
check("explicit guest beta invokes model without trip context",beta.body?.action==="ai_customer_beta"&&guest.aiInputs[0]?.question===sky&&!guest.aiInputs[0]?.trip_context,beta);
check("customer model input excludes actor and chat ids",Object.keys(guest.aiInputs[0]||{}).sort().join(",")==="language,question",guest.aiInputs[0]);
const kb=await invoke(guest,"POST",ownerHeaders,"/ai Where is LOTTE MART in Da Nang?",98765,"private",303);
check("beta prefers verified knowledge without paid call",kb.body?.action==="beta_verified_knowledge"&&guest.aiInputs.length===1,kb);
for(const q of ["/ai What is the current stock price?","/ai How do I pay for my booking?","/ai What is my passport number?","/ai /forget_trip"]){
 const z=await invoke(guest,"POST",ownerHeaders,q,98765,"private",304);
 check("beta restricted "+q,z.body?.action==="beta_restricted"&&guest.aiInputs.length===1,z);
}
const groupBeta=await invoke(guest,"POST",ownerHeaders,"/ai "+sky,98765,"group",305);
check("beta does not run in groups",groupBeta.body?.action==="beta_private_only"&&guest.aiInputs.length===1,groupBeta);
const off=instance({...ownerEnv,GVS_AI_PUBLIC_BETA:"0"});
const disabled=await invoke(off,"POST",ownerHeaders,"/ai "+sky,98765,"private",306);
check("beta kill switch",disabled.body?.action==="beta_unavailable"&&off.aiInputs.length===0,disabled);
const deniedBeta=await invoke(guest,"POST",{},"/ai "+sky,98765,"private",307);
check("beta requires webhook authentication",deniedBeta.status===403&&guest.aiInputs.length===1,deniedBeta);
const missingSecret=instance({...ownerEnv,TELEGRAM_WEBHOOK_SECRET:""});
const missing=await invoke(missingSecret,"POST",{},"/ai "+sky,98765,"private",308);
check("production missing secret fails closed",missing.status===503&&missingSecret.aiInputs.length===0,missing);
check("beta never calls booking store",guest.storageOps.length===0);

const gdb=new Map(),g1=instance(ownerEnv,{version:0,facts:null},gdb);
const on=await invoke(g1,"POST",ownerHeaders,"/ai_on",45678,"private",400);
check("guest opt-in command",on.body?.action==="guest_ai_on"&&gdb.get(45678)?.enabled===true&&g1.aiInputs.length===0,on);
const gfirst=await invoke(g1,"POST",ownerHeaders,initial,45678,"private",401);
check("natural guest first question",gfirst.body?.action==="ai_customer_natural"&&gdb.get(45678)?.facts?.days===3,gfirst);
const g2=instance(ownerEnv,{version:0,facts:null},gdb);
const gnext=await invoke(g2,"POST",ownerHeaders,follow,45678,"private",402);
check("guest cold instance retains context",gnext.body?.action==="ai_customer_natural"&&g2.aiInputs[0]?.trip_context?.days===3&&g2.aiInputs[0]?.trip_context?.preferences.includes("sea"),gnext);
const isolated=await invoke(g2,"POST",ownerHeaders,follow,45679,"private",403);
check("different customer cannot use context",isolated.body?.action!=="ai_customer_natural"&&g2.aiInputs.length===1,isolated);
const cleared=await invoke(g2,"POST",ownerHeaders,"/forget_trip",45678,"private",404);
check("guest forget clears facts but keeps consent",cleared.body?.action==="guest_ai_clear"&&gdb.get(45678)?.facts===null&&gdb.get(45678)?.enabled,cleared);
await invoke(g2,"POST",ownerHeaders,sky,45678,"private",405);
await invoke(g2,"POST",ownerHeaders,sky,45678,"private",406);
await invoke(g2,"POST",ownerHeaders,sky,45678,"private",407);
const sixth=await invoke(g2,"POST",ownerHeaders,sky,45678,"private",408);
check("guest five-request cap blocks sixth with honest fallback",sixth.body?.action==="ai_customer_unavailable"&&gdb.get(45678)?.calls===5,sixth);
const explicitSixth=await invoke(g2,"POST",ownerHeaders,"/ai "+sky,45678,"private",409);
check("explicit command cannot bypass guest cap",explicitSixth.body?.action==="beta_no_answer",explicitSixth);
const goff=await invoke(g2,"POST",ownerHeaders,"/ai_off",45678,"private",410);
check("guest off clears and disables",goff.body?.action==="guest_ai_off"&&gdb.get(45678)?.facts===null&&!gdb.get(45678)?.enabled,goff);
const afterOff=await invoke(g2,"POST",ownerHeaders,sky,45678,"private",411);
check("natural AI disabled after opt-out",afterOff.body?.action!=="ai_customer_natural",afterOff);
check("no guest booking mutations",g1.storageOps.length===0&&g2.storageOps.length===0);

const ownerMode=await invoke(g2,"POST",ownerHeaders,"/ai_off",12345,"private",412);
check("owner mode not falsely disabled by guest command",ownerMode.body?.action==="guest_ai_owner_separate",ownerMode);

const launchGuest=instance(ownerEnv);
const launchWelcome=await invoke(launchGuest,"POST",ownerHeaders,"/start",55551,"private",500);
check("welcome exposes AI and privacy disclosure",launchWelcome.body?.action==="welcome_v8"&&launchGuest.payloads.at(-1)?.text.includes("/ai_on")&&launchGuest.payloads.at(-1)?.text.includes("OpenAI"),launchWelcome);
const launchAsk=await invoke(launchGuest,"POST",ownerHeaders,sky,55551,"private",501);
check("unconsented question offers AI without paid call",launchAsk.body?.action==="guest_ai_invitation"&&launchGuest.aiInputs.length===0,launchAsk);
const launchHealth=await invoke(launchGuest,"GET");
check("health advertises production opt-in",launchHealth.body?.customer_ai_beta==="public_opt_in"&&launchHealth.body?.customer_natural_conversation==="explicit_opt_in_private",launchHealth);

const sharedContext={};new Function("globalThis",sharedSource)(sharedContext);
const sharedData=sharedContext.GVS_SHARED_KNOWLEDGE;
const adapterStart=htmlSource.indexOf("function mergeSharedGuides("),adapterEnd=htmlSource.indexOf("const guideArticles=",adapterStart);
const adapterSource=htmlSource.slice(adapterStart,adapterEnd);
const guideStart=adapterEnd+"const guideArticles=mergeSharedGuides(".length,guideEnd=htmlSource.indexOf(",globalThis.GVS_SHARED_KNOWLEDGE);",guideStart);
const legacyGuides=JSON.parse(htmlSource.slice(guideStart,guideEnd));
const merge=new Function("globalThis",adapterSource+"\nreturn mergeSharedGuides;")(sharedContext);
const guides=merge(legacyGuides,sharedData,now);
check("shared manifest has unique IDs and article IDs",sharedData.records.length>=10&&new Set(sharedData.records.map(x=>x.id)).size===sharedData.records.length&&new Set(sharedData.records.map(x=>x.articleId)).size===sharedData.records.length);
check("Mini App retains legacy IDs and adds non-overlapping active guides",guides.length===legacyGuides.length+sharedData.records.filter(x=>x.checked<="2026-12-06"&&x.reviewBy>"2026-12-06"&&!legacyGuides.some(a=>a.id===x.articleId)).length&&legacyGuides.every(a=>guides.some(b=>b.id===a.id)));
check("every active shared article uses exact same bilingual fact and source",sharedData.records.filter(x=>x.checked<="2026-12-06"&&x.reviewBy>"2026-12-06").every(x=>{const a=guides.find(g=>g.id===x.articleId);return a?.r[0]===x.ru.trim()&&a?.e[0]===x.en.trim()&&a.source===x.source&&a.checkedOn===x.checked&&a.reviewAfter===x.reviewBy}));
check("expired shared facts not shown in Mini App",merge(legacyGuides,sharedData,expired).every(a=>!sharedData.records.some(x=>x.articleId===a.id&&x.reviewBy<="2027-03-07")));
check("missing shared file cannot expose stale overlapping addresses",merge(legacyGuides,null,now).every(a=>!["p2-market-nt","p2-market-dn","p2-market-mn","p2-market-sg","p2-market-hn","p2-food-delivery"].includes(a.id)));
check("Mini App script parses",htmlSource.match(/<script>([\s\S]*?)<\/script>/g).every(s=>{try{new Function(s.slice(8,-9));return true}catch{return false}}));
check("Mini App exposes bot link",htmlSource.includes("Ask the GoVietStay assistant")&&htmlSource.includes('src="/shared-knowledge.js"'));

const cross=instance(ownerEnv);
const crossReply=await invoke(cross,"POST",ownerHeaders,"Where is LOTTE MART in Da Nang?",55552,"private",601);
check("verified Bot reply links to Mini App without paid GPT",crossReply.body?.action==="public_verified_local"&&cross.aiInputs.length===0&&Boolean(cross.payloads.at(-1)?.reply_markup?.inline_keyboard?.[0]?.[0]?.web_app?.url),crossReply);
const crossExplicit=await invoke(cross,"POST",ownerHeaders,"/ai Where is LOTTE MART in Da Nang?",55552,"private",602);
check("explicit verified reply links to Mini App without paid GPT",crossExplicit.body?.action==="beta_verified_knowledge"&&cross.aiInputs.length===0&&Boolean(cross.payloads.at(-1)?.reply_markup?.inline_keyboard?.[0]?.[0]?.web_app?.url),crossExplicit);
// AI-first end-to-end mocked webhook regression. Preserve original legacy assertions above.
const firstEnv={...ownerEnv,GVS_AI_FIRST_ENABLED:"1"};
const bookingCheck=instance(firstEnv);
check("N7 dotted date preserved through legacy normalize",bookingCheck.parseTravelDate(bookingCheck.normalize("05.01.2027"))?.value==="2027-01-05");
for(const caption of ["","Help with my trip","胸口痛，要叫救護車"]){
 const photo=await invoke(bookingCheck,"POST",ownerHeaders,{photo:[{file_id:"never-download"}],caption},55554,"private",980);
 check("N12 no photo retention "+caption,photo.body?.action==="photo_handoff"&&bookingCheck.calls.every(c=>c==="sendMessage")&&!bookingCheck.aiInputs.length&&(!caption.includes("胸")||bookingCheck.payloads.at(-1)?.text.includes("115")));
}
const qaDb=new Map([[55551,{enabled:true,version:0,calls:0,last:1,facts:null}]]);
const qa=instance(firstEnv,undefined,qaDb,true);
await invoke(qa,"POST",ownerHeaders,"Da Nang, 7 days",55551,"private",971);
await invoke(qa,"POST",ownerHeaders,"What should we do?",55551,"private",972);
check("N4 ordinary continuation retains seven days",qa.aiInputs.at(-1)?.trip_context?.days===7);
await invoke(qa,"POST",ownerHeaders,"Есть гид на русском?",55551,"private",973);
check("N6 guide query reaches consultation",qa.aiInputs.at(-1)?.question==="Есть гид на русском?");
const offline=instance({...firstEnv,GVS_AI_FIRST_ENABLED:"0",GVS_AI_ENABLED:"0"});
await invoke(offline,"POST",ownerHeaders,"Do I need a visa?",55552,"private",974);
const cont=await invoke(offline,"POST",ownerHeaders,"Russia, 10.01.2027",55552,"private",975);
check("CTX08 follow-up private no model",cont.body?.action==="visa_followup"&&!offline.aiInputs.length);
await invoke(offline,"POST",ownerHeaders,"Where can I buy groceries in Da Nang?",55553,"private",976);
check("offline grocery parity",offline.payloads.at(-1)?.text?.includes("Nại Nam"),offline.payloads.at(-1));
const firstDb={version:0,facts:null};
const firstBot=instance(firstEnv,firstDb);
const firstTurn=await invoke(firstBot,"POST",ownerHeaders,initial,12345,"private",701);
check("AI-first owner routes planning to shared core",firstTurn.body?.action==="ai_first_answer"&&firstBot.aiInputs[0]?.trip_context?.days===3,firstTurn);
const secondBot=instance(firstEnv,firstDb);
const secondTurn=await invoke(secondBot,"POST",ownerHeaders,follow,12345,"private",702);
check("AI-first cold owner retains approved trip facts",secondTurn.body?.action==="ai_first_answer"&&secondBot.aiInputs[0]?.trip_context?.days===3&&secondBot.aiInputs[0]?.trip_context?.preferences.includes("sea"),secondTurn);
const store=new Map();
const firstGuest=instance(firstEnv,{version:0,facts:null},store);
await invoke(firstGuest,"POST",ownerHeaders,"/ai_on",45678,"private",710);
const guestFirst=await invoke(firstGuest,"POST",ownerHeaders,initial,45678,"private",711);
const secondGuest=instance(firstEnv,{version:0,facts:null},store);
const guestNext=await invoke(secondGuest,"POST",ownerHeaders,follow,45678,"private",712);
check("AI-first consented guest retains trip facts across instances",guestFirst.body?.action==="ai_first_answer"&&guestNext.body?.action==="ai_first_answer"&&secondGuest.aiInputs[0]?.trip_context?.days===3&&store.get(45678)?.calls===2,{guestFirst,guestNext});
const knowledgeTurn=await invoke(secondGuest,"POST",ownerHeaders,"Where is LOTTE MART in Da Nang?",45678,"private",713);
check("AI-first model receives approved relevant local evidence",knowledgeTurn.body?.action==="ai_first_answer"&&secondGuest.aiInputs.at(-1)?.verified_evidence?.[0]?.id==="P2-S3-010",knowledgeTurn);
const unknownTurn=await invoke(secondGuest,"POST",ownerHeaders,"Где находится пляж со звездами?",45678,"private",714);
check("AI-first unknown question never injects unrelated facts",unknownTurn.body?.action==="ai_first_answer"&&secondGuest.aiInputs.at(-1)?.verified_evidence?.length===0,unknownTurn);
await invoke(secondGuest,"POST",ownerHeaders,sky,45678,"private",715);
const quotaTurn=await invoke(secondGuest,"POST",ownerHeaders,sky,45678,"private",716);
check("AI-first honors existing five-call quota",quotaTurn.body?.action==="ai_first_unavailable"&&store.get(45678)?.calls===5,quotaTurn);
const offTurn=await invoke(secondGuest,"POST",ownerHeaders,"/ai_off",45678,"private",717);
const afterFirstOff=await invoke(secondGuest,"POST",ownerHeaders,sky,45678,"private",718);
check("AI-first preserves consent opt-out",offTurn.body?.action==="guest_ai_off"&&afterFirstOff.body?.action!=="ai_first_answer"&&!store.get(45678)?.enabled,afterFirstOff);
const shortBot=instance(firstEnv,firstDb);
const shortTurn=await invoke(shortBot,"POST",ownerHeaders,"What about 5 days?",12345,"private",750);
check("AI-first understands short itinerary changes across instances",shortTurn.body?.action==="ai_first_answer"&&shortBot.aiInputs[0]?.trip_context?.days===5&&shortBot.aiInputs[0]?.trip_context?.destination==="Da Nang",shortTurn);
const shortRU=instance(firstEnv,firstDb);
const ruTurn=await invoke(shortRU,"POST",ownerHeaders,"А если 4 дня?",12345,"private",751);
check("AI-first understands Russian short duration changes",ruTurn.body?.action==="ai_first_answer"&&shortRU.aiInputs[0]?.trip_context?.days===4,ruTurn);
const shortVI=instance(firstEnv,firstDb);
const viTurn=await invoke(shortVI,"POST",ownerHeaders,"Còn 6 ngày thì sao?",12345,"private",752);
check("AI-first understands Vietnamese short duration changes",viTurn.body?.action==="ai_first_answer"&&shortVI.aiInputs[0]?.trip_context?.days===6,viTurn);
const freeGuest=instance(firstEnv,{version:0,facts:null},new Map([[54321,{version:0,facts:null,enabled:true,calls:5,last:1}]]));
const handoffStore=new Map([[54322,{version:0,facts:null,enabled:true,calls:5,last:1}]]);
const handoffGuest=instance(firstEnv,{version:0,facts:null},handoffStore,true);
const visa=await invoke(handoffGuest,"POST",ownerHeaders,"Do I need a visa for Vietnam?",54322,"private",761);
check("A01 visa asks for dates without calling a model",visa.body?.action==="ai_first_protected"&&handoffGuest.payloads.at(-1)?.text?.includes("arrival and departure dates"),visa);
for(const enabled of ["0","1"]){
 const bot=instance({...firstEnv,GVS_AI_FIRST_ENABLED:enabled});
 for(const question of ["Нужна виза?", "I need an ambulance", "Thẻ Visa 123456789"]){
  const result=await invoke(bot,"POST",ownerHeaders,question,54326,"private",770+bot.payloads.length);
  const last=bot.payloads.at(-1);
  check("Protected contact with flag "+enabled+" "+question.slice(0,5),result.body?.action==="ai_first_protected" && last?.reply_markup?.inline_keyboard.flat().some(b=>b.url?.includes("wa.me")) && !/123456789|37 USD|USD 37/.test(JSON.stringify(last)) && !bot.aiInputs.length && !bot.storageOps.length,result);
 }
}
const unknownTour=await invoke(handoffGuest,"POST",ownerHeaders,"Do you offer tours to Atlantis?",54322,"private",762);
check("A07 unlisted destination receives team handoff without model or quota",unknownTour.body?.action==="ai_first_answer"&&handoffGuest.payloads.at(-1)?.text?.includes("can’t confirm that excursion")&&handoffGuest.aiInputs.length===0&&handoffStore.get(54322)?.calls===5&&handoffGuest.storageOps.length===0,unknownTour);
// Synthetic webhook only. Store counters, never message contents.
const signals=[];
const sink={recordAiTurn:async ({action})=>{signals.push(action);}};
const signalEnv={...firstEnv,GVS_AI_FIRST_LEARNING_ENABLED:"1"};
const testGuest=(env,learning=sink,consent=true)=>instance(env,{version:0,facts:null},
 new Map([[54323,{learning_consent:consent,version:0,facts:null,enabled:true,calls:0,last:1}]]),true,learning);
const silent=testGuest(firstEnv);
await invoke(silent,"POST",ownerHeaders,"Do you offer tours to Atlantis?",54323,"private",780);
const noNotice=testGuest(signalEnv,sink,false);
await invoke(noNotice,"POST",ownerHeaders,"Do you offer tours to Atlantis?",54323,"private",779);
check("AI consent alone cannot authorize feedback capture",signals.length===0);
const observed=testGuest(signalEnv);
await invoke(observed,"POST",ownerHeaders,"Do I need a visa?",54323,"private",781);
await invoke(observed,"POST",ownerHeaders,"Thanks",54323,"private",782);
await invoke(observed,"POST",ownerHeaders,"Do you offer tours to Atlantis?",12345,"private",783);
await invoke(observed,"POST",ownerHeaders,"Do you offer tours to Atlantis?",54323,"group",784);
await invoke(observed,"POST",ownerHeaders,"Do you offer tours to Atlantis?",54324,"private",785);
check("AI learning skips flag-off, protected, social, owner, group and non-opted-in updates",signals.length===0);
await invoke(observed,"POST",ownerHeaders,"Do you offer tours to Atlantis?",54323,"private",786);
await invoke(observed,"POST",ownerHeaders,"Where is LOTTE Mart in Da Nang?",54323,"private",787);
check("AI learning emits one signal per eligible guest turn",signals.join(",")==="catalog_handoff,ai_first_answer",signals);
const beforeReplay=observed.payloads.length;
const replay=await invoke(observed,"POST",ownerHeaders,"Where is LOTTE Mart in Da Nang?",54323,"private",787);
check("same instance replay sends neither a second answer nor a second signal",replay.body?.action==="duplicate_update"&&observed.payloads.length===beforeReplay&&signals.length===2);
let attempts=0;
const failedSink=testGuest(signalEnv,{recordAiTurn:async()=>{attempts++;throw Error("synthetic");}});
const stillSent=await invoke(failedSink,"POST",ownerHeaders,"Do you offer tours to Atlantis?",54323,"private",788);
check("broken AI learning sink does not retry the guest reply",attempts===1&&stillSent.status===200&&stillSent.body?.ok===true&&failedSink.payloads.filter(x=>x.text).length===1,stillSent);
const nameTurn=await invoke(freeGuest,"POST",ownerHeaders,"Как тебя зовут?",54321,"private",760);
check("AI-first identity works at quota ceiling without paid inference",nameTurn.body?.action==="ai_first_answer"&&freeGuest.aiInputs.length===0&&freeGuest.payloads.at(-1)?.text.includes("GoVietStay"),nameTurn);
check("AI-first never mutates booking store",firstBot.storageOps.length===0&&secondBot.storageOps.length===0&&firstGuest.storageOps.length===0&&secondGuest.storageOps.length===0);
const liveFixture=instance({...ownerEnv,GVS_AI_FIRST_ENABLED:"owner"},{version:0,facts:null});
await invoke(liveFixture,"POST",ownerHeaders,"Посоветуй чистые пляжи на Фукуоке.",12345,"private",900);
const bus=await invoke(liveFixture,"POST",ownerHeaders,"Сколько стоит проезд на местных автобусах?",12345,"private",901);
check("live feedback bus retains Phu Quoc",bus.body?.action==="ai_first_answer"&&liveFixture.aiInputs.at(-1)?.trip_context?.destination==="Phu Quoc",bus);
const plan=await invoke(liveFixture,"POST",ownerHeaders,"Составь маршрут по Фукуоку на 3 дня для двоих.",12345,"private",902);
check("live feedback plan recognizes couple",plan.body?.action==="ai_first_answer"&&liveFixture.aiInputs.at(-1)?.trip_context?.party==="two travelers",plan);
const revise=await invoke(liveFixture,"POST",ownerHeaders,"А если 5 дней? Мы не любим толпы туристов.",12345,"private",903);
check("live feedback multi sentence duration and quiet preference",revise.body?.action==="ai_first_answer"&&liveFixture.aiInputs.at(-1)?.trip_context?.destination==="Phu Quoc"&&liveFixture.aiInputs.at(-1)?.trip_context?.days===5&&liveFixture.aiInputs.at(-1)?.trip_context?.party==="two travelers"&&liveFixture.aiInputs.at(-1)?.trip_context?.preferences.includes("quiet"),{revise,input:liveFixture.aiInputs.at(-1)});
const independent=await invoke(liveFixture,"POST",ownerHeaders,"Я не хочу покупать экскурсии. Хочу путешествовать самостоятельно.",12345,"private",904);
check("live feedback independent travel retains Phu Quoc",independent.body?.action==="ai_first_answer"&&liveFixture.aiInputs.at(-1)?.trip_context?.destination==="Phu Quoc",independent);
const switched=await invoke(liveFixture,"POST",ownerHeaders,"À mà ở Đà Nẵng ăn mì Quảng ở đâu ngon?",12345,"private",905);
check("live feedback new city overrides destination",switched.body?.action==="ai_first_answer"&&liveFixture.aiInputs.at(-1)?.trip_context?.destination==="Da Nang",switched);
check("company policy rules present",aiFirstSource.includes("approved company catalog")&&aiFirstSource.includes("complimentary eSIM"));

const dt=Date.parse("2026-12-15T07:45:00Z"),de=Date.parse("2027-03-09T00:00:00Z"),dc={};
new Function("globalThis",sharedSource)(dc);new Function("globalThis",retrievalSource)(dc);
const dm=dc.GVS_SHARED_KNOWLEDGE,di="p4-dn-ordering-practical",dr=dm.records.find(x=>x.id===di),dl=instance({}).knowledge;
const retrieveDining=(question,lang,records=dm.records,version=dm.version,now=dt)=>dc.GVS_AI_RETRIEVAL.retrieve({question,lang,records,version,now});
for(const [lang,q,want] of [["en","How do I order seafood in Da Nang?",true],["ru","Как заказать морепродукты в Да Нанге?",true],["vi","Cách gọi hải sản ở Đà Nẵng?",true],["en","How do I order seafood in Da Nang or Hanoi?",false],["ru","Сколько стоит заказать морепродукты в Дананге?",false],["vi","Cách gọi hải sản ở Đà Nẵng? Đặt bàn giúp tôi",false],["en","How do I order seafood in Da Nang with shellfish allergy?",false],["en","How do I order seafood in Hanoi?",false]]){
 check("combined Bot dining "+q,(dl.lookupDailyCulture(q,lang,dt)?.id===di)===want);
 check("combined AI dining "+q,retrieveDining(q,lang).some(x=>x.id===di)===want);
}
const dq="How do I order seafood in Da Nang?",df={...dr,en:"Synthetic unapproved text"};
check("combined manifest 11 records",dm.records.length===11);
check("combined manifest frozen",Object.isFrozen(dm)&&Object.isFrozen(dm.records)&&Object.isFrozen(dr));
check("combined forged record rejected",retrieveDining(dq,"en",[df]).length===0);
check("combined wrong release rejected",retrieveDining(dq,"en",dm.records,"wrong").length===0);
check("combined duplicate article rejected",retrieveDining(dq,"en",[dr,df]).length===0);
check("combined expired AI rejected",retrieveDining(dq,"en",dm.records,dm.version,de).length===0);
const dg=dc.GVS_MERGE_GUIDES([],dm,dt).find(x=>x.id===di);
check("combined guide provenance",dg?.sharedVersion===dm.version&&dg?.source===dr.source&&dg?.sourceIds?.[0]===di);
check("combined guide exact text",dg?.r?.[0]===dr.ru&&dg?.e?.[0]===dr.en);
check("combined guide forged rejected",!dc.GVS_MERGE_GUIDES([],{records:[df],version:dm.version},dt).some(x=>x.id===di));
check("combined guide expired rejected",!dc.GVS_MERGE_GUIDES([],dm,de).some(x=>x.id===di));
check("combined guide stale rejected",!dc.GVS_MERGE_GUIDES([dg],{records:[],version:"wrong"},dt).some(x=>x.id===di));

for(const stopText of ["Please stop messaging me.","Не пишите мне больше.","Đừng nhắn tin cho tôi nữa.","/stop","/ai Please stop messaging me."]){
 const stopFixture=instance({TELEGRAM_WEBHOOK_SECRET:"mock-secret",GVS_AI_ENABLED:"1",OPENAI_API_KEY:"synthetic"});
 const stopResponse=await invoke(stopFixture,"POST",{"x-telegram-bot-api-secret-token":"mock-secret"},stopText);
 check("explicit stop without side effects "+stopText,stopResponse.status===200&&stopResponse.body.action==="stop_request_no_reply"&&stopResponse.calls.length===0&&stopFixture.aiInputs.length===0&&stopFixture.storageOps.length===0,stopResponse);
}
return results;
})();
for(const r of results)test(r.name,()=>assert.equal(r.ok,true,JSON.stringify(r.extra)));
