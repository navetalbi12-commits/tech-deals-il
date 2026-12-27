# Tech Deals IL – חבילת חיבור

## מה יש בחבילה
- `public/` – האתר והקטלוג שהאתר קורא ממנו.
- `wrangler.jsonc` – הגדרת Cloudflare Worker בשם `tech-deals`.
- `github_catalog.py` – מודול ששומר מוצר חדש ב-GitHub.
- `BOT_INTEGRATION_HE.md` – הוראות חיבור לבוט הקיים.

## העלאה ל-GitHub
העלה את `public/` ואת `wrangler.jsonc` לשורש המאגר הקיים:
`navetalbi12-commits/tech-deals-il`

אל תמחק את הקבצים הישנים לפני שבדקת שהגרסה החדשה עולה.

## חשוב לגבי Cloudflare
כדי שכל commit של GitHub יפרסם מחדש את האתר, צריך לחבר את ה-Worker הקיים ל-GitHub:
Cloudflare Dashboard → Workers & Pages → `tech-deals` → Settings → Builds → Connect.
בחר את המאגר `tech-deals-il` ואת branch `main`.
השתמש ב-Wrangler config שבחבילה. ודא ששם ה-Worker נשאר `tech-deals`.

## קישורי שותפים
המודול משאיר `affiliate_url` ריק בכוונה. `product_url` הוא קישור מוצר רגיל ואינו מבטיח עמלה.
הזן קישור שותף רק אחרי שקיבלת אותו בפועל דרך תוכנית השותפים המורשית.
