from pathlib import Path
import os, json, xml.etree.ElementTree as ET
from playwright.sync_api import sync_playwright, expect
from functools import partial
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
root=Path(__file__).resolve().parents[1]/"public"
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
server=ThreadingHTTPServer(("127.0.0.1",0),partial(Quiet,directory=root))
Thread(target=server.serve_forever,daemon=True).start()
url=f"http://127.0.0.1:{server.server_port}/"
assert len(ET.parse(root/'sitemap.xml').getroot())==5
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
    page=b.new_page()
    sample=dict(title="בדיקה",product_url="https://example.org/item",price="10",updated_at="2020-01-01T00:00:00Z")
    page.route("https://raw.githubusercontent.com/**",lambda r:r.fulfill(json=[sample,dict(sample,product_url='https://example.org/2',expires_at="2020-01-01T00:00:00Z")]))
    page.route("https://static.cloudflareinsights.com/**",lambda r:r.fulfill(body="",content_type="text/javascript"))
    page.goto(url)
    expect(page.locator('#productsGrid article')).to_have_count(1)
    expect(page.locator('.product-price')).to_have_count(0)
    assert len(page.locator('#tip').inner_text())>25
    links=page.locator('.reading a').evaluate_all('els=>els.map(a=>a.href)')
    assert len(set(links))==4
    for width in [320,390,768,1440]:
        page.set_viewport_size(dict(width=width,height=800))
        for link in [url]+links:
            assert page.goto(link).status==200
            assert page.locator('script[data-cf-beacon]').count()==1
            assert len(json.loads(page.locator('script[data-cf-beacon]').get_attribute('data-cf-beacon'))['token'])==32
            page.evaluate("document.fonts.ready")
            assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"), (link,width)
            if link!=url:
                assert page.locator('article h2').count()==3
                assert page.locator('article img').evaluate('i=>i.naturalWidth>0')
    print("20 layouts, beacon, sitemap, expired product and stale price passed")
    b.close()
server.shutdown()
