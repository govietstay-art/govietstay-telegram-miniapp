// Offline only. Inputs must come from trusted, reviewed snapshots, never a
// webhook. No database, filesystem, model, or publication side effects.
import {createHash} from "node:crypto";
const hash=x=>createHash("sha256").update(JSON.stringify(x)).digest("hex");
const day=x=>typeof x==="string" && /^\d{4}-\d{2}-\d{2}$/.test(x) &&
 Number.isFinite(Date.parse(x)) && new Date(x).toISOString().slice(0,10)===x;
function requireReview(ok){if(!ok)throw Error("Correction requires review");}
const languages=["en","ru","vi"];
// Bind a staff review to the exact public wording, scope and existing version.
// A digest is a change detector, never an authorization credential.
export function fingerprint(row,translations){
 return hash([row.id,row.articleId,row.city,row.category,row.source,row.checked,row.reviewBy,
  ...languages.map(l=>row[l]),...languages.map(l=>translations[l])]);
}
export function previewCorrection({manifest,id,replyCase,template,research,translations,today}){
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
  r.template_id===template.id && r.target_id===id);
 for(const l of languages){
  const t=translations[l];
  requireReview(typeof t==="string" && t.trim()===t && t.length>0 && t.length<=650 &&
   !/[@<>]|https?:|data:|[\r\n]|(?:\d[\s()+.-]*){7}|passport|паспорт|hộ chiếu|\b(?:net|USD|VND|otp|cvv)\b|[$₽₫€]|booking confirmed|бронь подтверждена|đã xác nhận đặt/iu.test(t));
 }
 // Never serialize a case, image, draft, arbitrary JSON fields or internal IDs.
 const {articleId,city,category,source,kind,topic,title,keys,reviewBy}=row;
 const next={id,articleId,city,category,source,kind,topic,keys,
  title:{en:title.en,vi:title.vi,ru:title.ru},checked:research.source_verified,
  reviewBy:reviewBy<research.recheck_by?reviewBy:research.recheck_by,
  status:"source_checked_adaptation",en:translations.en,ru:translations.ru,vi:translations.vi};
 const version="review-"+hash(next).slice(0,24);
 if(manifest.version===version && hash(row)===hash(next))return manifest;
 requireReview(r.review_digest===fingerprint(row,translations));
 return {version,records:manifest.records.map(x=>x===row?next:x)};
}
