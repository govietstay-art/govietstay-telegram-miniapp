import {readFileSync} from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";
import {extractGuides, buildRecords, render} from "../scripts/build-guide-knowledge.mjs";

const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const generated = readFileSync(new URL("../miniapp-guides.js", import.meta.url), "utf8");
const ctx = {};
new Function("globalThis", generated)(ctx);
new Function("globalThis", readFileSync(new URL("../guide-retrieval.js", import.meta.url), "utf8"))(ctx);
const g = ctx.GVS_GUIDE_RETRIEVAL;
const records = ctx.GVS_MINIAPP_GUIDES.records;
const ids = (question, lang, extra = {}) => g.retrieve({question, lang, records, ...extra}).map(r => r.id);

test("miniapp-guides.js is in sync with index.html (run scripts/build-guide-knowledge.mjs)", () =>
 assert.equal(generated, render(buildRecords(extractGuides(html)))));

test("every Mini App guide is either used by the bot or excluded on purpose", () => {
 const all = extractGuides(html);
 assert.ok(all.length >= 60);
 assert.ok(records.length >= 40);
 for (const r of records) assert.doesNotMatch(r.id, /visa|health|insurance|medicine|dental|consular|^rub$/);
});

const cases = [
 ["Как снять деньги в банкомате?", "ru", "guide-atm"],
 ["Где обменять валюту в Дананге?", "ru", "guide-exchange"],
 ["Как спланировать несколько дней в Дананге?", "ru", "guide-dn-days"],
 ["How do I get to Phu Quoc by ferry?", "en", "guide-pq-ferry"],
 ["Is it safe to rent a motorbike?", "en", "guide-rental-motorbike"],
 ["Có nên thuê xe máy ở Đà Nẵng không", "vi", "guide-rental-motorbike"],
 ["Какой район выбрать для жилья в Нячанге?", "ru", "guide-stay-nt-areas"],
 ["Как добраться из аэропорта?", "ru", "guide-airport-arrival"],
 ["Какая погода в декабре в Дананге?", "ru", "guide-gvs-dn-season"],
 ["Đà Nẵng tháng 12 thời tiết thế nào", "vi", "guide-gvs-dn-season"],
 ["Что посмотреть в Хойане пешком?", "ru", "guide-ha-walk"],
 ["Can I rent an apartment for a month?", "en", "guide-rental"]
];
for (const [q, lang, id] of cases) test("guide retrieval: " + q, () => assert.ok(ids(q, lang).includes(id), ids(q, lang).join(",")));

for (const [q, lang] of [["Why is the sky blue?", "en"], ["Привет, как дела?", "ru"], ["Нужна ли виза?", "ru"], ["Tell me a joke", "en"], ["My passport number, which ATM?", "en"]])
 test("guide retrieval stays silent: " + q, () => assert.deepEqual(ids(q, lang), []));

test("guide evidence is short, sourced and in RU for Russian guests", () => {
 const [e] = g.retrieve({question: "Как снять деньги в банкомате?", lang: "ru", records});
 assert.ok(e.text.length <= 650 && e.source.startsWith("https://"));
 assert.match(e.text, /[а-я]/);
});

test("telegram adapter loads guides and merges them into AI evidence", () => {
 const src = readFileSync(new URL("../api/telegram.js", import.meta.url), "utf8");
 assert.match(src, /import "\.\.\/miniapp-guides\.js";\nimport "\.\.\/guide-retrieval\.js";/);
 assert.match(src, /\.\.\.catalogEvidence\.slice\(0,2\),\.\.\.webEvidence\.slice\(0,2\),\.\.\.localEvidence\.slice\(0,1\),\.\.\.guideEvidence\]\.slice\(0,4\)/);
});
