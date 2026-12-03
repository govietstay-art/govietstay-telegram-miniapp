import { normalizeKnowledge, retrieveKnowledge, validateRecord } from "./engine.mjs";

// Controlled concept expansion, not a neural embedding model.
// Each concept maps to an explicit existing knowledge ID. No invented answers.
const CONCEPTS = {
 "pq-north": [/винперл|винв[оа]ндер|сафари|гранд\s*ворлд|северн\p{L}*\s+част\p{L}*\s+остров/iu, /\b(?:amusement park|wildlife park|theme park|vinpearl safari)\b/iu, /công viên giải trí|vườn thú|bắc đảo/iu],
 "pq-south": [/хон\s*тхом|сансет\s*таун|южн\p{L}*\s+част\p{L}*\s+остров/iu, /\b(?:sunset town|hon thom|southern phu quoc)\b/iu, /nam đảo|hòn thơm/iu],
 "pq-stay": [/снять\s+(?:дом|квартир\p{L}*|жиль\p{L}*)|аренд\p{L}*\s+(?:на месяц|жиль\p{L}*|квартир\p{L}*)|долгосрочн\p{L}*\s+(?:жиль\p{L}*|проживан\p{L}*)/iu, /\b(?:monthly accommodation|rent a house|rent a flat|rent an apartment|long.term stay|stay for a month)\b/iu, /thuê nhà theo tháng|ở dài hạn|thuê căn hộ/iu],
 "private-tour": [/индивидуальн\p{L}*\s+(?:экскурс\p{L}*|маршрут\p{L}*|поездк\p{L}*)|экскурси\p{L}*\s+только\s+для\s+нас|свой\s+гид/iu, /\b(?:tailor.made trip|personalized itinerary|personalised itinerary|just our family|tour just for us|our own guide)\b/iu, /lịch trình riêng|tour theo yêu cầu|hướng dẫn viên riêng/iu],
 "esim": [/мобильн\p{L}*\s+интернет|электронн\p{L}*\s+сим|симк\p{L}*|есим|е\s*сим|интернет\s+на\s+телефон/iu, /\b(?:mobile data|digital sim|virtual sim|data plan|internet on my phone)\b/iu, /sim điện tử|mạng di động|gói dữ liệu/iu],
 "transfer": [/машин\p{L}*\s+с\s+водител\p{L}*|автомобил\p{L}*\s+с\s+водител\p{L}*|встрет\p{L}*\s+в\s+аэропорт\p{L}*|забрат\p{L}*\s+из\s+аэропорт\p{L}*/iu, /\b(?:driver for the day|hire a driver|chauffeur|pick us up at the airport|airport ride|car and driver)\b/iu, /thuê xe có tài xế|xe đưa đón|đón tại sân bay/iu],
 "cruise": [/берегов\p{L}*\s+экскурс\p{L}*|сойти\s+с\s+лайнер\p{L}*|вернут\p{L}*\s+на\s+борт|стоянк\p{L}*\s+лайнер/iu, /\b(?:port of call|day ashore|back on board|ship docking|passengers coming ashore)\b/iu, /khách cập cảng|tour bờ|giờ lên tàu/iu],
 "phumy": [/фу\s*ми|фуми|фыок\s*ан/iu, /\b(?:phu\s*my|phuoc\s*an)\b/iu, /phú mỹ|phước an/iu],
 "longthanh": [/лонг\s*тхан[ьх]/iu, /\blong\s*thanh\b/iu, /long thành/iu],
 "saigon": [/хошимин\p{L}*|сайгон\p{L}*/iu, /\b(?:saigon|ho chi minh city|hcmc)\b/iu, /sài gòn|hồ chí minh/iu],
 "muine": [/муй\s*не|фантьет/iu, /\b(?:mui\s*ne|phan thiet)\b/iu, /mũi né|phan thiết/iu],
 "deposit": [/сколько\s+нужно\s+внести\s+заранее|частичн\p{L}*\s+оплат\p{L}*|вернут\s+ли\s+деньги|отмен\p{L}*\s+бронирован/iu, /\b(?:pay upfront|pay in advance|money back|cancel my booking|initial payment)\b/iu, /trả trước bao nhiêu|hủy đặt chỗ|lấy lại tiền/iu]
};
const PLACE_IDS=new Set(["phumy","longthanh","saigon","muine"]);
const PQ_IDS=new Set(["pq-north","pq-south","pq-stay"]);
const GROUP_PORTS=new Set(["phumy","phuocan","chanmay","tiensa","halong"]);
function safeDestination(r, explicit){
  if(!explicit.length)return true;
  if(r.destination==="general")return true;
  if(r.destination==="cruise")return explicit.some(d=>GROUP_PORTS.has(d))||r.id==="cruise";
  return explicit.includes(r.destination);
}
function eligible(r,lang,today){
  return !validateRecord(r).length && r.status==="approved_guidance" && r.answer[lang] &&
    Date.parse(r.reviewed_on)>=Date.parse(today)-180*86400000 && r.reviewed_on<=today &&
    (!r.expires_on||r.expires_on>=today);
}
export function searchConcepts(records,query,{lang="en",destination=null,destinations=[],limit=2,today=new Date().toISOString().slice(0,10)}={}){
  const q=normalizeKnowledge(query).slice(0,1500);
  if(!q||!["en","ru","vi"].includes(lang)||!Array.isArray(records))return [];
  const explicit=[...new Set(destinations)];
  const negPrivate=/(?:\b(?:no|not|without)\s+(?:a\s+)?private tours?\b|без\s+индивидуальн|не\s+хотим\s+индивидуальн|không\s+(?:muốn\s+)?(?:đi\s+)?tour riêng)/iu.test(q);
  const blocked=r=>r.id==="private-tour"&&negPrivate;
  const counts=new Map();
  for(const r of records)counts.set(r?.id,(counts.get(r?.id)||0)+1);
  const approved=records.filter(r=>counts.get(r?.id)===1&&eligible(r,lang,today)&&safeDestination(r,explicit)&&!blocked(r));
  const direct=retrieveKnowledge(approved,q,{lang,destination,limit:3,today});
  const hits=new Map(direct.map(h=>[h.id,{...h,match:"exact",score:h.score+10}]));
  for(const r of approved){
    if(hits.has(r.id))continue;
    const patterns=CONCEPTS[r.id];
    if(!patterns||!patterns.some(p=>p.test(q)))continue;
    // Generic theme-park or rental questions are not automatically Phu Quoc.
    if(PQ_IDS.has(r.id)&&destination!=="phuquoc"&&!explicit.includes("phuquoc")&&!/фукуок|phu\s*quoc|phú quốc|винперл|винв[оа]ндер|хон\s*тхом|сансет\s*таун|hon thom|sunset town|hòn thơm/iu.test(q))continue;
    hits.set(r.id,{id:r.id,destination:r.destination,score:8+(destination===r.destination?2:0),answer:r.answer[lang],public_url:r.public_url||null,reviewed_on:r.reviewed_on,match:"concept"});
  }
  const ranked=[...hits.values()].sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id));
  // Specific service should outrank generic destination overview.
  const specific=ranked.filter(h=>!PLACE_IDS.has(h.id));
  return (specific.length?[...specific,...ranked.filter(h=>PLACE_IDS.has(h.id))]:ranked).slice(0,Math.max(1,Math.min(2,limit)));
}
export function composeGrounded(hits,{maxLength=3500}={}){
  const selected=[],seen=new Set(),pieces=[];
  for(const h of hits.slice(0,2)){
    if(!h?.id||seen.has(h.id)||typeof h.answer!=="string"||!h.answer.trim())continue;
    const next=[...pieces,h.answer.trim()].join("\n\n");
    const urls=[...new Set([...selected,h].map(x=>x.public_url).filter(Boolean))];
    const text=next+(urls.length?"\n\n"+urls.join("\n"):"");
    if(text.length>maxLength)continue;
    seen.add(h.id);pieces.push(h.answer.trim());selected.push(h);
  }
  if(!selected.length)return null;
  const urls=[...new Set(selected.map(h=>h.public_url).filter(Boolean))];
  return {text:pieces.join("\n\n")+(urls.length?"\n\n"+urls.join("\n"):""),recordIds:selected.map(h=>h.id),mode:"grounded_extractive"};
}
