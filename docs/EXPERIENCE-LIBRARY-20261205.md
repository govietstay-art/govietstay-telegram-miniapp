# GoVietStay Experience Library — integration wave 1 (2026-12-05)

## Scope and provenance
- Company guidance: public-facing service principles paraphrased from GOS v1.0/v2.0 and previously agreed Trusted Local Support approach; not a copy of the internal operating manuals.
- John's Tours: 17 quote-only product records from feature/johns-only-phu-quoc-20261205, phu-quoc-catalog.js blob 73532965338b3645fbd167289ee764dd21cdb7c2. Preserves itineraries, language, inclusions and operational caveats. No Blue Waves entries, supplier net rates or customer-specific quotes.
- Existing practical guides: 14 selected general-planning/checklist records from feature/phase2c-daily-transport-20261204 knowledge.js blob 7cc0666162f5e082508f5b672b8b796827baaa87; 69 other guide records remain for review/integration, not all independently verified.
- 12 generalized reusable consultation scenarios from training.js blob d4bcbbc4bc10d68116d9bd5b4dbcb8a9c44e8094, not customer transcripts.
- Eight area-planning references distilled from P2-STAY-012 through P2-STAY-019; explicitly labeled guide-based reference, no rent figures or guarantees, expires 2027-03-04. Five existing sourced supermarket records now routed for owner testing.
- Private research staging: full 154 record IDs (63 daily_money, 91 medical_housing) imported from the two original JSON research sets into gvs_knowledge_private.research_records; allowlisted Q&A, public entity metadata, provenance and review dates. 99 source-marked verified, 43 reference, 12 unverified; all 154 pending editorial review and Russian language review. Source claims are not independently certified by this import. No public table grants, RLS enabled; even service_role has no read grant. No customer chat archive or booking data copied. No automatic runtime retrieval from staging yet.
## Runtime
- New deterministic responses restricted to explicitly configured authenticated owner in private chat; pending booking, quotes, payment and medical/visa intents retain priority. Existing AI uses GVS principles and selected destination notes, no live guarantees. No additional paid calls for deterministic tour/area/directory replies.
- Production remains at its previously verified owner pilot, not this branch. No public AI activation.
## Verification
- First integration: 11/11 isolated checks. Area and directory update: five targeted checks passed. Latest full webhook simulation: 18/19 initially passed; one case expected language to change on language-neutral tour code after prior English conversation; explicit Russian switch correctly changes code reply to Russian, and explicit English switch returns English. Actual runtime still requires Preview GET then owner acceptance. No paid requests made by mock tests.
## Remaining work
- Editorial source verification and safe retrieval of remaining Grok records, including medical, legal/visa, money and expiry controls; never interpret reference-only statements as current guaranteed facts.
- Merge remaining product/pricing/landing branches without overwriting the live webhook or bringing obsolete catalog items back; resolve source conflicts with approved public price master and admin.
- Private anonymized itinerary decision lessons (including cruise port return buffers, family mobility, weather alternatives and transport), persistent privacy-minimized conversation state, audited handoff/booking controls, multilingual review, exposed credential remediation, full owner acceptance and then public release.
