# Tech Deals IL

אתר סטטי בעברית המציג את קטלוג הדילים של Tech Deals IL.

- `public/index.html` — העיצוב ומבנה האתר.
- `public/styles.css` — עיצוב רספונסיבי.
- `public/app.js` — טעינת הקטלוג, חיפוש וסינון.
- `public/products.json` — קטלוג חי, מתעדכן מהבוט.
- `wrangler.jsonc` — Cloudflare Worker בשם tech-deals.

## פריסה

Cloudflare Workers Builds: מאגר זה, ענף main, תיקיית שורש /, פקודת פריסה `npx wrangler deploy`.
כל שינוי בקטלוג יכול להפעיל פריסה אוטומטית כאשר החיבור ב-Cloudflare פעיל.

כתובת האתר: https://tech-deals.navetalbi12.workers.dev/

קוד הבוט נמצא במאגר הפרטי [techdeals-bot](https://github.com/navetalbi12-commits/techdeals-bot). אין לשמור כאן מפתחות API או טוקנים.

קישורי שותפים הם רק קישורים שסופקו בפועל. מחיר, זמינות ומשלוח עשויים להשתנות.

## עדכון דילים

בכל טעינת עמוד הדפדפן מבקש את `public/products.json` מהענף `main` ב־GitHub ללא פרטי התחברות או כתובת מפנה. העדכון עשוי להתעכב כמה דקות בגלל מטמון GitHub. אין צורך בפריסה חדשה לשינוי מוצרים בלבד. שינויים בקוד ובעיצוב כן דורשים פריסה.

אם הבקשה נכשלת או אורכת מעל חמש שניות, האתר מנסה לקרוא את העותק שבפריסה למשך עד שלוש שניות. אם בעותק יש מוצרים, האתר מציג אותם עם אזהרה ואפשרות לנסות שוב. עותק גיבוי ריק בזמן תקלה אינו מעיד על היעדר דילים. רשימה ריקה מהמקור הראשי תקינה ומסתירה דילים ישנים.

## בדיקות מקומיות

הריצו משורש המאגר בסביבת Python עם Playwright ו־Chromium.

```sh
python -m pip install playwright
python -m playwright install chromium
python tests/storefront.py
```

ניתן להגדיר את `CHROMIUM_PATH` לנתיב דפדפן קיים. הבדיקות מגישות את האתר במחשב המקומי ומשתמשות בנתוני דמה. הן אינן מפרסמות דילים ואינן שולחות הודעות לטלגרם.
