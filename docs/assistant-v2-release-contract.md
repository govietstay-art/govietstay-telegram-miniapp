# GoVietStay Assistant 2.0 — release contract

Status: in development; not approved for production. Established 2026-12-03 from owner requirements and recovered api/telegram.js. Preserve existing bot identity and current main branch until acceptance.

## Scope
- Equal English and Russian support, prioritize Russian-speaking/CIS travelers, including spelling variants and natural questions. Answer general Vietnam travel questions, not only sales keywords.
- Recover existing price book, combos, conversation flows, Mini App, assets and URLs; record provenance and freshness, retain accurate content, replace stale content.
- Phu Quoc: north/south, private tours, tickets, private transport, family options, eSIM (free offer eligibility and paid plans), Russian guides and landing pages.
- Central Vietnam: Da Nang, Hoi An, Hue, Ba Na, Cham Islands, airports, local logistics, culture and food.
- Cruise: Chan May, Tien Sa, Phu My, Phuoc An, Ha Long; distinguish ocean cruise, overnight bay cruise, day boat, ferry/speedboat; capture ship, port, date, party, pickup and all-aboard time only when needed. Never guarantee unverified port access.
- Southern Vietnam: Phu My/Phuoc An, Long Thanh, Ho Chi Minh City and Mui Ne; publish factual guidance even if destination landing pages are not finished. Never imply Long Thanh commercial operations or pickup availability without verification.
- Use existing owner-provided media and verified links; do not send outdated price-sheet images or unapproved customer images.
- Preserve human WhatsApp option, no paid WhatsApp API or chatbot platform. No new paid AI service without approval.

## Answering policy
Give a useful answer first. Offer independent exploration and logistical support where appropriate; avoid pressure or unnecessary questions. Retain already provided details and ask only for missing details required for a quote or booking. No fabricated fares, availability, schedules, visa rules, refund terms or confirmed bookings. Use authoritative sources for changing travel facts. Default deposit 30% only after confirmed quote/availability; service-specific conditions prevail. Distinguish free eSIM offer eligibility from paid products; verify compatibility and exact conditions. Escalate only when necessary; record lead before claiming it was submitted. Do not collect credentials or payment card details in chat. For emergencies recommend appropriate immediate assistance. No unsolicited group replies or duplicate notifications.

## Release gates (all required; evidence must be recorded)
1. Inventory and review existing knowledge, public pages and permitted media; verify bilingual parity, link validity and price provenance.
2. Source-backed knowledge search, paraphrase/synonym handling, multiple topics and context-aware follow-up; clear limits and safe answer when unsupported.
3. Current prices and availability from approved Admin data or explicitly qualified guidance; no hardcoded stale commercial promises.
4. Durable, access-controlled conversation state; retention/deletion policy; idempotent lead submission with delivery verification and retry handling.
5. Secret-verified webhook, no exposed secrets, safe group behavior, admin permissions, abuse controls; keep existing token secret.
6. Validate current hosting and webhook without changing live bot until ready. Use separate staging/preview; verify rollback and production configuration. Telegram Serverless beta is optional and blocked on access approval; do not depend on it.
7. At least 100 documented realistic tests, balanced English/Russian, including multi-turn, mixed topics, aliases, changed dates, stale/missing data, duplicate updates, timeouts, privacy, media, groups, handoff and deployment rollback. All critical acceptance cases must pass, and remaining noncritical limitations must be explicitly accepted before release.
8. Live end-to-end validation of the existing Telegram bot, customer entry links and Admin receipt; no claim of go-live without evidence.
9. Document configuration, monitoring, failure recovery and update process. Provide final evidence with commit, deployment, test results and remaining limitations.

## Confirmed recovery baseline
- Original GitHub repo is accessible; api/telegram.js is 2,084 lines at the recovered revision.
- Existing code contains price/combination tables, keyword intents, language detection, conversation state and widgets. Phu Quoc and cruise coverage is currently introductory; eSIM answer is basic.
- Existing webhook setup refers to project-e3jce.vercel.app. Project/deployment not found in connected Vercel scope; active Telegram webhook is not verified.
- Existing main branch and production remain unchanged by this document. No feature or acceptance test is claimed complete.


## AI discovery and independent knowledge audit (2026-12-03)
- SEO: map verified public URLs to destination, service, and intent; audit indexability, internal links, canonicals, multilingual hreflang, sitemap and applicable factual structured data. Do not publish private chats or customer data for indexing.
- GEO: publish source-backed, entity-consistent destination guidance with clear provenance and update dates; do not promise AI citations or rankings.
- AEO: bilingual natural-question/direct-answer records, intent variants, relevant context and official source links; distinguish public landing page discoverability from private Telegram answers.
- AI: design retrieval of approved knowledge separately from answer generation; preserve deterministic handling of verified commercial values and confirmation rules. Any paid model or external service requires approval. Keyword routing alone does not establish natural-language coverage.
- Independent Grok research request: target 300 distinct Russian and 200 English real traveler questions, with source URL, date, destination, intent, confidence, proposed bilingual answer, and related GoVietStay public URL. Target is not a completed dataset; no fabricated sources or private identifiers. Treat external findings as untrusted candidates until independently validated against approved sources and Admin. No live customer data, tokens, or internal prices supplied to external research.
- Release gate: verify bilingual coverage and factual provenance, source freshness, public page/link integrity, and unsupported-query behavior. No SEO/GEO/AEO or AI performance claim without evidence. 
