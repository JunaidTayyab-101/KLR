// KLR Law Publishers API — Node.js + Express + Supabase.
// Modes:
//  - Supabase mode (SUPABASE_URL + SUPABASE_ANON_KEY set): real database,
//    Supabase Auth JWTs verified per request, RLS + place_order RPC enforce
//    stock in the database. The service_role key is never used; requests run
//    as the signed-in user (anon key + their JWT), so RLS always applies.
//  - Demo mode (no Supabase env): in-memory catalogue/orders/auth with the
//    same stock rule, so the store can be tried locally. Data resets on
//    restart. Health endpoint reports the mode clearly.
require("dotenv").config();
const express = require("express");
const cors = require("cors");
const crypto = require("crypto");
const { createClient } = require("@supabase/supabase-js");
const demoData = require("./demo-data.json");

const SUPABASE_URL = process.env.SUPABASE_URL || "";
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY || "";
const SUPABASE_MODE = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
const PORT = Number(process.env.PORT || 4000);
const demoVisits = new Map();
const pakistanDate = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Karachi", dateStyle: "short" });

const app = express();
app.use(express.json({ limit: "15mb" }));
const corsOrigins = (process.env.CORS_ORIGIN || "")
  .split(",").map((s) => s.trim()).filter(Boolean);
app.use(cors({
  origin(origin, cb) {
    if (!origin || corsOrigins.length === 0 || corsOrigins.includes(origin)
      || /^https:\/\/[a-z0-9-]+\.vercel\.app$/.test(origin)
      || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) return cb(null, true);
    return cb(new Error("Origin not allowed by CORS"));
  },
}));

const wrap = (fn) => (req, res) => fn(req, res).catch((e) => {
  res.status(e.status || 400).json({ error: e.message || "Something went wrong." });
});
function fail(status, message) { const e = new Error(message); e.status = status; return e; }

// ---------------- shared mapping ----------------
function publicSettings(s) {
  const img = (ref) => (!ref || ref.startsWith("demo:") ? null : ref);
  return { ...s, heroImageUrl: img(s.heroImageRef), heroOfferImageUrl: img(s.heroOfferImageRef), printingImageUrl: img(s.printingImageRef), logoUrl: img(s.logoRef) };
}
function mapBook(b, catNames) {
  return {
    id: b.id, title: b.title, author: b.author || "", categoryId: b.category_id ?? b.categoryId,
    categoryName: catNames.get(b.category_id ?? b.categoryId) || "",
    price: b.price, compareAtPrice: b.compare_at_price ?? b.compareAtPrice ?? null,
    stock: b.stock, unlimited: Boolean(b.unlimited),
    imageRef: b.image_ref ?? b.imageRef ?? null,
    imageUrl: (b.image_ref ?? b.imageRef) && !(b.image_ref ?? b.imageRef).startsWith("demo:")
      ? (b.image_ref ?? b.imageRef) : null,
    description: String(b.description || "").replace(/\s*Demo book — Admin can edit or replace it with a real title\.?/g, "").trim(),
    featured: Boolean(b.featured), latest: Boolean(b.latest),
    active: Boolean(b.active), demo: false,
    createdAt: b.created_at || b.createdAt || new Date().toISOString(),
  };
}
function mapCategory(c) {
  return { id: c.id, name: c.name, description: c.description || "", sortOrder: c.sort_order ?? c.sortOrder ?? 0, active: Boolean(c.active) };
}
function mapOrder(o, items) {
  return {
    id: o.id, orderNumber: o.order_number ?? o.orderNumber, customerId: String(o.customer_id ?? o.customerId),
    status: o.status, subtotal: o.subtotal,
    deliveryCharge: o.delivery_charge ?? o.deliveryCharge, total: o.total,
    paymentMethod: o.payment_method ?? o.paymentMethod,
    customerName: o.customer_name ?? o.customerName, phone: o.phone, address: o.address,
    area: o.area || "", deliveryLocation: o.delivery_location ?? o.deliveryLocation ?? "",
    cancelReason: o.cancel_reason ?? o.cancelReason ?? "",
    deliveryEstimate: o.delivery_estimate ?? o.deliveryEstimate ?? "",
    deliveryMessage: o.delivery_message ?? o.deliveryMessage ?? "",
    createdAt: o.created_at || o.createdAt,
    items: items.map((i) => ({
      id: i.id, bookId: i.book_id ?? i.bookId ?? null, title: i.title, author: i.author || "",
      price: i.price, qty: i.qty, imageRef: i.image_ref ?? i.imageRef ?? null,
      imageUrl: (i.image_ref ?? i.imageRef) && !(i.image_ref ?? i.imageRef).startsWith("demo:")
        ? (i.image_ref ?? i.imageRef) : null,
    })),
  };
}
function mapReturn(r, orderNumbers) {
  return {
    id: r.id, orderId: r.order_id ?? r.orderId,
    orderNumber: orderNumbers?.get(r.order_id ?? r.orderId) || r.orderNumber || "",
    customerId: String(r.customer_id ?? r.customerId), reason: r.reason, status: r.status,
    adminNote: r.admin_note ?? r.adminNote ?? "", createdAt: r.created_at || r.createdAt,
  };
}

// ---------------- demo mode state ----------------
const demo = (() => {
  const categories = demoData.categories.map((c, i) => ({ id: i + 1, ...c, sortOrder: i, active: true }));
  const catId = (name) => categories.find((c) => c.name === name)?.id || categories[0].id;
  const books = demoData.books.map((b, i) => ({
    id: i + 1, title: b.title, author: "KLR Editorial", categoryId: catId(b.category),
    price: b.price, compareAtPrice: b.compareAtPrice, stock: b.stock, unlimited: false,
    imageRef: b.cover, description: b.description, featured: Boolean(b.featured),
    latest: Boolean(b.latest), active: true, demo: true, createdAt: new Date().toISOString(),
  }));
  return {
    settings: { ...demoData.settings }, categories, books,
    customers: [], admin: null, sessions: new Map(),
    orders: [], orderItems: [], returns: [], nextOrderId: 1, nextItemId: 1, nextReturnId: 1,
  };
})();
function hashPw(password, salt) {
  return crypto.createHash("sha256").update(`${salt}:${password}`).digest("hex");
}
function demoToken(session) {
  const token = crypto.randomUUID() + "." + crypto.randomUUID();
  demo.sessions.set(token, session);
  return token;
}
function aggregateItems(items) {
  const agg = new Map();
  for (const it of items || []) {
    const qty = Math.floor(Number(it.qty));
    if (!it.bookId || !Number.isFinite(qty) || qty < 1) throw fail(400, "Invalid item quantity.");
    agg.set(Number(it.bookId), (agg.get(Number(it.bookId)) || 0) + qty);
  }
  if (agg.size === 0) throw fail(400, "Your cart is empty.");
  return agg;
}
// Exact stock rule (demo mode; Supabase mode enforces it in place_order RPC):
// running deduction, over-stock refused, stock 0 takes no orders,
// unlimited books skip stock, duplicate lines aggregated first.
function demoPlaceOrder(customer, body) {
  const s = demo.settings;
  if (body.paymentMethod === "cod" && !s.codEnabled) throw fail(400, "Cash on Delivery is not available right now.");
  if (body.paymentMethod === "online" && !s.onlinePaymentEnabled)
    throw fail(400, "Online Payment is coming soon and cannot be selected yet.");
  if (!["cod", "online"].includes(body.paymentMethod)) throw fail(400, "Please choose a payment method.");
  const agg = aggregateItems(body.items);
  const lines = [];
  for (const [bookId, qty] of agg) {
    const book = demo.books.find((b) => b.id === bookId);
    if (!book || !book.active) throw fail(400, "One of the books in your cart is no longer available.");
    if (!book.unlimited) {
      if (book.stock <= 0) throw fail(400, `"${book.title}" is out of stock and cannot be ordered.`);
      if (qty > book.stock)
        throw fail(400, `Only ${book.stock} cop${book.stock === 1 ? "y" : "ies"} of "${book.title}" ${book.stock === 1 ? "is" : "are"} in stock. Please reduce the quantity.`);
    }
    lines.push({ book, qty });
  }
  const subtotal = lines.reduce((sum, l) => sum + l.book.price * l.qty, 0);
  const deliveryCharge = s.freeDeliveryThreshold > 0 && subtotal >= s.freeDeliveryThreshold ? 0 : s.deliveryCharge;
  for (const l of lines) if (!l.book.unlimited) l.book.stock -= l.qty;
  const order = {
    id: demo.nextOrderId++,
    orderNumber: "KLR-" + crypto.randomBytes(4).toString("hex").toUpperCase(),
    customerId: customer.id, status: "new", subtotal, deliveryCharge,
    total: subtotal + deliveryCharge, paymentMethod: body.paymentMethod,
    customerName: body.name, phone: body.phone, address: body.address,
    area: body.area || "", deliveryLocation: body.deliveryLocation || "",
    cancelReason: "", deliveryEstimate: "", deliveryMessage: "",
    stockRestored: false, createdAt: new Date().toISOString(),
  };
  demo.orders.push(order);
  const items = lines.map((l) => {
    const item = {
      id: demo.nextItemId++, orderId: order.id, bookId: l.book.id, title: l.book.title,
      author: l.book.author, price: l.book.price, qty: l.qty, imageRef: l.book.imageRef,
    };
    demo.orderItems.push(item);
    return item;
  });
  return mapOrder(order, items);
}
function demoRestoreStock(order) {
  if (order.stockRestored) return;
  for (const item of demo.orderItems.filter((i) => i.orderId === order.id)) {
    const book = demo.books.find((b) => b.id === item.bookId);
    if (book && !book.unlimited) book.stock += item.qty;
  }
  order.stockRestored = true;
}

// ---------------- Supabase helpers ----------------
function sbClient(token) {
  return createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { persistSession: false },
    global: token ? { headers: { Authorization: `Bearer ${token}` } } : {},
  });
}
function bearer(req) {
  const h = req.headers.authorization || "";
  return h.startsWith("Bearer ") ? h.slice(7) : "";
}
async function requireUser(req) {
  if (!SUPABASE_MODE) {
    const session = demo.sessions.get(bearer(req));
    if (!session) throw fail(401, "Please sign in to continue.");
    return session;
  }
  const token = bearer(req);
  if (!token) throw fail(401, "Please sign in to continue.");
  const sb = sbClient(token);
  const { data, error } = await sb.auth.getUser(token);
  if (error || !data.user) throw fail(401, "Please sign in to continue.");
  const { data: profile } = await sb.from("profiles").select("*").eq("id", data.user.id).single();
  return { sb, user: data.user, profile };
}
async function requireCustomer(req) {
  const auth = await requireUser(req);
  if (!SUPABASE_MODE) {
    if (auth.type !== "customer") throw fail(401, "Please sign in to continue.");
    const customer = demo.customers.find((c) => c.id === auth.id);
    if (!customer) throw fail(401, "Please sign in to continue.");
    return { ...auth, customer };
  }
  return auth;
}
async function requireAdmin(req) {
  const auth = await requireUser(req);
  if (!SUPABASE_MODE) {
    if (auth.type !== "admin") throw fail(403, "Admin sign-in required. Please sign in again.");
    return auth;
  }
  if (!auth.profile || auth.profile.role !== "admin")
    throw fail(403, "This account is not the store Admin.");
  return auth;
}
async function sbSettings(sb) {
  const { data, error } = await sb.from("settings").select("data").eq("id", 1).single();
  if (error) throw fail(500, "Store settings could not be loaded. Has supabase/schema.sql + seed.sql been run?");
  return { ...demoData.settings, ...(data.data || {}) };
}
async function sbCatalogue(sb, { activeOnly }) {
  let catQ = sb.from("categories").select("*").order("sort_order").order("id");
  let bookQ = sb.from("books").select("*").order("id", { ascending: false });
  if (activeOnly) { catQ = catQ.eq("active", true); bookQ = bookQ.eq("active", true); }
  const [{ data: cats, error: e1 }, { data: books, error: e2 }] = await Promise.all([catQ, bookQ]);
  if (e1 || e2) throw fail(500, "Catalogue could not be loaded. Has supabase/schema.sql + seed.sql been run?");
  const catNames = new Map(cats.map((c) => [c.id, c.name]));
  return { categories: cats.map(mapCategory), books: books.map((b) => mapBook(b, catNames)), catNames };
}
async function sbOrdersWithItems(sb, query) {
  const { data: orders, error } = await query;
  if (error) throw fail(500, error.message);
  if (!orders.length) return [];
  const { data: items } = await sb.from("order_items").select("*")
    .in("order_id", orders.map((o) => o.id)).order("id");
  return orders.map((o) => mapOrder(o, (items || []).filter((i) => i.order_id === o.id)));
}

// ---------------- public ----------------
app.post("/api/visits", wrap(async (req, res) => {
  const sessionId = req.body?.sessionId;
  if (typeof sessionId !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(sessionId)) {
    throw fail(400, "Invalid visit session.");
  }
  if (SUPABASE_MODE) {
    const { error } = await sbClient().rpc("record_store_visit", { p_session_id: sessionId });
    if (error) throw fail(503, "Visit counting is temporarily unavailable.");
  } else {
    const day = pakistanDate.format(new Date());
    if (!demoVisits.has(day)) demoVisits.set(day, new Set());
    demoVisits.get(day).add(sessionId.toLowerCase());
  }
  res.sendStatus(204);
}));

app.get("/api/health", (_req, res) => res.json({ ok: true, mode: SUPABASE_MODE ? "supabase" : "demo" }));

app.get("/api/store", wrap(async (_req, res) => {
  if (!SUPABASE_MODE) {
    const catNames = new Map(demo.categories.map((c) => [c.id, c.name]));
    return res.json({
      settings: publicSettings(demo.settings),
      categories: demo.categories.filter((c) => c.active).map(mapCategory),
      books: demo.books.filter((b) => b.active).map((b) => mapBook(b, catNames)),
      adminSetupNeeded: !demo.admin,
    });
  }
  const sb = sbClient();
  const [settings, catalogue, adminExists] = await Promise.all([
    sbSettings(sb), sbCatalogue(sb, { activeOnly: true }), sb.rpc("admin_exists"),
  ]);
  res.json({
    settings: publicSettings(settings),
    categories: catalogue.categories, books: catalogue.books,
    adminSetupNeeded: adminExists.data !== true,
  });
}));

app.get("/api/categories", wrap(async (_req, res) => {
  if (!SUPABASE_MODE) return res.json({ categories: demo.categories.filter((c) => c.active).map(mapCategory) });
  const { categories } = await sbCatalogue(sbClient(), { activeOnly: true });
  res.json({ categories });
}));

app.get("/api/books", wrap(async (req, res) => {
  let books;
  if (!SUPABASE_MODE) {
    const catNames = new Map(demo.categories.map((c) => [c.id, c.name]));
    books = demo.books.filter((b) => b.active).map((b) => mapBook(b, catNames));
  } else {
    books = (await sbCatalogue(sbClient(), { activeOnly: true })).books;
  }
  const { search = "", categoryId = "", sort = "newest" } = req.query;
  if (categoryId) books = books.filter((b) => b.categoryId === Number(categoryId));
  if (search) {
    const q = String(search).toLowerCase();
    books = books.filter((b) => `${b.title} ${b.author} ${b.categoryName}`.toLowerCase().includes(q));
  }
  if (sort === "price-asc") books.sort((a, b) => a.price - b.price);
  else if (sort === "price-desc") books.sort((a, b) => b.price - a.price);
  else if (sort === "title") books.sort((a, b) => a.title.localeCompare(b.title));
  else books.sort((a, b) => b.id - a.id);
  res.json({ books });
}));

app.get("/api/books/:id", wrap(async (req, res) => {
  const id = Number(req.params.id);
  let book = null;
  if (!SUPABASE_MODE) {
    const catNames = new Map(demo.categories.map((c) => [c.id, c.name]));
    const row = demo.books.find((b) => b.id === id && b.active);
    if (row) book = mapBook(row, catNames);
  } else {
    book = (await sbCatalogue(sbClient(), { activeOnly: true })).books.find((b) => b.id === id) || null;
  }
  if (!book) throw fail(404, "Book not found.");
  res.json({ book });
}));

// ---------------- auth (demo mode; Supabase mode uses Supabase Auth) ----------------
app.post("/api/auth/register", wrap(async (req, res) => {
  if (SUPABASE_MODE) throw fail(400, "Use Supabase Auth sign-up.");
  const { name, email, phone = "", password } = req.body || {};
  if (!name || !email || !password || password.length < 6)
    throw fail(400, "Please enter your name, email and a password of at least 6 characters.");
  if (demo.customers.some((c) => c.email.toLowerCase() === String(email).toLowerCase()))
    throw fail(400, "An account with this email already exists. Please sign in.");
  const salt = crypto.randomUUID();
  const customer = {
    id: crypto.randomUUID(), name, email, phone,
    passwordHash: hashPw(password, salt), salt, createdAt: new Date().toISOString(),
  };
  demo.customers.push(customer);
  res.json({ token: demoToken({ type: "customer", id: customer.id }) });
}));
app.post("/api/auth/login", wrap(async (req, res) => {
  if (SUPABASE_MODE) throw fail(400, "Use Supabase Auth sign-in.");
  const { email, password } = req.body || {};
  const customer = demo.customers.find((c) => c.email.toLowerCase() === String(email || "").toLowerCase());
  if (!customer || hashPw(password || "", customer.salt) !== customer.passwordHash)
    throw fail(401, "Email or password is incorrect.");
  res.json({ token: demoToken({ type: "customer", id: customer.id }) });
}));
app.post("/api/auth/logout", wrap(async (req, res) => {
  demo.sessions.delete(bearer(req));
  res.json({ ok: true });
}));
app.get("/api/me", wrap(async (req, res) => {
  const auth = await requireCustomer(req);
  if (!SUPABASE_MODE) {
    const c = auth.customer;
    return res.json({ customer: { id: c.id, name: c.name, email: c.email, phone: c.phone, createdAt: c.createdAt } });
  }
  const p = auth.profile || {};
  res.json({
    customer: {
      id: auth.user.id, name: p.name || auth.user.user_metadata?.name || "",
      email: auth.user.email, phone: p.phone || auth.user.user_metadata?.phone || "",
      createdAt: auth.user.created_at,
    },
  });
}));
app.get("/api/my-orders", wrap(async (req, res) => {
  const auth = await requireCustomer(req);
  if (!SUPABASE_MODE) {
    const orders = demo.orders.filter((o) => o.customerId === auth.customer.id)
      .sort((a, b) => b.id - a.id)
      .map((o) => mapOrder(o, demo.orderItems.filter((i) => i.orderId === o.id)));
    const numbers = new Map(demo.orders.map((o) => [o.id, o.orderNumber]));
    const returns = demo.returns.filter((r) => r.customerId === auth.customer.id)
      .sort((a, b) => b.id - a.id).map((r) => mapReturn(r, numbers));
    return res.json({ orders, returns });
  }
  const orders = await sbOrdersWithItems(auth.sb,
    auth.sb.from("orders").select("*").eq("customer_id", auth.user.id).order("id", { ascending: false }));
  const { data: rets } = await auth.sb.from("return_requests").select("*")
    .eq("customer_id", auth.user.id).order("id", { ascending: false });
  const numbers = new Map(orders.map((o) => [o.id, o.orderNumber]));
  res.json({ orders, returns: (rets || []).map((r) => mapReturn(r, numbers)) });
}));

// ---------------- orders ----------------
app.post("/api/orders", wrap(async (req, res) => {
  const auth = await requireCustomer(req); // account required before ordering
  const b = req.body || {};
  if (!b.name || !b.phone || !b.address) throw fail(400, "Please enter your name, phone and delivery address.");
  if (!SUPABASE_MODE) return res.json({ order: demoPlaceOrder(auth.customer, b) });
  const { data: orderId, error } = await auth.sb.rpc("place_order", {
    p_items: (b.items || []).map((i) => ({ book_id: Number(i.bookId), qty: Math.floor(Number(i.qty)) })),
    p_payment_method: b.paymentMethod, p_name: b.name, p_phone: b.phone,
    p_address: b.address, p_area: b.area || "", p_delivery_location: b.deliveryLocation || "",
  });
  if (error) throw fail(400, error.message);
  const orders = await sbOrdersWithItems(auth.sb, auth.sb.from("orders").select("*").eq("id", orderId));
  if (!orders[0]) throw fail(500, "Order placed but could not be loaded.");
  res.json({ order: orders[0] });
}));
app.post("/api/orders/:id/cancel", wrap(async (req, res) => {
  const auth = await requireCustomer(req);
  const id = Number(req.params.id);
  const reason = String(req.body?.reason || "").trim();
  if (!SUPABASE_MODE) {
    const order = demo.orders.find((o) => o.id === id && o.customerId === auth.customer.id);
    if (!order) throw fail(404, "Order not found.");
    if (order.status !== "new" && order.status !== "processing")
      throw fail(400, "Only New or Processing orders can be cancelled.");
    order.status = "cancelled"; order.cancelReason = reason;
    demoRestoreStock(order);
    return res.json({ ok: true });
  }
  const { error } = await auth.sb.rpc("cancel_order", { p_order_id: id, p_reason: reason });
  if (error) throw fail(400, error.message);
  res.json({ ok: true });
}));
app.post("/api/orders/:id/return", wrap(async (req, res) => {
  const auth = await requireCustomer(req);
  const id = Number(req.params.id);
  const reason = String(req.body?.reason || "").trim();
  if (!reason) throw fail(400, "Please write the reason for the return/refund request.");
  if (!SUPABASE_MODE) {
    const order = demo.orders.find((o) => o.id === id && o.customerId === auth.customer.id);
    if (!order) throw fail(404, "Order not found.");
    if (order.status !== "delivered") throw fail(400, "Return/Refund can only be requested for delivered orders.");
    if (demo.returns.some((r) => r.orderId === id && ["requested", "approved"].includes(r.status)))
      throw fail(400, "A return/refund request for this order is already in progress.");
    demo.returns.push({
      id: demo.nextReturnId++, orderId: id, customerId: auth.customer.id, reason,
      status: "requested", adminNote: "", createdAt: new Date().toISOString(),
    });
    return res.json({ ok: true });
  }
  const { data: order } = await auth.sb.from("orders").select("*")
    .eq("id", id).eq("customer_id", auth.user.id).single();
  if (!order) throw fail(404, "Order not found.");
  if (order.status !== "delivered") throw fail(400, "Return/Refund can only be requested for delivered orders.");
  const { data: existing } = await auth.sb.from("return_requests").select("id")
    .eq("order_id", id).in("status", ["requested", "approved"]);
  if (existing?.length) throw fail(400, "A return/refund request for this order is already in progress.");
  const { error } = await auth.sb.from("return_requests")
    .insert({ order_id: id, customer_id: auth.user.id, reason });
  if (error) throw fail(400, error.message);
  res.json({ ok: true });
}));

// ---------------- admin ----------------
app.post("/api/admin/setup", wrap(async (req, res) => {
  if (SUPABASE_MODE) throw fail(400, "Use Supabase Auth sign-up, then claim_first_admin.");
  const { email, password } = req.body || {};
  if (demo.admin) throw fail(400, "Admin account is already set. Please sign in.");
  if (!email || !password || password.length < 6)
    throw fail(400, "Please enter an Admin email and a password of at least 6 characters.");
  const salt = crypto.randomUUID();
  demo.admin = { email, passwordHash: hashPw(password, salt), salt };
  res.json({ token: demoToken({ type: "admin" }) });
}));
app.post("/api/admin/login", wrap(async (req, res) => {
  if (SUPABASE_MODE) throw fail(400, "Use Supabase Auth sign-in.");
  const { email, password } = req.body || {};
  if (!demo.admin) throw fail(400, "Admin account is not set yet. Please complete first-open setup.");
  if (String(email || "").toLowerCase() !== demo.admin.email.toLowerCase()
    || hashPw(password || "", demo.admin.salt) !== demo.admin.passwordHash)
    throw fail(401, "Admin email or password is incorrect.");
  res.json({ token: demoToken({ type: "admin" }) });
}));
app.post("/api/admin/logout", wrap(async (req, res) => {
  demo.sessions.delete(bearer(req));
  res.json({ ok: true });
}));
app.post("/api/admin/change-password", wrap(async (req, res) => {
  await requireAdmin(req);
  if (SUPABASE_MODE) throw fail(400, "Change the password through Supabase Auth.");
  const { currentPassword, newPassword } = req.body || {};
  if (hashPw(currentPassword || "", demo.admin.salt) !== demo.admin.passwordHash)
    throw fail(400, "Current Admin password is incorrect.");
  if (!newPassword || newPassword.length < 6)
    throw fail(400, "New password must be at least 6 characters.");
  demo.admin.salt = crypto.randomUUID();
  demo.admin.passwordHash = hashPw(newPassword, demo.admin.salt);
  res.json({ ok: true });
}));

function adminStats(books, orders, customers) {
  const counts = { new: 0, processing: 0, shipped: 0, delivered: 0, cancelled: 0 };
  for (const o of orders) counts[o.status] += 1;
  return {
    totalOrders: orders.length,
    revenue: orders.filter((o) => o.status !== "cancelled").reduce((s, o) => s + o.total, 0),
    totalBooks: books.length, totalCustomers: customers.length,
    lowStock: books.filter((b) => b.active && !b.unlimited && b.stock <= 3)
      .map((b) => ({ id: b.id, title: b.title, stock: b.stock })),
    counts,
  };
}
app.get("/api/admin/data", wrap(async (req, res) => {
  const auth = await requireAdmin(req);
  if (!SUPABASE_MODE) {
    const catNames = new Map(demo.categories.map((c) => [c.id, c.name]));
    const books = [...demo.books].sort((a, b) => b.id - a.id).map((b) => mapBook(b, catNames));
    const orders = [...demo.orders].sort((a, b) => b.id - a.id)
      .map((o) => mapOrder(o, demo.orderItems.filter((i) => i.orderId === o.id)));
    const numbers = new Map(demo.orders.map((o) => [o.id, o.orderNumber]));
    const customers = demo.customers.map((c) => ({
      id: c.id, name: c.name, email: c.email, phone: c.phone, createdAt: c.createdAt,
    }));
    return res.json({
      settings: publicSettings(demo.settings),
      categories: demo.categories.map(mapCategory), books, orders,
      returns: [...demo.returns].sort((a, b) => b.id - a.id).map((r) => mapReturn(r, numbers)),
      customers, stats: adminStats(books, orders, customers),
      visits: { today: demoVisits.get(pakistanDate.format(new Date()))?.size ?? 0,
        total: [...demoVisits.values()].reduce((sum, visits) => sum + visits.size, 0) },
    });
  }
  const sb = auth.sb;
  const [settings, catalogue, orders] = await Promise.all([
    sbSettings(sb), sbCatalogue(sb, { activeOnly: false }),
    sbOrdersWithItems(sb, sb.from("orders").select("*").order("id", { ascending: false })),
  ]);
  const [{ data: rets }, { data: profiles }, visitResult] = await Promise.all([
    sb.from("return_requests").select("*").order("id", { ascending: false }),
    sb.from("profiles").select("*").eq("role", "customer").order("created_at", { ascending: false }),
    sb.rpc("admin_store_visit_counts"),
  ]);
  const numbers = new Map(orders.map((o) => [o.id, o.orderNumber]));
  const customers = (profiles || []).map((p) => ({
    id: p.id, name: p.name || "", email: p.email || "", phone: p.phone || "", createdAt: p.created_at,
  }));
  res.json({
    settings: publicSettings(settings), categories: catalogue.categories,
    books: catalogue.books, orders,
    returns: (rets || []).map((r) => mapReturn(r, numbers)),
    customers, stats: adminStats(catalogue.books, orders, customers),
    visits: visitResult.error ? null : visitResult.data,
  });
}));

app.post("/api/admin/books", wrap(async (req, res) => {
  const auth = await requireAdmin(req);
  const b = req.body || {};
  if (!String(b.title || "").trim()) throw fail(400, "Please enter the book title.");
  const values = {
    title: String(b.title).trim(), author: String(b.author || "").trim(),
    category_id: Number(b.categoryId), price: Math.max(0, Math.round(Number(b.price) || 0)),
    compare_at_price: b.compareAtPrice == null ? null : Math.max(0, Math.round(Number(b.compareAtPrice) || 0)),
    stock: Math.max(0, Math.round(Number(b.stock) || 0)), unlimited: Boolean(b.unlimited),
    image_ref: b.imageRef || null, description: String(b.description || ""),
    featured: Boolean(b.featured), latest: Boolean(b.latest), active: Boolean(b.active),
  };
  if (!SUPABASE_MODE) {
    if (!demo.categories.some((c) => c.id === values.category_id)) throw fail(400, "Please choose a valid category.");
    const row = {
      id: b.id || Math.max(0, ...demo.books.map((x) => x.id)) + 1,
      title: values.title, author: values.author, categoryId: values.category_id,
      price: values.price, compareAtPrice: values.compare_at_price, stock: values.stock,
      unlimited: values.unlimited, imageRef: values.image_ref, description: values.description,
      featured: values.featured, latest: values.latest, active: values.active,
      demo: demo.books.find((x) => x.id === b.id)?.demo || false,
      createdAt: demo.books.find((x) => x.id === b.id)?.createdAt || new Date().toISOString(),
    };
    const idx = demo.books.findIndex((x) => x.id === row.id);
    if (idx >= 0) demo.books[idx] = row; else demo.books.push(row);
    return res.json({ id: row.id });
  }
  const q = b.id
    ? auth.sb.from("books").update({ ...values, updated_at: new Date().toISOString() }).eq("id", b.id).select("id").single()
    : auth.sb.from("books").insert(values).select("id").single();
  const { data, error } = await q;
  if (error) throw fail(400, error.message);
  res.json({ id: data.id });
}));
app.delete("/api/admin/books/:id", wrap(async (req, res) => {
  const auth = await requireAdmin(req);
  const id = Number(req.params.id);
  if (!SUPABASE_MODE) {
    demo.books = demo.books.filter((b) => b.id !== id);
    return res.json({ ok: true });
  }
  const { error } = await auth.sb.from("books").delete().eq("id", id);
  if (error) throw fail(400, error.message);
  res.json({ ok: true });
}));
app.post("/api/admin/categories", wrap(async (req, res) => {
  const auth = await requireAdmin(req);
  const b = req.body || {};
  if (!String(b.name || "").trim()) throw fail(400, "Please enter the category name.");
  const values = {
    name: String(b.name).trim(), description: String(b.description || ""),
    sort_order: Math.round(Number(b.sortOrder) || 0), active: Boolean(b.active),
  };
  if (!SUPABASE_MODE) {
    const row = {
      id: b.id || Math.max(0, ...demo.categories.map((x) => x.id)) + 1,
      name: values.name, description: values.description,
      sortOrder: values.sort_order, active: values.active,
    };
    const idx = demo.categories.findIndex((x) => x.id === row.id);
    if (idx >= 0) demo.categories[idx] = row; else demo.categories.push(row);
    return res.json({ id: row.id });
  }
  const q = b.id
    ? auth.sb.from("categories").update(values).eq("id", b.id).select("id").single()
    : auth.sb.from("categories").insert(values).select("id").single();
  const { data, error } = await q;
  if (error) throw fail(400, error.message);
  res.json({ id: data.id });
}));
app.delete("/api/admin/categories/:id", wrap(async (req, res) => {
  const auth = await requireAdmin(req);
  const id = Number(req.params.id);
  if (!SUPABASE_MODE) {
    const using = demo.books.filter((b) => b.categoryId === id).length;
    if (using > 0)
      throw fail(400, `This category has ${using} book(s). Move or delete those books first, or set the category inactive.`);
    demo.categories = demo.categories.filter((c) => c.id !== id);
    return res.json({ ok: true });
  }
  const { data: using } = await auth.sb.from("books").select("id").eq("category_id", id);
  if (using?.length)
    throw fail(400, `This category has ${using.length} book(s). Move or delete those books first, or set the category inactive.`);
  const { error } = await auth.sb.from("categories").delete().eq("id", id);
  if (error) throw fail(400, error.message);
  res.json({ ok: true });
}));
app.post("/api/admin/orders/:id", wrap(async (req, res) => {
  const auth = await requireAdmin(req);
  const id = Number(req.params.id);
  const b = req.body || {};
  if (!SUPABASE_MODE) {
    const order = demo.orders.find((o) => o.id === id);
    if (!order) throw fail(404, "Order not found.");
    const flow = ["new", "processing", "shipped", "delivered"];
    if (order.status === "cancelled") throw fail(400, "A cancelled order cannot be changed.");
    if (b.status === "cancelled") {
      if (order.status !== "new" && order.status !== "processing")
        throw fail(400, "Only New or Processing orders can be cancelled.");
      if (!String(b.cancelReason || "").trim()) throw fail(400, "Please write a cancellation reason.");
      order.status = "cancelled"; order.cancelReason = b.cancelReason;
      demoRestoreStock(order);
    } else {
      if (flow.indexOf(b.status) < flow.indexOf(order.status))
        throw fail(400, "Order status can only move forward.");
      order.status = b.status;
    }
    order.deliveryEstimate = b.deliveryEstimate || "";
    order.deliveryMessage = b.deliveryMessage || "";
    return res.json({ ok: true });
  }
  const { error } = await auth.sb.rpc("admin_update_order", {
    p_order_id: id, p_status: b.status, p_cancel_reason: b.cancelReason || "",
    p_delivery_estimate: b.deliveryEstimate || "", p_delivery_message: b.deliveryMessage || "",
  });
  if (error) throw fail(400, error.message);
  res.json({ ok: true });
}));
app.post("/api/admin/returns/:id", wrap(async (req, res) => {
  const auth = await requireAdmin(req);
  const id = Number(req.params.id);
  const b = req.body || {};
  if (!["requested", "approved", "rejected", "refund_paid"].includes(b.status))
    throw fail(400, "Invalid return status.");
  if (!SUPABASE_MODE) {
    const r = demo.returns.find((x) => x.id === id);
    if (!r) throw fail(404, "Return request not found.");
    r.status = b.status; r.adminNote = b.adminNote || "";
    return res.json({ ok: true });
  }
  const { error } = await auth.sb.from("return_requests")
    .update({ status: b.status, admin_note: b.adminNote || "" }).eq("id", id);
  if (error) throw fail(400, error.message);
  res.json({ ok: true });
}));
async function saveSettingsPatch(req, patch) {
  const auth = await requireAdmin(req);
  if (!SUPABASE_MODE) {
    demo.settings = { ...demo.settings, ...patch };
    return;
  }
  const current = await sbSettings(auth.sb);
  const { error } = await auth.sb.from("settings")
    .update({ data: { ...current, ...patch } }).eq("id", 1);
  if (error) throw fail(400, error.message);
}
app.post("/api/admin/content", wrap(async (req, res) => {
  const b = req.body || {};
  const keys = ["storeName", "announcement", "heroHeading", "heroText", "heroImageRef",
    "heritageHeading", "heritageText", "environmentHeading", "environmentText",
    "printingHeading", "printingText", "printingImageRef", "footerText", "logoRef"];
  const patch = {};
  for (const k of keys) if (typeof b[k] === "string") patch[k] = b[k];
  if (typeof b.heroOfferEnabled === "boolean") patch.heroOfferEnabled = b.heroOfferEnabled;
  for (const [key, max] of [["heroOfferTitle", 100], ["heroOfferText", 240], ["heroOfferImageRef", 2_000_000]]) {
    if (typeof b[key] === "string") patch[key] = b[key].trim().slice(0, max);
  }
  await saveSettingsPatch(req, patch);
  res.json({ ok: true });
}));
app.post("/api/admin/settings", wrap(async (req, res) => {
  const b = req.body || {};
  await saveSettingsPatch(req, {
    contactPhone: String(b.contactPhone || ""), contactEmail: String(b.contactEmail || ""),
    contactAddress: String(b.contactAddress || ""),
    deliveryCharge: Math.max(0, Math.round(Number(b.deliveryCharge) || 0)),
    freeDeliveryThreshold: Math.max(0, Math.round(Number(b.freeDeliveryThreshold) || 0)),
    codEnabled: Boolean(b.codEnabled), onlinePaymentEnabled: Boolean(b.onlinePaymentEnabled),
  });
  res.json({ ok: true });
}));
app.post("/api/admin/upload-image", wrap(async (req, res) => {
  await requireAdmin(req);
  if (SUPABASE_MODE) throw fail(400, "Upload images directly to Supabase Storage from the client.");
  const { dataBase64, contentType } = req.body || {};
  if (!["image/jpeg", "image/png", "image/webp", "image/gif"].includes(contentType))
    throw fail(400, "Please upload a JPG, PNG, WebP or GIF image.");
  if (!dataBase64 || dataBase64.length > 12_000_000)
    throw fail(400, "Image is too large. Please upload an image under about 9 MB.");
  const ref = `data:${contentType};base64,${dataBase64}`; // demo mode only; resets on restart
  res.json({ ref, url: ref });
}));

app.use((_req, res) => res.status(404).json({ error: "Not found." }));

if (require.main === module) {
  app.listen(PORT, () => console.log(`KLR API listening on ${PORT} (${SUPABASE_MODE ? "supabase" : "demo"} mode)`));
}
module.exports = app;
