import assert from "node:assert/strict";
import test from "node:test";
import {readFileSync} from "node:fs";
import {canonicalManifestDigest,parseSharedKnowledgeSource} from "../scripts/export-shared-knowledge.mjs";
import {validatePublicFeed,createKnowledgeReader,toKnowledgeScript} from "../knowledge-live.mjs";
import {buildPublicSnapshot} from "../scripts/publish-knowledge-snapshot.mjs";
const now=Date.parse("2026-12-20T02:00:00Z");
const base=parseSharedKnowledgeSource(readFileSync(new URL("../shared-knowledge.js",import.meta.url),"utf8"));
const record={id:"test-hue-grocery",articleId:"test-hue-grocery",kind:"local",category:"supermarket",topic:"daily",city:"hue",source:"https://www.aeon.com.vn/he-thong-aeon-vietnam",title:{en:"Hue groceries",ru:"Продукты в Хюэ",vi:"Siêu thị Huế"},en:"Test grocery guidance in Hue.",ru:"Тестовая подсказка о магазинах в Хюэ.",vi:"Nội dung thử nghiệm về siêu thị Huế.".replace("thử nghiệm","mẫu"),keys:"grocery supermarket hue siêu thị",audience:"public",contains_pii:false,author_staff_id:"fixture-author",reviewer_staff_id:"fixture-reviewer"};
const row={id:record.id,source_verified:"2026-12-20",recheck_by:"2027-01-20",review_status:"approved",ru_review_needed:false,record};
const p={schemaVersion:"gvs-learning-source-rehearsal-v1",mode:"read_only_rehearsal",snapshotComplete:false,allowEmptySnapshot:false,lessonBundles:[],revokedIds:[],candidateCount:1,researchRecords:[row]};
const {envelope}=buildPublicSnapshot(p,null,{now,baseline:base});
const build=(records,versionDate="20261220",at=now,managedIds=[])=>({schemaVersion:"gvs-public-snapshot-v1",publishedAt:new Date(at).toISOString(),manifest:{version:versionDate+"-sync-"+canonicalManifestDigest(records).slice(0,8),records},managedIds});
test("public projection -> new artifact, pending and reviewer metadata excluded",()=>{
 assert.equal(envelope.manifest.records.length,base.records.length+1);
 assert.ok(envelope.manifest.records.some(x=>x.id===record.id));
 assert.ok(!JSON.stringify(envelope).includes("fixture-reviewer"));
 assert.throws(()=>buildPublicSnapshot({...p,researchRecords:[{...row,review_status:"pending"}]},null,{now,baseline:base}));
 assert.throws(()=>buildPublicSnapshot({...p,researchRecords:[{...row,record:{...record,contains_pii:true}}]},null,{now,baseline:base}));
 const replay=buildPublicSnapshot(p,envelope,{now:now+100,baseline:base});
 assert.equal(replay.receipt.changed,false);assert.equal(replay.envelope.manifest.version,envelope.manifest.version);
});
test("managed row missing or explicitly revoked is retracted, legacy preserved",()=>{
 const next=buildPublicSnapshot({...p,candidateCount:0,researchRecords:[],revokedIds:[record.id]},envelope,{now:now+500,baseline:base});
 assert.equal(next.envelope.manifest.records.length,base.records.length);
 assert.ok(!next.envelope.manifest.records.some(x=>x.id===record.id));
 assert.deepEqual(next.envelope.managedIds,[]);
 const missing=buildPublicSnapshot({...p,candidateCount:0,researchRecords:[]},envelope,{now:now+500,baseline:base});
 assert.equal(missing.envelope.manifest.records.length,base.records.length);
});
test("runtime rejects stale envelope, tampered digest, private fields and unknown record fields",()=>{
 assert.throws(()=>validatePublicFeed(envelope,now+37*3600000));
 const tamper=structuredClone(envelope);tamper.manifest.records[0].en="different";assert.throws(()=>validatePublicFeed(tamper,now));
 const secret=build([{...base.records[0],reviewer_staff_id:"private"}]);assert.throws(()=>validatePublicFeed(secret,now));
 const pii=build([{...base.records[0],en:"Email example@example.com"}]);assert.throws(()=>validatePublicFeed(pii,now));
});
test("refresh same consumer without redeploy, TTL, failure closes",async()=>{
 let at=now, current=envelope,calls=0,fail=false;
 const get=createKnowledgeReader({clock:()=>at,fetcher:async()=>{calls++;if(fail)throw Error("offline");return new Response(JSON.stringify(current));}});
 const before=await get();assert.ok(before.records.some(x=>x.id===record.id));
 await get();assert.equal(calls,1);
 current=build(base.records,"20261220",now+61000);at+=61000;
 const after=await get();assert.ok(!after.records.some(x=>x.id===record.id));assert.equal(calls,2);
 fail=true;at+=61000;assert.deepEqual(await get(),{version:"unavailable",records:[]});
});
test("same snapshot drives Bot RU/EN and Mini App guide merge; no private record",()=>{
 const bot=readFileSync(new URL("../api/telegram.js",import.meta.url),"utf8");
 const block=bot.slice(bot.indexOf("const GVS_PUBLIC_LOCAL ="),bot.indexOf("// Self-contained AI pilot"));
 const lookup=new Function("globalThis",block+";return GVS_PUBLIC_LOCAL")({GVS_SHARED_KNOWLEDGE:base});
 const live=validatePublicFeed(envelope,now);
 assert.equal(lookup.lookupLocalKnowledge("Where is a supermarket in Hue?","en",now,live)?.id,record.id);
 assert.equal(lookup.lookupLocalKnowledge("Где супермаркет в Хюэ?","ru",now,live)?.id,record.id);
 const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
 const fn=html.slice(html.indexOf("function mergeSharedGuides("),html.indexOf("const guideArticles=mergeSharedGuides"));
 const merge=new Function(fn+";return mergeSharedGuides")();
 const guide=merge([],live,now).find(x=>x.id===record.articleId);
 assert.equal(guide.sourceIds[0],record.id);assert.equal(guide.sharedVersion,live.version);
 const scope={};new Function("globalThis",toKnowledgeScript(live))(scope);assert.equal(scope.GVS_SHARED_KNOWLEDGE.version,live.version);
});
