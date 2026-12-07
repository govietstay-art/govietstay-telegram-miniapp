# WhatsApp Night Assistant — acceptance checkpoint, 2026-12-07
Status: STAGING COMPONENTS ACCEPTED / PRODUCTION NO-GO.
## Verified evidence
- Telegram V4 upstream c65c47da35e8af8a36bcb9ac04cc893829afae94. Current main observed c65c47da35e8af8a36bcb9ac04cc893829afae94.
- CI run 47756858066: 68/68 tests, real isolated PostgreSQL, synthetic provider and delivery.
- Vercel preview commit a073e81e1445c6a2bfbb49f41a3aa9b5989bd086; operator screenshots verified V4 fixed smoke and read-only OIDC database probe (ok=true, oidc_verified=true, database_marker=true).
- Separate Supabase Free staging project chzwudzcocljcadlayus, PostgreSQL 17.12; no customer data copied. SQL shared quota daily/monthly and duplicate checks passed with rollback. Production quota is not connected.
- Operator screenshot 2026-12-07 13:13 ICT: one-shot V4 real Responses request HTTP 200, model_attempted=true, claimed=true, input 659/output 83 tokens, Russian answer begins "GoVietStay помогает путешественникам". Full answer not visible; no semantic quality sign-off. Previous 401 occurred with first key; no automatic retry; operator replaced staging key and one explicit reset. Verified cloud claimed=true, enabled=false, day_calls=0, month_calls=0. Keep one-shot locked; no new spend.
## Actual transport / eligibility gates
- Signed Meta test notification previously acknowledged on preflight; preflight discards payloads. It does not implement actual received customer messages or outbound delivery.
- Test WABA 1140996528436581; test phone ID 1473781245814642. Never use business phone or real WABA for tests. No independent verified recipient currently available per operator.
- No Meta account connector available in this session. Account-specific coexistence eligibility, permissions, app mode, sender and test recipient are not verified.
- Meta official overview: https://developers.facebook.com/documentation/business-messaging/whatsapp/overview/ ; provider access: https://developers.facebook.com/docs/development/release/tech-providers . Coexistence is distinct from ordinary Cloud API registration. Do not migrate, deregister, delete the app account, import/sync history, scan a connection QR, enter an OTP or attach the existing phone without a separately reviewed coexistence plan and explicit operator approval.
- Next operator action: inspect current app WhatsApp Quickstart/API setup, specifically any Coexistence / Embedded Signup / Tech Provider status; read-only screenshot with access tokens/QR/phone/customer info obscured. If unavailable, confirm route through Meta support; no paid partner without approval.
## Remaining engineering gates
1. Implement and review actual authenticated WA worker, durable ingestion, event age/idempotency, consent and human takeover, verified inbound identity, restricted transport with recipient allowlist, 24h service window and no templates by default, final send gate, retention and incident/kill switch.
2. Real staging WhatsApp receipt and send with separate verified consenting test recipient only; no real business number in sandbox; no model charge without approved budget. Verify provider status and delivery, not only HTTP ACK.
3. Production shared quota broker with separate WA identity and preserved current Telegram counters requires reviewed migration and explicit approval. Never let Preview consume production quota.
4. Confirm Meta coexistence eligibility and operational constraints, backup/rollback, approved night hours, human takeover/echo handling, and separate Go-live approval.
No production changes or real send authorized by this checkpoint. No merge/promotion.
