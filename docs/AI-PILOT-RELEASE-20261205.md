# GoVietStay AI pilot — 2026-12-05

## Verified evidence
- Owner's authenticated Preview smoke test returned HTTP 200, model gpt-6-luna, 32 input and 20 output tokens.
- Smoke endpoint retired in source after successful connectivity. Old immutable deployments are NOT confirmed retired.
- Offline regression against fetched branch code: 27/27 checks passed (mocked API/quota, public knowledge lookup and freshness, webhook syntax, retired smoke handler). Not a live Telegram test or Redis integration test.

## Architecture
- Existing deterministic consultation, booking and pricing retain priority. AI is last resort for supported general planning in a verified private chat; no group AI, no live claims, no tools, no automated transactions.
- Model gpt-6-luna; 800-character customer input and 320 output-token cap; no conversation history sent; store:false does not imply zero provider retention.
- Shared Redis atomic quota: 30 attempts/day and 300/month (UTC). Denies calls if the counter is not configured, unavailable or exhausted; attempts counted even if OpenAI fails. This is a call limit, not a verified account-wide dollar hard cap.
- Redis configuration optional for code, required for paid pilot; no service provisioned or subscription purchased.
- Knowledge sources: P2-daily-money-records.json (63 records), medical_housing_records.json (91 records), both inspected. Five sourced supermarket entries P2-S3-009 through 013 promoted into public preview module; remaining 149 not imported. New short RU translations require native review. No private datasets or customer conversation records committed.

## Release blockers (do not merge or enable until cleared)
1. Confirm current Vercel Preview deployment and production isolation; connector previously returned 404.
2. Rotate exposed pilot secret and retire or restrict old immutable Preview deployments with paid smoke route; do not expose production Telegram token in future Preview projects. Review previously exposed Telegram token and rotate safely before launch.
3. Verify production webhook secret and production-only bot credentials. Use a dedicated test bot/secret for end-to-end Preview tests.
4. Configure and test shared quota storage without assuming any paid service is authorized. Confirm OpenAI account usage limits separately. AI defaults OFF and is Preview-only; no production activation implemented.
5. Review remaining research, source freshness, RU terminology, anonymized customer-derived patterns. Never copy identifiable conversations into public GitHub. Implement persistent privacy-minimized context if needed; currently old bot context is volatile.
6. Run full RU/EN integration regression on actual Preview and validate booking/admin handoff, costs, privacy, safety; compare all parallel feature branches before merge.
7. Implement reviewed production rollout and rollback; do not expose a paid public API until controls are verified.

Reproduce module regression: node --test tests/ai-consultant.test.mjs
