import { readFileSync, writeFileSync, appendFileSync } from "node:fs";
import {
  exportSharedKnowledge,
  parseSharedKnowledgeSource,
  replaceSharedKnowledgeManifest,
  buildActivityLogPayload
} from "./export-shared-knowledge.mjs";

const MAX_RESPONSE_BYTES = 2_000_000;

// Exact source contract for the read-only pilot. This is not an authorization
// grant: the future transport must authenticate the source independently.
// Reject missing or inconsistent metadata before touching the manifest.
// Revocations, complete snapshots and business lessons are outside this pilot.
export function assertRehearsalSourcePayload(data) {
  const fields = new Set(["schemaVersion","mode","snapshotComplete","allowEmptySnapshot","researchRecords","lessonBundles","revokedIds","candidateCount"]);
  if (!data || typeof data !== "object" || Array.isArray(data) ||
      Object.keys(data).some(key => !fields.has(key)) ||
      data.schemaVersion !== "gvs-learning-source-rehearsal-v1" ||
      data.mode !== "read_only_rehearsal" ||
      data.snapshotComplete !== false || data.allowEmptySnapshot !== false ||
      !Array.isArray(data.researchRecords) ||
      !Array.isArray(data.lessonBundles) || data.lessonBundles.length !== 0 ||
      !Array.isArray(data.revokedIds) || data.revokedIds.length !== 0 ||
      !Number.isSafeInteger(data.candidateCount) ||
      data.candidateCount !== data.researchRecords.length ||
      data.researchRecords.length > 200) {
    throw new Error("Invalid read-only pilot source contract");
  }
  return data;
}


export function assertTrustedHttpsUrl(rawUrl, allowedOrigins = [], allowedPaths = []) {
  let parsed;
  try {
    parsed = new URL(String(rawUrl || ""));
  } catch {
    throw new Error("Invalid endpoint URL");
  }
  if (parsed.protocol !== "https:") {
    throw new Error("Endpoint must use HTTPS");
  }
  if (parsed.username || parsed.password) {
    throw new Error("Endpoint URL must not contain credentials");
  }
  if (parsed.search || parsed.hash) {
    throw new Error("Endpoint URL must not contain query or fragment");
  }
  if (!Array.isArray(allowedOrigins) || allowedOrigins.length === 0) {
    throw new Error("Missing explicit LEARNING_ALLOWED_ORIGINS allowlist");
  }
  if (!allowedOrigins.includes(parsed.origin)) {
    throw new Error("Untrusted endpoint origin");
  }
  if (!Array.isArray(allowedPaths) || !allowedPaths.length || !allowedPaths.includes(parsed.pathname)) {
    throw new Error("Untrusted endpoint path");
  }
  return parsed.toString();
}

export function formatSafeOutput(key, value) {
  const k = String(key);
  const v = String(value);
  if (/[\r\n=\0]/.test(k) || /[\r\n\0]/.test(v)) {
    throw new Error(`Unsafe GitHub output value for ${k}`);
  }
  return `${k}=${v}\n`;
}

function writeOutput(key, value) {
  const line = formatSafeOutput(key, value);
  const outFile = process.env.GITHUB_OUTPUT;
  if (outFile) {
    appendFileSync(outFile, line);
  }
}

export async function readBoundedResponseText(res, maxBytes = MAX_RESPONSE_BYTES) {
  const contentLengthHeader = res.headers?.get?.("content-length");
  if (contentLengthHeader !== null && contentLengthHeader !== undefined) {
    const contentLength = Number(contentLengthHeader);
    if (Number.isFinite(contentLength) && contentLength > maxBytes) {
      throw new Error("Learning Engine export payload exceeds size limit");
    }
  }

  if (res.body && typeof res.body.getReader === "function") {
    const reader = res.body.getReader();
    const chunks = [];
    let total = 0;
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const buf = Buffer.isBuffer(value) ? value : Buffer.from(value);
        total += buf.byteLength;
        if (total > maxBytes) {
          await reader.cancel().catch(() => {});
          throw new Error("Learning Engine export payload exceeds size limit");
        }
        chunks.push(buf);
      }
    } finally {
      reader.releaseLock?.();
    }
    return Buffer.concat(chunks, total).toString("utf8");
  }

  const rawBody = typeof res.text === "function" ? await res.text() : JSON.stringify(await res.json());
  if (Buffer.byteLength(rawBody, "utf8") > maxBytes) {
    throw new Error("Learning Engine export payload exceeds size limit");
  }
  return rawBody;
}

export async function runDailySync({
  manifestPath = "shared-knowledge.js",
  exportUrl = process.env.LEARNING_EXPORT_URL,
  exportToken = process.env.LEARNING_EXPORT_TOKEN,
  activityLogUrl = process.env.LEARNING_ACTIVITY_URL,
  activityLogToken = process.env.LEARNING_ACTIVITY_TOKEN,
  activityWriteEnabled = process.env.LEARNING_ACTIVITY_WRITE_ENABLED === "1",
  allowedOrigins = process.env.LEARNING_ALLOWED_ORIGINS
    ? process.env.LEARNING_ALLOWED_ORIGINS.split(",").map((x) => x.trim()).filter(Boolean)
    : [],
  allowedPaths = process.env.LEARNING_ALLOWED_PATHS
    ? process.env.LEARNING_ALLOWED_PATHS.split(",").map((x) => x.trim()).filter(Boolean)
    : [],
  versionTag = process.env.LEARNING_VERSION_TAG || "sync",
  now = Date.now(),
  fetcher = fetch,
  readFile = (p) => readFileSync(p, "utf8"),
  writeFile = (p, content) => writeFileSync(p, content, "utf8"),
  emitOutput = writeOutput
} = {}) {
  // This branch is an offline rehearsal only. No real credential or network use.
  if (fetcher === globalThis.fetch || activityWriteEnabled) {
    throw new Error("Live Learning Engine transport disabled in rehearsal");
  }
  if (!exportToken) {
    throw new Error("Missing read-only Learning Engine export token");
  }
  const safeExportUrl = assertTrustedHttpsUrl(exportUrl, allowedOrigins, allowedPaths);

  const res = await fetcher(safeExportUrl, {
    method: "GET",
    redirect: "error",
    headers: {
      Authorization: `Bearer ${exportToken}`,
      Accept: "application/json"
    },
    signal: AbortSignal.timeout(15000)
  });

  if (!res.ok) {
    throw new Error(`Learning Engine source unavailable (HTTP ${res.status})`);
  }

  const rawBody = await readBoundedResponseText(res, MAX_RESPONSE_BYTES);

  let data;
  try {
    data = JSON.parse(rawBody);
  } catch {
    throw new Error("Invalid JSON from Learning Engine export");
  }

  assertRehearsalSourcePayload(data);

  const existingSource = readFile(manifestPath);
  const existingManifest = parseSharedKnowledgeSource(existingSource);
  const result = exportSharedKnowledge({
    researchRecords: data.researchRecords,
    lessonBundles: data.lessonBundles,
    revokedIds: Array.isArray(data.revokedIds) ? data.revokedIds : [],
    snapshotComplete: data.snapshotComplete === true,
    allowEmptySnapshot: data.allowEmptySnapshot === true,
    existingManifest,
    versionTag,
    now
  });

  emitOutput("changed", result.changed ? "true" : "false");
  emitOutput("version", result.manifest.version);
  emitOutput("record_count", result.manifest.records.length);
  emitOutput("today", result.today);

  if (result.changed) {
    const updatedSource = replaceSharedKnowledgeManifest(existingSource, result.manifest);
    writeFile(manifestPath, updatedSource);
  }

  if (activityWriteEnabled) {
    if (!activityLogUrl || !activityLogToken) {
      throw new Error("Missing separate activity log endpoint or token");
    }
    if (activityLogToken === exportToken) {
      throw new Error("Activity log write token must be separate from read-only export token");
    }
    const safeActivityUrl = assertTrustedHttpsUrl(activityLogUrl, allowedOrigins);
    const logEntry = buildActivityLogPayload({
      exportResult: result,
      action: result.changed ? "sync_manifest_prepared" : "sync_skipped_no_change"
    });
    const logRes = await fetcher(safeActivityUrl, {
      method: "POST",
      redirect: "error",
      headers: {
        Authorization: `Bearer ${activityLogToken}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(logEntry),
      signal: AbortSignal.timeout(10000)
    });
    if (!logRes.ok) {
      throw new Error(`Activity log write failed (HTTP ${logRes.status})`);
    }
  }

  return result;
}

// No CLI activation in this rehearsal. Use injected fixtures through node:test.
