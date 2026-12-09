# Owner reply brain — phase 1 (Telegram owner mode), 2026-12-09

Owner-approved spec: "Spec – Trục trung tâm GoVietStay" (Claude Doc). Principle: everything runs on one axis — WhatsApp + the central brain in Admin/Supabase.

## What it does
Owner (GVS_AI_PILOT_TELEGRAM_ID) in a private chat with the bot:
- sends a screenshot of a guest chat (caption = optional owner note), or `/reply <guest text>`;
- bot replies with a Vietnamese card (summary, intent, tour family, "CẦN ANH QUYẾT", missing info, translation) and a separate copy-ready reply in the guest's language;
- buttons: "Đã gửi nguyên văn" (final = draft), "Lưu làm chuẩn" (promote to template);
- owner replies to the draft message with the text actually sent → saved as the final answer.

Nothing is ever sent to a guest. Guests' `/reply` goes through the normal flow.

## Rules in the prompt
Catalog tours: catalog price only. Custom tours: never a selling price; owner sees cost from similar bookings and suggested cost+25%..+40%. `price_volatile` families: never quote. Deposit 30% default. Discounts/refunds/complaints → owner decision. Reuse approved cases/templates for consistency.

## Data (Supabase vscffgnxaexestnayvae)
- `gvs_booking_knowledge` view: confirmed/completed bookings, no guest name/phone/hotel/room/notes; cost actual or estimated = net × 0.75.
- `gvs_tour_families`: tour name → family (owner approved), `price_volatile`.
- `gvs_reply_cases`, `gvs_reply_templates`: the case store (training data). Guest text PII-redacted (emails, phones, document numbers; model replaces names).
- RPC `gvs_owner_reply(jsonb)` (service_role only) behind edge function `gvs-owner-reply` (Vercel OIDC, production only).

## Switches
- `GVS_OWNER_REPLY_ENABLED=1` (Vercel production) turns it on. Unset = off, legacy flow unchanged.
- Optional `GVS_OWNER_REPLY_MODEL` (default `gpt-6-luna`).
- Buttons need the webhook to receive `callback_query` updates; replying to the draft works regardless.

## Verified
- `node --test tests/*.test.mjs`: all pass, incl. 8 new owner-reply tests.
- Mocked end-to-end handler run: photo → context → model → save → card + draft → set_msg; callback promote; non-owner `/reply` stays on legacy flow.
- RPC ops save_draft → set_msg → final_by_msg → promote → similar-case retrieval checked in the database; test rows deleted.
- Not yet verified: live OpenAI image reading quality, live Telegram, OIDC call to the new edge function from production.
