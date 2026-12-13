// Offline only. Inputs must come from trusted, reviewed snapshots, never a
// webhook. No database, filesystem, model, or publication side effects.
import {createHash} from "node:crypto";
const hash=x=>createHash("sha256").update(JSON.stringify(x)).digest("hex");
const day=x=>typeof x==="string" && /^\d{4}-\d{2}-\d{2}$/.test(x) &&
 Number.isFinite(Date.parse(x)) && new Date(x).toISOString().slice(0,10)===x;
function requireReview(ok){if(!ok)throw Error("Correction requires review");}
const languages=["en","ru","vi"];
// Only the private composition root supplies these functions. Never accept
// them, the review decision or a clock from a request or a model.
export function fingerprint({manifest,id,replyCase,template,research,translations}){
 const {review_digest,...record}=research.record;
 return hash([manifest,id,replyCase.id,replyCase.intent,replyCase.family_code,replyCase.language,
  template.id,template.source_case_id,template.body,{...research,record},
  ...languages.map(l=>[l,translations[l]])]);
}
export function reviewReader({readCurrent,clock=Date.now}){
 return function previewCorrection(candidate){
 const data=structuredClone(candidate);
 const {manifest,id,replyCase,template,research,translations}=data;
 const now=clock(),today=new Date(now+7*3600000).toISOString().slice(0,10);
 const decision=readCurrent(id);
 requireReview(decision?.active===true && decision.role==="knowledge_reviewer" &&
  typeof decision.reviewer==="string" && decision.reviewer.trim() && decision.author &&
  decision.author!==decision.reviewer && decision.piiReviewed===true &&
  Number.isSafeInteger(decision.revision)&&decision.revision>0 &&
  decision.baseVersion===manifest.version && decision.researchId===research.id &&
  decision.caseId===replyCase.id && decision.templateId===template.id &&
  Number.isSafeInteger(decision.approvedAt)&&decision.approvedAt<=now &&
  decision.approvedAt>=Date.parse(research.source_verified+"T00:00:00+07:00") &&
  languages.every(l=>decision.approvedLanguages?.[l]===true) &&
  decision.digest===fingerprint(data));
 const matches=manifest.records.filter(r=>r.id===id);
 requireReview(matches.length===1);
 const row=matches[0], r=research.record, lang=replyCase.language;
 requireReview(row.kind==="local" && row.status==="source_checked_adaptation" &&
  manifest.records.filter(x=>x.articleId===row.articleId).length===1 &&
  (row.audience===undefined||row.audience==="public") && row.contains_pii!==true);
 requireReview(replyCase.id && replyCase.status==="promoted" && replyCase.needs_owner_decision===false &&
  template.active===true && template.source_case_id===replyCase.id && template.id &&
  template.language===lang && languages.includes(lang) && template.intent===replyCase.intent &&
  template.family_code===replyCase.family_code && template.body===replyCase.final_text &&
  template.body===translations[lang]);
 requireReview(research.id && research.source_set && research.review_status==="approved" &&
  research.source_confidence==="high" && research.ru_review_needed===false &&
  day(today)&&day(research.source_verified)&&day(research.recheck_by)&&day(row.checked)&&day(row.reviewBy)&&
  row.checked<=research.source_verified && research.source_verified<=today &&
  today<research.recheck_by && today<row.reviewBy &&
  research.category===row.category && research.location===row.city);
 requireReview(r?.audience==="public" && r.contains_pii===false && r.language===lang &&
  r.text===template.body && r.source?.url===row.source && row.source.startsWith("https://") &&
  r.case_id===replyCase.id && r.template_id===template.id && r.target_id===id);
 for(const l of languages){
  const t=translations[l];
  requireReview(typeof t==="string" && t.trim()===t && t.length>0 && t.length<=650 &&
   !/(?:my name is|guest name|зовут|гост[ьяю] |менеджеру |tên khách|khách tên|[A-Z][a-z]+ [A-Z][a-z]+@)|[@<>]|https?:|data:|[\r\n]|(?:\d[\s()+.-]*){7}|passport|паспорт|hộ chiếu|\b(?:net|USD|VND|otp|cvv)\b|[$₽₫€]|booking confirmed|бронь подтверждена|đã xác nhận đặt/iu.test(t));
 }
 // Never serialize a case, image, draft, arbitrary JSON fields or internal IDs.
 const {articleId,city,category,source,kind,topic,title,keys,reviewBy}=row;
 const next={id,articleId,city,category,source,kind,topic,keys,
  title:{en:title.en,vi:title.vi,ru:title.ru},checked:research.source_verified,
  reviewBy:reviewBy<research.recheck_by?reviewBy:research.recheck_by,
  status:"source_checked_adaptation",en:translations.en,ru:translations.ru,vi:translations.vi};
 const version="review-"+hash([decision.digest,decision.revision]).slice(0,24);
 // Rebuild from the trusted base for each read. Replaying the same input is
 // deterministic. A projected snapshot is never its own authority.
 return {version,records:manifest.records.map(x=>x===row?next:x)};
 };
}

// Re-evaluate the current decision on every offline replay. Withdrawal is
// distinct from an explicit rollback to a separately verified base release.
export function scopedCorrection({base,target,readCurrent,clock}){
 const apply=reviewReader({readCurrent,clock});
 const pinned=structuredClone(base);
 const baseHash=hash(pinned);
 return candidate=>{
  if(candidate?.id===target && hash(candidate.manifest)===baseHash){
   try{return apply(candidate)}
   catch(error){if(error.message!=="Correction requires review")throw error}
  }
  return {version:"withdrawn-"+hash([baseHash,target]).slice(0,24),
   records:structuredClone(pinned.records.filter(row=>row.id!==target))};
 };
}
