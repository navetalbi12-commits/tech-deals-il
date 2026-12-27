# Tech Deals IL – אתר בסיסי

אתר סטטי בעברית, מותאם לנייד, עם חיפוש, סינון קטגוריות וקישור לערוץ Telegram.

## הפעלה מקומית
פתחו את התיקייה באמצעות שרת מקומי (לא לפתוח את `index.html` ישירות, כי `fetch` של `products.json` עלול להיחסם):
```bash
python -m http.server 8000
```
ואז פתחו `http://localhost:8000`.

## הוספת מוצרים
ערכו את `products.json`. דוגמה למבנה:
```json
[
  {
    "title": "שם המוצר",
    "category": "גאדג'טים",
    "price": "99.90",
    "currency": "₪",
    "image_url": "https://example.com/image.jpg",
    "product_url": "https://www.aliexpress.com/item/...",
    "affiliate_url": "",
    "description": "תיאור קצר"
  }
]
```
יש להכניס רק מחירים וקישורים שנבדקו. `affiliate_url` נשאר ריק עד שיש קישור שותפים תקין; בינתיים האתר משתמש ב-`product_url`. אין להציג קישור רגיל כאילו הוא קישור שותפים.

## פרסום חינמי ב-Cloudflare Pages
1. צרו repository ב-GitHub והעלו אליו את תוכן התיקייה.
2. ב-Cloudflare Pages בחרו Create a project → Connect to Git.
3. בחרו את ה-repository.
4. מאחר שזה אתר סטטי פשוט, השאירו Build command ריק ואת Build output directory בתור `/` או `.` לפי ממשק Cloudflare.
5. לאחר הפריסה תקבלו כתובת זמנית של `pages.dev`.

## מה עדיין לא מחובר
- API / מקור מאושר לאיתור מוצרים של AliExpress.
- יצירת קישורי Affiliate אוטומטית.
- מסד נתונים משותף בין האתר לבוט.
- ממשק ניהול והעלאת מוצרים.

**אבטחה:** לעולם אל תכניסו Bot Token, App Secret או מפתחות API לקבצי האתר הציבוריים.
