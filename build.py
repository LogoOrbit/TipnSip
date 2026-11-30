#!/usr/bin/env python3
"""Builds the static site: src/layout.html + src/pages/*.html -> public/*.html

Each page starts with a header block:
<!--
title: Page title
desc: Meta description
nav: Nav label to mark as current (optional)
-->
Run: python3 build.py
"""
import html
import json
import re
from pathlib import Path

ROOT = Path(__file__).parent
SITE = "https://www.tipandsipbarservices.com"

# ---- Settings to fill in when available -----------------------------------
GA_ID = ""          # Google Analytics 4 measurement ID, e.g. "G-XXXXXXXXXX"
BOOKING_URL = ""    # External booking site URL; adds "Book online" buttons when set
# ---------------------------------------------------------------------------

NAV = [("Home", "/"), ("Services", "/services"), ("Pricing", "/pricing"),
       ("Gallery", "/gallery"), ("Reviews", "/reviews"), ("FAQ", "/faq")]


def ga_snippet():
    if not GA_ID:
        return ""
    return (f'<script async src="https://www.googletagmanager.com/gtag/js?id={GA_ID}"></script>\n'
            f"<script>window.dataLayer=window.dataLayer||[];function gtag(){{dataLayer.push(arguments)}}"
            f"gtag('js',new Date());gtag('config','{GA_ID}');</script>")


def faq_schema(body):
    items = []
    for q, a in re.findall(r"<summary>(.*?)</summary><div>(.*?)</div></details>", body, re.S):
        text = html.unescape(re.sub(r"<[^>]+>", " ", a))
        items.append({"@type": "Question", "name": html.unescape(q),
                      "acceptedAnswer": {"@type": "Answer", "text": re.sub(r"\s+", " ", text).strip()}})
    if not items:
        return ""
    data = {"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": items}
    return f'<script type="application/ld+json">{json.dumps(data, ensure_ascii=False)}</script>'


def main():
    layout = (ROOT / "src/layout.html").read_text()
    for page in sorted((ROOT / "src/pages").glob("*.html")):
        raw = page.read_text()
        meta_block, body = re.match(r"<!--(.*?)-->\s*(.*)", raw, re.S).groups()
        meta = dict(re.findall(r"^\s*(\w+):\s*(.+?)\s*$", meta_block, re.M))
        slug = page.stem
        path = "/" if slug == "index" else f"/{slug}"
        nav = "\n".join(
            f'<a href="{href}"{" aria-current=\"page\"" if label == meta.get("nav") else ""}>{label}</a>'
            for label, href in NAV)
        booking_btn = (f'<a class="btn btn-ghost" href="{BOOKING_URL}" target="_blank" rel="noopener">Book online</a>'
                       if BOOKING_URL else "")
        out = (layout.replace("{{title}}", meta["title"])
               .replace("{{desc}}", meta["desc"])
               .replace("{{url}}", SITE + path)
               .replace("{{nav}}", nav)
               .replace("{{ga}}", ga_snippet())
               .replace("{{schema}}", faq_schema(body))
               .replace("{{body}}", body)
               .replace("{{booking_btn}}", booking_btn))
        (ROOT / "public" / f"{slug}.html").write_text(out)
        print("built", path)

    urls = "".join(f"<url><loc>{SITE}{'/' if p.stem == 'index' else '/' + p.stem}</loc></url>"
                   for p in sorted((ROOT / "src/pages").glob("*.html")))
    (ROOT / "public/sitemap.xml").write_text(
        f'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">{urls}</urlset>\n')


if __name__ == "__main__":
    main()
