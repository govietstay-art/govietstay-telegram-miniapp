import {readFileSync} from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";

const ctx = {};
new Function("globalThis", readFileSync(new URL("../website-knowledge.js", import.meta.url), "utf8"))(ctx);
new Function("globalThis", readFileSync(new URL("../website-retrieval.js", import.meta.url), "utf8"))(ctx);
const kb = ctx.GVS_WEBSITE_KNOWLEDGE;
const w = ctx.GVS_WEBSITE_RETRIEVAL;
const top = (question, lang) => w.retrieve({question, lang, records: kb.records});

test("website knowledge covers every operated area in three languages", () => {
 assert.ok(kb.records.length > 1000);
 const cities = new Set(kb.records.flatMap(r => r.city));
 for (const c of ["dn", "ha", "hue", "pq", "sg", "mn", "ht", "lt", "pm", "cm"]) assert.ok(cities.has(c), c);
 const langs = new Set(kb.records.map(r => r.lang));
 for (const l of ["en", "ru", "vi"]) assert.ok(langs.has(l), l);
});

test("no internal sales data or personal contact data in website knowledge", () => {
 for (const r of kb.records) {
  assert.doesNotMatch(r.id, /SalesCatalog|Johns|staff|supplier|payroll|commission/i, r.id);
  assert.doesNotMatch(r.text, /[\w.+-]+@[\w-]+\.[a-z]{2,}/i, r.id);
 }
});

const cases = [
 ["Sài Gòn có gì vui", "vi", /saigon/i],
 ["Hồ Tràm có gì chơi", "vi", /ho-tram/i],
 ["Что посмотреть в Муйне?", "ru", /muine/i],
 ["We have a cruise stop at Phu My, what can we do?", "en", /phumy/i],
 ["Сколько дней нужно на Фукуок?", "ru", /phu-quoc|phuquoc/i],
 ["Có tour riêng ở Đà Nẵng không", "vi", /da-nang/i],
 ["Ho Tram 2 days what to do", "en", /ho-tram/i]
];
for (const [q, lang, re] of cases) test("website retrieval: " + q, () => {
 const r = top(q, lang);
 assert.ok(r.length >= 1 && re.test(r[0].id), r.map(x => x.id).join(","));
 assert.ok(r.every(x => x.text.length <= 650 && x.source.startsWith("https://")));
});

test("Russian questions get Russian website copy", () => assert.match(top("Что посмотреть в Муйне?", "ru")[0].text, /[а-я]/));

for (const [q, lang] of [["Why is the sky blue?", "en"], ["Привет", "ru"], ["Tell me a joke", "en"]])
 test("website retrieval stays silent: " + q, () => assert.deepEqual(top(q, lang), []));

test("prices are stripped before evidence reaches the model", () => {
 for (const q of ["Бана Хиллс цены для Казахстана", "Ba Na Hills price", "Giá tour Bà Nà"]) for (const l of ["ru", "en", "vi"])
  for (const e of top(q, l)) assert.doesNotMatch(e.text, /\d[\d\s.,]*\s*(?:VND|USD|руб|тенге|₫)/iu, e.id);
});

test("telegram adapter loads website knowledge", () => {
 const src = readFileSync(new URL("../api/telegram.js", import.meta.url), "utf8");
 assert.match(src, /import "\.\.\/website-knowledge\.js";\nimport "\.\.\/website-retrieval\.js";/);
 assert.match(src, /GVS_WEBSITE_RETRIEVAL\?\.retrieve\(/);
});
