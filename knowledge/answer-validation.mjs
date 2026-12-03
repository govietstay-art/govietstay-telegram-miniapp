import { validateRecord } from "./engine.mjs";
import { composeGrounded } from "./concepts.mjs";
// Final gate for knowledge-derived answers, not for legacy intent handlers.
export function validateGroundedAnswer(output,records,{lang="en",today=new Date().toISOString().slice(0,10),maxLength=3500}={}){
 const issues=[];
 if(!output||typeof output.text!=="string"||!Array.isArray(output.recordIds)||!output.recordIds.length||output.recordIds.length>2)return {ok:false,issues:["invalid_output"]};
 if(output.text.length>maxLength||!output.text.trim())issues.push("length");
 if(new Set(output.recordIds).size!==output.recordIds.length)issues.push("duplicate_record");
 const chosen=[];
 for(const id of output.recordIds){
   const rows=records.filter(r=>r?.id===id);
   if(rows.length!==1){issues.push("unknown_or_duplicate_source");continue;}
   const r=rows[0];
   if(validateRecord(r).length||r.status!=="approved_guidance"||r.visibility!=="public_guidance"||r.reviewed_on>today||Date.parse(r.reviewed_on)<Date.parse(today)-180*86400000||(r.expires_on&&r.expires_on<today)||!r.answer[lang]){issues.push("ineligible_source");continue;}
   if(r.refresh_after&&(!/^\d{4}-\d{2}-\d{2}$/.test(r.refresh_after)||!Number.isFinite(Date.parse(r.refresh_after))||r.refresh_after<=today)){issues.push("refresh_due");continue;}
   if(r.source_type==="external_research"&&(!r.review_reference||!r.source_checked_on||r.source_checked_on>today||Date.parse(r.source_checked_on)<Date.parse(today)-180*86400000||!r.source_urls?.length)){issues.push("external_review_missing_or_stale");continue;}
   chosen.push({id:r.id,answer:r.answer[lang],public_url:r.public_url});
 }
 if(!issues.length){
   const expected=composeGrounded(chosen,{maxLength});
   if(!expected||expected.text!==output.text||output.mode!=="grounded_extractive")issues.push("ungrounded_text");
 }
 return {ok:issues.length===0,issues:[...new Set(issues)]};
}
