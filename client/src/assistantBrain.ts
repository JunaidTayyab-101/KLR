// KLR Ask Assistant brain — grounded in the live store data the page
// already loaded (books, categories, prices, stock, settings, and the
// signed-in customer's own orders). No invented prices or titles: every
// book, price and charge in an answer comes from that live data.
// Replies in the customer's language: English, Roman Urdu, or Urdu script.
import type { Book, Category, Order, Settings } from "./api";
import { rs, stockLabel, STATUS_LABEL } from "./lib";

export type Lang = "en" | "roman" | "ur";
export interface AssistantReply {
  text: string;
  books?: Book[];
  action?: { label: string; view: "catalogue" | "cart" | "account" | "auth" | "checkout" };
}
export interface AssistantContext {
  settings: Settings;
  categories: Category[];
  books: Book[];
  orders: Order[];
  signedIn: boolean;
  cartCount: number;
}

const URDU_SCRIPT = /[\u0600-\u06FF]/;
const ROMAN_WORDS = /\b(hai|hain|kya|kitne|kitni|kitna|chahiye|dikhao|dikha|batao|bata|mujhe|mujhy|wala|wali|ke|ki|ka|mein|par|aur|nahi|nhi|krna|karna|karo|kese|kaise|kab|kahan|yeh|bhi|se|andar|neeche|sasta|mehenga|nayi|naye)\b/i;

export function detectLang(text: string): Lang {
  if (URDU_SCRIPT.test(text)) return "ur";
  const words = text.toLowerCase().split(/[^a-z]+/).filter(Boolean);
  const hits = words.filter((w) => ROMAN_WORDS.test(w)).length;
  // Two or more Roman Urdu words (or a short phrase with one strong one)
  // means the customer is writing Roman Urdu, not English.
  if (hits >= 2 || (hits === 1 && words.length <= 4)) return "roman";
  return "en";
}

const T = {
  greeting: {
    en: "Assalam-o-Alaikum! I am the KLR Law Publications assistant. Ask me about our books, categories, prices, delivery, Cash on Delivery, or your order — I can also suggest books for you.",
    roman: "Assalam-o-Alaikum! Main KLR Law Publications ki assistant hoon. Books, categories, prices, delivery, Cash on Delivery ya apne order ke baare mein poochein — main aap ke liye books bhi suggest kar sakti hoon.",
    ur: "السلام علیکم! میں کے ایل آر لاء پبلشرز کی اسسٹنٹ ہوں۔ کتابوں، کیٹیگریز، قیمتوں، ڈیلیوری، کیش آن ڈیلیوری یا اپنے آرڈر کے بارے میں پوچھیں — میں آپ کے لیے کتابیں بھی تجویز کر سکتی ہوں۔",
  },
  categories: {
    en: (list: string) => `We have these categories:\n${list}\nTap a category in the top menu to see its books, or tell me a category name and I will show its books here.`,
    roman: (list: string) => `Hamari categories ye hain:\n${list}\nUpar menu mein kisi category par tap karein, ya mujhe category ka naam batayein, main yahin us ki books dikha dungi.`,
    ur: (list: string) => `ہماری کیٹیگریز یہ ہیں:\n${list}\nاوپر مینیو میں کسی کیٹیگری پر ٹیپ کریں، یا مجھے کیٹیگری کا نام بتائیں، میں یہیں اس کی کتابیں دکھا دوں گی۔`,
  },
  booksIn: {
    en: (name: string, n: number) => `Here ${n === 1 ? "is 1 book" : `are ${n} books`} from ${name}:`,
    roman: (name: string, n: number) => `${name} mein ${n} ${n === 1 ? "book hai" : "books hain"}:`,
    ur: (name: string, n: number) => `${name} میں ${n} کتابیں ہیں:`,
  },
  latest: {
    en: "Here are our latest books:",
    roman: "Ye hamari sab se nayi books hain:",
    ur: "یہ ہماری سب سے نئی کتابیں ہیں:",
  },
  featured: {
    en: "Here are our featured books:",
    roman: "Ye hamari featured books hain:",
    ur: "یہ ہماری نمایاں کتابیں ہیں:",
  },
  under: {
    en: (amt: string, n: number) => n ? `Here ${n === 1 ? "is 1 book" : `are ${n} books`} under ${amt}:` : `Sorry, we have no book under ${amt} right now. Here are our lowest-priced books:`,
    roman: (amt: string, n: number) => n ? `${amt} ke andar ${n} ${n === 1 ? "book hai" : "books hain"}:` : `Maazrat, ${amt} ke andar abhi koi book nahi. Ye hamari sab se sasti books hain:`,
    ur: (amt: string, n: number) => n ? `${amt} کے اندر ${n} کتابیں ہیں:` : `معذرت، ${amt} کے اندر ابھی کوئی کتاب نہیں۔ یہ ہماری سب سے سستی کتابیں ہیں:`,
  },
  cheapest: {
    en: "Here are our lowest-priced books:",
    roman: "Ye hamari sab se sasti books hain:",
    ur: "یہ ہماری سب سے سستی کتابیں ہیں:",
  },
  found: {
    en: (n: number) => `I found ${n} matching ${n === 1 ? "book" : "books"}:`,
    roman: (n: number) => `Mujhe ${n} matching ${n === 1 ? "book mili" : "books mili hain"}:`,
    ur: (n: number) => `مجھے ${n} ملتی جلتی کتابیں ملی ہیں:`,
  },
  bookInfo: {
    en: (b: Book) => `"${b.title}"${b.author ? ` by ${b.author}` : ""} is ${rs(b.price)}${b.compareAtPrice && b.compareAtPrice > b.price ? ` (was ${rs(b.compareAtPrice)})` : ""}. ${stockLabel(b)}${!b.unlimited && b.stock > 0 ? ` — ${b.stock} in stock` : ""}. Category: ${b.categoryName}.`,
    roman: (b: Book) => `"${b.title}"${b.author ? ` (${b.author})` : ""} ki price ${rs(b.price)} hai${b.compareAtPrice && b.compareAtPrice > b.price ? ` (pehle ${rs(b.compareAtPrice)} thi)` : ""}. ${stockLabel(b)}${!b.unlimited && b.stock > 0 ? ` — stock mein ${b.stock} hain` : ""}. Category: ${b.categoryName}.`,
    ur: (b: Book) => `"${b.title}"${b.author ? ` (${b.author})` : ""} کی قیمت ${rs(b.price)} ہے۔ ${stockLabel(b)}${!b.unlimited && b.stock > 0 ? ` — اسٹاک میں ${b.stock} ہیں` : ""}۔ کیٹیگری: ${b.categoryName}۔`,
  },
  delivery: {
    en: (s: Settings) => s.deliveryCharge > 0
      ? `Delivery charge is ${rs(s.deliveryCharge)}${s.freeDeliveryThreshold > 0 ? `, and delivery is FREE on orders of ${rs(s.freeDeliveryThreshold)} or more` : ""}. The exact charge is shown at checkout before you place the order.`
      : "Delivery charge is shown at checkout before you place the order.",
    roman: (s: Settings) => s.deliveryCharge > 0
      ? `Delivery charges ${rs(s.deliveryCharge)} hain${s.freeDeliveryThreshold > 0 ? `, aur ${rs(s.freeDeliveryThreshold)} ya us se zyada ke order par delivery FREE hai` : ""}. Exact charges checkout par order se pehle dikh jate hain.`
      : "Delivery charges checkout par order se pehle dikh jate hain.",
    ur: (s: Settings) => s.deliveryCharge > 0
      ? `ڈیلیوری چارجز ${rs(s.deliveryCharge)} ہیں${s.freeDeliveryThreshold > 0 ? `، اور ${rs(s.freeDeliveryThreshold)} یا اس سے زیادہ کے آرڈر پر ڈیلیوری مفت ہے` : ""}۔ اصل چارجز چیک آؤٹ پر آرڈر سے پہلے دکھ جاتے ہیں۔`
      : "ڈیلیوری چارجز چیک آؤٹ پر آرڈر سے پہلے دکھ جاتے ہیں۔",
  },
  payment: {
    en: (s: Settings) => `${s.codEnabled ? "Yes, Cash on Delivery is available — pay when your books arrive." : "Cash on Delivery is currently off."} Online payment is ${s.onlinePaymentEnabled ? "available at checkout" : "coming soon and cannot be selected yet"}.`,
    roman: (s: Settings) => `${s.codEnabled ? "Ji haan, Cash on Delivery available hai — books milne par payment karein." : "Cash on Delivery abhi band hai."} Online payment ${s.onlinePaymentEnabled ? "checkout par available hai" : "jald aa raha hai, abhi select nahi ho sakta"}.`,
    ur: (s: Settings) => `${s.codEnabled ? "جی ہاں، کیش آن ڈیلیوری دستیاب ہے — کتابیں ملنے پر ادائیگی کریں۔" : "کیش آن ڈیلیوری ابھی بند ہے۔"} آن لائن ادائیگی ${s.onlinePaymentEnabled ? "چیک آؤٹ پر دستیاب ہے" : "جلد آ رہی ہے، ابھی منتخب نہیں ہو سکتی"}۔`,
  },
  howToOrder: {
    en: "Ordering is easy: open a book, tap Add to Cart (or Buy Now), then checkout. An account is required before the order is submitted — create one free with your email, add your name, phone and address, and place the order with Cash on Delivery.",
    roman: "Order karna asaan hai: book kholein, Add to Cart (ya Buy Now) dabayein, phir checkout karein. Order submit hone se pehle account lazmi hai — email se free account banayein, naam, phone aur address likhein, aur Cash on Delivery par order kar dein.",
    ur: "آرڈر کرنا آسان ہے: کتاب کھولیں، Add to Cart (یا Buy Now) دبائیں، پھر چیک آؤٹ کریں۔ آرڈر جمع ہونے سے پہلے اکاؤنٹ لازمی ہے — ای میل سے مفت اکاؤنٹ بنائیں، نام، فون اور پتہ لکھیں، اور کیش آن ڈیلیوری پر آرڈر کر دیں۔",
  },
  trackSignIn: {
    en: "Please sign in first, then I can show your order status. You can also see it anytime under My Account → My Orders.",
    roman: "Pehle sign in karein, phir main aap ke order ka status bata sakti hoon. Status My Account → My Orders mein bhi kabhi bhi dekh sakte hain.",
    ur: "پہلے سائن ان کریں، پھر میں آپ کے آرڈر کا اسٹیٹس بتا سکتی ہوں۔ اسٹیٹس My Account → My Orders میں بھی کبھی بھی دیکھ سکتے ہیں۔",
  },
  trackNone: {
    en: "You have no orders yet. When you place an order, its tracking will appear under My Account → My Orders.",
    roman: "Aap ka abhi koi order nahi hai. Jab order karein ge to tracking My Account → My Orders mein dikhegi.",
    ur: "آپ کا ابھی کوئی آرڈر نہیں ہے۔ جب آرڈر کریں گے تو ٹریکنگ My Account → My Orders میں دکھے گی۔",
  },
  trackOrder: {
    en: (o: Order) => `Order ${o.orderNumber}: ${STATUS_LABEL[o.status]}. Total ${rs(o.total)} (${o.paymentMethod === "cod" ? "Cash on Delivery" : "Online payment"}), placed ${new Date(o.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}.${o.deliveryEstimate ? ` Delivery estimate: ${o.deliveryEstimate}.` : ""}${o.deliveryMessage ? ` ${o.deliveryMessage}` : ""} Full tracking timeline is in My Account → My Orders.`,
    roman: (o: Order) => `Order ${o.orderNumber}: ${STATUS_LABEL[o.status]}. Total ${rs(o.total)} (${o.paymentMethod === "cod" ? "Cash on Delivery" : "Online payment"}).${o.deliveryEstimate ? ` Delivery estimate: ${o.deliveryEstimate}.` : ""}${o.deliveryMessage ? ` ${o.deliveryMessage}` : ""} Poori tracking My Account → My Orders mein hai.`,
    ur: (o: Order) => `آرڈر ${o.orderNumber}: ${STATUS_LABEL[o.status]}۔ کل ${rs(o.total)}۔${o.deliveryEstimate ? ` ڈیلیوری کا اندازہ: ${o.deliveryEstimate}۔` : ""} مکمل ٹریکنگ My Account → My Orders میں ہے۔`,
  },
  returns: {
    en: "If a delivered order has a problem, open My Account → My Orders and request a return/refund with the reason. We will review it and update the status there. You can also cancel an order before it is shipped from the same page.",
    roman: "Agar delivered order mein koi masla ho to My Account → My Orders mein ja kar wajah likh kar return/refund request karein. Hum check karke status wahin update kar dein ge. Shipped hone se pehle order cancel bhi usi page se ho sakta hai.",
    ur: "اگر ڈیلیور شدہ آرڈر میں کوئی مسئلہ ہو تو My Account → My Orders میں جا کر وجہ لکھ کر ریٹرن/ریفنڈ کی درخواست کریں۔ ہم جانچ کر اسٹیٹس وہیں اپ ڈیٹ کر دیں گے۔ بھیجے جانے سے پہلے آرڈر منسوخ بھی اسی صفحے سے ہو سکتا ہے۔",
  },
  contact: {
    en: (s: Settings) => {
      const bits = [s.contactPhone && `Phone: ${s.contactPhone}`, s.contactEmail && `Email: ${s.contactEmail}`, s.contactAddress && `Address: ${s.contactAddress}`].filter(Boolean);
      return bits.length ? `You can reach ${s.storeName} here:\n${bits.join("\n")}` : `Contact details are in the footer of this website. You can also ask me anything about books, prices, delivery or your order right here.`;
    },
    roman: (s: Settings) => {
      const bits = [s.contactPhone && `Phone: ${s.contactPhone}`, s.contactEmail && `Email: ${s.contactEmail}`, s.contactAddress && `Address: ${s.contactAddress}`].filter(Boolean);
      return bits.length ? `${s.storeName} se rabta:\n${bits.join("\n")}` : `Contact details website ke footer mein hain. Books, prices, delivery ya order ke baare mein yahin mujh se bhi pooch sakte hain.`;
    },
    ur: (s: Settings) => {
      const bits = [s.contactPhone && `فون: ${s.contactPhone}`, s.contactEmail && `ای میل: ${s.contactEmail}`, s.contactAddress && `پتہ: ${s.contactAddress}`].filter(Boolean);
      return bits.length ? `${s.storeName} سے رابطہ:\n${bits.join("\n")}` : `رابطے کی تفصیل ویب سائٹ کے فوٹر میں ہے۔ کتابوں، قیمتوں، ڈیلیوری یا آرڈر کے بارے میں یہیں مجھ سے بھی پوچھ سکتے ہیں۔`;
    },
  },
  about: {
    en: (s: Settings, cats: number, books: number) => `KLR Law Publications (Key Law Reports) has been serving Pakistan's legal community since 1982 — over four decades of legal publishing. We publish law reports, 10 law journals (including Key Law Reports, PLR, PSC and SLR), professional law books and judicial examination preparation material. Right now the store has ${books} books in ${cats} categories. Full history, journals, mission and vision are on the About Us page (footer / menu).`,
    roman: (s: Settings, cats: number, books: number) => `KLR Law Publications (Key Law Reports) 1982 se Pakistan ki legal community ki khidmat kar raha hai — chaar dahaiyon se zyada ka tajurba. Hum law reports, 10 law journals (Key Law Reports, PLR, PSC, SLR waghera), professional law books aur judicial examination ki tayyari ki books publish karte hain. Is waqt store mein ${cats} categories mein ${books} books hain. Poori history, journals, mission aur vision About Us page par hai (footer / menu mein).`,
    ur: (s: Settings, cats: number, books: number) => `${s.storeName} — 1982 سے سول و کریمنل لاء پبلیکیشنز۔ ہم قانون کی کتابیں، نصابی کتابیں، ای بکس، بیئر ایکٹس، لاء رپورٹس و جرنلز اور عدالتی امتحان کی تیاری کی کتابیں شائع کرتے ہیں۔ اس وقت اسٹور میں ${cats} کیٹیگریز میں ${books} کتابیں ہیں۔`,
  },
  cart: {
    en: (n: number) => n ? `You have ${n} item${n === 1 ? "" : "s"} in your cart. Tap below to open it and checkout.` : "Your cart is empty right now. Tell me what kind of book you need and I will suggest some.",
    roman: (n: number) => n ? `Aap ki cart mein ${n} item${n === 1 ? "" : "s"} hain. Neeche tap karke cart kholein aur checkout karein.` : "Aap ki cart abhi khaali hai. Batayein kis tarah ki book chahiye, main suggest karti hoon.",
    ur: (n: number) => n ? `آپ کی کارٹ میں ${n} آئٹمز ہیں۔ نیچے ٹیپ کر کے کارٹ کھولیں اور چیک آؤٹ کریں۔` : "آپ کی کارٹ ابھی خالی ہے۔ بتائیں کس طرح کی کتاب چاہیے، میں تجویز کرتی ہوں۔",
  },
  fallback: {
    en: "I can help with books, categories, prices, stock, delivery charges, Cash on Delivery, how to order, and your order status. Try asking for a book name, a category, or tap one of the quick questions below.",
    roman: "Main books, categories, prices, stock, delivery charges, Cash on Delivery, order karne ka tareeqa aur order status mein madad kar sakti hoon. Book ka naam ya category batayein, ya neeche diye gaye sawalon mein se ek tap karein.",
    ur: "میں کتابوں، کیٹیگریز، قیمتوں، اسٹاک، ڈیلیوری چارجز، کیش آن ڈیلیوری، آرڈر کرنے کے طریقے اور آرڈر اسٹیٹس میں مدد کر سکتی ہوں۔ کتاب کا نام یا کیٹیگری بتائیں، یا نیچے دیے گئے سوالوں میں سے ایک ٹیپ کریں۔",
  },
  openCart: { en: "Open Cart", roman: "Cart Kholein", ur: "کارٹ کھولیں" },
  openAccount: { en: "My Orders", roman: "Mere Orders", ur: "میرے آرڈرز" },
  signIn: { en: "Sign In", roman: "Sign In Karein", ur: "سائن ان کریں" },
  browseAll: { en: "Browse All Books", roman: "Saari Books Dekhein", ur: "تمام کتابیں دیکھیں" },
};

const STOP = new Set(["the", "a", "an", "is", "are", "of", "for", "me", "i", "want", "need", "show", "give", "please", "book", "books", "price", "kitni", "kitne", "hai", "hain", "chahiye", "dikhao", "batao", "mujhe", "wala", "wali", "ke", "ki", "ka", "mein", "par", "aur", "bhi", "to", "se", "under", "below", "within", "upto", "up", "rs", "rupees", "pkr", "law", "legal", "edition"]);

function tokens(text: string): string[] {
  return text.toLowerCase().replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter((w) => w.length > 2 && !STOP.has(w));
}

const URDU_TERMS: Record<string, string> = {
  "سول": "civil", "کریمنل": "criminal", "فوجداری": "criminal", "قانون": "law",
  "امتحان": "judicial examination", "عدالتی": "judicial", "کتاب": "book",
  "قیمت": "price", "ٹیکس": "tax", "معاہدہ": "contract", "ثبوت": "evidence",
  "آئین": "constitution", "رپورٹ": "reports", "جرنل": "journals",
};
function searchBooks(books: Book[], query: string): Book[] {
  let q = query;
  for (const [ur, en] of Object.entries(URDU_TERMS)) q = q.split(ur).join(` ${en} `);
  const toks = tokens(q);
  if (!toks.length) return [];
  const scored = books.map((b) => {
    const hay = `${b.title} ${b.author} ${b.categoryName} ${b.description}`.toLowerCase();
    let score = 0;
    for (const t of toks) {
      if (b.title.toLowerCase().includes(t)) score += 3;
      else if (hay.includes(t)) score += 1;
    }
    return { b, score };
  }).filter((x) => x.score > 0).sort((x, y) => y.score - x.score || y.b.id - x.b.id);
  return scored.map((x) => x.b);
}

export function answerQuestion(raw: string, ctx: AssistantContext): AssistantReply {
  const q = raw.trim();
  const lang = detectLang(q);
  const lower = q.toLowerCase();
  const books = ctx.books.filter((b) => b.active);
  const cats = ctx.categories.filter((c) => c.active);
  const inStockFirst = (list: Book[]) => [...list].sort((a, b) =>
    Number(!a.unlimited && a.stock <= 0) - Number(!b.unlimited && b.stock <= 0));

  // Order number mentioned directly, e.g. KLR-1234
  const orderNo = q.match(/[A-Za-z]{2,}-?\d{3,}/)?.[0]?.toUpperCase();
  if (orderNo && ctx.orders.length) {
    const found = ctx.orders.find((o) => o.orderNumber.toUpperCase() === orderNo);
    if (found) return { text: T.trackOrder[lang](found), action: { label: T.openAccount[lang], view: "account" } };
  }

  if (/^(hi|hello|hey|salam|assalam|aoa|hyy+)\b/.test(lower) || /السلام|سلام/.test(q)) {
    return { text: T.greeting[lang] };
  }
  if (/(track|status|kahan|kab aye|kab mile|order.*(kya|status)|میرا آرڈر|آرڈر.*اسٹیٹس)/.test(lower) && /(order|آرڈر)/.test(lower + q)) {
    if (!ctx.signedIn) return { text: T.trackSignIn[lang], action: { label: T.signIn[lang], view: "auth" } };
    if (!ctx.orders.length) return { text: T.trackNone[lang] };
    const latest = [...ctx.orders].sort((a, b) => b.id - a.id)[0];
    return { text: T.trackOrder[lang](latest), action: { label: T.openAccount[lang], view: "account" } };
  }
  if (/(deliver|shipping|ڈیلیوری|پہنچ)/.test(lower + q) && /(charge|cost|fee|kitne|kitni|free|چارج|کتنے)/.test(lower + q)) {
    return { text: T.delivery[lang](ctx.settings) };
  }
  if (/(cash on delivery|\bcod\b|payment|\bpay\b|ادائیگی|کیش)/.test(lower + q)) {
    return { text: T.payment[lang](ctx.settings) };
  }
  if (/(how (to|do i) order|order kese|order kaise|order karna|buy kese|kharid|آرڈر کیسے|خرید)/.test(lower + q)) {
    return { text: T.howToOrder[lang], action: { label: T.browseAll[lang], view: "catalogue" } };
  }
  if (/(return|refund|exchange|cancel|واپس|ریفنڈ|منسوخ)/.test(lower + q)) {
    return { text: T.returns[lang], action: ctx.signedIn ? { label: T.openAccount[lang], view: "account" } : undefined };
  }
  if (/(contact|phone|number|email|address|rabta|رابطہ|فون|پتہ)/.test(lower + q)) {
    return { text: T.contact[lang](ctx.settings) };
  }
  if (/(about|klr kya|who are|1982|کے ایل آر)/.test(lower + q)) {
    return { text: T.about[lang](ctx.settings, cats.length, books.length) };
  }
  if (/(cart|basket|ٹوکری|کارٹ)/.test(lower + q) && !/(add|daal|ڈال)/.test(lower + q)) {
    return { text: T.cart[lang](ctx.cartCount), action: ctx.cartCount ? { label: T.openCart[lang], view: "cart" } : undefined };
  }
  if (/(categor|قسم|کیٹیگری)/.test(lower + q) && !searchBooks(books, q).length) {
    const list = cats.map((c) => `• ${c.name} (${books.filter((b) => b.categoryId === c.id).length})`).join("\n");
    return { text: T.categories[lang](list) };
  }

  // Price ceiling: "under Rs. 2,000", "2000 ke andar", "2000 سے کم"
  const amountMatch = q.replace(/,/g, "").match(/(\d{3,7})/);
  if (amountMatch && /(under|below|within|upto|up to|andar|neeche|sasta|سے کم|اندر)/.test(lower + q)) {
    const amt = Number(amountMatch[1]);
    const within = inStockFirst(books.filter((b) => b.price <= amt).sort((a, b) => a.price - b.price));
    const show = within.length ? within.slice(0, 4) : [...books].sort((a, b) => a.price - b.price).slice(0, 4);
    return { text: T.under[lang](rs(amt), within.length), books: show };
  }
  if (/(cheapest|sab se sasti|sasti|lowest|سب سے سستی)/.test(lower + q)) {
    return { text: T.cheapest[lang], books: inStockFirst([...books].sort((a, b) => a.price - b.price)).slice(0, 4) };
  }
  if (/(latest|new|nayi|naye|newest|تازہ|نئی)/.test(lower + q)) {
    const latest = books.filter((b) => b.latest);
    const show = inStockFirst(latest.length ? latest : [...books].sort((a, b) => b.id - a.id)).slice(0, 4);
    return { text: T.latest[lang], books: show };
  }
  if (/(featured|best|popular|recommend|suggest|مشہور|تجویز)/.test(lower + q) && !searchBooks(books, q).length) {
    const feat = books.filter((b) => b.featured);
    const show = inStockFirst(feat.length ? feat : books).slice(0, 4);
    return { text: T.featured[lang], books: show };
  }

  // A category named in the question
  const catHit = cats.find((c) => {
    const nameToks = tokens(c.name).filter((t) => !["law", "legal"].includes(t));
    return nameToks.length && nameToks.some((t) => lower.includes(t));
  });
  const found = searchBooks(books, q);
  if (catHit && found.length <= 1) {
    const inCat = inStockFirst(books.filter((b) => b.categoryId === catHit.id));
    return { text: T.booksIn[lang](catHit.name, inCat.length), books: inCat.slice(0, 4) };
  }
  if (found.length === 1) {
    return { text: T.bookInfo[lang](found[0]), books: found };
  }
  if (found.length > 1) {
    return { text: T.found[lang](found.length), books: inStockFirst(found).slice(0, 4) };
  }
  if (catHit) {
    const inCat = inStockFirst(books.filter((b) => b.categoryId === catHit.id));
    return { text: T.booksIn[lang](catHit.name, inCat.length), books: inCat.slice(0, 4) };
  }
  return { text: T.fallback[lang], action: { label: T.browseAll[lang], view: "catalogue" } };
}

export const QUICK_PROMPTS = [
  "Show latest books",
  "What categories do you have?",
  "Books under Rs. 2,000",
  "Delivery charges?",
  "Cash on Delivery available?",
  "Track my order",
];
export const GREETING_EN =
  "Assalam-o-Alaikum! I am the KLR Law Publications assistant. Ask me about our books, categories, prices, delivery, Cash on Delivery, or your order — in English, Roman Urdu, or Urdu. I can also suggest books for you.";
