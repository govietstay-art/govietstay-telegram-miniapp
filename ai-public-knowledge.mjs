// Curated public directory facts only. Original research files and customer data are NOT included.
const records=[
  {
    "id": "P2-S3-009",
    "city": "Nha Trang",
    "match": "nha trang|нячанг|nha\\s*trang",
    "en": "LOTTE Mart Nha Trang — 58 23/10 Street, Tay Nha Trang ward; LOTTE Mart Gold Coast — floors 3–4, 1 Tran Hung Dao.",
    "ru": "LOTTE Mart Нячанг — 58, улица 23/10, район Tây Nha Trang; LOTTE Mart Gold Coast — 3–4 этажи, 1 Trần Hưng Đạo.",
    "vi": "LOTTE Mart Nha Trang — 58 đường 23/10, phường Tây Nha Trang; LOTTE Mart Gold Coast — tầng 3–4, 1 Trần Hưng Đạo.",
    "source": "https://lottemart.com.vn/he-thong/",
    "sourceVerified": "2026-12-04",
    "recheckBy": "2027-06-02",
    "sourceLanguageReview": "original RU flagged; new short translation, pending native review"
  },
  {
    "id": "P2-S3-010",
    "city": "Da Nang",
    "match": "da nang|danang|đà nẵng|дананг|да нанг",
    "en": "LOTTE Mart Da Nang — 06 Nai Nam, Hoa Cuong ward.",
    "ru": "LOTTE Mart Дананг — 06 Nai Nam, район Hòa Cường.",
    "vi": "LOTTE Mart Đà Nẵng — 06 Nại Nam, phường Hòa Cường.",
    "source": "https://lottemart.com.vn/he-thong/",
    "sourceVerified": "2026-12-04",
    "recheckBy": "2027-06-02",
    "sourceLanguageReview": "original RU flagged; new short translation, pending native review"
  },
  {
    "id": "P2-S3-011",
    "city": "Mui Ne",
    "match": "mui ne|mũi né|муйне|муй не|мӯйне|phan thiet|phan thiết|фантьет",
    "en": "LOTTE Mart Phan Thiet — Hung Vuong I residential area, Phu Thuy ward. It is in Phan Thiet, not Mui Ne itself.",
    "ru": "LOTTE Mart Фантьет — жилой район Hùng Vương I, район Phú Thủy. Магазин находится в Фантьете, а не в самом Муйне.",
    "vi": "LOTTE Mart Phan Thiết — khu dân cư Hùng Vương I, phường Phú Thủy. Siêu thị nằm ở Phan Thiết, không phải ngay Mũi Né.",
    "source": "https://lottemart.com.vn/he-thong/",
    "sourceVerified": "2026-12-04",
    "recheckBy": "2027-06-02",
    "sourceLanguageReview": "original RU flagged; new short translation, pending native review"
  },
  {
    "id": "P2-S3-012",
    "city": "HCMC",
    "match": "hcmc|ho chi minh|hồ chí minh|saigon|sài gòn|сайгон|хошимин",
    "en": "One option is LOTTE Mart Phu Tho — floors 1–5, EverRich building, 968 3 Thang 2 Street, Phu Tho ward.",
    "ru": "Один из вариантов: LOTTE Mart Phú Thọ — этажи 1–5 здания EverRich, 968, улица 3 Tháng 2, район Phú Thọ.",
    "vi": "Một lựa chọn: LOTTE Mart Phú Thọ — tầng 1–5, tòa EverRich, 968 đường 3 Tháng 2, phường Phú Thọ.",
    "source": "https://lottemart.com.vn/he-thong/",
    "sourceVerified": "2026-12-04",
    "recheckBy": "2027-06-02",
    "sourceLanguageReview": "original RU flagged; new short translation, pending native review"
  },
  {
    "id": "P2-S3-013",
    "city": "Ha Noi",
    "match": "hanoi|ha noi|hà nội|ханой",
    "en": "One option is LOTTE Mart West Lake — basement B1, LOTTE MALL Hanoi, 272 Vo Chi Cong, Tay Ho (entrance via 683 Lac Long Quan).",
    "ru": "Один из вариантов: LOTTE Mart West Lake — уровень B1, LOTTE MALL Hanoi, 272 Võ Chí Công, Tây Hồ (вход через 683 Lạc Long Quân).",
    "vi": "Một lựa chọn: LOTTE Mart West Lake — tầng B1, LOTTE MALL Hanoi, 272 Võ Chí Công, Tây Hồ (lối vào 683 Lạc Long Quân).",
    "source": "https://lottemart.com.vn/he-thong/",
    "sourceVerified": "2026-12-04",
    "recheckBy": "2027-06-02",
    "sourceLanguageReview": "original RU flagged; new short translation, pending native review"
  }
];
function lookupPublicKnowledge({text,lang,now=new Date(),pending=false},records){
 if(pending||!["en","ru","vi"].includes(lang)||typeof text!=="string"||text.length>800||/^\s*\//.test(text))return null;
 const q=text.toLowerCase().normalize("NFC");
 if(!/supermarket|hypermarket|grocery store|lotte mart|супермаркет|гипермаркет|лотте март|siêu thị/.test(q))return null;
 if(/price|cost|today|tomorrow|hours|open now|book|payment|visa|hospital|emergency|medicine|delivery|discount|refund|цен|сегодня|завтра|час[ыа]|открыт|брони|оплат|виз[ауы]|больниц|скид|достав|лекарств|giá|hôm nay|ngày mai|giờ mở|đặt|thanh toán|bệnh viện|thuốc|giao hàng|giảm giá/i.test(q))return null;
 const date=now.toISOString().slice(0,10);
 const hits=records.filter(r=>date>=r.sourceVerified&&date<=r.recheckBy&&new RegExp(r.match,"i").test(q));
 if(hits.length!==1)return null;
 const r=hits[0]; const note={en:"Check current opening hours before visiting. Source:",ru:"Перед посещением проверьте актуальные часы работы. Источник:",vi:"Kiểm tra giờ mở cửa trước khi đến. Nguồn:"}[lang];
 return {id:r.id,text:r[lang]+"\n\n"+note+" "+r.source};
}
export const findPublicKnowledge = args => lookupPublicKnowledge(args,records);
