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
