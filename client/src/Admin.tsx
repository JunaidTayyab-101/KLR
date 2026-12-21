import { useEffect, useState, type ChangeEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
BookOpen, FolderOpen, LayoutDashboard, LogOut, Moon, Package, RotateCcw, Settings as SettingsIcon,
FileText, Store, Sun, Trash2, Users, X,
} from "lucide-react";
import { api } from "./api";
import {
demoCoverUrl, errMsg, fmtDate, rs, STATUS_LABEL, RETURN_LABEL, StatusPill, TrackTimeline,
type AdminData, type Book, type Category, type Order,
} from "./lib";


type AdminTab = "dashboard" | "books" | "categories" | "orders" | "returns" | "customers" | "content" | "settings";
const TABS: { key: AdminTab; label: string; icon: typeof LayoutDashboard }[] = [
  { key: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { key: "books", label: "Books", icon: BookOpen },
  { key: "categories", label: "Categories", icon: FolderOpen },
  { key: "orders", label: "Orders", icon: Package },
  { key: "returns", label: "Return / Refund", icon: RotateCcw },
  { key: "customers", label: "Customers", icon: Users },
  { key: "content", label: "Content (CMS)", icon: FileText },
  { key: "settings", label: "Settings", icon: SettingsIcon },
];

function fileToBase64(file: File): Promise<{ dataBase64: string; contentType: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result ?? "");
      resolve({ dataBase64: result.split(",")[1] ?? "", contentType: file.type });
    };
    reader.onerror = () => reject(new Error("Could not read that image file."));
    reader.readAsDataURL(file);
  });
}

export function ImageField({ label, valueRef, previewUrl, token, notify, onChange }: {
  label: string; valueRef: string; previewUrl: string | null; token: string;
  notify: (msg: string) => void; onChange: (ref: string, url: string | null) => void;
}) {
  const [urlInput, setUrlInput] = useState(valueRef.startsWith("http") ? valueRef : "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function onFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setBusy(true); setError("");
    try {
      const { dataBase64, contentType } = await fileToBase64(file);
      const res = await api.uploadImage({ token, dataBase64, contentType });
      onChange(res.ref, res.url);
      setUrlInput("");
      notify("Image uploaded.");
    } catch (err) { setError(errMsg(err)); }
    setBusy(false);
  }
  return (
    <div>
      <span className="field-label">{label}</span>
      {previewUrl && (
        <div className="mb-3 flex items-start gap-4">
          <img src={previewUrl} alt={`${label} preview`} className="h-28 w-24 border border-[var(--rule2)] object-cover" />
          <button type="button" className="btn small" aria-label={`Remove ${label}`}
            onClick={() => { onChange("", null); setUrlInput(""); }}><X size={14} /> Remove Image</button>
        </div>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <label className="btn small cursor-pointer">
          {busy ? "Uploading…" : previewUrl ? "Change Image (Upload)" : "Upload Image"}
          <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="sr-only"
            aria-label={`Upload ${label}`} onChange={onFile} disabled={busy} />
        </label>
        <span className="font-ui text-xs text-[var(--ink2)]">or paste an image URL:</span>
      </div>
      <div className="mt-2 flex gap-2">
        <input className="field" aria-label={`${label} URL`} placeholder="https://… image URL" value={urlInput}
          onChange={(e) => setUrlInput(e.target.value)} />
        <button type="button" className="btn small shrink-0" aria-label={`Use URL for ${label}`}
          disabled={!urlInput.trim()}
          onClick={() => { onChange(urlInput.trim(), urlInput.trim()); notify("Image URL set. Save to apply."); }}>
          Use URL
        </button>
      </div>
      {error && <p role="alert" className="mt-2 text-sm text-[var(--burg)]">{error}</p>}
    </div>
  );
}

export function ThemeToggle({ theme, toggleTheme, withLabel = false }: {
  theme: "light" | "dark"; toggleTheme: () => void; withLabel?: boolean;
}) {
  return (
    <button type="button" onClick={toggleTheme} aria-pressed={theme === "dark"}
      aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
      className="flex min-h-[44px] min-w-[44px] items-center justify-center gap-2 px-2 font-ui text-[12px] font-bold uppercase tracking-[.14em] text-[var(--ink2)] hover:text-[var(--burg)]">
      {theme === "dark" ? <Sun size={20} /> : <Moon size={20} />}
      {withLabel && <span>{theme === "dark" ? "Light Mode" : "Dark Mode"}</span>}
    </button>
  );
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex min-h-[44px] cursor-pointer items-center gap-3 font-ui text-sm font-medium">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)}
        aria-label={label} className="h-5 w-5 accent-[var(--burg)]" />
      {label}
    </label>
  );
}

export function AdminPanel({ setupNeeded, notify, onExit, refreshStore, theme, toggleTheme }: {
  setupNeeded: boolean; notify: (msg: string) => void; onExit: () => void; refreshStore: () => void;
  theme: "light" | "dark"; toggleTheme: () => void;
}) {
  const queryClient = useQueryClient();
  const [token, setToken] = useState(() => localStorage.getItem("klr-admin-token") ?? "");
  const [tab, setTab] = useState<AdminTab>("dashboard");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [authError, setAuthError] = useState("");

  const dataQuery = useQuery({
    queryKey: ["admin-data", token],
    queryFn: () => api.adminData({ token }),
    enabled: !!token,
    retry: false,
  });
  useEffect(() => {
    if (dataQuery.error && token) {
      localStorage.removeItem("klr-admin-token");
      setToken("");
      setAuthError("Admin session ended. Please sign in again.");
    }
  }, [dataQuery.error, token]);

  function refreshAll() {
    queryClient.invalidateQueries({ queryKey: ["admin-data"] });
    refreshStore();
  }

  const authMutation = useMutation({
    mutationFn: async () => {
      if (setupNeeded) {
        if (password !== confirmPassword) throw new Error("Passwords do not match. Please type the same password twice.");
        return api.adminSetup({ email, password });
      }
      return api.adminLogin({ email, password });
    },
    onSuccess: (res) => {
      localStorage.setItem("klr-admin-token", res.token);
      setToken(res.token);
      setPassword(""); setConfirmPassword(""); setAuthError("");
      notify(setupNeeded ? "Admin account created. Welcome to the Admin Panel." : "Signed in to the Admin Panel.");
      refreshStore();
    },
    onError: (e) => setAuthError(errMsg(e)),
  });

  if (!token) {
    return (
      <main className="mx-auto w-full max-w-[560px] px-5 py-14">
        <div className="flex justify-end"><ThemeToggle theme={theme} toggleTheme={toggleTheme} withLabel /></div>
        <p className="label text-center text-[var(--brass)]">KLR Law Publications</p>
        <h2 className="font-display mt-3 text-center text-[42px] font-semibold leading-tight">Admin Panel</h2>
        <div className="sec-rule mx-auto mt-6 max-w-[220px]" />
        <form className="mt-8 border border-[var(--rule2)] bg-[var(--paper3)] p-6 md:p-8"
          onSubmit={(e) => { e.preventDefault(); authMutation.mutate(); }}>
          <h3 className="font-display text-[28px] font-semibold">{setupNeeded ? "Create Admin Account" : "Admin Sign In"}</h3>
          <p className="mt-2 text-sm leading-relaxed text-[var(--ink2)]">
            {setupNeeded
              ? "This is the first opening of the Admin Panel. Create the Admin account with your email and password now — this email becomes the store Admin and can be changed later in Settings."
              : "Sign in with the Admin email and password to manage books, categories, orders, customers and website content."}
          </p>
          <label className="field-label" htmlFor="admin-email">Admin Email</label>
          <input name="email" id="admin-email" className="field" type="email" autoComplete="email"
            value={email} onChange={(e) => setEmail(e.target.value)} />
          <label className="field-label" htmlFor="admin-password">Admin Password</label>
          <input name="password" id="admin-password" className="field" type="password" autoComplete={setupNeeded ? "new-password" : "current-password"}
            value={password} onChange={(e) => setPassword(e.target.value)} />
          {setupNeeded && (
            <>
              <label className="field-label" htmlFor="admin-password-confirm">Confirm Admin Password</label>
              <input name="password" id="admin-password-confirm" className="field" type="password" autoComplete="new-password"
                value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} />
            </>
          )}
          {authError && <p role="alert" className="mt-4 border border-[var(--burg)] bg-[var(--error-bg)] px-4 py-3 text-sm text-[var(--burg)]">{authError}</p>}
          <button type="submit" className="btn solid mt-6 w-full" disabled={authMutation.isPending}>
            {authMutation.isPending ? "Please wait…" : setupNeeded ? "Create Admin Account & Open Panel" : "Sign In to Admin Panel"}
          </button>
          <button type="button" className="btn mt-3 w-full" onClick={onExit}><Store size={15} /> Back to Store</button>
        </form>
      </main>
    );
  }

  const data = dataQuery.data;
  return (
    <div className="admin-shell mx-auto grid w-full max-w-[1440px] gap-0 md:grid-cols-[220px_minmax(0,1fr)] lg:grid-cols-[240px_minmax(0,1fr)] md:p-6">
      <aside className="admin-sidebar border-b border-[var(--rule)] px-4 py-4 md:px-0 md:py-6">
        <div className="px-2 md:px-6">
          <p className="label-sm text-[var(--brass)]">KLR Law Publications</p>
          <h2 className="font-display text-[30px] font-semibold leading-tight">Admin Panel</h2>
        </div>
        <nav aria-label="Admin" className="mt-4 flex flex-wrap gap-1 md:flex-col md:gap-0">
          {TABS.map((t) => {
            const Icon = t.icon;
            const badge = t.key === "orders" && data ? data.stats.counts.new : t.key === "returns" && data
              ? data.returns.filter((r) => r.status === "requested").length : 0;
            return (
              <button key={t.key} type="button" onClick={() => setTab(t.key)} aria-current={tab === t.key ? "page" : undefined}
                className={`admin-nav-item flex min-h-[44px] items-center gap-2.5 px-3 py-2 text-left font-ui text-[13px] font-semibold tracking-wide md:px-6 ${tab === t.key ? "bg-[var(--burg-solid)] text-[#fbf7ee]" : "text-[var(--ink2)] hover:text-[var(--burg)]"}`}>
                <Icon size={16} /> {t.label}
                {badge > 0 && <span className="ml-auto bg-[var(--brass2)] px-2 py-0.5 font-ui text-[11px] font-bold text-[#2a1d18]">{badge}</span>}
              </button>
            );
          })}
        </nav>
        <div className="mt-5 flex flex-wrap gap-2 px-2 md:flex-col md:px-6">
          <ThemeToggle theme={theme} toggleTheme={toggleTheme} withLabel />
          <button type="button" className="btn small" onClick={onExit}><Store size={14} /> View Store</button>
          <button type="button" className="btn small" aria-label="Sign out of Admin Panel"
            onClick={async () => {
              try { await api.adminLogout({ token }); } catch { /* session already gone */ }
              localStorage.removeItem("klr-admin-token");
              setToken("");
              notify("Signed out of the Admin Panel.");
            }}><LogOut size={14} /> Sign Out</button>
        </div>
      </aside>
      <main className="admin-workspace min-w-0 px-4 py-6 md:px-8 md:py-7">
        {dataQuery.isPending && <p className="py-16 text-center font-display text-[26px] italic text-[var(--ink2)]">Loading Admin Panel…</p>}
        {data && tab === "dashboard" && <Dashboard data={data} go={setTab} />}
        {data && tab === "books" && <BooksAdmin data={data} token={token} notify={notify} refreshAll={refreshAll} />}
        {data && tab === "categories" && <CategoriesAdmin data={data} token={token} notify={notify} refreshAll={refreshAll} />}
        {data && tab === "orders" && <OrdersAdmin data={data} token={token} notify={notify} refreshAll={refreshAll} />}
        {data && tab === "returns" && <ReturnsAdmin data={data} token={token} notify={notify} refreshAll={refreshAll} />}
        {data && tab === "customers" && <CustomersAdmin data={data} />}
        {data && tab === "content" && <ContentAdmin key={JSON.stringify(data.settings)} data={data} token={token} notify={notify} refreshAll={refreshAll} />}
        {data && tab === "settings" && <SettingsAdmin key={JSON.stringify(data.settings)} data={data} token={token} notify={notify} refreshAll={refreshAll} />}
      </main>
    </div>
  );
}

function AdminHead({ title, sub }: { title: string; sub?: string }) {
  return (
    <div className="admin-page-heading mb-6">
      <h3 className="font-display text-[36px] font-semibold leading-tight">{title}</h3>
      {sub && <p className="mt-1 max-w-[70ch] text-sm text-[var(--ink2)]">{sub}</p>}
      <div className="sec-rule mt-4" />
    </div>
  );
}

function Dashboard({ data, go }: { data: AdminData; go: (t: AdminTab) => void }) {
  const s = data.stats;
  const cards = [
    { label: "Total Orders", value: String(s.totalOrders), tab: "orders" as AdminTab },
    { label: "Revenue (excl. cancelled)", value: rs(s.revenue), tab: "orders" as AdminTab },
    { label: "Books in Catalogue", value: String(s.totalBooks), tab: "books" as AdminTab },
    { label: "Customers", value: String(s.totalCustomers), tab: "customers" as AdminTab },
  ];
  return (
    <div>
      <AdminHead title="Dashboard" sub="Store figures are shown here in the Admin Panel only — never on the public storefront." />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {cards.map((c) => (
          <button key={c.label} type="button" onClick={() => go(c.tab)} aria-label={`${c.label}: ${c.value}. Open ${c.tab}`}
            className="admin-metric border border-[var(--rule)] bg-[var(--paper3)] p-4 text-left lg:p-5">
            <span className="label-sm block text-[var(--brass)]">{c.label}</span>
            <span className="font-display mt-2 block text-[34px] font-bold leading-none text-[var(--burg)]">{c.value}</span>
          </button>
        ))}
      </div>
      <section aria-label="Store visits" className="admin-traffic mt-6 border border-[var(--rule)] p-5">
        <h3 className="font-display text-[30px] font-semibold">Store visits</h3>
        {data.visits ? (
          <>
            <dl className="mt-3 grid grid-cols-2 gap-4">
              {[
                { label: "Today", count: data.visits.today },
                { label: "Total visits", count: data.visits.total },
              ].map(({ label, count }) => (
                <div key={label}>
                  <dt className="font-ui text-sm text-[var(--ink2)]">{label}</dt>
                  <dd className="font-display text-[36px] font-bold text-[var(--burg)]">{count.toLocaleString("en-PK")}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-2 text-xs text-[var(--ink2)]">One visit per browser session per day. Days reset at midnight Pakistan time.</p>
          </>
        ) : <p className="mt-2 text-sm text-[var(--ink2)]">Visit statistics are unavailable.</p>}
      </section>
      <div className="mt-8 grid gap-8 lg:grid-cols-2">
        <section aria-label="Recent orders">
          <h4 className="font-display text-[26px] font-semibold">Recent Orders</h4>
          {data.orders.length === 0
            ? <p className="mt-3 text-sm italic text-[var(--ink2)]">No orders yet. Orders placed in the store will appear here.</p>
            : <ul className="mt-3 divide-y divide-[var(--rule)] border-y border-[var(--rule)]">
                {data.orders.slice(0, 6).map((o) => (
                  <li key={o.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                    <span><span className="font-ui text-sm font-bold">{o.orderNumber}</span>
                      <span className="block text-sm text-[var(--ink2)]">{o.customerName} · {fmtDate(o.createdAt)}</span></span>
                    <span className="flex items-center gap-3"><span className="font-display text-[20px] font-bold">{rs(o.total)}</span><StatusPill status={o.status} /></span>
                  </li>
                ))}
              </ul>}
          <button type="button" className="btn small mt-4" onClick={() => go("orders")}>Open Orders</button>
        </section>
        <section aria-label="Low stock">
          <h4 className="font-display text-[26px] font-semibold">Low Stock</h4>
          {s.lowStock.length === 0
            ? <p className="mt-3 text-sm italic text-[var(--ink2)]">No low-stock books. Books with 3 or fewer copies will be listed here.</p>
            : <ul className="mt-3 divide-y divide-[var(--rule)] border-y border-[var(--rule)]">
                {s.lowStock.map((b) => (
                  <li key={b.id} className="flex items-center justify-between gap-3 py-3">
                    <span className="font-display text-[19px] font-semibold">{b.title}</span>
                    <span className="label-sm text-[var(--burg)]">{b.stock === 0 ? "Out of Stock" : `${b.stock} left`}</span>
                  </li>
                ))}
              </ul>}
          <button type="button" className="btn small mt-4" onClick={() => go("books")}>Open Books</button>
        </section>
      </div>
    </div>
  );
}

type BookForm = {
  id: number | null; title: string; author: string; categoryId: number; price: string;
  compareAtPrice: string; stock: string; unlimited: boolean; imageRef: string; imageUrl: string | null;
  description: string; featured: boolean; latest: boolean; active: boolean;
};
function emptyBookForm(categories: Category[]): BookForm {
  return {
    id: null, title: "", author: "", categoryId: categories[0]?.id ?? 0, price: "", compareAtPrice: "",
    stock: "0", unlimited: false, imageRef: "", imageUrl: null, description: "",
    featured: false, latest: false, active: true,
  };
}

function BooksAdmin({ data, token, notify, refreshAll }: { data: AdminData; token: string; notify: (m: string) => void; refreshAll: () => void }) {
  const [form, setForm] = useState<BookForm | null>(null);
  const [error, setError] = useState("");
  const [confirmDelete, setConfirmDelete] = useState<number | null>(null);
  const [search, setSearch] = useState("");

  const save = useMutation({
    mutationFn: (f: BookForm) => api.adminSaveBook({
      token, id: f.id, title: f.title, author: f.author, categoryId: f.categoryId,
      price: Math.max(0, Math.round(Number(f.price) || 0)),
      compareAtPrice: f.compareAtPrice.trim() ? Math.max(0, Math.round(Number(f.compareAtPrice) || 0)) : null,
      stock: Math.max(0, Math.round(Number(f.stock) || 0)),
      unlimited: f.unlimited, imageRef: f.imageRef || null, description: f.description,
      featured: f.featured, latest: f.latest, active: f.active,
    }),
    onSuccess: (_r, f) => {
      notify(f.id ? `"${f.title}" updated — the store shows the change now.` : `"${f.title}" added — it is now in the store.`);
      setForm(null); setError(""); refreshAll();
    },
    onError: (e) => setError(errMsg(e)),
  });
  const del = useMutation({
    mutationFn: (id: number) => api.adminDeleteBook({ token, id }),
    onSuccess: () => { notify("Book deleted from the catalogue."); setConfirmDelete(null); refreshAll(); },
    onError: (e) => setError(errMsg(e)),
  });

  const shown = data.books.filter((b) => !search.trim() ||
    `${b.title} ${b.author} ${b.categoryName}`.toLowerCase().includes(search.trim().toLowerCase()));

  function editBook(b: Book) {
    setError("");
    setForm({
      id: b.id, title: b.title, author: b.author, categoryId: b.categoryId, price: String(b.price),
      compareAtPrice: b.compareAtPrice != null ? String(b.compareAtPrice) : "", stock: String(b.stock),
      unlimited: b.unlimited, imageRef: b.imageRef ?? "", imageUrl: demoCoverUrl(b.imageRef) ?? b.imageUrl, description: b.description,
      featured: b.featured, latest: b.latest, active: b.active,
    });
  }

  return (
    <div>
      <AdminHead title="Books" sub="Add, edit or delete books. Every change appears in the store immediately. Stock is deducted automatically with each order; a book at stock 0 cannot be ordered unless Unlimited orders is on for that book." />
      {!form && (
        <>
          <div className="flex flex-wrap gap-3">
            <button type="button" className="btn solid" onClick={() => { setForm(emptyBookForm(data.categories)); setError(""); }}>Add New Book</button>
            <input className="field max-w-[320px]" type="search" aria-label="Search books in Admin" placeholder="Search books…"
              value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          {error && <p role="alert" className="mt-4 border border-[var(--burg)] bg-[var(--error-bg)] px-4 py-3 text-sm text-[var(--burg)]">{error}</p>}
          <p className="mt-5 border border-[var(--brass2)] bg-[var(--paper2)] px-4 py-3 text-sm leading-relaxed">
            <strong className="font-ui">KLR Law Publications — since 1982:</strong> law reports, 10 law journals
            (Key Law Reports, CLR, PCr.R, PLR, PSC, PCTLR, SLR, Law Notes, SLJ), professional law books and
            judicial examination preparation. Edit any book&rsquo;s title, price, stock or cover here — the store updates immediately.
          </p>
          {data.books.length === 0 ? (
            <div className="mt-8 border border-[var(--rule2)] bg-[var(--paper3)] px-6 py-12 text-center">
              <h4 className="font-display text-[30px] font-semibold">No books yet</h4>
              <p className="mx-auto mt-2 max-w-[50ch] text-sm text-[var(--ink2)]">The store catalogue is empty. Add the first real book — title, author, category, price in Rs., stock and cover image — and it will appear in the store at once.</p>
              <button type="button" className="btn solid mt-6" onClick={() => setForm(emptyBookForm(data.categories))}>Add the First Book</button>
            </div>
          ) : (
            <ul className="mt-6 divide-y divide-[var(--rule)] border-y border-[var(--rule)]">
              {shown.map((b) => (
                <li key={b.id} className="flex flex-wrap items-center gap-4 py-4">
                  {(demoCoverUrl(b.imageRef) ?? b.imageUrl)
                    ? <img src={demoCoverUrl(b.imageRef) ?? b.imageUrl ?? ""} alt={`Cover of ${b.title}`} className="h-20 w-16 shrink-0 border border-[var(--rule)] object-cover" />
                    : <span className="grid h-20 w-16 shrink-0 place-items-center bg-[var(--burg2)] px-1 text-center font-display text-[13px] font-semibold leading-tight text-[#fbf4e2]">{b.title}</span>}
                  <div className="min-w-[200px] flex-1">
                    <p className="font-display text-[22px] font-semibold leading-tight">
                      {b.title}
                    </p>
                    <p className="text-sm text-[var(--ink2)]">
                      {b.author && `${b.author} · `}{b.categoryName} · {rs(b.price)}
                      {b.compareAtPrice != null && b.compareAtPrice > b.price && <> · <s>{rs(b.compareAtPrice)}</s></>}
                    </p>
                    <p className="label-sm mt-1 text-[var(--brass)]">
                      {b.unlimited ? "Unlimited orders" : `Stock: ${b.stock}`}
                      {b.featured ? " · Featured" : ""}{b.latest ? " · Latest" : ""}{b.active ? "" : " · Inactive (hidden)"}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button type="button" className="btn small" aria-label={`Edit ${b.title}`} onClick={() => editBook(b)}>Edit</button>
                    {confirmDelete === b.id ? (
                      <>
                        <button type="button" className="btn small solid" aria-label={`Confirm delete ${b.title}`}
                          disabled={del.isPending} onClick={() => del.mutate(b.id)}>Confirm Delete</button>
                        <button type="button" className="btn small" onClick={() => setConfirmDelete(null)}>Keep</button>
                      </>
                    ) : (
                      <button type="button" className="btn small" aria-label={`Delete ${b.title}`} onClick={() => setConfirmDelete(b.id)}>
                        <Trash2 size={14} /> Delete
                      </button>
                    )}
                  </div>
                </li>
              ))}
              {shown.length === 0 && <li className="py-8 text-center text-sm italic text-[var(--ink2)]">No books match your search.</li>}
            </ul>
          )}
        </>
      )}
      {form && (
        <form className="border border-[var(--rule2)] bg-[var(--paper3)] p-5 md:p-7"
          onSubmit={(e) => {
            e.preventDefault();
            if (!form.title.trim()) { setError("Book title is required."); return; }
            if (!form.categoryId) { setError("Please choose a category. Add a category first if none exists."); return; }
            if (form.price.trim() === "" || Number(form.price) < 0) { setError("Please enter the price in Rs."); return; }
            save.mutate(form);
          }}>
          <h4 className="font-display text-[30px] font-semibold">{form.id ? "Edit Book" : "Add New Book"}</h4>
          <div className="grid gap-x-6 md:grid-cols-2">
            <div>
              <label className="field-label" htmlFor="book-title">Book Title *</label>
              <input name="title" id="book-title" className="field" value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Title of the book" />
              <label className="field-label" htmlFor="book-author">Author</label>
              <input name="author" id="book-author" className="field" value={form.author}
                onChange={(e) => setForm({ ...form, author: e.target.value })} placeholder="Author name" />
              <label className="field-label" htmlFor="book-category">Category *</label>
              <select id="book-category" className="field" value={form.categoryId}
                onChange={(e) => setForm({ ...form, categoryId: Number(e.target.value) })}>
                {data.categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="field-label" htmlFor="book-price">Price (Rs.) *</label>
                  <input name="price" id="book-price" className="field" inputMode="numeric"
                    value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} placeholder="e.g. 2500" />
                </div>
                <div>
                  <label className="field-label" htmlFor="book-compare">Compare-at Price (Rs., optional)</label>
                  <input name="compareAtPrice" id="book-compare" className="field" inputMode="numeric"
                    value={form.compareAtPrice} onChange={(e) => setForm({ ...form, compareAtPrice: e.target.value })} placeholder="Optional" />
                </div>
                <div>
                  <label className="field-label" htmlFor="book-stock">Stock</label>
                  <input name="stock" id="book-stock" className="field" inputMode="numeric"
                    value={form.stock} disabled={form.unlimited}
                    onChange={(e) => setForm({ ...form, stock: e.target.value })} />
                </div>
              </div>
              <div className="mt-2 grid sm:grid-cols-2">
                <Toggle label="Unlimited orders" checked={form.unlimited} onChange={(v) => setForm({ ...form, unlimited: v })} />
                <Toggle label="Featured book" checked={form.featured} onChange={(v) => setForm({ ...form, featured: v })} />
                <Toggle label="Latest book" checked={form.latest} onChange={(v) => setForm({ ...form, latest: v })} />
                <Toggle label="Active (visible in store)" checked={form.active} onChange={(v) => setForm({ ...form, active: v })} />
              </div>
            </div>
            <div>
              <ImageField label="Book Cover Image" valueRef={form.imageRef} previewUrl={form.imageUrl} token={token} notify={notify}
                onChange={(ref, url) => setForm({ ...form, imageRef: ref, imageUrl: url })} />
              <label className="field-label" htmlFor="book-desc">Description</label>
              <textarea name="description" id="book-desc" className="field" value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="About this book…" style={{ minHeight: 140 }} />
            </div>
          </div>
          {error && <p role="alert" className="mt-4 border border-[var(--burg)] bg-[var(--error-bg)] px-4 py-3 text-sm text-[var(--burg)]">{error}</p>}
          <div className="mt-6 flex flex-wrap gap-3">
            <button type="submit" className="btn solid" disabled={save.isPending}>{save.isPending ? "Saving…" : form.id ? "Save Changes" : "Add Book to Store"}</button>
            <button type="button" className="btn" onClick={() => { setForm(null); setError(""); }}>Cancel</button>
          </div>
        </form>
      )}
    </div>
  );
}

function CategoriesAdmin({ data, token, notify, refreshAll }: { data: AdminData; token: string; notify: (m: string) => void; refreshAll: () => void }) {
  const [form, setForm] = useState<{ id: number | null; name: string; description: string; sortOrder: string; active: boolean } | null>(null);
  const [error, setError] = useState("");
  const [confirmDelete, setConfirmDelete] = useState<number | null>(null);
  const save = useMutation({
    mutationFn: (f: NonNullable<typeof form>) => api.adminSaveCategory({
      token, id: f.id, name: f.name, description: f.description,
      sortOrder: Math.max(0, Math.round(Number(f.sortOrder) || 0)), active: f.active,
    }),
    onSuccess: (_r, f) => { notify(f.id ? "Category updated." : "Category added."); setForm(null); setError(""); refreshAll(); },
    onError: (e) => setError(errMsg(e)),
  });
  const del = useMutation({
    mutationFn: (id: number) => api.adminDeleteCategory({ token, id }),
    onSuccess: () => { notify("Category deleted."); setConfirmDelete(null); refreshAll(); },
    onError: (e) => { setError(errMsg(e)); setConfirmDelete(null); },
  });
  return (
    <div>
      <AdminHead title="Categories" sub="Publication categories shown in the store. Inactive categories (and their books) are hidden from the storefront." />
      {!form && (
        <>
          <button type="button" className="btn solid"
            onClick={() => { setForm({ id: null, name: "", description: "", sortOrder: String(data.categories.length), active: true }); setError(""); }}>
            Add New Category
          </button>
          {error && <p role="alert" className="mt-4 border border-[var(--burg)] bg-[var(--error-bg)] px-4 py-3 text-sm text-[var(--burg)]">{error}</p>}
          <ol className="mt-6 divide-y divide-[var(--rule)] border-y border-[var(--rule)]">
            {data.categories.map((c, i) => (
              <li key={c.id} className="flex flex-wrap items-center gap-4 py-4">
                <span className="font-display text-[26px] font-semibold text-[var(--brass)]">{String(i + 1).padStart(2, "0")}</span>
                <div className="min-w-[220px] flex-1">
                  <p className="font-display text-[23px] font-semibold leading-tight">{c.name}</p>
                  {c.description && <p className="text-sm text-[var(--ink2)]">{c.description}</p>}
                  <p className="label-sm mt-1 text-[var(--brass)]">{c.active ? "Active" : "Inactive (hidden)"}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button type="button" className="btn small" aria-label={`Edit category ${c.name}`}
                    onClick={() => { setForm({ id: c.id, name: c.name, description: c.description, sortOrder: String(c.sortOrder), active: c.active }); setError(""); }}>Edit</button>
                  {confirmDelete === c.id ? (
                    <>
                      <button type="button" className="btn small solid" aria-label={`Confirm delete category ${c.name}`}
                        disabled={del.isPending} onClick={() => del.mutate(c.id)}>Confirm Delete</button>
                      <button type="button" className="btn small" onClick={() => setConfirmDelete(null)}>Keep</button>
                    </>
                  ) : (
                    <button type="button" className="btn small" aria-label={`Delete category ${c.name}`} onClick={() => setConfirmDelete(c.id)}>
                      <Trash2 size={14} /> Delete
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ol>
        </>
      )}
      {form && (
        <form className="max-w-[720px] border border-[var(--rule2)] bg-[var(--paper3)] p-5 md:p-7"
          onSubmit={(e) => { e.preventDefault(); if (!form.name.trim()) { setError("Category name is required."); return; } save.mutate(form); }}>
          <h4 className="font-display text-[30px] font-semibold">{form.id ? "Edit Category" : "Add New Category"}</h4>
          <label className="field-label" htmlFor="cat-name">Category Name *</label>
          <input name="name" id="cat-name" className="field" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <label className="field-label" htmlFor="cat-desc">Description</label>
          <textarea name="description" id="cat-desc" className="field" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          <label className="field-label" htmlFor="cat-sort">Sort Order (smaller shows first)</label>
          <input name="sortOrder" id="cat-sort" className="field max-w-[180px]" value={form.sortOrder}
            onChange={(e) => setForm({ ...form, sortOrder: e.target.value })} />
          <div className="mt-2"><Toggle label="Active (visible in store)" checked={form.active} onChange={(v) => setForm({ ...form, active: v })} /></div>
          {error && <p role="alert" className="mt-4 border border-[var(--burg)] bg-[var(--error-bg)] px-4 py-3 text-sm text-[var(--burg)]">{error}</p>}
          <div className="mt-6 flex flex-wrap gap-3">
            <button type="submit" className="btn solid" disabled={save.isPending}>{save.isPending ? "Saving…" : "Save Category"}</button>
            <button type="button" className="btn" onClick={() => { setForm(null); setError(""); }}>Cancel</button>
          </div>
        </form>
      )}
    </div>
  );
}

function OrderDetailAdmin({ order, token, notify, refreshAll }: { order: Order; token: string; notify: (m: string) => void; refreshAll: () => void }) {
  const [status, setStatus] = useState<Order["status"]>(order.status);
  const [cancelReason, setCancelReason] = useState(order.cancelReason);
  const [estimate, setEstimate] = useState(order.deliveryEstimate);
  const [message, setMessage] = useState(order.deliveryMessage);
  const [error, setError] = useState("");
  const flow: Order["status"][] = ["new", "processing", "shipped", "delivered"];
  const save = useMutation({
    mutationFn: () => api.adminUpdateOrder({
      token, orderId: order.id, status, cancelReason, deliveryEstimate: estimate, deliveryMessage: message,
    }),
    onSuccess: () => { notify(`Order ${order.orderNumber} updated.`); setError(""); refreshAll(); },
    onError: (e) => setError(errMsg(e)),
  });
  return (
    <div className="border-t border-[var(--rule)] bg-[var(--paper3)] px-4 py-5 md:px-6">
      <div className="grid gap-6 lg:grid-cols-2">
        <div>
          <h5 className="label text-[var(--brass)]">Customer &amp; Delivery</h5>
          <p className="mt-2 text-sm leading-relaxed">
            <strong>{order.customerName}</strong> · {order.phone}<br />
            {order.address}{order.area ? `, ${order.area}` : ""}
            {order.deliveryLocation && <><br />Delivery location: {order.deliveryLocation}</>}
          </p>
          <p className="mt-2 text-sm text-[var(--ink2)]">
            Payment: {order.paymentMethod === "cod" ? "Cash on Delivery" : "Online Payment"} · Placed {fmtDate(order.createdAt)}
          </p>
          <h5 className="label mt-5 text-[var(--brass)]">Items</h5>
          <ul className="mt-2 divide-y divide-[var(--rule)] text-sm">
            {order.items.map((i) => (
              <li key={i.id} className="flex justify-between gap-3 py-2">
                <span>{i.title}{i.author ? ` — ${i.author}` : ""} × {i.qty}</span>
                <span className="font-ui font-semibold">{rs(i.price * i.qty)}</span>
              </li>
            ))}
          </ul>
          <dl className="mt-3 space-y-1 text-sm">
            <div className="flex justify-between"><dt>Subtotal</dt><dd className="font-ui">{rs(order.subtotal)}</dd></div>
            <div className="flex justify-between"><dt>Delivery</dt><dd className="font-ui">{order.deliveryCharge === 0 ? "Free" : rs(order.deliveryCharge)}</dd></div>
            <div className="flex justify-between border-t border-[var(--rule)] pt-2 font-bold"><dt>Total</dt><dd className="font-ui">{rs(order.total)}</dd></div>
          </dl>
          <div className="mt-5"><TrackTimeline order={order} /></div>
        </div>
        <form onSubmit={(e) => { e.preventDefault(); save.mutate(); }}>
          <h5 className="label text-[var(--brass)]">Update Order</h5>
          <label className="field-label" htmlFor={`order-status-${order.id}`}>Order Status</label>
          <select id={`order-status-${order.id}`} className="field" value={status} disabled={order.status === "cancelled" || order.status === "delivered"}
            onChange={(e) => setStatus(e.target.value as Order["status"])}>
            {flow.filter((s) => flow.indexOf(s) >= flow.indexOf(order.status === "cancelled" ? "new" : order.status)).map((s) => (
              <option key={s} value={s}>{STATUS_LABEL[s]}</option>
            ))}
            {(order.status === "new" || order.status === "processing") && <option value="cancelled">Cancelled</option>}
            {order.status === "cancelled" && <option value="cancelled">Cancelled</option>}
          </select>
          {status === "cancelled" && order.status !== "cancelled" && (
            <>
              <label className="field-label" htmlFor={`order-cancel-${order.id}`}>Cancellation Reason *</label>
              <input name="cancelReason" id={`order-cancel-${order.id}`} className="field" value={cancelReason} required
                onChange={(e) => setCancelReason(e.target.value)} placeholder="Why is this order being cancelled?" />
              <p className="mt-1 text-xs text-[var(--ink2)]">Stock for this order will be restored automatically.</p>
            </>
          )}
          <label className="field-label" htmlFor={`order-est-${order.id}`}>Delivery Estimate (shown to customer)</label>
          <input name="deliveryEstimate" id={`order-est-${order.id}`} className="field" value={estimate}
            onChange={(e) => setEstimate(e.target.value)} placeholder="e.g. 3–5 working days" />
          <label className="field-label" htmlFor={`order-msg-${order.id}`}>Delivery Message (shown to customer)</label>
          <textarea name="deliveryMessage" id={`order-msg-${order.id}`} className="field" value={message}
            onChange={(e) => setMessage(e.target.value)} placeholder="Any message about this delivery…" />
          {error && <p role="alert" className="mt-3 border border-[var(--burg)] bg-[var(--error-bg)] px-4 py-3 text-sm text-[var(--burg)]">{error}</p>}
          <button type="submit" className="btn solid mt-5" disabled={save.isPending}>{save.isPending ? "Saving…" : "Save Order Update"}</button>
        </form>
      </div>
    </div>
  );
}

function OrdersAdmin({ data, token, notify, refreshAll }: { data: AdminData; token: string; notify: (m: string) => void; refreshAll: () => void }) {
  const [filter, setFilter] = useState<"all" | Order["status"]>("all");
  const [openId, setOpenId] = useState<number | null>(null);
  const tabs: { key: "all" | Order["status"]; label: string; count: number }[] = [
    { key: "all", label: "All", count: data.orders.length },
    { key: "new", label: "New", count: data.stats.counts.new },
    { key: "processing", label: "Processing", count: data.stats.counts.processing },
    { key: "shipped", label: "Shipped", count: data.stats.counts.shipped },
    { key: "delivered", label: "Delivered", count: data.stats.counts.delivered },
    { key: "cancelled", label: "Cancelled", count: data.stats.counts.cancelled },
  ];
  const shown = data.orders.filter((o) => filter === "all" || o.status === filter);
  return (
    <div>
      <AdminHead title="Orders" sub="Move orders forward — New, Processing, Shipped, Delivered — or cancel a New/Processing order with a reason (stock is restored). Delivery estimate and message are shown to the customer in order tracking." />
      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter orders by status">
        {tabs.map((t) => (
          <button key={t.key} type="button" aria-pressed={filter === t.key} onClick={() => setFilter(t.key)}
            className={`min-h-[44px] border px-4 py-2 font-ui text-[12px] font-bold uppercase tracking-[.14em] ${filter === t.key ? "border-[var(--burg-solid)] bg-[var(--burg-solid)] text-[#fbf7ee]" : "border-[var(--rule2)] text-[var(--ink2)]"}`}>
            {t.label} ({t.count})
          </button>
        ))}
      </div>
      {shown.length === 0 ? (
        <p className="mt-8 border border-[var(--rule)] bg-[var(--paper3)] px-6 py-10 text-center text-sm italic text-[var(--ink2)]">
          No {filter === "all" ? "" : STATUS_LABEL[filter] + " "}orders yet.
        </p>
      ) : (
        <ul className="mt-6 border border-[var(--rule)]">
          {shown.map((o) => (
            <li key={o.id} className="border-b border-[var(--rule)] last:border-b-0">
              <button type="button" aria-expanded={openId === o.id} aria-label={`${openId === o.id ? "Close" : "Open"} order ${o.orderNumber}`}
                className="flex w-full flex-wrap items-center gap-x-4 gap-y-2 px-4 py-4 text-left md:px-6"
                onClick={() => setOpenId(openId === o.id ? null : o.id)}>
                <span className="font-ui text-sm font-bold">{o.orderNumber}</span>
                <span className="text-sm text-[var(--ink2)]">{o.customerName} · {o.phone} · {fmtDate(o.createdAt)}</span>
                <span className="ml-auto flex items-center gap-3">
                  <span className="font-display text-[21px] font-bold">{rs(o.total)}</span>
                  <StatusPill status={o.status} />
                  <span aria-hidden="true" className="font-display text-[22px] text-[var(--burg)]">{openId === o.id ? "−" : "+"}</span>
                </span>
              </button>
              {openId === o.id && <OrderDetailAdmin key={`${o.id}-${o.status}-${o.deliveryEstimate}-${o.deliveryMessage}`} order={o} token={token} notify={notify} refreshAll={refreshAll} />}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function ReturnsAdmin({ data, token, notify, refreshAll }: { data: AdminData; token: string; notify: (m: string) => void; refreshAll: () => void }) {
  const [notes, setNotes] = useState<Record<number, string>>({});
  const [error, setError] = useState("");
  const update = useMutation({
    mutationFn: (args: { returnId: number; status: "approved" | "rejected" | "refund_paid" }) =>
      api.adminUpdateReturn({ token, returnId: args.returnId, status: args.status, adminNote: notes[args.returnId] ?? "" }),
    onSuccess: (_r, args) => {
      notify(args.status === "approved" ? "Return/refund approved." : args.status === "rejected" ? "Return/refund rejected." : "Refund marked as paid.");
      setError(""); refreshAll();
    },
    onError: (e) => setError(errMsg(e)),
  });
  const customerName = (id: string) => data.customers.find((c) => c.id === id)?.name ?? "";
  return (
    <div>
      <AdminHead title="Return / Refund Requests" sub="Customers can request a return/refund on delivered orders. Approve or reject each request, then mark the refund paid when it is sent." />
      {error && <p role="alert" className="mb-4 border border-[var(--burg)] bg-[var(--error-bg)] px-4 py-3 text-sm text-[var(--burg)]">{error}</p>}
      {data.returns.length === 0 ? (
        <p className="border border-[var(--rule)] bg-[var(--paper3)] px-6 py-10 text-center text-sm italic text-[var(--ink2)]">No return/refund requests yet.</p>
      ) : (
        <ul className="space-y-4">
          {data.returns.map((r) => (
            <li key={r.id} className="border border-[var(--rule)] bg-[var(--paper3)] p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-ui text-sm font-bold">Order {r.orderNumber} <span className="font-normal text-[var(--ink2)]">· {customerName(r.customerId)} · {fmtDate(r.createdAt)}</span></p>
                <span className="label-sm bg-[var(--paper2)] px-3 py-1.5 text-[var(--burg)]">{RETURN_LABEL[r.status]}</span>
              </div>
              <p className="mt-2 text-sm"><span className="font-ui font-semibold">Reason:</span> {r.reason}</p>
              {r.adminNote && <p className="mt-1 text-sm text-[var(--ink2)]">Admin note: {r.adminNote}</p>}
              <label className="field-label" htmlFor={`return-note-${r.id}`}>Admin Note (shown to customer)</label>
              <input name="adminNote" id={`return-note-${r.id}`} className="field" value={notes[r.id] ?? r.adminNote}
                onChange={(e) => setNotes({ ...notes, [r.id]: e.target.value })} placeholder="Optional note for the customer" />
              <div className="mt-4 flex flex-wrap gap-2">
                {r.status === "requested" && (
                  <>
                    <button type="button" className="btn small solid" aria-label={`Approve return for order ${r.orderNumber}`}
                      disabled={update.isPending} onClick={() => update.mutate({ returnId: r.id, status: "approved" })}>Approve</button>
                    <button type="button" className="btn small" aria-label={`Reject return for order ${r.orderNumber}`}
                      disabled={update.isPending} onClick={() => update.mutate({ returnId: r.id, status: "rejected" })}>Reject</button>
                  </>
                )}
                {r.status === "approved" && (
                  <button type="button" className="btn small solid" aria-label={`Mark refund paid for order ${r.orderNumber}`}
                    disabled={update.isPending} onClick={() => update.mutate({ returnId: r.id, status: "refund_paid" })}>Mark Refund Paid</button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function CustomersAdmin({ data }: { data: AdminData }) {
  const orderCount = (id: string) => data.orders.filter((o) => o.customerId === id).length;
  return (
    <div>
      <AdminHead title="Customers" sub="Accounts created in the store. An account is required before an order can be placed." />
      {data.customers.length === 0 ? (
        <p className="border border-[var(--rule)] bg-[var(--paper3)] px-6 py-10 text-center text-sm italic text-[var(--ink2)]">No customer accounts yet.</p>
      ) : (
        <ul className="divide-y divide-[var(--rule)] border-y border-[var(--rule)]">
          {data.customers.map((c) => (
            <li key={c.id} className="flex flex-wrap items-center gap-x-6 gap-y-1 py-4">
              <span className="font-display min-w-[180px] text-[22px] font-semibold">{c.name}</span>
              <span className="text-sm text-[var(--ink2)]">{c.email}{c.phone ? ` · ${c.phone}` : ""}</span>
              <span className="ml-auto text-sm text-[var(--ink2)]">{orderCount(c.id)} order(s) · joined {fmtDate(c.createdAt)}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function ContentAdmin({ data, token, notify, refreshAll }: { data: AdminData; token: string; notify: (m: string) => void; refreshAll: () => void }) {
  const s = data.settings;
  const [form, setForm] = useState({
    storeName: s.storeName, announcement: s.announcement, heroHeading: s.heroHeading, heroText: s.heroText,
    heroImageRef: s.heroImageRef, heroImageUrl: s.heroImageUrl,
    heroOfferEnabled: s.heroOfferEnabled ?? false, heroOfferTitle: s.heroOfferTitle ?? "",
    heroOfferText: s.heroOfferText ?? "", heroOfferImageRef: s.heroOfferImageRef ?? "",
    heroOfferImageUrl: s.heroOfferImageUrl ?? null,
    heritageHeading: s.heritageHeading, heritageText: s.heritageText,
    environmentHeading: s.environmentHeading, environmentText: s.environmentText,
    printingHeading: s.printingHeading, printingText: s.printingText,
    printingImageRef: s.printingImageRef, printingImageUrl: s.printingImageUrl,
    footerText: s.footerText, logoRef: s.logoRef, logoUrl: s.logoUrl,
  });
  const [error, setError] = useState("");
  const save = useMutation({
    mutationFn: () => api.adminSaveContent({
      token, storeName: form.storeName, announcement: form.announcement, heroHeading: form.heroHeading,
      heroText: form.heroText, heroImageRef: form.heroImageRef, heritageHeading: form.heritageHeading,
      heroOfferEnabled: form.heroOfferEnabled, heroOfferTitle: form.heroOfferTitle,
      heroOfferText: form.heroOfferText, heroOfferImageRef: form.heroOfferImageRef,
      heritageText: form.heritageText, environmentHeading: form.environmentHeading,
      environmentText: form.environmentText, printingHeading: form.printingHeading,
      printingText: form.printingText, printingImageRef: form.printingImageRef,
      footerText: form.footerText, logoRef: form.logoRef,
    }),
    onSuccess: () => { notify("Website content saved — the storefront shows the changes now."); setError(""); refreshAll(); },
    onError: (e) => setError(errMsg(e)),
  });
  const contentFields = {
    storeName: { name: "storeName" },
    announcement: { name: "announcement" },
    heroHeading: { name: "heroHeading" },
    heroText: { name: "heroText" },
    heroOfferTitle: { name: "heroOfferTitle", maxLength: 100 },
    heroOfferText: { name: "heroOfferText", maxLength: 240 },
    heritageHeading: { name: "heritageHeading" },
    heritageText: { name: "heritageText" },
    environmentHeading: { name: "environmentHeading" },
    environmentText: { name: "environmentText" },
    printingHeading: { name: "printingHeading" },
    printingText: { name: "printingText" },
    footerText: { name: "footerText" },
  } as const;
  const text = (key: keyof typeof contentFields, label: string, rows = 0) => (
    <div>
      <label className="field-label" htmlFor={`cms-${key}`}>{label}</label>
      {rows > 0
        ? <textarea {...contentFields[key]} id={`cms-${key}`} className="field" value={String(form[key] ?? "")} style={{ minHeight: rows }}
            onChange={(e) => setForm({ ...form, [key]: e.target.value })} />
        : <input {...contentFields[key]} id={`cms-${key}`} className="field" value={String(form[key] ?? "")}
            onChange={(e) => setForm({ ...form, [key]: e.target.value })} />}
    </div>
  );
  return (
    <div>
      <AdminHead title="Content (CMS)" sub="Change the website like a CMS: announcement bar, hero, heritage, professional environment, printing section, footer, logo and store name. Saving updates the storefront immediately." />
      <form className="border border-[var(--rule2)] bg-[var(--paper3)] p-5 md:p-7"
        onSubmit={(e) => { e.preventDefault(); save.mutate(); }}>
        <h4 className="font-display text-[26px] font-semibold">Store Identity</h4>
        <div className="grid gap-x-6 md:grid-cols-2">
          {text("storeName", "Store Name")}
          {text("announcement", "Announcement Bar Text")}
        </div>
        <ImageField label="Logo Image (optional — jo logo chahen lagaen; header, footer, mobile menu aur browser-tab favicon mein yahi logo lagega)" valueRef={form.logoRef}
          previewUrl={form.logoUrl} token={token} notify={notify}
          onChange={(ref, url) => setForm({ ...form, logoRef: ref, logoUrl: url })} />
        <h4 className="font-display mt-10 text-[26px] font-semibold">Hero Section</h4>
        {text("heroHeading", "Hero Heading")}
        {text("heroText", "Hero Text", 110)}
        <ImageField label="Hero Image" valueRef={form.heroImageRef} previewUrl={form.heroImageUrl} token={token} notify={notify}
          onChange={(ref, url) => setForm({ ...form, heroImageRef: ref, heroImageUrl: url })} />
        <fieldset className="admin-traffic mt-8 border border-[var(--rule)] px-4 pb-5 pt-2 sm:px-6">
          <legend className="px-2 font-display text-[28px] font-semibold">Hero offer</legend>
          <label className="flex min-h-11 cursor-pointer items-center gap-3 font-ui text-sm font-semibold">
            <input type="checkbox" checked={form.heroOfferEnabled}
              onChange={(event) => setForm({ ...form, heroOfferEnabled: event.target.checked })} />
            Show offer on the homepage
          </label>
          <p className="text-sm text-[var(--ink2)]">Add an image to replace the hero photo for this offer. Without an image, the offer appears over the existing hero photo. Set sale prices under Books.</p>
          {text("heroOfferTitle", "Offer title")}
          {text("heroOfferText", "Offer details", 96)}
          <ImageField label="Offer image (optional)" valueRef={form.heroOfferImageRef} previewUrl={form.heroOfferImageUrl}
            token={token} notify={notify}
            onChange={(ref, url) => setForm({ ...form, heroOfferImageRef: ref, heroOfferImageUrl: url })} />
        </fieldset>
        <h4 className="font-display mt-10 text-[26px] font-semibold">Heritage / About</h4>
        {text("heritageHeading", "Heritage Heading")}
        {text("heritageText", "Heritage Text", 130)}
        <h4 className="font-display mt-10 text-[26px] font-semibold">Professional Environment</h4>
        {text("environmentHeading", "Environment Heading")}
        {text("environmentText", "Environment Text", 110)}
        <h4 className="font-display mt-10 text-[26px] font-semibold">In-House Printing</h4>
        {text("printingHeading", "Printing Heading")}
        {text("printingText", "Printing Text", 110)}
        <ImageField label="Printing Section Image" valueRef={form.printingImageRef} previewUrl={form.printingImageUrl}
          token={token} notify={notify}
          onChange={(ref, url) => setForm({ ...form, printingImageRef: ref, printingImageUrl: url })} />
        <h4 className="font-display mt-10 text-[26px] font-semibold">Footer</h4>
        {text("footerText", "Footer Text")}
        {error && <p role="alert" className="mt-4 border border-[var(--burg)] bg-[var(--error-bg)] px-4 py-3 text-sm text-[var(--burg)]">{error}</p>}
        <button type="submit" className="btn solid mt-7" disabled={save.isPending}>
          {save.isPending ? "Saving…" : "Save Website Content"}
        </button>
      </form>
    </div>
  );
}

function SettingsAdmin({ data, token, notify, refreshAll }: { data: AdminData; token: string; notify: (m: string) => void; refreshAll: () => void }) {
  const s = data.settings;
  const [form, setForm] = useState({
    contactPhone: s.contactPhone, contactEmail: s.contactEmail, contactAddress: s.contactAddress,
    deliveryCharge: String(s.deliveryCharge), freeDeliveryThreshold: String(s.freeDeliveryThreshold),
    codEnabled: s.codEnabled, onlinePaymentEnabled: s.onlinePaymentEnabled,
  });
  const [error, setError] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const save = useMutation({
    mutationFn: () => api.adminSaveSettings({
      token, contactPhone: form.contactPhone, contactEmail: form.contactEmail, contactAddress: form.contactAddress,
      deliveryCharge: Math.max(0, Math.round(Number(form.deliveryCharge) || 0)),
      freeDeliveryThreshold: Math.max(0, Math.round(Number(form.freeDeliveryThreshold) || 0)),
      codEnabled: form.codEnabled, onlinePaymentEnabled: form.onlinePaymentEnabled,
    }),
    onSuccess: () => { notify("Settings saved — the storefront shows the changes now."); setError(""); refreshAll(); },
    onError: (e) => setError(errMsg(e)),
  });
  const changePassword = useMutation({
    mutationFn: () => api.adminChangePassword({ token, currentPassword, newPassword }),
    onSuccess: () => {
      notify("Admin password changed.");
      setCurrentPassword(""); setNewPassword(""); setPasswordError("");
    },
    onError: (e) => setPasswordError(errMsg(e)),
  });
  return (
    <div>
      <AdminHead title="Settings" sub="Contact details are added by Admin here and then shown in the store. Until they are added, contact areas read “Contact details will be added by Admin”." />
      <form className="max-w-[760px] border border-[var(--rule2)] bg-[var(--paper3)] p-5 md:p-7"
        onSubmit={(e) => { e.preventDefault(); save.mutate(); }}>
        <h4 className="font-display text-[26px] font-semibold">Contact Details (Admin adds)</h4>
        <label className="field-label" htmlFor="set-phone">Contact Phone</label>
        <input name="contactPhone" id="set-phone" className="field" type="tel" value={form.contactPhone} placeholder="Phone number to show in the store"
          onChange={(e) => setForm({ ...form, contactPhone: e.target.value })} />
        <label className="field-label" htmlFor="set-email">Contact Email</label>
        <input name="contactEmail" id="set-email" className="field" type="email" value={form.contactEmail} placeholder="Email to show in the store"
          onChange={(e) => setForm({ ...form, contactEmail: e.target.value })} />
        <label className="field-label" htmlFor="set-address">Contact Address</label>
        <textarea name="contactAddress" id="set-address" className="field" value={form.contactAddress} placeholder="Address to show in the store"
          onChange={(e) => setForm({ ...form, contactAddress: e.target.value })} />
        <h4 className="font-display mt-10 text-[26px] font-semibold">Delivery</h4>
        <div className="grid gap-x-6 sm:grid-cols-2">
          <div>
            <label className="field-label" htmlFor="set-delivery">Delivery Charge (Rs.)</label>
            <input name="deliveryCharge" id="set-delivery" className="field" inputMode="numeric" value={form.deliveryCharge}
              onChange={(e) => setForm({ ...form, deliveryCharge: e.target.value })} />
          </div>
          <div>
            <label className="field-label" htmlFor="set-free">Free Delivery Above (Rs., 0 = off)</label>
            <input name="freeDeliveryThreshold" id="set-free" className="field" inputMode="numeric" value={form.freeDeliveryThreshold}
              onChange={(e) => setForm({ ...form, freeDeliveryThreshold: e.target.value })} />
          </div>
        </div>
        <h4 className="font-display mt-10 text-[26px] font-semibold">Payment Methods</h4>
        <Toggle label="Cash on Delivery" checked={form.codEnabled} onChange={(v) => setForm({ ...form, codEnabled: v })} />
        <Toggle label="Online Payment" checked={form.onlinePaymentEnabled} onChange={(v) => setForm({ ...form, onlinePaymentEnabled: v })} />
        <p className="text-sm text-[var(--ink2)]">While Online Payment is off, checkout shows it disabled as “Coming soon” and customers cannot select it. Turn it on only when online payment is really connected.</p>
        {error && <p role="alert" className="mt-4 border border-[var(--burg)] bg-[var(--error-bg)] px-4 py-3 text-sm text-[var(--burg)]">{error}</p>}
        <button type="submit" className="btn solid mt-6" disabled={save.isPending}>{save.isPending ? "Saving…" : "Save Settings"}</button>
      </form>
      <form className="mt-8 max-w-[760px] border border-[var(--rule2)] bg-[var(--paper3)] p-5 md:p-7"
        onSubmit={(e) => { e.preventDefault(); changePassword.mutate(); }}>
        <h4 className="font-display text-[26px] font-semibold">Change Admin Password</h4>
        <label className="field-label" htmlFor="set-current-pw">Current Admin Password</label>
        <input name="currentPassword" id="set-current-pw" className="field" type="password" autoComplete="current-password"
          value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} />
        <label className="field-label" htmlFor="set-new-pw">New Admin Password</label>
        <input name="newPassword" id="set-new-pw" className="field" type="password" autoComplete="new-password"
          value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
        {passwordError && <p role="alert" className="mt-4 border border-[var(--burg)] bg-[var(--error-bg)] px-4 py-3 text-sm text-[var(--burg)]">{passwordError}</p>}
        <button type="submit" className="btn mt-6" disabled={changePassword.isPending}>
          {changePassword.isPending ? "Changing…" : "Change Admin Password"}
        </button>
      </form>
    </div>
  );
}
