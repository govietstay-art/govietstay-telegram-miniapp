import {readFileSync} from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";

const ctx = {};
new Function("globalThis", readFileSync(new URL("../service-catalog.js", import.meta.url), "utf8"))(ctx);
new Function("globalThis", readFileSync(new URL("../ai-first-core.js", import.meta.url), "utf8"))(ctx);
const cat = ctx.GVS_SERVICE_CATALOG;
const core = ctx.GVS_AI_FIRST;
const now = Date.parse("2026-12-09T03:00:00Z");
const ids = (question, lang, extra = {}) => cat.retrieve({question, lang, now, ...extra}).map(r => r.id);

const cases = [
 ["Em có tua gì thú vị không", "vi", ["cat-overview"]],
 ["GoVietStay có tour gì ở mũi Né không", "vi", ["cat-south"]],
 ["Sài Gòn có gì vui", "vi", ["cat-south"]],
 ["Hồ Tràm có gì chơi", "vi", ["cat-south"]],
 ["We have a cruise stop at Phu My, what can we do?", "en", ["cat-phumy", "pb-cruise-timing"]],
 ["Nha Trang tours?", "en", ["cat-other-areas"]],
 ["Có xe đưa đón riêng không", "vi", ["cat-transfer"]],
 ["Vậy giờ liên hệ với họ bằng cách nào", "vi", ["cat-contact"]],
 ["Здравствуйте, есть готовые пакеты экскурсий в Фукуоке?", "ru", ["cat-phuquoc", "pb-pq-hotel-location"]],
 ["Подскажите в Хюэ как добраться лучше всего? Взять тур?", "ru", ["cat-hue"]],
 ["What tours do you have in Hoi An?", "en", ["cat-danang"]],
 ["We arrive by cruise ship at Chan May, what can we do?", "en", ["cat-cruise", "pb-cruise-timing"]],
 ["Можно ли машину с водителем из аэропорта Дананга в Хойан?", "ru", ["cat-transfer", "cat-danang"]],
 ["Хочу связаться с вами", "ru", ["cat-contact"]],
 ["Our ship stops at Chan May, can we visit Hoi An?", "en", ["cat-danang", "cat-cruise", "pb-cruise-timing"]],
 ["Есть экскурсии на Фукуоке?", "ru", ["cat-phuquoc", "pb-pq-hotel-location"]],
 ["Có tour riêng ở Đà Nẵng tháng 12 không", "vi", ["cat-danang", "pb-central-rain"]],
 ["Сколько стоит экскурсия в Хюэ?", "ru", ["cat-hue", "pb-options"]]
];
for (const [q, lang, expected] of cases) test("catalog retrieval: " + q, () => assert.deepEqual(ids(q, lang), expected));

for (const [q, lang] of [["Why is the sky blue?", "en"], ["Где купить продукты в Нячанге?", "ru"], ["Туризм во Вьетнаме растёт?", "ru"], ["My passport number is AB123, what tours?", "en"]])
 test("catalog stays silent: " + q, () => assert.deepEqual(ids(q, lang), []));

test("trip destination is reused for a service follow-up", () =>
 assert.deepEqual(ids("Какие экскурсии вы предлагаете?", "ru", {trip: {destination: "Phu Quoc"}}), ["cat-phuquoc"]));

test("catalog expires at review date", () =>
 assert.deepEqual(cat.retrieve({question: "What tours do you have in Hoi An?", lang: "en", now: Date.parse("2027-03-08T03:00:00Z")}), []));

test("catalog records: three languages, short, no prices, no personal data", () => {
 for (const r of cat.records) for (const l of ["en", "ru", "vi"]) {
  assert.ok(typeof r[l] === "string" && r[l].length > 50 && r[l].length <= 650, r.id + " " + l);
  assert.doesNotMatch(r[l], /\d[\d., ]*\s*(?:VND|USD|руб|đ\b)|[$€₽₫]|https?:|@|(?:\d[\s().+-]*){7,}/iu, r.id + " " + l);
 }
});

test("core passes catalog evidence and rule to the model", async () => {
 let sent = null;
 const evidence = cat.retrieve({question: "Есть готовые пакеты экскурсий в Фукуоке?", lang: "ru", now});
 const out = await core.respond({
  text: "Есть готовые пакеты экскурсий в Фукуоке?", lang: "ru", context: {}, evidence, trip: null,
  env: {OPENAI_API_KEY: "test"}, reserve: async () => true,
  fetcher: async (url, opts) => { sent = JSON.parse(opts.body); return {ok: true, json: async () => ({status: "completed", output: [{type: "message", content: [{type: "output_text", text: "Да, на юге — Хон Тхом и Sunset Town."}]}]})}; }
 });
 assert.equal(out.ok, true);
 assert.match(sent.instructions, /service catalog \(ids starting with cat-\)/);
 assert.equal(JSON.parse(sent.input).verified_evidence[0].id, "cat-phuquoc");
});

test("telegram adapter loads catalog and adds contact buttons when catalog was used", () => {
 const src = readFileSync(new URL("../api/telegram.js", import.meta.url), "utf8");
 assert.match(src, /import "\.\.\/service-catalog\.js";/);
 assert.match(src, /GVS_SERVICE_CATALOG\?\.retrieve\(/);
 assert.match(src, /!output\.ok\|\|aiCatalogUsed\?\{reply_markup:buttons\(lang,aiFirstPriorContext\)\}/);
});

test("playbook: multi-city planning request gets the multi-city note", () =>
 assert.ok(ids("We plan 10 days in Vietnam with Ha Long and Hue, can you help?", "en").includes("pb-multi-city")));

test("playbook notes: three languages, short, no prices or personal data", () => {
 for (const r of cat.playbook) for (const l of ["en", "ru", "vi"]) {
  assert.ok(r[l].length > 50 && r[l].length <= 650, r.id + " " + l);
  assert.doesNotMatch(r[l], /\d[\d., ]*\s*(?:VND|USD|EUR|руб)|[$€₽₫]|@|https?:|(?:\d[\s().+-]*){7,}/iu, r.id + " " + l);
 }
});

test("guest-reported Taiwanese tips answer food, massage and leather questions in Da Nang / Hoi An", () => {
 for (const [q, l] of [["Где вкусно поесть в Дананге?", "ru"], ["Đà Nẵng có quán ăn nào ngon", "vi"], ["Best restaurants in Da Nang?", "en"], ["Можно ли сшить кожаную сумку в Хойане?", "ru"]])
  assert.equal(ids(q, l)[0], "tip-danang-food-tw", q);
 assert.ok(!ids("Есть экскурсии на Фукуоке?", "ru").includes("tip-danang-food-tw"));
 for (const l of ["en", "ru", "vi", "zh"]) assert.ok(cat.tips[0][l].length <= 650 && /Bep Cuon|Bếp Cuốn/.test(cat.tips[0][l]));
});
