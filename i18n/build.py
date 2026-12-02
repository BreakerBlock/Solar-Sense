#!/usr/bin/env python3
"""Build the translated SolarSense pages from the English source pages.

    python3 i18n/build.py extract   # refresh i18n/segments/<page>.json from the English pages
    python3 i18n/build.py build     # write /<lang>/<page> for every COMPLETE language; update hreflang,
                                    # switchers, site.js language list and sitemap to match
    python3 i18n/build.py check [lang] [page.html]  # report missing/rejected translations without writing pages

The English pages stay the source of truth. Each translatable piece of text
(an inline run inside a block element, a translatable attribute, a JSON-LD
string, or a user-visible JS string in the calculator) becomes a "segment"
with a stable id = sha1(kind + English text)[:10]. Translations live in
i18n/<lang>/<page>.json as [{"id", "en", "t"}]. When the English text of a
segment changes its id changes, the old translation stops matching and the
English text is used until it is translated again (build reports it).

Requires: python3, node, and `npm install` in i18n/ (acorn, for JS strings).
"""
import hashlib, html, json, os, re, subprocess, sys
from html.parser import HTMLParser

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
I18N = os.path.join(ROOT, "i18n")
SITE = "https://solarsense.dev"

PAGES = ["index.html", "calculator.html", "subsidy.html"]
LANGS = {  # code: (native name, og:locale, html lang)
    "hi": ("हिन्दी", "hi_IN", "hi"),
    "mr": ("मराठी", "mr_IN", "mr"),
    "gu": ("ગુજરાતી", "gu_IN", "gu"),
    "ta": ("தமிழ்", "ta_IN", "ta"),
    "te": ("తెలుగు", "te_IN", "te"),
    "kn": ("ಕನ್ನಡ", "kn_IN", "kn"),
}
# JS functions whose strings stay English: the PDF report (jsPDF's built-in
# fonts cannot draw Indian scripts), the lead payload sent to the API, analytics.
JS_EXCLUDE = ["downloadPDF", "loadJsPDF", "buildLeadPayload", "gtag"]

BLOCK = set("""p li h1 h2 h3 h4 h5 h6 td th summary dt dd figcaption label button option
title div section ul ol table tr thead tbody tfoot details nav header footer main article
aside form select blockquote caption legend figure body html head textarea""".split())
SKIP = {"script", "style", "svg", "noscript"}
VOID = set("area base br col embed hr img input link meta source track wbr".split())
ATTRS = {"alt", "placeholder", "aria-label", "title"}
META_TEXT = {"description", "og:title", "og:description", "og:image:alt", "twitter:title",
             "twitter:description", "twitter:image:alt"}
LD_KEYS = {"name", "text", "headline", "description", "alternateName"}
LETTERS = re.compile(r"[A-Za-z]{2,}")


def sid(kind, en):
    return hashlib.sha1((kind + "\x00" + en).encode()).hexdigest()[:10]


def has_words(fragment):
    t = re.sub(r"<[^>]*>", " ", fragment)
    t = re.sub(r"&[a-z#0-9]+;", " ", t, flags=re.I)
    return bool(LETTERS.search(t))


class Segmenter(HTMLParser):
    """Finds inline runs inside block elements, with raw source offsets."""

    def __init__(self, src):
        super().__init__(convert_charrefs=False)
        self.src = src
        self.line_off = [0]
        for m in re.finditer("\n", src):
            self.line_off.append(m.end())
        self.segs = []      # (start, end, kind, extra)
        self.stack = []     # open block-ish elements: [tag, run_start]
        self.skip = 0
        self.scripts = []   # (start, end, type) of <script> contents

    def off(self):
        l, c = self.getpos()
        return self.line_off[l - 1] + c

    def close_run(self, end):
        if not self.stack or self.stack[-1][1] is None:
            return
        start = self.stack[-1][1]
        raw = self.src[start:end]
        lead = len(raw) - len(raw.lstrip())
        raw = raw.strip()
        if raw and has_words(raw):
            self.segs.append((start + lead, start + lead + len(raw), "html", None))

    def handle_starttag(self, tag, attrs):
        start = self.off()
        text = self.get_starttag_text()
        end = start + len(text)
        if self.skip:
            if tag in SKIP:
                self.skip += 1
            return
        self.attr_segs(tag, dict(attrs), start, text)
        if tag in SKIP:
            if tag == "script":
                self._script = (end, dict(attrs).get("type", ""))
            self.close_run(start)
            self.skip = 1
            return
        if tag in BLOCK:
            self.close_run(start)
            self.stack.append([tag, None if tag in ("html", "head") else end])

    def handle_startendtag(self, tag, attrs):
        if self.skip:
            return
        start = self.off()
        self.attr_segs(tag, dict(attrs), start, self.get_starttag_text())

    def handle_endtag(self, tag):
        start = self.off()
        if self.skip:
            if tag in SKIP:
                self.skip -= 1
                if self.skip == 0:
                    if tag == "script":
                        self.scripts.append((self._script[0], start, self._script[1]))
                    if self.stack and self.stack[-1][0] not in ("html", "head"):
                        self.stack[-1][1] = self.src.index(">", start) + 1
            return
        if tag in BLOCK:
            self.close_run(start)
            # pop to the matching element (tolerates unclosed p/li)
            for i in range(len(self.stack) - 1, -1, -1):
                if self.stack[i][0] == tag:
                    del self.stack[i:]
                    break
            if self.stack and self.stack[-1][0] not in ("html", "head"):
                self.stack[-1][1] = self.src.index(">", start) + 1

    def attr_segs(self, tag, attrs, start, text):
        names = set(a for a in ATTRS if attrs.get(a))
        if tag == "meta" and (attrs.get("name") in META_TEXT or attrs.get("property") in META_TEXT):
            names.add("content")
        for a in names:
            m = re.search(r'\s%s="([^"]*)"' % re.escape(a), text)
            if m and has_words(m.group(1)):
                self.segs.append((start + m.start(1), start + m.end(1), "attr", None))


def js_strings(src, s0, s1):
    import tempfile
    fd, tmp = tempfile.mkstemp(suffix=".js")
    with os.fdopen(fd, "w") as f:
        f.write(src[s0:s1])
    try:
        out = subprocess.run(["node", os.path.join(I18N, "jsstrings.mjs"), tmp, *JS_EXCLUDE],
                             capture_output=True, text=True, check=True, cwd=I18N).stdout
    finally:
        os.remove(tmp)
    return [(s0 + d["start"], s0 + d["end"], "js", d["quote"]) for d in json.loads(out)]


def ld_strings(src, s0, s1):
    """String values under LD_KEYS inside a JSON-LD block, as raw source offsets."""
    segs = []
    for m in re.finditer(r'"(%s)"\s*:\s*"((?:[^"\\]|\\.)*)"' % "|".join(LD_KEYS), src[s0:s1]):
        val = m.group(2)
        if has_words(val):
            segs.append((s0 + m.start(2), s0 + m.end(2), "ld", m.group(1)))
    return segs


def segments(page):
    src = open(os.path.join(ROOT, page), encoding="utf-8").read()
    p = Segmenter(src)
    p.feed(src)
    p.close()
    segs = list(p.segs)
    for s0, s1, typ in p.scripts:
        if typ == "application/ld+json":
            segs += ld_strings(src, s0, s1)
        elif not typ and "gtag(" not in src[s0:s1][:400]:
            segs += js_strings(src, s0, s1)
    blocks = [(m.start(), m.end()) for m in re.finditer(r"<!-- i18n:(\w+) -->.*?<!-- /i18n:\1 -->", src, re.S)]
    segs = [s for s in segs if not any(a <= s[0] < b for a, b in blocks)]
    segs.sort()
    # drop segments nested in another (e.g. an attr inside an html run): keep the outer one
    out, last_end = [], -1
    for s in segs:
        if s[0] < last_end:
            continue
        out.append(s)
        last_end = s[1]
    return src, out


def seg_text(src, s):
    return src[s[0]:s[1]]


def extract():
    os.makedirs(os.path.join(I18N, "segments"), exist_ok=True)
    for page in PAGES:
        src, segs = segments(page)
        rows, seen = [], set()
        for s in segs:
            en = seg_text(src, s)
            i = sid(s[2], en)
            if i in seen:
                continue
            seen.add(i)
            rows.append({"id": i, "kind": s[2], "en": en})
        with open(os.path.join(I18N, "segments", page.replace(".html", ".json")), "w") as f:
            json.dump(rows, f, ensure_ascii=False, indent=1)
        print(f"{page}: {len(rows)} segments, {sum(len(r['en'].split()) for r in rows)} words")


def load_tr(lang, page):
    """i18n/<lang>/<page>.json plus any part files <page>.<part>.json."""
    import glob
    stem = page.replace(".html", "")
    files = sorted(glob.glob(os.path.join(I18N, lang, stem + ".json")) +
                   glob.glob(os.path.join(I18N, lang, stem + ".*.json")))
    tr = {}
    for fn in files:
        for r in json.load(open(fn, encoding="utf-8")):
            tr[r["id"]] = r
    return tr


TAG = re.compile(r"<[^>]+>|\$\{[^}]*\}")
NUM = re.compile(r"\d[\d,.]*")


def problems(kind, en, t):
    """Structural checks: same tags/placeholders, same numbers, valid escaping."""
    errs = []
    if sorted(TAG.findall(en)) != sorted(TAG.findall(t)):
        errs.append("tags/placeholders differ")
    strip = lambda x: re.sub(r"&[a-z#0-9]+;", " ", re.sub(TAG, " ", x), flags=re.I)
    ne = sorted(n.rstrip(".,") for n in NUM.findall(strip(en)))
    nt = sorted(n.rstrip(".,") for n in NUM.findall(strip(t)))
    if ne != nt:
        errs.append(f"numbers differ {ne} vs {nt}")
    if kind == "js":
        for ch in "()[];=|{}$`\\":
            if en.count(ch) != t.count(ch):
                errs.append(f"code character {ch!r} count differs")
                break
    return errs


def js_escape(t, quote):
    if quote == "`":
        return re.sub(r"`", r"\\`", t)
    return re.sub(r"(?<!\\)" + re.escape(quote), "\\" + quote, t)


def url_for(lang, page):
    p = "" if page == "index.html" else page
    return f"{SITE}/{p}" if lang == "en" else f"{SITE}/{lang}/{p}"


ENABLED = list(LANGS)  # languages that are complete; set by main() before a build


def hreflang_block(page):
    lines = ["<!-- i18n:alternates -->"]
    lines.append(f'<link rel="alternate" hreflang="en" href="{url_for("en", page)}">')
    for l in ENABLED:
        lines.append(f'<link rel="alternate" hreflang="{l}" href="{url_for(l, page)}">')
    lines.append(f'<link rel="alternate" hreflang="x-default" href="{url_for("en", page)}">')
    lines.append("<!-- /i18n:alternates -->")
    return "\n".join(lines)


def switcher(lang, page):
    """Static switcher (calculator page). site.js builds the same markup for the shared nav."""
    p = "" if page == "index.html" else page
    items = [("en", "English", f"/{p}")] + [(l, LANGS[l][0], f"/{l}/{p}") for l in ENABLED]
    cur_name = dict((c, n) for c, n, _ in items)[lang]
    links = []
    for code, name, href in items:
        cur = ' aria-current="page"' if code == lang else ""
        links.append(f'<a href="{href}" hreflang="{code}" lang="{code}"{cur}>{name}</a>')
    return ('<!-- i18n:switcher --><details class="lang-sw"><summary aria-label="Language">🌐 '
            + cur_name + '</summary><div class="lang-menu">' + "".join(links)
            + "</div></details><!-- /i18n:switcher -->")


def put_block(src, marker, block, anchor_re, before=True):
    """Replace an existing <!-- i18n:marker --> block, or insert it at anchor_re."""
    pat = re.compile(r"<!-- i18n:%s -->.*?<!-- /i18n:%s -->" % (marker, marker), re.S)
    if pat.search(src):
        return pat.sub(lambda m: block, src, count=1)
    m = re.search(anchor_re, src)
    assert m, (marker, anchor_re)
    pos = m.start() if before else m.end()
    return src[:pos] + block + "\n" + src[pos:]


def rewrite_links(out, lang):
    """Pages move one level down (/hi/...): relative links get ../ unless they
    point at another translated page, which stays in the same language folder."""
    def fix(m):
        attr, q, url = m.group(1), m.group(2), m.group(3)
        if re.match(r"(https?:|mailto:|tel:|javascript:|data:|#|/|\$\{|\.\./)", url) or url == "":
            return m.group(0)
        path = re.split(r"[?#]", url)[0]
        rest = url[len(path):]
        if path in PAGES:
            return f"{attr}={q}{path}{rest}{q}"
        return f"{attr}={q}../{url}{q}"
    return re.sub(r'\b(href|src)=(["\'])([^"\']*)\2', fix, out)


def build_page(lang, page, write=True):
    src, segs = segments(page)
    tr = load_tr(lang, page)
    missing, bad, used = [], [], 0
    out = src
    # A JSON-LD string (e.g. an FAQ answer) that is the plain-text form of a visible
    # html segment always takes that segment's translation, so structured data and
    # visible text can't drift apart.
    plain = lambda x: re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", "", x))).strip()
    from_html = {}
    for s in segs:
        if s[2] == "html":
            en = seg_text(src, s)
            r = tr.get(sid("html", en))
            if r and r.get("t") and not problems("html", en, r["t"]):
                from_html[plain(en)] = re.sub(r"\s+", " ", re.sub(r"<[^>]+>", "", r["t"])).strip()
    for s in sorted(segs, reverse=True):
        en = seg_text(src, s)
        i = sid(s[2], en)
        r = tr.get(i)
        if s[2] == "ld":
            key = plain(json.loads('"%s"' % en))
            if key in from_html:
                r = {"t": from_html[key]}
        if not r or not r.get("t"):
            missing.append(en[:70])
            continue
        t = r["t"]
        errs = problems(s[2], en, t)
        if errs:
            bad.append((i, en[:60], errs))
            continue
        if s[2] == "js":
            t = js_escape(t, s[3])
        elif s[2] == "ld":
            t = json.dumps(html.unescape(re.sub(r"<[^>]+>", "", t)), ensure_ascii=False)[1:-1]
        elif s[2] == "attr":
            t = t.replace('"', "&quot;")
        out = out[:s[0]] + t + out[s[1]:]
        used += 1
    if not write:
        return missing, bad, used
    name, locale, hl = LANGS[lang]
    out = re.sub(r'<html lang="[^"]*"', f'<html lang="{hl}"', out, count=1)
    out = rewrite_links(out, lang)
    url = url_for(lang, page)
    out = re.sub(r'<link rel="canonical" href="[^"]*">', f'<link rel="canonical" href="{url}">', out, count=1)
    out = re.sub(r'<meta property="og:url" content="[^"]*">', f'<meta property="og:url" content="{url}">', out, count=1)
    out = re.sub(r'<meta property="og:locale" content="[^"]*">', f'<meta property="og:locale" content="{locale}">', out, count=1)
    if page != "index.html":
        # the homepage's JSON-LD (Organization, WebSite) describes the whole site: left as is.
        # Elsewhere the page's own JSON-LD URLs, language and Home crumb follow this language.
        out = out.replace('"inLanguage": "en-IN"', f'"inLanguage": "{hl}-IN"')
        en_url = url_for("en", page)
        out = re.sub(r'("(?:url|@id|item)"\s*:\s*")%s(#[^"]*)?"' % re.escape(en_url),
                     lambda m: f'{m.group(1)}{url}{m.group(2) or ""}"', out)
        out = re.sub(r'("item"\s*:\s*")%s/"' % re.escape(SITE), lambda m: f'{m.group(1)}{SITE}/{lang}/"', out)
    out = out.replace('window.SS_BASE="";', f'window.SS_BASE="../";window.SS_LANG="{lang}";')
    out = put_block(out, "alternates", hreflang_block(page), r"</head>")
    if page == "calculator.html":
        out = put_block(out, "switcher", switcher(lang, page), r'</svg>\s*</a>\n', before=False)
    os.makedirs(os.path.join(ROOT, lang), exist_ok=True)
    with open(os.path.join(ROOT, lang, page), "w", encoding="utf-8") as f:
        f.write(out)
    return missing, bad, used


def stamp_english():
    for page in PAGES:
        fn = os.path.join(ROOT, page)
        src = open(fn, encoding="utf-8").read()
        new = put_block(src, "alternates", hreflang_block(page), r"</head>")
        if page == "calculator.html":
            new = put_block(new, "switcher", switcher("en", page), r'</svg>\s*</a>\n', before=False)
        if new != src:
            open(fn, "w", encoding="utf-8").write(new)


def sync_site_js():
    """The shared nav's language list follows ENABLED."""
    fn = os.path.join(ROOT, "assets", "site.js")
    src = open(fn, encoding="utf-8").read()
    items = [["en", "English"]] + [[l, LANGS[l][0]] for l in ENABLED]
    line = "  const LANGS = " + json.dumps(items, ensure_ascii=False, separators=(",", ":")) + ";"
    new = re.sub(r"^  const LANGS = .*;$", lambda m: line, src, count=1, flags=re.M)
    if new != src:
        open(fn, "w", encoding="utf-8").write(new)


def sync_sitemap(changed):
    """Translated URLs in sitemap.xml follow ENABLED; lastmod = today for pages that changed."""
    import datetime
    fn = os.path.join(ROOT, "sitemap.xml")
    src = open(fn, encoding="utf-8").read()
    old = dict(re.findall(r"<url><loc>([^<]+)</loc><lastmod>([^<]+)</lastmod>", src))
    src = re.sub(r"\s*<url><loc>%s/(?:%s)/[^<]*</loc>.*?</url>" % (re.escape(SITE), "|".join(LANGS)), "", src)
    today = datetime.date.today().isoformat()
    rows = []
    for l in ENABLED:
        for page in PAGES:
            u = url_for(l, page)
            lm = today if (l, page) in changed or u not in old else old[u]
            pr = {"index.html": "0.8", "calculator.html": "0.8", "subsidy.html": "0.7"}[page]
            rows.append(f"  <url><loc>{u}</loc><lastmod>{lm}</lastmod><priority>{pr}</priority></url>")
    if rows:
        src = src.replace("</urlset>", "\n".join(rows) + "\n</urlset>")
    open(fn, "w", encoding="utf-8").write(src)


def main(cmd, only=None, page_only=None):
    """only: optional language code (check/build just that language)."""
    global ENABLED
    if cmd == "extract":
        return extract()
    if cmd == "build":
        only = page_only = None  # a build always considers every language and page
    status = 0
    complete = []
    for lang in LANGS:
        if only and lang != only:
            continue
        ok = True
        for page in PAGES:
            if page_only and page != page_only:
                continue
            missing, bad, used = build_page(lang, page, write=False)
            print(f"{lang}/{page}: {used} translated, {len(missing)} missing, {len(bad)} rejected")
            for en in missing[: (50 if only else 3)]:
                print(f"   MISSING {en!r}")
            for i, en, errs in bad[: (200 if only else 8)]:
                print(f"   REJECTED {i} {en!r}: {'; '.join(errs)}")
            if bad or missing:
                status, ok = 1, False
        if ok:
            complete.append(lang)
    if cmd != "build":
        return status
    # Publish only complete languages; an incomplete one is left out of the switcher,
    # hreflang and sitemap, and its folder is removed, until it is finished.
    ENABLED = complete
    print("publishing:", ", ".join(ENABLED) or "none")
    import shutil
    changed = set()
    for lang in LANGS:
        d = os.path.join(ROOT, lang)
        if lang not in ENABLED:
            if os.path.isdir(d):
                shutil.rmtree(d)
            continue
        for page in PAGES:
            fn = os.path.join(d, page)
            before = open(fn, encoding="utf-8").read() if os.path.exists(fn) else None
            build_page(lang, page, write=True)
            if open(fn, encoding="utf-8").read() != before:
                changed.add((lang, page))
    stamp_english()
    sync_site_js()
    sync_sitemap(changed)
    return 0


if __name__ == "__main__":
    a = sys.argv[1:]
    sys.exit(main(a[0] if a else "check", a[1] if len(a) > 1 else None, a[2] if len(a) > 2 else None) or 0)
