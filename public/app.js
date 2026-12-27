const grid = document.getElementById("productsGrid");
const searchInput = document.getElementById("searchInput");
const filters = document.getElementById("filters");
const resultsNote = document.getElementById("resultsNote");
document.getElementById("year").textContent = new Date().getFullYear();

let products = [];
let activeCategory = "all";
let loadState = "loading";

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
  panel.append(element("div", "empty-icon", "✦"), element("h3", "", title), element("p", "", subtitle));
  if (telegram) {
    const link = element("a", "", "בינתיים, הצטרפו לערוץ הטלגרם ←");
    link.href = "https://t.me/techdealsil2026";
    link.target = "_blank";
    link.rel = "noopener";
    panel.append(link);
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
    info.append(element("div", "product-price", [p.price,p.currency].filter(Boolean).join(" ")));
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
  article.append(photo, info);
  return article;
}

function render() {
  if (loadState === "loading") return message("טוענים את הדילים", "רק רגע...");
  if (loadState === "error") return message("לא הצלחנו לטעון את המוצרים", "נסו לרענן את העמוד.", true);
  if (!products.length) return message("הדילים הראשונים בדרך", "מוצרים חדשים יופיעו כאן אוטומטית.", true);
  const query = searchInput.value.trim().toLocaleLowerCase("he");
  const shown = products.filter(p => {
    const categoryMatches = activeCategory === "all" || p.category === activeCategory;
    const text = [p.title,p.description,p.category].filter(Boolean).join(" ").toLocaleLowerCase("he");
    return categoryMatches && text.includes(query);
  });
  if (!shown.length) return message("לא מצאנו תוצאות", "נסו מילת חיפוש או קטגוריה אחרת.");
  grid.replaceChildren(...shown.map(card));
  resultsNote.textContent = shown.length + " מוצרים";
}

searchInput.addEventListener("input", render);
filters.addEventListener("click", event => {
  const button = event.target.closest("button[data-category]");
  if (!button) return;
  activeCategory = button.dataset.category;
  filters.querySelectorAll(".filter").forEach(b => b.classList.toggle("active", b === button));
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
    loadState = "ready";
    render();
  })
  .catch(() => {loadState = "error"; render();});
