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
    const link = element("a", "", "לקבלת עדכונים בטלגרם");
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
    image.decoding = "async";
    image.addEventListener("error", placeholder, {once:true});
    photo.append(image);
  } else placeholder();

  const info = element("div", "product-info");
  info.append(element("span", "product-category", p.category || "טכנולוגיה"),
              element("h3", "", p.title || "מוצר"));
  info.querySelector("h3").dir = "auto";
  if (p.price !== undefined && p.price !== null && String(p.price).trim()) {
    info.append(element("div", "product-price", [p.price,p.currency].filter(v => v != null).join(" ")));
  }
  if (p.description) info.append(element("p", "product-description", p.description));
  const url = safeUrl(p.affiliate_url) || safeUrl(p.product_url);
  if (url) {
    const link = element("a", "product-link", "לצפייה במוצר");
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
  if (!products.length) return message("אין כרגע דילים פעילים", "כשהדיל הבא יעלה, תוכלו למצוא אותו כאן או לקבל עדכון בטלגרם.", true);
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

    syncCount();
    if (panel.open && title.textContent === "דילים שמורים") renderSaved();
  });


const stories = [
  {
    name:"איך בוחרים אוזניות קשת?",
    photo:"cover",
    lead:"אם אתם נוסעים ברכבת וממשיכים לשיחת וידאו מהמחשב, כדאי לבדוק שלושה דברים שלא תמיד מופיעים בכותרת של המוצר.",
    sections:[
      ["מי צריך לשמוע פחות רעש?","ביטול רעשים אקטיבי (ANC) נועד להחליש את מה שאתם שומעים מבחוץ, למשל את הרעש הקבוע של הרכבת. סינון רעשים במיקרופון נועד לעזור לאדם בצד השני לשמוע אתכם. כדי להעריך את איכות השיחה, חפשו ביקורת עם הקלטה מהמיקרופון ברחוב או מול מאוורר."],
      ["איך עוברים בין הטלפון למחשב?","אם אתם מקשיבים למוזיקה במחשב ורוצים לענות לשיחה בטלפון, חפשו במפרט של הדגם חיבור לשני מכשירים במקביל (Multipoint). אוזניות שזוכרות כמה מכשירים עדיין עשויות לדרוש ניתוק ידני בכל מעבר."],
      ["המידה שחסרה ברוב התמונות","מדדו את הגובה והרוחב הפנימיים של כריות באוזניות שנוחות לכם והשוו למידות של הדגם החדש. אם אתם מרכיבים משקפיים, חפשו בביקורות התייחסות ללחץ על המסגרת אחרי שימוש ממושך. בדקו גם אם אפשר לקנות כריות חלופיות."]
    ]
  },
  {
    name:"איזה שעון מתאים לריצה בלי הטלפון?",
    photo:"watch",
    lead:"מסלול, מוזיקה ושיחות הן שלוש סיבות שונות לקחת טלפון לריצה. כדאי לבדוק בנפרד מה השעון יכול לעשות לבד.",
    sections:[
      ["מסלול וקצב","חפשו GPS או GNSS מובנה במפרט הדגם. הכיתוב Connected GPS מציין שימוש במיקום של הטלפון. אם זה המצב היחיד שהשעון תומך בו, תצטרכו את הטלפון כדי להקליט את המסלול."],
      ["מוזיקה ושיחות","שליטה בשיר שמתנגן בטלפון שונה מהשמעה ישירות מהשעון. חפשו אחסון מקומי או תמיכה בהורדות באפליקציה שלכם וחיבור לאוזניות. לשיחות בלי טלפון בקרבת מקום בדקו התאמה של הדגם הסלולרי לחברת התקשורת ולחבילה שלכם."],
      ["סוללה בזמן אימון","לריצה ארוכה חשוב כמה שעות השעון מחזיק עם GPS פעיל. חפשו גם נתון עם מוזיקה אם אתם שומעים בדרך. מספר ימי הסוללה בשימוש רגיל פחות יעזור כאן."]
    ]
  },
  {
    name:"איך בודקים אם הבקר יעבוד עם הקונסולה שלכם?",
    photo:"pad",
    lead:"לפני שמשווים מחירים, פתחו את רשימת המכשירים הנתמכים של היצרן ואת תכולת הערכה שבחרתם.",
    sections:[
      ["הדגם והדור המדויקים","שם משפחת הקונסולות לא תמיד מספיק. בדקו שהדור שלכם מופיע במפורש ושיש תמיכה במשחקים שאתם מתכננים לשחק. גם חיבור Bluetooth לא מבטיח שהקונסולה תזהה את הבקר."],
      ["איך הוא מתחבר?","בחלק מהבקרים נדרש מקלט USB נפרד כדי לעבוד עם מכשיר מסוים. בדקו אם המקלט כלול בגרסה שמסומנת בעמוד המוצר. השוו את המחיר הכולל שלו ושל הבקר למחיר של ערכה מלאה."],
      ["כפתורים לפי סוג המשחק","במשחקי מרוצים חשובים הדקים אנלוגיים שמאפשרים לתת חצי גז. אם אתם משחקים בעיקר במשחקי פלטפורמה, חפשו הדגמה של כפתורי הכיוון בלחיצות מהירות ולצדדים."]
    ]
  },
  {
    name:"רמקול לסלון או לטיול?",
    photo:"speaker",
    lead:"בבית הרמקול נשאר בדרך כלל באותו מקום. בטיול הוא צריך קודם כול להיכנס לתיק ולהחזיק מעמד עד שחוזרים.",
    sections:[
      ["בסלון","בדקו את עומק המדף ואת מיקום שקע הטעינה. חיבור אחורי דורש מקום גם לכבל. אם כמה אנשים משמיעים מוזיקה, חפשו אפשרות למעבר פשוט בין שני טלפונים."],
      ["בתיק","בדקו משקל ומידות בסנטימטרים. להשוואה מהירה, בחרו בקבוק בגודל דומה ונסו להכניס אותו לכיס הצדדי. אם צפוי גשם, קראו במפרט מה בדיוק מכסה דירוג העמידות למים."],
      ["בעוצמה שבה תשתמשו","זמן הסוללה המוצהר נמדד בתנאים מסוימים. בדקו באיזו עוצמה נמדד הנתון וחפשו ביקורת בעוצמה שדומה לשימוש שלכם. בחוץ, בלי קירות שמחזירים את הצליל, ייתכן שתרצו להגביר יותר."]
    ]
  }
];

document.querySelectorAll("[data-guide]").forEach(button => {
  button.onclick = () => {
    const story = stories[Number(button.dataset.guide)];
    openPanel(story.name);
    const image = element("img", "story-photo");
    image.src = "/assets/" + story.photo + ".webp";
    image.alt = "";
    const text = element("article","story-text");
    text.append(element("p","lead",story.lead));
    for (const [heading,paragraph] of story.sections) {
      text.append(element("h3","",heading),element("p","",paragraph));
    }
    const more = element("a","text-link","למדריכים נוספים");
    more.href="#guides";
    more.onclick=()=>panel.close();
    text.append(more);
    body.append(image,text);
  };
});

const byId = id => document.getElementById(id);
// Short filtered noise bursts only after the visitor explicitly enables sound.
const audio=byId("audio");
let ctx,noise,sounds=false;
function effect(long=false){
  if(!sounds||!ctx||!noise)return;
  const now=ctx.currentTime,len=long ? .23 : .075;
  const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain();
  source.buffer=noise;filter.type="bandpass";filter.Q.value=1.25;
  filter.frequency.setValueAtTime(long?520:2000,now);
  filter.frequency.exponentialRampToValueAtTime(long?2700:660,now+len);
  gain.gain.setValueAtTime(0,now);gain.gain.linearRampToValueAtTime(.08,now+len*.2);
  gain.gain.exponentialRampToValueAtTime(.0001,now+len);
  source.connect(filter).connect(gain).connect(ctx.destination);
  source.start(now);source.stop(now+len);
}
audio.onclick=()=>{
  try{
    if(!ctx){
      ctx=new (window.AudioContext||window.webkitAudioContext)();
      noise=ctx.createBuffer(1,Math.ceil(.28*ctx.sampleRate),ctx.sampleRate);
      const data=noise.getChannelData(0);
      for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
    }
    sounds=!sounds;
    audio.setAttribute("aria-pressed",String(sounds));
    audio.querySelector("span").textContent=sounds?"צלילי לחיצה פעילים":"צלילי לחיצה כבויים";
    if(sounds){ctx.resume();effect(true)}
    else ctx.suspend();
  }catch{audio.hidden=true}
};
document.addEventListener("click",event=>{
  const control=event.target.closest("button,a");
  if(control&&control!==audio)effect(control.hasAttribute("data-guide"));
});


