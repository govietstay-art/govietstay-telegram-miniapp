// Keyword retrieval over GoVietStay's own website copy (GVS_WEBSITE_KNOWLEDGE, ~1.5k short chunks).
// Same-language chunks first (Vietnamese falls back to English). At most 2 items, different pages.
(() => {
const CITY = [
 ["pq", /phu\s*quoc|phú quốc|фукуок/iu], ["dn", /da\s*nang|đà nẵng|дананг/iu], ["ha", /hoi\s*an|hội an|хойан/iu],
 ["hue", /\bhue\b|huế|хюэ/iu], ["sg", /saigon|sài gòn|ho chi minh|hồ chí minh|hcmc|хошимин|сайгон/iu],
 ["mn", /mui\s*ne|mũi né|муйн|phan thiet|phan thiết|фантьет/iu], ["ht", /ho\s*tram|hồ tràm|хочам|хо трам/iu],
 ["lt", /long\s*thanh|long thành|лонгтхань|лонг тхань/iu], ["pm", /phu\s*my|phú mỹ|cai\s*mep|cái mép|фу ми/iu],
 ["cm", /chan\s*may|chân mây|тянмай|tien\s*sa|tiên sa/iu], ["nt", /nha\s*trang|нячанг/iu], ["hn", /hanoi|hà nội|ханой/iu]
];
const STOP = new Set(("what where when which with from that this have your about there their they would could should does into many much more most some very just also than then them over only like need want tell please travel trip vietnam govietstay " +
 "вьетнам вьетнаме вьетнама какой какая какие какую когда где как что это есть мне нам вам для или если чтобы можно нужно надо ещё уже очень просто подскажите пожалуйста скажите привет здравствуйте спасибо " +
 "không những được cũng nhưng thì này với của cho các một như là có gì ở đi đến hay nào bạn mình em anh chị muốn").split(" "));
const norm = s => String(s || "").toLowerCase().replace(/ё/g, "е").normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/g, "d").normalize("NFC");
const tokens = s => norm(s).split(/[^\p{L}\p{N}]+/u).filter(w => w.length >= 3 && !STOP.has(w));
// Vietnamese and everyday wording mapped onto English/Russian site vocabulary.
const SYNONYMS = [
 [/có gì vui|có gì chơi|gì chơi|chơi gì|đi đâu|nên đi|thú vị|what to do|things to do|что посмотреть|чем заняться|куда сходить/iu, "best things to do experiences что посмотреть"],
 [/tour|tua|экскурс|тур(?![а-я])|туры/iu, "tour private guided experience экскурсия"],
 [/hướng dẫn viên|hdv|guide|гид/iu, "guide гид"],
 [/xe riêng|đưa đón|thuê xe|private car|transfer|трансфер|машин|водител/iu, "private driver transfer car трансфер водитель"],
 [/sân bay|airport|аэропорт/iu, "airport аэропорт"],
 [/biển|beach|пляж/iu, "beach пляж"],
 [/đồi cát|dunes|дюн/iu, "dunes дюны"],
 [/ăn|món|food|еда|кухн|рестор/iu, "food еда"],
 [/thời tiết|mùa|weather|погод|сезон|season/iu, "season weather сезон погода"],
 [/tàu biển|du thuyền|cruise|круиз|лайнер/iu, "cruise shore excursion круиз"],
 [/mấy ngày|bao nhiêu ngày|how many days|сколько дней/iu, "how many days сколько дней"],
 [/ở đâu|khách sạn|where to stay|жиль|отел/iu, "where to stay hotel где остановиться"],
 [/gia đình|trẻ em|family|kids|семь|дет/iu, "family children семья дети"]
];
let idx = null;
function build(records) {
 const vocab = new Map();
 const docs = records.map((r, i) => {
  const ws = new Set(tokens(r.title + " " + r.text));
  for (const w of ws) { if (!vocab.has(w)) vocab.set(w, []); vocab.get(w).push(i); }
  return {r, titleWords: new Set(tokens(r.title)), titleCities: CITY.filter(([, re]) => re.test(r.title)).map(([id]) => id)};
 });
 return {records, docs, vocab, keys: [...vocab.keys()]};
}
function matches(w) {
 const exact = idx.vocab.get(w);
 if (w.length < 5) return exact || [];
 const out = new Set(exact || []);
 for (const k of idx.keys) if (k !== w && Math.min(k.length, w.length) >= 5 && Math.abs(k.length - w.length) <= 3 && (k.startsWith(w) || w.startsWith(k))) for (const i of idx.vocab.get(k)) out.add(i);
 return [...out];
}
function retrieve({question, lang, trip = null, records = globalThis.GVS_WEBSITE_KNOWLEDGE?.records || []}) {
 if (!["en", "ru", "vi"].includes(lang) || typeof question !== "string" || question.length > 800 || !records.length) return [];
 if (/passport|credit card|card number|password|otp\b|паспорт|номер карты|парол|hộ chiếu|số thẻ|mật khẩu/iu.test(question)) return [];
 if (!idx || idx.records !== records) idx = build(records);
 const q = question.normalize("NFC");
 let cities = CITY.filter(([, r]) => r.test(q)).map(([id]) => id);
 if (!cities.length && typeof trip?.destination === "string") cities = CITY.filter(([, r]) => r.test(trip.destination)).map(([id]) => id);
 let topic = q; for (const [, r] of CITY) topic = topic.replace(new RegExp(r.source, "giu"), " ");
 for (const [r, add] of SYNONYMS) if (r.test(q)) topic += " " + add;
 const qs = [...new Set(tokens(topic))].slice(0, 14);
 if (!qs.length) return [];
 const score = new Map();
 for (const w of qs) for (const i of matches(w)) score.set(i, (score.get(i) || 0) + (idx.docs[i].titleWords.has(w) ? 2 : 1));
 const langs = lang === "vi" ? ["vi", "en"] : [lang];
 const ranked = [];
 for (const [i, s] of score) {
  const r = idx.records[i];
  if (!langs.includes(r.lang)) continue;
  if (cities.length && !r.city.some(c => cities.includes(c))) continue;
  if (!cities.length && s < 3) continue;
  const titleCity = 4 * idx.docs[i].titleCities.filter(c => cities.includes(c)).length;
  const total = s + titleCity + (cities.length ? 2 : 0) + (r.lang === lang ? 1 : 0);
  if (total >= 4) ranked.push([total, r]);
 }
 ranked.sort((a, b) => b[0] - a[0]);
 const out = [], pages = new Set();
 for (const [, r] of ranked) {
  const page = r.id.split("#")[0];
  if (pages.has(page)) continue;
  pages.add(page);
  // Prices on landing pages change; the team confirms them, so they never reach the model.
  const text = (r.title + ": " + r.text).replace(/(?:от|from|từ)?\s*[$€₽₫]?\s*\d[\d\s.,]*\s*(?:VND|USD|руб\.?|рублей|тенге|₫|đồng|triệu|млн|k\b|\$)/giu, "…").replace(/[$€₽₫]\s*\d[\d.,]*/g, "…");
  out.push({id: "web-" + r.id.slice(0, 70), text: text.slice(0, 650), source: r.url, checked: "2026-12-09", web: true});
  if (out.length === 2) break;
 }
 return out;
}
globalThis.GVS_WEBSITE_RETRIEVAL = Object.freeze({retrieve});
})();
