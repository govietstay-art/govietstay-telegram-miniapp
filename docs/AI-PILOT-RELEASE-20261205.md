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

## Follow-up — 2026-12-05
- General itinerary requests may now reach GPT before generic tour boilerplate; sourced directory responses still precede paid calls. Corrected Russian direct-price service detection and payment inflections.
- Added owner-only production pilot code. It remains OFF unless explicitly enabled and configured with a verified webhook, matching private Telegram account, valid update ID, OpenAI key and shared quota. No public-customer AI mode is enabled. Production branch unchanged.
- Redis reservation now includes update-ID deduplication for 48 hours. This prevents a repeated paid request, not all duplicate Telegram deliveries. Real Redis atomicity and deployment configuration remain unverified.
- Replayed 20 webhook scenarios and 19 module checks against fetched code (39/39); reran 21/21 module tests after persisting new owner/itinerary checks. All network services mocked; no charge or customer messages generated. Previous 11/12 issue corrected.
- Existing GoVietStay database discovered via read-only schema inspection. No DB mutations, no new paid service, no privileged database credentials copied into Bot. Do not reuse core booking administrator credentials for AI quota.
- GitHub Vercel check for commit 411f68a reported success. Direct Vercel project/deployment access continues to return 404. Latest commit runtime not yet verified. No merge or production activation.
- Remaining: source review for 149 records, privacy/retention and persistent memory, real quota configuration, credential exposure remediation, verified live owner pilot, full public release checks and website/Mini App rollout.

## Quota implementation — 2026-12-05 (supersedes Redis runtime configuration)
- Applied Supabase migration gvs_ai_isolated_quota_v1: isolated gvs_ai_private schema, quota_state and paid_updates, service-role-only SECURITY INVOKER RPC. No changes to existing booking tables. RLS enabled; anon/authenticated cannot execute RPC or use private schema.
- Live SQL transaction test: first call allowed, duplicate and invalid IDs denied, daily 30 and monthly 300 caps enforced, UTC reset and 48h dedup expiry checked. Rolled back synthetic records; counters and dedup rows all zero. Concurrency design uses row lock; concurrent load test not performed. Security advisor INFO for RLS without policies is intentional deny-by-default; no public grants.
- Edge function gvs-ai-quota deployed ACTIVE v1; validates Vercel-signed JWT with pinned issuers, team ID, project name, subject, audience, expiry and environment. Supabase admin credential stays inside Edge Function, never in Vercel. No model calls from broker. Exact project ID pinning and actual signed-token verification still require live runtime check. No new subscription purchased.
- Bot now uses a single Supabase OIDC quota backend; Redis module retained only as old implementation/tests. No fallback to alternate store. Adapter passed 10/10 mocked checks. Paid smoke endpoint remains retired; revision 6 GET probes quota without reservation or AI call. Vercel GitHub status success for 018d90d, but deployment inspection 404 and direct endpoint fetch inaccessible from this session; end-to-end quota readiness NOT verified.
- Production/main untouched; owner-only pilot remains off pending verified webhook and owner identity, OpenAI key in correct environment, quota readiness, remediation of exposed pilot credentials/old deployments. No additional OpenAI usage generated by this work.

## Live Preview quota readiness — 2026-12-05 21:59 ICT
Owner supplied browser screenshot of branch alias /api/ai-smoke: diagnostic_revision=6, smoke_test_retired=true, preview_ok=true, quota_identity_present=true, quota_ready=true, paid_request=false. Vercel OIDC to Supabase broker and read-only RPC now verified on live Preview. SQL reservation behavior was separately verified in a rolled-back transaction. No paid request or production activation. Real Bot reservations, exact workload project ID pinning and production environment verification still pending.

## Live owner pilot — 2026-12-05 23:00 ICT
Production release 62acd9d initially returned HTTP 500; stable webhook restored by ed71f3d. Self-contained webhook Preview 153f27c returned OK in owner browser, then Production 1ede937 deployed successfully. Owner screenshot shows a natural Russian itinerary response at 23:00, and live Supabase quota query confirms one reservation at 16:00:51 UTC, day_calls=1 and month_calls=1. First end-to-end owner AI response accepted. This confirms one successful scenario, not full public release readiness or dollar billing. Remaining: multilingual multi-turn quality, knowledge expansion, payment/pending-context regression, credential exposure remediation, broader production regression and public rollout. No public AI activation.
