// One fixed public endpoint. No query text, IDs or cookies leave the client.
const base = "https://www.govietstay.com";
const safeSlug = /^[a-z0-9-]{1,40}$/;
export function project(feed, now = Date.now()) {
  if (feed?.version !== 1 || !Array.isArray(feed.points) || !Array.isArray(feed.destinations)) return [];
  const result = [];
  for (const p of feed.points) {
    const v = p?.verification;
    const age = now - Date.parse(v?.verifiedAt);
    if (v?.status !== "verified" || p?.locales?.ru !== "reviewed" ||
        !["attraction","beach","transport-hub","destination-highlight"].includes(p.category) ||
        !v.sources?.length || !Number.isInteger(v.reviewDays) ||
        !(age >= 0 && age < (v.reviewDays + 1) * 86400000) ||
        !safeSlug.test(p.destination) || !safeSlug.test(p.slug) ||
        p.id !== p.destination + "." + p.slug ||
        !feed.destinations.some(d => d.id === p.destination)) continue;
    const title = p.title?.ru;
    if (typeof title !== "string" || !title.trim() || title.length > 110 || /[@<>:\n\r/]/.test(title)) continue;
    result.push({key:"ru_map_"+p.destination+"_"+p.slug, title,
      url:base+"/ru/map/"+p.destination+"/"+p.slug});
  }
  return result;
}
let memo;
export async function readAtlas() {
  if (memo && memo.until > Date.now()) return project(memo.data);
  try {
    const res = await fetch(base+"/data/discovery/v1/feed.json", {
      credentials:"omit", referrerPolicy:"no-referrer", redirect:"error", signal:AbortSignal.timeout(1800)
    });
    if (!res.ok || !res.headers.get("content-type")?.includes("application/json")) return [];
    const data = await res.json();
    const result = project(data);
    if (result.length) memo = {data, until:Date.now()+300000};
    return result;
  } catch { return []; }
}
export async function showAtlas(button) {
  button.disabled = true;
  const rows = await readAtlas();
  button.disabled = false;
  if (!rows.length) {
    button.textContent = "Карта пока недоступна · повторить";
    return;
  }
  const list = document.createElement("div");
  for (const row of rows) {
    const a = document.createElement("a");
    a.className = "guideRow";
    a.href = row.url;
    a.rel = "noopener noreferrer";
    a.target = "_blank";
    a.textContent = row.title;
    list.append(a);
  }
  button.replaceWith(list);
}
