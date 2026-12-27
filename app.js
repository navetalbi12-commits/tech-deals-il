const grid = document.getElementById("productsGrid");
const searchInput = document.getElementById("searchInput");
const filters = document.getElementById("filters");
const resultsNote = document.getElementById("resultsNote");
document.getElementById("year").textContent = new Date().getFullYear();

let products = [];
let activeCategory = "all";

function safeText(value) {
  return String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}
function render() {
  const q = searchInput.value.trim().toLocaleLowerCase("he");
  const shown = products.filter(p => {
    const categoryMatch = activeCategory === "all" || p.category === activeCategory;
    const text = `${p.title || ""} ${p.description || ""} ${p.category || ""}`.toLocaleLowerCase("he");
    return categoryMatch && text.includes(q);
  });
  if (!products.length) {
    grid.innerHTML = `<div class="empty-state"><div class="empty-icon">✦</div><h3>הדילים הראשונים בדרך</h3><p>ברגע שנחבר את מקור המוצרים, הדילים יופיעו כאן אוטומטית.</p><a href="https://t.me/techdealsil2026" target="_blank" rel="noopener">בינתיים, הצטרפו לערוץ הטלגרם ←</a></div>`;
    resultsNote.textContent = "";
    return;
  }
  if (!shown.length) {
    grid.innerHTML = `<div class="empty-state"><div class="empty-icon">⌕</div><h3>לא מצאנו תוצאות</h3><p>נסו מילת חיפוש או קטגוריה אחרת.</p></div>`;
    resultsNote.textContent = "";
    return;
  }
  grid.innerHTML = shown.map(p => {
    const image = p.image_url ? `<img src="${safeText(p.image_url)}" alt="${safeText(p.title)}" loading="lazy" onerror="this.parentElement.innerHTML='<span class=&quot;no-image&quot;>תמונה לא זמינה</span>'">` : `<span class="no-image">תמונה לא זמינה</span>`;
    const price = p.price ? `<div class="product-price">${safeText(p.price)} ${safeText(p.currency || "₪")}</div>` : "";
    const link = p.affiliate_url || p.product_url || "#";
    return `<article class="product-card"><div class="product-image">${image}</div><div class="product-info"><span class="product-category">${safeText(p.category || "טכנולוגיה")}</span><h3>${safeText(p.title)}</h3>${price}<p class="product-description">${safeText(p.description || "")}</p><a class="product-link" href="${safeText(link)}" target="_blank" rel="noopener sponsored">לצפייה במוצר ←</a></div></article>`;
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

fetch("products.json", {cache:"no-store"})
  .then(r => { if (!r.ok) throw new Error("products unavailable"); return r.json(); })
  .then(data => { products = Array.isArray(data) ? data : []; render(); })
  .catch(() => render());
