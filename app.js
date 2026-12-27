const grid = document.getElementById("productsGrid");
const searchInput = document.getElementById("searchInput");
const filters = document.getElementById("filters");
const resultsNote = document.getElementById("resultsNote");
document.getElementById("year").textContent = new Date().getFullYear();
let products = [];
let activeCategory = "all";

function safeText(value) {
  return String(value ?? "").replace(/[&<>"']/g, c => ({
    "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"
  }[c]));
}
function render() {
  const q = searchInput.value.trim().toLocaleLowerCase("he");
  const shown = products.filter(p => {
    const categoryMatch = activeCategory === "all" || p.category === activeCategory;
    const haystack = `${p.title || ""} ${p.description || ""} ${p.category || ""}`.toLocaleLowerCase("he");
    return categoryMatch && haystack.includes(q);
  });
  if (!products.length) {
    grid.innerHTML = '<div class="empty"><div><h3>הדילים הראשונים בדרך</h3><p>מוצרים חדשים יופיעו כאן כשהמערכת תתחבר.</p><a href="https://t.me/techdealsil2026" target="_blank" rel="noopener">הצטרפו לערוץ הטלגרם ←</a></div></div>';
    resultsNote.textContent = "";
    return;
  }
  if (!shown.length) {
    grid.innerHTML = '<div class="empty">לא מצאנו תוצאות. נסו חיפוש או קטגוריה אחרת.</div>';
    resultsNote.textContent = "";
    return;
  }
  grid.innerHTML = shown.map(p => {
    const imageUrl = /^https?:\/\//i.test(p.image_url || "") ? p.image_url : "";
    const image = imageUrl
      ? `<img src="${safeText(imageUrl)}" alt="${safeText(p.title)}" loading="lazy" onerror="this.replaceWith(document.createTextNode('תמונה לא זמינה'))">`
      : "תמונה לא זמינה";
    const price = p.price ? `<div class="price">${safeText(p.price)} ${safeText(p.currency || "")}</div>` : "";
    const link = p.affiliate_url || p.product_url || "";
    const button = /^https?:\/\//i.test(link)
      ? `<a class="buy" href="${safeText(link)}" target="_blank" rel="noopener sponsored">לצפייה במוצר ←</a>`
      : "";
    return `<article class="card"><div class="photo">${image}</div><div class="info"><span class="category">${safeText(p.category || "טכנולוגיה")}</span><h3>${safeText(p.title)}</h3>${price}<p class="desc">${safeText(p.description || "")}</p>${button}</div></article>`;
  }).join("");
  resultsNote.textContent = `${shown.length} מוצרים`;
}
searchInput.addEventListener("input", render);
filters.addEventListener("click", e => {
  const button = e.target.closest("button[data-category]");
  if (!button) return;
  activeCategory = button.dataset.category;
  filters.querySelectorAll(".filter").forEach(b => b.classList.toggle("active", b === button));
  render();
});
fetch("/products.json", {cache:"no-store"})
  .then(r => { if (!r.ok) throw new Error("products unavailable"); return r.json(); })
  .then(data => { products = Array.isArray(data) ? data : []; render(); })
  .catch(() => {
    grid.innerHTML = '<div class="empty">לא הצלחנו לטעון את המוצרים כרגע. נסו לרענן את העמוד.</div>';
  });