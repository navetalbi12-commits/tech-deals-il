from playwright.sync_api import sync_playwright, expect
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
import os
from pathlib import Path

PUBLIC = Path(__file__).resolve().parents[1] / "public"


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


srv = ThreadingHTTPServer(("127.0.0.1", 0), partial(Quiet, directory=PUBLIC))
Thread(target=srv.serve_forever, daemon=True).start()
url = "http://127.0.0.1:%d/" % srv.server_port
with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"))
    for width, height in [
        (w, 860)
        for w in (
            320,
            360,
            375,
            376,
            390,
            430,
            540,
            541,
            750,
            751,
            768,
            900,
            901,
            1024,
            1150,
            1151,
            1366,
            1440,
            1920,
        )
    ]:
        page = b.new_page(
            viewport={"width": width, "height": height},
            locale="he-IL",
            reduced_motion="reduce",
        )
        page.set_default_timeout(3200)
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on(
            "response",
            lambda res: (
                errors.append([res.url, res.status]) if res.status >= 400 else None
            ),
        )
        page.route(
            "https://raw.githubusercontent.com/**", lambda route: route.fulfill(json=[])
        )
        page.route("https://static.cloudflareinsights.com/**", lambda r:r.fulfill(body="",content_type="text/javascript"))
        page.goto(url)
        assert page.locator("[data-guide]").count() == 4
        expect(page.locator(".empty-state h3")).to_have_text("אין כרגע דילים פעילים")
        page.evaluate("document.fonts.ready")
        assert page.evaluate("document.documentElement.scrollWidth<=window.innerWidth")
        assert page.evaluate(
            'Array.from(document.images).filter(i=>i.loading!=="lazy").every(i=>i.naturalWidth>0)'
        )
        assert page.evaluate(
            'Array.from(document.querySelectorAll("a[target]")).every(el=>el.href==="https://t.me/techdealsil2026")'
        )
        assert page.evaluate('document.fonts.check("16px Heebo","אבג")')

        for guide in page.locator("[data-guide]").all():
            guide.click()
            expect(page.locator("dialog")).to_be_visible()
            expect(page.locator("dialog h3")).to_have_count(3)
            page.locator("dialog img").evaluate("i=>i.decode()")
            assert page.locator("dialog").evaluate("d=>d.scrollWidth<=d.clientWidth+1")
            page.keyboard.press("Escape")
        page.locator("#saved").click()
        expect(page.locator("#panelTitle")).to_have_text("דילים שמורים")
        page.locator("#close").click()
        print(width, "guides + empty state + font + layout passed", flush=True)
        if width in [320, 390, 768, 1440]:
            demo = [
                dict(
                    title="Testing One",
                    product_id="1",
                    category="אוזניות",
                    affiliate_url="https://example.org/deal",
                ),
                dict(
                    title="Testing Two",
                    product_id="2",
                    category="שעונים",
                    product_url="https://example.org/test",
                ),
            ]
            page.route(
                "https://raw.githubusercontent.com/**",
                lambda route: route.fulfill(json=demo),
            )
            page.reload()
            expect(page.locator("#productsGrid article")).to_have_count(2)
            page.locator("#filters button").last.click()
            expect(page.locator("#productsGrid article")).to_have_count(1)
            page.locator("#searchInput").fill("one")
            page.locator(".reset").click()
            expect(page.locator("#productsGrid article")).to_have_count(2)
            page.locator("#searchInput").fill("one")
            expect(page.locator("#productsGrid .product-link")).to_have_attribute(
                "href", "https://example.org/deal"
            )
            page.locator(".save-btn").click()
            page.reload()
            expect(page.locator("#savedCount")).to_have_text("1")
            page.locator("#saved").click()
            expect(page.locator("#panelBody article")).to_have_count(1)
            page.locator("#panelBody .save-btn").click()
            expect(page.locator("#panelBody article")).to_have_count(0)
            page.locator("#close").click()
            print(
                width,
                "test catalog search, filter, saved items, persistence, link passed",
                flush=True,
            )

        assert not errors
        page.close()
    live = "https://raw.githubusercontent.com/**"
    page = b.new_page(viewport={"width": 320, "height": 740}, reduced_motion="reduce")
    page.set_default_timeout(4000)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    cards = page.locator("#productsGrid article")
    sample = dict(
        title="גאדג׳ט כחול",
        category="אביזרים",
        price="99 ₪",
        product_url="https://example.org/demo",
    )

    def feed(route):
        if scenario == "failure":
            return route.fulfill(status=503, body="unavailable")
        if scenario == "invalid":
            return route.fulfill(body="{")
        if scenario == "offline":
            return route.abort()
        return route.fulfill(json=scenario)

    page.route("https://static.cloudflareinsights.com/**",lambda r:r.fulfill(body="",content_type="text/javascript"))
    page.route(live, feed)
    for scenario in (
        "failure",
        "offline",
        "invalid",
        {},
        [None, {"title": "missing link"}],
    ):
        page.goto(url, wait_until="domcontentloaded")
        expect(page.locator("#productsGrid .retry")).to_be_visible(timeout=10000)
        page.locator(".read").click()
        expect(page.locator("dialog")).to_be_visible()
        page.keyboard.press("Escape")
        scenario = [sample]
        page.locator("#productsGrid .retry").click()
        expect(cards).to_have_count(1)
        expect(page.locator("#productsGrid")).to_have_attribute("aria-busy", "false")
    # Hold one fetch until the actual timeout aborts it. Restore fetch for the retry.
    page.add_init_script("""if (sessionStorage.getItem('test-timeout')) {
      sessionStorage.removeItem('test-timeout');
      const nativeFetch = window.fetch;
      window.fetch = (url, options) => {
        window.fetch = nativeFetch;
        return new Promise((resolve, reject) => options.signal.addEventListener('abort', () => reject(options.signal.reason)));
      };
    }""")
    page.evaluate("sessionStorage.setItem('test-timeout', '1')")
    page.reload()
    expect(page.locator("#productsGrid .retry")).to_be_visible(timeout=10000)
    page.locator("#productsGrid .retry").click()
    expect(cards).to_have_count(1)
    print("Recovery passed for six failure cases")
    scenario = "offline"
    page.route(
        "**/products.json",
        lambda r: (
            r.fulfill(json=[sample]) if r.request.url.startswith(url) else r.fallback()
        ),
    )
    page.reload()
    expect(page.locator("#catalogNotice")).to_be_visible()
    expect(cards).to_have_count(1)
    scenario = []
    page.locator("#catalogNotice .retry").click()
    expect(page.locator("#catalogNotice")).to_be_hidden()
    expect(page.locator(".empty-state h3")).to_have_text("אין כרגע דילים פעילים")
    scenario = [
        None,
        {},
        sample,
        sample,
        dict(title="missing", product_url="http://example.org/"),
        dict(
            title="שעון",
            category="A" * 100,
            product_url="https://example.org/watch",
            image_url="https://example.org/missing.webp",
        ),
    ]
    page.route("https://example.org/**", lambda r: r.abort())
    page.reload()
    expect(cards).to_have_count(2)
    cards.last.scroll_into_view_if_needed()
    expect(cards.last.locator(".no-image")).to_be_visible()
    assert page.evaluate("document.documentElement.scrollWidth<=window.innerWidth")
    page.locator("#searchInput").fill("  כחול    גאדג'ט ")
    expect(cards).to_have_count(1)
    expect(cards.first.locator("h3")).to_have_text(sample["title"])
    print("Fallback, duplicate removal, image fallback and search passed")
    scenario = [
        dict(sample, product_url=f"https://example.org/{n}", title=f"פריט {n}")
        for n in range(10000)
    ]
    page.reload()
    expect(cards).to_have_count(24)
    expect(page.locator("#resultsNote")).to_have_text("10000 מוצרים")
    page.locator("#loadMore").click()
    expect(cards).to_have_count(48)
    page.locator("#searchInput").fill("9999")
    expect(cards).to_have_count(1)
    expect(page.locator("#loadMore")).to_be_hidden()
    page.locator("#searchInput").fill("")
    expect(cards).to_have_count(24)
    scenario = [sample]
    page.add_init_script(
        "Object.defineProperty(window,'localStorage',{get(){throw new Error('Storage disabled')}})"
    )
    page.reload()
    page.locator(".save-btn").click()
    page.locator("#saved").click()
    expect(page.locator("dialog article")).to_have_count(1)
    expect(page.locator("dialog .notice")).to_contain_text("עד לרענון")
    assert not errors, errors
    print("10,000 local items, pagination and unavailable storage passed")
    b.close()
srv.shutdown()
