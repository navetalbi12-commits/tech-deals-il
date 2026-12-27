"""Regenerate the static reading pages and inline guide data from guides.json."""
import json
from html import escape
from pathlib import Path
root = Path(__file__).resolve().parent
public = root / "public"
url = "https://tech-deals.navetalbi12.workers.dev"
guides = json.loads((root / "guides.json").read_text())
home = (public / "index.html").read_text()
analytics = home[home.index("<!-- Cloudflare Web Analytics -->"):home.index("<!-- End Cloudflare Web Analytics -->")]
brand = home.split('<a class="brand"',1)[1].split('</a>',1)[0].replace('#top','/')
app = public / "app.js"
source = app.read_text()
app.write_text(source[:source.index("const stories = ")] + "const stories = " +
               json.dumps(guides, ensure_ascii=False,indent=2) + ";\n\n" +
               source[source.index('document.querySelectorAll("[data-guide]"):'.rstrip(':')):])
links = [url+'/']
for guide in guides:
    slug = guide['slug']
    page = public / 'guides' / slug
    page.mkdir(parents=True,exist_ok=True)
    canonical = f'{url}/guides/{slug}/'
    links.append(canonical)
    name, lead = map(escape,[guide['name'],guide['lead']])
    photo = f"/assets/{guide['photo']}.webp"
    sections = ''.join(f'<h2>{escape(h)}</h2><p>{escape(p)}</p>' for h,p in guide['sections'])
    related = ''.join(f"""<a href="/guides/{s['slug']}/">{escape(s['name'])}</a>""" for s in guides if s != guide)
    (page/'index.html').write_text(f"""<!doctype html>
<html lang="he" dir="rtl">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{name} | Tech Deals IL</title>
<link rel="canonical" href="{canonical}"><meta name="description" content="{lead}">
<meta property="og:type" content="article"><meta property="og:title" content="{name}">
<meta property="og:image" content="{url}{photo}"><meta property="og:url" content="{canonical}">
<link rel="icon" href="/assets/td.svg"><link rel="stylesheet" href="/styles.css?v=3">
</head>
<body>
<header><div class="wrap bar"><a class="brand"{brand}</a><a class="tools text-link" href="/#deals">לדילים</a></div></header>
<main class="reader wrap"><article><div class="kicker">מדריך קנייה</div>
<h1>{name}</h1><p class="intro">{lead}</p>
<img src="{photo}" alt="">{sections}</article>
<aside><h2>עוד מדריכי קנייה</h2>{related}</aside>
<p class="notice">אנחנו משתמשים ב־Cloudflare Web Analytics למדידת תנועה וביצועים.</p></main>
{analytics}<!-- End Cloudflare Web Analytics -->
</body></html>""")
(public/'sitemap.xml').write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+''.join('<url><loc>'+s+'</loc></url>' for s in links)+'</urlset>')
(public/'robots.txt').write_text(f"User-agent: *\nAllow: /\nSitemap: {url}/sitemap.xml\n")
