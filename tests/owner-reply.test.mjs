import {readFileSync} from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";

const ctx = {};
new Function("globalThis", readFileSync(new URL("../owner-reply.js", import.meta.url), "utf8"))(ctx);
const OR = ctx.GVS_OWNER_REPLY;
const OWNER = "123456789";
const env = {GVS_OWNER_REPLY_ENABLED: "1", VERCEL_ENV: "production", GVS_AI_PILOT_TELEGRAM_ID: OWNER, OPENAI_API_KEY: "x"};
const msg = (extra = {}) => ({chat: {id: Number(OWNER), type: "private"}, from: {id: Number(OWNER)}, ...extra});

test("enabled only for the owner, private chat, production, flag on", () => {
 assert.equal(OR.enabled(env, msg()), true);
 assert.equal(OR.enabled({...env, GVS_OWNER_REPLY_ENABLED: "0"}, msg()), false);
 assert.equal(OR.enabled({...env, VERCEL_ENV: "preview"}, msg()), false);
 assert.equal(OR.enabled(env, {chat: {id: 555, type: "private"}, from: {id: 555}}), false);
 assert.equal(OR.enabled(env, {chat: {id: -100, type: "group"}, from: {id: Number(OWNER)}}), false);
 assert.equal(OR.enabled({...env, OPENAI_API_KEY: ""}, msg()), false);
});

test("classify owner inputs", () => {
 assert.equal(OR.classify(msg({photo: [{file_id: "a"}], caption: "khách Nga 4 người"})).kind, "photo");
 assert.equal(OR.classify(msg({photo: [{file_id: "a"}], caption: "khách Nga 4 người"})).note, "khách Nga 4 người");
 assert.deepEqual(OR.classify(msg({text: "/reply Hello, price for Ba Na 4 pax?"})), {kind: "text", guestText: "Hello, price for Ba Na 4 pax?"});
 assert.equal(OR.classify(msg({text: "/reply"})).kind, "help");
 assert.equal(OR.classify(msg({text: "final text", reply_to_message: {message_id: 9, from: {is_bot: true}}})).kind, "final");
 assert.equal(OR.classify(msg({text: "hello bot"})), null);
 assert.equal(OR.classify(msg({text: "/start"})), null);
});

test("redact strips direct identifiers", () => {
 const r = OR.redact("Call me +7 912 345 67 89 or ivan@mail.ru, passport 751234567, code AB1234567");
 assert.ok(!/912|ivan@|751234567|AB1234567/.test(r), r);
 assert.match(r, /\[số điện thoại\]/);
 assert.match(r, /\[email\]/);
 assert.equal(OR.redact("4 adults, 20 Dec, 2 kids 5 and 7"), "4 adults, 20 Dec, 2 kids 5 and 7");
});

const completed = obj => ({status: "completed", output: [{type: "message", content: [{type: "output_text", text: JSON.stringify(obj)}]}]});

test("parseOutput keeps a valid draft and sanitizes fields", () => {
 const d = OR.parseOutput(completed({language: "ru", intent: "price", family_code: "pq-bac-dao", variables: {adults: 4}, guest_text: "Сколько стоит? мой номер +7 912 345 67 89",
  summary_vi: "Hỏi giá Bắc Đảo", reply_guest: "Здравствуйте!", reply_vi: "Xin chào!", missing_info_vi: ["ngày đi"], needs_owner_decision: true, owner_notes_vi: "vốn ~2,1tr/người", used_case_ids: ["not-a-uuid"]}));
 assert.equal(d.intent, "price");
 assert.equal(d.family_code, "pq-bac-dao");
 assert.ok(!/912/.test(d.guest_text));
 assert.deepEqual(d.used_case_ids, []);
 assert.equal(d.needs_owner_decision, true);
});

test("parseOutput rejects incomplete or malformed output", () => {
 assert.equal(OR.parseOutput({status: "incomplete", output: []}), null);
 assert.equal(OR.parseOutput(completed({guest_text: "x"})), null);
 assert.equal(OR.parseOutput({status: "completed", output: [{type: "message", content: [{type: "output_text", text: "not json"}]}]}), null);
 assert.equal(OR.parseOutput(completed({guest_text: "x", reply_guest: "Hi", intent: "hack"})).intent, "other");
});

test("draft sends one request with image and context, never to a guest", async () => {
 let call;
 const fetcher = async (url, init) => { call = {url, body: JSON.parse(init.body)}; return {ok: true, json: async () => completed({guest_text: "hi", reply_guest: "Hello!", intent: "other"})}; };
 const d = await OR.draft({env, guestText: "", imageDataUrl: "data:image/jpeg;base64,AAAA", note: "khách Ý", context: {families: [], catalog: [], cases: [], templates: []}, fetcher});
 assert.equal(call.url, "https://api.openai.com/v1/responses");
 assert.equal(call.body.store, false);
 assert.ok(call.body.input[0].content.some(c => c.type === "input_image"));
 assert.match(call.body.instructions, /NEVER state a selling price/);
 assert.equal(d.reply_guest, "Hello!");
});

test("draft fails closed on provider error", async () => {
 const d = await OR.draft({env, guestText: "hi", context: {}, fetcher: async () => ({ok: false, status: 500, json: async () => ({})}), log: () => {}});
 assert.equal(d, null);
});

test("callback parsing", () => {
 const id = "0f8fad5b-d9cb-469f-a165-70867728950e";
 assert.deepEqual(OR.parseCallback("gvs_sent:" + id), {action: "sent_as_is", id});
 assert.deepEqual(OR.parseCallback("gvs_std:" + id), {action: "promote", id});
 assert.equal(OR.parseCallback("gvs_std:'; drop table x"), null);
 assert.ok(OR.buttons(id).inline_keyboard[0].every(b => b.callback_data.length <= 64));
});
