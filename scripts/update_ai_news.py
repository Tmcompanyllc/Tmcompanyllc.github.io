#!/usr/bin/env python3
"""
H K XclesiastecK · Daily AI Creative News Pipeline
Zero-dependency Python 3 script (stdlib only).
Fetches 6 primary AI & tech feeds, filters for AI music, video, filmmaking,
animation, storytelling, and game worlds, summarizes in EN/ES/PT via
XAI_API_KEY / OPENAI_API_KEY / GEMINI_API_KEY (with graceful fallback),
and updates data/ai-news.json (rolling 30-item archive).
"""

import datetime
import email.utils
import hashlib
import html
import json
import os
import re
import sys
import urllib.error
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET

BRAND = "H K XclesiastecK"
MAX_NEW_ITEMS = 12
MAX_ARCHIVE_ITEMS = 30
OUTPUT_PATH = os.environ.get("AI_NEWS_OUTPUT", "data/ai-news.json")

FEEDS = [
    {"name": "OpenAI News", "url": "https://openai.com/news/rss.xml", "kind": "xml"},
    {"name": "Google DeepMind", "url": "https://deepmind.google/blog/rss.xml", "kind": "xml"},
    {"name": "Hugging Face", "url": "https://huggingface.co/blog/feed.xml", "kind": "xml"},
    {"name": "TechCrunch AI", "url": "https://techcrunch.com/category/artificial-intelligence/feed/", "kind": "xml"},
    {"name": "The Verge AI", "url": "https://www.theverge.com/rss/ai-artificial-intelligence/index.xml", "kind": "xml"},
    {"name": "HN AI Launches", "url": "https://hnrss.kakwalab.ovh/newest/ai.jsonfeed", "kind": "json"},
]

UA = "Mozilla/5.0 (compatible; HKXclesiastecK-AINewsBot/1.0; +https://tmcompanyllc.github.io/)"

CATEGORY_RULES = [
    ("Music", [
        r"\bmusic\b", r"\bsong\b", r"\bsongs\b", r"\bsuno\b", r"\budio\b", r"\blyria\b",
        r"\baudio\b", r"\bvoice\b", r"\bvocal\b", r"\bsinging\b", r"\bsoundtrack\b",
        r"\belev[e]?nlabs\b", r"\bpodcast\b", r"\btts\b", r"\bspeech\b", r"\bsound effects?\b",
        r"\bdubbing\b", r"\bspotify\b", r"\bbeat\b", r"\bmelody\b"
    ]),
    ("Film & Drama", [
        r"\bfilm\b", r"\bfilmmak\w*\b", r"\bmovie\b", r"\bcinema\b", r"\bshort drama\b",
        r"\bmicrodrama\b", r"\bscreenplay\b", r"\bscript[- ]to[- ]film\b", r"\bstoryboard\b",
        r"\bhollywood\b", r"\bdirector\b", r"\btrailer\b", r"\bdocumentary\b", r"\bkoyal\b",
        r"\bhiggsfield\b", r"\brunway\b"
    ]),
    ("Animation", [
        r"\banimat\w*\b", r"\banime\b", r"\bmanga\b", r"\bcomic\w*\b", r"\b2d\b",
        r"\b3d\b", r"\bcartoon\b", r"\bcharacter\b", r"\bavatar\b", r"\billustrat\w*\b",
        r"\bmidjourney\b", r"\bimage gen\w*\b", r"\btext[- ]to[- ]image\b", r"\bflux\b",
        r"\bnano banana\b", r"\bdreamina\b", r"\bblender\b"
    ]),
    ("Game Worlds", [
        r"\bgame\w*\b", r"\bgaming\b", r"\broblox\b", r"\bworld model\w*\b",
        r"\binteractive world\w*\b", r"\bunreal engine\b", r"\bunity\b", r"\bnpc\b",
        r"\bsimulat\w* world\b", r"\bpillowfort\b", r"\bvoyager\b", r"\bgpt-ada\b"
    ]),
    ("Video", [
        r"\bvideo gen\w*\b", r"\bai video\b", r"\bfull-duplex video\b", r"\bmusic video\b", r"\bvideo model\w*\b", r"\bvideo edit\w*\b", r"\btext[- ]to[- ]video\b", r"\bimage[- ]to[- ]video\b",
        r"\bsora\b", r"\bveo\b", r"\bseedance\b", r"\bmuse video\b", r"\bltx\b",
        r"\bkling\b", r"\bpika\b", r"\bluma\b", r"\bcapcut\b", r"\byoutube\b",
        r"\bcreator\w*\b", r"\bmultimodal\b", r"\bdiffusion\b", r"\bfirefly\b"
    ]),
    ("Storytelling", [
        r"\bstory\w*\b", r"\bnovel\w*\b", r"\bbook\w*\b", r"\bwriting\b", r"\bwriter\w*\b",
        r"\bfiction\b", r"\bpublish\w*\b", r"\bnarrat\w*\b", r"\bcreative\b",
        r"\bcontent\b", r"\bmedia\b", r"\bart\b", r"\bartist\w*\b", r"\bdesign\w*\b",
        r"\bvisual\w*\b", r"\bcreative studio\b"
    ]),
]

NOISE_PATTERNS = [
    r"\bantitrust\b", r"\bsec filing\b", r"\btariff\w*\b", r"\bsemiconductor fab\b",
    r"\bdata center power\b", r"\bnuclear plant\b", r"\bcongressional hearing\b",
    r"\bipo filing\b", r"\blawsuit\b", r"\bsettlement\b", r"\bcybersecurity breach\b",
    r"\bmalware\b", r"\bvulnerability\b", r"\bkubernetes\b", r"\bterraform\b", r"\bcredit downgraded\b", r"\bfinancing\b", r"\bphysicists?\b", r"\bapple studio\b", r"\bleasing\b", r"\bask hn:\b", r"\bunredacted\b", r"\bcopyright lawsuit\b", r"\bpublisher\w*\b", r"\bs&p\b"
]


def strip_html(text: str) -> str:
    if not text:
        return ""
    text = html.unescape(text)
    text = re.sub(r"<script[^>]*>.*?</script>", " ", text, flags=re.S | re.I)
    text = re.sub(r"<style[^>]*>.*?</style>", " ", text, flags=re.S | re.I)
    text = re.sub(r"<[^>]+>", " ", text)
    text = re.sub(r"\s+", " ", text).strip()
    return text


def normalize_url(url: str) -> str:
    try:
        p = urllib.parse.urlparse(url.strip())
        qs = urllib.parse.parse_qsl(p.query, keep_blank_values=False)
        qs = [(k, v) for k, v in qs if not k.lower().startswith(("utm_", "ref", "fbclid", "gclid"))]
        clean = p._replace(query=urllib.parse.urlencode(qs), fragment="")
        return urllib.parse.urlunparse(clean).rstrip("/")
    except Exception:
        return url.strip()


def parse_date(raw: str) -> str:
    if not raw:
        return datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    raw = raw.strip()
    # Try ISO 8601
    try:
        iso = raw.replace("Z", "+00:00")
        dt = datetime.datetime.fromisoformat(iso)
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=datetime.timezone.utc)
        return dt.astimezone(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    except Exception:
        pass
    # Try RFC 2822
    try:
        dt = email.utils.parsedate_to_datetime(raw)
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=datetime.timezone.utc)
        return dt.astimezone(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    except Exception:
        return datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def fetch_url(url: str, timeout: int = 20) -> bytes:
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "*/*"})
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return resp.read()


def parse_xml_feed(data: bytes, source_name: str) -> list:
    items = []
    root = ET.fromstring(data)
    # Strip namespaces for simpler traversal
    def local(tag: str) -> str:
        return tag.split("}", 1)[-1].lower() if "}" in tag else tag.lower()

    entries = []
    for elem in root.iter():
        t = local(elem.tag)
        if t in ("item", "entry"):
            entries.append(elem)

    for entry in entries:
        title = ""
        link = ""
        desc = ""
        pub = ""
        for child in entry:
            ct = local(child.tag)
            if ct == "title" and not title:
                title = strip_html("".join(child.itertext()))
            elif ct == "link":
                href = child.attrib.get("href", "").strip()
                txt = (child.text or "").strip()
                if href and (not link or child.attrib.get("rel", "alternate") == "alternate"):
                    link = href
                elif txt and not link:
                    link = txt
            elif ct in ("description", "summary", "content", "encoded") and len(desc) < 80:
                cand = strip_html("".join(child.itertext()))
                if len(cand) > len(desc):
                    desc = cand
            elif ct in ("pubdate", "published", "updated", "date") and not pub:
                pub = (child.text or "").strip()

        if title and link:
            items.append({
                "title": title[:220],
                "url": normalize_url(link),
                "source": source_name,
                "published_at": parse_date(pub),
                "raw_desc": desc[:600],
            })
    return items


def parse_json_feed(data: bytes, source_name: str) -> list:
    items = []
    obj = json.loads(data.decode("utf-8", errors="replace"))
    for it in obj.get("items", []):
        title = strip_html(it.get("title", ""))
        url = normalize_url(it.get("url") or it.get("external_url") or "")
        desc = strip_html(it.get("summary") or it.get("content_text") or it.get("content_html") or "")
        pub = it.get("date_published") or it.get("date_modified") or ""
        if title and url:
            items.append({
                "title": title[:220],
                "url": url,
                "source": source_name,
                "published_at": parse_date(pub),
                "raw_desc": desc[:600],
            })
    return items


def score_and_categorize(item: dict):
    hay = f"{item['title']} {item['raw_desc']}".lower()
    noise_hits = sum(1 for pat in NOISE_PATTERNS if re.search(pat, hay))
    best_cat = None
    best_score = 0
    total_hits = 0

    for cat, patterns in CATEGORY_RULES:
        cat_hits = 0
        for pat in patterns:
            if re.search(pat, item["title"].lower()):
                cat_hits += 3
            elif re.search(pat, hay):
                cat_hits += 1
        total_hits += cat_hits
        if cat_hits > best_score:
            best_score = cat_hits
            best_cat = cat

    score = -99 if noise_hits > 0 else total_hits
    return score, best_cat


def make_id(url: str) -> str:
    return hashlib.sha1(url.encode("utf-8")).hexdigest()[:12]


def extractive_summary(item: dict) -> dict:
    desc = item.get("raw_desc", "").strip()
    title = item.get("title", "").strip()
    if desc and len(desc) > 35:
        sents = re.split(r"(?<=[.!?])\s+", desc)
        en = " ".join(sents[:2]).strip()
        if len(en) > 220:
            en = en[:217].rsplit(" ", 1)[0] + "..."
    else:
        en = f"{title} — new creative AI update from {item['source']} worth watching for music, video, and story builders."
    return {"en": en, "es": en, "pt": en}


def call_llm_summaries(items: list) -> dict:
    """
    Returns dict mapping item['id'] -> {'en': ..., 'es': ..., 'pt': ..., 'category': ...}
    Supports XAI_API_KEY, OPENAI_API_KEY, or GEMINI_API_KEY.
    """
    xai_key = os.environ.get("XAI_API_KEY", "").strip()
    openai_key = os.environ.get("OPENAI_API_KEY", "").strip()
    gemini_key = os.environ.get("GEMINI_API_KEY", "").strip()

    if not (xai_key or openai_key or gemini_key) or not items:
        return {}

    payload_items = [
        {
            "id": it["id"],
            "title": it["title"],
            "source": it["source"],
            "category": it["category"],
            "excerpt": it["raw_desc"][:320],
        }
        for it in items
    ]

    system_prompt = (
        "You are the editor of H K XclesiastecK AI Creative News. "
        "Write crisp, energetic, practical, faith-aligned creator takeaways (1-2 sentences each, max 210 chars) "
        "strictly grounded in the provided title and excerpt — never invent facts. "
        "Never mention any personal name; brand voice is H K XclesiastecK. "
        "Return ONLY valid JSON: an array of objects with keys: id, category "
        "(one of: Music, Video, Film & Drama, Animation, Storytelling, Game Worlds), "
        "en (English), es (Spanish), pt (Brazilian Portuguese)."
    )
    user_prompt = json.dumps(payload_items, ensure_ascii=False)

    try:
        if xai_key or openai_key:
            api_url = "https://api.x.ai/v1/chat/completions" if xai_key else "https://api.openai.com/v1/chat/completions"
            model = "grok-3-mini" if xai_key else "gpt-4o-mini"
            key = xai_key or openai_key
            body = json.dumps({
                "model": model,
                "temperature": 0.3,
                "messages": [
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": user_prompt},
                ],
            }).encode("utf-8")
            req = urllib.request.Request(
                api_url,
                data=body,
                headers={
                    "Authorization": f"Bearer {key}",
                    "Content-Type": "application/json",
                    "User-Agent": UA,
                },
            )
            with urllib.request.urlopen(req, timeout=45) as resp:
                data = json.loads(resp.read().decode("utf-8"))
            text = data["choices"][0]["message"]["content"]
        else:
            api_url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key={gemini_key}"
            body = json.dumps({
                "contents": [{"parts": [{"text": system_prompt + "\n\nItems:\n" + user_prompt}]}],
                "generationConfig": {"temperature": 0.3, "responseMimeType": "application/json"},
            }).encode("utf-8")
            req = urllib.request.Request(
                api_url,
                data=body,
                headers={"Content-Type": "application/json", "User-Agent": UA},
            )
            with urllib.request.urlopen(req, timeout=45) as resp:
                data = json.loads(resp.read().decode("utf-8"))
            text = data["candidates"][0]["content"]["parts"][0]["text"]

        m = re.search(r"\[.*\]", text, flags=re.S)
        parsed = json.loads(m.group(0) if m else text)
        out = {}
        for row in parsed:
            rid = row.get("id")
            if rid and row.get("en") and row.get("es") and row.get("pt"):
                out[rid] = {
                    "en": str(row["en"]).strip(),
                    "es": str(row["es"]).strip(),
                    "pt": str(row["pt"]).strip(),
                    "category": row.get("category"),
                }
        return out
    except Exception as exc:
        print(f"[warn] LLM summarization failed, using fallback: {exc}", file=sys.stderr)
        return {}


def main():
    existing_by_id = {}
    if os.path.exists(OUTPUT_PATH):
        try:
            with open(OUTPUT_PATH, "r", encoding="utf-8") as f:
                prev = json.load(f)
            for it in prev.get("items", []):
                if it.get("id"):
                    existing_by_id[it["id"]] = it
        except Exception as exc:
            print(f"[warn] Could not read existing {OUTPUT_PATH}: {exc}", file=sys.stderr)

    raw_items = []
    feeds_succeeded = []
    feeds_failed = []

    for feed in FEEDS:
        try:
            data = fetch_url(feed["url"])
            parsed = parse_json_feed(data, feed["name"]) if feed["kind"] == "json" else parse_xml_feed(data, feed["name"])
            print(f"[ok] {feed['name']}: {len(parsed)} raw items")
            raw_items.extend(parsed)
            feeds_succeeded.append(feed["name"])
        except Exception as exc:
            print(f"[err] {feed['name']}: {exc}", file=sys.stderr)
            feeds_failed.append(feed["name"])

    # Deduplicate by normalized URL and lowercase title
    seen_urls = set()
    seen_titles = set()
    candidates = []
    for it in raw_items:
        u = it["url"].lower()
        t = re.sub(r"[^a-z0-9]+", " ", it["title"].lower()).strip()
        if u in seen_urls or t in seen_titles:
            continue
        score, cat = score_and_categorize(it)
        if score >= 2 and cat:
            seen_urls.add(u)
            seen_titles.add(t)
            it["id"] = make_id(it["url"])
            it["category"] = cat
            it["score"] = score
            candidates.append(it)

    # Sort newest first, breaking ties by relevance score
    candidates.sort(key=lambda x: (x["published_at"], x["score"]), reverse=True)
    top_new = candidates[:MAX_NEW_ITEMS]

    # Only call LLM for items not already translated in archive
    need_llm = [
        it for it in top_new
        if it["id"] not in existing_by_id
        or existing_by_id[it["id"]].get("summary", {}).get("es") == existing_by_id[it["id"]].get("summary", {}).get("en")
    ]
    llm_map = call_llm_summaries(need_llm)

    merged = dict(existing_by_id)
    for it in top_new:
        iid = it["id"]
        if iid in llm_map:
            s = llm_map[iid]
            cat = s.get("category") or it["category"]
            summary = {"en": s["en"], "es": s["es"], "pt": s["pt"]}
        elif iid in existing_by_id and existing_by_id[iid].get("summary", {}).get("en"):
            cat = existing_by_id[iid].get("category", it["category"])
            summary = existing_by_id[iid]["summary"]
        else:
            cat = it["category"]
            summary = extractive_summary(it)

        merged[iid] = {
            "id": iid,
            "title": it["title"],
            "url": it["url"],
            "source": it["source"],
            "published_at": it["published_at"],
            "category": cat,
            "summary": summary,
        }

    final_items = sorted(merged.values(), key=lambda x: x.get("published_at", ""), reverse=True)[:MAX_ARCHIVE_ITEMS]

    os.makedirs(os.path.dirname(OUTPUT_PATH) or ".", exist_ok=True)
    out_doc = {
        "brand": BRAND,
        "updated_at": datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "feeds_checked": len(FEEDS),
        "feeds_succeeded": feeds_succeeded,
        "items": final_items,
    }
    with open(OUTPUT_PATH, "w", encoding="utf-8") as f:
        json.dump(out_doc, f, ensure_ascii=False, indent=2)
        f.write("\n")

    print(f"[done] Wrote {len(final_items)} items to {OUTPUT_PATH} ({len(top_new)} matched this run, {len(llm_map)} LLM-summarized)")


if __name__ == "__main__":
    main()
