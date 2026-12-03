import { readFileSync } from "node:fs";
import { understand } from "../knowledge/nlu.mjs";
import { safetyKind, safetyReply } from "../knowledge/safety.mjs";
import { buildItinerary } from "../knowledge/itinerary.mjs";
import { isRubPaymentQuestion, paymentGuidance } from "../knowledge/payment-guidance.mjs";
import { parseFxQuestion, getReferenceRate, formatFxReply } from "../knowledge/fx.mjs";
import { validateDataset } from "../knowledge/engine.mjs";
import { searchConcepts, composeGrounded } from "../knowledge/concepts.mjs";
import { validateGroundedAnswer } from "../knowledge/answer-validation.mjs";
let KNOWLEDGE_RECORDS = [];
try {
  const data = JSON.parse(readFileSync(new URL("../knowledge/seed.json", import.meta.url), "utf8"));
  if (validateDataset(data.records).length === 0) KNOWLEDGE_RECORDS = data.records;
  else console.error("Knowledge dataset validation failed");
} catch (_) { console.error("Knowledge dataset unavailable"); }

const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;

if (!BOT_TOKEN) {
  console.error("Missing TELEGRAM_BOT_TOKEN");
}

const TELEGRAM_API = `https://api.telegram.org/bot${BOT_TOKEN}`;
const MINI_APP_URL = "https://project-e3jce.vercel.app";
const WHATSAPP_URL = "https://wa.me/84937762607";
const BOT_USERNAME = "govietstay_travel_bot";

const CONTEXT_TTL = 6 * 60 * 60 * 1000;
const DEFAULT_LANGUAGE = "ru";
const WEBHOOK_SECRET = process.env.TELEGRAM_WEBHOOK_SECRET;
const BANA_TICKET_RATES = Object.freeze({ cable: [980000,780000], buffet: [1280000,980000] });

const conversations =
  globalThis.__DAO_BRAIN_V7_CONVERSATIONS__ || new Map();

globalThis.__DAO_BRAIN_V7_CONVERSATIONS__ = conversations;

/* =========================================================
   PRICE BOOK — GOVIETSTAY
   Update prices here when needed.
========================================================= */

const PRICE_BOOK = {
  bana: {
    type: "from",
    publicPrice: 1550000,
    currency: "VND",
    unit: "person",
    notes: {
      vi: "Giá tour từ 1.550.000 VND/người. Vé cáp treo lẻ: người lớn 980.000 VND; trẻ em cao từ 1m đến dưới 1,4m: 780.000 VND. Gói cáp treo + buffet: người lớn 1.280.000 VND, trẻ em 980.000 VND. Giá tham khảo, cần xác nhận theo ngày đi.",
      en: "Tour price starts from 1,550,000 VND per person. Cable-car ticket only: adult 980,000 VND; child 1m to under 1.4m: 780,000 VND. Cable car + buffet: adult 1,280,000 VND, child 980,000 VND. Reference prices; confirm for your travel date.",
      ru: "Стоимость тура — от 1 550 000 VND с человека. Только канатная дорога: взрослый 980 000 VND; ребёнок ростом от 1 м до 1,4 м (не включительно): 780 000 VND. Канатная дорога + шведский стол: взрослый 1 280 000 VND, ребёнок 980 000 VND. Цены ориентировочные, уточняются на дату поездки.",
    },
  },

  cham: {
    type: "tiered",
    currency: "VND",
    sharedAdult: 950000,
    sharedChild: 750000,
    privateAdult: 1350000,
    privateChild: 1050000,
    notes: {
      vi: "Tour ghép: người lớn 950.000 VND, trẻ em 750.000 VND. Tour riêng: người lớn 1.350.000 VND, trẻ em 1.050.000 VND. Chuyến đi phụ thuộc tình trạng biển và quyết định của cảng.",
      en: "Shared tour: adult 950,000 VND, child 750,000 VND. Private tour: adult 1,350,000 VND, child 1,050,000 VND. The trip depends on sea conditions and port approval.",
      ru: "Групповой тур: взрослый 950 000 VND, ребёнок 750 000 VND. Частный тур: взрослый 1 350 000 VND, ребёнок 1 050 000 VND. Поездка зависит от состояния моря и разрешения порта.",
    },
  },

  hoian: {
    type: "from",
    publicPrice: 1250000,
    currency: "VND",
    unit: "person",
    notes: {
      vi: "Combo Rừng dừa thuyền thúng + Phố cổ Hội An từ 1.250.000 VND/người.",
      en: "Coconut Forest basket boat + Hoi An Ancient Town starts from 1,250,000 VND per person.",
      ru: "Кокосовый лес с лодкой-корзиной + Старый город Хойана — от 1 250 000 VND с человека.",
    },
  },

  airport: {
    type: "from",
    publicPrice: 350000,
    currency: "VND",
    unit: "car",
    notes: {
      vi: "Đón sân bay Đà Nẵng từ 350.000 VND/xe. Giá cuối cùng phụ thuộc điểm đến, giờ đón và loại xe.",
      en: "Da Nang airport transfer starts from 350,000 VND per car. Final price depends on destination, pickup time, and vehicle type.",
      ru: "Трансфер из аэропорта Дананга — от 350 000 VND за машину. Итоговая цена зависит от места назначения, времени встречи и типа автомобиля.",
    },
  },

  visa: {
    type: "from",
    publicPriceUSD: 37,
    currency: "USD",
    unit: "application",
    notes: {
      vi: "eVisa 3 tháng một lần nhập cảnh từ 37 USD; nhiều lần nhập cảnh từ 62 USD. Thời gian tiêu chuẩn khoảng 4–5 ngày làm việc. Hồ sơ khẩn tính thêm phí.",
      en: "Three-month single-entry eVisa starts from USD 37; multiple-entry starts from USD 62. Standard processing is about 4–5 working days. Express processing costs extra.",
      ru: "Электронная виза на 3 месяца с однократным въездом — от 37 USD; с многократным въездом — от 62 USD. Стандартное оформление занимает около 4–5 рабочих дней. Срочное оформление оплачивается отдельно.",
    },
  },
};


/* =========================================================
   COMBO DATABASE — GOVIETSTAY
========================================================= */

const COMBO_BOOK = {
  combo1: {
    id: "combo1",
    code: "COMBO 1",
    duration: { days: 2, nights: 1 },
    pricePerPerson: 2660000,
    individualTotal: 2800000,
    savingPerPerson: 140000,
    discountPercent: 5,
    tours: ["bana", "hoian"],
    aliases: [
      "combo 1", "classic da nang", "combo ba na hoi an",
      "combo bà nà hội an", "классический дананг",
      "бана хойан", "combo bana hoian"
    ],
    names: {
      vi: "Combo 1 – Classic Đà Nẵng",
      en: "Combo 1 – Classic Da Nang",
      ru: "Комбо 1 – Классический Дананг"
    },
    summary: {
      vi: "2 ngày 1 đêm: Bà Nà Hills & Cầu Vàng; Rừng dừa thuyền thúng + Phố cổ Hội An.",
      en: "2 days / 1 night: Ba Na Hills & Golden Bridge; Coconut Forest basket boat + Hoi An Ancient Town.",
      ru: "2 дня / 1 ночь: Бана Хиллс и Золотой мост; кокосовый лес, лодки-корзины и Старый город Хойана."
    },
    bestFor: {
      vi: ["Khách lần đầu", "Gia đình", "Cặp đôi", "Nhóm bạn", "Lưu trú 3–4 ngày"],
      en: ["First-time visitors", "Families", "Couples", "Friends & groups", "3–4 day stays"],
      ru: ["Первый визит", "Семьи", "Пары", "Друзья и группы", "Проживание 3–4 дня"]
    }
  },

  combo2: {
    id: "combo2",
    code: "COMBO 2",
    duration: { days: 2, nights: 1 },
    pricePerPerson: 2090000,
    individualTotal: 2200000,
    savingPerPerson: 110000,
    discountPercent: 5,
    tours: ["cham", "hoian"],
    aliases: [
      "combo 2", "sea and heritage", "sea & heritage",
      "combo biển hội an", "combo cù lao chàm hội an",
      "море и наследие", "остров чам хойан"
    ],
    names: {
      vi: "Combo 2 – Biển & Di sản",
      en: "Combo 2 – Sea & Heritage",
      ru: "Комбо 2 – Море и наследие"
    },
    summary: {
      vi: "2 ngày 1 đêm: Cù Lao Chàm lặn ngắm san hô; Rừng dừa thuyền thúng + Phố cổ Hội An.",
      en: "2 days / 1 night: Cham Island snorkeling; Coconut Forest basket boat + Hoi An Ancient Town.",
      ru: "2 дня / 1 ночь: остров Чам и снорклинг; кокосовый лес, лодки-корзины и Старый город Хойана."
    },
    bestFor: {
      vi: ["Khách Nga", "Người trẻ", "Cặp đôi", "Gia đình có trẻ em", "Khách chỉ có 2 ngày"],
      en: ["Russian travelers", "Young travelers", "Couples", "Families with children", "Guests with only 2 days"],
      ru: ["Русские путешественники", "Молодёжь", "Пары", "Семьи с детьми", "Гости только на 2 дня"]
    },
    weatherDependent: true
  },

  combo3: {
    id: "combo3",
    code: "COMBO 3",
    duration: { days: 3, nights: 2 },
    pricePerPerson: 3500000,
    individualTotal: 3750000,
    savingPerPerson: 250000,
    discountPercent: 6.5,
    tours: ["bana", "cham", "hoian"],
    aliases: [
      "combo 3", "top 3 central vietnam", "top 3 miền trung",
      "combo bà nà cù lao chàm hội an",
      "топ 3 центрального вьетнама",
      "бана чам хойан"
    ],
    names: {
      vi: "Combo 3 – Top 3 Miền Trung",
      en: "Combo 3 – Top 3 Central Vietnam",
      ru: "Комбо 3 – Топ 3 Центрального Вьетнама"
    },
    summary: {
      vi: "3 ngày 2 đêm: Bà Nà Hills; Cù Lao Chàm; Rừng dừa thuyền thúng + Phố cổ Hội An.",
      en: "3 days / 2 nights: Ba Na Hills; Cham Island; Coconut Forest basket boat + Hoi An Ancient Town.",
      ru: "3 дня / 2 ночи: Бана Хиллс; остров Чам; кокосовый лес, лодки-корзины и Старый город Хойана."
    },
    bestFor: {
      vi: ["Khách lần đầu", "Gia đình", "Cặp đôi", "Khách Nga", "Lưu trú 4–6 ngày"],
      en: ["First-time visitors", "Families", "Couples", "Russian travelers", "4–6 day stays"],
      ru: ["Первый визит", "Семьи", "Пары", "Русские путешественники", "Проживание 4–6 дней"]
    },
    weatherDependent: true
  },

  combo4: {
    id: "combo4",
    code: "COMBO 4",
    duration: { days: 3, nights: 2 },
    pricePerPerson: 3995000,
    individualTotal: 4250000,
    savingPerPerson: 255000,
    discountPercent: 6,
    tours: ["bana", "hoian", "hue"],
    aliases: [
      "combo 4", "central vietnam heritage",
      "central vietnam cultural journey",
      "combo di sản miền trung",
      "combo bà nà hội an huế",
      "культурное путешествие по центральному вьетнаму",
      "бана хойан хуэ"
    ],
    names: {
      vi: "Combo 4 – Di sản Miền Trung",
      en: "Combo 4 – Central Vietnam Heritage",
      ru: "Комбо 4 – Культурное путешествие по Центральному Вьетнаму"
    },
    summary: {
      vi: "3 ngày 2 đêm: Bà Nà Hills; Rừng dừa + Hội An; Cố đô Huế.",
      en: "3 days / 2 nights: Ba Na Hills; Coconut Forest + Hoi An; Hue Imperial City.",
      ru: "3 дня / 2 ночи: Бана Хиллс; кокосовый лес + Хойан; Императорский город Хюэ."
    },
    bestFor: {
      vi: ["Khách châu Âu", "Người lớn tuổi", "Gia đình", "Người yêu lịch sử", "Lưu trú 4–6 ngày"],
      en: ["European travelers", "Seniors", "Families", "History lovers", "4–6 day stays"],
      ru: ["Европейские путешественники", "Пожилые гости", "Семьи", "Любители истории", "Проживание 4–6 дней"]
    }
  }
};

function detectCombo(text) {
  for (const combo of Object.values(COMBO_BOOK)) {
    if (combo.aliases.some((alias) => text.includes(alias))) {
      return combo.id;
    }
  }

  const direct = text.match(/\bcombo\s*([1-4])\b/i);

  if (direct) {
    return `combo${direct[1]}`;
  }

  return null;
}

function comboName(comboId, lang) {
  return COMBO_BOOK[comboId]?.names?.[lang] || comboId;
}

function comboPriceAnswer(comboId, lang, guestCount = null) {
  const combo = COMBO_BOOK[comboId];

  if (!combo) return null;

  // A party may include children or different inclusions; never produce an exact total from headcount alone.

  const lines = {
    vi: [
      `🌿 ${combo.names.vi}`,
      combo.summary.vi,
      "",
      `• Giá combo tham khảo: ${formatVND(combo.pricePerPerson)}/người`,
      `• Tiết kiệm: ${formatVND(combo.savingPerPerson)}/người`,
      "",
      "Giá áp dụng với hướng dẫn viên tiếng Anh. Hướng dẫn viên tiếng Nga: vui lòng liên hệ GoVietStay để xác nhận.",
      combo.weatherDependent
        ? "Lưu ý: phần Cù Lao Chàm phụ thuộc tình trạng biển và quyết định của cảng."
        : null
    ],
    en: [
      `🌿 ${combo.names.en}`,
      combo.summary.en,
      "",
      `• Indicative combo price: ${formatVND(combo.pricePerPerson)} per person`,
      `• Saving: ${formatVND(combo.savingPerPerson)} per person`,
      "",
      "The listed price applies with an English-speaking guide. For a Russian-speaking guide, please contact GoVietStay for confirmation.",
      combo.weatherDependent
        ? "Note: the Cham Island day depends on sea conditions and port approval."
        : null
    ],
    ru: [
      `🌿 ${combo.names.ru}`,
      combo.summary.ru,
      "",
      `• Ориентировочная цена комбо: ${formatVND(combo.pricePerPerson)} с человека`,
      `• Экономия: ${formatVND(combo.savingPerPerson)} с человека`,
      "",
      "Указанная цена действует с англоговорящим гидом. Русскоговорящий гид — по запросу, стоимость подтверждает GoVietStay.",
      combo.weatherDependent
        ? "Важно: день на острове Чам зависит от состояния моря и разрешения порта."
        : null
    ]
  };

  return answer(
    lines[lang].filter(Boolean).join("\n"),
    guestCount ? null : "guest_count",
    { comboId, comboPricingFlow: true },
    true
  );
}

function comboRecommendationAnswer(lang) {
  const lines = {
    vi: [
      "🌿 Gợi ý nhanh:",
      "• Combo 1: lần đầu đến Đà Nẵng, 2 ngày, Bà Nà + Hội An.",
      "• Combo 2: thích biển, Cù Lao Chàm + Hội An.",
      "• Combo 3: đủ núi – biển – phố cổ trong 3 ngày.",
      "• Combo 4: thiên về văn hóa, Hội An + Huế.",
      "",
      "Bạn có bao nhiêu ngày và đi cùng ai?"
    ],
    en: [
      "🌿 Quick recommendation:",
      "• Combo 1: first visit, 2 days, Ba Na + Hoi An.",
      "• Combo 2: sea lovers, Cham Island + Hoi An.",
      "• Combo 3: mountain, sea, and heritage in 3 days.",
      "• Combo 4: culture-focused, Hoi An + Hue.",
      "",
      "How many days do you have, and who are you traveling with?"
    ],
    ru: [
      "🌿 Быстрая рекомендация:",
      "• Комбо 1: первый визит, 2 дня, Бана + Хойан.",
      "• Комбо 2: море, остров Чам + Хойан.",
      "• Комбо 3: горы, море и наследие за 3 дня.",
      "• Комбо 4: культура, Хойан + Хюэ.",
      "",
      "Сколько у вас дней и с кем вы путешествуете?"
    ]
  };

  return answer(lines[lang], "combo_profile");
}

function buildWhatsAppUrl(context, lang) {
  const labels = {
    vi: {
      title: "Yêu cầu từ GoVietStay Assistant",
      service: "Dịch vụ",
      date: "Ngày",
      guests: "Số khách",
      area: "Khu vực",
      hotel: "Khách sạn",
      language: "Ngôn ngữ"
    },
    en: {
      title: "Request from GoVietStay Assistant",
      service: "Service",
      date: "Date",
      guests: "Guests",
      area: "Area",
      hotel: "Hotel",
      language: "Language"
    },
    ru: {
      title: "Запрос от GoVietStay Assistant",
      service: "Услуга",
      date: "Дата",
      guests: "Гостей",
      area: "Район",
      hotel: "Отель",
      language: "Язык"
    }
  };

  const L = labels[lang];
  const service = context.activeCombo
    ? comboName(context.activeCombo, lang)
    : localizedTopic(context.activeTopic, lang);

  const rows = [
    L.title,
    `${L.service}: ${service || "GoVietStay"}`,
    context.travelDate ? `${L.date}: ${context.travelDate}` : null,
    context.guestCount ? `${L.guests}: ${context.guestCount}` : null,
    context.location ? `${L.area}: ${locationName(context.location, lang)}` : null,
    context.hotel ? `${L.hotel}: ${context.hotel}` : null,
    `${L.language}: ${lang.toUpperCase()}`
  ].filter(Boolean);

  return `https://wa.me/84937762607?text=${encodeURIComponent(rows.join("\n"))}`;
}

/* =========================================================
   TELEGRAM API
========================================================= */

async function telegram(method, body) {
  const response = await fetch(`${TELEGRAM_API}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  const data = await response.json();

  if (!data.ok) {
    console.error("Telegram API error:", method, data);
  }

  return data;
}

async function sendMessage(chatId, text, extra = {}) {
  return telegram("sendMessage", {
    chat_id: chatId,
    text,
    ...extra,
  });
}


/* Telegram Bot API 10.4: opt-in estimator, private chats only.
   No external scripts, network, payments, or user data in widget HTML. */
function banaWidget(lang) {
  const labels = {
    ru: ["Бана Хиллс — Золотой мост","Канатная дорога","Канатная дорога + обед","Взрослые","Дети ростом 1–1,4 м (не включительно)","Ориентировочная стоимость билетов","Без трансфера. Цена и наличие мест уточняются на дату поездки."],
    en: ["Ba Na Hills — Golden Bridge","Cable car","Cable car + buffet","Adults","Children 1m to under 1.4m","Estimated ticket total","Transport excluded. Confirm prices and availability for your travel date."],
    vi: ["Bà Nà Hills — Cầu Vàng","Cáp treo","Cáp treo + buffet","Người lớn","Trẻ em cao từ 1m đến dưới 1,4m","Tổng tiền vé tham khảo","Chưa gồm xe. Cần xác nhận giá và tình trạng dịch vụ theo ngày."]
  }[lang];
  const prices = JSON.stringify(Object.values(BANA_TICKET_RATES));
  return '<style>body{font-family:system-ui,sans-serif;margin:8px}button{min-height:40px;margin:3px;padding:6px 10px;border:1px solid #888;border-radius:8px;background:transparent;color:inherit}h3,p{margin:8px 0}.row{display:flex;align-items:center;gap:8px}.row span{flex:1}#total{font-size:22px;font-weight:700}</style>'
    + '<h3>'+labels[0]+'</h3><button onclick="pick(0)">'+labels[1]+'</button><button onclick="pick(1)">'+labels[2]+'</button><p id="choice">'+labels[1]+'</p>'
    + '<div class="row"><span>'+labels[3]+'</span><button onclick="adj(0,-1)">−</button><b id="a">2</b><button onclick="adj(0,1)">+</button></div>'
    + '<div class="row"><span>'+labels[4]+'</span><button onclick="adj(1,-1)">−</button><b id="c">0</b><button onclick="adj(1,1)">+</button></div>'
    + '<p>'+labels[5]+'</p><p id="total">1 960 000 VND</p><p>'+labels[6]+'</p>'
    + '<script>var rates='+prices+',names='+JSON.stringify(labels.slice(1,3))+',n=[2,0],p=0;function draw(){document.getElementById("a").textContent=n[0];document.getElementById("c").textContent=n[1];document.getElementById("choice").textContent=names[p];document.getElementById("total").textContent=String(n[0]*rates[p][0]+n[1]*rates[p][1]).replace(/\\B(?=(\\d{3})+(?!\\d))/g," ")+" VND"}function adj(i,d){n[i]=Math.max(i===0?1:0,Math.min(30,n[i]+d));draw()}function pick(i){p=i;draw()}<\/script>';
}

async function sendBanaEstimate(chatId, lang, context) {
  const caption = {
    ru: "Калькулятор билетов Бана Хиллс. Только ориентир; стоимость и наличие подтверждает GoVietStay.",
    en: "Ba Na Hills ticket estimator. Reference only; GoVietStay must confirm prices and availability.",
    vi: "Ước tính giá vé Bà Nà Hills. Giá và tình trạng vé phải được GoVietStay xác nhận."
  }[lang];
  try {
    const result = await telegram("sendWidget", { chat_id: chatId, html: banaWidget(lang), caption });
    if (result?.ok) return "widget_sent";
  } catch (_) { /* Older API or bot without widget access: use text. */ }
  await sendMessage(chatId, PRICE_BOOK.bana.notes[lang], { reply_markup: buttons(lang, context) });
  return "widget_fallback";
}

async function sendTyping(chatId) {
  return telegram("sendChatAction", {
    chat_id: chatId,
    action: "typing",
  });
}

async function pinMessage(chatId, messageId) {
  return telegram("pinChatMessage", {
    chat_id: chatId,
    message_id: messageId,
    disable_notification: true,
  });
}

/* =========================================================
   HELPERS
========================================================= */

function normalize(text = "") {
  return text
    .toLowerCase()
    .replace(/ё/g, "е")
    .replace(/[.,!;:()[\]{}"'«»]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function includesAny(text, words) {
  return words.some((word) => text.includes(word));
}

function random(items) {
  return items[Math.floor(Math.random() * items.length)];
}

function unique(items) {
  return [...new Set(items)];
}

function formatVND(value) {
  return `${new Intl.NumberFormat("vi-VN").format(value)} VND`;
}

function contextKey(message) {
  return `${message.chat.id}:${message.from?.id || "unknown"}`;
}

function locationName(location, lang) {
  const names = {
    danang: { vi: "Đà Nẵng", en: "Da Nang", ru: "Дананг" },
    hoian: { vi: "Hội An", en: "Hoi An", ru: "Хойан" },
    hue: { vi: "Huế", en: "Hue", ru: "Хюэ" },
    phuquoc: { vi: "Phú Quốc", en: "Phu Quoc", ru: "Фукуок" },
  };

  return names[location]?.[lang] || location;
}

/* =========================================================
   LANGUAGE DETECTION — VI / EN / RU
========================================================= */

const LANGUAGE_MARKERS = {
  vi: [
    "xin chào", "chào", "vui lòng", "thông tin", "cho tôi biết",
    "giá", "bao nhiêu", "người", "trẻ em", "ngày mai", "hôm nay",
    "đi", "được không", "ở đâu", "khách sạn", "đặt tour", "tôi",
    "mình", "anh", "chị", "vé", "xe", "sân bay", "thời tiết",
    "mưa", "ăn", "nhà hàng", "đón", "đưa", "có", "không",
  ],
  en: [
    "hello", "hi", "please", "english", "information", "info",
    "tell me", "give me", "about", "what", "which", "when",
    "price", "how much", "people", "person", "child", "children",
    "tomorrow", "today", "hotel", "book", "booking", "tour",
    "airport", "weather", "rain", "restaurant", "transfer",
    "where", "can", "want", "need", "adult", "ticket", "private",
  ],
  ru: [
    "цена", "сколько", "человек", "ребенок", "ребёнок", "дети",
    "завтра", "сегодня", "отель", "забронировать", "тур",
    "аэропорт", "погода", "дождь", "ресторан", "трансфер",
    "где", "можно", "хочу", "нужно", "взрослый", "билет",
    "частный", "экскурсия",
  ],
};

function telegramLanguage(languageCode = "") {
  const code = String(languageCode).toLowerCase();

  if (code.startsWith("vi")) return "vi";
  if (code.startsWith("en")) return "en";
  if (code.startsWith("ru")) return "ru";

  return null;
}


function detectExplicitLanguageSwitch(rawText) {
  const text = normalize(rawText);

  const commands = {
    en: [
      "english please",
      "speak english",
      "in english",
      "english",
      "tiếng anh",
      "tieng anh",
      "английский",
      "на английском",
      "по английски",
    ],
    vi: [
      "tiếng việt",
      "tieng viet",
      "nói tiếng việt",
      "noi tieng viet",
      "vietnamese please",
      "speak vietnamese",
      "in vietnamese",
      "вьетнамский",
      "на вьетнамском",
    ],
    ru: [
      "русский",
      "по русски",
      "по-русски",
      "на русском",
      "russian please",
      "speak russian",
      "in russian",
      "tiếng nga",
      "tieng nga",
    ],
  };

  for (const [lang, phrases] of Object.entries(commands)) {
    if (phrases.some((phrase) => text === phrase)) {
      return lang;
    }
  }

  return null;
}

function detectLanguage(rawText, context, telegramCode) {
  const explicitSwitch = detectExplicitLanguageSwitch(rawText);

  if (explicitSwitch) {
    return explicitSwitch;
  }

  const text = normalize(rawText);

  if (/[а-яА-ЯёЁ]/.test(rawText)) {
    return "ru";
  }

  if (/[ăâđêôơưáàảãạấầẩẫậắằẳẵặéèẻẽẹếềểễệíìỉĩịóòỏõọốồổỗộớờởỡợúùủũụứừửữựýỳỷỹỵ]/i.test(rawText)) {
    return "vi";
  }

  const scores = { vi: 0, en: 0, ru: 0 };

  for (const [lang, markers] of Object.entries(LANGUAGE_MARKERS)) {
    for (const marker of markers) {
      if (text.includes(marker)) {
        scores[lang] += marker.includes(" ") ? 3 : 1;
      }
    }
  }

  const best = Object.entries(scores).sort((a, b) => b[1] - a[1])[0];

  if (best[1] > 0) {
    return best[0];
  }

  // Very short or language-neutral messages such as "Ba Na", "2", "ok":
  // preserve the conversation language, then use Telegram language_code.
  return context.language ||
    telegramLanguage(telegramCode) ||
    DEFAULT_LANGUAGE;
}

/* =========================================================
   TRANSLATION DICTIONARY
========================================================= */

const T = {
  welcome: {
    vi: (name) => `🌿 Xin chào ${name}!

Tôi là GoVietStay Assistant — trợ lý địa phương của GoVietStay tại Việt Nam 🇻🇳

Tôi hỗ trợ khách bằng tiếng Việt, English và Русский tại Đà Nẵng, Hội An, Huế và miền Trung Việt Nam.

Bạn có thể hỏi về Cù Lao Chàm, Bà Nà Hills, Hội An, Huế, đón sân bay, visa, SIM, ăn uống hoặc lịch trình dành cho trẻ em và người lớn tuổi.

Tôi sẽ cố gắng hiểu tình huống của bạn trước khi đề xuất dịch vụ.

Hãy gửi câu hỏi của bạn nhé 🌿`,

    en: (name) => `🌿 Hello ${name}!

I’m GoVietStay Assistant — GoVietStay’s local travel assistant in Vietnam 🇻🇳

I can support travelers in Vietnamese, English, and Russian across Da Nang, Hoi An, Hue, Phu Quoc and cruise ports.

You can ask about Cham Island, Ba Na Hills, Hoi An, Hue, airport transfers, visas, SIM cards, food, or trips with children and elderly family members.

I’ll first understand your situation before recommending a service.

Just send me your question 🌿`,

    ru: (name) => `🌿 Здравствуйте, ${name}!

Я GoVietStay Assistant — местный помощник GoVietStay во Вьетнаме 🇻🇳

Я помогаю путешественникам на русском, английском и вьетнамском языках в Дананге, Хойане, Хюэ, на Фукуоке и в круизных портах.

Можно спросить меня о Чамских островах, Бана Хиллс, Хойане, Хюэ, трансфере, визе, SIM-карте, еде или поездке с детьми и пожилыми родственниками.

Сначала я постараюсь понять вашу ситуацию, а уже потом предложу услугу.

Просто напишите свой вопрос 🌿`,
  },

  askGuests: {
    vi: "Bạn đi bao nhiêu người?",
    en: "How many people are traveling?",
    ru: "Сколько человек у вас?",
  },

  askDate: {
    vi: "Bạn dự định đi ngày nào?",
    en: "What date are you planning to go?",
    ru: "На какую дату вы планируете поездку?",
  },

  askLocation: {
    vi: "Bạn đang ở Đà Nẵng hay Hội An?",
    en: "Are you staying in Da Nang or Hoi An?",
    ru: "Вы сейчас живёте в Дананге или Хойане?",
  },

  askChildren: {
    vi: "Bạn đi cùng trẻ em hay chỉ có người lớn?",
    en: "Are you traveling with children or adults only?",
    ru: "Вы путешествуете с детьми или только со взрослыми?",
  },

  askChildAges: {
    vi: "Các bé bao nhiêu tuổi?",
    en: "How old are the children?",
    ru: "Сколько лет детям?",
  },

  notUnderstood: {
    vi: "Có vẻ tôi chưa hiểu đúng ý bạn 😊 Bạn nói rõ hơn một câu nhé.",
    en: "I may not have understood correctly 😊 Please explain in one short sentence.",
    ru: "Кажется, я немного не поняла 😊 Напишите чуть подробнее одним предложением.",
  },

  hotLead: {
    vi: "Tôi đã tổng hợp yêu cầu của bạn. Bạn có thể chuyển thông tin này cho đội ngũ GoVietStay để nhận xác nhận chính xác.",
    en: "I’ve summarized your request. You can send it to the GoVietStay team for an exact confirmation.",
    ru: "Я собрала ваш запрос. Его можно передать команде GoVietStay для точного подтверждения.",
  },
};

/* =========================================================
   CONTEXT
========================================================= */

function createContext() {
  return {
    version: 8,
    language: null,
    lastIntent: null,
    activeTopic: null,
    activeCombo: null,
    previousTopic: null,

    pendingQuestion: null,
    pendingData: {},

    location: null,
    hotel: null,
    guestCount: null,
    travelDate: null,
    travelDateRaw: null,

    children: false,
    childAges: [],
    mobility: null,

    preferredTour: null,
    serviceType: null,

    bookingIntent: 0,
    leadScore: 0,
    leadStage: "cold",
    handoffOffered: false,

    conversationOpenUntil: 0,
    updatedAt: Date.now(),
  };
}

function getContext(message) {
  const key = contextKey(message);
  const saved = conversations.get(key);

  if (!saved) return createContext();

  if (Date.now() - saved.updatedAt > CONTEXT_TTL) {
    conversations.delete(key);
    return createContext();
  }

  return { ...createContext(), ...saved };
}

function saveContext(message, context) {
  context.updatedAt = Date.now();
  conversations.set(contextKey(message), context);
}

function openConversation(context) {
  context.conversationOpenUntil = Date.now() + CONTEXT_TTL;
}

function isConversationOpen(context) {
  return context.conversationOpenUntil > Date.now();
}

function setPending(context, question, data = {}) {
  context.pendingQuestion = question;
  context.pendingData = data;
  openConversation(context);
}

function clearPending(context) {
  context.pendingQuestion = null;
  context.pendingData = {};
}

function setTopic(context, topic) {
  if (context.activeTopic && context.activeTopic !== topic) {
    context.previousTopic = context.activeTopic;
  }

  context.activeTopic = topic;

  if (["bana", "cham", "hoian", "hue"].includes(topic)) {
    context.preferredTour = topic;
  }
}

/* =========================================================
   ENTITY EXTRACTION
========================================================= */

function detectLocation(text) {
  if (includesAny(text, ["phú quốc", "phu quoc", "phuquoc", "фукуок"])) return "phuquoc";
  if (includesAny(text, ["đà nẵng", "da nang", "дананг", "дананге"])) {
    return "danang";
  }

  if (includesAny(text, ["hội an", "hoi an", "хойан", "хойане"])) {
    return "hoian";
  }

  if (includesAny(text, ["huế", "hue", "хуэ", "хюэ"])) {
    return "hue";
  }

  return null;
}

function extractNumbers(text) {
  return (text.match(/\b\d{1,3}\b/g) || []).map(Number);
}

function extractAges(text) {
  return extractNumbers(text).filter((n) => n >= 0 && n <= 17);
}

function extractGuestCount(text) {
  const patterns = [
    /(\d{1,2})\s*(?:người|khách|people|persons?|guests?|adults?|человек|гост)/,
    /(?:chúng tôi|bọn tôi|nhóm tôi|we are|there are|нас|мы)\s*(\d{1,2})/,
  ];

  for (const pattern of patterns) {
    const match = text.match(pattern);

    if (match) {
      const count = Number(match[1]);
      if (count > 0 && count <= 50) return count;
    }
  }

  return null;
}

function parseTravelDate(text) {
  const now = new Date();
  const vn = new Date(now.getTime() + 7 * 60 * 60 * 1000);
  const iso = (date) => date.toISOString().slice(0, 10);

  if (includesAny(text, ["hôm nay", "today", "сегодня"])) {
    return { value: iso(vn), raw: "today" };
  }

  if (includesAny(text, ["ngày mai", "mai", "tomorrow", "завтра"])) {
    const date = new Date(vn);
    date.setUTCDate(date.getUTCDate() + 1);
    return { value: iso(date), raw: "tomorrow" };
  }

  if (includesAny(text, ["ngày kia", "day after tomorrow", "послезавтра"])) {
    const date = new Date(vn);
    date.setUTCDate(date.getUTCDate() + 2);
    return { value: iso(date), raw: "day after tomorrow" };
  }

  const match = text.match(
    /\b([0-3]?\d)[./-]([01]?\d)(?:[./-](20\d{2}|\d{2}))?\b/
  );

  if (!match) return null;

  const day = Number(match[1]);
  const month = Number(match[2]);
  let year = match[3] ? Number(match[3]) : vn.getUTCFullYear();

  if (year < 100) year += 2000;

  if (day < 1 || day > 31 || month < 1 || month > 12 || new Date(Date.UTC(year, month - 1, day)).getUTCDate() !== day) {
    return null;
  }

  return {
    value: `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`,
    raw: match[0],
  };
}

function extractHotel(text) {
  const patterns = [
    /(?:khách sạn|hotel|отель)\s+(.{2,80})/i,
    /(?:ở|staying at|живем в|живём в)\s+(.{2,80})/i,
  ];

  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match) return match[1].trim();
  }

  return null;
}

function enrichContext(text, context) {
  const location = detectLocation(text);
  if (location) context.location = location;

  const guests = extractGuestCount(text);
  if (guests) context.guestCount = guests;

  const date = parseTravelDate(text);
  if (date) {
    context.travelDate = date.value;
    context.travelDateRaw = date.raw;
  }

  const hotel = extractHotel(text);
  if (hotel) context.hotel = hotel;

  if (includesAny(text, [
    "trẻ em", "em bé", "con tôi", "child", "children",
    "ребенок", "ребёнок", "дети", "с детьми",
  ])) {
    context.children = true;
  }
}

/* =========================================================
   INTENT DETECTION — MULTILINGUAL
========================================================= */

const INTENTS = [
  { id: "phuquoc", words: ["phú quốc", "phu quoc", "phuquoc", "фукуок", "hon thom", "hòn thơm", "хон тхом", "vinwonders", "safari", "sunset town", "гранд ворлд", "grand world"] },
  { id: "cruise", words: ["cruise", "shore excursion", "cruise port", "chan may", "chân mây", "phu my", "phú mỹ", "phuoc an", "phước an", "tien sa", "tiên sa", "круиз", "фу ми", "чан май"] },
  { id: "policy", words: ["deposit", "cancellation", "refund", "payment", "đặt cọc", "hoàn tiền", "hủy tour", "thanh toán", "предоплата", "отмена", "возврат", "оплата"] },
  {
    id: "bana",
    words: [
      "bà nà", "ba na", "bana", "golden bridge", "cầu vàng",
      "бана", "золотой мост", "канатная дорога",
    ],
  },
  {
    id: "cham",
    words: [
      "cù lao chàm", "cu lao cham", "cham island", "snorkeling",
      "lặn ngắm san hô", "чам", "чамские острова", "снорклинг",
    ],
  },
  {
    id: "hoian",
    words: [
      "hội an", "hoi an", "phố cổ", "rừng dừa", "thuyền thúng",
      "хойан", "старый город", "кокосовый лес", "лодка корзина",
    ],
  },
  {
    id: "hue",
    words: [
      "huế", "hue", "đại nội", "kinh thành",
      "хуэ", "хюэ", "цитадель", "императорский город",
    ],
  },
  {
    id: "airport",
    words: [
      "sân bay", "đón sân bay", "airport", "airport transfer",
      "аэропорт", "трансфер",
    ],
  },
  {
    id: "visa",
    words: [
      "visa", "evisa", "e-visa", "thị thực",
      "виза", "электронная виза",
    ],
  },

  {
    id: "combo",
    words: [
      "combo", "com bo", "package", "multi day",
      "nhiều ngày", "gói tour", "комбо", "пакетный тур"
    ],
  },
  {
    id: "price",
    words: [
      "giá", "giá sao", "bao nhiêu", "chi phí",
      "price", "how much", "cost",
      "цена", "сколько стоит", "стоимость",
    ],
  },
  {
    id: "booking",
    words: [
      "đặt tour", "đặt vé", "đặt ngay", "muốn đặt",
      "book", "booking", "reserve", "want to book",
      "забронировать", "заказать", "хочу заказать",
    ],
  },
  {
    id: "children",
    words: [
      "trẻ em", "em bé", "con nhỏ",
      "child", "children", "baby",
      "ребенок", "ребёнок", "дети", "малыш",
    ],
  },
  {
    id: "elderly",
    words: [
      "người lớn tuổi", "khó đi lại", "xe lăn", "đột quỵ",
      "elderly", "wheelchair", "limited mobility", "stroke",
      "пожилой", "пожилые", "коляска", "плохо ходит", "инсульт",
    ],
  },
  {
    id: "weather",
    words: [
      "thời tiết", "mưa", "biển động", "sóng",
      "weather", "rain", "rough sea", "waves",
      "погода", "дождь", "шторм", "волны",
    ],
  },
  {
    id: "food",
    words: [
      "ăn gì", "nhà hàng", "đồ ăn", "hải sản",
      "food", "restaurant", "seafood",
      "еда", "ресторан", "морепродукты",
    ],
  },
  {
    id: "sim",
    words: [
      "sim", "esim", "internet", "4g", "5g",
      "сим", "интернет", "связь",
    ],
  },
  {
    id: "medicine",
    words: [
      "nhà thuốc", "thuốc", "bệnh viện", "bị đau", "bị sốt",
      "pharmacy", "medicine", "hospital", "fever", "pain",
      "аптека", "лекарство", "больница", "температура", "болит",
    ],
  },
  {
    id: "tour",
    words: [
      "tour", "chuyến đi", "lịch trình", "tham quan",
      "trip", "itinerary", "excursion",
      "тур", "поездка", "маршрут", "экскурсия",
    ],
  },
];

function isGreeting(text) {
  const greetings = [
    "hi", "hello", "hey", "good morning", "good afternoon", "good evening",
    "xin chào", "chào", "chào bạn",
    "привет", "здравствуйте", "добрый день", "доброе утро", "добрый вечер"
  ];

  return greetings.includes(text);
}

function detectIntent(text) {
  let best = null;

  for (const intent of INTENTS) {
    let score = 0;

    for (const word of intent.words) {
      if (text.includes(word)) {
        score += word.includes(" ") ? 3 : 1;
      }
    }

    if (score > 0 && (!best || score > best.score)) {
      best = { id: intent.id, score };
    }
  }

  return best?.id || null;
}

function topicForPrice(context) {
  if (["phuquoc", "cruise"].includes(context.activeTopic)) return context.activeTopic;
  if (PRICE_BOOK[context.activeTopic]) return context.activeTopic;
  if (PRICE_BOOK[context.lastIntent]) return context.lastIntent;
  if (PRICE_BOOK[context.preferredTour]) return context.preferredTour;
  return null;
}

/* =========================================================
   GROUP REPLY CONTROL
========================================================= */

function wasReplyToDao(message) {
  return message.reply_to_message?.from?.username === BOT_USERNAME;
}

function isQuestion(text) {
  return (
    text.includes("?") ||
    includesAny(text, [
      "giá", "bao nhiêu", "ở đâu", "được không", "thế nào",
      "how", "where", "can", "should", "price",
      "как", "где", "можно", "стоит", "сколько",
    ])
  );
}

function shouldReply(message, text, intent, context) {
  if (message.chat?.type === "private") return true;

  const called = includesAny(text, [
    "đào", "dao", "дао", `@${BOT_USERNAME}`,
  ]);

  if (called || wasReplyToDao(message)) return true;

  if (context.pendingQuestion && isConversationOpen(context)) {
    return true;
  }

  return false;
}

/* =========================================================
   BUTTONS
========================================================= */

function buttons(lang, context = null) {
  const labels = {
    vi: ["Mở ứng dụng GoVietStay", "Liên hệ GoVietStay qua WhatsApp"],
    en: ["Open GoVietStay app", "Contact GoVietStay on WhatsApp"],
    ru: ["Открыть приложение GoVietStay", "Связаться в WhatsApp"],
  };

  return {
    inline_keyboard: [
      [{
        text: labels[lang][0],
        web_app: { url: MINI_APP_URL },
      }],
      [{
        text: labels[lang][1],
        url: context ? buildWhatsAppUrl(context, lang) : WHATSAPP_URL,
      }],
    ],
  };
}

/* =========================================================
   ANSWER BUILDERS
========================================================= */

function answer(text, question = null, data = {}, showButtons = false) {
  return { text, question, data, showButtons };
}

function priceAnswer(topic, lang) {
  if (["phuquoc", "cruise"].includes(topic)) return answer({vi:"Giá phụ thuộc ngày đi, số khách và dịch vụ. Đội ngũ GoVietStay cần xác nhận trước khi báo giá.", en:"Price depends on travel date, group size and service. Our team must confirm it before quoting.", ru:"Цена зависит от даты, числа гостей и услуги. Команда GoVietStay уточнит стоимость."}[lang] + "\n\n" + T.askDate[lang], "travel_date", {topic, bookingFlow:true}, true);
  const item = PRICE_BOOK[topic];

  if (!item) {
    return answer({
      vi: "Bạn đang hỏi giá dịch vụ nào: Bà Nà, Cù Lao Chàm, Hội An, đón sân bay hay visa?",
      en: "Which service price do you mean: Ba Na, Cham Island, Hoi An, airport transfer, or visa?",
      ru: "Какую цену вы хотите узнать: Бана Хиллс, Чамские острова, Хойан, трансфер или визу?",
    }[lang], "price_topic");
  }

  return answer(
    `${item.notes[lang]}

${{
  vi: "Để xác nhận giá và tình trạng dịch vụ, bạn đi bao nhiêu người?",
  en: "To help confirm price and availability, how many people are traveling?",
  ru: "Чтобы уточнить цену и наличие мест, сколько человек будет?",
}[lang]}`,
    "guest_count",
    { topic, pricingFlow: true },
    true
  );
}

function topicAnswer(topic, context, lang) {
  setTopic(context, topic);

  if (topic === "phuquoc" || topic === "cruise") {
    const notes = topic === "phuquoc" ? {
      vi: "Phú Quốc có Bắc đảo (Safari, VinWonders, Grand World) và Nam đảo (Hòn Thơm, Sunset Town, tour đảo). Khách có thể tự khám phá với xe và vé; gia đình có trẻ em có thể chọn tour riêng. Giá và tình trạng phòng, vé, tour cần xác nhận theo ngày. Xem: https://www.govietstay.com/ru/phu-quoc",
      en: "Phu Quoc offers northern attractions (Safari, VinWonders, Grand World) and southern attractions (Hon Thom cable car, Sunset Town, island tours). Independent travelers can arrange transport and tickets; families may prefer a private tour. Prices and availability require confirmation for your date. Guide: https://www.govietstay.com/ru/phu-quoc",
      ru: "На Фукуоке можно посетить север (Safari, VinWonders, Grand World) и юг острова (канатная дорога Хон Тхом, Sunset Town, морские экскурсии). Можно путешествовать самостоятельно с трансфером и билетами; семьям с детьми подойдёт индивидуальная экскурсия. Цены и наличие мест уточняются на дату. Гид: https://www.govietstay.com/ru/phu-quoc"
    } : {
      vi: "GoVietStay hỗ trợ khách tàu biển tại Chân Mây, Tiên Sa, Phú Mỹ, Phước An và Hạ Long. Cần xác nhận tên tàu, ngày cập cảng, cảng, giờ lên tàu lại và số khách trước khi báo giá. Không cam kết điểm đón hoặc giờ về khi chưa kiểm tra.",
      en: "GoVietStay supports cruise travelers at Chan May, Tien Sa, Phu My, Phuoc An and Ha Long. Please provide your ship, port, arrival date, all-aboard time and party size. Pickup and return timing must be confirmed before booking.",
      ru: "GoVietStay помогает круизным туристам в портах Чан Май, Тьен Са, Фуми, Фыок Ан и Халонг. Укажите название лайнера, порт, дату захода, время возвращения на борт и число гостей. Место встречи и время возвращения подтверждаются до бронирования."
    };
    return answer(notes[lang] + "\n\n" + T.askDate[lang], "travel_date", { topic, bookingFlow: true }, true);
  }
  if (topic === "bana") {
    return answer({
      vi: `Bà Nà Hills phù hợp để tham quan Cầu Vàng, đi cáp treo và tận hưởng không khí trên núi 🌉

${PRICE_BOOK.bana.notes.vi}

Bạn đi bao nhiêu người?`,
      en: `Ba Na Hills is worth visiting for the Golden Bridge, cable car, and mountain atmosphere 🌉

${PRICE_BOOK.bana.notes.en}

How many people are traveling?`,
      ru: `Бана Хиллс стоит посетить ради Золотого моста, канатной дороги и горной атмосферы 🌉

${PRICE_BOOK.bana.notes.ru}

Сколько человек у вас?`,
    }[lang], "guest_count", { topic: "bana" });
  }

  if (topic === "cham") {
    return answer({
      vi: `Cù Lao Chàm phù hợp cho trải nghiệm ca nô, đảo và lặn ngắm san hô 🏝

${PRICE_BOOK.cham.notes.vi}

Bạn đi cùng trẻ em hay chỉ có người lớn?`,
      en: `Cham Island is a good choice for a speedboat trip, island experience, and snorkeling 🏝

${PRICE_BOOK.cham.notes.en}

Are you traveling with children or adults only?`,
      ru: `Чамские острова подходят для поездки на скоростном катере, отдыха на острове и снорклинга 🏝

${PRICE_BOOK.cham.notes.ru}

Вы путешествуете с детьми или только со взрослыми?`,
    }[lang], "travel_party", { topic: "cham" });
  }

  if (topic === "hoian") {
    return answer({
      vi: `Hội An đẹp nhất từ chiều đến tối, khi phố cổ lên đèn 🏮

${PRICE_BOOK.hoian.notes.vi}

Bạn muốn đi riêng phố cổ hay kết hợp Rừng dừa?`,
      en: `Hoi An is especially beautiful from late afternoon into the evening, when the lanterns light up 🏮

${PRICE_BOOK.hoian.notes.en}

Would you like the Ancient Town only, or combine it with Coconut Forest?`,
      ru: `Хойан особенно красив с позднего дня до вечера, когда зажигаются фонари 🏮

${PRICE_BOOK.hoian.notes.ru}

Вы хотите только Старый город или Хойан вместе с кокосовым лесом?`,
    }[lang], "hoian_style", { topic: "hoian" });
  }

  if (topic === "hue") {
    return answer({
      vi: "Huế phù hợp với lịch trình cả ngày, thiên về lịch sử, văn hóa và kiến trúc cung đình 🏯\n\nBạn đi bao nhiêu người và dự định đi ngày nào?",
      en: "Hue is best planned as a full-day trip focused on history, culture, and imperial architecture 🏯\n\nHow many people are traveling, and what date are you considering?",
      ru: "Хюэ лучше планировать на целый день: история, культура и императорская архитектура 🏯\n\nСколько человек будет и на какую дату вы планируете поездку?",
    }[lang], "tour_details", { topic: "hue" });
  }

  if (topic === "airport") {
    context.serviceType = "airport";
    return answer({
      vi: `${PRICE_BOOK.airport.notes.vi}\n\nBạn cần đi Đà Nẵng hay Hội An?`,
      en: `${PRICE_BOOK.airport.notes.en}\n\nDo you need to go to Da Nang or Hoi An?`,
      ru: `${PRICE_BOOK.airport.notes.ru}\n\nВам нужно ехать в Дананг или Хойан?`,
    }[lang], "location", { topic: "airport" });
  }

  if (topic === "visa") {
    context.serviceType = "visa";
    return answer({
      vi: `${PRICE_BOOK.visa.notes.vi}\n\nBạn mang quốc tịch nào và dự định nhập cảnh ngày nào?`,
      en: `${PRICE_BOOK.visa.notes.en}\n\nWhat is your nationality, and when do you plan to enter Vietnam?`,
      ru: `${PRICE_BOOK.visa.notes.ru}\n\nКакое у вас гражданство и когда вы планируете въезд во Вьетнам?`,
    }[lang], "visa_details", { topic: "visa" });
  }

  return null;
}

function generalIntentAnswer(intent, context, lang) {
  if (intent === "policy") return answer({
    vi: "Thông thường GoVietStay yêu cầu cọc 30% sau khi xác nhận giá và tình trạng dịch vụ. Điều kiện hủy, hoàn tiền và phương thức thanh toán phụ thuộc dịch vụ và xác nhận đặt chỗ. Không chuyển tiền khi chưa có xác nhận chính thức.",
    en: "GoVietStay normally requests a 30% deposit after price and availability are confirmed. Cancellation, refund and payment terms depend on the service and booking confirmation. Please do not pay before official confirmation.",
    ru: "Обычно GoVietStay принимает предоплату 30% после подтверждения цены и наличия мест. Условия оплаты, отмены и возврата зависят от услуги и подтверждения бронирования. Не оплачивайте без официального подтверждения."
  }[lang], null, {}, true);
  if (intent === "combo") {
    if (context.activeCombo) {
      return comboPriceAnswer(context.activeCombo, lang, context.guestCount);
    }

    return comboRecommendationAnswer(lang);
  }

  if (["bana", "cham", "hoian", "hue", "airport", "visa", "phuquoc", "cruise"].includes(intent)) {
    return topicAnswer(intent, context, lang);
  }

  if (intent === "price") {
    if (context.activeCombo) {
      return comboPriceAnswer(context.activeCombo, lang, context.guestCount);
    }

    return priceAnswer(topicForPrice(context), lang);
  }

  if (intent === "booking") {
    context.bookingIntent += 4;

    if (!context.activeTopic) {
      return answer({
        vi: "Bạn muốn đặt dịch vụ nào: Bà Nà, Cù Lao Chàm, Hội An, Huế, đón sân bay hay visa?",
        en: "Which service would you like to book: Ba Na, Cham Island, Hoi An, Hue, airport transfer, or visa?",
        ru: "Какую услугу вы хотите забронировать: Бана Хиллс, Чамские острова, Хойан, Хюэ, трансфер или визу?",
      }[lang], "booking_topic");
    }

    if (!context.travelDate) {
      return answer(T.askDate[lang], "travel_date", {
        topic: context.activeTopic,
        bookingFlow: true,
      });
    }

    if (!context.guestCount) {
      return answer(T.askGuests[lang], "guest_count", {
        topic: context.activeTopic,
        bookingFlow: true,
      });
    }

    return buildLeadAnswer(context, lang);
  }

  if (intent === "children") {
    context.children = true;
    return answer(T.askChildAges[lang], "child_ages", {
      topic: context.activeTopic || "general",
    });
  }

  if (intent === "elderly") {
    context.mobility = "unknown";
    return answer({
      vi: "Với người lớn tuổi hoặc hạn chế vận động, lịch trình nên ít điểm, đi chậm và có xe ở gần 🌿\n\nNgười đó có thể tự lên xuống xe không?",
      en: "For elderly travelers or limited mobility, the itinerary should be slower, with fewer stops and the vehicle nearby 🌿\n\nCan the person get in and out of a car independently?",
      ru: "Для пожилого человека или при ограниченной подвижности маршрут должен быть спокойным, с небольшим количеством остановок и машиной рядом 🌿\n\nЧеловек может самостоятельно садиться в автомобиль и выходить из него?",
    }[lang], "mobility_car");
  }

  if (intent === "weather") {
    return answer({
      vi: "Với tour biển, không chỉ mưa mà tình trạng sóng, gió và quyết định của cảng cũng rất quan trọng 🌿\n\nBạn hỏi thời tiết cho ngày nào?",
      en: "For sea trips, rain is not the only factor. Waves, wind, and port approval are also important 🌿\n\nWhich date are you asking about?",
      ru: "Для морских поездок важен не только дождь. Нужно учитывать волны, ветер и решение порта 🌿\n\nО какой дате вы спрашиваете?",
    }[lang], "travel_date", {
      topic: context.activeTopic || "weather",
    });
  }

  if (intent === "food") {
    return answer({
      vi: "Bạn muốn món địa phương, hải sản hay một nhà hàng yên tĩnh cho gia đình? 🍜",
      en: "Would you prefer local food, seafood, or a quiet family restaurant? 🍜",
      ru: "Вы хотите местную кухню, морепродукты или спокойный семейный ресторан? 🍜",
    }[lang], "food_type");
  }

  if (intent === "sim") {
    return answer({
      vi: "SIM hoặc eSIM rất hữu ích để dùng bản đồ, Telegram và WhatsApp 📶\n\nBạn đang dùng điện thoại model nào?",
      en: "A SIM or eSIM is useful for maps, Telegram, and WhatsApp 📶\n\nWhat phone model are you using?",
      ru: "SIM или eSIM удобна для карт, Telegram и WhatsApp 📶\n\nКакая у вас модель телефона?",
    }[lang], "phone_model");
  }

  if (intent === "medicine") {
    return answer({
      vi: "Nếu tình trạng nghiêm trọng hoặc xấu đi nhanh, bạn nên liên hệ cơ sở y tế ngay. Tôi không chẩn đoán bệnh qua tin nhắn.\n\nBạn đang ở khu vực hoặc khách sạn nào?",
      en: "If the condition is serious or getting worse quickly, seek medical help immediately. I cannot diagnose through chat.\n\nWhich area or hotel are you in?",
      ru: "Если состояние серьёзное или быстро ухудшается, нужно сразу обратиться за медицинской помощью. Я не ставлю диагноз по переписке.\n\nВ каком районе или отеле вы находитесь?",
    }[lang], "hotel_or_area");
  }

  if (intent === "tour") {
    context.bookingIntent += 1;
    return answer({
      vi: "Tôi sẽ giúp chọn lịch trình phù hợp thay vì ép bạn vào một tour có sẵn 🌿\n\nBạn quan tâm biển, thiên nhiên, lịch sử hay trải nghiệm địa phương?",
      en: "I’ll help choose an itinerary that fits you rather than forcing a fixed tour 🌿\n\nAre you most interested in the sea, nature, history, or local experiences?",
      ru: "Я помогу подобрать маршрут под вас, а не просто предложить готовый тур 🌿\n\nЧто вам интереснее: море, природа, история или местная жизнь?",
    }[lang], "tour_interest");
  }

  return null;
}

/* =========================================================
   PENDING FLOW
========================================================= */

function yesNo(text, lang) {
  const yes = {
    vi: ["có", "được", "ừ", "đúng", "ok"],
    en: ["yes", "can", "ok", "sure"],
    ru: ["да", "может", "ага", "конечно"],
  };

  const no = {
    vi: ["không", "không thể"],
    en: ["no", "cannot", "can't"],
    ru: ["нет", "не может"],
  };

  if (yes[lang].some((w) => text === w || text.startsWith(`${w} `))) {
    return true;
  }

  if (no[lang].some((w) => text === w || text.startsWith(`${w} `))) {
    return false;
  }

  return null;
}

function handlePending(text, context, lang) {
  const q = context.pendingQuestion;
  const data = context.pendingData || {};

  if (!q) return null;

  if (q === "guest_count") {
    let count = extractGuestCount(text);
    const nums = extractNumbers(text);

    if (!count && nums.length === 1 && nums[0] >= 1 && nums[0] <= 50) {
      count = nums[0];
    }

    if (!count) {
      return answer(T.askGuests[lang], "guest_count", data);
    }

    context.guestCount = count;

    if (data.comboPricingFlow && data.comboId) {
      context.activeCombo = data.comboId;
      return comboPriceAnswer(data.comboId, lang, count);
    }

    if (data.bookingFlow) {
      if (!context.travelDate) {
        return answer(T.askDate[lang], "travel_date", {
          ...data,
          bookingFlow: true,
        });
      }

      return buildLeadAnswer(context, lang);
    }

    if (data.pricingFlow || data.topic) {
      if (!context.travelDate) {
        return answer(T.askDate[lang], "travel_date", {
          ...data,
          bookingFlow: true,
        });
      }

      return buildLeadAnswer(context, lang);
    }

    return answer({
      vi: `Đã rõ: ${count} người 🌿 Bạn dự định đi ngày nào?`,
      en: `Got it: ${count} people 🌿 What date are you planning?`,
      ru: `Поняла: ${count} человек 🌿 На какую дату вы планируете поездку?`,
    }[lang], "travel_date", data);
  }

  if (q === "travel_date") {
    const date = parseTravelDate(text);

    if (!date) {
      return answer({
        vi: "Bạn gửi ngày theo dạng: ngày mai, 18/07 hoặc 18.07.2026 nhé.",
        en: "Please send the date as tomorrow, 18/07, or 18.07.2026.",
        ru: "Напишите дату, например: завтра, 18/07 или 18.07.2026.",
      }[lang], "travel_date", data);
    }

    context.travelDate = date.value;
    context.travelDateRaw = date.raw;

    if (!context.guestCount && data.bookingFlow) {
      return answer(T.askGuests[lang], "guest_count", data);
    }

    if (context.guestCount) {
      return buildLeadAnswer(context, lang);
    }

    return answer(T.askGuests[lang], "guest_count", data);
  }

  if (q === "travel_party") {
    const hasChildren = includesAny(text, [
      "trẻ em", "em bé", "children", "child",
      "дети", "ребенок", "ребёнок",
    ]);

    if (hasChildren) {
      context.children = true;
      return answer(T.askChildAges[lang], "child_ages", data);
    }

    return answer(T.askGuests[lang], "guest_count", data);
  }

  if (q === "child_ages") {
    const ages = extractAges(text);

    if (!ages.length) {
      return answer(T.askChildAges[lang], "child_ages", data);
    }

    context.children = true;
    context.childAges = ages;

    const youngest = Math.min(...ages);

    return answer({
      vi: `Đã rõ, các bé ${ages.join(" và ")} tuổi 🌿${
        data.topic === "cham" && youngest <= 5
          ? " Với bé nhỏ, cần đặc biệt kiểm tra tình trạng biển vì ca nô có thể gây mệt."
          : ""
      }\n\nBạn dự định đi ngày nào?`,
      en: `Got it, the children are ${ages.join(" and ")} years old 🌿${
        data.topic === "cham" && youngest <= 5
          ? " With a young child, sea conditions are especially important because the speedboat can be tiring."
          : ""
      }\n\nWhat date are you planning?`,
      ru: `Поняла, детям ${ages.join(" и ")} лет 🌿${
        data.topic === "cham" && youngest <= 5
          ? " С маленьким ребёнком особенно важно проверить состояние моря, потому что скоростной катер может быть утомительным."
          : ""
      }\n\nНа какую дату вы планируете поездку?`,
    }[lang], "travel_date", {
      ...data,
      bookingFlow: true,
    });
  }

  if (q === "location") {
    const location = detectLocation(text);

    if (!location) {
      return answer(T.askLocation[lang], "location", data);
    }

    context.location = location;

    if (data.topic === "airport") {
      return answer(T.askDate[lang], "travel_date", {
        ...data,
        bookingFlow: true,
      });
    }

    return answer({
      vi: `Đã rõ, bạn ở ${locationName(location, lang)} 🌿 Bạn dự định đi ngày nào?`,
      en: `Got it, you are staying in ${locationName(location, lang)} 🌿 What date are you planning?`,
      ru: `Поняла, вы живёте в ${locationName(location, lang)} 🌿 На какую дату вы планируете поездку?`,
    }[lang], "travel_date", data);
  }

  if (q === "mobility_car") {
    const result = yesNo(text, lang);

    if (result === null) {
      return answer({
        vi: "Bạn chỉ cần trả lời: có hoặc không.",
        en: "Please answer simply: yes or no.",
        ru: "Можно ответить просто: да или нет.",
      }[lang], "mobility_car", data);
    }

    context.mobility = result ? "independent" : "needs_assistance";

    return answer({
      vi: result
        ? "Tốt, vậy có thể thiết kế lịch trình chậm, xe ở gần và thời gian nghỉ hợp lý 🌿 Bạn muốn đi đâu?"
        : "Vậy cần thiết kế rất kỹ việc lên xuống xe, khoảng cách đi bộ và cầu thang 🌿 Bạn muốn đi đâu?",
      en: result
        ? "Good. We can design a slower itinerary with the vehicle nearby and enough rest time 🌿 Where would you like to go?"
        : "Then we need to carefully plan vehicle access, walking distance, and stairs 🌿 Where would you like to go?",
      ru: result
        ? "Хорошо. Можно сделать спокойный маршрут с машиной рядом и достаточным временем для отдыха 🌿 Куда вы хотите поехать?"
        : "Тогда нужно особенно внимательно учитывать посадку в машину, расстояние пешком и лестницы 🌿 Куда вы хотите поехать?",
    }[lang]);
  }

  if (q === "price_topic" || q === "booking_topic") {
    const intent = detectIntent(text);

    if (["bana", "cham", "hoian", "hue", "airport", "visa", "phuquoc", "cruise"].includes(intent)) {
      setTopic(context, intent);

      return q === "price_topic"
        ? priceAnswer(intent, lang)
        : generalIntentAnswer("booking", context, lang);
    }

    return answer({
      vi: "Bạn chọn một dịch vụ: Bà Nà, Cù Lao Chàm, Hội An, Huế, đón sân bay hoặc visa.",
      en: "Please choose one: Ba Na, Cham Island, Hoi An, Hue, airport transfer, or visa.",
      ru: "Выберите услугу: Бана Хиллс, Чамские острова, Хойан, Хюэ, трансфер или виза.",
    }[lang], q, data);
  }

  if (q === "hoian_style") {
    if (includesAny(text, ["rừng dừa", "coconut", "кокос"])) {
      return answer(T.askGuests[lang], "guest_count", {
        topic: "hoian",
        pricingFlow: true,
      });
    }

    return answer(T.askDate[lang], "travel_date", {
      topic: "hoian",
      bookingFlow: true,
    });
  }

  if (q === "tour_details") {
    enrichContext(text, context);

    if (!context.guestCount) {
      return answer(T.askGuests[lang], "guest_count", {
        ...data,
        bookingFlow: true,
      });
    }

    if (!context.travelDate) {
      return answer(T.askDate[lang], "travel_date", {
        ...data,
        bookingFlow: true,
      });
    }

    return buildLeadAnswer(context, lang);
  }

  if (q === "combo_profile") {
    return answer({
      vi: "Cảm ơn bạn 🌿 Hãy chọn Combo 1, 2, 3 hoặc 4. Bạn cũng có thể nói sở thích như: biển, văn hóa, gia đình hoặc người lớn tuổi.",
      en: "Thank you 🌿 Please choose Combo 1, 2, 3, or 4. You can also tell me your preference: sea, culture, family, or seniors.",
      ru: "Спасибо 🌿 Выберите Комбо 1, 2, 3 или 4. Можно также указать предпочтения: море, культура, семья или пожилые гости."
    }[lang]);
  }

  if (["visa_details", "food_type", "phone_model", "hotel_or_area", "tour_interest"].includes(q)) {
    return answer({
      vi: "Cảm ơn bạn, tôi đã ghi nhận 🌿 Bạn có thể gửi thêm ngày đi, số người hoặc khu vực đang ở để tôi tư vấn chính xác hơn.",
      en: "Thank you, I’ve noted that 🌿 You can also send your date, group size, or current area so I can advise more accurately.",
      ru: "Спасибо, я записала 🌿 Можно также указать дату, количество человек и район проживания, чтобы совет был точнее.",
    }[lang]);
  }

  return null;
}

/* =========================================================
   LEAD ENGINE
========================================================= */

function calculateLeadScore(context, intent) {
  let score = context.bookingIntent || 0;

  if (context.activeTopic) score += 1;
  if (context.travelDate) score += 2;
  if (context.guestCount) score += 2;
  if (context.location) score += 1;
  if (context.hotel) score += 1;
  if (context.children) score += 1;

  if (intent === "price") score += 2;
  if (intent === "booking") score += 4;

  context.leadScore = score;
  context.leadStage =
    score >= 7 ? "hot" :
    score >= 4 ? "warm" :
    "cold";
}

function localizedTopic(topic, lang) {
  const names = {
    bana: { vi: "Bà Nà Hills", en: "Ba Na Hills", ru: "Бана Хиллс" },
    cham: { vi: "Cù Lao Chàm", en: "Cham Island", ru: "Чамские острова" },
    hoian: { vi: "Hội An", en: "Hoi An", ru: "Хойан" },
    hue: { vi: "Huế", en: "Hue", ru: "Хюэ" },
    phuquoc: { vi: "Phú Quốc", en: "Phu Quoc", ru: "Фукуок" },
    airport: { vi: "Đón sân bay", en: "Airport transfer", ru: "Трансфер" },
    visa: { vi: "Visa", en: "Visa", ru: "Виза" },
    phuquoc: { vi: "Phú Quốc", en: "Phu Quoc", ru: "Фукуок" },
    cruise: { vi: "Khách tàu biển", en: "Cruise shore excursions", ru: "Круизные экскурсии" },
  };

  return names[topic]?.[lang] || topic || "GoVietStay";
}

function buildLeadAnswer(context, lang) {
  context.handoffOffered = true;
  context.bookingIntent += 2;

  const lines = {
    vi: [
      "🌿 Tôi đã tổng hợp yêu cầu của bạn:",
      `• Dịch vụ: ${localizedTopic(context.activeTopic, lang)}`,
      context.travelDate ? `• Ngày: ${context.travelDate}` : null,
      context.guestCount ? `• Số khách: ${context.guestCount}` : null,
      context.location ? `• Khu vực: ${locationName(context.location, lang)}` : null,
      context.hotel ? `• Khách sạn: ${context.hotel}` : null,
      context.childAges.length ? `• Trẻ em: ${context.childAges.join(", ")} tuổi` : null,
      "",
      T.hotLead.vi,
    ],
    en: [
      "🌿 I’ve summarized your request:",
      `• Service: ${localizedTopic(context.activeTopic, lang)}`,
      context.travelDate ? `• Date: ${context.travelDate}` : null,
      context.guestCount ? `• Guests: ${context.guestCount}` : null,
      context.location ? `• Area: ${locationName(context.location, lang)}` : null,
      context.hotel ? `• Hotel: ${context.hotel}` : null,
      context.childAges.length ? `• Children: ${context.childAges.join(", ")} years old` : null,
      "",
      T.hotLead.en,
    ],
    ru: [
      "🌿 Я собрала ваш запрос:",
      `• Услуга: ${localizedTopic(context.activeTopic, lang)}`,
      context.travelDate ? `• Дата: ${context.travelDate}` : null,
      context.guestCount ? `• Гостей: ${context.guestCount}` : null,
      context.location ? `• Район: ${locationName(context.location, lang)}` : null,
      context.hotel ? `• Отель: ${context.hotel}` : null,
      context.childAges.length ? `• Дети: ${context.childAges.join(", ")} лет` : null,
      "",
      T.hotLead.ru,
    ],
  };

  return answer(
    lines[lang].filter(Boolean).join("\n"),
    null,
    {},
    true
  );
}

/* =========================================================
   CONTEXT MANAGEMENT
========================================================= */

function applyAnswer(context, result) {
  if (result.question) {
    setPending(context, result.question, result.data || {});
  } else {
    clearPending(context);
    openConversation(context);
  }
}

function shouldInterruptPending(intent, text, context) {
  if (!context.pendingQuestion || !intent) return false;

  if (["price", "booking", "medicine"].includes(intent)) return true;

  const oldTopic = context.pendingData?.topic || context.activeTopic;

  if (
    ["bana", "cham", "hoian", "hue", "airport", "visa", "phuquoc", "cruise"].includes(intent) &&
    intent !== oldTopic
  ) {
    return true;
  }

  return false;
}

function fallback(context, lang) {
  if (context.activeTopic) {
    return answer({
      vi: `Chúng ta đang nói về ${localizedTopic(context.activeTopic, lang)} 🌿 Bạn nói rõ hơn một câu nhé.`,
      en: `We were discussing ${localizedTopic(context.activeTopic, lang)} 🌿 Please explain in one short sentence.`,
      ru: `Мы говорили про ${localizedTopic(context.activeTopic, lang)} 🌿 Напишите чуть подробнее одним предложением.`,
    }[lang]);
  }

  return answer(T.notUnderstood[lang]);
}

/* =========================================================
   WEBHOOK
========================================================= */

export default async function handler(req, res) {
  if (req.method === "GET") {
    return res.status(200).json({
      ok: true,
      bot: "GoVietStay Assistant V8",
      brand: "GoVietStay",
      languages: ["vi", "en", "ru"],
      language_detection: true,
      price_book: true,
      combo_book: true,
      combos: 4,
      memory_hours: 6,
      ai_api_cost: 0,
      widget_command: "/bana",
      knowledge_records: KNOWLEDGE_RECORDS.length,
      knowledge_engine: "approved_concept_retrieval_v1",
      natural_language_engine: "deterministic_multilingual_v1",
      memory_storage: "volatile",
    });
  }

  if (req.method !== "POST") {
    return res.status(405).json({
      ok: false,
      error: "Method not allowed",
    });
  }

  try {
    if (WEBHOOK_SECRET && req.headers?.["x-telegram-bot-api-secret-token"] !== WEBHOOK_SECRET) return res.status(403).json({ok:false,error:"Forbidden"});
    const update = req.body || {};
    const message = update.message;

    if (!message || message.from?.is_bot) {
      return res.status(200).json({ ok: true });
    }

    const chatId = message.chat.id;
    const rawText = message.text || "";
    if (message.chat?.type !== "private" && !rawText.toLowerCase().includes(`@${BOT_USERNAME}`) && !wasReplyToDao(message)) return res.status(200).json({ok:true,action:"group_silent"});

    if (!rawText) {
      return res.status(200).json({ ok: true });
    }

    const source = rawText.match(/^\/start(?:@govietstay_travel_bot)?\s+([A-Za-z0-9_-]{1,64})\s*$/i)?.[1];
    const text = normalize(source ? "/start" : rawText);
    const firstName = message.from?.first_name || "friend";
    const context = getContext(message);
    if (source) context.source = source;

    const sourceLang = source?.match(/^(ru|en|vi)(?:_|$)/)?.[1];
    const lang = sourceLang || detectLanguage(
      rawText,
      context,
      message.from?.language_code
    );

    const safety = text === "/sos" ? "directory" : safetyKind(rawText);
    if (safety && message.chat?.type === "private") {
      const urgent = safetyReply(safety,lang);
      await sendMessage(chatId,urgent.text,{reply_to_message_id:message.message_id,allow_sending_without_reply:true});
      return res.status(200).json({ok:true,action:"safety_directory",language:lang});
    }

    if (message.chat?.type === "private" && isRubPaymentQuestion(rawText)) {
      const guidance = paymentGuidance(lang);
      await sendMessage(chatId,guidance.text,{reply_to_message_id:message.message_id,allow_sending_without_reply:true});
      return res.status(200).json({ok:true,action:"admin_rub_payment_guidance",language:lang});
    }

    const fxRequest = parseFxQuestion(rawText);
    if (message.chat?.type === "private" && fxRequest) {
      const rate = await getReferenceRate();
      await sendMessage(chatId,formatFxReply(fxRequest,rate,lang),{reply_to_message_id:message.message_id,allow_sending_without_reply:true});
      return res.status(200).json({ok:true,action:rate?"fx_reference":"fx_unavailable",language:lang});
    }

    const explicitLanguageSwitch = detectExplicitLanguageSwitch(rawText);
    const nlu = understand(rawText,{language:lang});
    context.language = lang;
    const previousDate = context.travelDate;
    const previousDateRaw = context.travelDateRaw;
    enrichContext(text, context);
    if (message.chat?.type === "private" && !text.startsWith("/")) {
      if (nlu.destinations.length === 1) context.location = nlu.destinations[0];
      if (nlu.party.total !== null) context.guestCount = nlu.party.total;
      if (nlu.party.adults !== null) context.adultCount = nlu.party.adults;
      if (nlu.party.children !== null) {
        context.childCount = nlu.party.children;
        context.children = nlu.party.children > 0;
        if (!context.children) context.childAges = [];
      }
      if (nlu.party.childAges.length) { context.children = true; context.childAges = nlu.party.childAges; }
      if (nlu.travelStyle) context.travelStyle = nlu.travelStyle;
      if (nlu.dateRole === "arrival") {
        context.arrivalDate = nlu.date;
        context.travelDate = previousDate;
        context.travelDateRaw = previousDateRaw;
      } else if (nlu.dateRole === "range") {
        context.travelDate = previousDate;
        context.travelDateRaw = previousDateRaw;
      } else if (nlu.date && nlu.date >= new Date(Date.now()+7*3600000).toISOString().slice(0,10)) {
        context.travelDate = nlu.date;
        context.travelDateRaw = nlu.date;
      } else {
        context.travelDate = previousDate;
        context.travelDateRaw = previousDateRaw;
      }
    }

    const dayCount = rawText.match(/(?<!\d)(\d{1,2})\s*(?:days?\b|дней|дня|день|ngày)/iu);
    const planCommand = /^\/plan(?:@govietstay_travel_bot)?(?:\s|$)/i.test(rawText);
    const planQuestion = /(?:\b(?:itinerary|travel plan|plan a trip|plan our trip)\b|маршрут|план поездки|lịch trình)/iu.test(rawText);
    if(message.chat?.type === "private" && (planCommand || (planQuestion && dayCount))){
      const destination = nlu.destinations.length===1?nlu.destinations[0]:nlu.destinations.length===0?context.location:null;
      const days=dayCount?Number(dayCount[1]):null;
      const instructions={en:"For a free draft itinerary, tell me the destination (Phu Quoc, Da Nang or Hoi An), number of days, dates, adults, children and ages, interests and preferred pace. Example: /plan Phu Quoc 5 days, 2 adults and one child 7 years old, independent travel.",ru:"Для бесплатного маршрута напишите город (Фукуок, Дананг или Хойан), число дней, даты, взрослых, детей и их возраст, интересы и темп. Например: /plan Фукуок 5 дней, 2 взрослых и ребёнок 7 лет, самостоятельно.",vi:"Để lập lịch miễn phí, gửi điểm đến (Phú Quốc, Đà Nẵng hoặc Hội An), số ngày, ngày đi, số người lớn, trẻ em và tuổi, sở thích. Ví dụ: /plan Phú Quốc 5 ngày, 2 người lớn và 1 trẻ em 7 tuổi, tự túc."};
      let reply=instructions[lang],action="planner_prompt";
      if(destination&&days){
        const plan=buildItinerary({destination,language:lang,days,startDate:nlu.date,adults:nlu.party.adults,children:nlu.party.children,childAges:nlu.party.childAges,style:nlu.travelStyle||"flexible",budget:/\b(?:low budget|budget friendly)\b|бюджетн|tiết kiệm/iu.test(rawText)?"low":"balanced",pace:/\b(?:relaxed|slow pace)\b|спокойн|thư thả/iu.test(rawText)?"relaxed":null,arrivalDay:nlu.dateRole==="arrival",departureDay:/departure day|день вылета|ngày về/iu.test(rawText)});
        if(plan.status==="draft"){
          const label={en:"Day",ru:"День",vi:"Ngày"}[lang];
          reply=plan.schedule.map(d=>label+" "+d.day+(d.date?" ("+d.date+")":"")+": "+(d.activities.length?d.activities.map(a=>a.title).join(" / "):d.rest)).join("\n\n")+"\n\n"+plan.notes;
          reply+="\n\n"+({en:"You can explore on your own, or ask us to check a car, tickets or guide for selected days. Nothing has been booked.",ru:"Вы можете путешествовать самостоятельно или попросить нас проверить машину, билеты или гида на выбранные дни. Пока ничего не забронировано.",vi:"Bạn có thể tự đi hoặc nhờ kiểm tra xe, vé, hướng dẫn viên cho ngày đã chọn. Chưa có dịch vụ nào được đặt."}[lang]);
          action="itinerary_draft";
        }
      }
      await sendMessage(chatId,reply,{reply_to_message_id:message.message_id,allow_sending_without_reply:true});
      return res.status(200).json({ok:true,action,language:lang});
    }

    if (message.chat?.type === "private" && (text === "/bana" || text.startsWith("/bana@") || /^(?:(?:ru|en|vi)_)?bana_widget$/.test(source || ""))) {
      clearPending(context);
      openConversation(context);
      saveContext(message, context);
      const action = await sendBanaEstimate(chatId, lang, context);
      return res.status(200).json({ ok: true, action, language: lang });
    }

    if (explicitLanguageSwitch) {
      const switchedText = {
        vi: "Được rồi 🌿 Từ bây giờ tôi sẽ trả lời bằng tiếng Việt.",
        en: "Of course 🌿 I’ll reply in English from now on.",
        ru: "Конечно 🌿 Теперь я буду отвечать по-русски.",
      };

      clearPending(context);
      openConversation(context);
      saveContext(message, context);

      await sendMessage(chatId, switchedText[lang], {
        reply_to_message_id: message.message_id,
        allow_sending_without_reply: true,
      });

      return res.status(200).json({
        ok: true,
        action: "language_switched",
        language: lang,
      });
    }

    if (
      text === "/start" || text.startsWith("/start@") ||
      text === "/menu" || text.startsWith("/menu@")
    ) {
      clearPending(context);
      openConversation(context);
      saveContext(message, context);

      await sendMessage(chatId, T.welcome[lang](firstName), {
        reply_markup: buttons(lang, context),
      });

      return res.status(200).json({
        ok: true,
        action: text.startsWith("/menu") ? "menu" : "welcome_v8",
        language: lang,
      });
    }

    if (isGreeting(text)) {
      clearPending(context);
      openConversation(context);
      saveContext(message, context);

      const greetingText = {
        vi: `👋 Xin chào ${firstName}! Tôi là GoVietStay Assistant, trợ lý du lịch của GoVietStay. Tôi hỗ trợ tự động về Bà Nà Hills, Hội An, Huế, Phú Quốc, khách tàu biển, xe đưa đón và visa.`,
        en: `👋 Hello ${firstName}! I’m GoVietStay Assistant, GoVietStay’s travel assistant. I am an automated travel assistant for Ba Na Hills, Hoi An, Hue, Phu Quoc, cruise excursions, transfers and visas.`,
        ru: `👋 Здравствуйте, ${firstName}! Я GoVietStay Assistant, туристический помощник GoVietStay. Я автоматический помощник по экскурсиям, Бана Хиллс, Хойану, Хюэ, Фукуоку, круизам, трансферам и визам.`
      }[lang];

      await sendMessage(chatId, greetingText, {
        reply_to_message_id: message.message_id,
        allow_sending_without_reply: true,
        reply_markup: buttons(lang, context),
      });

      return res.status(200).json({
        ok: true,
        action: "greeting",
        language: lang,
      });
    }

    if (text === "/pin" || text.startsWith("/pin@")) {
      if (message.chat?.type !== "private") return res.status(200).json({ok:true,action:"pin_disabled_in_groups"});
      const reply = message.reply_to_message;

      if (!reply) {
        const pinHelp = {
          vi: "Hãy trả lời tin nhắn cần ghim bằng lệnh /pin.",
          en: "Reply to the message you want to pin with /pin.",
          ru: "Ответьте командой /pin на сообщение, которое нужно закрепить.",
        };

        await sendMessage(chatId, pinHelp[lang]);
        return res.status(200).json({ ok: true });
      }

      const pinResult = await pinMessage(chatId, reply.message_id);

      const pinText = pinResult.ok
        ? {
            vi: "📌 GoVietStay Assistant đã ghim tin nhắn.",
            en: "📌 GoVietStay Assistant pinned the message.",
            ru: "📌 GoVietStay Assistant закрепила сообщение.",
          }[lang]
        : {
            vi: "Không thể ghim. Hãy kiểm tra quyền quản trị của bot.",
            en: "Unable to pin. Please check the bot’s admin permissions.",
            ru: "Не удалось закрепить. Проверьте права администратора.",
          }[lang];

      await sendMessage(chatId, pinText);
      return res.status(200).json({ ok: true });
    }

    const detectedCombo = detectCombo(text);
    let intent = detectIntent(text);

    if (detectedCombo) {
      context.activeCombo = detectedCombo;
      intent = includesAny(text, [
        "giá", "bao nhiêu", "price", "how much",
        "цена", "сколько стоит", "стоимость"
      ])
        ? "price"
        : "combo";
    }

    if (!shouldReply(message, text, intent, context)) {
      saveContext(message, context);

      return res.status(200).json({
        ok: true,
        action: "silent",
        language: lang,
      });
    }

    await sendTyping(chatId);

    if (shouldInterruptPending(intent, text, context)) {
      clearPending(context);
    }

    let result = null;
    let action = "fallback";

    // Only use approved travel guidance in private chats, never as a booking
    // confirmation. Preserve the legacy collection flow for short follow-ups.
    const criticalQuery = /(?:emergency|ambulance|hospital|police|urgent medical|visa|passport|полици|скорая|больниц|паспорт|виз[ауые]|cấp cứu|bệnh viện|hộ chiếu|thị thực)/iu.test(rawText);
    const explicitNewQuery = /[?？]/.test(rawText) || /^(?:what|how|where|can|do|is|are|which|сколько|как|где|можно|что|какой|когда|bao nhiêu|ở đâu|có thể|tôi muốn)\s/iu.test(rawText);
    const mayRetrieve = message.chat?.type === "private" && !criticalQuery && !detectedCombo &&
      !["medicine","visa","elderly","children","weather","booking"].includes(intent) &&
      (!context.pendingQuestion || explicitNewQuery);
    if (message.chat?.type === "private" && !criticalQuery && !detectedCombo && nlu.intent === "advice" && context.location === "phuquoc" && context.travelStyle === "independent" && !["medicine","visa","weather"].includes(intent)) {
      const tips = {
        en: "For independent travel in Phu Quoc, I would plan the north and south on different days. North: Safari, VinWonders or Grand World. South: Hon Thom cable car and Sunset Town. You can choose the attractions, with transport and ticket assistance from GoVietStay rather than a group tour. Ticket prices and boat schedules require confirmation for your dates.",
        ru: "Для самостоятельной поездки по Фукуоку рекомендую выделить разные дни на север и юг острова. Север: Safari, VinWonders или Grand World. Юг: канатная дорога Хон Тхом и Sunset Town. Вы можете выбрать места сами, а GoVietStay поможет с машиной и билетами без группового тура. Цены и расписание морских поездок нужно уточнять на ваши даты.",
        vi: "Nếu tự khám phá Phú Quốc, nên dành các ngày riêng cho Bắc đảo và Nam đảo. Bắc đảo: Safari, VinWonders hoặc Grand World. Nam đảo: cáp treo Hòn Thơm và Sunset Town. GoVietStay hỗ trợ xe và vé, không cần mua tour ghép. Giá vé và lịch tàu cần xác nhận theo ngày."
      };
      const family = context.children ? {en:" With children, allow extra rest time and avoid packing too many activities into one day.",ru:" С детьми лучше предусмотреть время для отдыха и не перегружать день экскурсиями.",vi:" Nếu có trẻ em, nên chừa thời gian nghỉ và không xếp quá nhiều điểm trong ngày."}[lang] : "";
      setTopic(context,"phuquoc");
      result = answer(tips[lang] + family + "\n\nhttps://www.govietstay.com/ru/phu-quoc",null,{},true);
      action = "nlu_personalized_guidance";
    }
    if (!result && mayRetrieve) {
      const hits = searchConcepts(KNOWLEDGE_RECORDS,rawText,{lang,destination:context.location,destinations:nlu.destinations,limit:2});
      const grounded = composeGrounded(hits);
      if (grounded) {
        const verified = validateGroundedAnswer(grounded,KNOWLEDGE_RECORDS,{lang});
        if (verified.ok) {
          result = answer(grounded.text,null,{},true);
          action = hits.some(h=>h.match==="concept") ? "knowledge_concept_retrieval" : "knowledge_retrieval";
        } else {
          result = answer({
            en:"I can't verify that information at the moment. Our team can help confirm the details.",
            ru:"Сейчас я не могу подтвердить эту информацию. Наша команда поможет уточнить детали.",
            vi:"Hiện tôi chưa xác minh được thông tin này. Đội ngũ GoVietStay có thể hỗ trợ kiểm tra chi tiết."
          }[lang],null,{},true);
          action = "knowledge_validation_blocked";
        }
      }
    }

    if (!result && context.pendingQuestion) {
      if (context.pendingQuestion === "travel_date" && message.chat?.type === "private") {
        if (nlu.date && nlu.dateRole !== "arrival" && nlu.dateRole !== "range" && nlu.date >= new Date(Date.now()+7*3600000).toISOString().slice(0,10)) {
          result = handlePending(nlu.date.split("-").reverse().join("/"), context, lang);
        } else {
          result = answer({
            en:"Please specify the actual service date (for example, 20 December or YYYY-MM-DD), rather than just your arrival date or a date range.",
            ru:"Укажите конкретную дату услуги (например, 20 декабря или ГГГГ-ММ-ДД), а не только дату прилёта или период пребывания.",
            vi:"Vui lòng cho biết ngày sử dụng dịch vụ cụ thể (ví dụ 20/12), không chỉ ngày đến hoặc khoảng thời gian lưu trú."
          }[lang],"travel_date",context.pendingData || {});
        }
      } else if (context.pendingQuestion === "guest_count" && nlu.party.total !== null) {
        result = handlePending(String(nlu.party.total), context, lang);
      } else {
        result = handlePending(text, context, lang);
      }
      if (result) action = "pending_followup";
    }

    if (!result && intent) {
      context.lastIntent = intent;

      if (["bana", "cham", "hoian", "hue", "airport", "visa", "phuquoc", "cruise"].includes(intent)) {
        setTopic(context, intent);
      }

      result = generalIntentAnswer(intent, context, lang);
      action = `intent_${intent}`;
    }

    if (!result) {
      result = answer({
        en:"I don't have verified information for that specific question yet. Please tell us the destination and what you need, or use the contact button for personal assistance.",
        ru:"У меня пока нет проверенной информации по этому вопросу. Уточните направление и ваш запрос или воспользуйтесь кнопкой связи с командой.",
        vi:"Tôi chưa có thông tin đã kiểm chứng cho câu hỏi này. Bạn có thể cho biết điểm đến và nhu cầu hoặc dùng nút liên hệ để được hỗ trợ trực tiếp."
      }[lang],null,{},true);
    }

    calculateLeadScore(context, intent);
    applyAnswer(context, result);
    saveContext(message, context);

    await sendMessage(chatId, result.text, {
      reply_to_message_id: message.message_id,
      allow_sending_without_reply: true,
      reply_markup: result.showButtons
        ? buttons(lang, context)
        : undefined,
    });

    return res.status(200).json({
      ok: true,
      bot: "GoVietStay Assistant V8",
      action,
      language: lang,
      intent: intent || "fallback",
      context: {
        activeTopic: context.activeTopic,
        activeCombo: context.activeCombo,
        pendingQuestion: context.pendingQuestion,
        guestCount: context.guestCount,
        travelDate: context.travelDate,
        location: context.location,
        leadScore: context.leadScore,
        leadStage: context.leadStage,
      },
    });
  } catch (error) {
    console.error("GoVietStay Assistant V8 webhook error:", error);

    return res.status(200).json({
      ok: false,
      error: "Webhook processing error",
    });
  }
}
