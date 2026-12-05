// Booking draft core: no network, no prices, no customer records in source.
// A draft is not a reservation, supplier commitment or payment confirmation.
const GVS_BOOKING_DRAFT = (() => {
 const fields = ["service","date","adults","children","childAges","pickup","dropoff","guideLanguage","format","notes"];
 const kinds = ["tour","transfer","stay","cruise","custom"];
 const clean = x => String(x??"").trim().replace(/[\x00-\x1f\x7f]/g," ").slice(0,180);
 const today = now => new Date(now+7*3600000).toISOString().slice(0,10);
 function validDate(x,now){if(typeof x!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(x))return false;const t=Date.parse(x+"T00:00:00Z");return Number.isFinite(t)&&new Date(t).toISOString().slice(0,10)===x&&x>=today(now)&&t<Date.parse(today(now))+731*86400000;}
 function create(kind="custom",now=Date.now()){if(!kinds.includes(kind))throw Error("invalid kind");return {version:1,kind,status:"draft",revision:0,fields:{},updatedAt:now,reviewedRevision:null};}
 function merge(d,patch,now=Date.now()){
  if(!d||d.version!==1||d.status!=="draft"||now-d.updatedAt>6*3600000)throw Error("draft expired or invalid");
  const next={...d,fields:{...d.fields},updatedAt:now,revision:d.revision+1,reviewedRevision:null};
  const rejected=[];
  for(const [key,value] of Object.entries(patch||{})){
   if(!fields.includes(key)){rejected.push(key);continue;}
   if(value===null){delete next.fields[key];continue;}
   let v=value;
   if(key==="date"){if(!validDate(v,now)){rejected.push(key);continue;}}
   else if(["adults","children"].includes(key)){if(!Number.isInteger(v)||v<0||v>100||(key==="adults"&&v===0)){rejected.push(key);continue;}}
   else if(key==="childAges"){if(!Array.isArray(v)||v.length>100||v.some(a=>!Number.isInteger(a)||a<0||a>17)){rejected.push(key);continue;}v=[...v];}
   else if(key==="format"){if(!["private","join_in","driver_only","undecided"].includes(v)){rejected.push(key);continue;}}
   else if(key==="guideLanguage"){if(!["ru","en","vi","other","none","undecided"].includes(v)){rejected.push(key);continue;}}
   else {if(typeof v!=="string"||!clean(v)||/(?:https?:|@|\b\d{8,}\b)/i.test(v)){rejected.push(key);continue;}v=clean(v);}
   if(key==="children"&&v!==next.fields.children)delete next.fields.childAges;
   next.fields[key]=v;
  }
  if(next.fields.childAges&&next.fields.children!==next.fields.childAges.length){delete next.fields.childAges;rejected.push("childAges");}
  return {draft:next,rejected};
 }
 function missing(d){const x=d.fields;const required=["service","date","adults","children","pickup","format","guideLanguage"];if(d.kind==="transfer")required.push("dropoff");if(Number.isInteger(x.children)&&x.children>0)required.push("childAges");return required.filter(k=>x[k]===undefined||x[k]==="undecided");}
 function review(d,now=Date.now()){if(now-d.updatedAt>6*3600000)throw Error("draft expired");return {...d,reviewedRevision:d.revision,updatedAt:now};}
 function request(d,revision,now=Date.now()){if(!["tour","transfer"].includes(d.kind))return {ok:false,reason:"specialized_workflow_required"};if(d.status!=="draft"||now-d.updatedAt>6*3600000||d.reviewedRevision!==revision||d.revision!==revision||missing(d).length) return {ok:false,reason:"review_or_fields_required"};return {ok:true,draft:{...d,status:"ready_for_handoff",updatedAt:now},handoff:{type:"booking_request",kind:d.kind,fields:{...d.fields},status:"pending_admin",paymentStatus:"unverified",quoteStatus:"not_quoted",supplierStatus:"unverified"}};}
 // Conservative explicit facts only; no guessed relative dates, prices or approvals.
 function extract(raw){
  const t=String(raw||"").slice(0,1500),p={};
  if(/(?:passport|password|card number|cvv|otp|парол|паспорт|номер карты|hộ chiếu|mật khẩu|số thẻ)/i.test(t))return p;
  const dates=[...t.matchAll(/\b\d{4}-\d{2}-\d{2}\b/g)].map(m=>m[0]);if(new Set(dates).size===1)p.date=dates[0];
  const count=(re)=>{const m=[...t.matchAll(re)].map(x=>Number(x[1]));return m.length&&new Set(m).size===1?m[0]:undefined;};
  const a=count(/(?:^|[\s,;])(\d{1,3})\s*(?:adults?\b|взросл[а-яё]*|người lớn)/gi);
  const c=count(/(?:^|[\s,;])(\d{1,3})\s*(?:children\b|kids?\b|child\b|дет[а-яё]*|реб[её]н[а-яё]*|trẻ em)/gi);
  if(a!==undefined)p.adults=a;if(c!==undefined)p.children=c;
  if(/(?:no children|без детей|không có trẻ em)/i.test(t))p.children=0;
  const lang=t.match(/(?:guide language|language of guide|язык гида|ngôn ngữ hướng dẫn viên)\s*[:=]\s*(ru|en|vi|none|other)\b/i);if(lang)p.guideLanguage=lang[1].toLowerCase();
  const format=t.match(/(?:format|тип тура|hình thức)\s*[:=]\s*(private|join_in|driver_only|undecided)\b/i);if(format)p.format=format[1].toLowerCase();
  for(const [k,re] of [["service",/^(?:service|tour|услуга|тур|dịch vụ)\s*[:=]\s*(.+)$/i],["pickup",/^(?:pickup|hotel|отель|место встречи|điểm đón|khách sạn)\s*[:=]\s*(.+)$/i],["dropoff",/^(?:dropoff|destination|место назначения|điểm trả)\s*[:=]\s*(.+)$/i],["notes",/^(?:notes|пожелания|ghi chú)\s*[:=]\s*(.+)$/i]]){const m=t.split(/\r?\n/).map(l=>l.match(re)).filter(Boolean);if(m.length===1)p[k]=m[0][1].trim();}
  const age=t.match(/(?:child ages|возраст детей|tuổi trẻ em)\s*[:=]\s*(\d{1,2}(?:\s*,\s*\d{1,2})*)\s*(?:\n|$)/i);if(age)p.childAges=age[1].split(",").map(Number);
  return p;
 }
 return Object.freeze({create,merge,missing,review,request,extract});
})();

export {GVS_BOOKING_DRAFT};
