// Map reviewed Telegram drafts to the existing Admin inquiry contract.
// Pure preparation only. No network calls, no generated price/payment/confirmation.
// Contact must be supplied through a secure, explicitly consented collection flow.
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const safeText=(x,max,min=1)=>typeof x==="string"&&x.trim().length>=min&&x.trim().length<=max&&!/[\x00-\x1f\x7f]/.test(x);
const ISO=/^\d{4}-\d{2}-\d{2}$/;
function dateOk(v,now){
 if(typeof v!=="string"||!ISO.test(v))return false;
 const t=Date.parse(v+"T00:00:00Z"),today=new Date(now+7*3600000).toISOString().slice(0,10);
 if(!Number.isFinite(t)||new Date(t).toISOString().slice(0,10)!==v||v<today)return false;
 const end=new Date(today+"T00:00:00Z");end.setUTCFullYear(end.getUTCFullYear()+2);
 return t<=end.getTime();
}
const hasSecret=x=>/(?:https?:\/\/|passport|password|card number|cvv|otp\b|паспорт|парол|номер карты|hộ chiếu|mật khẩu|số thẻ|\b\d{8,}\b)/i.test(x);
export function prepareAdminInquiry({draft,contact,consent,locale,now=Date.now()}={}){
 const fail=code=>({ok:false,code});
 if(!draft||draft.version!==1||draft.status!=="draft"||!["tour","transfer"].includes(draft.kind))return fail("unsupported_draft");
 if(!Number.isSafeInteger(draft.updatedAt)||draft.updatedAt>now+60000||now-draft.updatedAt>=6*3600000)return fail("expired");
 if(!Number.isSafeInteger(draft.revision)||draft.revision<1||draft.reviewedRevision!==draft.revision)return fail("review_required");
 if(!["en","ru","vi"].includes(locale))return fail("invalid_locale");
 const f=draft.fields;
 if(!f||typeof f!=="object"||Array.isArray(f))return fail("missing_fields");
 const allowed=["service","date","adults","children","childAges","pickup","dropoff","guideLanguage","format","notes"];
 if(Object.keys(f).some(k=>!allowed.includes(k)))return fail("unexpected_field");
 if(!safeText(f.service,160,2)||!safeText(f.pickup,180)||!dateOk(f.date,now))return fail("missing_or_invalid_fields");
 if(!Number.isInteger(f.adults)||f.adults<1||!Number.isInteger(f.children)||f.children<0||f.adults+f.children>40)return fail("invalid_party");
 if(f.children>0&&(!Array.isArray(f.childAges)||f.childAges.length!==f.children||f.childAges.some(a=>!Number.isInteger(a)||a<0||a>17)))return fail("child_ages_required");
 if(f.children===0&&own(f,"childAges")&&(!Array.isArray(f.childAges)||f.childAges.length))return fail("invalid_child_ages");
 if(!["private","join_in","driver_only"].includes(f.format)||!["ru","en","vi","other","none"].includes(f.guideLanguage))return fail("format_or_language_required");
 if(draft.kind==="transfer"&&!safeText(f.dropoff,180))return fail("dropoff_required");
 if(own(f,"dropoff")&&!safeText(f.dropoff,180))return fail("invalid_dropoff");
 if(own(f,"notes")&&!safeText(f.notes,180))return fail("invalid_notes");
 if([f.service,f.pickup,f.dropoff||"",f.notes||""].some(hasSecret))return fail("sensitive_draft");
 if(!contact||typeof contact!=="object"||!safeText(contact.fullName,160,2)||!/^\+[1-9]\d{7,14}$/.test(contact.whatsapp||""))return fail("secure_contact_required");
 if(hasSecret(contact.fullName))return fail("invalid_contact");
 // Consent must bind to the reviewed draft revision and exact contact, not a guessed chat phrase.
 if(!consent||consent.purpose!=="admin_inquiry"||consent.granted!==true||consent.revision!==draft.revision||consent.whatsapp!==contact.whatsapp||consent.fullName!==contact.fullName||!Number.isSafeInteger(consent.at)||consent.at<draft.updatedAt||consent.at>now+60000||now-consent.at>15*60000)return fail("consent_required");
 const details=["Source: Telegram Smart Booking","Request only — price, availability, supplier, and payment NOT verified.","Requested format: "+f.format,"Requested guide language: "+f.guideLanguage];
 if(f.children>0)details.push("Child ages: "+f.childAges.join(", "));
 if(f.dropoff)details.push("Drop-off: "+f.dropoff);
 if(f.notes)details.push("Guest notes: "+f.notes);
 return {ok:true,payload:{source_page:"/telegram/booking",product_code:draft.kind==="tour"?"TELEGRAM-TOUR-REQUEST":"TELEGRAM-TRANSFER-REQUEST",product_name:f.service.trim(),full_name:contact.fullName.trim(),whatsapp:contact.whatsapp,tour_date:f.date,adults:f.adults,children:f.children,language:locale,hotel:f.pickup.trim(),details:details.join("\n")},expectedStatus:"pending"};
}
// Only a verified response from the existing Admin intake can acknowledge receipt.
export function classifyAdminReceipt(response){
 return response?.ok===true&&response.status==="pending"&&typeof response.inquiry_code==="string"&&/^GVS-WEB-\d{8}-[A-F0-9]{5}$/.test(response.inquiry_code)
 ?{received:true,code:response.inquiry_code,status:"pending_admin"}:{received:false,status:"receipt_unverified"};
}
