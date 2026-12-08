#!/usr/bin/env python3
"""Build website-knowledge.js for the bot from GoVietStay's own websites.

Sources (local clones):
  MAIN  = govietstay-main-website (lib/*.ts data modules, loaded with node --experimental-strip-types)
  SOUTH = govietstay-south-website (Saigon, Mui Ne, Long Thanh, Phu My landing pages + guides)

Usage:
  python3 scripts/build-website-knowledge.py /path/to/govietstay-main-website /path/to/govietstay-south-website

Only public website copy is used. Internal sales/commission/rate data is excluded.
Chunks are short (<= 600 chars) and tagged with language, city and source URL.
"""
import json, os, re, shutil, subprocess, sys, tempfile
from bs4 import BeautifulSoup

MAIN_FILES = [
    "englishSeoGuides", "russian-seo-landings", "russian-phu-quoc-cluster", "daNangSignatureExperiences",
    "phuQuocTourDetails", "vietnamSeoPages", "localExperienceDrafts", "nightBitesCityLights",
    "aktualnoArticles", "belarus-guides", "belarus-phuquoc-guides", "kazakhstanSeoPages", "phu-quoc-seo-pages",
]
SKIP_KEYS = re.compile(r"price|rate|commission|net|cost|fee|payable|image|img|photo|gallery|src|href|url|slug|icon|schema|canonical|alt|credit|color|class|style|video|poster|id$|ids$|date|updated|published|keywords?$", re.I)
SOUTH_PAGES = {
    "saigon": ["saigon.html", "saigon-ru.html", "saigon-vi.html"],
    "muine": ["muine.html", "muine-ru.html"],
    "longthanh": ["longthanh.html", "longthanh-ru.html", "longthanh-vi.html"],
    "phumy": ["phumy.html", "phumy-ru.html"],
}
CITY_RULES = [
    ("pq", r"phu\s*quoc|phú quốc|фукуок"), ("dn", r"da\s*nang|đà nẵng|дананг"), ("ha", r"hoi\s*an|hội an|хойан"),
    ("hue", r"\bhue\b|huế|хюэ"), ("sg", r"saigon|sài gòn|ho chi minh|hồ chí minh|хошимин|сайгон"),
    ("mn", r"mui\s*ne|mũi né|муйне|phan thiet|фантьет"), ("ht", r"ho\s*tram|hồ tràm|хочам|хо трам"),
    ("lt", r"long\s*thanh|long thành|лонгтхань|лонг тхань"), ("pm", r"phu\s*my|phú mỹ|фумй|фу ми"),
    ("cm", r"chan\s*may|chân mây|тянмай|тьен ша|tien\s*sa"), ("nt", r"nha\s*trang|нячанг"), ("hn", r"hanoi|hà nội|ханой"),
]
SITE = "https://www.govietstay.com"
# Each southern landing is served on its own subdomain, e.g. saigon.govietstay.com/en, /ru, /vi.
def south_url(area, lang, guide=None):
    base = f"https://{area}.govietstay.com/{lang}"
    return f"{base}/{guide}" if guide else base


def lang_of(text):
    cyr = len(re.findall(r"[а-яё]", text, re.I))
    vi = len(re.findall(r"[ăâđêôơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]", text, re.I))
    lat = len(re.findall(r"[a-z]", text, re.I))
    if cyr > lat * 0.5:
        return "ru"
    if vi > 3 and vi > lat * 0.02:
        return "vi"
    if lat > 20:
        return "en"
    return None


def cities_of(text):
    t = text.lower()
    return [c for c, r in CITY_RULES if re.search(r, t)]


def clean(s):
    s = re.sub(r"\s+", " ", s).strip()
    return s


def chunks(title, text, size=560):
    sents = re.split(r"(?<=[.!?…])\s+", text)
    out, cur = [], ""
    for s in sents:
        if len(cur) + len(s) + 1 > size and cur:
            out.append(cur.strip())
            cur = ""
        cur += " " + s
    if cur.strip():
        out.append(cur.strip())
    return [c[:size] for c in out if len(c) >= 80]


def strings(v, key=""):
    if isinstance(v, str):
        if SKIP_KEYS.search(key):
            return []
        s = clean(v)
        if len(s) < 15 or s.startswith(("http", "/", "#")) or re.fullmatch(r"[\w\-./]+", s):
            return []
        return [s]
    if isinstance(v, list):
        return [x for i in v for x in strings(i, key)]
    if isinstance(v, dict):
        return [x for k, i in v.items() for x in strings(i, k)]
    return []


def title_of(d):
    for k in ("title", "h1", "name", "heading", "seoTitle", "metaTitle", "label"):
        if isinstance(d.get(k), str):
            return clean(d[k])
        if isinstance(d.get(k), dict):
            for lang in ("en", "ru", "vi"):
                if isinstance(d[k].get(lang), str):
                    return clean(d[k][lang])
    return None


def docs_from_value(name, v):
    """Each list item / dict entry with text becomes a document; mixed-language docs split by language."""
    items = []
    if isinstance(v, list):
        items = [(str(i), x) for i, x in enumerate(v) if isinstance(x, (dict, list))]
    elif isinstance(v, dict):
        items = [(k, x) for k, x in v.items() if isinstance(x, (dict, list))]
    docs = []
    for key, item in items:
        title = title_of(item) if isinstance(item, dict) else None
        slug = item.get("slug") if isinstance(item, dict) and isinstance(item.get("slug"), str) else key
        by_lang = {}
        for s in strings(item):
            l = lang_of(s)
            if l:
                by_lang.setdefault(l, []).append(s)
        for l, ss in by_lang.items():
            # dedupe while keeping order
            seen, uniq = set(), []
            for s in ss:
                if s not in seen:
                    seen.add(s)
                    uniq.append(s)
            t = title if title and lang_of(title) == l else uniq[0][:90]
            docs.append({"src": f"main:{name}:{slug}", "lang": l, "title": t, "text": " ".join(uniq)})
    return docs


def load_main(main_dir):
    tmp = tempfile.mkdtemp()
    lib = os.path.join(tmp, "lib")
    shutil.copytree(os.path.join(main_dir, "lib"), lib, ignore=shutil.ignore_patterns("followup", "seo", "travel-kit"))
    for f in os.listdir(lib):
        if f.endswith(".ts"):
            p = os.path.join(lib, f)
            s = open(p, encoding="utf-8").read()
            s = re.sub(r'from "(\./[^"]+)"', r'from "\1.ts"', s)
            s = re.sub(r'from "\.\./components/[^"]+"', 'from "./__stub.ts"', s)
            open(p, "w", encoding="utf-8").write(s)
    open(os.path.join(lib, "__stub.ts"), "w").write("export {}\n")
    loader = os.path.join(tmp, "load.mjs")
    open(loader, "w").write(
        "const out={};for(const f of process.argv.slice(2)){try{const m=await import(f);"
        "out[f]=Object.fromEntries(Object.entries(m).filter(([k,v])=>typeof v!=='function'))}catch(e){out[f]={__error:String(e)}}}"
        "process.stdout.write(JSON.stringify(out));\n")
    args = [f"./lib/{f}.ts" for f in MAIN_FILES]
    raw = subprocess.run(["node", "--experimental-strip-types", "--no-warnings", loader, *args], cwd=tmp,
                         capture_output=True, text=True, check=True).stdout
    data = json.loads(raw)
    docs = []
    for f, exports in data.items():
        if "__error" in exports:
            print("skip", f, exports["__error"][:120], file=sys.stderr)
            continue
        name = os.path.basename(f)[:-3]
        for k, v in exports.items():
            if SKIP_KEYS.search(k):
                continue
            docs += docs_from_value(name, v)
    return docs


def page_text(path):
    b = BeautifulSoup(open(path, encoding="utf-8").read(), "html.parser")
    title = clean(b.title.get_text()) if b.title else os.path.basename(path)
    for t in b(["script", "style", "noscript", "svg", "nav", "header", "footer", "form", "button", "select"]):
        t.decompose()
    root = b.find("main") or b.body or b
    text = clean(root.get_text(" ", strip=True))
    text = re.sub(r"Photo: [^.]+?(?:CC [^·]+|Original)[^.]*\.", "", text)
    return title, text


def load_south(south_dir):
    docs = []
    for area, files in SOUTH_PAGES.items():
        for f in files:
            p = os.path.join(south_dir, f)
            if os.path.exists(p):
                t, x = page_text(p)
                l = lang_of(x) or "en"
                docs.append({"src": f"south:{f}", "lang": l, "title": t, "text": x, "url": south_url(area, l)})
    for g in ("longthanh-guides", "muine-guides", "phumy-guides"):
        for l in ("en", "ru", "vi"):
            d = os.path.join(south_dir, g, l)
            if not os.path.isdir(d):
                continue
            for f in sorted(os.listdir(d)):
                if f.endswith(".html"):
                    t, x = page_text(os.path.join(d, f))
                    docs.append({"src": f"south:{g}/{l}/{f}", "lang": l, "title": t, "text": x,
                                 "url": south_url(g.split("-")[0], l, f.replace(".html", ""))})
    return docs


def main():
    main_dir, south_dir = sys.argv[1], sys.argv[2]
    docs = load_main(main_dir) + load_south(south_dir)
    records, seen = [], set()
    for d in docs:
        if d["lang"] not in ("en", "ru", "vi"):
            continue
        for i, c in enumerate(chunks(d["title"], d["text"])):
            key = c[:120]
            if key in seen:
                continue
            seen.add(key)
            records.append({"id": f"{d['src']}#{i}"[:120], "lang": d["lang"], "title": d["title"][:120],
                            "city": cities_of(d["title"] + " " + c), "text": c, "url": d.get("url", SITE)})
    out = os.path.join(os.path.dirname(__file__), "..", "website-knowledge.js")
    with open(out, "w", encoding="utf-8") as fh:
        fh.write("// GENERATED by scripts/build-website-knowledge.py from GoVietStay's own websites. Do not edit by hand.\n")
        fh.write("globalThis.GVS_WEBSITE_KNOWLEDGE=" + json.dumps({"built": "2026-12-09", "count": len(records), "records": records}, ensure_ascii=False) + ";\n")
    from collections import Counter
    print(len(docs), "docs ->", len(records), "chunks", dict(Counter(r["lang"] for r in records)),
          dict(Counter(c for r in records for c in r["city"])), file=sys.stderr)


if __name__ == "__main__":
    main()
