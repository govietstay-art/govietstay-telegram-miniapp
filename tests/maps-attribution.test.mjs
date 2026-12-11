import test from "node:test";import assert from "node:assert/strict";import fs from "node:fs";import vm from "node:vm";
// Google Maps attribution (ops-hub #12). Extracts the helpers from api/telegram.js without running the webhook.
const src=fs.readFileSync(new URL("../api/telegram.js",import.meta.url),"utf8");
const grab=(name)=>{const i=src.indexOf(`function ${name}(`);return src.slice(i,src.indexOf("\n}\n",i)+2);};
const ctx={MINI_APP_URL:"https://project-e3jce.vercel.app",comboName:()=>"",localizedTopic:(t)=>t||"GoVietStay",locationName:(l)=>l};
vm.createContext(ctx);vm.runInContext([grab("marketingSource"),grab("miniAppUrl"),grab("buildWhatsAppUrl")].join("\n")+";this.f={marketingSource,miniAppUrl,buildWhatsAppUrl};",ctx);
const {marketingSource,miniAppUrl,buildWhatsAppUrl}=ctx.f;
test("only whitelisted Google Maps start sources are recognised",()=>{
 for(const s of ["ru_google_maps","en_google_maps","google_maps"])assert.equal(marketingSource({source:s}),"google_maps");
 for(const s of ["en_saigon_GVS-WEB-20261211-ABCDE","ru_bana_widget","google_maps_x","",undefined])assert.equal(marketingSource({source:s}),null);
});
test("Mini App URL carries src only for Google Maps visitors",()=>{
 assert.equal(miniAppUrl({source:"ru_google_maps"}),"https://project-e3jce.vercel.app?src=google_maps");
 assert.equal(miniAppUrl({source:"ru_saigon"}),"https://project-e3jce.vercel.app");
 assert.equal(miniAppUrl(null),"https://project-e3jce.vercel.app");
});
test("WhatsApp handoff adds one Source line for Google Maps and is unchanged otherwise",()=>{
 const base={activeTopic:"cham",travelDate:"2026-12-20",guestCount:2};
 const ru=decodeURIComponent(buildWhatsAppUrl({...base,source:"ru_google_maps"},"ru").split("text=")[1]);
 assert.match(ru,/Источник: Google Maps$/);
 const en=decodeURIComponent(buildWhatsAppUrl({...base,source:"en_google_maps"},"en").split("text=")[1]);
 assert.match(en,/Source: Google Maps$/);
 const plain=decodeURIComponent(buildWhatsAppUrl(base,"en").split("text=")[1]);
 assert.ok(!plain.includes("Source"));
 assert.ok(!plain.includes("Google Maps"));
});
test("Mini App wraps askLink only for google_maps and keeps text otherwise",()=>{
 const html=fs.readFileSync(new URL("../index.html",import.meta.url),"utf8");
 const start=html.indexOf("<script>",html.indexOf("Google Maps attribution (ops-hub #12)")-200)+8;const block=html.slice(start,html.indexOf("</script>",start));
 const run=(search,startParam)=>{const store={};const sb={location:{search},URLSearchParams,String,sessionStorage:{getItem:k=>store[k]??null,setItem:(k,v)=>{store[k]=v}},Telegram:{WebApp:{initDataUnsafe:{start_param:startParam}}},lang:"ru",renders:0};
  sb.window=sb;sb.render=()=>{sb.renders++};vm.createContext(sb);vm.runInContext("function askLink(t){return 'https://wa.me/84937762607?text='+encodeURIComponent(t)}",sb);vm.runInContext(block,sb);return sb;};
 const a=run("?src=google_maps");assert.match(decodeURIComponent(a.askLink("Здравствуйте")),/Здравствуйте\nИсточник: Google Maps$/);assert.equal(a.renders,1);
 const b=run("",  "ru_google_maps");assert.match(decodeURIComponent(b.askLink("Hi")),/Источник: Google Maps$/);
 const c=run("?src=evil");assert.equal(decodeURIComponent(c.askLink("Hi")).endsWith("Hi"),true);assert.equal(c.renders,0);
});
