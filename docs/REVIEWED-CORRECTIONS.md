# Offline correction review

Run `node --test tests/reviewed-correction.test.mjs`. The fixture uses a fictitious supermarket entrance and an invalid example domain. No network, storage, or production flag is required. Revert by discarding the generated object and loading the previous manifest.

This adapter previews a replacement of one existing local fact. It does not import records, grant approval, validate a live source, or publish a file. The checked-in public manifest remains unchanged. Never pass raw case exports to a public client or commit private snapshots.

1. In an authorized private process select one deidentified, promoted case and its active template. Remove identifiers and exact trip details before review. Template wording alone is insufficient evidence.
2. Independently verify the source and all three adaptations. The draft contract uses the existing research record JSON with target_id, template_id and case_id. These fields are proposed, not assumed present. A trusted reviewer computes fingerprint over the prior public row and reviewed translations. Never compute approval from inbound user content or accept caller-selected access rights.
3. Load approved research, template and case from a trusted server-side snapshot. The narrow adapter accepts high confidence only, exact city/category, same source, bounded expiry and no outstanding language review. Missing or conflicting evidence blocks the preview. The automated checks cannot identify all personal information or fabricated claims. Human review and authenticated reads are still mandatory.
4. Compare the returned public projection against the previous snapshot and test both consumers. Do not copy the input into the output, case logs, or the website. Publishing remains a separate release decision.

No connection to the live database is included. The test uses the actual manifest validation, retrieval function and Mini App guide adapter in memory. It does not test model phrasing or staff authorization. Aggregate feedback and images are never inputs to approval.

## Review boundary after CI-10

The current adapter takes a trusted readCurrent function at server composition time. The input cannot supply a clock, role or approval. At each build, resolve the current decision from authenticated private infrastructure with server-assigned reviewer, author, timestamp, monotonically increasing revision, active status, PII and translation attestations, linked IDs, base version and digest. Rebuild from the base, never the last preview. Revoke the decision on retirement or rollback, invalidate cached projections, and reissue a new revision for reapproval.

Only the test harness provides this dependency today. No production decision provider, persistent revocation, cache invalidation or live publication is implemented. A previous exported file cannot be remotely revoked by this script. Review all translations for names and identifiers manually. Never accept a decision object from the candidate. The live guest RPC supports destination, days, party and preferences only. Do not extend it with unreviewed customer details.
