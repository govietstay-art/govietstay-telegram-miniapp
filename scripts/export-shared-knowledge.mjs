import { createHash } from "node:crypto";

const PII_OR_SECRET_RE =
  /(?:[\w.+-]+@[\w.-]+\.[a-z]{2,}|(?:\p{Nd}[\s().+\-]*){7,}|https?:\/\/(?:wa\.me|t\.me)\/|@\w+|\b(?:passport|otp|password|bearer|api[_ -]?key|secret|token|card number|cvv|net_revenue|supplier_fee|cost_vnd|margin|commission|wholesale|net rate|confidential|internal only|supplier|giá vốn|giá net|hoa hồng|chiết khấu nội bộ|nhà cung cấp|hợp đồng đối tác|nội bộ|số hộ chiếu|mật khẩu)\b|себестоимост|поставщик|марж[аиуе]|комисси|нетто|оптов|внутренн|конфиденциальн|договор\s+с\s+партн|паспорт|парол|телефон|(?:verification|security|authentication|one[- ]time)\s+code|код\s+(?:подтверждения|проверки|безопасности)|mã\s+(?:xác minh|xác thực|bảo mật)|驗證碼|验证码)/iu;

const HTTPS_URL_RE = /^https:\/\/[a-z0-9.-]+\.[a-z]{2,}(?:\/[^\s<>\"'?#]*)?$/i;
const SAFE_ID_RE = /^[A-Za-z0-9_-]+$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const ALLOWED_KINDS = new Set(["local", "culture"]);
const ALLOWED_TOPICS = new Set([
  "daily",
  "sim",
  "dining",
  "shopping",
  "connectivity",
  "delivery",
  "etiquette",
  "consultation",
  "booking_outcome",
  "incident_handling",
  "market_psychology",
  "itinerary_design",
  "customer_feedback",
  "founder_knowledge",
  "corrected_error",
  "market_research",
  "general"
]);

function cleanText(value) {
  return String(value ?? "")
    .normalize("NFKC")
    .replace(/\p{Cf}/gu, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function isValidIsoDay(day) {
  if (typeof day !== "string" || !DATE_RE.test(day)) return false;
  const parsed = Date.parse(`${day}T00:00:00Z`);
  return Number.isFinite(parsed) && new Date(parsed).toISOString().slice(0, 10) === day;
}

export function todayIct(now = Date.now()) {
  if (!Number.isFinite(now)) throw new Error("Invalid clock");
  return new Date(now + 7 * 3600000).toISOString().slice(0, 10);
}

export function hasSensitiveOrInternalData(text) {
  const normalized = cleanText(text);
  if (!normalized) return false;
  if (/[<>]/.test(normalized)) return true;
  if (/https?:\/\/[^/\s]*@/.test(normalized)) return true;
  if (PII_OR_SECRET_RE.test(normalized)) return true;
  return false;
}

export function isValidPublicHttpsSource(source) {
  if (typeof source !== "string") return false;
  const s = source.trim();
  if (!HTTPS_URL_RE.test(s)) return false;
  if (/wa\.me|t\.me|bit\.ly|tinyurl|pay\.|checkout|localhost|127\.0\.0\.1|\.internal|\.local/i.test(s)) {
    return false;
  }
  return true;
}

export function isSafeMatchRegex(pattern) {
  if (typeof pattern !== "string") return false;
  const trimmed = pattern.trim();
  if (!trimmed || trimmed.length > 500) return false;
  if (/\((?:[^()\\]|\\.)*[+*](?:[^()\\]|\\.)*\)[+*{]/.test(trimmed)) return false;
  try {
    new RegExp(trimmed, "iu");
    return true;
  } catch {
    return false;
  }
}

export function contentDigest(record) {
  const canonical = [
    cleanText(record.en).toLowerCase(),
    cleanText(record.ru).toLowerCase(),
    cleanText(record.vi).toLowerCase(),
    cleanText(record.source).toLowerCase()
  ].join("|");
  return createHash("sha256").update(canonical).digest("hex");
}

function canonicalSortValue(val) {
  if (Array.isArray(val)) return val.map(canonicalSortValue);
  if (val && typeof val === "object") {
    const sorted = {};
    for (const key of Object.keys(val).sort()) {
      if (val[key] !== undefined) sorted[key] = canonicalSortValue(val[key]);
    }
    return sorted;
  }
  return val;
}

export function canonicalManifestDigest(records) {
  const sorted = [...records].sort((a, b) => String(a.id).localeCompare(String(b.id), "en"));
  return createHash("sha256")
    .update(JSON.stringify(sorted.map(canonicalSortValue)))
    .digest("hex");
}

export function locateSharedKnowledgeManifest(sourceText) {
  const src = String(sourceText || "");
  const assignRe = /globalThis\.GVS_SHARED_KNOWLEDGE\s*=\s*/g;
  const match = assignRe.exec(src);
  if (!match) throw new Error("Missing globalThis.GVS_SHARED_KNOWLEDGE assignment");

  const start = src.indexOf("{", match.index + match[0].length);
  if (start === -1) throw new Error("Missing manifest JSON object");

  let depth = 0;
  let inString = false;
  let escaped = false;
  let end = -1;

  for (let i = start; i < src.length; i++) {
    const ch = src[i];
    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (ch === "\\") {
        escaped = true;
      } else if (ch === '"') {
        inString = false;
      }
      continue;
    }
    if (ch === '"') {
      inString = true;
    } else if (ch === "{") {
      depth++;
    } else if (ch === "}") {
      depth--;
      if (depth === 0) {
        end = i + 1;
        break;
      }
    }
  }

  if (end === -1) throw new Error("Unterminated manifest JSON object");
  const manifest = JSON.parse(src.slice(start, end));
  return {
    manifest,
    prefix: src.slice(0, start),
    suffix: src.slice(end)
  };
}

export function parseSharedKnowledgeSource(sourceText) {
  return locateSharedKnowledgeManifest(sourceText).manifest;
}

export function replaceSharedKnowledgeManifest(existingSourceText, manifest) {
  const { prefix, suffix } = locateSharedKnowledgeManifest(existingSourceText);
  return `${prefix}${JSON.stringify(manifest, null, 2)}${suffix}`;
}

export function normalizeLessonFromCase({ replyCase, template, tourFamily }) {
  if (!replyCase || !template) return { ok: false, reason: "missing_case_or_template" };
  if (replyCase.status === "revoked" || template.active !== true) {
    return { ok: false, reason: "revoked_or_inactive_template", suppress: true };
  }
  if (!template.source_case_id || template.source_case_id !== replyCase.id) {
    return { ok: false, reason: "case_template_mismatch" };
  }
  if (replyCase.tour_family_id && (!tourFamily || tourFamily.id !== replyCase.tour_family_id)) {
    return { ok: false, reason: "missing_or_mismatched_tour_family" };
  }
  if (tourFamily) {
    if (tourFamily.approved_by_owner !== true) return { ok: false, reason: "unapproved_tour_family" };
    if (tourFamily.price_volatile === true) return { ok: false, reason: "price_volatile_excluded" };
  }

  const meta =
    replyCase.variables && typeof replyCase.variables === "object" ? replyCase.variables : {};
  const adaptation =
    meta.public_adaptation && typeof meta.public_adaptation === "object"
      ? meta.public_adaptation
      : null;

  if (!adaptation) {
    return { ok: false, reason: "missing_public_adaptation" };
  }

  const id = cleanText(adaptation.id || meta.knowledge_id);
  const articleId = cleanText(adaptation.articleId || meta.article_id || id);
  const suppressMeta = id ? { id, articleId } : null;

  if (meta.revoked === true || adaptation.revoked === true) {
    return { ok: false, reason: "revoked", suppress: true, ...suppressMeta };
  }
  if (meta.contains_pii === true || adaptation.contains_pii === true) {
    return { ok: false, reason: "pii_flagged", suppress: true, ...suppressMeta };
  }
  if (meta.contains_pii !== false || adaptation.contains_pii !== false) {
    return { ok: false, reason: "missing_pii_attestation" };
  }
  if (
    (meta.audience !== undefined && meta.audience !== "public") ||
    adaptation.audience !== "public"
  ) {
    return { ok: false, reason: "non_public_audience", suppress: true, ...suppressMeta };
  }
  if (meta.ru_review_needed !== false) return { ok: false, reason: "ru_review_pending" };
  if (!meta.author_staff_id || !meta.reviewer_staff_id) {
    return { ok: false, reason: "missing_reviewer" };
  }
  if (meta.author_staff_id === meta.reviewer_staff_id) {
    return { ok: false, reason: "reviewer_not_independent" };
  }
  if (!id || !SAFE_ID_RE.test(id) || id === replyCase.id || id.includes(String(replyCase.id))) {
    return { ok: false, reason: "missing_or_unsafe_public_id" };
  }
  if (!isValidPublicHttpsSource(adaptation.source)) {
    return { ok: false, reason: "missing_public_https_source" };
  }

  return {
    ok: true,
    record: {
      id,
      articleId,
      kind: adaptation.kind || "culture",
      category: adaptation.category || undefined,
      city: adaptation.city || "national",
      topic: adaptation.topic || "consultation",
      audience: "public",
      contains_pii: false,
      status: "source_checked_adaptation",
      source: adaptation.source,
      checked: meta.checked,
      reviewBy: meta.review_by,
      ru_review_needed: meta.ru_review_needed,
      review_status: replyCase.status === "approved" ? "approved" : replyCase.status || "pending",
      revoked: false,
      author_staff_id: meta.author_staff_id,
      reviewer_staff_id: meta.reviewer_staff_id,
      title: adaptation.title || { en: "", ru: "", vi: "" },
      en: adaptation.en || "",
      ru: adaptation.ru || "",
      vi: adaptation.vi || "",
      keys: adaptation.keys || "",
      match: adaptation.match
    }
  };
}

function normalizeResearchCandidate(r, revokedSet) {
  const nested =
    r.public_adaptation && typeof r.public_adaptation === "object"
      ? r.public_adaptation
      : r.record?.public_adaptation && typeof r.record.public_adaptation === "object"
        ? r.record.public_adaptation
        : r.record && typeof r.record === "object"
          ? r.record
          : null;

  const base = nested || r;
  const id = cleanText(base.id || r.id);
  const articleId = cleanText(base.articleId || r.articleId || id);

  const topRevoked = r.revoked === true || r.review_status === "revoked" || r.status === "revoked";
  const nestedRevoked =
    base !== r && (base.revoked === true || base.review_status === "revoked" || base.status === "revoked");
  const revoked = topRevoked || nestedRevoked || revokedSet.has(id) || revokedSet.has(articleId);

  const topAudience = r.audience;
  const nestedAudience = base !== r ? base.audience : undefined;
  const audienceMismatch =
    topAudience !== undefined && nestedAudience !== undefined && topAudience !== nestedAudience;
  const audience = audienceMismatch ? "__conflict__" : topAudience ?? nestedAudience;

  const topPii = r.contains_pii;
  const nestedPii = base !== r ? base.contains_pii : undefined;
  const piiFlagged = topPii === true || nestedPii === true;
  const contains_pii = piiFlagged ? true : topPii !== undefined && nestedPii !== undefined && topPii !== nestedPii ? undefined : (topPii ?? nestedPii);

  const hasTopDates = r.source_verified !== undefined || r.recheck_by !== undefined;
  const checkedConflict =
    hasTopDates &&
    base !== r &&
    base.checked !== undefined &&
    r.source_verified !== undefined &&
    base.checked !== r.source_verified;
  const reviewByConflict =
    hasTopDates &&
    base !== r &&
    base.reviewBy !== undefined &&
    r.recheck_by !== undefined &&
    base.reviewBy !== r.recheck_by;

  const reviewStatusConflict =
    base !== r &&
    r.review_status !== undefined &&
    base.review_status !== undefined &&
    r.review_status !== base.review_status;

  const ruReviewConflict =
    base !== r &&
    r.ru_review_needed !== undefined &&
    base.ru_review_needed !== undefined &&
    r.ru_review_needed !== base.ru_review_needed;

  return {
    ...base,
    id,
    articleId,
    category: base.category ?? r.category,
    checked: base !== r ? r.source_verified : r.source_verified ?? base.checked,
    reviewBy: base !== r ? r.recheck_by : r.recheck_by ?? base.reviewBy,
    ru_review_needed: base !== r ? r.ru_review_needed : r.ru_review_needed ?? base.ru_review_needed,
    review_status: base !== r ? r.review_status : r.review_status ?? base.review_status,
    revoked,
    audience,
    contains_pii,
    author_staff_id: r.author_staff_id ?? base.author_staff_id,
    reviewer_staff_id: r.reviewer_staff_id ?? base.reviewer_staff_id,
    _metaConflict: checkedConflict || reviewByConflict || reviewStatusConflict || ruReviewConflict
  };
}

function shouldSuppressBaseline(cand) {
  if (!cand || typeof cand !== "object") return false;
  if (cand.revoked === true || cand.review_status === "revoked" || cand.status === "revoked") return true;
  if (cand.contains_pii === true) return true;
  if (cand.audience !== undefined && cand.audience !== "public") return true;
  return false;
}

export function validateCandidateRecord(raw, { today, seenIds, seenArticles, seenDigests }) {
  if (!raw || typeof raw !== "object") return { ok: false, reason: "invalid_record" };
  if (raw._metaConflict) return { ok: false, reason: "metadata_override_conflict" };
  if (raw.revoked === true || raw.review_status === "revoked" || raw.status === "revoked") {
    return { ok: false, reason: "revoked" };
  }
  if (raw.contains_pii !== false) return { ok: false, reason: "pii_not_cleared" };
  if (raw.review_status !== "approved") return { ok: false, reason: "not_approved" };
  if (raw.audience !== "public") return { ok: false, reason: "non_public_audience" };
  if (raw.ru_review_needed !== false) return { ok: false, reason: "ru_review_pending" };
  if (!raw.author_staff_id || !raw.reviewer_staff_id) return { ok: false, reason: "missing_reviewer" };
  if (raw.author_staff_id === raw.reviewer_staff_id) {
    return { ok: false, reason: "reviewer_not_independent" };
  }

  if (!ALLOWED_KINDS.has(raw.kind)) return { ok: false, reason: "invalid_kind" };
  if (!isValidPublicHttpsSource(raw.source)) return { ok: false, reason: "invalid_source" };

  if (!isValidIsoDay(raw.checked) || !isValidIsoDay(raw.reviewBy)) {
    return { ok: false, reason: "invalid_dates" };
  }
  if (raw.checked > today) return { ok: false, reason: "future_checked_date" };
  if (raw.reviewBy <= today || raw.reviewBy <= raw.checked) {
    return { ok: false, reason: "expired_or_invalid_window" };
  }

  const id = cleanText(raw.id);
  const articleId = cleanText(raw.articleId || raw.id);
  const city = cleanText(raw.city || "national");
  if (!id || !articleId || !city || !SAFE_ID_RE.test(id) || !SAFE_ID_RE.test(articleId)) {
    return { ok: false, reason: "invalid_id_or_article_id" };
  }
  if (
    seenIds.has(id) ||
    seenArticles.has(articleId) ||
    seenIds.has(articleId) ||
    seenArticles.has(id)
  ) {
    return { ok: false, reason: "duplicate_id" };
  }

  const en = cleanText(raw.en);
  const ru = cleanText(raw.ru);
  const vi = cleanText(raw.vi);
  const keys = cleanText(raw.keys);
  if (!en || !ru || !vi || !keys) {
    return { ok: false, reason: "incomplete_multilingual_or_keys" };
  }

  let category;
  let topic;
  let match;
  if (raw.kind === "local") {
    category = cleanText(raw.category);
    if (!category) return { ok: false, reason: "missing_local_category" };
    if (raw.topic !== undefined) {
      topic = cleanText(raw.topic);
      if (!ALLOWED_TOPICS.has(topic)) return { ok: false, reason: "invalid_topic" };
    }
    if (typeof raw.match === "string" && raw.match.trim()) {
      match = raw.match.trim();
      if (!isSafeMatchRegex(match)) return { ok: false, reason: "invalid_match_regex" };
    }
  } else {
    topic = cleanText(raw.topic || "general");
    if (!ALLOWED_TOPICS.has(topic)) return { ok: false, reason: "invalid_topic" };
    if (raw.category !== undefined) category = cleanText(raw.category);
    match = String(raw.match || "").trim();
    if (!match || !isSafeMatchRegex(match)) return { ok: false, reason: "invalid_or_missing_culture_match" };
  }

  const title = {
    en: cleanText(raw.title?.en),
    ru: cleanText(raw.title?.ru),
    vi: cleanText(raw.title?.vi)
  };
  if (!title.en || !title.ru || !title.vi) return { ok: false, reason: "incomplete_title" };

  const fieldsToScan = [
    id,
    articleId,
    city,
    category || "",
    topic || "",
    raw.source,
    match || "",
    keys,
    title.en,
    title.ru,
    title.vi,
    en,
    ru,
    vi
  ];
  if (fieldsToScan.some(hasSensitiveOrInternalData)) {
    return { ok: false, reason: "pii_or_internal_data_detected" };
  }

  const digest = contentDigest({ en, ru, vi, source: raw.source });
  if (seenDigests.has(digest)) return { ok: false, reason: "duplicate_content" };

  seenIds.add(id);
  seenArticles.add(articleId);
  seenDigests.add(digest);

  const out = {
    id,
    articleId,
    kind: raw.kind,
    ...(category ? { category } : {}),
    city,
    ...(topic ? { topic } : {}),
    status: "source_checked_adaptation",
    source: raw.source.trim(),
    checked: raw.checked,
    reviewBy: raw.reviewBy,
    title,
    en,
    ru,
    vi,
    keys,
    ...(match ? { match } : {})
  };

  return { ok: true, record: out };
}

export function exportSharedKnowledge({
  researchRecords = [],
  lessonBundles = [],
  revokedIds = [],
  snapshotComplete = false,
  allowEmptySnapshot = false,
  existingManifest = null,
  versionTag = "sync",
  now = Date.now()
}) {
  const today = todayIct(now);
  const existingRecords = Array.isArray(existingManifest?.records) ? existingManifest.records : [];
  const revokedSet = new Set(revokedIds.map((x) => cleanText(x)).filter(Boolean));
  const suppressedIds = new Set(revokedSet);
  const suppressedArticles = new Set(revokedSet);

  for (const prev of existingRecords) {
    const pId = cleanText(prev?.id);
    const pArt = cleanText(prev?.articleId || prev?.id);
    if (revokedSet.has(pId) || revokedSet.has(pArt)) {
      if (pId) suppressedIds.add(pId);
      if (pArt) suppressedArticles.add(pArt);
    }
  }

  if (snapshotComplete !== true && existingRecords.length === 0) {
    throw new Error("Incomplete snapshot with no baseline manifest");
  }
  if (
    snapshotComplete === true &&
    researchRecords.length === 0 &&
    lessonBundles.length === 0 &&
    existingRecords.length > 0 &&
    allowEmptySnapshot !== true
  ) {
    throw new Error("Refusing to clear existing knowledge on empty API payload without allowEmptySnapshot=true");
  }

  const seenIds = new Set();
  const seenArticles = new Set();
  const seenDigests = new Set();
  const accepted = [];
  const rejected = [];
  const candidates = [];

  for (const r of researchRecords) {
    const cand = normalizeResearchCandidate(r, revokedSet);
    if (shouldSuppressBaseline(cand)) {
      if (cand.id) suppressedIds.add(cand.id);
      if (cand.articleId) suppressedArticles.add(cand.articleId);
    }
    candidates.push(cand);
  }

  for (const bundle of lessonBundles) {
    const normalized = normalizeLessonFromCase(bundle);
    if (!normalized.ok) {
      if (normalized.suppress) {
        if (normalized.id) suppressedIds.add(normalized.id);
        if (normalized.articleId) suppressedArticles.add(normalized.articleId);
      }
      rejected.push({ id: normalized.id || "lesson_rejected", reason: normalized.reason });
      continue;
    }
    if (revokedSet.has(normalized.record.id) || revokedSet.has(normalized.record.articleId)) {
      suppressedIds.add(normalized.record.id);
      suppressedArticles.add(normalized.record.articleId);
      rejected.push({ id: normalized.record.id, reason: "revoked" });
      continue;
    }
    candidates.push(normalized.record);
  }

  for (const cand of candidates) {
    if ([cand.id, cand.articleId].some(id => suppressedIds.has(id) || suppressedArticles.has(id))) {
      rejected.push({ id: "suppressed", reason: "revoked_or_private_identity" });
      continue;
    }
    const res = validateCandidateRecord(cand, { today, seenIds, seenArticles, seenDigests });
    if (res.ok) accepted.push(res.record);
    else rejected.push({ id: cleanText(cand?.id) || "unknown", reason: res.reason });
  }

  for (const prev of existingRecords) {
    const prevId = cleanText(prev?.id);
    const prevArticle = cleanText(prev?.articleId || prev?.id);
    if (!prevId) continue;
    if (
      seenIds.has(prevId) ||
      seenArticles.has(prevArticle) ||
      seenIds.has(prevArticle) ||
      seenArticles.has(prevId)
    ) {
      continue;
    }
    if (
      suppressedIds.has(prevId) ||
      suppressedArticles.has(prevArticle) ||
      suppressedIds.has(prevArticle) ||
      suppressedArticles.has(prevId)
    ) {
      continue;
    }
    if (!isValidIsoDay(prev.reviewBy) || prev.reviewBy <= today) continue;

    const prevDigest = contentDigest({
      en: prev.en,
      ru: prev.ru,
      vi: prev.vi,
      source: prev.source
    });
    if (seenDigests.has(prevDigest)) continue;

    seenIds.add(prevId);
    seenArticles.add(prevArticle);
    seenDigests.add(prevDigest);
    accepted.push(prev);
  }

  accepted.sort((a, b) => String(a.id).localeCompare(String(b.id), "en"));

  const changed = canonicalManifestDigest(accepted) !== canonicalManifestDigest(existingRecords);
  const manifestHash = canonicalManifestDigest(accepted).slice(0, 8);
  const version = changed
    ? `${today.replaceAll("-", "")}-${versionTag}-${manifestHash}`
    : existingManifest?.version || `${today.replaceAll("-", "")}-${versionTag}-${manifestHash}`;

  const manifest = { version, records: accepted };
  const addedIds = accepted
    .filter((r) => !existingRecords.some((e) => e.id === r.id))
    .map((r) => r.id);
  const removedIds = existingRecords
    .filter((e) => !accepted.some((r) => r.id === e.id))
    .map((e) => e.id);

  return {
    changed,
    today,
    manifest,
    addedIds,
    removedIds,
    rejected
  };
}

export function buildActivityLogPayload({
  exportResult,
  action,
  prNumber = null,
  ciRunId = null,
  commitSha = null,
  previewBot = null,
  previewMiniApp = null,
  productionRelease = null
}) {
  return {
    entity_type: "learning_sync",
    entity_id: exportResult.manifest.version,
    action,
    payload: {
      version: exportResult.manifest.version,
      record_count: exportResult.manifest.records.length,
      added_ids: exportResult.addedIds,
      removed_ids: exportResult.removedIds,
      rejected_count: exportResult.rejected.length,
      pr_number: prNumber,
      ci_run_id: ciRunId,
      commit_sha: commitSha,
      preview_bot_release: previewBot,
      preview_miniapp_release: previewMiniApp,
      production_release: productionRelease
    }
  };
}