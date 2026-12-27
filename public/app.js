const grid = document.getElementById("productsGrid");
const searchInput = document.getElementById("searchInput");
const filters = document.getElementById("filters");
const resultsNote = document.getElementById("resultsNote");
document.getElementById("year").textContent = new Date().getFullYear();

let products = [];
let activeCategory = "all";
let loadState = "loading";
const panel = document.getElementById("panel");
const body = document.getElementById("panelBody");
const title = document.getElementById("panelTitle");
const savedCount = document.getElementById("savedCount");
const key = "techdeals:saved:v1";
let saved = new Set();
let storageAvailable = true;
try {
  const ids = JSON.parse(localStorage.getItem(key) || "[]");
  if (Array.isArray(ids)) saved = new Set(ids.filter(id => typeof id === "string"));
} catch { storageAvailable = false; }
function idOf(p) {
  return String(p.product_id || p.id || safeUrl(p.product_url) || safeUrl(p.affiliate_url) || p.title);
}
function syncCount() {
  const count = products.filter(p => saved.has(idOf(p))).length;
  savedCount.textContent = String(count);
  savedCount.hidden = !count;
}
function openPanel(name) {
  title.textContent = name;
  body.replaceChildren();
  if (!panel.open) panel.showModal();
  panel.scrollTop = 0;
}
document.getElementById("close").onclick = () => panel.close();
panel.addEventListener("click", e => {
  if (e.target !== panel) return;
  const box = panel.getBoundingClientRect();
  if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom) panel.close();
});
function renderSaved() {
  const items = products.filter(p => saved.has(idOf(p)));
  body.replaceChildren(...items.map(card));
  if (!items.length) {
    const notice = loadState === "ready" ? "עדיין אין כאן דילים פעילים. לחצו על סימן הסימנייה בכרטיס מוצר כדי לשמור אותו כאן." :
      loadState === "error" ? "הקטלוג לא זמין כרגע. נסו לרענן את העמוד." : "טוענים דילים…";
    body.append(element("p","notice",notice));
  }
  body.append(element("p","notice",storageAvailable ? "השמירה מקומית בדפדפן הזה. מוצגים רק דילים שעדיין בקטלוג." : "השמירה זמינה עד לרענון העמוד."));
}
document.getElementById("saved").onclick = () => {
  openPanel("דילים שמורים");
  renderSaved();
};
function bookmark(p) {
  const btn = element("button","save-btn");
  btn.innerHTML = '<svg class="icon" aria-hidden="true"><use href="#save"/></svg>';
  const id = idOf(p);
  btn.setAttribute("aria-pressed",String(saved.has(id)));
  btn.setAttribute("aria-label","שמירת דיל " + p.title);
  btn.title = saved.has(id) ? "הסרה מהשמורים" : "שמירת הדיל";
  btn.onclick = () => {
    if (saved.has(id)) saved.delete(id); else saved.add(id);
    try { localStorage.setItem(key,JSON.stringify([...saved])); } catch { storageAvailable = false; }
    syncCount();
    if (panel.open) {
      renderSaved();
      document.getElementById("close").focus({preventScroll:true});
    } else {
      btn.setAttribute("aria-pressed",String(saved.has(id)));
      btn.title = saved.has(id) ? "הסרה מהשמורים" : "שמירת הדיל";
    }
    if (panel.open) render();
  };
  return btn;
}

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = String(text);
  return node;
}

function safeUrl(value) {
  if (typeof value !== "string" || !value.trim()) return "";
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password ? url.href : "";
  } catch { return ""; }
}

function message(title, subtitle, telegram = false) {
  const panel = element("div", "empty-state");
  panel.append(element("h3", "", title), element("p", "", subtitle));
  if (telegram) {
    const link = element("a", "", "לקבלת עדכונים בטלגרם ←");
    link.href = "https://t.me/techdealsil2026";
    link.target = "_blank";
    link.rel = "noopener";
    panel.append(link);
  }
  if (products.length) {
    const reset = element("button","reset","ניקוי החיפוש והסינון");
    reset.onclick = () => {
      searchInput.value = "";
      filters.firstElementChild.click();
      searchInput.focus();
    };
    panel.append(reset);
  }
  grid.replaceChildren(panel);
  resultsNote.textContent = "";
}

function card(p) {
  const article = element("article", "product-card");
  const photo = element("div", "product-image");
  const imageUrl = safeUrl(p.image_url);
  const placeholder = () => photo.replaceChildren(element("span", "no-image", "תמונה לא זמינה"));
  if (imageUrl) {
    const image = element("img");
    image.src = imageUrl;
    image.alt = String(p.title || "מוצר");
    image.loading = "lazy";
    image.addEventListener("error", placeholder, {once:true});
    photo.append(image);
  } else placeholder();

  const info = element("div", "product-info");
  info.append(element("span", "product-category", p.category || "טכנולוגיה"),
              element("h3", "", p.title || "מוצר"));
  if (p.price !== undefined && p.price !== null && String(p.price).trim()) {
    info.append(element("div", "product-price", [p.price,p.currency].filter(v => v != null).join(" ")));
  }
  if (p.description) info.append(element("p", "product-description", p.description));
  const url = safeUrl(p.affiliate_url) || safeUrl(p.product_url);
  if (url) {
    const link = element("a", "product-link", "לצפייה במוצר ←");
    link.href = url;
    link.target = "_blank";
    link.rel = "noopener sponsored";
    info.append(link);
  }
  article.append(photo, info, bookmark(p));
  return article;
}

function render() {
  if (loadState === "loading") return message("טוענים את הדילים", "רק רגע...");
  if (loadState === "error") return message("לא הצלחנו לטעון את המוצרים", "נסו לרענן את העמוד.", true);
  if (!products.length) return message("הדילים הראשונים בדרך", "כרגע אין דילים בקטלוג. אפשר לקבל עדכונים ישירות בטלגרם.", true);
  const query = searchInput.value.trim().toLocaleLowerCase("he");
  const shown = products.filter(p => {
    const categoryMatches = activeCategory === "all" || p.category === activeCategory;
    const text = [p.title,p.description,p.category].filter(Boolean).join(" ").toLocaleLowerCase("he");
    return categoryMatches && text.includes(query);
  });
  if (!shown.length) return message("לא מצאנו תוצאות", "נסו מילת חיפוש או קטגוריה אחרת.");
  grid.replaceChildren(...shown.map(card));
  resultsNote.textContent = shown.length === 1 ? "מוצר אחד" : shown.length + " מוצרים";
}

searchInput.addEventListener("input", render);
filters.addEventListener("click", event => {
  const button = event.target.closest("button[data-category]");
  if (!button) return;
  activeCategory = button.dataset.category;
  filters.querySelectorAll(".filter").forEach(b => {
    b.classList.toggle("active", b === button);
    b.setAttribute("aria-pressed",String(b === button));
  });
  render();
});
render();
fetch("/products.json", {cache:"no-store"})
  .then(response => {
    if (!response.ok) throw new Error("catalog unavailable");
    return response.json();
  })
  .then(data => {
    if (!Array.isArray(data)) throw new Error("invalid catalog");
    products = data.filter(p => p && typeof p === "object" && typeof p.title === "string" && p.title.trim());
    const categories = new Set(products.map(p => p.category).filter(c => typeof c === "string" && c && c !== "all"));
    for (const category of ["all",...categories]) {
      const button = element("button","filter",category === "all" ? "הכול" : category);
      button.dataset.category = category;
      button.classList.toggle("active",category === "all");
      button.setAttribute("aria-pressed",String(category === "all"));
      filters.append(button);
    }
    document.querySelector(".toolbar").hidden = !products.length;
    loadState = "ready";
    render();
  })
  .catch(() => {loadState = "error"; render();})
  .finally(() => {
    document.querySelector(".content").classList.toggle("no-catalog",!products.length);
    if (!products.length) {
      const cta = document.querySelector(".actions .primary");
      cta.href = "#about";
      cta.firstChild.textContent = "לקבלת דילים ";
    }
    syncCount();
    if (panel.open && title.textContent === "דילים שמורים") renderSaved();
  });

const guides = [
  [
    ["איפה תשתמשו בהן?", "לנסיעות, חפשו מבחן של סינון רעשים באוטובוס או ברכבת. לשיחות, חפשו הקלטת מיקרופון ברחוב. אלה שני מבחנים שונים."],
    ["חיבור לשני מכשירים", "עוברים בין מחשב לטלפון? חפשו תמיכה ב־Multipoint בדגם המדויק. שמירה של כמה מכשירים בזיכרון לא מבטיחה חיבור בו־זמני."],
    ["נוחות ותחזוקה", "בדקו את משקל האוזניות ואת המידות הפנימיות של הכריות. אם אתם מרכיבים משקפיים, חפשו ביקורת שמתייחסת ללחץ על המסגרת ולזמינות כריות חלופיות."]
  ],
  [
    ["התאמה לטלפון", "בדקו איזו אפליקציה נדרשת, האם היא זמינה לטלפון שלכם ואילו אפשרויות יש לה בעברית. חפשו צילום של הודעה בעברית על השעון."],
    ["יוצאים לריצה בלי הטלפון?", "חפשו GPS מובנה במפרט הדגם. הכיתוב Connected GPS מציין שימוש במיקום של הטלפון, שצריך להיות איתכם במסלול."],
    ["סוללה בתנאים שלכם", "השוו את משך הפעולה במצב אימון עם GPS ובמצב מסך דולק תמיד. נתון של ימי המתנה לא מספר כמה זמן אפשר לרוץ עם השעון."]
  ],
  [
    ["האם הבקר מתאים למכשיר?", "בדקו שמופיעים הדגם המדויק של הקונסולה או מערכת ההפעלה שלכם. חיבור Bluetooth לבדו לא מבטיח שהמשחק יזהה את הבקר."],
    ["מה כלול במחיר?", "עברו בין הגרסאות בעמוד המוצר ובדקו אם המקלט האלחוטי, הכבל או עמדת הטעינה מופיעים בתכולת הערכה שבחרתם."],
    ["איך הוא מרגיש במשחק?", "למשחקי מרוצים, בדקו שיש הדקים אנלוגיים לשליטה בעוצמת ההאצה. למשחקי פלטפורמה, חפשו בדיקה של דיוק כפתורי הכיוון בלחיצות מהירות."]
  ]
];
document.querySelectorAll("[data-guide]").forEach(button => {
  button.onclick = () => {
    const index = Number(button.dataset.guide);
    openPanel(button.querySelector("strong").textContent);
    const list = element("ol","tips");
    for (const [heading,tip] of guides[index]) {
      const item = element("li");
      item.append(element("h3","",heading),element("p","",tip));
      list.append(item);
    }
    const show = element("button","btn secondary","להצגת הדגם להמחשה");
    show.onclick = () => {
      panel.close();
      document.dispatchEvent(new CustomEvent("displayModel",{detail:index}));
      document.querySelector(".showcase").scrollIntoView({block:"center"});
      document.getElementById("nextModel").focus({preventScroll:true});
    };
    body.append(list,show);
  };
});

