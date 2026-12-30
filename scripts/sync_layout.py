#!/usr/bin/env python3
"""
Single-Source Layout & Micro-UI Synchronizer for SNT O.A. Kysil Portal (all 20 HTML pages).
Usage: python3 scripts/sync_layout.py

Synchronizes from index.html:
- Standardized SEO / OpenGraph / Twitter / PWA <head> metadata (preserving each page's title & description)
- Sumvia Preloader (#sumvia-preloader)
- Floating Pill Navbar + Topbar (with UA/EN switcher and per-page aria-current)
- Mobile Navigation Drawer (with SVG chevrons, SVG close button, UA/EN switcher, aligned CTAs)
- Deep Ink Footer (with KYSIL over red sun & QR verify link)
- Global Dialogs + SVG close icons across every page
- Strips duplicate text arrows inside .btn-hero-main / .btn-hero-secondary
- Upgrades .gmka-arrow and .imrad-header chevrons to crisp SVG icons
"""

import glob
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
BASE_URL = "https://brslvdrkchv.github.io/KYSIL"
OG_IMAGE_ABS = f"{BASE_URL}/assets/images/snt-hero.jpg"
ASSET_VER = "9"

SVG_CHEVRON = (
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" '
    'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'
    '<polyline points="6 9 12 15 18 9"></polyline></svg>'
)

SVG_CLOSE = (
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" '
    'stroke-linecap="round" aria-hidden="true">'
    '<line x1="18" y1="6" x2="6" y2="18"></line>'
    '<line x1="6" y1="6" x2="18" y2="18"></line></svg>'
)

NAV_SECTION_MAP = {
    "about.html": "about.html",
    "structure.html": "about.html",
    "cnkk.html": "about.html",
    "tmvas.html": "about.html",
    "faq.html": "about.html",
    "documents.html": "about.html",
    "journal.html": "about.html",
    "circles.html": "circles.html",
    "circle.html": "circles.html",
    "hub.html": "hub.html",
    "imrad.html": "hub.html",
    "biostat.html": "hub.html",
    "guidelines.html": "hub.html",
    "videolibrary.html": "hub.html",
    "events.html": "news.html",
    "news.html": "news.html",
    "news-article.html": "news.html",
    "partnership.html": "partnership.html",
}


def extract_block(text: str, start_pat: str, end_pat: str) -> str:
    m = re.search(start_pat + r".*?" + end_pat, text, flags=re.S)
    if not m:
        raise RuntimeError(f"Could not extract block {start_pat} .. {end_pat}")
    return m.group(0)


def apply_active_nav(header_html: str, filename: str) -> str:
    # Remove any pre-existing aria-current="page"
    h = re.sub(r'\s+aria-current="page"', "", header_html)
    # Mark brand on index.html
    if filename == "index.html":
        h = h.replace('<a href="index.html" class="nav-brand">', '<a href="index.html" class="nav-brand" aria-current="page">', 1)
    # Mark cabinet button on cabinet.html
    if filename == "cabinet.html":
        h = h.replace('<a href="cabinet.html" class="btn-cabinet">', '<a href="cabinet.html" class="btn-cabinet" aria-current="page">', 1)
    # Mark top-level primary nav link
    parent = NAV_SECTION_MAP.get(filename)
    if parent:
        h = h.replace(f'<a href="{parent}" class="nav-link">', f'<a href="{parent}" class="nav-link" aria-current="page">', 1)
    # Mark exact dropdown link or topbar link
    h = h.replace(f'<a href="{filename}" class="dropdown-link">', f'<a href="{filename}" class="dropdown-link" aria-current="page">', 1)
    return h


def apply_active_mobile(drawer_html: str, filename: str) -> str:
    d = re.sub(r'\s+aria-current="page"', "", drawer_html)
    d = d.replace(f'<a href="{filename}" class="mobile-nav-link">', f'<a href="{filename}" class="mobile-nav-link" aria-current="page">', 1)
    return d


def build_head(orig_head: str, filename: str) -> str:
    title_m = re.search(r"<title>(.*?)</title>", orig_head, flags=re.S)
    desc_m = re.search(r'<meta\s+name="description"\s+content="(.*?)"', orig_head, flags=re.S)
    title = title_m.group(1).strip() if title_m else "СНТ імені О.А. Киселя | НМУ імені О.О. Богомольця"
    desc = desc_m.group(1).strip() if desc_m else "Офіційний портал Студентського наукового товариства імені О.А. Киселя НМУ імені О.О. Богомольця."
    canon_url = f"{BASE_URL}/" if filename == "index.html" else f"{BASE_URL}/{filename}"

    return f"""<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>{title}</title>
  <meta name="description" content="{desc}">
  <meta name="theme-color" content="#0c0c0c">
  <link rel="canonical" href="{canon_url}">

  <meta property="og:type" content="website">
  <meta property="og:site_name" content="СНТ імені О.А. Киселя НМУ">
  <meta property="og:locale" content="uk_UA">
  <meta property="og:url" content="{canon_url}">
  <meta property="og:title" content="{title}">
  <meta property="og:description" content="{desc}">
  <meta property="og:image" content="{OG_IMAGE_ABS}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="{title}">
  <meta name="twitter:description" content="{desc}">
  <meta name="twitter:image" content="{OG_IMAGE_ABS}">

  <link rel="manifest" href="./manifest.webmanifest">
  <link rel="icon" type="image/png" href="./assets/images/nmu-favicon.png">
  <link rel="apple-touch-icon" href="./assets/images/nmu-favicon.png">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="stylesheet" href="./assets/css/style.css?v={ASSET_VER}">
  <style id="sv-critical-preloader">
    .sv-preloader{{position:fixed;inset:0;z-index:10000;pointer-events:auto;overflow:hidden;background:#0c0c0c;color:#f3f3f1;display:flex;align-items:center;justify-content:center;font-family:system-ui,-apple-system,sans-serif;}}
    .sv-preloader.sv-preloader--done{{pointer-events:none;background:transparent;}}
  </style>
  <noscript><style>#sumvia-preloader{{display:none!important;}}</style></noscript>
</head>"""


def clean_micro_ui(html: str) -> str:
    # 1. Replace raw Unicode chevron in mobile-sub-toggle with crisp SVG
    html = re.sub(
        r'(<button[^>]*class="[^"]*mobile-sub-toggle[^"]*"[^>]*>)\s*[▾▴]\s*(</button>)',
        rf"\1{SVG_CHEVRON}\2",
        html,
    )
    # 2. Replace raw ✕ inside .dialog-close-btn with crisp SVG
    html = re.sub(
        r'(<button[^>]*class="[^"]*dialog-close-btn[^"]*"[^>]*>)\s*✕\s*(</button>)',
        rf"\1{SVG_CLOSE}\2",
        html,
    )
    # 3. Strip duplicate arrows inside .btn-hero-main and .btn-hero-secondary
    def strip_cta_arrows(m):
        open_tag, inner, close_tag = m.group(1), m.group(2), m.group(3)
        cleaned = re.sub(r"^\s*[←]\s*", "", inner)
        cleaned = re.sub(r"\s*[→↗]\s*$", "", cleaned)
        return f"{open_tag}{cleaned}{close_tag}"

    html = re.sub(
        r'(<(?:a|button)\b[^>]*class="[^"]*\bbtn-hero-(?:main|secondary)\b[^"]*"[^>]*>)(.*?)(</(?:a|button)>)',
        strip_cta_arrows,
        html,
        flags=re.S,
    )
    # 4. Empty .gmka-arrow text (SVG mask renders centered arrow cleanly)
    html = re.sub(
        r'<span class="gmka-arrow"[^>]*>\s*→?\s*</span>',
        '<span class="gmka-arrow" aria-hidden="true"></span>',
        html,
    )
    # 5. Upgrade IMRAD accordion chevrons
    html = re.sub(
        r'(<button[^>]*class="imrad-header"[^>]*>.*?)<span>\s*▾\s*</span>(\s*</button>)',
        rf'\1<span class="sv-imrad-chevron" aria-hidden="true">{SVG_CHEVRON}</span>\2',
        html,
        flags=re.S,
    )
    return html


def main() -> None:
    index_path = ROOT / "index.html"
    index_text = index_path.read_text(encoding="utf-8")

    preloader_block = extract_block(
        index_text,
        r"<!-- SUMVIA CINEMATIC ENTRANCE PRELOADER -->",
        r"</script>",
    )
    header_block = extract_block(index_text, r'<header class="site-header">', r"</header>")
    mobile_drawer_block = extract_block(
        index_text,
        r'<div id="mobile-nav-drawer" class="mobile-nav-drawer" aria-hidden="true">',
        r"</div>\s*</div>\s*(?=\s*<main)",
    )
    footer_block = extract_block(index_text, r'<footer class="site-footer">', r"</footer>")
    global_dialogs_block = extract_block(
        index_text,
        r'<!-- ========================================================================\s+NATIVE <DIALOG> 1:',
        r'</dialog>\s*(?=\s*<div id="toast")',
    )

    # Clean canonical source blocks once
    header_block = clean_micro_ui(header_block)
    mobile_drawer_block = clean_micro_ui(mobile_drawer_block)
    footer_block = clean_micro_ui(footer_block)
    global_dialogs_block = clean_micro_ui(global_dialogs_block)

    files = sorted(Path(p) for p in glob.glob(str(ROOT / "*.html")))
    for path in files:
        fname = path.name
        txt = path.read_text(encoding="utf-8")

        # 1. Standardize <head>
        txt = re.sub(r"<head>.*?</head>", lambda m: build_head(m.group(0), fname), txt, count=1, flags=re.S)

        # 2. Ensure canonical preloader right after <body>
        if "<!-- SUMVIA CINEMATIC ENTRANCE PRELOADER -->" in txt:
            txt = re.sub(
                r"<!-- SUMVIA CINEMATIC ENTRANCE PRELOADER -->.*?</script>",
                lambda _: preloader_block,
                txt,
                count=1,
                flags=re.S,
            )
        else:
            txt = txt.replace("<body>", f"<body>\n\n  {preloader_block}", 1)

        # 3. Sync <header class="site-header">
        txt = re.sub(
            r'<header class="site-header">.*?</header>',
            lambda _: apply_active_nav(header_block, fname),
            txt,
            count=1,
            flags=re.S,
        )

        # 4. Sync mobile nav drawer
        txt = re.sub(
            r'<div id="mobile-nav-drawer"[^>]*>.*?(?=\n\s*<main)',
            lambda _: apply_active_mobile(mobile_drawer_block, fname).rstrip() + "\n",
            txt,
            count=1,
            flags=re.S,
        )

        # 5. Sync <footer class="site-footer">
        txt = re.sub(
            r'<footer class="site-footer">.*?</footer>',
            lambda _: footer_block,
            txt,
            count=1,
            flags=re.S,
        )

        # 6. Sync global dialogs block strictly from NATIVE <DIALOG> 1 (or <dialog id="dialog-search">) up to <div id="toast"
        if '<div id="toast"' in txt:
            if 'id="dialog-search"' in txt:
                txt = re.sub(
                    r'(?:<!-- =+\n[ \t]*NATIVE <DIALOG> 1:[^\n]*\n[ \t]*=+ -->\s*)?<dialog id="dialog-search"[\s\S]*?</dialog>(?=\s*<div id="toast")',
                    lambda _: global_dialogs_block.rstrip(),
                    txt,
                    count=1,
                )
            else:
                txt = txt.replace('<div id="toast"', f"{global_dialogs_block}\n\n  <div id=\"toast\"", 1)

        # 7. Ensure clean site-data / circles-data / i18n / main asset versions
        txt = re.sub(r'(<script src="\./assets/js/(?:site-data|circles-data|motion)\.js)(?:\?v=\d+)?("></script>)', rf'\1?v={ASSET_VER}\2', txt)
        txt = re.sub(r'<script src="\./assets/js/i18n\.js(?:\?v=\d+)?"></script>\s*', "", txt)
        txt = re.sub(
            r'<script src="\./assets/js/main\.js(?:\?v=\d+)?"></script>',
            f'<script src="./assets/js/i18n.js?v={ASSET_VER}"></script>\n  <script src="./assets/js/main.js?v={ASSET_VER}"></script>',
            txt,
            count=1,
        )

        # 8. Clean micro-UI across the full document (duplicate arrows, SVG close/chevrons, gmka-arrow)
        txt = clean_micro_ui(txt)
        txt = re.sub(r"[ \t]+$", "", txt, flags=re.M)

        # 9. Hard safety guard: never allow missing header, main, or footer!
        for must_have in ('<header class="site-header">', '<main', '<footer class="site-footer">', 'id="dialog-search"'):
            if must_have not in txt:
                raise RuntimeError(f"SAFETY ABORT: {fname} missing required block {must_have}!")

        path.write_text(txt, encoding="utf-8")

    print(f"Synchronized {len(files)} HTML pages cleanly (asset v{ASSET_VER}).")


if __name__ == "__main__":
    main()
