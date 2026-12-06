// Smart Customer Care. Pure planning and owner-preview help; no sending or booking writes.
// Input snapshots must be loaded by an authenticated server, never GPT or guest JSON.
const REVIEW="https://maps.app.goo.gl/5zPeJfqF7kodjQxn6?g_st=ic";
const UUID=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
const safe=(s,max=180)=>typeof s==="string"&&s.trim().length>0&&s.length<=max&&!/[\x00-\x1f\x7f]|https?:\/\/|passport|password|cvv|otp\b|\b\d{8,}\b/i.test(s);
const localDate=t=>new Date(t+7*3600000).toISOString().slice(0,10);
const validDate=x=>typeof x==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x+"T00:00:00Z"))&&new Date(Date.parse(x+"T00:00:00Z")).toISOString().slice(0,10)===x;
const allowedLang=l=>["en","ru","vi"].includes(l);
const no=reason=>({ok:false,reason,send:false});
export function planCustomerCare(input={},now=Date.now()){
 const {booking:b,authorization:a,contact:c,details:d,history:h,historyComplete,incident,locale,fetchedAt}=input;
 if(!Number.isFinite(now)||!Number.isSafeInteger(fetchedAt)||fetchedAt>now+1000||now-fetchedAt>60000)return no("snapshot_stale");
 if(!b||!UUID.test(b.id||"")||a?.verified!==true||a?.bookingId!==b.id||!["owner","customer_bound"].includes(a.scope))return no("authorization_required");
 if(!["confirmed","completed"].includes(b.status)||b.supplier_status!=="confirmed")return no("booking_not_eligible");
 if(c?.bookingId!==b.id||c?.telegramBound!==true||c?.operationalConsent!==true||c?.optOut!==false||!allowedLang(locale))return no("contact_or_consent_required");
 if(historyComplete!==true||!Array.isArray(h)||h.length>500||h.some(e=>!e||e.bookingId!==b.id||typeof e.eventKey!=="string"))return no("history_required");
 if(incident?.bookingId!==b.id||!["none","open","resolved"].includes(incident.status))return no("incident_state_required");
 if(incident.status==="open")return no("human_case_priority");
 if(!validDate(b.tour_date)||typeof b.updated_at!=="string"||!Number.isFinite(Date.parse(b.updated_at))||d?.bookingId!==b.id||d.bookingVersion!==b.updated_at||!safe(b.booking_code,80)||!safe(d.service))return no("approved_details_required");
 const hour=new Date(now+7*3600000).getUTCHours();
 if(hour<9||hour>=20)return no("quiet_hours");
 const dayDiff=(Date.parse(b.tour_date)-Date.parse(localDate(now)))/86400000;
 let kind,eventKey,body;
 const lang=locale;
 if(b.status==="confirmed"&&dayDiff===1){
  if(d.pickupVerified!==true||!safe(d.pickup)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(d.pickupTime||""))return no("pickup_not_verified");
  kind="pickup_reminder";
  eventKey=b.id+":pickup:"+b.tour_date;
  body={en:"Hello! A reminder for your GoVietStay trip tomorrow: "+d.service+". Pickup: "+d.pickup+" at "+d.pickupTime+" (Vietnam time). Booking: "+b.booking_code+". Please let us know if anything changes.",ru:"Здравствуйте! Напоминаем о вашей завтрашней поездке с GoVietStay: "+d.service+". Место встречи: "+d.pickup+", время "+d.pickupTime+" (Вьетнам). Бронирование: "+b.booking_code+". Если планы изменятся, сообщите нам.",vi:"Xin chào! GoVietStay nhắc lịch ngày mai: "+d.service+". Đón tại "+d.pickup+" lúc "+d.pickupTime+" (giờ Việt Nam). Mã booking: "+b.booking_code+". Vui lòng báo chúng tôi nếu có thay đổi."}[lang];
 }else if(b.status==="completed"){
  if(!Number.isSafeInteger(d.completedAt)||d.completedAt>now||now-d.completedAt<12*3600000||now-d.completedAt>7*86400000)return no("completion_window");
  if(c.reviewConsent!==true)return no("review_consent_required");
  kind="honest_review";
  eventKey=b.id+":review";
  body={en:"Thank you for traveling with GoVietStay. If you have a minute, we would appreciate an honest review of your experience — what went well and what we can improve. There is no obligation. "+REVIEW,ru:"Спасибо, что путешествовали с GoVietStay! Если у вас есть минутка, будем благодарны за честный отзыв — что понравилось и что можно улучшить. Это совершенно добровольно. "+REVIEW,vi:"Cảm ơn bạn đã đồng hành cùng GoVietStay. Nếu có thời gian, chúng tôi rất trân trọng đánh giá trung thực của bạn về những điều tốt và những điểm cần cải thiện. Hoàn toàn tự nguyện. "+REVIEW}[lang];
 }else return no("outside_service_window");
 // Cross-channel ledger, including unknown outcomes, must suppress duplicate sending.
 if(h.some(e=>e.eventKey===eventKey))return no("already_planned_or_sent");
 return {ok:true,status:"draft_for_staff_review",kind,eventKey,bookingId:b.id,bookingVersion:b.updated_at,locale:lang,text:body,send:false};
}
const triageLabels={
 en:{urgent:"If anyone is in immediate danger, contact local emergency services or nearby staff now. This chat does not dispatch emergency help.",pickup:"I'm sorry about the pickup issue. Please tell us the confirmed pickup location and how long you have been waiting. Our team needs to check the driver status.",change:"We can help check alternatives. Please tell us what needs to change and when. A change or cancellation is not confirmed until the team verifies the conditions.",payment:"Please use the official GoVietStay payment process. Do not send card details or passwords here. The team must verify the receipt before confirming payment.",complaint:"Thank you for letting us know. Please describe what happened and what would help resolve it. This needs a human review.",general:"Tell us what local support you need. We can help prepare your request, but cannot guarantee an immediate human response.",suffix:" TEST ONLY — no staff notification or action has been sent."},
 ru:{urgent:"Если кто-то находится в непосредственной опасности, немедленно обратитесь в местные экстренные службы или к сотрудникам рядом. Этот чат не вызывает экстренную помощь.",pickup:"Извините за проблему с трансфером. Уточните подтверждённое место встречи и сколько вы ждёте. Команде нужно проверить статус водителя.",change:"Поможем проверить варианты. Уточните, что нужно изменить и когда. Изменение или отмена требуют подтверждения команды.",payment:"Используйте официальный способ оплаты GoVietStay. Не отправляйте данные карты или пароли. Оплату должна проверить команда.",complaint:"Спасибо, что сообщили. Расскажите, что произошло и какое решение вам поможет. Ситуацию должен проверить сотрудник.",general:"Расскажите, какая помощь вам нужна. Мы можем подготовить запрос, но не гарантируем немедленный ответ сотрудника.",suffix:" ТЕСТ — уведомление сотрудникам не отправлено."},
 vi:{urgent:"Nếu có người đang gặp nguy hiểm trực tiếp, hãy liên hệ dịch vụ khẩn cấp tại địa phương hoặc nhân viên gần nhất ngay. Chat này không điều động cứu hộ.",pickup:"Xin lỗi về sự cố đón khách. Vui lòng cho biết điểm đón đã xác nhận và thời gian đã chờ. Nhân viên cần kiểm tra tình trạng tài xế.",change:"Chúng tôi có thể hỗ trợ kiểm tra phương án khác. Vui lòng cho biết điều cần đổi và thời điểm. Thay đổi hoặc hủy chỉ có hiệu lực khi đội ngũ xác nhận.",payment:"Vui lòng sử dụng quy trình thanh toán chính thức GoVietStay. Không gửi thông tin thẻ hay mật khẩu tại đây. Nhân viên cần đối soát trước khi xác nhận.",complaint:"Cảm ơn bạn đã thông báo. Hãy cho biết sự việc và phương án bạn mong muốn. Nhân viên cần xem xét tình huống này.",general:"Hãy cho biết bạn cần hỗ trợ địa phương gì. Chúng tôi có thể chuẩn bị yêu cầu, nhưng không bảo đảm nhân viên phản hồi ngay.",suffix:" CHỈ THỬ NGHIỆM — chưa gửi thông báo cho nhân viên."}
};
export function supportPreview(raw,locale="en"){
 const t=triageLabels[locale]||triageLabels.en;
 const q=String(raw||"").slice(0,1000).toLowerCase().normalize("NFC");
 let kind="general";
 if(/emergency|unconscious|cannot breathe|can't breathe|serious injury|in danger|потерял сознание|не дышит|опасность|срочная помощь|bất tỉnh|khó thở|nguy hiểm|cấp cứu/i.test(q))kind="urgent";
 else if(/driver.*(late|missing|not here|hasn't arrived)|pickup.*(late|missing)|водител.*(нет|опазд|не приехал)|трансфер.*не приехал|tài xế.*(trễ|chưa đến|không đến)|xe.*chưa đến/i.test(q))kind="pickup";
 else if(/cancel|reschedule|change.*(date|tour|booking)|отмен|перенос|изменить.*дат|hủy|đổi.*(ngày|lịch)/i.test(q))kind="change";
 else if(/payment|refund|paid|deposit|оплат|возврат|депозит|thanh toán|hoàn tiền|tiền cọc/i.test(q))kind="payment";
 else if(/complaint|bad service|unhappy|not satisfied|жалоб|недовол|плохой сервис|khiếu nại|không hài lòng/i.test(q))kind="complaint";
 return {kind,priority:kind==="urgent"?"immediate_local_help":kind==="pickup"?"time_sensitive":"human_review",text:t[kind]+t.suffix,staffNotified:false};
}
