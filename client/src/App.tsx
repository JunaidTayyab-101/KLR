import { createContext, Fragment, useContext, useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
ArrowLeft, ArrowRight, ChevronDown, Heart, Mail, MapPin, Menu, Package, Pause, Phone, Play, Search,
ShoppingBag, SlidersHorizontal, Trash2, User, X, CircleCheck
} from "lucide-react";
import { api } from "./api";
import {
AccentHeading, BookCard, BookCover, demoCoverUrl, EmptyCatalogue, QtySelector, Seal, SectionHead, StatusPill, TrackTimeline,
errMsg, fmtDate, maxQty, rs, stockLabel, RETURN_LABEL,
type Book, type CartItem, type Category, type Customer, type Order, type ReturnReq, type StoreData,
} from "./lib";
import { AdminPanel, ThemeToggle } from "./Admin";
import { AskAssistant } from "./Assistant";
import libraryImg from "./assets/library.jpg";
import readingRoomImg from "./assets/reading-room.jpg";
import volumesImg from "./assets/volumes.jpg";
import pressImg from "./assets/press.jpg";
import lawReportsImg from "./assets/law-reports.jpg";


type View = "home" | "about" | "catalogue" | "book" | "cart" | "wishlist" | "checkout" | "auth" | "account" | "confirmation" | "admin";
type AccountTab = "account" | "orders" | "history" | "returns" | "wishlist" | "cart";

interface ShopCtx {
  data: StoreData;
  view: View;
  go: (v: View) => void;
  openRegistration: () => void;
  startCartCheckout: () => void;
  openBook: (id: number) => void;
  selectedBook: Book | null;
  search: string; setSearch: (s: string) => void;
  categoryId: number; setCategoryId: (id: number) => void;
  sort: string; setSort: (s: string) => void;
  availability: string; setAvailability: (s: string) => void;
  maxPrice: number; setMaxPrice: (n: number) => void;
  theme: "light" | "dark"; toggleTheme: () => void;
  cart: CartItem[]; wishlist: number[];
  addToCart: (book: Book, qty?: number) => void;
  setCartQty: (book: Book, qty: number) => void;
  removeFromCart: (bookId: number) => void;
  toggleWish: (book: Book) => void;
  buyNow: CartItem | null;
  startBuyNow: (book: Book, qty: number) => void;
  customer: Customer;
  customerToken: string;
  onAuth: (token: string) => void;
  signOut: () => void;
  accountTab: AccountTab; setAccountTab: (t: AccountTab) => void;
  orders: Order[]; returns: ReturnReq[]; ordersLoading: boolean;
  lastOrder: Order | null;
  onOrderPlaced: (order: Order, wasBuyNow: boolean) => void;
  notify: (msg: string, kind?: "login") => void;
  refreshAll: () => void;
}
const Ctx = createContext<ShopCtx | null>(null);
function useShop(): ShopCtx {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("Shop context missing");
  return ctx;
}

function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch { return fallback; }
}

export function App() {
  const queryClient = useQueryClient();
  const [view, setView] = useState<View>("home");
  const [accountTab, setAccountTab] = useState<AccountTab>("account");
  const [selectedBookId, setSelectedBookId] = useState<number | null>(null);
  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState(0);
  const [sort, setSort] = useState("newest");
  const [availability, setAvailability] = useState("all");
  const [maxPrice, setMaxPrice] = useState(0);
  // Design 2 is a light ivory design: open in its exact light colours by
  // default; dark mode stays available from the toggle.
  const [theme, setTheme] = useState<"light" | "dark">(() => {
    const saved = localStorage.getItem("klr-theme-design2");
    return saved === "dark" ? "dark" : "light";
  });
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("klr-theme-design2", theme);
  }, [theme]);
  const [cart, setCart] = useState<CartItem[]>(() => load("klr-cart", []));
  const [wishlist, setWishlist] = useState<number[]>(() => load("klr-wishlist", []));
  const [registration, setRegistration] = useState(false);
  const [buyNow, setBuyNow] = useState<CartItem | null>(null);
  const [customerToken, setCustomerToken] = useState(() => localStorage.getItem("klr-customer-token") ?? "");
  const [lastOrder, setLastOrder] = useState<Order | null>(null);
  const [notice, setNotice] = useState<{ message: string; kind?: "login" } | null>(null);

  const storeQuery = useQuery({ queryKey: ["store"], queryFn: () => api.getStore({}) });
  const countStoreVisit = storeQuery.isSuccess && view !== "admin";
  useEffect(() => {
    if (!countStoreVisit) return;
    try {
      const key = "klr-visit-session";
      let sessionId = sessionStorage.getItem(key);
      if (!sessionId) {
        sessionId = crypto.randomUUID();
        sessionStorage.setItem(key, sessionId);
      }
      api.recordVisit(sessionId).catch(() => {});
    } catch {
      // Analytics stays optional when browser storage is unavailable.
    }
  }, [countStoreVisit]);
  const meQuery = useQuery({
    queryKey: ["me", customerToken],
    queryFn: () => api.me({ token: customerToken }),
    enabled: !!customerToken,
  });
  const customer: Customer = customerToken ? (meQuery.data?.customer ?? null) : null;
  const ordersQuery = useQuery({
    queryKey: ["my-orders", customerToken],
    queryFn: () => api.myOrders({ token: customerToken }),
    enabled: !!customerToken && !!customer,
  });

  // Admin-uploaded logo also becomes the browser-tab favicon.
  const logoUrl = storeQuery.data?.settings.logoUrl ?? null;
  useEffect(() => {
    if (!logoUrl) return;
    let link = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
    if (!link) { link = document.createElement("link"); link.rel = "icon"; document.head.appendChild(link); }
    link.href = logoUrl;
  }, [logoUrl]);
  useEffect(() => { localStorage.setItem("klr-cart", JSON.stringify(cart)); }, [cart]);
  useEffect(() => { localStorage.setItem("klr-wishlist", JSON.stringify(wishlist)); }, [wishlist]);
  useEffect(() => { window.scrollTo({ top: 0 }); }, [view, selectedBookId, accountTab]);
  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(null), notice.kind === "login" ? 5000 : 4200);
    return () => clearTimeout(t);
  }, [notice]);
  // If the stored session is no longer valid, forget it (persistent login otherwise).
  useEffect(() => {
    if (customerToken && meQuery.data && !meQuery.data.customer) {
      localStorage.removeItem("klr-customer-token");
      setCustomerToken("");
    }
  }, [customerToken, meQuery.data]);

  const data = storeQuery.data;
  const selectedBook = useMemo(
    () => data?.books.find((b) => b.id === selectedBookId) ?? null,
    [data, selectedBookId],
  );

  function notify(message: string, kind?: "login") { setNotice({ message, kind }); }
  function refreshAll() {
    queryClient.invalidateQueries({ queryKey: ["store"] });
    queryClient.invalidateQueries({ queryKey: ["my-orders"] });
    queryClient.invalidateQueries({ queryKey: ["admin-data"] });
  }
  function addToCart(book: Book, qty = 1) {
    const max = maxQty(book);
    if (max <= 0) { notify(`"${book.title}" is out of stock and cannot be ordered.`); return; }
    const existing = cart.find((i) => i.bookId === book.id)?.qty ?? 0;
    const next = Math.min(max, existing + qty);
    setCart((prev) => {
      const found = prev.find((i) => i.bookId === book.id);
      if (found) return prev.map((i) => (i.bookId === book.id ? { ...i, qty: next } : i));
      return [...prev, { bookId: book.id, qty: next }];
    });
    if (next < existing + qty) notify(`Only ${max} cop${max === 1 ? "y" : "ies"} of "${book.title}" in stock — cart quantity set to ${next}.`);
    else notify(`"${book.title}" added to cart.`);
  }
  function setCartQty(book: Book, qty: number) {
    const capped = Math.max(1, Math.min(maxQty(book) || 1, qty));
    setCart((prev) => prev.map((i) => (i.bookId === book.id ? { ...i, qty: capped } : i)));
  }

  if (storeQuery.isPending) {
    return (
      <div className="grid min-h-[70vh] place-items-center px-6 text-center">
        <div>
          <div className="flex justify-center"><Seal size={170} /></div>
          <p className="font-display mt-6 text-[28px] italic text-[var(--ink2)]">Opening KLR Law Publications…</p>
        </div>
      </div>
    );
  }
  if (storeQuery.error || !data) {
    return (
      <div className="mx-auto max-w-[560px] px-6 py-20 text-center">
        <h2 className="font-display text-[36px] font-semibold">The store could not be loaded</h2>
        <p className="mt-3 text-[var(--ink2)]">{storeQuery.error ? errMsg(storeQuery.error) : "Please try again."}</p>
        <button type="button" className="btn solid mt-6" onClick={() => storeQuery.refetch()}>Try Again</button>
      </div>
    );
  }

  const ctx: ShopCtx = {
    data, view, go: (next) => { setRegistration(false); setView(next); },
    openRegistration: () => { setRegistration(true); setView("auth"); },
    startCartCheckout: () => { setBuyNow(null); setView("checkout"); },
    openBook: (id) => { setSelectedBookId(id); setView("book"); },
    selectedBook, search, setSearch, categoryId, setCategoryId, sort, setSort,
    availability, setAvailability, maxPrice, setMaxPrice,
    theme, toggleTheme: () => setTheme((t) => (t === "dark" ? "light" : "dark")),
    cart, wishlist, addToCart, setCartQty,
    removeFromCart: (bookId) => setCart((prev) => prev.filter((i) => i.bookId !== bookId)),
    toggleWish: (book) => {
      setWishlist((prev) => {
        const has = prev.includes(book.id);
        notify(has ? `"${book.title}" removed from wishlist.` : `"${book.title}" saved to wishlist.`);
        return has ? prev.filter((id) => id !== book.id) : [...prev, book.id];
      });
    },
    buyNow,
    startBuyNow: (book, qty) => {
      const max = maxQty(book);
      if (max <= 0) { notify(`"${book.title}" is out of stock and cannot be ordered.`); return; }
      setBuyNow({ bookId: book.id, qty: Math.min(max, qty) });
      setView("checkout");
    },
    customer, customerToken,
    onAuth: (token) => {
      localStorage.setItem("klr-customer-token", token);
      setCustomerToken(token);
      queryClient.invalidateQueries({ queryKey: ["me"] });
      queryClient.invalidateQueries({ queryKey: ["my-orders"] });
    },
    signOut: async () => {
      try { await api.logout({ token: customerToken }); } catch { /* already signed out */ }
      localStorage.removeItem("klr-customer-token");
      setCustomerToken("");
      setView("home");
      notify("You have signed out.");
    },
    accountTab, setAccountTab,
    orders: ordersQuery.data?.orders ?? [],
    returns: ordersQuery.data?.returns ?? [],
    ordersLoading: ordersQuery.isPending && !!customer,
    lastOrder,
    onOrderPlaced: (order, wasBuyNow) => {
      setLastOrder(order);
      if (wasBuyNow) setBuyNow(null); else setCart([]);
      setView("confirmation");
      refreshAll();
    },
    notify, refreshAll,
  };

  return (
    <Ctx.Provider value={ctx}>
      <div className="min-h-screen bg-[var(--paper)] text-[var(--ink)]">
        {view === "admin" ? (
          <AdminPanel
            setupNeeded={data.adminSetupNeeded}
            notify={notify}
            onExit={() => setView("home")}
            refreshStore={refreshAll}
            theme={theme}
            toggleTheme={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}
          />
        ) : (
          <>
            <Header>
              <AskAssistant
                ctx={{
                  settings: data.settings, categories: data.categories, books: data.books,
                  orders: ordersQuery.data?.orders ?? [], signedIn: !!customer,
                  cartCount: cart.reduce((n, i) => n + i.qty, 0),
                }}
                onOpenBook={(id) => { setSelectedBookId(id); setView("book"); }}
                onAdd={(book) => addToCart(book)}
                onGo={(v) => setView(v)}
              />
            </Header>
            {view === "home" && <Home />}
            {view === "about" && <AboutPage />}
            {view === "catalogue" && <CataloguePage />}
            {view === "book" && <BookDetail />}
            {view === "cart" && <CartPage />}
            {view === "wishlist" && <WishlistPage />}
            {view === "checkout" && <CheckoutPage />}
            {view === "auth" && <AuthPage key={String(registration)} initialMode={registration ? "create" : "signin"} />}
            {view === "account" && <AccountPage />}
            {view === "confirmation" && <ConfirmationPage />}
            <Footer />
          </>
        )}
        {notice && (
          <div role="status" aria-live="polite" data-notice={notice.kind}
            className="fixed inset-x-4 bottom-4 z-[80] mx-auto flex max-w-[560px] items-center justify-between gap-4 border border-[var(--brass2)] bg-[var(--burg2)] px-5 py-4 text-[#fbf4e2] shadow-lg pb-safe">
            <div className="flex min-w-0 items-center gap-3">
              {notice.kind === "login" && <CircleCheck className="shrink-0 text-[var(--gold-on-dark)]" size={23} aria-hidden="true" />}
              <p className="min-w-0 break-words text-sm leading-snug">{notice.message}</p>
            </div>
            <button type="button" aria-label="Dismiss message" className="grid h-10 w-10 shrink-0 place-items-center" onClick={() => setNotice(null)}>
              <X size={18} />
            </button>
          </div>
        )}
      </div>
    </Ctx.Provider>
  );
}

/* Category click = direct navigation: clicking a category anywhere
   (navbar, homepage index, mobile drawer) opens that category's
   products page in front, with the category as the page heading and
   active filter. No dropdown book-name lists (they overlapped).
   Search/availability/price filters reset so the category's books
   are what the customer sees. */
function useGoCategory() {
  const shop = useShop();
  return (id: number) => {
    shop.setCategoryId(id);
    shop.setSearch("");
    shop.setAvailability("all");
    shop.setMaxPrice(0);
    shop.go("catalogue");
    window.scrollTo({ top: 0 });
  };
}

/* Navbar category items: every category is its own direct navbar item
   (Law Books, Textbooks, eBooks, …), never hidden inside a single
   "Categories" menu. Short display labels map to the Admin-managed
   categories; if Admin renames a category, the new name shows as-is. */
const NAV_LABELS: Record<string, string> = {
  "Extensive Collection of Law Books": "Law Books",
  "Textbooks": "Textbooks",
  "eBooks": "eBooks",
  "Bare Acts": "Bare Acts",
  "Reference Books": "Reference Books",
  "Law Reports & Journals": "Law Reports & Journals",
  "Judicial Examination Preparation": "Judicial Examination",
  "Latest Legal Publications": "Latest Publications",
  "Civil & Criminal Law Publications": "Civil & Criminal Law",
  "Comprehensive Legal Resources": "Legal Resources",
};
const NAV_ORDER = Object.keys(NAV_LABELS);
function navRank(name: string): number {
  const exact = NAV_ORDER.indexOf(name);
  if (exact >= 0) return exact;
  const n = name.toLowerCase();
  if (n.includes("law book")) return 0;
  if (n.includes("textbook")) return 1;
  if (n.includes("ebook") || n.includes("e-book")) return 2;
  if (n.includes("bare act")) return 3;
  if (n.includes("reference")) return 4;
  if (n.includes("report") || n.includes("journal")) return 5;
  if (n.includes("judicial")) return 6;
  if (n.includes("latest")) return 7;
  if (n.includes("civil") || n.includes("criminal")) return 8;
  if (n.includes("legal resource")) return 9;
  return 99;
}
function navLabel(c: Category): string {
  return NAV_LABELS[c.name] ?? c.name;
}

function AnnouncementBar({ message }: { message: string }) {
  const [paused, setPaused] = useState(false);
  return (
    <div className="announcement-bar" data-paused={paused}>
      <div className="announcement-window">
        <p className="announcement-message label-sm">{message}</p>
      </div>
      <button type="button" className="announcement-control"
        aria-label={paused ? "Play announcement animation" : "Pause announcement animation"}
        onClick={() => setPaused((value) => !value)}>
        {paused ? <Play size={16} aria-hidden="true" /> : <Pause size={16} aria-hidden="true" />}
      </button>
    </div>
  );
}

function Header({ children }: { children: React.ReactNode }) {
  const shop = useShop();
  const { data, cart, wishlist, customer } = shop;
  const s = data.settings;
  const cartCount = cart.reduce((n, i) => n + i.qty, 0);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const goToCategory = useGoCategory();
  const navCategories = [...data.categories].sort(
    (a, b) => navRank(a.name) - navRank(b.name) || a.sortOrder - b.sortOrder || a.id - b.id,
  );
  /* Mobile navbar: only as many categories as fit in one line, plus
     "More" — no sideways scrolling. At 320px: Law Books, Textbooks,
     Latest Publications, More. On wider phones (380px+) eBooks joins
     the line before Latest Publications. Everything else lives in
     the More panel. If Admin renames/deletes a priority category,
     the line fills from the remaining categories in navbar order. */
  const byRank = (rank: number) => navCategories.find((c) => navRank(c.name) === rank);
  const mobilePrimary: Category[] = [];
  for (const rank of [0, 1, 7]) {
    const c = byRank(rank);
    if (c && !mobilePrimary.includes(c)) mobilePrimary.push(c);
  }
  for (const c of navCategories) {
    if (mobilePrimary.length >= 3) break;
    if (!mobilePrimary.includes(c)) mobilePrimary.push(c);
  }
  const mobileWideExtra = (() => {
    const ebooks = byRank(2);
    if (ebooks && !mobilePrimary.includes(ebooks)) return ebooks;
    return navCategories.find((c) => !mobilePrimary.includes(c)) ?? null;
  })();
  const mobileMoreCategories = navCategories.filter((c) => !mobilePrimary.includes(c));
  const activeInMore = shop.view === "catalogue" &&
    mobileMoreCategories.some((c) => c.id === shop.categoryId);
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") { setDrawerOpen(false); setMoreOpen(false); }
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);
  useEffect(() => { setDrawerOpen(false); setMoreOpen(false); }, [shop.view]);

  function goCategory(id: number) {
    setDrawerOpen(false);
    setMoreOpen(false);
    goToCategory(id);
  }
  function goAccount(tab: AccountTab) {
    setDrawerOpen(false);
    if (customer) { shop.setAccountTab(tab); shop.go("account"); }
    else shop.go("auth");
  }

  const searchBox = (id: string, inDrawer = false) => (
    <label className="store-search flex min-h-[48px] min-w-0 flex-1 items-center gap-2 border border-[var(--rule2)] bg-[var(--paper3)] px-3" htmlFor={id}>
      <Search size={17} className="shrink-0 text-[var(--burg)]" aria-hidden="true" />
      <input id={id} type="search" value={shop.search} placeholder="Search title or author…"
        aria-label="Search books"
        className="min-w-0 flex-1 bg-transparent text-[16px] outline-none placeholder:italic placeholder:text-[var(--placeholder)]"
        onChange={(e) => {
          shop.setSearch(e.target.value);
          if (!inDrawer && shop.view !== "catalogue") shop.go("catalogue");
        }} />
    </label>
  );

  const iconBtn = (label: string, aria: string, icon: React.ReactNode, action: () => void, count = 0) => (
    <button type="button" aria-label={aria} onClick={action}
      className="relative flex min-h-[48px] min-w-[44px] flex-col items-center justify-center px-2 text-[var(--ink2)] hover:text-[var(--burg)]">
      {icon}
      <span className="label-sm mt-0.5 hidden lg:block" style={{ letterSpacing: ".1em" }}>{label}</span>
      {count > 0 && <span className="absolute right-0 top-0 grid h-5 min-w-5 place-items-center rounded-full bg-[var(--burg-solid)] px-1 font-ui text-[11px] font-bold text-[#fbf7ee]">{count}</span>}
    </button>
  );

  const navLink = (label: string, action: () => void, active = false) => (
    <button key={label} type="button" onClick={action} aria-current={active ? "page" : undefined}
      className={`label-sm min-h-[44px] px-2 py-3 ${active ? "text-[var(--burg)] underline decoration-[var(--brass2)] decoration-2 underline-offset-8" : "text-[var(--ink2)] hover:text-[var(--burg)]"}`}>
      {label}
    </button>
  );

  const drawerLink = (label: string, action: () => void, badge = 0) => (
    <button key={label} type="button" onClick={action}
      className="flex min-h-[48px] w-full items-center justify-between px-2 py-2.5 text-left font-ui text-[15px] font-semibold text-[var(--ink)] hover:text-[var(--burg)]">
      <span className="min-w-0 truncate">{label}</span>
      {badge > 0 && <span className="ml-2 shrink-0 bg-[var(--burg-solid)] px-2 py-0.5 font-ui text-[11px] font-bold text-[#fbf7ee]">{badge}</span>}
    </button>
  );

  return (
    <header className="store-header relative z-[60] bg-[var(--paper)] pt-safe md:sticky md:top-0">
      {s.announcement && <AnnouncementBar message={s.announcement} />}
      <div className="border-b border-[var(--rule)]">
        <div className="store-masthead mx-auto flex max-w-[1320px] items-center gap-2 px-3 py-3 md:gap-4 md:px-8">
          <button type="button" aria-label="Open menu" aria-expanded={drawerOpen}
            className="grid min-h-[48px] min-w-[44px] place-items-center text-[var(--burg)] md:hidden"
            onClick={() => setDrawerOpen(true)}>
            <Menu size={24} />
          </button>
          <button type="button" onClick={() => shop.go("home")} aria-label={`${s.storeName} — home`}
            className="flex min-w-0 shrink items-center gap-2.5 text-left md:shrink-0">
            {s.logoUrl
              ? <img src={s.logoUrl} alt={s.storeName} className="h-12 w-auto max-w-[150px] object-contain" />
              : (
                <>
                  <span className="publisher-mark grid h-11 w-11 shrink-0 place-items-center rounded-full border border-[var(--brass2)] font-display text-[16px] font-bold text-[var(--burg)] md:h-12 md:w-12">KLR</span>
                  <span className="hidden min-w-0 leading-tight sm:block md:hidden lg:block">
                    <span className="font-display block whitespace-nowrap text-[20px] font-bold leading-tight tracking-[.03em] md:text-[24px]">
                      <span className="text-[var(--burg)]">KLR</span> LAW PUBLICATIONS
                    </span>
                    <span className="label-sm block text-[var(--brass)]">Est. 1982 · Key Law Reports</span>
                  </span>
                </>
              )}
          </button>
          <div className="hidden shrink-0 items-center xl:flex">
            {navLink("Home", () => shop.go("home"), shop.view === "home")}
            {navLink("Catalogue", () => shop.go("catalogue"), shop.view === "catalogue")}
            {navLink("About Us", () => shop.go("about"), shop.view === "about")}
            {navLink("My Orders", () => goAccount("orders"))}
          </div>
          <div className="hidden min-w-0 max-w-[440px] flex-1 md:flex">{searchBox("search-desktop")}</div>
          <div className="ml-auto flex shrink-0 items-center">
            {children}
            <ThemeToggle theme={shop.theme} toggleTheme={shop.toggleTheme} />
            {iconBtn(customer ? "My Account" : "Sign In",
              customer ? `My account (${customer.name})` : "Sign in or create an account",
              <User size={21} />, () => goAccount("account"))}
            {iconBtn("Wishlist", `Wishlist, ${wishlist.length} saved`, <Heart size={21} />,
              () => shop.go("wishlist"), wishlist.length)}
            {iconBtn("Cart", `Cart, ${cartCount} item${cartCount === 1 ? "" : "s"}`, <ShoppingBag size={21} />,
              () => shop.go("cart"), cartCount)}
          </div>
        </div>
        <div className="mx-auto max-w-[1320px] px-4 pb-3 md:hidden">{searchBox("search-mobile")}</div>
      </div>

      {/* Category navbar — every category is its own direct navbar item
          (Law Books, Textbooks, eBooks, Bare Acts, …). Clicking an item
          opens that category's products page directly in front — no
          dropdown list of book names. Ivory paper2 row in Design 2
          colours, never a dark band.
          Mobile: only as many categories as fit in one line plus
          "More" (320px: Law Books, Textbooks, Latest Publications,
          More; 380px+ adds eBooks before Latest Publications) — no
          sideways scrolling, names whole in one line. Tapping More
          expands the remaining categories in a panel below; tapping
          any of them opens its products page; tapping More again
          closes the panel.
          Tablet/laptop: all categories wrap cleanly; wide desktop:
          one spread row. */}
      <nav aria-label="Book categories"
        className="store-category-bar border-b border-[var(--rule)] bg-[var(--paper2)]">
        <div className="mx-auto max-w-[1320px] md:px-4">
          {/* Mobile line: 3 categories + More (4 + More from 380px) */}
          <ul className="flex items-stretch justify-between px-0.5 md:hidden">
            {mobilePrimary.map((c, i) => {
              const active = shop.view === "catalogue" && shop.categoryId === c.id;
              const item = (
                <li key={c.id} className="shrink-0">
                  <button type="button" aria-current={active ? "page" : undefined}
                    aria-label={`${navLabel(c)} category`}
                    onClick={() => goCategory(c.id)}
                    className={`flex min-h-[48px] items-center whitespace-nowrap px-1 py-2.5 font-ui text-[11px] font-semibold tracking-[-0.01em] min-[380px]:text-[12.5px] ${active ? "text-[var(--burg)] underline decoration-[var(--brass2)] decoration-2 underline-offset-[6px]" : "text-[var(--ink)] hover:text-[var(--burg)]"}`}>
                    {navLabel(c)}
                  </button>
                </li>
              );
              /* eBooks joins the line on wider phones, just before
                 Latest Publications (the last primary item). */
              if (i === mobilePrimary.length - 1 && mobileWideExtra) {
                const extra = mobileWideExtra;
                const extraActive = shop.view === "catalogue" && shop.categoryId === extra.id;
                return (
                  <Fragment key={c.id}>
                    <li className="hidden shrink-0 min-[380px]:block">
                      <button type="button" aria-current={extraActive ? "page" : undefined}
                        aria-label={`${navLabel(extra)} category`}
                        onClick={() => goCategory(extra.id)}
                        className={`flex min-h-[48px] items-center whitespace-nowrap px-1 py-2.5 font-ui text-[12.5px] font-semibold tracking-[-0.01em] ${extraActive ? "text-[var(--burg)] underline decoration-[var(--brass2)] decoration-2 underline-offset-[6px]" : "text-[var(--ink)] hover:text-[var(--burg)]"}`}>
                        {navLabel(extra)}
                      </button>
                    </li>
                    {item}
                  </Fragment>
                );
              }
              return item;
            })}
            {mobileMoreCategories.length > 0 && (
              <li className="shrink-0">
                <button type="button" aria-expanded={moreOpen} aria-controls="navbar-more-categories"
                  aria-label={moreOpen ? "More categories, close" : "More categories"}
                  onClick={() => setMoreOpen((open) => !open)}
                  className={`flex min-h-[48px] items-center gap-0.5 whitespace-nowrap px-1 py-2.5 font-ui text-[11px] font-semibold tracking-[-0.01em] min-[380px]:text-[12.5px] ${moreOpen || activeInMore ? "text-[var(--burg)] underline decoration-[var(--brass2)] decoration-2 underline-offset-[6px]" : "text-[var(--ink)] hover:text-[var(--burg)]"}`}>
                  More
                  <ChevronDown size={14} aria-hidden="true"
                    className={`shrink-0 text-[var(--burg)] transition-transform ${moreOpen ? "rotate-180" : ""}`} />
                </button>
              </li>
            )}
          </ul>
          {/* More panel: the remaining categories, direct to products */}
          {moreOpen && mobileMoreCategories.length > 0 && (
            <div id="navbar-more-categories"
              className="border-t border-[var(--rule)] bg-[var(--paper3)] px-3 py-2 md:hidden">
              <ul className="grid grid-cols-2">
                {mobileMoreCategories.map((c) => {
                  const active = shop.view === "catalogue" && shop.categoryId === c.id;
                  /* eBooks is already in the line on wider phones, so
                     it leaves the panel there. */
                  const inLineOnWide = mobileWideExtra?.id === c.id;
                  return (
                    <li key={c.id} className={inLineOnWide ? "min-[380px]:hidden" : undefined}>
                      <button type="button" aria-current={active ? "page" : undefined}
                        aria-label={`${navLabel(c)} category`}
                        onClick={() => goCategory(c.id)}
                        className={`flex min-h-[48px] w-full items-center justify-between gap-2 px-2 py-2.5 text-left font-ui text-[13px] font-semibold ${active ? "text-[var(--burg)] underline decoration-[var(--brass2)] decoration-2 underline-offset-[6px]" : "text-[var(--ink)] hover:text-[var(--burg)]"}`}>
                        <span className="min-w-0 break-words">{navLabel(c)}</span>
                        <ArrowRight size={15} aria-hidden="true" className="shrink-0 text-[var(--burg)]" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
          {/* Tablet/desktop: all categories in the row */}
          <ul className="hidden items-stretch md:flex md:flex-wrap md:justify-center xl:flex-nowrap xl:justify-between">
            {navCategories.map((c) => {
              const active = shop.view === "catalogue" && shop.categoryId === c.id;
              return (
                <li key={c.id} className="shrink-0">
                  <button type="button" aria-current={active ? "page" : undefined}
                    aria-label={`${navLabel(c)} category`}
                    onClick={() => goCategory(c.id)}
                    className={`flex min-h-[48px] items-center whitespace-nowrap px-2.5 py-2.5 font-ui text-[13px] font-semibold xl:px-2 ${active ? "text-[var(--burg)] underline decoration-[var(--brass2)] decoration-2 underline-offset-[6px]" : "text-[var(--ink)] hover:text-[var(--burg)]"}`}>
                    {navLabel(c)}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </nav>

      {/* Mobile drawer sidebar */}
      {drawerOpen && (
        <div className="fixed inset-0 z-[70] md:hidden">
          <button type="button" aria-label="Close menu" className="absolute inset-0 bg-black/45"
            onClick={() => setDrawerOpen(false)} />
          <aside aria-label="Menu" className="absolute inset-y-0 left-0 flex w-[86vw] max-w-[340px] flex-col overflow-y-auto bg-[var(--paper)] shadow-2xl pt-safe">
            <div className="flex items-center justify-between gap-3 border-b border-[var(--rule)] px-4 py-3">
              <span className="flex min-w-0 items-center gap-2.5">
                {s.logoUrl
                  ? <img src={s.logoUrl} alt={s.storeName} className="h-10 w-auto max-w-[130px] object-contain" />
                  : <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-[var(--brass2)] font-display text-[14px] font-bold text-[var(--burg)]">KLR</span>}
                <span className="min-w-0 leading-tight">
                  <span className="font-display block text-[17px] font-bold leading-[1.1]"><span className="text-[var(--burg)]">KLR</span> LAW<br />PUBLICATIONS</span>
                  <span className="label-sm block text-[var(--brass)]">Est. 1982</span>
                </span>
              </span>
              <button type="button" aria-label="Close menu" className="grid min-h-[44px] min-w-[44px] shrink-0 place-items-center text-[var(--burg)]"
                onClick={() => setDrawerOpen(false)}>
                <X size={22} />
              </button>
            </div>
            <form className="mobile-store-search" onSubmit={(event) => {
              event.preventDefault();
              setDrawerOpen(false);
              shop.go("catalogue");
              document.getElementById("search-mobile")?.focus();
            }}>
              {searchBox("search-drawer", true)}
              <button type="submit" className="btn solid w-full">Search catalogue</button>
            </form>
            <div className="border-y border-[var(--rule)] bg-[var(--paper2)] px-4 py-3">
              {customer ? (
                <button type="button" className="flex min-h-[48px] w-full items-center gap-3 text-left" onClick={() => goAccount("account")}>
                  <User size={22} className="shrink-0 text-[var(--burg)]" />
                  <span className="min-w-0">
                    <span className="block truncate font-ui text-[15px] font-bold" title={customer.name}>{customer.name}</span>
                    <span className="block truncate text-[13px] text-[var(--ink2)]" title={customer.email}>{customer.email}</span>
                  </span>
                </button>
              ) : (
                <div className="flex gap-2">
                  <button type="button" className="btn solid small flex-1" onClick={() => { setDrawerOpen(false); shop.go("auth"); }}>Sign In</button>
                  <button type="button" className="btn small flex-1" onClick={() => { setDrawerOpen(false); shop.openRegistration(); }}>Create an Account</button>
                </div>
              )}
            </div>
            <nav aria-label="Mobile menu" className="px-3 py-3">
              {drawerLink("Home", () => { setDrawerOpen(false); shop.go("home"); })}
              {drawerLink("Catalogue", () => { setDrawerOpen(false); shop.go("catalogue"); })}
              {drawerLink("About Us", () => { setDrawerOpen(false); shop.go("about"); })}
              <p className="label-sm px-2 pb-1 pt-3 text-[var(--brass)]">Shop by Category</p>
              {drawerLink("All Books", () => goCategory(0))}
              {navCategories.map((c) => (
                <button key={c.id} type="button"
                  aria-label={`${navLabel(c)} category`}
                  aria-current={shop.view === "catalogue" && shop.categoryId === c.id ? "page" : undefined}
                  className={`flex min-h-[48px] w-full items-center justify-between gap-2 px-2 py-2.5 text-left font-ui text-[15px] font-semibold hover:text-[var(--burg)] ${shop.view === "catalogue" && shop.categoryId === c.id ? "text-[var(--burg)]" : ""}`}
                  onClick={() => goCategory(c.id)}>
                  <span className="min-w-0 break-words">{navLabel(c)}</span>
                  <ArrowRight size={16} aria-hidden="true" className="shrink-0 text-[var(--burg)]" />
                </button>
              ))}
              {drawerLink("Wishlist", () => { setDrawerOpen(false); shop.go("wishlist"); }, wishlist.length)}
              {drawerLink("Cart", () => { setDrawerOpen(false); shop.go("cart"); }, cartCount)}
            </nav>
            {customer && (
              <div className="border-t border-[var(--rule)] px-3 py-3">
                <p className="label-sm px-2 pb-1 text-[var(--brass)]">My Account</p>
                {drawerLink("My Account", () => goAccount("account"))}
                {drawerLink("My Orders", () => goAccount("orders"))}
                {drawerLink("Order History", () => goAccount("history"))}
                {drawerLink("Return / Refund", () => goAccount("returns"))}
                {drawerLink("Wishlist", () => goAccount("wishlist"), wishlist.length)}
                {drawerLink("Cart", () => goAccount("cart"), cartCount)}
              </div>
            )}
            <div className="mt-auto border-t border-[var(--rule)] px-3 py-3 pb-safe">
              <div className="flex items-center justify-between px-2">
                <span className="font-ui text-[14px] font-semibold">Appearance</span>
                <ThemeToggle theme={shop.theme} toggleTheme={shop.toggleTheme} withLabel />
              </div>
              {customer && drawerLink("Sign Out", () => { setDrawerOpen(false); shop.signOut(); })}
            </div>
          </aside>
        </div>
      )}
    </header>
  );
}

function Footer() {
  const shop = useShop();
  const s = shop.data.settings;
  const hasContact = !!(s.contactPhone || s.contactEmail || s.contactAddress);
  return (
    <footer className="store-footer border-t-[3px] border-double border-[var(--rule2)] pb-safe">
      <div className="mx-auto grid max-w-[1320px] gap-8 px-4 py-12 md:grid-cols-3 md:px-8">
        <div>
          {s.logoUrl
            ? <img src={s.logoUrl} alt={s.storeName} className="h-14 w-auto max-w-[200px] object-contain" />
            : <p className="font-display text-[30px] font-semibold"><span className="text-[var(--burg)]">KLR</span> Law Publications</p>}
          <p className="label-sm mt-2 leading-[2.2] text-[var(--ink2)]">{s.footerText}</p>
        </div>
        <nav aria-label="Footer" className="flex flex-col items-start gap-1">
          <p className="label mb-2 text-[var(--brass)]">The Store</p>
          {[
            ["Home", () => shop.go("home")],
            ["Catalogue", () => shop.go("catalogue")],
            ["About Us", () => shop.go("about")],
            ["Wishlist", () => shop.go("wishlist")],
            ["Cart", () => shop.go("cart")],
            ["Admin Panel", () => shop.go("admin")],
          ].map(([label, action]) => (
            <button key={label as string} type="button" onClick={action as () => void}
              className="min-h-[44px] py-1.5 text-left font-ui text-sm font-medium text-[var(--ink2)] underline-offset-4 hover:text-[var(--burg)] hover:underline">
              {label as string}
            </button>
          ))}
        </nav>
        <div>
          <p className="label mb-3 text-[var(--brass)]">Contact</p>
          {hasContact ? (
            <div className="space-y-2 text-sm leading-relaxed">
              {s.contactPhone && <p className="flex items-center gap-2"><Phone size={15} className="text-[var(--burg)]" /><a href={`tel:${s.contactPhone.replace(/\s/g, "")}`} className="underline-offset-4 hover:underline">{s.contactPhone}</a></p>}
              {s.contactEmail && <p className="flex items-center gap-2"><Mail size={15} className="text-[var(--burg)]" /><a href={`mailto:${s.contactEmail}`} className="min-w-0 break-all underline-offset-4 hover:underline">{s.contactEmail}</a></p>}
              {s.contactAddress && <p className="flex items-start gap-2"><MapPin size={15} className="mt-1 shrink-0 text-[var(--burg)]" /><span className="min-w-0 break-words">{s.contactAddress}</span></p>}
            </div>
          ) : (
            <p className="font-display text-[21px] font-semibold text-[var(--burg)]">Contact details will be added by Admin</p>
          )}
          <p className="mt-4 text-sm text-[var(--ink2)]">Cash on Delivery available at checkout.</p>
        </div>
      </div>
    </footer>
  );
}

/* About Us — real business information supplied by the owner
   (KLR_about_us.docx): history since 1982, journals, mission/vision.
   No personal phone number and no real person's name anywhere. */
function AboutPage() {
  const shop = useShop();
  const s = shop.data.settings;
  const areas = ["Civil and Criminal Law", "Constitutional Law", "Corporate and Company Law",
    "Taxation Law", "Shariat Law", "Labour and Service Laws", "Revenue and Administrative Law"];
  const journals = ["Key Law Reports (KLR)", "West Civil Law Reports (CLR)",
    "Pakistan Current Criminal Rulings (PCr.R)", "Peshawar Law Reports (PLR)",
    "Pakistan Supreme Court Cases (PSC)", "Pakistan Supreme Court Cases (Criminal)",
    "Pakistan Company & Tax Law Reports (PCTLR)", "Shariat Law Reports (SLR)",
    "Law Notes (LN)", "Sindh Law Journal (SLJ)"];
  const serve = ["Advocates and legal practitioners", "Judges and judicial officers",
    "Law students", "Judicial examination candidates", "Legal researchers and academics",
    "Law libraries and educational institutions"];
  const why = ["Over four decades of publishing experience.",
    "A wide range of legal journals and law reports.",
    "Coverage of major areas of Pakistani law.",
    "Reliable case reporting and legal references.",
    "Professional law books and examination guides.",
    "Modern online legal research facilities."];
  const list = (items: string[]) => (
    <ul className="mt-5 space-y-2.5">
      {items.map((item) => (
        <li key={item} className="flex items-start gap-3 leading-[1.7] text-[var(--ink2)]">
          <span aria-hidden="true" className="mt-[10px] h-1.5 w-1.5 shrink-0 rotate-45 bg-[var(--brass2)]" />
          <span className="min-w-0">{item}</span>
        </li>
      ))}
    </ul>
  );
  const para = "mt-5 max-w-[68ch] leading-[1.85] text-[var(--ink2)]";
  return (
    <main className="mx-auto max-w-[1320px] px-4 pb-16 pt-8 md:px-8 md:pb-24 md:pt-12">
      <SectionHead no="—" kicker="About Us" side="Since 1982"
        title={<>KLR Law <em className="italic text-[var(--burg)]">Publications</em></>} />
      <p className="font-display mt-2 text-[24px] font-semibold italic leading-snug text-[var(--burg)] md:text-[30px]">
        Making Legal Knowledge Accessible Since 1982
      </p>
      <div className="mt-8 grid items-start gap-8 lg:grid-cols-[1.05fr_.95fr] lg:gap-14">
        <div>
          <p className={para + " dropcap mt-0"}>
            KLR Law Publications (Key Law Reports) has been serving Pakistan&rsquo;s legal
            community since 1982. Our goal is simple: to make reliable legal information,
            case laws, and research materials easily accessible to everyone in the legal profession.
          </p>
          <p className={para}>
            Over the years, we have built a strong reputation in legal publishing by focusing
            on accuracy, quality, and the changing needs of the legal community.
          </p>
          <dl className="mt-8 grid grid-cols-2 gap-px border border-[var(--rule)] bg-[var(--rule)]">
            {[["Established", "1982"], ["Experience", "Over Four Decades"],
              ["Journals", "10 Law Journals"], ["Field", "Pakistani Law"]].map(([dt, dd]) => (
              <div key={dt} className="bg-[var(--paper2)] px-4 py-4">
                <dt className="label-sm text-[var(--brass)]">{dt}</dt>
                <dd className="font-display mt-1 text-[19px] font-semibold leading-tight">{dd}</dd>
              </div>
            ))}
          </dl>
        </div>
        <figure>
          <div className="plate-frame">
            <img src={s.heroImageUrl ?? libraryImg} alt="Shelves of leather-bound law volumes"
              className="h-[240px] w-full object-cover sm:h-[320px] lg:h-[400px]" />
          </div>
          <figcaption className="flex justify-between gap-4 pt-2.5">
            <span className="label-sm text-[var(--ink2)]"><strong className="text-[var(--burg)]">Plate</strong> — The Collection</span>
            <span className="label-sm text-[var(--ink2)]">Est. 1982</span>
          </figcaption>
        </figure>
      </div>

      <section className="mt-14 md:mt-20">
        <SectionHead no="01" kicker="What We Do" side="Publications"
          title={<>What we <em className="italic text-[var(--burg)]">publish</em></>} />
        <p className={para}>
          We publish legal reports, journals, professional law books, and examination
          preparation materials to support advocates, judges, law students, researchers,
          and aspiring judicial officers. Our publications cover various areas of Pakistani law, including:
        </p>
        {list(areas)}
        <p className={para}>
          We also provide study materials for candidates preparing for Civil Judge,
          Judicial Magistrate, and other judicial examinations.
        </p>
      </section>

      <section className="mt-14 md:mt-20">
        <SectionHead no="02" kicker="Our Law Journals" side="Law Reports"
          title={<>Our law <em className="italic text-[var(--burg)]">journals</em></>} />
        <ol className="border-t-2 border-[var(--ink)]">
          {journals.map((j, i) => (
            <li key={j} className="grid grid-cols-[52px_minmax(0,1fr)] items-center gap-3 border-b border-[var(--rule)] px-2 py-4 md:grid-cols-[72px_minmax(0,1fr)] md:px-4">
              <span className="font-display text-[24px] font-semibold leading-none text-[var(--brass)]">
                {String(i + 1).padStart(2, "0")}
              </span>
              <span className="font-display min-w-0 break-words text-[21px] font-semibold leading-[1.15] md:text-[26px]">{j}</span>
            </li>
          ))}
        </ol>
        <p className={para}>
          Each Law Journal is designed to make legal research easier and help readers stay
          updated with important judicial decisions.
        </p>
      </section>

      <div className="mt-14 grid gap-10 md:mt-20 lg:grid-cols-2 lg:gap-14">
        <section>
          <SectionHead no="03" kicker="Our Commitment" side="Accuracy"
            title={<>Our <em className="italic text-[var(--burg)]">commitment</em></>} />
          <p className={para}>
            We understand how important accurate legal information is. That&rsquo;s why we focus
            on reliable case reporting, proper citations, clear case summaries, and quality
            legal publications.
          </p>
          <p className={para}>
            Our aim is to provide legal professionals with resources they can trust in their
            daily practice, research, and studies.
          </p>
          <h3 className="font-display mt-10 text-[26px] font-semibold">Moving Towards Digital Legal Research</h3>
          <p className={para}>
            As technology continues to change the legal profession, we are also moving towards
            modern digital solutions. Our online research facilities aim to make legal
            information easier to access, helping users find relevant judgments and legal
            references without relying only on printed books.
          </p>
        </section>
        <section>
          <SectionHead no="04" kicker="Who We Serve" side="Readers"
            title={<>Who we <em className="italic text-[var(--burg)]">serve</em></>} />
          <p className={para}>Our resources are designed for:</p>
          {list(serve)}
          <h3 className="font-display mt-10 text-[26px] font-semibold">Why Choose KLR Law Publications?</h3>
          {list(why)}
        </section>
      </div>

      <div className="mt-14 grid gap-px border border-[var(--rule)] bg-[var(--rule)] md:mt-20 md:grid-cols-2">
        <section className="bg-[var(--paper2)] px-6 py-8 md:px-10">
          <p className="label text-[var(--brass)]">Our Mission</p>
          <p className="font-display mt-4 text-[24px] font-medium leading-[1.35] md:text-[28px]">
            To make legal knowledge accessible, support quality legal research, and contribute
            to the professional growth of Pakistan&rsquo;s legal community.
          </p>
        </section>
        <section className="bg-[var(--paper2)] px-6 py-8 md:px-10">
          <p className="label text-[var(--brass)]">Our Vision</p>
          <p className="font-display mt-4 text-[24px] font-medium leading-[1.35] md:text-[28px]">
            To become a trusted and modern legal publishing and research platform in Pakistan,
            combining years of publishing experience with accessible digital solutions.
          </p>
        </section>
      </div>

      <section className="mt-14 text-center md:mt-20">
        <p className="label text-[var(--burg)]">Looking Ahead</p>
        <p className="mx-auto mt-5 max-w-[68ch] leading-[1.85] text-[var(--ink2)]">
          Since 1982, our focus has remained on serving the legal community with quality
          publications and reliable legal information. We will continue to improve our
          resources, embrace new technology, and make legal research more accessible for everyone.
        </p>
        <p className="font-display mx-auto mt-8 max-w-[40ch] text-[28px] font-semibold leading-[1.25] md:text-[36px]">
          KLR Law Publications — Your Trusted Partner in
          <em className="italic text-[var(--burg)]"> Legal Knowledge and Research.</em>
        </p>
        <p className="mx-auto mt-5 max-w-[62ch] leading-[1.85] text-[var(--ink2)]">
          Explore our publications and legal research resources. Whether you are an advocate,
          judge, student, or researcher, we are here to support your legal journey.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <button type="button" className="btn solid" onClick={() => shop.go("catalogue")}>
            Browse the Catalogue <ArrowRight size={15} />
          </button>
          <button type="button" className="btn" onClick={() => shop.go("home")}>Back to Home</button>
        </div>
      </section>
    </main>
  );
}

function BookGrid({ books }: { books: Book[] }) {
  const shop = useShop();
  return (
    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
      {books.map((b) => (
        <BookCard key={b.id} book={b} wished={shop.wishlist.includes(b.id)}
          onOpen={() => shop.openBook(b.id)}
          onAdd={() => shop.addToCart(b)}
          onWish={() => shop.toggleWish(b)} />
      ))}
    </div>
  );
}

function filterBooks(shop: ShopCtx): Book[] {
  const q = shop.search.trim().toLowerCase();
  let books = shop.data.books.filter((b) =>
    (shop.categoryId === 0 || b.categoryId === shop.categoryId) &&
    (shop.availability === "all" ||
      (shop.availability === "in" && (b.unlimited || b.stock > 0)) ||
      (shop.availability === "out" && !b.unlimited && b.stock <= 0)) &&
    (shop.maxPrice <= 0 || b.price <= shop.maxPrice) &&
    (!q || `${b.title} ${b.author} ${b.categoryName}`.toLowerCase().includes(q)));
  books = [...books];
  if (shop.sort === "price-low") books.sort((a, b) => a.price - b.price);
  else if (shop.sort === "price-high") books.sort((a, b) => b.price - a.price);
  else if (shop.sort === "title") books.sort((a, b) => a.title.localeCompare(b.title));
  else books.sort((a, b) => b.id - a.id);
  return books;
}

function FilterPanel({ onDone }: { onDone?: () => void }) {
  const shop = useShop();
  const priceCeiling = shop.data.books.reduce((m, b) => Math.max(m, b.price), 0);
  const radioRow = (label: string, checked: boolean, action: () => void) => (
    <button key={label} type="button" role="radio" aria-checked={checked} onClick={action}
      className={`flex min-h-[44px] w-full items-center gap-2.5 px-1 py-2 text-left text-[14.5px] ${checked ? "font-bold text-[var(--burg)]" : "text-[var(--ink2)] hover:text-[var(--burg)]"}`}>
      <span aria-hidden="true" className={`grid h-[18px] w-[18px] shrink-0 place-items-center rounded-full border ${checked ? "border-[var(--burg)]" : "border-[var(--rule2)]"}`}>
        {checked && <span className="h-2 w-2 rounded-full bg-[var(--burg-solid)]" />}
      </span>
      <span className="min-w-0 break-words leading-snug">{label}</span>
    </button>
  );
  function clearAll() {
    shop.setSearch(""); shop.setCategoryId(0); shop.setAvailability("all");
    shop.setMaxPrice(0); shop.setSort("newest");
  }
  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <h4 className="font-display text-[26px] font-semibold">Filters</h4>
        <button type="button" className="label-sm min-h-[44px] px-1 text-[var(--burg)] underline underline-offset-4" onClick={clearAll}>
          Clear All
        </button>
      </div>
      <div className="sec-rule mt-2" />
      <h5 className="label mt-6 text-[var(--brass)]">Category</h5>
      <div role="radiogroup" aria-label="Filter by category" className="mt-2">
        {radioRow("All Books", shop.categoryId === 0, () => shop.setCategoryId(0))}
        {shop.data.categories.map((c) => (
          <div key={c.id}>
            {radioRow(c.name, shop.categoryId === c.id, () => shop.setCategoryId(c.id))}
          </div>
        ))}
      </div>
      <h5 className="label mt-6 text-[var(--brass)]">Availability</h5>
      <div role="radiogroup" aria-label="Filter by availability" className="mt-2">
        {radioRow("All", shop.availability === "all", () => shop.setAvailability("all"))}
        {radioRow("In Stock", shop.availability === "in", () => shop.setAvailability("in"))}
        {radioRow("Out of Stock", shop.availability === "out", () => shop.setAvailability("out"))}
      </div>
      {priceCeiling > 0 && (
        <>
          <h5 className="label mt-6 text-[var(--brass)]">Maximum Price</h5>
          <p className="mt-2 font-ui text-sm font-semibold" aria-live="polite">
            {shop.maxPrice > 0 ? `Up to ${rs(shop.maxPrice)}` : "Any price"}
          </p>
          <input type="range" min={0} max={priceCeiling} step={100}
            value={shop.maxPrice > 0 ? shop.maxPrice : priceCeiling}
            aria-label="Maximum price in rupees"
            className="mt-2 min-h-[44px] w-full accent-[var(--burg)]"
            onChange={(e) => {
              const v = Number(e.target.value);
              shop.setMaxPrice(v >= priceCeiling ? 0 : v);
            }} />
          <div className="flex justify-between text-xs text-[var(--ink2)]">
            <span>{rs(0)}</span><span>{rs(priceCeiling)}</span>
          </div>
        </>
      )}
      <h5 className="label mt-6 text-[var(--brass)]">Sort By</h5>
      <select id="filter-sort" aria-label="Sort books" className="field mt-2" value={shop.sort} onChange={(e) => shop.setSort(e.target.value)}>
        <option value="newest">Newest First</option>
        <option value="price-low">Price: Low to High</option>
        <option value="price-high">Price: High to Low</option>
        <option value="title">Title A–Z</option>
      </select>
      {onDone && (
        <button type="button" className="btn solid mt-7 w-full" onClick={onDone}>Show Books</button>
      )}
    </div>
  );
}

function CatalogueLayout() {
  const shop = useShop();
  const [filterOpen, setFilterOpen] = useState(false);
  useEffect(() => {
    function onKey(e: KeyboardEvent) { if (e.key === "Escape") setFilterOpen(false); }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);
  const activeFilters =
    (shop.categoryId !== 0 ? 1 : 0) + (shop.availability !== "all" ? 1 : 0) +
    (shop.maxPrice > 0 ? 1 : 0) + (shop.search.trim() ? 1 : 0);
  return (
    <div className="grid items-start gap-10 lg:grid-cols-[250px_minmax(0,1fr)]">
      <aside aria-label="Catalogue filters" className="hidden border border-[var(--rule)] bg-[var(--paper3)] p-5 lg:block">
        <FilterPanel />
      </aside>
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-3">
          <label className="store-search flex min-h-[48px] min-w-[min(220px,100%)] flex-1 items-center gap-2 border border-[var(--rule2)] bg-[var(--paper3)] px-3" htmlFor="catalogue-search">
            <Search size={17} className="shrink-0 text-[var(--burg)]" aria-hidden="true" />
            <input id="catalogue-search" type="search" value={shop.search} aria-label="Search the catalogue"
              placeholder="Search title or author…"
              className="min-w-0 flex-1 bg-transparent text-[16px] outline-none placeholder:italic placeholder:text-[var(--placeholder)]"
              onChange={(e) => shop.setSearch(e.target.value)} />
          </label>
          <button type="button" aria-label={`Open filters${activeFilters ? `, ${activeFilters} active` : ""}`}
            aria-expanded={filterOpen}
            className="btn small lg:hidden" onClick={() => setFilterOpen(true)}>
            <SlidersHorizontal size={15} /> Filters{activeFilters > 0 ? ` (${activeFilters})` : ""}
          </button>
        </div>
        <div className="mt-8"><CatalogueResults /></div>
      </div>
      {filterOpen && (
        <div className="fixed inset-0 z-[70] lg:hidden">
          <button type="button" aria-label="Close filters" className="absolute inset-0 bg-black/45"
            onClick={() => setFilterOpen(false)} />
          <aside aria-label="Catalogue filters" className="absolute inset-y-0 left-0 w-[86vw] max-w-[340px] overflow-y-auto bg-[var(--paper)] p-5 shadow-2xl pt-safe">
            <div className="flex items-center justify-between">
              <span className="label text-[var(--brass)]">Catalogue</span>
              <button type="button" aria-label="Close filters" className="grid min-h-[44px] min-w-[44px] place-items-center text-[var(--burg)]"
                onClick={() => setFilterOpen(false)}>
                <X size={22} />
              </button>
            </div>
            <FilterPanel onDone={() => setFilterOpen(false)} />
          </aside>
        </div>
      )}
    </div>
  );
}

function CatalogueResults() {
  const shop = useShop();
  const books = filterBooks(shop);
  if (shop.data.books.length === 0) return <EmptyCatalogue />;
  if (books.length === 0) {
    return (
      <div className="border border-[var(--rule)] bg-[var(--paper3)] px-6 py-14 text-center">
        <p className="font-display text-[27px] italic text-[var(--ink2)]">No book in the catalogue matches your search.</p>
        <button type="button" className="btn mt-6"
          onClick={() => { shop.setSearch(""); shop.setCategoryId(0); shop.setAvailability("all"); shop.setMaxPrice(0); }}>
          Clear Search &amp; Filters
        </button>
      </div>
    );
  }
  return <BookGrid books={books} />;
}

function CataloguePage() {
  const shop = useShop();
  const active = shop.data.categories.find((c) => c.id === shop.categoryId) ?? null;
  return (
    <main className="mx-auto w-full max-w-[1320px] px-4 py-10 md:px-8 md:py-14">
      <SectionHead no="02"
        kicker={active ? "Category" : "The Catalogue"}
        side={active ? "Books in this category" : "Index of Publications"}
        title={active
          ? <span className="break-words">{active.name}</span>
          : <>Books &amp; <em className="italic text-[var(--burg)]">publications</em></>} />
      {active && (
        <div className="-mt-4 mb-8 flex flex-wrap items-center gap-x-4 gap-y-2">
          {active.description && (
            <p className="min-w-0 max-w-[62ch] text-sm leading-relaxed text-[var(--ink2)]">{active.description}</p>
          )}
          <button type="button" aria-label="Show all books"
            className="label-sm flex min-h-[44px] shrink-0 items-center gap-1.5 border border-[var(--rule2)] bg-[var(--paper3)] px-3 text-[var(--burg)]"
            onClick={() => shop.setCategoryId(0)}>
            All Books <X size={14} aria-hidden="true" />
          </button>
        </div>
      )}
      <CatalogueLayout />
    </main>
  );
}

function Home() {
  const shop = useShop();
  const goToCategory = useGoCategory();
  const s = shop.data.settings;
  const hasOffer = s.heroOfferEnabled && Boolean(s.heroOfferTitle || s.heroOfferText || s.heroOfferImageUrl);
  const heroImage = (hasOffer && s.heroOfferImageUrl) || s.heroImageUrl || libraryImg;
  const [loadedHero, setLoadedHero] = useState<string | null>(null);
  const latest = shop.data.books.filter((b) => b.latest).slice(0, 4);
  const featured = shop.data.books.filter((b) => b.featured).slice(0, 4);
  const hasContact = !!(s.contactPhone || s.contactEmail || s.contactAddress);
  return (
    <main>
      <section className="publisher-hero" aria-labelledby="publisher-headline">
        <div className="publisher-hero-inner">
          <div className="publisher-hero-copy">
            <h1 id="publisher-headline" className="font-display"><AccentHeading text={s.heroHeading} accent="accessible." /></h1>
            <p>{s.heroText}</p>
            <div className="publisher-hero-actions">
              <button type="button" className="btn solid" onClick={() => shop.go("catalogue")}>
                Browse the Catalogue <ArrowRight size={17} aria-hidden="true" />
              </button>
              <a href="#categories" className="btn">Shop by Category</a>
            </div>
          </div>
          <figure className="publisher-hero-visual">
            <img key={heroImage} src={heroImage}
              data-reveal={loadedHero === heroImage}
              onLoad={() => setLoadedHero(heroImage)}
              alt={hasOffer && s.heroOfferImageUrl ? (s.heroOfferTitle || "KLR homepage offer") : s.heroImageUrl ? "KLR Law Publications collection" : "Leather-bound law volumes on wooden library shelves"}
              fetchPriority="high" />
            {hasOffer && (
              <figcaption className="hero-offer">
                {s.heroOfferTitle && <p className="font-display text-[clamp(24px,3vw,39px)] font-semibold leading-tight">{s.heroOfferTitle}</p>}
                {s.heroOfferText && <p className="mt-1 text-sm leading-relaxed">{s.heroOfferText}</p>}
                <button type="button" className="hero-offer-link mt-2 font-ui text-sm font-bold"
                  onClick={() => shop.go("catalogue")}>
                  Shop the offer <ArrowRight size={16} aria-hidden="true" />
                </button>
              </figcaption>
            )}
          </figure>
        </div>
      </section>

      {/* Publisher facts — one horizontal strip below the hero */}
      <div className="publisher-facts border-y border-[var(--rule)] bg-[var(--paper2)]">
        <dl className="mx-auto grid max-w-[1320px] grid-cols-2 gap-px bg-[var(--rule)] lg:grid-cols-4">
          {[
            ["Established", "1982"],
            ["Imprint", "Key Law Reports"],
            ["Field", "Civil & Criminal Law"],
            ["Production", "In-House Printing"],
          ].map(([dt, dd]) => (
            <div key={dt} className="bg-[var(--paper2)] px-4 py-4 md:px-8">
              <dt className="label-sm text-[var(--brass)]">{dt}</dt>
              <dd className="font-display mt-1 break-words text-[19px] font-semibold leading-tight sm:text-[20px]">{dd}</dd>
            </div>
          ))}
        </dl>
      </div>

      {/* Latest / Featured */}
      {latest.length > 0 && (
        <section className="mx-auto max-w-[1320px] px-4 py-6 md:px-8 md:py-10" aria-label="Latest books" data-motion="collection">
          <SectionHead no="03" kicker="Just Published" side="Latest Legal Publications"
            title={<>Latest <em className="italic text-[var(--burg)]">books</em></>} />
          <BookGrid books={latest} />
        </section>
      )}
      {featured.length > 0 && (
        <section className="mx-auto max-w-[1320px] px-4 py-6 md:px-8 md:py-10" aria-label="Featured books" data-motion="collection">
          <SectionHead no="04" kicker="From the Collection" side="Featured Titles"
            title={<>Featured <em className="italic text-[var(--burg)]">books</em></>} />
          <BookGrid books={featured} />
        </section>
      )}

      {/* Shop by category — catalogue index */}
      <section id="categories" className="mx-auto max-w-[1320px] px-4 pb-12 pt-10 md:px-8 md:pb-20 md:pt-14">
        <SectionHead no="02" kicker="Shop by Category" side="Publication Areas"
          title={<>Publication <em className="italic text-[var(--burg)]">areas</em></>} />
        <ul className="publication-index" data-motion="categories">
          {shop.data.categories.map((c) => (
            <li key={c.id} className="publication-index-item">
              <button type="button"
                aria-label={`${c.name} category`}
                className="publication-index-link"
                onClick={() => goToCategory(c.id)}>
                <span className="min-w-0">
                  <span className="font-display block break-words text-[22px] font-semibold leading-[1.15] md:text-[28px]">{c.name}</span>
                  {c.description && <span className="mt-1 block max-w-[62ch] text-sm leading-relaxed text-[var(--ink2)]">{c.description}</span>}
                </span>
                <span aria-hidden="true" className="grid h-10 w-10 place-items-center border border-[var(--rule2)] text-[var(--burg)]">
                  <ArrowRight size={19} />
                </span>
              </button>
            </li>
          ))}
        </ul>
      </section>

      {/* Full catalogue on home */}
      <section className="mx-auto max-w-[1320px] px-4 py-12 md:px-8 md:py-20" aria-label="Full catalogue">
        <SectionHead no="05" kicker="The Catalogue" side="All Books"
          title={<>Browse <em className="italic text-[var(--burg)]">all books</em></>} />
        <CatalogueLayout />
      </section>

      {/* Heritage */}
      <section aria-label="About KLR Law Publications" className="border-y border-[var(--rule)] bg-[var(--paper2)]">
        <div className="mx-auto grid max-w-[1320px] items-center gap-12 px-4 py-14 md:px-8 md:py-24 lg:grid-cols-[.9fr_1.1fr] lg:gap-24">
          <div className="flex flex-col items-center gap-6 text-center">
            <Seal size={300} />
            <p className="font-display text-[22px] italic text-[var(--ink2)]">“Supporting legal professionals<br />since 1982.”</p>
          </div>
          <div>
            <p className="label text-[var(--burg)]">About KLR</p>
            <h3 className="font-display mt-4 text-[38px] font-medium leading-[1.1] md:text-[58px]"><AccentHeading text={s.heritageHeading} accent="since 1982." /></h3>
            <p className="dropcap mt-6 max-w-[62ch] leading-[1.85] text-[var(--ink2)]">{s.heritageText}</p>
            <p className="mt-4 max-w-[60ch] text-sm leading-relaxed text-[var(--ink2)]">
              Our publications cover civil, criminal, constitutional, company, tax, Shariat, labour,
              service, revenue and administrative law. We’re working to make judgments and legal
              references easier to find through digital research tools.
            </p>
            <details className="mt-6 border-y border-[var(--rule2)]">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 py-3 font-ui text-sm font-semibold text-[var(--burg)]">
                Our law journals <ChevronDown size={17} aria-hidden="true" />
              </summary>
              <ul className="grid list-disc gap-x-7 gap-y-2 pb-4 pl-5 text-sm leading-relaxed text-[var(--ink2)] sm:grid-cols-2">
                {[
                  "Key Law Reports (KLR)", "West Civil Law Reports (CLR)",
                  "Pakistan Current Criminal Rulings (PCr.R)", "Peshawar Law Reports (PLR)",
                  "Pakistan Supreme Court Cases (PSC)", "Pakistan Supreme Court Cases (Criminal)",
                  "Pakistan Company & Tax Law Reports (PCTLR)", "Shariat Law Reports (SLR)",
                  "Law Notes (LN)", "Sindh Law Journal (SLJ)",
                ].map((journal) => <li key={journal}>{journal}</li>)}
              </ul>
            </details>
          </div>
        </div>
      </section>

      {/* Environment */}
      <section className="mx-auto max-w-[1320px] px-4 py-14 md:px-8 md:py-24">
        <SectionHead no="07" kicker="The House at Work" side="Team & Operations"
          title={<AccentHeading text={s.environmentHeading} accent="legal environment" />} />
        <div className="grid items-start gap-12 lg:grid-cols-[1.25fr_.75fr] lg:gap-16">
          <figure className="mx-3 lg:mx-0">
            <div className="plate-frame">
              <img src={readingRoomImg} alt="A grand reading room with long wooden tables, brass lamps and walls of law books"
                className="h-[340px] w-full object-cover md:h-[520px]" loading="lazy" />
            </div>
            <figcaption className="flex justify-between gap-4 pt-4">
              <span className="label-sm text-[var(--ink2)]"><strong className="text-[var(--burg)]">Plate II</strong> — The Reading Room</span>
              <span className="label-sm text-[var(--ink2)]">Legal Environment</span>
            </figcaption>
          </figure>
          <div>
            <p className="max-w-[56ch] leading-[1.85] text-[var(--ink2)]">{s.environmentText}</p>
            <div className="mt-8 border-t-2 border-[var(--ink)]">
              {[
                ["I.", "Professional Team & Operations", "A professional team carries each publication from manuscript to finished volume, keeping operations orderly and dependable."],
                ["II.", "Professional Legal Environment", "Work conducted in a professional legal environment, shaped by the standards of the courts and chambers the books serve."],
                ["III.", "Supporting Legal Professionals", "Publications prepared to support legal professionals in practice, in study, and in preparation for judicial examinations."],
              ].map(([rn, h, p]) => (
                <article key={rn} className="grid grid-cols-[52px_1fr] gap-4 border-b border-[var(--rule)] py-6">
                  <span className="font-display text-[24px] font-semibold text-[var(--brass)]">{rn}</span>
                  <div>
                    <h4 className="font-display text-[27px] font-semibold leading-tight">{h}</h4>
                    <p className="mt-1.5 text-[15px] leading-relaxed text-[var(--ink2)]">{p}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Collection band */}
      <section aria-label="Extensive collection of law books" className="relative">
        <img src={volumesImg} alt="A stack of antique leather-bound volumes with gilt spines before wooden bookshelves"
          className="h-[360px] w-full object-cover md:h-[560px]" loading="lazy" />
        <div className="border-t-4 border-[var(--burg)] bg-[var(--paper3)] p-7 md:absolute md:bottom-14 md:left-16 md:max-w-[520px] md:border md:border-[var(--rule2)] md:border-t-4 md:border-t-[var(--burg)] md:p-10">
          <p className="label text-[var(--burg)]">The Collection</p>
          <h3 className="font-display mt-3 text-[32px] font-medium leading-[1.12] md:text-[44px]">
            An extensive collection of <em className="italic text-[var(--burg)]">law books</em>
          </h3>
          <p className="mt-3 text-[15px] leading-relaxed text-[var(--ink2)]">
            Civil and criminal law, law reports and journals, and comprehensive legal resources — gathered under one publishing house since 1982.
          </p>
          <button type="button" className="btn mt-6" onClick={() => shop.go("catalogue")}>Browse the Collection</button>
        </div>
      </section>

      {/* Printing */}
      <section className="mx-auto max-w-[1320px] px-4 py-14 md:px-8 md:py-24">
        <SectionHead no="08" kicker="Production" side="Quality · Precision · Production"
          title={<AccentHeading text={s.printingHeading} accent="& manufacturing" />} />
        <div className="grid items-center gap-12 lg:grid-cols-[.85fr_1.15fr] lg:gap-16">
          <div>
            <p className="max-w-[54ch] leading-[1.85] text-[var(--ink2)]">{s.printingText}</p>
            <div className="mt-8 border-t border-[var(--rule)]">
              {[
                ["01", "Quality", "volumes produced to a professional standard."],
                ["02", "Precision", "care in every stage of the printed page."],
                ["03", "Production", "printing and manufacturing under one roof."],
              ].map(([n, strong, rest]) => (
                <div key={n} className="grid grid-cols-[64px_1fr] items-baseline gap-4 border-b border-[var(--rule)] py-4">
                  <span className="font-display text-[22px] font-semibold text-[var(--brass)]">{n}</span>
                  <p><strong className="font-display text-[25px] font-semibold">{strong}</strong>{" "}
                    <span className="text-[14.5px] text-[var(--ink2)]">— {rest}</span></p>
                </div>
              ))}
            </div>
          </div>
          <figure className="mx-3 lg:mx-0">
            <div className="plate-frame">
              <img src={s.printingImageUrl ?? pressImg} alt="A large professional offset printing press in a bright production hall"
                className="h-[300px] w-full object-cover md:h-[460px]" loading="lazy" />
            </div>
            <figcaption className="flex justify-between gap-4 pt-4">
              <span className="label-sm text-[var(--ink2)]"><strong className="text-[var(--burg)]">Plate III</strong> — The Press</span>
              <span className="label-sm text-[var(--ink2)]">In-House Production</span>
            </figcaption>
          </figure>
        </div>
        <figure className="mx-3 mt-14 lg:mx-0">
          <div className="plate-frame">
            <img src={lawReportsImg} alt="Leather-bound law reports with gilt lettering standing on a wooden shelf in warm light"
              className="h-[280px] w-full object-cover md:h-[430px]" loading="lazy" />
          </div>
          <figcaption className="flex justify-between gap-4 pt-4">
            <span className="label-sm text-[var(--ink2)]"><strong className="text-[var(--burg)]">Plate IV</strong> — Law Reports &amp; Journals</span>
            <span className="label-sm text-[var(--ink2)]">Key Law Reports</span>
          </figcaption>
        </figure>
      </section>

      {/* Contact */}
      <section className="bg-[var(--burg2)] text-[#f0e4cb]">
        <div className="mx-auto grid max-w-[1320px] gap-12 px-4 py-14 md:px-8 md:py-24 lg:grid-cols-[1.1fr_.9fr] lg:gap-24">
          <div>
            <p className="label" style={{ color: "#d9b96a" }}>No. 09 — Correspondence</p>
            <h3 className="font-display mt-4 text-[42px] font-medium leading-[1.08] text-[#fbf4e2] md:text-[64px]">
              Enquiries &amp; <em className="italic" style={{ color: "#d9b96a" }}>orders</em>
            </h3>
            <div className="mt-8 border-t pt-6" style={{ borderColor: "#7a4a3a" }}>
              <p className="font-display text-[36px] font-semibold text-[#fbf4e2]">{s.storeName}</p>
              <p className="label-sm mt-1" style={{ color: "#cdb287" }}>Key Law Reports · Established 1982</p>
              {hasContact ? (
                <div className="mt-6 space-y-3 text-[15px]">
                  {s.contactPhone && <p className="flex items-center gap-3"><Phone size={16} style={{ color: "#d9b96a" }} /><a className="underline-offset-4 hover:underline" href={`tel:${s.contactPhone.replace(/\s/g, "")}`}>{s.contactPhone}</a></p>}
                  {s.contactEmail && <p className="flex items-center gap-3"><Mail size={16} style={{ color: "#d9b96a" }} /><a className="underline-offset-4 hover:underline" href={`mailto:${s.contactEmail}`}>{s.contactEmail}</a></p>}
                  {s.contactAddress && <p className="flex items-start gap-3"><MapPin size={16} className="mt-1 shrink-0" style={{ color: "#d9b96a" }} />{s.contactAddress}</p>}
                </div>
              ) : (
                <div className="mt-6 max-w-[520px] border border-t-[3px] p-6" style={{ borderColor: "#7a4a3a", borderTopColor: "#b08d3e" }}>
                  <span className="label-sm block" style={{ color: "#d9b96a" }}>Contact</span>
                  <p className="font-display mt-2 text-[28px] font-semibold leading-tight text-[#fbf4e2]">Contact details coming soon</p>
                </div>
              )}
            </div>
            <p className="mt-7 max-w-[50ch] text-[15px] leading-relaxed" style={{ color: "#e2d0ac" }}>
              For the latest legal publications, law reports and journals, or judicial examination preparation material, browse the catalogue and order online with Cash on Delivery.
            </p>
          </div>
          <div className="border-t-4 border-[var(--brass2)] bg-[var(--paper3)] p-7 text-[var(--ink)] md:p-10">
            <h4 className="font-display text-[30px] font-semibold">Order from the catalogue</h4>
            <p className="mt-2 text-sm leading-relaxed text-[var(--ink2)]">
              Create an account, add books to your cart, and place your order. Pay with Cash on Delivery when your books arrive, and track your order from your account.
            </p>
            <div className="mt-6 flex flex-col gap-3">
              <button type="button" className="btn solid w-full" onClick={() => shop.go("catalogue")}>Browse Publications</button>
              <button type="button" className="btn w-full"
                onClick={() => { if (shop.customer) { shop.setAccountTab("orders"); shop.go("account"); } else shop.go("auth"); }}>
                {shop.customer ? "My Orders" : "Create an Account"}
              </button>
            </div>
            <dl className="mt-7 border-t border-[var(--rule)]">
              {[
                ["Payment", "Cash on Delivery"],
                ["Catalogue", "Civil & Criminal Law"],
                ["Since", "1982"],
              ].map(([dt, dd]) => (
                <div key={dt} className="flex items-baseline justify-between gap-6 border-b border-[var(--rule)] py-3">
                  <dt className="label-sm text-[var(--brass)]">{dt}</dt>
                  <dd className="font-display text-right text-[19px] font-semibold">{dd}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>
    </main>
  );
}

function BookDetail() {
  const shop = useShop();
  const book = shop.selectedBook;
  const [qty, setQty] = useState(1);
  useEffect(() => { setQty(1); }, [book?.id]);
  if (!book) {
    return (
      <main className="mx-auto max-w-[720px] px-4 py-20 text-center">
        <h2 className="font-display text-[36px] font-semibold">This book is not available</h2>
        <p className="mt-3 text-[var(--ink2)]">It may have been removed from the catalogue.</p>
        <button type="button" className="btn solid mt-6" onClick={() => shop.go("catalogue")}>Back to Catalogue</button>
      </main>
    );
  }
  const out = !book.unlimited && book.stock <= 0;
  const wished = shop.wishlist.includes(book.id);
  const related = shop.data.books.filter((b) => b.id !== book.id && b.categoryId === book.categoryId).slice(0, 4);
  return (
    <main className="mx-auto w-full max-w-[1080px] px-4 py-4 md:px-8 md:py-7">
      <button type="button" className="label-sm flex min-h-[40px] items-center gap-2 text-[var(--burg)]" onClick={() => shop.go("catalogue")}>
        <ArrowLeft size={15} /> Back to Catalogue
      </button>
      {/* Medium order view: clear cover beside title/price/quantity —
          balanced, neither the original huge picture nor too small. */}
      <div className="mt-2 grid items-start gap-5 sm:grid-cols-[250px_minmax(0,1fr)] sm:gap-7 lg:grid-cols-[320px_minmax(0,1fr)] lg:gap-10">
        <figure className="mx-auto w-[200px] max-w-full sm:mx-0 sm:w-auto">
          <div className="border border-[var(--rule2)] bg-[var(--paper3)] p-1.5 sm:p-2">
            <div className="aspect-[3/4] w-full overflow-hidden"><BookCover book={book} large /></div>
          </div>
          <figcaption className="hidden justify-between gap-3 pt-2 sm:flex">
            <span className="label-sm text-[var(--ink2)]"><strong className="text-[var(--burg)]">Key Law Reports</strong></span>
            <span className="label-sm text-[var(--ink2)]">Est. 1982</span>
          </figcaption>
        </figure>
        <div className="min-w-0">
          <p className="label-sm break-words text-[var(--brass)]">{book.categoryName}</p>
          <h2 className="font-display mt-1.5 break-words text-[28px] font-semibold leading-[1.12] sm:text-[34px] lg:text-[40px]">{book.title}</h2>
          {book.author && <p className="mt-1.5 text-[14px] italic text-[var(--ink2)] sm:text-[15px]">by {book.author}</p>}
          <p className="mt-3 flex flex-wrap items-baseline gap-x-3 sm:mt-4">
            <span className="font-display text-[29px] font-bold leading-none text-[var(--burg)] sm:text-[36px]">{rs(book.price)}</span>
            {book.compareAtPrice != null && book.compareAtPrice > book.price && (
              <span className="text-[14px] text-[var(--ink2)] line-through">{rs(book.compareAtPrice)}</span>
            )}
          </p>
          <p className={`label-sm mt-2 ${out ? "text-[var(--burg)]" : "text-[var(--brass)]"}`}>{stockLabel(book)}</p>
          <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2">
            <span className="label-sm text-[var(--ink2)]">Quantity</span>
            <QtySelector qty={qty} max={Math.max(1, maxQty(book))} onChange={setQty} label={book.title} />
            {!book.unlimited && !out && <span className="text-[13px] italic text-[var(--ink2)]">{book.stock} in stock</span>}
          </div>
          <div className="mt-4 hidden flex-wrap gap-2.5 sm:flex">
            <button type="button" className="btn solid small" disabled={out}
              aria-label={out ? `${book.title} is out of stock` : `Add ${qty} of ${book.title} to cart`}
              onClick={() => shop.addToCart(book, qty)}>
              <ShoppingBag size={15} /> {out ? "Out of Stock" : "Add to Cart"}
            </button>
            <button type="button" className="btn brass small" disabled={out}
              aria-label={out ? `${book.title} is out of stock` : `Buy ${book.title} now`}
              onClick={() => shop.startBuyNow(book, qty)}>
              Buy Now
            </button>
            <button type="button" className="btn small" aria-pressed={wished}
              aria-label={wished ? `Remove ${book.title} from wishlist` : `Add ${book.title} to wishlist`}
              onClick={() => shop.toggleWish(book)}>
              <Heart size={15} fill={wished ? "currentColor" : "none"} /> {wished ? "Saved" : "Wishlist"}
            </button>
          </div>
        </div>
      </div>
      {/* Phone order bar: Add / Buy / Wishlist right under the compact
          header, always within easy reach. */}
      <div className="mt-4 grid grid-cols-[1fr_1fr_auto] gap-2 sm:hidden">
        <button type="button" className="btn solid small px-2" disabled={out}
          aria-label={out ? `${book.title} is out of stock` : `Add ${qty} of ${book.title} to cart`}
          onClick={() => shop.addToCart(book, qty)}>
          <ShoppingBag size={15} /> {out ? "Out of Stock" : "Add to Cart"}
        </button>
        <button type="button" className="btn brass small px-2" disabled={out}
          aria-label={out ? `${book.title} is out of stock` : `Buy ${book.title} now`}
          onClick={() => shop.startBuyNow(book, qty)}>
          Buy Now
        </button>
        <button type="button" className="btn small px-3" aria-pressed={wished}
          aria-label={wished ? `Remove ${book.title} from wishlist` : `Add ${book.title} to wishlist`}
          onClick={() => shop.toggleWish(book)}>
          <Heart size={16} fill={wished ? "currentColor" : "none"} />
        </button>
      </div>
      <div className="mt-6 grid items-start gap-6 border-t border-[var(--rule)] pt-5 md:grid-cols-[minmax(0,1fr)_300px] md:gap-10">
        <div>
          <h3 className="label text-[var(--brass)]">About this book</h3>
          {book.description
            ? <p className="mt-2.5 max-w-[62ch] text-[15px] leading-[1.7] text-[var(--ink2)]">{book.description}</p>
            : <p className="mt-2.5 text-[15px] italic text-[var(--ink2)]">Published by KLR Law Publications, {book.categoryName}.</p>}
        </div>
        <dl>
          {[
            ["Category", book.categoryName],
            ["Publisher", "KLR Law Publications"],
            ["Payment", "Cash on Delivery"],
            ["Availability", stockLabel(book)],
          ].map(([dt, dd]) => (
            <div key={dt} className="flex items-baseline justify-between gap-5 border-b border-[var(--rule)] py-2 first:border-t">
              <dt className="label-sm shrink-0 text-[var(--brass)]">{dt}</dt>
              <dd className="font-display min-w-0 break-words text-right text-[16.5px] font-semibold leading-tight">{dd}</dd>
            </div>
          ))}
        </dl>
      </div>
      {related.length > 0 && (
        <section className="mt-12" aria-label="More in this category">
          <SectionHead no="—" kicker={book.categoryName} title={<>More in this <em className="italic text-[var(--burg)]">category</em></>} />
          <BookGrid books={related} />
        </section>
      )}
    </main>
  );
}

function cartLines(shop: ShopCtx, items: CartItem[]) {
  return items
    .map((i) => ({ item: i, book: shop.data.books.find((b) => b.id === i.bookId) ?? null }))
    .filter((l): l is { item: CartItem; book: Book } => l.book !== null);
}
function deliveryFor(shop: ShopCtx, subtotal: number): number {
  const s = shop.data.settings;
  return s.freeDeliveryThreshold > 0 && subtotal >= s.freeDeliveryThreshold ? 0 : s.deliveryCharge;
}

function CartPage() {
  const shop = useShop();
  const lines = cartLines(shop, shop.cart);
  const subtotal = lines.reduce((sum, l) => sum + l.book.price * l.item.qty, 0);
  const delivery = deliveryFor(shop, subtotal);
  return (
    <main className="mx-auto w-full max-w-[1100px] px-4 py-7 md:px-8 md:py-10">
      <SectionHead no="—" kicker="Your Order" title={<>Shopping <em className="italic text-[var(--burg)]">cart</em></>} />
      {lines.length === 0 ? (
        <div className="border border-[var(--rule)] bg-[var(--paper3)] px-6 py-16 text-center">
          <ShoppingBag size={40} className="mx-auto text-[var(--brass)]" aria-hidden="true" />
          <h3 className="font-display mt-4 text-[32px] font-semibold">Your cart is empty</h3>
          <p className="mt-2 text-[var(--ink2)]">Browse the catalogue and add the books you need.</p>
          <button type="button" className="btn solid mt-6" onClick={() => shop.go("catalogue")}>Browse the Catalogue</button>
        </div>
      ) : (
        <div className="grid items-start gap-7 lg:grid-cols-[1.4fr_.8fr]">
          <ul className="divide-y divide-[var(--rule)] border-y border-[var(--rule)]">
            {lines.map(({ item, book }) => {
              const over = !book.unlimited && item.qty > book.stock;
              return (
                <li key={book.id} className="flex gap-3.5 py-3.5">
                  <button type="button" onClick={() => shop.openBook(book.id)} aria-label={`View ${book.title}`}
                    className="h-[84px] w-[63px] shrink-0 overflow-hidden border border-[var(--rule)] p-0">
                    <BookCover book={book} compact />
                  </button>
                  <div className="min-w-0 flex-1">
                    <p className="label-sm text-[var(--brass)]">{book.categoryName}</p>
                    <button type="button" onClick={() => shop.openBook(book.id)} className="text-left">
                      <h4 className="font-display break-words text-[20px] font-semibold leading-tight">{book.title}</h4>
                    </button>
                    {book.author && <p className="text-sm italic text-[var(--ink2)]">{book.author}</p>}
                    <p className="label-sm mt-1.5 text-[var(--brass)]">{stockLabel(book)}</p>
                    {over && <p role="alert" className="mt-1 text-sm font-semibold text-[var(--burg)]">
                      Only {book.stock} in stock — please reduce the quantity before checkout.
                    </p>}
                    <div className="mt-2 flex flex-wrap items-center gap-3">
                      <QtySelector qty={item.qty} max={Math.max(1, maxQty(book))}
                        onChange={(q) => shop.setCartQty(book, q)} label={book.title} />
                      <button type="button" aria-label={`Remove ${book.title} from cart`}
                        className="label-sm flex min-h-[44px] items-center gap-1.5 text-[var(--burg)]"
                        onClick={() => { shop.removeFromCart(book.id); shop.notify(`"${book.title}" removed from cart.`); }}>
                        <Trash2 size={15} /> Remove
                      </button>
                    </div>
                  </div>
                  <p className="shrink-0 text-right">
                    <span className="font-display block text-[20px] font-bold text-[var(--burg)]">{rs(book.price * item.qty)}</span>
                    <span className="text-xs text-[var(--ink2)]">{rs(book.price)} each</span>
                  </p>
                </li>
              );
            })}
          </ul>
          <aside className="store-order-summary border border-[var(--rule2)] bg-[var(--paper3)] p-5" aria-label="Order summary">
            <h4 className="font-display text-[24px] font-semibold">Order Summary</h4>
            <dl className="mt-4 space-y-2.5 text-[15px]">
              <div className="flex justify-between"><dt>Subtotal</dt><dd className="font-ui font-semibold">{rs(subtotal)}</dd></div>
              <div className="flex justify-between"><dt>Delivery</dt><dd className="font-ui font-semibold">{delivery === 0 ? "Free" : rs(delivery)}</dd></div>
              <div className="flex justify-between border-t border-[var(--rule)] pt-3 text-[17px] font-bold">
                <dt>Total</dt><dd className="font-ui">{rs(subtotal + delivery)}</dd>
              </div>
            </dl>
            <button type="button" className="btn solid mt-6 w-full" onClick={shop.startCartCheckout}>
              Proceed to Checkout
            </button>
            <button type="button" className="btn mt-3 w-full" onClick={() => shop.go("catalogue")}>Continue Shopping</button>
            <p className="mt-4 text-center text-xs italic text-[var(--ink2)]">Cash on Delivery available at checkout.</p>
          </aside>
        </div>
      )}
    </main>
  );
}

function WishlistPage() {
  const shop = useShop();
  const books = shop.data.books.filter((b) => shop.wishlist.includes(b.id));
  return (
    <main className="mx-auto w-full max-w-[1320px] px-4 py-10 md:px-8 md:py-14">
      <SectionHead no="—" kicker="Saved Books" title={<>Your <em className="italic text-[var(--burg)]">wishlist</em></>} />
      {books.length === 0 ? (
        <div className="border border-[var(--rule)] bg-[var(--paper3)] px-6 py-16 text-center">
          <Heart size={40} className="mx-auto text-[var(--brass)]" aria-hidden="true" />
          <h3 className="font-display mt-4 text-[32px] font-semibold">Your wishlist is empty</h3>
          <p className="mt-2 text-[var(--ink2)]">Save books with the heart button and find them here.</p>
          <button type="button" className="btn solid mt-6" onClick={() => shop.go("catalogue")}>Browse the Catalogue</button>
        </div>
      ) : <BookGrid books={books} />}
    </main>
  );
}

function AuthPage({ initialMode }: { initialMode: "signin" | "create" }) {
  const shop = useShop();
  const [mode, setMode] = useState(initialMode);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const mutation = useMutation({
    mutationFn: async () => mode === "create"
      ? await api.register({ name, email, phone, password })
      : await api.login({ email, password }),
    onSuccess: (res) => {
      shop.onAuth(res.token);
      setError("");
      shop.notify(mode === "create" ? "Your account is created. Welcome to KLR Law Publications." : `Welcome back, ${res.customer.name}.`, mode === "signin" ? "login" : undefined);
      if (shop.buyNow || shop.cart.length > 0) shop.go("checkout");
      else { shop.setAccountTab("account"); shop.go("account"); }
    },
    onError: (e) => setError(errMsg(e)),
  });
  return (
    <main className="mx-auto w-full max-w-[560px] px-4 py-12 md:py-16">
      <p className="label text-center text-[var(--brass)]">KLR Law Publications · Est. 1982</p>
      <h2 className="font-display mt-3 text-center text-[42px] font-semibold leading-tight">
        {mode === "create" ? "Create an Account" : "Sign In"}
      </h2>
      <div className="sec-rule mx-auto mt-6 max-w-[220px]" />
      <form className="mt-8 border border-[var(--rule2)] bg-[var(--paper3)] p-6 md:p-8"
        onSubmit={(e) => { e.preventDefault(); mutation.mutate(); }}>
        <div className="grid grid-cols-2 border border-[var(--rule2)]" role="group" aria-label="Account options">
          <button type="button" aria-pressed={mode === "signin"} onClick={() => { setMode("signin"); setError(""); }}
            className={`min-h-[48px] font-ui text-[12px] font-bold uppercase tracking-[.16em] ${mode === "signin" ? "bg-[var(--burg-solid)] text-[#fbf7ee]" : "text-[var(--ink2)]"}`}>
            Sign In
          </button>
          <button type="button" aria-pressed={mode === "create"} onClick={() => { setMode("create"); setError(""); }}
            className={`min-h-[48px] font-ui text-[12px] font-bold uppercase tracking-[.16em] ${mode === "create" ? "bg-[var(--burg-solid)] text-[#fbf7ee]" : "text-[var(--ink2)]"}`}>
            Create an Account
          </button>
        </div>
        {mode === "create" && (
          <>
            <label className="field-label" htmlFor="auth-name">Full Name *</label>
            <input name="name" id="auth-name" className="field" autoComplete="name" value={name}
              onChange={(e) => setName(e.target.value)} placeholder="Your full name" />
            <label className="field-label" htmlFor="auth-phone">Phone</label>
            <input name="phone" id="auth-phone" className="field" type="tel" autoComplete="tel" value={phone}
              onChange={(e) => setPhone(e.target.value)} placeholder="Your phone number" />
          </>
        )}
        <label className="field-label" htmlFor="auth-email">Email *</label>
        <input name="email" id="auth-email" className="field" type="email" autoComplete="email" value={email}
          onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
        <label className="field-label" htmlFor="auth-password">Password *</label>
        <input name="password" id="auth-password" className="field" type="password"
          autoComplete={mode === "create" ? "new-password" : "current-password"} value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder={mode === "create" ? "At least 6 characters" : "Your password"} />
        {error && <p role="alert" className="mt-4 border border-[var(--burg)] bg-[var(--error-bg)] px-4 py-3 text-sm text-[var(--burg)]">{error}</p>}
        <button type="submit" className="btn solid mt-6 w-full" disabled={mutation.isPending}>
          {mutation.isPending ? "Please wait…" : mode === "create" ? "Create an Account" : "Sign In"}
        </button>
        <p className="mt-4 text-center text-sm text-[var(--ink2)]">
          {mode === "create" ? "Already have an account? " : "New to KLR Law Publications? "}
          <button type="button" className="min-h-[40px] font-ui font-bold text-[var(--burg)] underline underline-offset-4"
            onClick={() => { setMode(mode === "create" ? "signin" : "create"); setError(""); }}>
            {mode === "create" ? "Sign In" : "Create an Account"}
          </button>
        </p>
      </form>
    </main>
  );
}

function CheckoutPage() {
  const shop = useShop();
  const s = shop.data.settings;
  const items = shop.buyNow ? [shop.buyNow] : shop.cart;
  const lines = cartLines(shop, items);
  const subtotal = lines.reduce((sum, l) => sum + l.book.price * l.item.qty, 0);
  const delivery = deliveryFor(shop, subtotal);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [area, setArea] = useState("");
  const [deliveryLocation, setDeliveryLocation] = useState("");
  const [payment, setPayment] = useState<"cod" | "online">(s.codEnabled ? "cod" : "online");
  const [error, setError] = useState("");
  useEffect(() => {
    if (shop.customer) {
      setName((prev) => prev || shop.customer!.name);
      setPhone((prev) => prev || shop.customer!.phone);
    }
  }, [shop.customer]);
  const place = useMutation({
    mutationFn: () => api.placeOrder({
      token: shop.customerToken,
      items: lines.map(({ item }) => ({ bookId: item.bookId, qty: item.qty })),
      name, phone, address, area, deliveryLocation, paymentMethod: payment,
    }),
    onSuccess: (res) => shop.onOrderPlaced(res.order, !!shop.buyNow),
    onError: (e) => setError(errMsg(e)),
  });

  if (lines.length === 0) {
    return (
      <main className="mx-auto max-w-[720px] px-4 py-20 text-center">
        <h2 className="font-display text-[36px] font-semibold">Nothing to check out</h2>
        <p className="mt-3 text-[var(--ink2)]">Your cart is empty. Add a book from the catalogue first.</p>
        <button type="button" className="btn solid mt-6" onClick={() => shop.go("catalogue")}>Browse the Catalogue</button>
      </main>
    );
  }
  const overStock = lines.filter((l) => !l.book.unlimited && l.item.qty > l.book.stock);

  return (
    <main className="mx-auto w-full max-w-[1100px] px-4 py-7 md:px-8 md:py-10">
      <SectionHead no="—" kicker="Checkout" title={<>Complete your <em className="italic text-[var(--burg)]">order</em></>} />
      {!shop.customer ? (
        <div className="store-checkout-gate mx-auto max-w-[640px] border border-[var(--rule2)] bg-[var(--paper3)] p-5 text-center sm:p-7 md:p-10">
          <User size={38} className="mx-auto text-[var(--brass)]" aria-hidden="true" />
          <h3 className="font-display mt-4 text-[32px] font-semibold">An account is required to place an order</h3>
          <p className="mx-auto mt-2 max-w-[48ch] text-sm leading-relaxed text-[var(--ink2)]">
            Sign in or create an account to submit your order, track its delivery, and see your order history. Your cart will be kept.
          </p>
          <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
            <button type="button" className="btn solid" onClick={() => shop.go("auth")}>Sign In</button>
            <button type="button" className="btn" onClick={() => shop.openRegistration()}>Create an Account</button>
          </div>
          <p className="store-checkout-total mt-5 text-sm text-[var(--ink2)]">
            {lines.length} item{lines.length === 1 ? "" : "s"} · Total {rs(subtotal + delivery)} including delivery
          </p>
        </div>
      ) : (
        <form className="grid items-start gap-7 lg:grid-cols-[1.3fr_.9fr]"
          onSubmit={(e) => {
            e.preventDefault();
            if (overStock.length > 0) {
              setError(`Not enough stock for: ${overStock.map((l) => `"${l.book.title}" (only ${l.book.stock} left)`).join(", ")}. Please reduce the quantity in your cart.`);
              return;
            }
            place.mutate();
          }}>
          <div className="border border-[var(--rule2)] bg-[var(--paper3)] p-5 md:p-6">
            <h3 className="font-display text-[25px] font-semibold">Delivery Details</h3>
            <p className="mt-1 break-words text-sm text-[var(--ink2)]">Ordering as {shop.customer.name} ({shop.customer.email})</p>
            <label className="field-label" htmlFor="co-name">Full Name *</label>
            <input name="name" id="co-name" className="field" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
            <label className="field-label" htmlFor="co-phone">Phone Number *</label>
            <input name="phone" id="co-phone" className="field" type="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Mobile number for delivery" />
            <label className="field-label" htmlFor="co-address">Delivery Address *</label>
            <textarea name="address" id="co-address" className="field" autoComplete="street-address" value={address}
              onChange={(e) => setAddress(e.target.value)} placeholder="House / street / block, city" />
            <label className="field-label" htmlFor="co-area">Area</label>
            <input name="area" id="co-area" className="field" value={area} onChange={(e) => setArea(e.target.value)} placeholder="Your area / locality" />
            <label className="field-label" htmlFor="co-location">Delivery Location (optional)</label>
            <input name="deliveryLocation" id="co-location" className="field" value={deliveryLocation} onChange={(e) => setDeliveryLocation(e.target.value)}
              placeholder="Landmark or location note to help delivery" />
            <h3 className="font-display mt-7 text-[25px] font-semibold">Payment Method</h3>
            <div className="mt-4 space-y-3">
              <label className={`flex min-h-[56px] items-center gap-3 border px-4 py-3 ${s.codEnabled ? "cursor-pointer border-[var(--rule2)] bg-[var(--field-bg)]" : "border-[var(--rule)] opacity-55"}`}>
                <input type="radio" name="payment" value="cod" checked={payment === "cod"} disabled={!s.codEnabled}
                  onChange={() => setPayment("cod")} className="h-5 w-5 accent-[var(--burg)]" aria-label="Cash on Delivery" />
                <span>
                  <span className="block font-ui text-sm font-bold">Cash on Delivery</span>
                  <span className="block text-sm text-[var(--ink2)]">{s.codEnabled ? "Pay in cash when your books are delivered." : "Not available right now."}</span>
                </span>
              </label>
              <label className={`flex min-h-[56px] items-center gap-3 border px-4 py-3 ${s.onlinePaymentEnabled ? "cursor-pointer border-[var(--rule2)] bg-[var(--field-bg)]" : "border-[var(--rule)] opacity-55"}`}>
                <input type="radio" name="payment" value="online" checked={payment === "online"} disabled={!s.onlinePaymentEnabled}
                  onChange={() => setPayment("online")} className="h-5 w-5 accent-[var(--burg)]" aria-label="Online Payment" />
                <span>
                  <span className="block font-ui text-sm font-bold">Online Payment {!s.onlinePaymentEnabled && <span className="label-sm ml-1 bg-[var(--paper2)] px-2 py-0.5 text-[var(--burg)]">Coming soon</span>}</span>
                  <span className="block text-sm text-[var(--ink2)]">{s.onlinePaymentEnabled ? "Pay online for this order." : "Online payment is not connected yet, so it cannot be selected."}</span>
                </span>
              </label>
            </div>
            {error && <p role="alert" className="mt-5 border border-[var(--burg)] bg-[var(--error-bg)] px-4 py-3 text-sm text-[var(--burg)]">{error}</p>}
            <button type="submit" className="btn solid mt-7 w-full" disabled={place.isPending}>
              {place.isPending ? "Placing Your Order…" : "Place Order"}
            </button>
          </div>
          <aside className="store-order-summary border border-[var(--rule2)] bg-[var(--paper3)] p-5" aria-label="Order summary">
            <h4 className="font-display text-[24px] font-semibold">Order Summary</h4>
            <ul className="mt-4 divide-y divide-[var(--rule)]">
              {lines.map(({ item, book }) => (
                <li key={book.id} className="flex gap-2.5 py-2.5">
                  <span className="h-12 w-9 shrink-0 overflow-hidden border border-[var(--rule)]"><BookCover book={book} compact /></span>
                  <span className="min-w-0 flex-1">
                    <span className="font-display block break-words text-[16.5px] font-semibold leading-tight">{book.title}</span>
                    <span className="text-xs text-[var(--ink2)]">{rs(book.price)} × {item.qty}</span>
                    {!book.unlimited && item.qty > book.stock && (
                      <span className="block text-xs font-semibold text-[var(--burg)]">Only {book.stock} in stock</span>
                    )}
                  </span>
                  <span className="shrink-0 font-ui text-sm font-bold">{rs(book.price * item.qty)}</span>
                </li>
              ))}
            </ul>
            <dl className="mt-4 space-y-2.5 border-t border-[var(--rule)] pt-4 text-[15px]">
              <div className="flex justify-between"><dt>Subtotal</dt><dd className="font-ui font-semibold">{rs(subtotal)}</dd></div>
              <div className="flex justify-between"><dt>Delivery</dt><dd className="font-ui font-semibold">{delivery === 0 ? "Free" : rs(delivery)}</dd></div>
              <div className="flex justify-between border-t border-[var(--rule)] pt-3 text-[17px] font-bold">
                <dt>Total</dt><dd className="font-ui">{rs(subtotal + delivery)}</dd>
              </div>
            </dl>
            <button type="button" className="btn mt-5 w-full" onClick={() => shop.go("cart")}>Back to Cart</button>
          </aside>
        </form>
      )}
    </main>
  );
}

function ConfirmationPage() {
  const shop = useShop();
  const order = shop.lastOrder;
  if (!order) {
    return (
      <main className="mx-auto max-w-[720px] px-4 py-20 text-center">
        <h2 className="font-display text-[36px] font-semibold">No recent order</h2>
        <button type="button" className="btn solid mt-6" onClick={() => shop.go("catalogue")}>Browse the Catalogue</button>
      </main>
    );
  }
  return (
    <main className="mx-auto w-full max-w-[820px] px-4 py-12 md:py-16">
      <div className="border border-[var(--rule2)] bg-[var(--paper3)] p-7 text-center md:p-12">
        <div className="flex justify-center"><Seal size={140} /></div>
        <p className="label mt-6 text-[var(--brass)]">Order Confirmed</p>
        <h2 className="font-display mt-3 text-[40px] font-semibold leading-tight">Thank you for your order</h2>
        <p className="mt-3 text-[var(--ink2)]">Your order number is</p>
        <p className="font-display mt-1 text-[36px] font-bold tracking-wide text-[var(--burg)]">{order.orderNumber}</p>
        <p className="mx-auto mt-4 max-w-[52ch] text-sm leading-relaxed text-[var(--ink2)]">
          {order.paymentMethod === "cod"
            ? `Please keep ${rs(order.total)} ready — payment is Cash on Delivery when your books arrive.`
            : `Total paid online: ${rs(order.total)}.`}
          {" "}You can track this order any time from My Orders.
        </p>
        <div className="mx-auto mt-8 max-w-[560px] text-left">
          <TrackTimeline order={order} />
          <ul className="mt-6 divide-y divide-[var(--rule)] border-y border-[var(--rule)] text-sm">
            {order.items.map((i) => (
              <li key={i.id} className="flex justify-between gap-3 py-2.5">
                <span>{i.title} × {i.qty}</span><span className="font-ui font-semibold">{rs(i.price * i.qty)}</span>
              </li>
            ))}
          </ul>
          <dl className="mt-3 space-y-1.5 text-sm">
            <div className="flex justify-between"><dt>Subtotal</dt><dd className="font-ui">{rs(order.subtotal)}</dd></div>
            <div className="flex justify-between"><dt>Delivery</dt><dd className="font-ui">{order.deliveryCharge === 0 ? "Free" : rs(order.deliveryCharge)}</dd></div>
            <div className="flex justify-between border-t border-[var(--rule)] pt-2 font-bold"><dt>Total</dt><dd className="font-ui">{rs(order.total)}</dd></div>
          </dl>
          <p className="mt-4 text-sm text-[var(--ink2)]">
            Delivery to: {order.customerName}, {order.address}{order.area ? `, ${order.area}` : ""} · {order.phone}
          </p>
        </div>
        <div className="mt-9 flex flex-col justify-center gap-3 sm:flex-row">
          <button type="button" className="btn solid" onClick={() => { shop.setAccountTab("orders"); shop.go("account"); }}>Track My Order</button>
          <button type="button" className="btn" onClick={() => shop.go("catalogue")}>Continue Shopping</button>
        </div>
      </div>
    </main>
  );
}

function OrderCard({ order, showReturn = true }: { order: Order; showReturn?: boolean }) {
  const shop = useShop();
  const [open, setOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [showCancel, setShowCancel] = useState(false);
  const [returnReason, setReturnReason] = useState("");
  const [showReturnForm, setShowReturnForm] = useState(false);
  const [error, setError] = useState("");
  const myReturn = shop.returns.find((r) => r.orderId === order.id);
  const cancel = useMutation({
    mutationFn: () => api.cancelOrder({ token: shop.customerToken, orderId: order.id, reason: cancelReason }),
    onSuccess: () => { shop.notify(`Order ${order.orderNumber} cancelled. Stock has been restored.`); shop.refreshAll(); },
    onError: (e) => setError(errMsg(e)),
  });
  const requestReturn = useMutation({
    mutationFn: () => api.requestReturn({ token: shop.customerToken, orderId: order.id, reason: returnReason }),
    onSuccess: () => { shop.notify("Return/refund request sent. The store will review it."); setShowReturnForm(false); shop.refreshAll(); },
    onError: (e) => setError(errMsg(e)),
  });
  return (
    <li className="border border-[var(--rule)] bg-[var(--paper3)]">
      <button type="button" aria-expanded={open} aria-label={`${open ? "Close" : "Open"} order ${order.orderNumber} details`}
        className="flex w-full flex-wrap items-center gap-x-4 gap-y-2 px-5 py-4 text-left"
        onClick={() => setOpen(!open)}>
        <span className="font-ui text-sm font-bold">{order.orderNumber}</span>
        <span className="text-sm text-[var(--ink2)]">{fmtDate(order.createdAt)} · {order.items.reduce((n, i) => n + i.qty, 0)} item(s)</span>
        <span className="ml-auto flex items-center gap-3">
          <span className="font-display text-[22px] font-bold">{rs(order.total)}</span>
          <StatusPill status={order.status} />
          <span aria-hidden="true" className="font-display text-[24px] text-[var(--burg)]">{open ? "−" : "+"}</span>
        </span>
      </button>
      {open && (
        <div className="border-t border-[var(--rule)] px-5 py-5">
          <h4 className="label text-[var(--brass)]">Track Order</h4>
          <div className="mt-4"><TrackTimeline order={order} /></div>
          <ul className="mt-6 divide-y divide-[var(--rule)] border-y border-[var(--rule)]">
            {order.items.map((i) => (
              <li key={i.id} className="flex items-center gap-3 py-3">
                {(demoCoverUrl(i.imageRef) ?? i.imageUrl)
                  ? <img src={demoCoverUrl(i.imageRef) ?? i.imageUrl ?? ""} alt={`Cover of ${i.title}`} className="h-14 w-11 shrink-0 border border-[var(--rule)] object-cover" />
                  : <span className="grid h-14 w-11 shrink-0 place-items-center bg-[var(--burg2)] px-1 text-center font-display text-[11px] font-semibold leading-tight text-[#fbf4e2]">{i.title}</span>}
                <span className="min-w-0 flex-1">
                  <span className="font-display block text-[20px] font-semibold leading-tight">{i.title}</span>
                  <span className="text-xs text-[var(--ink2)]">{i.author ? `${i.author} · ` : ""}{rs(i.price)} × {i.qty}</span>
                </span>
                <span className="font-ui text-sm font-bold">{rs(i.price * i.qty)}</span>
              </li>
            ))}
          </ul>
          <dl className="mt-3 space-y-1.5 text-sm">
            <div className="flex justify-between"><dt>Subtotal</dt><dd className="font-ui">{rs(order.subtotal)}</dd></div>
            <div className="flex justify-between"><dt>Delivery</dt><dd className="font-ui">{order.deliveryCharge === 0 ? "Free" : rs(order.deliveryCharge)}</dd></div>
            <div className="flex justify-between border-t border-[var(--rule)] pt-2 font-bold"><dt>Total</dt><dd className="font-ui">{rs(order.total)}</dd></div>
          </dl>
          <p className="mt-4 text-sm leading-relaxed text-[var(--ink2)]">
            Payment: {order.paymentMethod === "cod" ? "Cash on Delivery" : "Online Payment"}<br />
            Delivery to: {order.customerName}, {order.address}{order.area ? `, ${order.area}` : ""} · {order.phone}
            {order.deliveryLocation && <><br />Delivery location: {order.deliveryLocation}</>}
          </p>
          {myReturn && (
            <p className="mt-4 border-l-2 border-[var(--brass2)] bg-[var(--paper2)] px-4 py-3 text-sm">
              <span className="font-ui font-bold">Return/Refund: {RETURN_LABEL[myReturn.status]}</span>
              <span className="block text-[var(--ink2)]">Your reason: {myReturn.reason}</span>
              {myReturn.adminNote && <span className="block text-[var(--ink2)]">Store note: {myReturn.adminNote}</span>}
            </p>
          )}
          {error && <p role="alert" className="mt-4 border border-[var(--burg)] bg-[var(--error-bg)] px-4 py-3 text-sm text-[var(--burg)]">{error}</p>}
          <div className="mt-5 flex flex-wrap gap-3">
            {(order.status === "new" || order.status === "processing") && !showCancel && (
              <button type="button" className="btn small" aria-label={`Cancel order ${order.orderNumber}`}
                onClick={() => setShowCancel(true)}>Cancel Order</button>
            )}
            {showReturn && order.status === "delivered" && !myReturn && !showReturnForm && (
              <button type="button" className="btn small" aria-label={`Request return or refund for order ${order.orderNumber}`}
                onClick={() => setShowReturnForm(true)}>Request Return / Refund</button>
            )}
          </div>
          {showCancel && (
            <form className="mt-4 border border-[var(--rule2)] bg-[var(--field-bg)] p-4"
              onSubmit={(e) => { e.preventDefault(); cancel.mutate(); }}>
              <label className="field-label" htmlFor={`cancel-reason-${order.id}`}>Reason for Cancellation *</label>
              <input name="reason" id={`cancel-reason-${order.id}`} className="field" value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)} placeholder="Why do you want to cancel this order?" />
              <div className="mt-4 flex flex-wrap gap-3">
                <button type="submit" className="btn small solid" disabled={cancel.isPending}>
                  {cancel.isPending ? "Cancelling…" : "Confirm Cancellation"}
                </button>
                <button type="button" className="btn small" onClick={() => setShowCancel(false)}>Keep Order</button>
              </div>
            </form>
          )}
          {showReturnForm && (
            <form className="mt-4 border border-[var(--rule2)] bg-[var(--field-bg)] p-4"
              onSubmit={(e) => { e.preventDefault(); requestReturn.mutate(); }}>
              <label className="field-label" htmlFor={`return-reason-${order.id}`}>Reason for Return / Refund *</label>
              <textarea name="reason" id={`return-reason-${order.id}`} className="field" value={returnReason}
                onChange={(e) => setReturnReason(e.target.value)} placeholder="Please describe the problem with this order…" />
              <div className="mt-4 flex flex-wrap gap-3">
                <button type="submit" className="btn small solid" disabled={requestReturn.isPending}>
                  {requestReturn.isPending ? "Sending…" : "Send Return / Refund Request"}
                </button>
                <button type="button" className="btn small" onClick={() => setShowReturnForm(false)}>Cancel</button>
              </div>
            </form>
          )}
        </div>
      )}
    </li>
  );
}

function AccountPage() {
  const shop = useShop();
  if (!shop.customer) {
    return (
      <main className="mx-auto max-w-[720px] px-4 py-20 text-center">
        <User size={40} className="mx-auto text-[var(--brass)]" aria-hidden="true" />
        <h2 className="font-display mt-4 text-[38px] font-semibold">Sign in to your account</h2>
        <p className="mt-2 text-[var(--ink2)]">Your orders, order history, returns, wishlist and cart live here.</p>
        <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
          <button type="button" className="btn solid" onClick={() => shop.go("auth")}>Sign In</button>
          <button type="button" className="btn" onClick={() => shop.openRegistration()}>Create an Account</button>
        </div>
      </main>
    );
  }
  const tabs: { key: AccountTab; label: string }[] = [
    { key: "account", label: "My Account" },
    { key: "orders", label: "My Orders" },
    { key: "history", label: "Order History" },
    { key: "returns", label: "Return / Refund" },
    { key: "wishlist", label: "Wishlist" },
    { key: "cart", label: "Cart" },
  ];
  const activeOrders = shop.orders.filter((o) => o.status === "new" || o.status === "processing" || o.status === "shipped");
  const historyOrders = shop.orders.filter((o) => o.status === "delivered" || o.status === "cancelled");
  const deliveredOrders = shop.orders.filter((o) => o.status === "delivered");
  const wishlistBooks = shop.data.books.filter((b) => shop.wishlist.includes(b.id));
  const cartCount = shop.cart.reduce((n, i) => n + i.qty, 0);

  return (
    <main className="mx-auto grid w-full max-w-[1320px] gap-0 px-0 md:grid-cols-[240px_1fr] md:gap-10 md:px-8 md:py-12">
      <aside className="border-b border-[var(--rule)] bg-[var(--paper2)] px-4 py-5 md:border md:border-[var(--rule)] md:px-0 md:py-6">
        <div className="min-w-0 px-2 md:px-6">
          <p className="label-sm text-[var(--brass)]">My Account</p>
          <h2 className="font-display truncate text-[28px] font-semibold leading-tight" title={shop.customer.name}>{shop.customer.name}</h2>
          <p className="truncate text-sm text-[var(--ink2)]" title={shop.customer.email}>{shop.customer.email}</p>
        </div>
        <nav aria-label="Account" className="mt-4 flex flex-wrap gap-1 md:flex-col md:gap-0">
          {tabs.map((t) => (
            <button key={t.key} type="button" aria-current={shop.accountTab === t.key ? "page" : undefined}
              onClick={() => shop.setAccountTab(t.key)}
              className={`flex min-h-[44px] items-center px-3 py-2 text-left font-ui text-[13px] font-semibold tracking-wide md:px-6 ${shop.accountTab === t.key ? "bg-[var(--burg-solid)] text-[#fbf7ee]" : "text-[var(--ink2)] hover:text-[var(--burg)]"}`}>
              {t.label}
              {t.key === "cart" && cartCount > 0 && <span className="ml-2 bg-[var(--brass2)] px-2 py-0.5 font-ui text-[11px] font-bold text-[#2a1d18]">{cartCount}</span>}
              {t.key === "wishlist" && wishlistBooks.length > 0 && <span className="ml-2 bg-[var(--brass2)] px-2 py-0.5 font-ui text-[11px] font-bold text-[#2a1d18]">{wishlistBooks.length}</span>}
            </button>
          ))}
        </nav>
        <div className="mt-5 px-2 md:px-6">
          <button type="button" className="btn small w-full" onClick={() => shop.signOut()}>Sign Out</button>
        </div>
      </aside>
      <section className="min-w-0 px-4 py-8 md:px-0 md:py-0">
        {shop.ordersLoading && <p className="py-10 text-center font-display text-[24px] italic text-[var(--ink2)]">Loading your orders…</p>}

        {shop.accountTab === "account" && (
          <div>
            <h3 className="font-display text-[36px] font-semibold">My Account</h3>
            <div className="sec-rule mt-4" />
            <dl className="mt-6 max-w-[640px] border-t border-[var(--rule)]">
              {[
                ["Name", shop.customer.name],
                ["Email", shop.customer.email],
                ["Phone", shop.customer.phone || "Not added"],
                ["Account Created", fmtDate(shop.customer.createdAt)],
                ["Orders Placed", String(shop.orders.length)],
              ].map(([dt, dd]) => (
                <div key={dt} className="flex flex-wrap items-baseline justify-between gap-4 border-b border-[var(--rule)] py-3.5">
                  <dt className="label-sm text-[var(--brass)]">{dt}</dt>
                  <dd className="font-display text-right text-[20px] font-semibold">{dd}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-7 flex flex-wrap gap-3">
              <button type="button" className="btn solid" onClick={() => shop.setAccountTab("orders")}>My Orders</button>
              <button type="button" className="btn" onClick={() => shop.go("catalogue")}>Browse the Catalogue</button>
              <button type="button" className="btn" onClick={() => shop.signOut()}>Sign Out</button>
            </div>
          </div>
        )}

        {shop.accountTab === "orders" && (
          <div>
            <h3 className="font-display text-[36px] font-semibold">My Orders</h3>
            <div className="sec-rule mt-4" />
            <p className="mt-4 text-sm text-[var(--ink2)]">Open an order to see its details and track its delivery. New and Processing orders can be cancelled with a reason.</p>
            {activeOrders.length === 0
              ? <div className="mt-6 border border-[var(--rule)] bg-[var(--paper3)] px-6 py-12 text-center">
                  <Package size={36} className="mx-auto text-[var(--brass)]" aria-hidden="true" />
                  <p className="font-display mt-3 text-[27px] font-semibold">No active orders</p>
                  <button type="button" className="btn solid mt-5" onClick={() => shop.go("catalogue")}>Browse the Catalogue</button>
                </div>
              : <ul className="mt-6 space-y-4">{activeOrders.map((o) => <OrderCard key={o.id} order={o} />)}</ul>}
          </div>
        )}

        {shop.accountTab === "history" && (
          <div>
            <h3 className="font-display text-[36px] font-semibold">Order History</h3>
            <div className="sec-rule mt-4" />
            {historyOrders.length === 0
              ? <p className="mt-6 border border-[var(--rule)] bg-[var(--paper3)] px-6 py-12 text-center text-sm italic text-[var(--ink2)]">No delivered or cancelled orders yet.</p>
              : <ul className="mt-6 space-y-4">{historyOrders.map((o) => <OrderCard key={o.id} order={o} />)}</ul>}
          </div>
        )}

        {shop.accountTab === "returns" && (
          <div>
            <h3 className="font-display text-[36px] font-semibold">Return / Refund</h3>
            <div className="sec-rule mt-4" />
            <p className="mt-4 max-w-[64ch] text-sm leading-relaxed text-[var(--ink2)]">
              Return/refund can be requested on delivered orders. Open a delivered order below and send your request with the reason — the store will approve or reject it and mark the refund paid when it is sent.
            </p>
            {shop.returns.length > 0 && (
              <ul className="mt-6 space-y-3">
                {shop.returns.map((r) => (
                  <li key={r.id} className="border border-[var(--rule)] bg-[var(--paper3)] px-5 py-4">
                    <p className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-ui text-sm font-bold">Order {r.orderNumber}</span>
                      <span className="label-sm bg-[var(--paper2)] px-3 py-1.5 text-[var(--burg)]">{RETURN_LABEL[r.status]}</span>
                    </p>
                    <p className="mt-1.5 text-sm text-[var(--ink2)]">Your reason: {r.reason}</p>
                    {r.adminNote && <p className="mt-1 text-sm text-[var(--ink2)]">Store note: {r.adminNote}</p>}
                  </li>
                ))}
              </ul>
            )}
            {deliveredOrders.length === 0
              ? <p className="mt-6 border border-[var(--rule)] bg-[var(--paper3)] px-6 py-12 text-center text-sm italic text-[var(--ink2)]">No delivered orders yet — return/refund opens after delivery.</p>
              : <ul className="mt-6 space-y-4">{deliveredOrders.map((o) => <OrderCard key={o.id} order={o} />)}</ul>}
          </div>
        )}

        {shop.accountTab === "wishlist" && (
          <div>
            <h3 className="font-display text-[36px] font-semibold">Wishlist</h3>
            <div className="sec-rule mt-4" />
            {wishlistBooks.length === 0
              ? <div className="mt-6 border border-[var(--rule)] bg-[var(--paper3)] px-6 py-12 text-center">
                  <Heart size={36} className="mx-auto text-[var(--brass)]" aria-hidden="true" />
                  <p className="font-display mt-3 text-[27px] font-semibold">Your wishlist is empty</p>
                  <button type="button" className="btn solid mt-5" onClick={() => shop.go("catalogue")}>Browse the Catalogue</button>
                </div>
              : <div className="mt-6"><BookGrid books={wishlistBooks} /></div>}
          </div>
        )}

        {shop.accountTab === "cart" && (
          <div>
            <h3 className="font-display text-[36px] font-semibold">Cart</h3>
            <div className="sec-rule mt-4" />
            {shop.cart.length === 0
              ? <div className="mt-6 border border-[var(--rule)] bg-[var(--paper3)] px-6 py-12 text-center">
                  <ShoppingBag size={36} className="mx-auto text-[var(--brass)]" aria-hidden="true" />
                  <p className="font-display mt-3 text-[27px] font-semibold">Your cart is empty</p>
                  <button type="button" className="btn solid mt-5" onClick={() => shop.go("catalogue")}>Browse the Catalogue</button>
                </div>
              : <div className="mt-6">
                  <p className="text-sm text-[var(--ink2)]">{cartCount} item(s) in your cart.</p>
                  <div className="mt-4 flex flex-wrap gap-3">
                    <button type="button" className="btn solid" onClick={() => shop.go("cart")}>Open Cart</button>
                    <button type="button" className="btn" onClick={shop.startCartCheckout}>Proceed to Checkout</button>
                  </div>
                </div>}
          </div>
        )}
      </section>
    </main>
  );
}
