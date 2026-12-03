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


## Value-first local travel assistance — owner requirement (2026-12-03)
- Core principle: Trusted Local Support. Give useful, specific, practical advice even when the traveler does not intend to buy anything. Answer the actual question before suggesting services; no sales pressure, forced booking, or repetitive contact requests.
- Knowledge categories beyond the product catalog: destination and itinerary comparisons; independent travel and public transport; local culture, etiquette, food and dietary needs; family and accessibility considerations; money and payment practicalities; SIM/eSIM connectivity; airport and port logistics; weather/seasonality and contingency plans; common tourist mistakes and scam avoidance; visa/entry guidance, emergency and health-resource navigation. For changing, regulated or safety-critical information use current authoritative sources or state that verification is required.
- Present useful free or lower-cost independent options when appropriate, explain tradeoffs transparently, and distinguish public facts from GoVietStay offers, paid services and conditional complimentary benefits. Do not imply guaranteed availability, free entitlement or official affiliation.
- Knowledge import taxonomy: informational, comparison, planning, logistical, commercial, safety/urgent, and after-booking assistance; multiple labels permitted. Record language, destination, intent, answer, source, date, applicability, uncertainty, and public URL where verified. Protect private customer data.
- QA: include travelers who only seek advice, reject a tour, have limited budgets, prefer self-guided travel, ask unrelated travel follow-ups, or need urgent help. Assess usefulness, correctness, bilingual parity, neutrality and absence of unwanted sales prompts; do not measure success only by conversions.
- Batch content expansion with the pending Grok research after independent verification; keep unapproved entries out of production. This is a policy/acceptance requirement, not evidence that all categories are already implemented.


## Russian payment guidance and social community network — owner requirement (2026-12-03)
- Russian-speaking travelers: prioritize an explanation in Russian of how to pay in RUB using Russian bank applications where an approved, lawful, operational payment provider supports the customer's bank. Do not infer that all Russian banks or cards work. RUB acceptance and bank-specific coverage must be verified with an actual approved payment flow before the bot advertises them as available. Until verified, offer a human confirmation of supported options, not a promise.
- Payment methods are configuration records with currency, provider, supported banks/countries, quote currency, settlement currency, exchange-rate timestamp/expiry, fees, deposit policy, refund terms, last verified date, and operational state (candidate/tested/live/suspended). Only current live methods may be offered as confirmed. No hardcoded exchange rates or fabricated QR codes. Observe applicable provider, banking, sanctions and compliance requirements; no routing around restrictions. Never ask for banking credentials, card details, OTPs, or screenshots containing sensitive data. Use only authorized booking/payment links, verify receipt through approved reconciliation or staff, and never mark paid on a screenshot alone.
- Maintain usual 30% deposit after confirmed quote and availability, unless booking-specific terms differ. Show transparent total, currency, deposit and applicable fees before payment; distinguish payment in RUB from VND accounting. Never claim automatic reconciliation before integration has been verified.
- Social community network: maintain a curated registry of company-owned or authorized public profiles, groups, guides and media, with platform, exact verified URL, language, destination, topic, purpose, status, and last checked date. Candidate channels include Telegram community, WhatsApp human support, website/Russian landing pages, X, Threads, Facebook, TikTok, YouTube (if an owned channel is verified), VK, Dzen, Pikabu, OK and LINE where official accounts exist. Do not invent accounts, links or ownership.
- Recommend one or two relevant resources only after giving a useful answer, for example destination videos, trip reviews, a local discussion community, or a verified guide. Russian-language community links take priority for RU/CIS users; other language channels match the traveler. Do not force social follows or redirect unnecessarily. Distinguish community links from the Telegram assistant and human support. Use only consented media, no private chat data or unsolicited promotional messages.
- Social discovery architecture: website and owned public profiles link back to authoritative destination guides and the existing assistant via platform-permitted links and validated deep-link source codes. Keep WhatsApp human-operated. Use aggregate first-party attribution where feasible without exposing individual customer identity; do not use spam, artificial engagement, or automatic cross-posting without approval. Public content supports SEO/GEO/AEO; private Telegram conversations are not indexed or published.
- QA: test a Russian bank payment question when RUB is not live, a supported-bank case using approved test fixtures, stale quotes, refund queries, phishing/credential requests, relevant social recommendations and unavailable links, and a traveler who does not wish to follow any channel. All payment and social promises require evidence.
- Batch detailed payment/channel data validation with the upcoming Grok research and current Admin records. This section defines requirements, not a claim of live payment or social integration.
