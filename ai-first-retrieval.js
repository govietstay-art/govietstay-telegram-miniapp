// Channel-neutral retrieval from the existing approved shared manifest.
// Only verified, unexpired records; no new data source or paid search service.
(() => {
// Only the checked-in public adaptations loaded before this module may supply
// facts. A caller cannot give an arbitrary record public status by copying an
// ID, flags or a source. Do not put private data in the public JS bundle.
const versionAtLoad=globalThis.GVS_SHARED_KNOWLEDGE?.version;
const select=globalThis.GVS_PUBLIC_ROWS;
const cities=[
 ["nt",/nha\s*trang|нячанг|nha trang/iu],["dn",/da\s*nang|đà nẵng|да\s*нанг/iu],
 ["mn",/mui\s*ne|mũi né|муйн|фантьет|phan thiet|phan thiết/iu],
 ["sg",/saigon|sài gòn|ho chi minh|hồ chí minh|hcmc|хошимин|сайгон/iu],
 ["hn",/hanoi|ha noi|hà nội|ханой|ханое/iu],["pq",/phu\s*quoc|phú quốc|фукуок/iu],
 ["ha",/hoi\s*an|hội an|хойан/iu],["hue",/\bhue\b|huế|хюэ/iu],["ht",/ho tram|hồ tràm|хочам/iu]
];
const groups=[
 ["supermarket",/supermarket|hypermarket|grocery|groceries|lotte\s*mart|супермаркет|гипермаркет|где купить продукт|siêu thị|mua thực phẩm/iu],
 ["food_delivery",/food delivery|order food|grabfood|доставк[аиу].*ед[ыу]|заказать еду|giao đồ ăn|đặt đồ ăn/iu],
 ["sim",/\besim\b|\bsim\b|сим-карт|симкарт|сим карт|viettel|sim du lịch/iu]
];
const sensitive=/allerg|anaphyl|аллерг|dị ứng|passport|payment details|credit card|паспорт|hộ chiếu|password|otp\b|парол|mật khẩu/iu;
const venue=/nearest|near me|closest|ближайш|рядом со мной|gần tôi|gần nhất/iu;
const anaphora=/^(?:and there|what about there|how about there|а там|а здесь|а в этом городе|còn ở đó|ở đó thì sao)/iu;
function retrieve({question,lang,records=[],version=versionAtLoad,trip=null,now=Date.now()}){
 if(!Array.isArray(records)||!["en","vi","ru"].includes(lang)||typeof question!=="string"||question.length>800||sensitive.test(question)||!Number.isFinite(now))return [];
 const q=question.normalize("NFC").replace(/ё/gi,"е").trim();
 let selected=cities.filter(([,r])=>r.test(q)).map(([id])=>id);
 if(!selected.length&&trip?.destination&&anaphora.test(q))selected=cities.filter(([,r])=>r.test(trip.destination)).map(([id])=>id);
 const categories=groups.filter(([,r])=>r.test(q)).map(([id])=>id);
 const today=new Date(now+7*3600000).toISOString().slice(0,10);
 const out=[];
 for(const r of select?.(records,version)??[]){
  if(typeof r[lang]!=="string"||typeof r.source!=="string"||!r.source.startsWith("https://")||!r.checked||!r.reviewBy||today<r.checked||today>=r.reviewBy)continue;
  let match=false;
  if(r.kind==="local"&&categories.includes(r.category)){
   match=r.city==="national"||selected.length===1&&selected[0]===r.city&&!venue.test(q);
  }else if(r.kind==="culture"&&typeof r.match==="string"&&r.match.length<=1000){
   try{match=new RegExp(r.match,"iu").test(q)}catch{}
   if(r.id==="p3-vegetarian"&&venue.test(q))match=false;
   if(r.city&&r.city!=="national"&&(selected.length!==1||selected[0]!==r.city||/\b(?:price|cost|book|reserve|booking|deposit|refund|discount)\b|how much|сколько\s+стоит|стоимост|цен[аыу]|брони|скид|оплат|giá|bao nhiêu|đặt\s+(?:tour|bàn|chỗ)|tiền cọc|thanh toán/iu.test(q)))match=false;
  }
  if(match)out.push({id:r.id,text:r[lang].slice(0,650),source:r.source.slice(0,300),checked:r.checked,reviewBy:r.reviewBy});
 }
 return out.slice(0,3);
}
globalThis.GVS_AI_RETRIEVAL=Object.freeze({retrieve});
})();