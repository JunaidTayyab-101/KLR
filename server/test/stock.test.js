// Stock-rule tests against the demo-mode API (no Supabase env needed).
// Rule: stock 5 -> order 3 -> 2 left -> order 3 refused -> order 2 -> 0
// -> order 1 refused. Plus duplicate-line aggregation, unlimited toggle,
// online-payment refusal, cancel restores stock exactly once.
const { spawn } = require("child_process");
const PORT = 4107;
const BASE = `http://127.0.0.1:${PORT}`;
let pass = 0, fail = 0;
function check(name, cond) { cond ? pass++ : fail++; console.log(`${cond ? "PASS" : "FAIL"} ${name}`); }
async function req(path, { method = "GET", token, body } = {}) {
  const res = await fetch(BASE + path, {
    method, headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, data: await res.json().catch(() => ({})) };
}
(async () => {
  const env = { ...process.env, PORT: String(PORT) };
  env.SUPABASE_URL = ""; env.SUPABASE_ANON_KEY = ""; // empty = demo mode, overrides server/.env
  const server = spawn("node", ["src/index.js"], { cwd: __dirname + "/..", env, stdio: "ignore" });
  try {
    for (let i = 0; i < 50; i++) {
      try { const h = await req("/api/health"); if (h.data.ok) break; } catch {}
      await new Promise((r) => setTimeout(r, 200));
    }
    const health = await req("/api/health");
    check("health demo mode", health.data.mode === "demo");
    const store = await req("/api/store");
    check("store 10 categories", store.data.categories.length === 10);
    check("store 50 books", store.data.books.length === 50);
    check("admin setup needed", store.data.adminSetupNeeded === true);

    const admin = await req("/api/admin/setup", { method: "POST", body: { email: "admin@test.local", password: "secret1" } });
    const at = admin.data.token;
    check("admin setup", Boolean(at));
    // Book with stock exactly 5
    const book5 = store.data.books.find((b) => b.stock === 5 && !b.unlimited);
    const reg = await req("/api/auth/register", { method: "POST", body: { name: "Test", email: "c@test.local", phone: "0300", password: "secret1" } });
    const ct = reg.data.token;
    check("customer register", Boolean(ct));
    const order = (items, paymentMethod = "cod") => req("/api/orders", {
      method: "POST", token: ct,
      body: { items, paymentMethod, name: "Test", phone: "0300", address: "Street 1", area: "", deliveryLocation: "" },
    });
    const stockOf = async (id) => (await req("/api/store")).data.books.find((b) => b.id === id).stock;

    let r = await order([{ bookId: book5.id, qty: 3 }]);
    check("order 3 of stock 5 ok", r.status === 200);
    check("stock now 2", (await stockOf(book5.id)) === 2);
    r = await order([{ bookId: book5.id, qty: 3 }]);
    check("order 3 of stock 2 refused", r.status === 400);
    check("stock still 2", (await stockOf(book5.id)) === 2);
    r = await order([{ bookId: book5.id, qty: 1 }, { bookId: book5.id, qty: 2 }]);
    check("duplicate lines aggregated (1+2>2) refused", r.status === 400);
    r = await order([{ bookId: book5.id, qty: 2 }]);
    check("order 2 ok", r.status === 200);
    const lastOrderId = r.data.order.id;
    check("stock now 0", (await stockOf(book5.id)) === 0);
    r = await order([{ bookId: book5.id, qty: 1 }]);
    check("order at stock 0 refused", r.status === 400);
    r = await order([{ bookId: book5.id, qty: 1 }], "online");
    check("online payment refused while disabled", r.status === 400 && /coming soon/i.test(r.data.error));

    r = await req(`/api/orders/${lastOrderId}/cancel`, { method: "POST", token: ct, body: { reason: "test" } });
    check("cancel ok", r.status === 200);
    check("stock restored to 2", (await stockOf(book5.id)) === 2);
    r = await req(`/api/orders/${lastOrderId}/cancel`, { method: "POST", token: ct, body: { reason: "again" } });
    check("second cancel refused (restore once)", r.status === 400);
    check("stock still 2 after second cancel", (await stockOf(book5.id)) === 2);

    // Unlimited toggle via Admin
    const save = await req("/api/admin/books", { method: "POST", token: at, body: {
      id: book5.id, title: book5.title, author: book5.author, categoryId: book5.categoryId,
      price: book5.price, compareAtPrice: book5.compareAtPrice, stock: 0, unlimited: true,
      imageRef: book5.imageRef, description: book5.description, featured: book5.featured,
      latest: book5.latest, active: true } });
    check("admin set unlimited", save.status === 200);
    r = await order([{ bookId: book5.id, qty: 50 }]);
    check("unlimited order 50 at stock 0 ok", r.status === 200);

    const noAuth = await req("/api/orders", { method: "POST", body: { items: [{ bookId: book5.id, qty: 1 }], paymentMethod: "cod", name: "x", phone: "x", address: "x" } });
    check("order without account refused", noAuth.status === 401);
    const adminData = await req("/api/admin/data", { token: at });
    check("admin data loads", adminData.status === 200 && adminData.data.stats.totalBooks === 50);
    const custAdmin = await req("/api/admin/data", { token: ct });
    check("customer cannot load admin data", custAdmin.status === 403);
  } finally {
    server.kill();
  }
  console.log(`\n${pass} pass, ${fail} fail`);
  process.exit(fail ? 1 : 0);
})();
