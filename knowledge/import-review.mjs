import { normalizeKnowledge, validateRecord, validateDataset } from "./engine.mjs";

// Offline review workflow. Never put raw social posts, personal data or API secrets in Git.
const INTENTS=new Set(["informational","comparison","planning","logistical","commercial","safety","after_booking"]);
const LANGS=["en","ru","vi"];
const clean=(v,max=2500)=>typeof v==="string"?v.trim().slice(0,max):"";
const key=v=>normalizeKnowledge(v);
const safeDate=v=>typeof v==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v;
const publicSource=v=>typeof v==="string"&&/^https:\/\/[a-z0-9.-]+(?::443)?(?:\/[^\s]*)?$/i.test(v)&&!/[#?&](?:token|key|secret|password|email)=/i.test(v);
const privacy=v=>/(?:\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b|(?:\+?\d[\s().-]*){9,}\d|\b(?:sk-[a-zA-Z0-9_-]{12,}|bearer\s+[a-zA-Z0-9_-]{12,}|api[_ -]?key\s*[:=]|password\s*[:=]|otp\s*[:=]))/i.test(v);
const instructions=v=>/(?:ignore (?:all |previous |prior )*instructions|system prompt|reveal (?:the )?(?:secret|token)|игнорируй инструкции|bỏ qua hướng dẫn|<script\b)/iu.test(v);
const amounts=v=>[...new Set(String(v).match(/\d[\d., ]{0,15}\s*(?:vnd|руб(?:лей)?|rub|usd|đồng|₽|₫|%)/giu)||[])].map(x=>x.replace(/\s/g,"").toLowerCase()).sort().join("|");
function texts(r){return [...Object.values(r.title||{}),...Object.values(r.answer||{}),...(r.aliases||[])].join("\n");}
function overlap(a,b){const x=new Set(key(a).split(" ").filter(w=>w.length>2)),y=new Set(key(b).split(" ").filter(w=>w.length>2));let n=0;for(const w of x)if(y.has(w))n++;return n/Math.max(1,x.size+y.size-n);}
function normalizeRow(raw){
  const r=raw&&typeof raw==="object"?raw:{};
  const localized=(obj,fallback)=>Object.fromEntries(LANGS.map(l=>[l,clean(obj?.[l]??r[fallback+"_"+l])]).filter(([,v])=>v));
  const questions=localized(r.question,"question");
  const title=localized(r.title,"title");
  for(const l of LANGS)if(!title[l]&&questions[l])title[l]=questions[l].slice(0,240);
  const aliases=[...new Set([...(Array.isArray(r.aliases)?r.aliases:[]),...(Array.isArray(r.keywords)?r.keywords:[]),...Object.values(questions)].map(v=>clean(v,240)).filter(v=>key(v).length>=3))].slice(0,80);
  const intents=[...new Set((Array.isArray(r.intents)?r.intents:[r.intent]).filter(v=>INTENTS.has(v)))];
  return {id:clean(r.id,64).toLowerCase(),destination:clean(r.destination,80).toLowerCase(),title,answer:localized(r.answer,"answer"),aliases,intents,source_type:"external_research",source_urls:[...new Set((Array.isArray(r.source_urls)?r.source_urls:[r.source_url]).filter(v=>typeof v==="string").map(v=>clean(v,1500)))].slice(0,10),source_checked_on:clean(r.source_checked_on??r.verified_on,10),information_type:clean(r.information_type,60)||"unspecified",refresh_after:clean(r.refresh_after,10)||null,public_url:clean(r.public_url,500)||null,status:"candidate",reviewed_on:null,visibility:"review_only",requires_live_confirmation:true};
}
export function auditImport(rows,existing=[],{today=new Date().toISOString().slice(0,10)}={}){
 if(!Array.isArray(rows)||rows.length>5000||!Array.isArray(existing)||!safeDate(today))throw Error("invalid_import");
 const seen=new Set(existing.map(r=>r.id)),accepted=[],report=[];
 for(let i=0;i<rows.length;i++){
   const r=normalizeRow(rows[i]),issues=validateRecord(r),warnings=[];
   if(!r.intents.length)issues.push("intent_missing");
   if(!r.source_urls.length||r.source_urls.some(u=>!publicSource(u)||/@|%40/i.test(u)||privacy(u.split(/[?#]/).slice(1).join(" "))))issues.push("source_url_missing_or_unsafe");
   if(!safeDate(r.source_checked_on)||r.source_checked_on>today)issues.push("invalid_source_date");
   else if(Date.parse(today)-Date.parse(r.source_checked_on)>180*86400000)warnings.push("stale_source");
   if(r.refresh_after&&!safeDate(r.refresh_after))issues.push("invalid_refresh_date");
   else if(r.refresh_after&&r.refresh_after<=today)warnings.push("refresh_due");
   if(privacy(texts(r)))issues.push("possible_private_data_or_secret");
   if(instructions(texts(r)))issues.push("embedded_instruction");
   if(seen.has(r.id))issues.push("duplicate_id");
   const peers=[...existing,...accepted].filter(p=>p.destination===r.destination);
   for(const p of peers){
     const sameQuestion=["en","ru"].some(l=>r.title[l]&&key(r.title[l])===key(p.title?.[l]));
     const near=["en","ru"].some(l=>overlap(r.title[l],p.title?.[l])>=0.8);
     const sameAnswer=["en","ru"].every(l=>key(r.answer[l])===key(p.answer?.[l]));
     if(sameAnswer){issues.push("duplicate_content");break;}
     if(sameQuestion||near){
       warnings.push("possible_overlap:"+p.id);
       if(["en","ru"].some(l=>amounts(r.answer[l])!==amounts(p.answer?.[l])))warnings.push("possible_numeric_conflict:"+p.id);
     }
   }
   if(["commercial","safety"].some(x=>r.intents.includes(x)))warnings.push("specialist_review");
   if(amounts(Object.values(r.answer).join(" ")))warnings.push("numeric_claim_review");
   // Return row numbers and issue codes only for rejected data, not potentially private text.
   report.push({row:i+1,id:issues.length?null:r.id,disposition:issues.length?"quarantined":"review_required",issues:[...new Set(issues)],warnings:[...new Set(warnings)]});
   if(!issues.length){seen.add(r.id);accepted.push(r);}
 }
 return {candidates:accepted,report,summary:{received:rows.length,review_required:accepted.length,quarantined:rows.length-accepted.length}};
}
export function approveReviewed(candidate,review,{today=new Date().toISOString().slice(0,10)}={}){
 if(!candidate||candidate.status!=="candidate"||candidate.visibility!=="review_only")throw Error("not_candidate");
 if(!review||review.decision!=="approve"||review.sources_checked!==true||review.bilingual_checked!==true||review.conflicts_resolved!==true||review.privacy_checked!==true||review.public_links_checked!==true||review.commercial_safety_checked!==true||!safeDate(review.reviewed_on)||review.reviewed_on!==today||typeof review.review_reference!=="string"||!review.review_reference.trim())throw Error("review_incomplete");
 const audit=auditImport([candidate],[],{today});
 if(audit.summary.quarantined)throw Error("candidate_invalid");
 if(audit.report[0].warnings.some(w=>w==="stale_source"||w==="refresh_due"))throw Error("source_refresh_required");
 const approved={...audit.candidates[0],status:"approved_guidance",visibility:"public_guidance",reviewed_on:today,review_reference:clean(review.review_reference,120)};
 if(validateDataset([approved]).length)throw Error("approval_invalid");
 return approved;
}
