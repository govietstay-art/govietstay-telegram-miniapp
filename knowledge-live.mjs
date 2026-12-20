import "./shared-knowledge.js";
// Reuses the existing reviewed exporter validation. This is a public, read-only cache,
// never a write endpoint or a connection to private Supabase.
import {canonicalManifestDigest,hasSensitiveOrInternalData,isSafeMatchRegex,isValidIsoDay,isValidPublicHttpsSource} from "./scripts/export-shared-knowledge.mjs";
export const FEED_URL="https://raw.githubusercontent.com/govietstay-art/govietstay-telegram-miniapp/refs/heads/feature/chatgpt/approved-knowledge-feed/knowledge-feed.json";
const TTL=60_000, MAX_AGE=36*3600_000, MAX_BYTES=2_000_000;
const unavailable=()=>({version:"unavailable",records:[]});
const hasKeys=(v,keys)=>v&&typeof v==="object"&&!Array.isArray(v)&&Object.keys(v).every(k=>keys.includes(k));
const id=x=>typeof x==="string"&&/^[A-Za-z0-9_-]{1,128}$/.test(x);
const txt=(x,max=4000)=>typeof x==="string"&&x.length>0&&x.length<=max;
const legacyDigests=new Set((globalThis.GVS_SHARED_KNOWLEDGE?.records||[]).map(r=>canonicalManifestDigest([r])));
export function validatePublicFeed(data, now=Date.now()){
 if(!hasKeys(data,["schemaVersion","publishedAt","manifest","managedIds"])||data.schemaVersion!=="gvs-public-snapshot-v1"||typeof data.publishedAt!=="string")throw Error("feed_schema");
 const at=Date.parse(data.publishedAt);
 if(!Number.isFinite(at)||at>now+600000||now-at>MAX_AGE)throw Error("feed_stale");
 const m=data.manifest;
 if(!hasKeys(m,["version","records"])||typeof m.version!=="string"||!/^[0-9]{8}-sync-[a-f0-9]{8}$/.test(m.version)||!Array.isArray(m.records)||m.records.length>500)throw Error("manifest_schema");
 const seen=new Set();
 for(const r of m.records){
  if(!hasKeys(r,["id","articleId","kind","category","city","topic","status","source","checked","reviewBy","title","en","ru","vi","keys","match"])||
     !id(r.id)||!id(r.articleId)||seen.has(r.id)||seen.has(r.articleId)||!id(r.city)||!id(r.topic)||
     r.status!=="source_checked_adaptation"||!["local","culture"].includes(r.kind)||!isValidPublicHttpsSource(r.source)||
     !isValidIsoDay(r.checked)||!isValidIsoDay(r.reviewBy)||r.reviewBy<=r.checked||
     !hasKeys(r.title,["en","ru","vi"])||!["en","ru","vi"].every(l=>txt(r[l])&&txt(r.title[l],300))||!txt(r.keys,2000)||
     (r.category!==undefined&&!id(r.category))||(r.kind==="local"&&!id(r.category))||
     (r.kind==="culture"&&!isSafeMatchRegex(r.match))||(r.match!==undefined&&!isSafeMatchRegex(r.match))||
     (!legacyDigests.has(canonicalManifestDigest([r]))&&[r.id,r.articleId,r.city,r.topic,r.category||"",r.source,r.match||"",r.keys,r.en,r.ru,r.vi,r.title.en,r.title.ru,r.title.vi].some(hasSensitiveOrInternalData)))throw Error("record_schema");
  seen.add(r.id);seen.add(r.articleId);
 }
 if(canonicalManifestDigest(m.records).slice(0,8)!==m.version.split("-").at(-1))throw Error("manifest_digest");
 if(!Array.isArray(data.managedIds)||data.managedIds.length>500||data.managedIds.some(x=>!id(x)||!m.records.some(r=>r.id===x))||new Set(data.managedIds).size!==data.managedIds.length)throw Error("managed_ids");
 const today=new Date(now+7*3600000).toISOString().slice(0,10);
 return {...m,records:m.records.filter(r=>r.checked<=today&&today<r.reviewBy)};
}
export function createKnowledgeReader({fetcher=fetch, clock=Date.now}={}){
 let cache=null, checkedAt=0, pending=null;
 return async function read(){
  const now=clock();
  if(cache&&now-checkedAt<TTL)return cache;
  if(pending)return pending;
  pending=(async()=>{
   try{
    const res=await fetcher(FEED_URL,{method:"GET",redirect:"error",headers:{Accept:"application/json"},signal:AbortSignal.timeout(2500),cache:"no-store"});
    if(!res.ok||Number(res.headers?.get("content-length")||0)>MAX_BYTES)throw Error("feed_http");
    if(!res.body?.getReader)throw Error("feed_body");
    const reader=res.body.getReader(), chunks=[];let bytes=0;
    try{while(true){const {done,value}=await reader.read();if(done)break;bytes+=value.byteLength;if(bytes>MAX_BYTES){await reader.cancel();throw Error("feed_size");}chunks.push(Buffer.from(value));}}finally{reader.releaseLock();}
    const validated=validatePublicFeed(JSON.parse(Buffer.concat(chunks).toString("utf8")),clock());
    cache=validated;checkedAt=clock();return cache;
   }catch{cache=null;checkedAt=0;return unavailable();}
   finally{pending=null;}
  })();
  return pending;
 };
}
const remoteRead=createKnowledgeReader();
// Local tests/dev use the original bundled fixture. Real Vercel runtime always reads
// the public feed; stale or unavailable feed fails closed, other bot features unaffected.
export async function getKnowledge({env=process.env,baseline=globalThis.GVS_SHARED_KNOWLEDGE}={}){
 if(env.VERCEL!=="1")return baseline||unavailable();
 return remoteRead();
}
export function toKnowledgeScript(manifest){
 return "globalThis.GVS_SHARED_KNOWLEDGE = "+JSON.stringify(manifest).replace(/</g,"\\u003c").replace(/>/g,"\\u003e").replace(/\u2028/g,"\\u2028").replace(/\u2029/g,"\\u2029")+";\n";
}
