// Smart Payment / Booking Confirmation decision core.
// Pure functions. Caller MUST supply a freshly authorized server snapshot, never model/chat JSON.
// No DB writes, payment capture, credential collection, or automatic supplier confirmation.
const HOST="https://vscffgnxaexestnayvae.supabase.co/functions/v1/booking-payment-public";
const UUID=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
const integer=n=>Number.isSafeInteger(n)&&n>=0;
const text=(s,max=180)=>typeof s==="string"&&s.trim().length>0&&s.length<=max&&!/[\x00-\x1f\x7f]/.test(s)&&!/(?:https?:\/\/|passport|password|cvv|otp\b|\b\d{8,}\b)/i.test(s);
const validDate=s=>typeof s==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s+"T00:00:00Z"))&&new Date(Date.parse(s+"T00:00:00Z")).toISOString().slice(0,10)===s;
const stop=reason=>({ok:false,reason});
function inspect(input,now){
 if(!input||!Number.isFinite(now))return stop("invalid_snapshot");
 const {booking:b,financials:f,paymentEvidence:e,authorization:a,approval:p,fetchedAt}=input;
 // This is a consistency check, NOT an authentication mechanism. Trusted server must
 // authenticate caller, resolve ownership, and load rows itself before invoking.
 if(!b||!UUID.test(b.id||"")||a?.bookingId!==b.id||a?.verified!==true||!["owner","customer_bound"].includes(a.scope))return stop("authorization_required");
 if(!Number.isSafeInteger(fetchedAt)||fetchedAt>now+1000||now-fetchedAt>60000)return stop("snapshot_stale");
 if(!["pending","confirmed"].includes(b.status)||!["unpaid","deposit","paid"].includes(b.payment_status))return stop("booking_or_payment_status_review");
 if(p?.bookingId!==b.id||p?.bookingVersion!==b.updated_at||typeof b.updated_at!=="string"||!Number.isFinite(Date.parse(b.updated_at))||p?.quoteApproved!==true||p?.termsApproved!==true)return stop("approved_current_quote_required");
 const total=b.net_revenue_vnd??b.gross_revenue_vnd,required=b.deposit_required_vnd;
 if(!integer(total)||total===0||!integer(required)||required>total||!["required","waived","not_required"].includes(b.deposit_policy))return stop("invalid_amount_or_policy");
 if(b.deposit_policy==="required"&&required===0)return stop("invalid_required_deposit");
 if(b.deposit_policy==="waived"&&(!text(b.deposit_waived_reason,500)||!UUID.test(b.deposit_waived_by_staff_id||"")||!Number.isFinite(Date.parse(b.deposit_waived_at))))return stop("waiver_evidence_required");
 if(b.deposit_policy==="not_required"&&required!==0)return stop("invalid_no_deposit");
 // Read ledger evidence separately: only verified received entries; refunds or mismatches need staff review.
 if(f?.booking_id!==b.id||e?.bookingId!==b.id||e?.complete!==true||!integer(f.amount_received_vnd)||!integer(e.verifiedReceivedVnd)||e.hasRefund!==false||e.hasUnverifiedReceived!==false||f.amount_received_vnd!==e.verifiedReceivedVnd||f.amount_received_vnd>total)return stop("reconciliation_required");
 const received=f.amount_received_vnd;
 const expected=received===total?"paid":received>0?"deposit":"unpaid";
 if(expected!==b.payment_status)return stop("payment_status_mismatch");
 const remaining=total-received,depositDue=b.deposit_policy==="required"?Math.max(0,required-received):0;
 return {ok:true,booking:b,approval:p,total,received,remaining,depositDue};
}
export function preparePayment(input,now=Date.now()){
 const v=inspect(input,now);if(!v.ok)return v;
 const {booking:b,approval:p,total,received,remaining,depositDue}=v;
 if(b.supplier_status!=="confirmed"||p.supplierVerified!==true)return stop("supplier_confirmation_required");
 const purpose=input.purpose;
 if(!["deposit","balance"].includes(purpose))return stop("invalid_purpose");
 if(purpose==="balance"&&(b.status!=="confirmed"||depositDue>0))return stop("balance_requires_confirmed_deposit");
 const amount=purpose==="deposit"?depositDue:remaining;
 if(!amount)return {ok:true,status:"nothing_due",amount:0,currency:"VND"};
 if(input.linksComplete!==true||!Array.isArray(input.links))return stop("payment_links_not_verified");
 // Do not cancel or regenerate an existing link. Admin create_link currently cancels active links.
 const active=input.links.filter(l=>l?.status==="active");
 if(active.some(l=>l.booking_id!==b.id))return stop("link_scope_mismatch");
 const live=active.filter(l=>Number.isFinite(Date.parse(l.expires_at))&&Date.parse(l.expires_at)>now);
 if(active.length!==live.length)return stop("stale_link_admin_review");
 if(live.length>1)return stop("multiple_active_links_admin_review");
 if(live.length===1){
  const l=live[0];
  if(l.purpose!==purpose||l.currency!=="VND"||l.amount_vnd!==amount||!UUID.test(l.id||"")||!/^[a-f0-9]{64}$/i.test(l.token||""))return stop("active_link_mismatch");
  // Only return URL for a verified existing link. Never persist bearer token in a log.
  return {ok:true,status:"existing_link",purpose,amount,currency:"VND",expiresAt:l.expires_at,url:HOST+"?token="+encodeURIComponent(l.token)};
 }
 return {ok:true,status:"admin_create_link_required",purpose,amount,currency:"VND",adminAction:{action:"create_link",booking_id:b.id,purpose},requiresStaffAuthorization:true};
}
export function buildBookingConfirmation(input,now=Date.now()){
 const v=inspect(input,now);if(!v.ok)return v;
 const {booking:b,approval:p,total,received,remaining,depositDue}=v;
 if(b.status!=="confirmed"||b.supplier_status!=="confirmed"||p.supplierVerified!==true||depositDue!==0)return stop("confirmation_not_ready");
 const d=input.details;
 if(!d||d.bookingId!==b.id||d.bookingVersion!==b.updated_at||!text(b.booking_code,80)||!text(d.service)||!validDate(b.tour_date)||b.tour_date<new Date(now+7*3600000).toISOString().slice(0,10)||!integer(b.adults)||b.adults<1||!integer(b.children)||b.adults+b.children>100||!text(d.pickup)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(d.pickupTime||"")||!text(d.guideLanguage)||!text(d.cancellationTerms,800)||!text(d.inclusions,800)||!text(d.exclusions,800))return stop("confirmed_service_details_required");
 const lang=input.locale;if(!["en","ru","vi"].includes(lang))return stop("unsupported_locale");
 const labels={
 en:["BOOKING CONFIRMATION","Booking reference","Service","Date","Guests","adults","children","Pickup","Pickup time (Vietnam)","Confirmed guide / service language","Total","Verified received","Balance","Included","Not included","Cancellation terms","Thank you for choosing GoVietStay. Please contact us if your plans change."],
 ru:["ПОДТВЕРЖДЕНИЕ БРОНИРОВАНИЯ","Номер бронирования","Услуга","Дата","Гости","взрослых","детей","Место встречи","Время встречи (Вьетнам)","Подтверждённый язык гида / услуги","Общая сумма","Подтверждённая оплата","Остаток","Включено","Не включено","Условия отмены","Спасибо, что выбрали GoVietStay. Свяжитесь с нами, если ваши планы изменятся."],
 vi:["XÁC NHẬN BOOKING","Mã booking","Dịch vụ","Ngày","Số khách","người lớn","trẻ em","Điểm đón","Giờ đón (Việt Nam)","Ngôn ngữ HDV / dịch vụ đã xác nhận","Tổng tiền","Đã nhận và đối soát","Còn lại","Bao gồm","Không bao gồm","Điều kiện hủy","Cảm ơn quý khách đã chọn GoVietStay. Vui lòng liên hệ nếu kế hoạch thay đổi."]
 }[lang];
 const money=n=>new Intl.NumberFormat(lang==="ru"?"ru-RU":lang==="vi"?"vi-VN":"en-US").format(n)+" VND";
 const lines=["GoVietStay — Trusted Local Support",labels[0],labels[1]+": "+b.booking_code,labels[2]+": "+d.service,labels[3]+": "+b.tour_date,labels[4]+": "+b.adults+" "+labels[5]+", "+b.children+" "+labels[6],labels[7]+": "+d.pickup,labels[8]+": "+d.pickupTime,labels[9]+": "+d.guideLanguage,labels[10]+": "+money(total),labels[11]+": "+money(received),labels[12]+": "+money(remaining),labels[13]+": "+d.inclusions,labels[14]+": "+d.exclusions,labels[15]+": "+d.cancellationTerms,labels[16]];
 return {ok:true,status:"ready_for_review",locale:lang,bookingId:b.id,bookingVersion:b.updated_at,text:lines.join("\n"),sent:false};
}
