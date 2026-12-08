// Keyword retrieval over the Mini App guide library (GVS_MINIAPP_GUIDES) for the AI consultant.
// Returns at most 2 short evidence items; never touches personal data or live sources.
(() => {
const CITY = [
 ["dn", /da\s*nang|đà nẵng|дананг/iu], ["ha", /hoi\s*an|hội an|хойан/iu], ["hue", /\bhue\b|huế|хюэ/iu],
 ["pq", /phu\s*quoc|phú quốc|фукуок/iu], ["nt", /nha\s*trang|нячанг/iu], ["mn", /mui\s*ne|mũi né|муйн|фантьет|phan thiet/iu],
 ["sg", /saigon|sài gòn|ho chi minh|hồ chí minh|hcmc|хошимин|сайгон/iu], ["hn", /hanoi|ha noi|hà nội|ханой/iu]
];
const STOP = new Set("what where when which with from that this have your about there their they would could should does into many much more most some very just also than then them over only like need want tell please travel trip vietnam вьетнам вьетнаме вьетнама какой какая какие какую когда где как что это есть мне нам вам для или если чтобы можно нужно надо есть ещё уже очень просто подскажите пожалуйста скажите привет здравствуйте спасибо дела hello thanks".split(" "));
const norm = s => String(s || "").toLowerCase().replace(/ё/g, "е").normalize("NFD").replace(/\p{M}/gu, "").normalize("NFC");
const tokens = s => norm(s).split(/[^\p{L}\p{N}]+/u).filter(w => w.length >= 4 && !STOP.has(w));
// Light stemming: a word matches when one is a prefix of the other (min 4 letters),
// so Russian/English inflections still match (аэропорт/аэропорта, rent/rental).
const stem = w => w;
const hit = (set, w) => { if (set.has(w)) return true; for (const x of set) if ((x.startsWith(w) || w.startsWith(x)) && Math.min(x.length, w.length) >= 4 && Math.abs(x.length - w.length) <= 4) return true; return false; };
// Vietnamese and everyday wording mapped onto guide vocabulary (guides are RU/EN).
const SYNONYMS = [
 [/weather|погод|thời tiết|mùa (?:mưa|khô)|rain|дожд|январ|феврал|март|апрел|ма[йя]\b|июн|июл|август|сентябр|октябр|ноябр|декабр|tháng \d/iu, "season сезон"],
 [/xe máy|xe may|мотобайк|скутер|scooter|bike\b/iu, "motorbike rental"],
 [/thuê nhà|căn hộ|chỗ ở|khách sạn|ở đâu|where to stay|жиль|квартир|отел/iu, "stay районы rental"],
 [/sân bay|airport|аэропорт/iu, "airport arrival"],
 [/đổi tiền|tỷ giá|обмен|курс валют/iu, "exchange обмен"],
 [/rút tiền|\batm\b|банкомат/iu, "atm банкомат"],
 [/tàu hỏa|đường sắt|поезд|train/iu, "train поезд"],
 [/phà|tàu cao tốc|паром|ferry/iu, "ferry паром"],
 [/ăn gì|món ăn|đồ ăn|еда|кухн/iu, "food еда"],
 [/lừa đảo|мошенн|scam/iu, "scam мошенники"],
 [/пешком|погулять|прогул|walk|đi bộ|dạo/iu, "walk прогулка"],
 [/что посмотреть|чем заняться|what to (?:see|do)|nên đi đâu|chơi gì/iu, "planning days прогулка"]
];
let index = null;
function build(records) {
 return records.map(r => ({r, words: new Set(tokens(r.keys + " " + r.title.ru + " " + r.title.en).map(stem)), body: new Set(tokens(r.en + " " + r.ru).map(stem))}));
}
function retrieve({question, lang, trip = null, records = globalThis.GVS_MINIAPP_GUIDES?.records || [], now = Date.now()}) {
 if (!["en", "ru", "vi"].includes(lang) || typeof question !== "string" || question.length > 800) return [];
 if (/passport|credit card|card number|password|otp\b|паспорт|номер карты|парол|hộ chiếu|số thẻ|mật khẩu/iu.test(question)) return [];
 if (!index || index.src !== records) { index = build(records); index.src = records; }
 const q = question.normalize("NFC");
 let cities = CITY.filter(([, r]) => r.test(q)).map(([id]) => id);
 if (!cities.length && typeof trip?.destination === "string") cities = CITY.filter(([, r]) => r.test(trip.destination)).map(([id]) => id);
 // City names only filter; they must not count as topic matches.
 let topicText = q; for (const [, r] of CITY) topicText = topicText.replace(new RegExp(r.source, "giu"), " ");
 for (const [r, add] of SYNONYMS) if (r.test(q)) topicText += " " + add;
 const qs = [...new Set(tokens(topicText).map(stem))];
 if (!qs.length) return [];
 const today = new Date(now + 7 * 3600000).toISOString().slice(0, 10);
 const scored = [];
 for (const item of index) {
  const r = item.r;
  if (r.reviewAfter && today >= r.reviewAfter) continue;
  if (r.city !== "all" && cities.length && !cities.includes(r.city)) continue;
  if (r.city !== "all" && !cities.length) continue;
  let s = 0, keyHits = 0;
  for (const w of qs) { if (hit(item.words, w)) { s += 2; keyHits++; } else if (hit(item.body, w)) s += 1; }
  if (!keyHits) continue;
  if (r.city !== "all" && cities.includes(r.city)) s += 2;
  if (s >= 3 || (keyHits >= 1 && qs.length <= 2)) scored.push([s, r]);
 }
 scored.sort((a, b) => b[0] - a[0]);
 const out = lang === "ru" ? "ru" : "en";
 return scored.slice(0, 2).map(([, r]) => ({
  id: "guide-" + r.id, text: (r.title[out] + ": " + r[out]).slice(0, 650), source: r.source.slice(0, 300), checked: "2026-12-09", guide: true
 }));
}
globalThis.GVS_GUIDE_RETRIEVAL = Object.freeze({retrieve});
})();
