# ISOLATED PREVIEW ONLY — DO NOT MERGE OR PROMOTE
This disposable branch intentionally has a minimal standalone tree, excluding Telegram, booking, credentials and the production website. It tests only Vercel routing and optional webhook challenge verification for Adapter v0.5; not the full adapter. The production branch must remain untouched. Never connect Meta until POST ingestion, authentication, isolated persistence and safety are separately verified. No configuration secrets are committed. Do not add customer data. Use the branch only as a Preview. Tests: npm test.

## V4 fixed smoke
Pinned CI-tested modules from Telegram main c65c47da35e8af8a36bcb9ac04cc893829afae94. GET /api/wa-ai-v4-smoke runs fixed synthetic fixtures only, no request input, real model, database or outbound send. Signed Meta webhook stays unchanged and discards payloads. No production credentials needed or used by smoke. Never merge/promote this branch.

## Staging database probe
GET /api/wa-db-staging-probe forwards a Vercel-issued workload identity to one fixed read-only Supabase Staging Edge Function. No browser-supplied query parameters, secret disclosure, state mutation, production calls or paid AI. Supabase verifies signed preview project/team identity; this is project-level, not branch-level authentication. Only a non-sensitive DB marker is accessible. Actual live response must be checked before claiming runtime acceptance.

## Coexistence inspection only
GET /api/wa-coexistence-check uses fixed app/config IDs provided by the owner and Meta's SDK. Version v5 launch based on current integration references; official full v5 documentation inaccessible at review time. No callback data captured, no token exchange, no backend registration. The owner must stop before granting asset permissions or connecting a number. Meta may deny access or require allowed domains/SDK settings. Public preview alias exposes the diagnostic, not a private admin panel; no privileged action endpoints are added. Do not promote. No production modifications.
