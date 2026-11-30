#!/usr/bin/env python3
"""Builds the static site: src/layout.html + src/pages/*.html -> public/*.html

Each page starts with a header block:
<!--
title: Page title
desc: Meta description
nav: Nav label to mark as current (optional)
-->
Placeholders available inside pages:
  {{reviews_grid}}     all reviews as cards
  {{reviews_slider}}   rotating single-quote testimonial slider
  {{booking_btn}}      "Book online" button when BOOKING_URL is set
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

NAV = [("Services", "/services"), ("Pricing", "/pricing"),
       ("Gallery", "/gallery"), ("Reviews", "/reviews"), ("FAQ", "/faq")]

# Google reviews (text and attribution from the live tipandsipbarservices.com review widget)
REVIEWS = [
    ("Kacie Maggard", "kacie-maggard", "Wedding", "October 14, 2025",
     "I highly recommend Tip & Sip Mobile Bar Co! We booked them for our wedding over a year in advance and they were in great contact throughout that time. Emails were responded to usually within an hour or two. Not only were the cocktails delicious, they were creative and beautifully garnished. Trina could not have been easier to work with. She offered wonderful ideas and suggestions, and even brought us some fun decorations. She also offered suggested local vendors upon request and that is how we found our amazing baker. The process couldn’t have gone smoother. You will not be disappointed! Thank you Tip and Sip!"),
    ("Maureen Lynch", "maureen-lynch", "Wedding · Leavenworth", "October 3, 2025",
     "Tip and Sip Mobile Bar was such a fun part of our wedding at Tierra Retreat Center in Leavenworth! Trina was a joy to work with throughout the planning process. She was flexible, organized, creative, and a clear communicator. The bar was adorable and the drinks were beautiful and tasty! Thank you, Trina!"),
    ("Sam Smith", "sam-smith", "Company gathering", "February 21, 2025",
     "We worked with Tip and Sip for a company gathering and they were amazing! Our event ran later than originally booked and Trina and her team were very accommodating making sure all needs were met."),
    ("SR Wilson", "sr-wilson", "Holiday party + photo booth", "December 10, 2024",
     "We had the pleasure of having Trina and her team join us for our Holiday party this past weekend and they did AMAZING!! Not only did they have steady communication and made sure all our standards were met prior to the party, but they also showed up extra early to make sure they were well prepared for all our employees! We even added her photo booth option and that was an absolute hit!! I heard nothing but positive words about this crew all night and I cannot wait to use them in the future both for personal and professional events! Thanks guys!!"),
    ("Rebecca Slaughter", "rebecca-slaughter", "Wedding", "October 14, 2024",
     "We used Tip and Sip for our wedding and they were incredible! All of our guests kept talking about how wonderful the cocktails were! Highly recommend!"),
    ("Lauren Ryan", "lauren-ryan", "Wedding", "July 21, 2024",
     "Trina and her team were so great! They bartended our wedding, made DELICIOUS cocktails, and were easy to coordinate with in the lead-up to the big day. Tip and Sip went above and beyond, engaging with guests, great attitude, and willing to adjust as things changed. They also beautifully decorated the bar cart to match our wedding colors too!"),
    ("Madison Gonzalez", "", "Wedding", "June 6, 2024",
     "I had Tip & Sip at my wedding and I wouldn’t have wanted anyone else to bartend for our special day! Trina and team are so easy to work with, and are knowledgeable and flexible! I would re-hire this vendor any day!"),
    ("Christi Bofto", "christi-bofto", "Birthday party", "March 25, 2024",
     "We used Tip & Sip as our indoor bartenders for a birthday party. They were set up and ready to go by party time, had more than enough supplies, kept the crowd happy and were a joy to work with. I highly recommend and will be using them again myself."),
    ("Maribeth Brisky", "maribeth-brisky", "Wedding", "October 6, 2023",
     "Tip & Sip Mobile Bar Co. were incredibly professional, knowledgeable and kind. I honestly couldn’t have imagined my wedding without them. I’ve followed their business since the beginning and was ecstatic that they were available for our wedding date! All of my guests were very impressed and well hydrated. I appreciate their communication and creativity. I absolutely recommend Tip & Sip to anyone who wants a memorable experience at their event."),
    ("Mckaila Leytze", "mckaila-leytze", "Wedding", "June 19, 2023",
     "Tip and Sip was so fun to work with! Their energy and atmosphere really lit up our wedding. Trina and family were so nice and even took pictures for us throughout the night! Highly recommend this small but mighty bar cart."),
]

STAR = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 1.5l2.6 5.5 6 .8-4.4 4.1 1.1 5.9L10 15l-5.3 2.8 1.1-5.9L1.4 7.8l6-.8z"/></svg>'


def esc(s):
    return html.escape(s, quote=False)


def avatar(name, slug):
    if slug:
        return f'<img class="av" src="/img/avatars/{slug}.webp" alt="" width="48" height="48" loading="lazy">'
    initials = "".join(w[0] for w in name.split()[:2])
    return f'<span class="av av-txt" aria-hidden="true">{initials}</span>'


def review_entry(r):
    name, slug, kind, date, text = r
    return (f'<figure class="rv"><div class="rv-stars" role="img" aria-label="5 out of 5 stars">{STAR * 5}</div>'
            f'<blockquote>{esc(text)}</blockquote>'
            f'<figcaption>{avatar(name, slug)}<span><b>{esc(name)}</b><small>{esc(kind)} · {date}</small></span></figcaption></figure>')


def reviews_grid():
    return "\n".join(review_entry(r) for r in REVIEWS)


def review_card(r):
    name, slug, kind, date, text = r
    body = text if len(text) <= 230 else text[:text.rfind(" ", 0, 220)] + "…"
    return (f'<figure class="rc"><div class="rv-stars" role="img" aria-label="5 out of 5 stars">{STAR * 5}</div>'
            f'<blockquote>{esc(body)}</blockquote>'
            f'<figcaption>{avatar(name, slug)}<span><b>{esc(name)}</b><small>{esc(kind)} · {date}</small></span>'
            f'<span class="g-badge" title="Google review">G</span></figcaption></figure>')


def reviews_marquee():
    half = len(REVIEWS) // 2
    row1 = "".join(review_card(r) for r in REVIEWS[:half])
    row2 = "".join(review_card(r) for r in REVIEWS[half:])
    return (f'<div class="marquee"><div class="mq-track">{row1}{row1}</div></div>'
            f'<div class="marquee rev-dir"><div class="mq-track">{row2}{row2}</div></div>')


def reviews_slider():
    picks = [r for r in REVIEWS if len(r[4]) < 420]
    slides = "".join(
        f'<figure class="ts-slide{" cur" if i == 0 else ""}" aria-hidden="{"false" if i == 0 else "true"}">'
        f'<blockquote>{esc(r[4])}</blockquote>'
        f'<figcaption>{avatar(r[0], r[1])}<span><b>{esc(r[0])}</b><small>{esc(r[2])} · {r[3]}</small></span></figcaption></figure>'
        for i, r in enumerate(picks))
    return (f'<div class="ts" data-count="{len(picks)}"><div class="ts-stage">{slides}</div>'
            f'<div class="ts-nav"><button type="button" class="ts-prev" aria-label="Previous review"><span aria-hidden="true">←</span></button>'
            f'<span class="ts-count"><b>01</b> / {len(picks):02d}</span>'
            f'<button type="button" class="ts-next" aria-label="Next review"><span aria-hidden="true">→</span></button>'
            f'<span class="ts-bar" aria-hidden="true"><i></i></span></div></div>')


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


def review_schema():
    data = {"@context": "https://schema.org", "@type": "LocalBusiness",
            "@id": "https://www.tipandsipbarservices.com/#business", "name": "Tip & Sip Bar & Event Services",
            "aggregateRating": {"@type": "AggregateRating", "ratingValue": "5.0", "bestRating": "5",
                                "reviewCount": str(len(REVIEWS))},
            "review": [{"@type": "Review", "author": {"@type": "Person", "name": r[0]},
                        "reviewRating": {"@type": "Rating", "ratingValue": "5"}, "reviewBody": r[4]} for r in REVIEWS]}
    return f'<script type="application/ld+json">{json.dumps(data, ensure_ascii=False)}</script>'


def main():
    layout = (ROOT / "src/layout.html").read_text()
    for page in sorted((ROOT / "src/pages").glob("*.html")):
        raw = page.read_text()
        meta_block, body = re.match(r"<!--(.*?)-->\s*(.*)", raw, re.S).groups()
        meta = dict(re.findall(r"^\s*(\w+):\s*(.+?)\s*$", meta_block, re.M))
        slug = page.stem
        path = "/" if slug == "index" else f"/{slug}"
        nav = "\n      ".join(
            f'<a href="{href}"{" aria-current=\"page\"" if label == meta.get("nav") else ""}>{label}</a>'
            for label, href in NAV)
        booking_btn = (f'<a class="btn btn-line" href="{BOOKING_URL}" target="_blank" rel="noopener">Book online</a>'
                       if BOOKING_URL else "")
        schema = faq_schema(body) + (review_schema() if slug == "reviews" else "")
        body = (body.replace("{{reviews_grid}}", reviews_grid())
                .replace("{{reviews_slider}}", reviews_slider())
                .replace("{{reviews_marquee}}", reviews_marquee())
                .replace("{{booking_btn}}", booking_btn))
        out = (layout.replace("{{title}}", meta["title"])
               .replace("{{desc}}", meta["desc"])
               .replace("{{url}}", SITE + path)
               .replace("{{nav}}", nav)
               .replace("{{ga}}", ga_snippet())
               .replace("{{schema}}", schema)
               .replace("{{page}}", slug)
               .replace("{{body}}", body))
        (ROOT / "public" / f"{slug}.html").write_text(out)
        print("built", path)

    urls = "".join(f"<url><loc>{SITE}{'/' if p.stem == 'index' else '/' + p.stem}</loc></url>"
                   for p in sorted((ROOT / "src/pages").glob("*.html")))
    (ROOT / "public/sitemap.xml").write_text(
        f'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">{urls}</urlset>\n')


if __name__ == "__main__":
    main()
