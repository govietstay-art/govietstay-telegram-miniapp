// Server-side read-only pilot handler. Not installed as a deployed route.
// The caller must supply an independently provisioned least-privilege
// readProjection adapter. No default database client, credentials, or write API.
import { createHash, timingSafeEqual } from "node:crypto";
import { assertRehearsalSourcePayload } from "./run-daily-sync.mjs";

const MAX_BYTES=2_000_000;
const digest=s=>createHash("sha256").update(s,"utf8").digest();
const fields=new Set(["id","source_verified","recheck_by","ru_review_needed","review_status","record"]);
const recordFields=new Set(["id","articleId","kind","category","city","topic","audience","contains_pii","source","author_staff_id","reviewer_staff_id","title","en","ru","vi","keys","match"]);
function exactKeys(v, allowed) {
  return !!v && typeof v==="object" && !Array.isArray(v) &&
    Object.keys(v).every(k=>allowed.has(k));
}
function text(v,max=4000){return typeof v==="string"&&v.length>0&&v.length<=max&&v.trim()===v;}
function id(v){return typeof v==="string"&&/^[A-Za-z0-9_-]{1,128}$/.test(v);}
function day(v){if(typeof v!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(v))return false;const n=Date.parse(v+"T00:00:00Z");return Number.isFinite(n)&&new Date(n).toISOString().slice(0,10)===v;}
function checkProjection(payload,now) {
  assertRehearsalSourcePayload(payload);
  const today=new Date(now+7*3600000).toISOString().slice(0,10);
  const ids=new Set(),articles=new Set();
  for(const row of payload.researchRecords){
    if(!exactKeys(row,fields)||!id(row.id)||row.review_status!=="approved"||row.ru_review_needed!==false||
       !day(row.source_verified)||!day(row.recheck_by)||row.source_verified>today||row.recheck_by<=today||
       row.source_verified>=row.recheck_by)throw Error("Invalid projection");
    const a=row.record;
    if(!exactKeys(a,recordFields)||a.id!==row.id||!id(a.articleId)||ids.has(a.id)||articles.has(a.articleId)||
       (a.id!==a.articleId&&(ids.has(a.articleId)||articles.has(a.id)))||
       a.audience!=="public"||a.contains_pii!==false||
       !text(a.author_staff_id,128)||!text(a.reviewer_staff_id,128)||a.author_staff_id===a.reviewer_staff_id||
       !["local","culture"].includes(a.kind)||!id(a.city)||!id(a.topic)||
       (a.kind==="local"&&(!id(a.category)||a.match!==undefined))||
       (a.kind==="culture"&&(!text(a.match,500)))||
       !exactKeys(a.title,new Set(["en","ru","vi"]))||
       !["en","ru","vi"].every(l=>text(a[l])&&text(a.title[l],300))||
       !text(a.keys,2000)||!text(a.source,1000))throw Error("Invalid projection");
    const u=new URL(a.source);
    if(u.protocol!=="https:"||u.username||u.password||u.port||u.search||u.hash)throw Error("Invalid projection");
    ids.add(a.id);articles.add(a.articleId);
  }
  const body=JSON.stringify(payload);
  if(Buffer.byteLength(body,"utf8")>MAX_BYTES)throw Error("Projection limit exceeded");
  return body;
}
export function createLearningSourceHandler({token,readProjection,enabled=false,now=Date.now}={}) {
  const headers={"content-type":"application/json; charset=utf-8","cache-control":"no-store, private","x-content-type-options":"nosniff"};
  const reply=(status,error,extra={})=>new Response(JSON.stringify({error}),{status,headers:{...headers,...extra}});
  // A dedicated high-entropy token, separate from all write/admin credentials.
  const expected=typeof token==="string"&&/^[A-Za-z0-9_-]{43,128}$/.test(token)?digest(token):null;
  return async function learningSource(request){
    if(!enabled||!expected||typeof readProjection!=="function")return reply(503,"pilot_disabled");
    if(request.method!=="GET")return reply(405,"method_not_allowed",{"allow":"GET"});
    const url=new URL(request.url);
    if(url.search||url.hash)return reply(400,"query_not_allowed");
    const authorization=request.headers.get("authorization")||"";
    const supplied=/^Bearer ([A-Za-z0-9_-]{43,128})$/.exec(authorization);
    if(!supplied||!timingSafeEqual(expected,digest(supplied[1])))return reply(401,"unauthorized");
    try{
      // No request-driven table, filter, query, or audience. Adapter returns
      // one bounded, already allowlisted SELECT projection; no raw records.
      const body=checkProjection(await readProjection(),now());
      return new Response(body,{status:200,headers});
    }catch{
      // Never surface DB errors, authorization headers or private row values.
      return reply(503,"source_unavailable");
    }
  };
}
