# חיבור הבוט הקיים – הוראות בעברית

## 1. העלאת המודול ל-Render
העלה את `github_catalog.py` לאותה תיקייה שבה נמצא `auto_poster.py` בפרויקט שמופעל ב-Render.
ודא ש-`requests` כבר נמצא ב-requirements.txt (הוא כבר מופיע אצלך).

## 2. משתני סביבה ב-Render
ב-Environment:
- `GITHUB_TOKEN` = המפתח שיצרת. לא לשתף אותו.
- `GITHUB_REPO` = `navetalbi12-commits/tech-deals-il`
- `GITHUB_BRANCH` = `main`

למפתח GitHub נדרשת הרשאת Repository permissions → Contents → Read and write,
ורק למאגר `tech-deals-il`.

## 3. שינוי קטן ב-auto_poster.py
ליד שאר ה-imports, הוסף:
```python
from github_catalog import upsert_product
```

בפונקציה `process_candidate`, מצא את החלק שאחרי:
```python
product["url"] = url
```
ומיד אחרי בדיקת הכותרת:
```python
if not product.get("title"):
    return False
```
הוסף:
```python
product["image_url"] = product.get("image", "")
product["product_url"] = url
product["affiliate_url"] = ""

if not upsert_product(product):
    log.warning("Product was not posted because website catalog sync failed")
    return False
```
רק לאחר מכן השאר את:
```python
sent = send_telegram_post(product)
```

כך הבוט יוסיף את המוצר לקטלוג לפני הפרסום בטלגרם. אם GitHub נכשל, הוא לא יפרסם בטלגרם מוצר שלא נכנס לאתר.

## 4. השבתת צילום מסך גנרי
ב-Render הגדר:
`SCREENSHOT_FALLBACK=false`
המסלול הישן מפרסם כותרת כללית ללא פרטי מוצר מלאים; עדיף להימנע מכך.

## 5. Cloudflare – פרסום אוטומטי
הבוט מעדכן את GitHub. כדי שהאתר יעלה את הגרסה החדשה, יש לחבר את Worker `tech-deals` למאגר דרך:
Workers & Pages → tech-deals → Settings → Builds → Connect.
בחר את המאגר ואת branch `main`. לאחר החיבור, כל commit יפעיל build/deploy.

## בדיקה
אחרי ההעלאה:
1. בדוק ש-`https://tech-deals.navetalbi12.workers.dev/products.json` מציג `[]` או רשימת מוצרים.
2. אחרי פרסום מוצר חדש, בדוק שהמוצר נוסף ל-`public/products.json` ב-GitHub.
3. רענן את האתר.

## אבטחה
- לעולם אל תכניס GITHUB_TOKEN לקוד, לקובץ באתר או ל-GitHub.
- אל תשלח אותו בצ'אט או בצילום מסך.
- אם הוא נחשף, בטל אותו ב-GitHub וצור חדש.
- שימוש בחשבון תוכנית השותפים ובתשלומים צריך לעמוד בתנאי השירות ובסיוע הורה/אפוטרופוס לפי הצורך.
