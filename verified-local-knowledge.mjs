// Curated, source-checked adaptations of staged research. Original records remain immutable and pending.
const records=[
  {
    "id": "P2-S3-009",
    "city": "nt",
    "category": "supermarket",
    "source": "https://lottemart.com.vn/he-thong/",
    "vi": "LOTTE MART Nha Trang: 58 đường 23/10; Gold Coast: 3–4, 01 Trần Hưng Đạo.",
    "en": "LOTTE MART Nha Trang: 58 23/10 Street; Gold Coast: floors 3–4, 1 Trần Hưng Đạo.",
    "ru": "LOTTE MART Nha Trang: ул. 23/10, 58; Gold Coast: этажи 3–4, Trần Hưng Đạo, 1.",
    "checked": "2026-12-06",
    "reviewBy": "2027-01-05",
    "status": "source_checked_adaptation"
  },
  {
    "id": "P2-S3-010",
    "city": "dn",
    "category": "supermarket",
    "source": "https://lottemart.com.vn/he-thong/",
    "vi": "LOTTE MART Đà Nẵng: 06 Nại Nam.",
    "en": "LOTTE MART Da Nang: 6 Nại Nam.",
    "ru": "LOTTE MART Da Nang: Nại Nam, 6.",
    "checked": "2026-12-06",
    "reviewBy": "2027-01-05",
    "status": "source_checked_adaptation"
  },
  {
    "id": "P2-S3-011",
    "city": "mn",
    "category": "supermarket",
    "source": "https://lottemart.com.vn/he-thong/",
    "vi": "LOTTE MART Phan Thiết: KDC Hùng Vương I, Phú Thủy. Siêu thị ở Phan Thiết, không phải Mũi Né.",
    "en": "LOTTE MART Phan Thiet: Hùng Vương I residential area, Phú Thủy. It is in Phan Thiet, not Mui Ne.",
    "ru": "LOTTE MART Phan Thiet: жилой квартал Hùng Vương I, Phú Thủy. Это в Фантьете, не в Муйне.",
    "checked": "2026-12-06",
    "reviewBy": "2027-01-05",
    "status": "source_checked_adaptation"
  },
  {
    "id": "P2-S3-012",
    "city": "sg",
    "category": "supermarket",
    "source": "https://lottemart.com.vn/he-thong/",
    "vi": "LOTTE MART Phú Thọ: tầng 1–5, EverRich, 968 đường 3 Tháng 2.",
    "en": "LOTTE MART Phu Tho: floors 1–5, EverRich, 968 3 Tháng 2 Street.",
    "ru": "LOTTE MART Phú Thọ: этажи 1–5, EverRich, ул. 3 Tháng 2, 968.",
    "checked": "2026-12-06",
    "reviewBy": "2027-01-05",
    "status": "source_checked_adaptation"
  },
  {
    "id": "P2-S3-013",
    "city": "hn",
    "category": "supermarket",
    "source": "https://lottemart.com.vn/he-thong/",
    "vi": "LOTTE MART West Lake: B1, LOTTE MALL Hà Nội, 272 Võ Chí Công; lối vào 683 Lạc Long Quân.",
    "en": "LOTTE MART West Lake: B1, LOTTE MALL Hanoi, 272 Võ Chí Công; entrance at 683 Lạc Long Quân.",
    "ru": "LOTTE MART West Lake: этаж B1, LOTTE MALL Hà Nội, Võ Chí Công, 272; вход с Lạc Long Quân, 683.",
    "checked": "2026-12-06",
    "reviewBy": "2027-01-05",
    "status": "source_checked_adaptation"
  },
  {
    "id": "P2-S3-008",
    "city": "national",
    "category": "food_delivery",
    "source": "https://www.grab.com/vn/en/food/",
    "checked": "2026-12-06",
    "reviewBy": "2027-01-05",
    "status": "source_checked_adaptation",
    "en": "Open Grab, choose Food and enter your delivery address. The app shows restaurants serving that address. Check available payment methods at checkout; cash on delivery is an option where offered.",
    "ru": "Откройте Grab, выберите Food и укажите адрес доставки. Приложение покажет доступные рестораны. Способы оплаты проверьте при оформлении заказа; наличные при получении возможны, если этот вариант доступен.",
    "vi": "Mở Grab, chọn Food và nhập địa chỉ giao hàng. Ứng dụng hiển thị quán phục vụ địa chỉ đó. Kiểm tra cách thanh toán khi đặt; có thể chọn tiền mặt nếu ứng dụng hỗ trợ."
  },
  {
    "id": "P2-S4-020",
    "city": "national",
    "category": "sim",
    "source": "https://tourist.viettel.vn/",
    "checked": "2026-12-06",
    "reviewBy": "2027-01-05",
    "status": "source_checked_adaptation",
    "en": "Viettel has an official tourist SIM registration portal. It requests passport and portrait photos, email and plan selection. Submit identity documents only through the verified operator channel, never this chat. Check current plans and eSIM availability with Viettel.",
    "ru": "У Viettel есть официальный портал оформления SIM для туристов. Он запрашивает фото паспорта, портретное фото, email и выбор тарифа. Передавайте документы только через официальный канал оператора, не в этом чате. Уточните актуальные тарифы и наличие eSIM у Viettel.",
    "vi": "Viettel có cổng đăng ký SIM du lịch chính thức, yêu cầu ảnh hộ chiếu, ảnh chân dung, email và chọn gói. Chỉ cung cấp giấy tờ qua kênh chính thức của nhà mạng, không gửi vào chat này. Kiểm tra gói hiện tại và khả năng cung cấp eSIM với Viettel."
  }
];

const normalize=q=>String(q||"").normalize("NFC").toLowerCase().replace(/ё/g,"е").trim();
const cityRules=[["nt",/nha trang|nhatrang|нячанг/],["dn",/da nang|danang|дананг|đà nẵng/],["mn",/mui ne|muine|муйн|фантьет|phan thiet|mũi né|phan thiết/],["sg",/saigon|sai gon|ho chi minh|hcmc|сайгон|хошимин|сài gòn|hồ chí minh/],["hn",/hanoi|ha noi|ханой|ханое|hà nội/],["pq",/phu quoc|фукуок|phú quốc/],["ha",/hoi an|хойан|hội an/],["hue",/\bhue\b|хюэ|huế/],["ht",/ho tram|hồ tràm|хочам/]];
const groups=[["supermarket",/supermarket|hypermarket|grocery|lot te mart|lotte mart|супермаркет|гипермаркет|продуктов|siêu thị/],["food_delivery",/food delivery|order food|grabfood|доставк[аиу].*ед[ыу]|заказать еду|giao đồ ăn|đặt đồ ăn/],["sim",/\besim\b|\bsim\b|сим-карт|симкарт|viettel|sim du lịch/]];
const excluded=/https?:|www\.|@|[\d]{5,}|passport number|credit card|password|card number|otp\b|emergency|visa|medical|refund|discount|price|how much|cost|free|booking|pay for|card fee|atm|withdraw|виза|паспортные данные|парол|срочно|врач|возврат|скид|цен[аыу]|сколько стоит|бесплат|брони|банкомат|hộ chiếu|mật khẩu|khẩn cấp|bác sĩ|hoàn tiền|giá|bao nhiêu|miễn phí|đặt tour|tiền cọc|rút tiền/i;
export function lookupLocalKnowledge(q,locale,now=Date.now()){
 if(!["en","ru","vi"].includes(locale)||typeof q!=="string"||q.length<5||q.length>500||!Number.isFinite(now)||excluded.test(q)||q.startsWith("/"))return null;
 const n=normalize(q),matches=groups.filter(([,r])=>r.test(n));
 if(matches.length!==1)return null;
 const category=matches[0][0],cities=cityRules.filter(([,r])=>r.test(n)).map(([id])=>id);
 if(category==="supermarket"&&cities.length!==1)return null;
 if(cities.length>1)return null;
 const city=category==="supermarket"?cities[0]:"national";
 const today=new Date(now+7*3600000).toISOString().slice(0,10);
 const row=records.find(x=>x.category===category&&x.city===city&&x.status==="source_checked_adaptation"&&today>=x.checked&&today<x.reviewBy);
 if(!row)return null;
 const sourceLabel={en:"Official source",ru:"Официальный источник",vi:"Nguồn chính thức"}[locale];
 const note=category==="supermarket"?{en:"Check opening hours before visiting.",ru:"Уточните часы работы перед посещением.",vi:"Kiểm tra giờ mở cửa trước khi đến."}[locale]:"";
 return {id:row.id,category,checked:row.checked,reviewBy:row.reviewBy,text:[row[locale],note,sourceLabel+": "+row.source].filter(Boolean).join("\n\n")};
}
export function knowledgeInventory(){return records.map(({id,category,city,checked,reviewBy,status,source})=>({id,category,city,checked,reviewBy,status,source}));}
