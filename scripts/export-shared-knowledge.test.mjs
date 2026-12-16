import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import {
  exportSharedKnowledge,
  parseSharedKnowledgeSource,
  replaceSharedKnowledgeManifest,
  buildActivityLogPayload
} from "./export-shared-knowledge.mjs";
import {
  runDailySync,
  assertTrustedHttpsUrl,
  formatSafeOutput,
  readBoundedResponseText
} from "./run-daily-sync.mjs";

const NOW = Date.parse("2026-12-16T01:00:00Z"); // 2026-12-16 08:00 ICT

const PR28_PREFIX =
  "// Public, source-checked knowledge data only. Shared by the Bot and Mini App. No personal data.\nglobalThis.GVS_SHARED_KNOWLEDGE = ";

const PR28_SUFFIX = `;
(() => {
  const m = globalThis.GVS_SHARED_KNOWLEDGE;
  if (!m || !Array.isArray(m.records)) return;
  for (const r of m.records) Object.freeze(r);
  Object.freeze(m.records);
  Object.freeze(m);
  globalThis.GVS_PUBLIC_ROWS = Object.freeze(
    m.records.map((r) => Object.freeze({ id: r.id, articleId: r.articleId, kind: r.kind, category: r.category, city: r.city, topic: r.topic }))
  );
  globalThis.GVS_MERGE_GUIDES = (existingGuides = [], shared = m, now = Date.now()) => {
    const today = new Date(now + 7 * 3600000).toISOString().slice(0, 10);
    const out = Array.isArray(existingGuides) ? [...existingGuides] : [];
    for (const r of shared.records || []) {
      if (r.reviewBy && today >= r.reviewBy) continue;
      if (!r.source || !r.en || !r.ru) continue;
      if (!out.some((g) => g.id === r.id)) {
        out.push({ id: r.id, sharedVersion: shared.version, source: r.source, sourceIds: [r.id], e: [r.en], r: [r.ru] });
      }
    }
    return out;
  };
})();
`;

const REAL_BASELINE_RECORDS = [
  {
    id: "P2-S3-008",
    articleId: "p2-food-delivery",
    kind: "local",
    category: "food_delivery",
    city: "national",
    topic: "daily",
    status: "source_checked_adaptation",
    source: "https://www.grab.com/vn/en/food/",
    checked: "2026-12-06",
    reviewBy: "2027-01-05",
    title: {
      en: "How to order food delivery in Vietnam?",
      ru: "Как заказать доставку еды во Вьетнаме?",
      vi: "Mở Grab, chọn Food và nhập địa chỉ giao hàng."
    },
    en: "Open Grab, choose Food and enter your delivery address. The app shows restaurants serving that address. Check available payment methods at checkout; cash on delivery is an option where offered.",
    ru: "Откройте Grab, выберите Food и укажите адрес доставки. Приложение покажет доступные рестораны. Способы оплаты проверьте при оформлении заказа; наличные при получении возможны, если этот вариант доступен.",
    vi: "Mở Grab, chọn Food và nhập địa chỉ giao hàng. Ứng dụng hiển thị quán phục vụ địa chỉ đó. Kiểm tra cách thanh toán khi đặt; có thể chọn tiền mặt nếu ứng dụng hỗ trợ.",
    keys: "Как заказать доставку еды во Вьетнаме? How to order food delivery in Vietnam? food_delivery GrabFood food delivery доставка еды giao đồ ăn"
  },
  {
    id: "P2-S3-010",
    articleId: "p2-market-dn",
    kind: "local",
    category: "supermarket",
    city: "dn",
    topic: "daily",
    status: "source_checked_adaptation",
    source: "https://lottemart.com.vn/he-thong/",
    checked: "2026-12-06",
    reviewBy: "2027-01-05",
    title: {
      en: "Da Nang: where to buy groceries and essentials?",
      ru: "Дананг: где купить продукты и бытовые товары?",
      vi: "LOTTE MART Đà Nẵng"
    },
    en: "LOTTE MART Da Nang: 6 Nại Nam.",
    ru: "LOTTE MART Da Nang: Nại Nam, 6.",
    vi: "LOTTE MART Đà Nẵng: 06 Nại Nam.",
    keys: "Дананг: где купить продукты и бытовые товары? Da Nang: where to buy groceries and essentials? supermarket LOTTE MART supermarket grocery siêu thị супермаркет"
  },
  {
    id: "P2-S4-020",
    articleId: "p2-sim-viettel",
    kind: "local",
    category: "sim",
    city: "national",
    topic: "sim",
    status: "source_checked_adaptation",
    source: "https://viettel.vn/sim-du-lich",
    checked: "2026-12-06",
    reviewBy: "2027-01-05",
    title: {
      en: "Where to buy a tourist SIM in Vietnam?",
      ru: "Где купить туристическую SIM-карту во Вьетнаме?",
      vi: "Mua SIM du lịch Viettel ở đâu?"
    },
    en: "Use an official Viettel store or airport counter with your original passport for registration.",
    ru: "Покупайте SIM-карту в официальном салоне Viettel или в аэропорту с оригиналом паспорта.",
    vi: "Mua SIM tại cửa hàng Viettel chính thức hoặc quầy sân bay kèm hộ chiếu gốc.",
    keys: "sim esim vietel tourist sim сим карта"
  },
  {
    id: "p4-dn-ordering-practical",
    articleId: "p4-dn-ordering-practical",
    kind: "culture",
    city: "dn",
    topic: "dining",
    status: "source_checked_adaptation",
    source: "https://visitdanang.travel/en/what-to-eat-in-da-nang-top-famous-specialties-and-reputable-addresses-5433",
    checked: "2026-12-09",
    reviewBy: "2027-03-09",
    title: {
      en: "How to order local food and seafood in Da Nang",
      ru: "Как заказывать местную еду и морепродукты в Дананге",
      vi: "Cách gọi món địa phương và hải sản ở Đà Nẵng"
    },
    en: "Before ordering seafood, ask whether the price is per kilogram or per plate, then ask for the full total including preparation.",
    ru: "Перед заказом морепродуктов уточните, указана ли цена за килограмм или за порцию, затем спросите полную сумму вместе с приготовлением.",
    vi: "Trước khi gọi hải sản, hỏi giá tính theo ký hay theo đĩa, sau đó hỏi tổng tiền gồm cả phí chế biến.",
    keys: "How do I order seafood in Da Nang? Дананг как заказать морепродукты Đà Nẵng gọi hải sản",
    match: "order\\s+seafood.*da\\s*nang"
  }
];

const PR28_SHARED_JS = `${PR28_PREFIX}${JSON.stringify(
  { version: "20261215-dining-v3", records: REAL_BASELINE_RECORDS },
  null,
  2
)}${PR28_SUFFIX}`;

// Real fixtures from Issue #8 comment 7761218551 (pending by default)
const REAL_FIXTURE_P2_S3_010 = {
  id: "P2-S3-010",
  review_status: "pending",
  source_verified: "2026-12-06",
  recheck_by: "2027-01-05",
  ru_review_needed: true,
  public_adaptation: {
    id: "P2-S3-010",
    articleId: "p2-market-dn",
    kind: "local",
    category: "supermarket",
    city: "dn",
    topic: "daily",
    source: "https://lottemart.com.vn/he-thong/",
    title: {
      en: "Da Nang: where to buy groceries and essentials?",
      ru: "Дананг: где купить продукты и бытовые товары?",
      vi: "LOTTE MART Đà Nẵng"
    },
    en: "LOTTE MART Da Nang: 6 Nại Nam.",
    ru: "LOTTE MART Da Nang: Nại Nam, 6.",
    vi: "LOTTE MART Đà Nẵng: 06 Nại Nam.",
    keys: "Дананг: где купить продукты и бытовые товары? Da Nang: where to buy groceries and essentials? supermarket LOTTE MART supermarket grocery siêu thị супермаркет",
    audience: "public",
    contains_pii: false
  }
};

const REAL_FIXTURE_P2_S3_008 = {
  id: "P2-S3-008",
  review_status: "pending",
  source_verified: "2026-12-06",
  recheck_by: "2027-01-05",
  ru_review_needed: true,
  public_adaptation: {
    id: "P2-S3-008",
    articleId: "p2-food-delivery",
    kind: "local",
    category: "food_delivery",
    city: "national",
    topic: "daily",
    source: "https://www.grab.com/vn/en/food/",
    title: {
      en: "How to order food delivery in Vietnam?",
      ru: "Как заказать доставку еды во Вьетнаме?",
      vi: "Cách đặt đồ ăn giao tận nơi tại Việt Nam"
    },
    en: "Open Grab, choose Food and enter your delivery address. The app shows restaurants serving that address. Check available payment methods at checkout; cash on delivery is an option where offered.",
    ru: "Откройте Grab, выберите Food и укажите адрес доставки. Приложение покажет доступные рестораны. Способы оплаты проверьте при оформлении заказа; наличные при получении возможны, если этот вариант доступен.",
    vi: "Mở Grab, chọn Food và nhập địa chỉ giao hàng. Ứng dụng hiển thị quán phục vụ địa chỉ đó. Kiểm tra cách thanh toán khi đặt; có thể chọn tiền mặt nếu ứng dụng hỗ trợ.",
    keys: "Как заказать доставку еды во Вьетнаме? How to order food delivery in Vietnam? food_delivery GrabFood food delivery доставка еды giao đồ ăn",
    audience: "public",
    contains_pii: false
  }
};

test("1. Simulated fixture preserves prefix/suffix and simulated guards", () => {
  const existing = parseSharedKnowledgeSource(PR28_SHARED_JS);
  assert.equal(existing.version, "20261215-dining-v3");
  assert.equal(existing.records.length, 4);

  const updated = replaceSharedKnowledgeManifest(PR28_SHARED_JS, existing);
  assert.equal(updated.startsWith(PR28_PREFIX), true);
  assert.equal(updated.endsWith(PR28_SUFFIX), true);

  const sandbox = {};
  vm.runInNewContext(updated, sandbox);
  assert.equal(Object.isFrozen(sandbox.GVS_SHARED_KNOWLEDGE), true);
  assert.equal(sandbox.GVS_PUBLIC_ROWS.length, 4);
  const guides = sandbox.GVS_MERGE_GUIDES([], sandbox.GVS_SHARED_KNOWLEDGE, NOW);
  assert.equal(guides.length, 4);
  assert.equal(guides.find((g) => g.id === "P2-S3-010")?.sharedVersion, "20261215-dining-v3");
});

test("2. Real #8 fixtures (P2-S3-010 & P2-S3-008): pending or missing reviewer yields 0 candidates and preserves baseline", () => {
  const existing = parseSharedKnowledgeSource(PR28_SHARED_JS);

  // Case A: Pending by default (7761218551)
  const resPending = exportSharedKnowledge({
    researchRecords: [REAL_FIXTURE_P2_S3_010, REAL_FIXTURE_P2_S3_008],
    snapshotComplete: false,
    existingManifest: existing,
    now: NOW
  });
  assert.equal(resPending.changed, false);
  assert.equal(resPending.manifest.version, "20261215-dining-v3");
  assert.equal(resPending.manifest.records.length, 4);
  assert.equal(resPending.rejected.length, 2);

  // Case B: Approved status but missing independent reviewer
  const noReviewer = {
    ...REAL_FIXTURE_P2_S3_010,
    review_status: "approved",
    ru_review_needed: false,
    author_staff_id: "staff_1"
  };
  const resNoReviewer = exportSharedKnowledge({
    researchRecords: [noReviewer],
    snapshotComplete: false,
    existingManifest: existing,
    now: NOW
  });
  assert.equal(resNoReviewer.changed, false);
  assert.equal(resNoReviewer.rejected[0].reason, "missing_reviewer");

  // Case C: Empty eligible set (7761181170 rehearsal) -> no-op, baseline preserved
  const resEmptyPartial = exportSharedKnowledge({
    researchRecords: [],
    lessonBundles: [],
    snapshotComplete: false,
    allowEmptySnapshot: false,
    existingManifest: existing,
    now: NOW
  });
  assert.equal(resEmptyPartial.changed, false);
  assert.equal(resEmptyPartial.manifest.records.length, 4);
});

test("3. Real #8 fixtures synthetic approved: no-op on unchanged data, narrow title-only update on P2-S3-008", () => {
  const existing = parseSharedKnowledgeSource(PR28_SHARED_JS);

  // Approved P2-S3-010 matching baseline -> no-op
  const approved010 = {
    ...REAL_FIXTURE_P2_S3_010,
    review_status: "approved",
    ru_review_needed: false,
    author_staff_id: "staff_a",
    reviewer_staff_id: "staff_b"
  };
  const resNoop = exportSharedKnowledge({
    researchRecords: [approved010],
    snapshotComplete: false,
    existingManifest: existing,
    now: NOW
  });
  assert.equal(resNoop.changed, false);
  assert.equal(resNoop.manifest.version, "20261215-dining-v3");

  // Approved P2-S3-008 with improved Vietnamese title -> narrow title-only diff
  const approved008 = {
    ...REAL_FIXTURE_P2_S3_008,
    review_status: "approved",
    ru_review_needed: false,
    author_staff_id: "staff_a",
    reviewer_staff_id: "staff_b"
  };
  const resTitleUpdate = exportSharedKnowledge({
    researchRecords: [approved010, approved008],
    snapshotComplete: false,
    existingManifest: existing,
    versionTag: "daily",
    now: NOW
  });
  assert.equal(resTitleUpdate.changed, true);
  assert.match(resTitleUpdate.manifest.version, /^20261216-daily-[a-f0-9]{8}$/);
  const rec008 = resTitleUpdate.manifest.records.find((r) => r.id === "P2-S3-008");
  assert.equal(rec008.title.vi, "Cách đặt đồ ăn giao tận nơi tại Việt Nam");
  // Ensure reviewer IDs are stripped from public output
  assert.equal("author_staff_id" in rec008, false);
  assert.equal("reviewer_staff_id" in rec008, false);
});

test("4. Revocation and privacy suppression: revoked, contains_pii=true, or non-public suppresses baseline including articleId aliases", () => {
  const existing = parseSharedKnowledgeSource(PR28_SHARED_JS);

  // Revoke by articleId alias + non-public update + PII-flagged update
  const nonPublic010 = {
    ...REAL_FIXTURE_P2_S3_010,
    audience: "staff",
    review_status: "approved",
    ru_review_needed: false,
    author_staff_id: "staff_a",
    reviewer_staff_id: "staff_b"
  };
  const pii008 = {
    ...REAL_FIXTURE_P2_S3_008,
    review_status: "approved",
    ru_review_needed: false,
    author_staff_id: "staff_a",
    reviewer_staff_id: "staff_b",
    public_adaptation: {
      ...REAL_FIXTURE_P2_S3_008.public_adaptation,
      contains_pii: true
    }
  };

  const res = exportSharedKnowledge({
    researchRecords: [nonPublic010, pii008],
    revokedIds: ["p2-sim-viettel"], // articleId alias for P2-S4-020
    snapshotComplete: false,
    existingManifest: existing,
    now: NOW
  });

  assert.equal(res.changed, true);
  assert.equal(res.manifest.records.some((r) => r.id === "P2-S3-010"), false);
  assert.equal(res.manifest.records.some((r) => r.id === "P2-S3-008"), false);
  assert.equal(res.manifest.records.some((r) => r.id === "P2-S4-020"), false);
  assert.equal(res.manifest.records.some((r) => r.id === "p4-dn-ordering-practical"), true);
});

test("5. Top-level authority cannot be overridden by nested JSON & canonical ordering prevents artificial version bumps", () => {
  const existing = parseSharedKnowledgeSource(PR28_SHARED_JS);

  // Nested JSON tries to claim approved & future reviewBy while top-level is pending
  const overrideAttempt = {
    id: "P2-S3-010",
    review_status: "pending",
    source_verified: "2026-12-06",
    recheck_by: "2027-01-05",
    ru_review_needed: true,
    author_staff_id: "staff_a",
    reviewer_staff_id: "staff_b",
    public_adaptation: {
      ...REAL_FIXTURE_P2_S3_010.public_adaptation,
      review_status: "approved",
      ru_review_needed: false,
      checked: "2026-12-15",
      reviewBy: "2027-06-01"
    }
  };

  const resOverride = exportSharedKnowledge({
    researchRecords: [overrideAttempt],
    snapshotComplete: false,
    existingManifest: existing,
    now: NOW
  });
  assert.equal(resOverride.changed, false);
  assert.equal(resOverride.rejected[0].reason, "metadata_override_conflict");

  // Reordering baseline records must NOT trigger changed=true
  const reversedExisting = {
    version: existing.version,
    records: [...existing.records].reverse()
  };
  const resReordered = exportSharedKnowledge({
    researchRecords: [],
    snapshotComplete: false,
    existingManifest: reversedExisting,
    now: NOW
  });
  assert.equal(resReordered.changed, false);
  assert.equal(resReordered.manifest.version, existing.version);
});

test("6. Lesson linkage: requires source_case_id, public_adaptation, safe public ID, no template.body fallback, and ReDoS check", () => {
  const existing = parseSharedKnowledgeSource(PR28_SHARED_JS);

  // Missing public_adaptation must NOT fall back to template.body
  const rawBodyAttempt = {
    replyCase: {
      id: "case-internal-999",
      status: "approved",
      variables: {
        audience: "public",
        contains_pii: false,
        ru_review_needed: false,
        author_staff_id: "a",
        reviewer_staff_id: "b",
        checked: "2026-12-15",
        review_by: "2027-03-01"
      }
    },
    template: {
      source_case_id: "case-internal-999",
      active: true,
      body: "Internal draft with raw price 500k"
    }
  };

  // ReDoS pattern in culture match must be rejected
  const redosLesson = {
    replyCase: {
      id: "case-internal-100",
      status: "approved",
      variables: {
        audience: "public",
        contains_pii: false,
        ru_review_needed: false,
        author_staff_id: "a",
        reviewer_staff_id: "b",
        checked: "2026-12-15",
        review_by: "2027-03-01",
        public_adaptation: {
          id: "p4-safe-lesson",
          articleId: "p4-safe-lesson",
          kind: "culture",
          city: "dn",
          topic: "dining",
          audience: "public",
          contains_pii: false,
          source: "https://visitdanang.travel/en/dining",
          title: { en: "Title", ru: "Заголовок", vi: "Tiêu đề" },
          en: "Safe advice",
          ru: "Безопасный совет",
          vi: "Lời khuyên an toàn",
          keys: "safe advice",
          match: "(a+)+"
        }
      }
    },
    template: {
      source_case_id: "case-internal-100",
      active: true,
      body: "unused"
    }
  };

  const res = exportSharedKnowledge({
    lessonBundles: [rawBodyAttempt, redosLesson],
    snapshotComplete: false,
    existingManifest: existing,
    now: NOW
  });
  assert.equal(res.changed, false);
  assert.equal(res.rejected[0].reason, "missing_public_adaptation");
  assert.equal(res.rejected[1].reason, "invalid_or_missing_culture_match");
});

test("7. Runner security: exact origin & path (no wildcard supabase.co, no query/hash), streaming byte cap, safe outputs", async () => {
  // Reject wildcard *.supabase.co when allowedOrigins is missing or doesn't match exact origin
  assert.throws(() => assertTrustedHttpsUrl("https://evil.supabase.co/functions/v1/export", []));
  assert.throws(() =>
    assertTrustedHttpsUrl(
      "https://proj.supabase.co/functions/v1/export?token=123",
      ["https://proj.supabase.co"],
      ["/functions/v1/export"]
    )
  );
  assert.throws(() =>
    assertTrustedHttpsUrl(
      "https://proj.supabase.co/functions/v1/other",
      ["https://proj.supabase.co"],
      ["/functions/v1/export"]
    )
  );

  // Streaming byte limit aborts before full allocation
  const bigChunk = new Uint8Array(1_200_000).fill(65);
  const streamRes = new Response(
    new ReadableStream({
      start(controller) {
        controller.enqueue(bigChunk);
        controller.enqueue(bigChunk);
        controller.close();
      }
    })
  );
  await assert.rejects(() => readBoundedResponseText(streamRes, 2_000_000), /exceeds size limit/);

  // Unsafe GITHUB_OUTPUT rejected
  assert.throws(() => formatSafeOutput("version", "v1\nevil=1"));

  // Full runDailySync with default snapshotComplete=false preserved safely
  let written = null;
  const result = await runDailySync({
    manifestPath: "shared-knowledge.js",
    exportUrl: "https://proj.supabase.co/functions/v1/export",
    exportToken: "ro-token",
    allowedOrigins: ["https://proj.supabase.co"],
    allowedPaths: ["/functions/v1/export"],
    readFile: () => PR28_SHARED_JS,
    writeFile: (_p, content) => {
      written = content;
    },
    emitOutput: () => {},
    now: NOW,
    fetcher: async () => ({
      ok: true,
      text: async () =>
        JSON.stringify({
          schemaVersion: "gvs-learning-source-rehearsal-v1",
          mode: "read_only_rehearsal",
          snapshotComplete: false,
          allowEmptySnapshot: false,
          researchRecords: [REAL_FIXTURE_P2_S3_010, REAL_FIXTURE_P2_S3_008],
          lessonBundles: [],
          revokedIds: [],
          candidateCount: 2
        })
    })
  });
  assert.equal(result.changed, false);
  assert.equal(written, null);

  const activity = buildActivityLogPayload({ exportResult: result, action: "sync_skipped_no_change" });
  assert.equal(activity.entity_type, "learning_sync");
  assert.equal(activity.payload.version, "20261215-dining-v3");
});

// Independent actual repository fixture, not the four-row mock above.
import { readFileSync } from "node:fs";
const actualSource = readFileSync(new URL("../shared-knowledge.js", import.meta.url), "utf8");
const actual = parseSharedKnowledgeSource(actualSource);
const sourcePayload = {schemaVersion:"gvs-learning-source-rehearsal-v1", mode:"read_only_rehearsal", snapshotComplete:false, allowEmptySnapshot:false, researchRecords:[], lessonBundles:[], revokedIds:[], candidateCount:0};
test("8. Actual shared asset: source no-op retains all 11 records, no file write", async () => {
  assert.equal(actual.version,"20261215-dining-v3");
  assert.equal(actual.records.length,11);
  let writes=0;
  const result=await runDailySync({exportUrl:"https://example.org/export",exportToken:"synthetic",allowedOrigins:["https://example.org"],allowedPaths:["/export"],now:NOW,readFile:()=>actualSource,writeFile:()=>{writes++},emitOutput:()=>{},fetcher:async()=>new Response(JSON.stringify(sourcePayload))});
  assert.equal(result.changed,false);
  assert.equal(result.manifest.records.length,11);
  assert.equal(writes,0);
});
test("9. Actual shared asset: pending fixtures retain baseline, synthetic approved narrow edit preserves actual runtime guards",()=>{
  const asCandidate = (row,approved=false) => ({id:row.id,source_verified:row.checked,recheck_by:row.reviewBy,review_status:approved?"approved":"pending",ru_review_needed:!approved,record:{public_adaptation:{...row,audience:"public",contains_pii:false,author_staff_id:"synthetic-author",reviewer_staff_id:"synthetic-reviewer"}}});
  const dn=actual.records.find(x=>x.id==="P2-S3-010");
  const food=actual.records.find(x=>x.id==="P2-S3-008");
  const pending=exportSharedKnowledge({researchRecords:[asCandidate(dn),asCandidate(food)],existingManifest:actual,now:NOW});
  assert.equal(pending.changed,false);
  const revised={...food,title:{...food.title,vi:"Cách đặt đồ ăn giao tận nơi tại Việt Nam"}};
  const update=exportSharedKnowledge({researchRecords:[asCandidate(dn,true),asCandidate(revised,true)],existingManifest:actual,now:NOW});
  assert.equal(update.changed,true);
  assert.equal(update.manifest.records.length,11);
  const map=new Map(actual.records.map(x=>[x.id,x]));
  for(const row of update.manifest.records){
    assert.deepEqual(row,row.id===food.id?revised:map.get(row.id));
  }
  const rendered=replaceSharedKnowledgeManifest(actualSource,update.manifest);
  const before=actualSource.slice(actualSource.indexOf("// Only public adaptations"));
  assert.equal(rendered.slice(rendered.indexOf("// Only public adaptations")),before);
  const scope={};vm.runInNewContext(rendered,scope);
  const shared=scope.GVS_SHARED_KNOWLEDGE;
  assert.equal(scope.GVS_PUBLIC_ROWS(shared.records,shared.version).length,11);
  assert.equal(scope.GVS_PUBLIC_ROWS(shared.records,"wrong-version").length,0);
  assert.equal(scope.GVS_MERGE_GUIDES([],shared,NOW).length,11);
  assert.equal(scope.GVS_MERGE_GUIDES([],shared,NOW).find(x=>x.id===food.articleId).sharedVersion,shared.version);
});
test("10. conflicting approved candidate cannot resurrect an explicitly revoked baseline",()=>{
  const row=actual.records.find(x=>x.id==="P2-S3-010");
  const candidate={id:row.id,source_verified:row.checked,recheck_by:row.reviewBy,review_status:"approved",ru_review_needed:false,public_adaptation:{...row,audience:"public",contains_pii:false,author_staff_id:"synthetic-a",reviewer_staff_id:"synthetic-b"}};
  const result=exportSharedKnowledge({researchRecords:[candidate,{...candidate,review_status:"revoked"}],existingManifest:actual,now:NOW});
  assert.equal(result.manifest.records.some(x=>x.id===row.id),false);
});
test("11. No live transport, no missing path allowlist", async()=>{
  assert.throws(()=>assertTrustedHttpsUrl("https://example.org/export",["https://example.org"],[]),/Untrusted endpoint path/);
  await assert.rejects(()=>runDailySync(),/Live Learning Engine transport disabled/);
});


test("12. Reject malformed, destructive or inconsistent source envelopes before reading or writing the manifest", async()=>{
  const malformed = [
    {...sourcePayload,schemaVersion:undefined},
    {...sourcePayload,mode:"live"},
    {...sourcePayload,snapshotComplete:true},
    {...sourcePayload,allowEmptySnapshot:true},
    {...sourcePayload,candidateCount:1},
    {...sourcePayload,revokedIds:["P2-S3-010"]},
    {...sourcePayload,lessonBundles:[{}]},
    {...sourcePayload,unexpectedPrivateData:"synthetic"},
    {...sourcePayload,revokedIds:undefined}
  ];
  for(const payload of malformed){
    let reads=0,writes=0,outputs=0;
    await assert.rejects(()=>runDailySync({
      exportUrl:"https://example.org/export",exportToken:"synthetic",allowedOrigins:["https://example.org"],allowedPaths:["/export"],now:NOW,
      readFile:()=>{reads++;return actualSource},writeFile:()=>{writes++},emitOutput:()=>{outputs++},
      fetcher:async()=>new Response(JSON.stringify(payload))
    }),/Invalid read-only pilot source contract/);
    assert.equal(reads,0);assert.equal(writes,0);assert.equal(outputs,0);
  }
});


// HTTP boundary tests use an injected read-only adapter, never live secrets.
import { createLearningSourceHandler } from "./learning-source-handler.mjs";
test("13. Read-only pilot HTTP boundary authenticates before any source access",async()=>{
  let calls=0;
  const token="a".repeat(43);
  const readProjection=async()=>{calls++;return sourcePayload;};
  const request=(method="GET",auth="Bearer "+token,query="")=>new Request("https://example.org/export"+query,{method,headers:{authorization:auth}});
  const disabled=createLearningSourceHandler({token,readProjection});
  assert.equal((await disabled(request())).status,503);
  const handle=createLearningSourceHandler({token,readProjection,enabled:true,now:()=>NOW});
  assert.equal((await handle(request("POST"))).status,405);
  assert.equal((await handle(request("GET","Bearer "+"b".repeat(43)))).status,401);
  assert.equal((await handle(request("GET",""))).status,401);
  assert.equal((await handle(request("GET","Bearer "+token,"?audience=staff"))).status,400);
  assert.equal(calls,0);
  const response=await handle(request());
  assert.equal(response.status,200);
  assert.equal(response.headers.get("cache-control"),"no-store, private");
  assert.deepEqual(await response.json(),sourcePayload);
  assert.equal(calls,1);
});
test("14. Source HTTP boundary rejects private fields and unsafe state before response",async()=>{
  const token="a".repeat(43);
  const row=actual.records.find(x=>x.id==="P2-S3-010");
  const {status,checked,reviewBy,...publicRow}=row;
  const good={id:row.id,source_verified:checked,recheck_by:reviewBy,ru_review_needed:false,review_status:"approved",record:{...publicRow,audience:"public",contains_pii:false,author_staff_id:"synthetic-a",reviewer_staff_id:"synthetic-b"}};
  const request=()=>new Request("https://example.org/export",{headers:{authorization:"Bearer "+token}});
  for(const value of [{...good,guest_text:"synthetic"},{...good,review_status:"pending"},{...good,record:{...good.record,phone:"synthetic"}},{...good,record:{...good.record,audience:"staff"}},{...good,record:{...good.record,contains_pii:true}},{...good,record:{...good.record,reviewer_staff_id:"synthetic-a"}}]){
    const handle=createLearningSourceHandler({token,enabled:true,now:()=>NOW,readProjection:async()=>({...sourcePayload,researchRecords:[value],candidateCount:1})});
    const res=await handle(request());
    assert.equal(res.status,503);
    assert.deepEqual(await res.json(),{error:"source_unavailable"});
  }
  const valid=createLearningSourceHandler({token,enabled:true,now:()=>NOW,readProjection:async()=>({...sourcePayload,researchRecords:[good],candidateCount:1})});
  const res=await valid(request());
  assert.equal(res.status,200);
  assert.equal((await res.json()).candidateCount,1);
  const failing=createLearningSourceHandler({token,enabled:true,readProjection:async()=>{throw Error("private source details")}});
  assert.deepEqual(await (await failing(request())).json(),{error:"source_unavailable"});
});
test("15. HTTP source to offline runner preserves actual manifest on observed empty source",async()=>{
  const token="a".repeat(43);
  const handle=createLearningSourceHandler({token,enabled:true,now:()=>NOW,readProjection:async()=>sourcePayload});
  let writes=0;
  const result=await runDailySync({exportUrl:"https://example.org/export",exportToken:token,allowedOrigins:["https://example.org"],allowedPaths:["/export"],now:NOW,readFile:()=>actualSource,writeFile:()=>{writes++},emitOutput:()=>{},fetcher:async(url,init)=>handle(new Request(url,init))});
  assert.equal(result.changed,false);assert.equal(result.manifest.records.length,11);assert.equal(writes,0);
});
