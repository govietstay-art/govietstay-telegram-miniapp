# GoVietStay AI-first workflow — staged refactor, 2026-12-07

## Contract
One channel-neutral conversation core; Telegram and future WhatsApp adapters share rules and verified knowledge. Preserve existing booking, pricing, Mini App, Supabase and Admin contracts. Do not rebuild or buy a new platform. The source of truth for executable conversation guidance is ai-first-core.js (version 20261207-v1).

## Rules and routing
- Help first, understand first, sell later. Never impersonate David. Answer the latest question in the user's language.
- Commands and exact booking field replies remain deterministic. A new question during booking is answered independently without changing the booking draft.
- One model request per eligible message, using a short allowlisted context and relevant approved evidence from existing lookup functions. No additional model call for classification. No live search in this slice.
- Do not invent fares, prices, opening hours, availability, visa requirements, weather or source checks. Do not automatically book, accept payments, promise refunds or confirm commitments.
- Keep the existing explicit guest opt-in and opt-out, private-chat restriction, webhook authentication and atomic quota reservation. Never send recognized sensitive data to the API; regex screening is not a complete PII anonymizer.
- Keep production flag OFF until live verification. GVS_AI_FIRST_ENABLED=1 enables the new route; GVS_AI_ENABLED=1 and existing consent/owner checks also required. No change to quota database or caps. Preview must use a dedicated test bot and verified secret. Production flag rollback returns to legacy routing.

## Acceptance gates before production
1. Execute node --test tests/*.test.mjs and webhook integration tests on the exact release candidate. Validate compatibility of legacy booking states and direct service-price routes, including interrupted booking and resumed drafts.
2. Replay Russian tester questions with actual provider and assess semantic answer quality, not just routing. Include Vietnamese, English, short follow-ups, language changes and failure paths.
3. Validate model compatibility, latency, token usage, actual quota enforcement, concurrent updates and deduplication. Review privacy and consent including redaction of personal details, protected-topic responses and no raw message logging.
4. Replace rigid 5-call guest limit only after agreeing a numeric shared cost ceiling, fair-use controls and testing the guest quota backend. Keep fail-closed budget reservation. A provider billing alert is not a hard cap.
5. Extend evidence retrieval beyond current narrow verified lookup; test freshness, relevance, source provenance, and approved public search for current facts. Add privacy-minimized durable conversational context; current slice preserves the existing draft and only supplies topic/location/pending to GPT, not a complete conversational history.
6. Integrate WhatsApp adapter with distinct channel/session identities, existing Meta controls, human handoff and nighttime schedule. No WhatsApp deployment yet.
7. Check earlier unresolved credential rotation and old Preview deployment restrictions before expanding access. Do not use production credentials on untrusted previews.
8. Roll out to owner test, then consented limited guests, then wider access only when measured tests pass and privacy notice/consent is reviewed.

## Verified scope
Core and regression tests committed to feature branch. 23 assertions replayed in a JS isolate using fetched exact files, mocked provider/quota and a lightweight assertion runner. This is not a native Node full-suite run, live Telegram, live OpenAI, actual billing, or production verification. No new paid calls made by these tests. No merge, production config or DB changes.

## References
- https://www.intercom.com/help/en/articles/10210126-provide-fin-ai-agent-with-specific-guidance
- https://www.intercom.com/help/en/articles/12495167-fin-procedures-explained
- https://developers.openai.com/api/docs/guides/latency-optimization

## v3 follow-up — 2026-12-07
- Exact multilingual identity and gratitude responses skip model and quota reservation; mixed questions still use AI. Consent remains unchanged.
- Short, unambiguous itinerary duration follow-ups in English, Russian and Vietnamese reuse existing allowlisted trip facts, including across cold instances. No raw transcript storage or new database schema.
- Existing quota is retained for paid requests. The production quota broker is not a monetary cap and guest quota backend source was not found at supabase/functions/gvs-guest-ai-session/index.ts in this repo. Before relaxing the five-request ceiling, verify the deployed guest quota function, shared atomic reservation, duplicate update handling and an agreed budget. Never bypass the broker or increase paid calls by default.
- Latest exact-branch source replay: 116/116 integration and regression assertions and 38/38 core/retrieval/syntax checks (154/154 total). In-memory JS runner, mocked network, no live provider or native CI result. New behavior is behind the existing AI-first flag. Live semantic quality, actual token charges, broader memory and production release remain unverified.
