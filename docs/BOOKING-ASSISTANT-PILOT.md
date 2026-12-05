# Booking Assistant — owner pilot implementation
## Current implementation
- Booking draft core: booking-draft.mjs, tests/booking-draft.test.mjs (12 mock assertions passed).
- Telegram prototype: api/telegram.js, commits aefff8d and fe7f30a. Owner-only, authenticated private chat, no real booking, no payment, no external Admin writes. Commands /booking tour, /booking transfer, /booking_status, /booking_review, /booking_cancel.
- Multiple messages retain explicit facts; missing fields listed; edit invalidates prior review. No inference of ambiguous dates or party composition. Sensitive input in an active draft is blocked before normal AI routing.
- 14 isolated chat checks and 12 simulated webhook checks passed on aefff8d; targeted sensitive-data guard passed on fe7f30a. These are local/mock checks, not Telegram production acceptance.
- Temporary in-memory context has a six-hour TTL and can be lost across serverless instances. No guarantee of durable drafts; use fictional details during testing.
## Existing Admin integration evidence
Main website app/api/phu-quoc-booking-request/route.ts (blob 4faf7b21874ee7a2ceba364575ab635be9e6c606) has existing rate-based intake and pending status handling. It computes amounts server-side, stores zero verified deposit until reconciliation, and requires guest name, contact, travel date and recognized tour code. This endpoint is Phu Quoc-specific; do not treat it as a general booking interface or call it for test data. Existing notification route app/api/booking-notifications/deliver/route.ts handles generic Admin alerts without guest PII.
## Required release gates
1. Private durable conversation/draft storage, authenticated user binding, revision compare-and-swap, deletion/expiry, minimal retention; test cold start and concurrent updates.
2. Natural language intake for free-form RU/EN/VI, explicit user review of extracted facts; distinguish requested guide language from support language and child age from ticket height rules.
3. Approved product/variant mapping and current price source; explicit price expiration, cancellation terms, inclusions, special deposit exceptions. No AI-generated price or payment destination.
4. Secure contact collection and consent, idempotent general Admin intake with source attribution; prove response receipt and Admin row, fail closed for unknown status. Avoid duplicate intake or reuse of partner codes for direct sales.
5. Supplier availability and payment reconciliation required before confirmed status; generate multilingual confirmation from authoritative fields, never from guest assertion. Existing Admin remains source of truth.
6. Add specific cruise, hotel, private/custom multi-day and transfer fields; verify regression and owner acceptance before public rollout.
7. Complete experience library source review, persistent privacy-minimized context, credential remediation, RU/EN quality and quota checks.
Production remains unchanged. No customer record was created by this implementation.
