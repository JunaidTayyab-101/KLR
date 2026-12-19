// REST API client for the KLR backend (Node/Express) + Supabase Auth.
// Method names/shapes match the original artifact actions so the UI is
// unchanged. Auth: Supabase Auth when VITE_SUPABASE_* is set (persistent
// session, auto-refresh); otherwise the backend's demo-mode auth.
import { API_URL, supabase } from "./supabase";
import { withPublisherCopy } from "./publisher";

export interface Settings {
  storeName: string; announcement: string; heroHeading: string; heroText: string;
  heroImageRef: string; heroImageUrl: string | null;
  heroOfferEnabled?: boolean; heroOfferTitle?: string; heroOfferText?: string;
  heroOfferImageRef?: string; heroOfferImageUrl?: string | null;
  heritageHeading: string; heritageText: string;
  environmentHeading: string; environmentText: string;
  printingHeading: string; printingText: string;
  printingImageRef: string; printingImageUrl: string | null;
  footerText: string; logoRef: string; logoUrl: string | null;
  contactPhone: string; contactEmail: string; contactAddress: string;
  deliveryCharge: number; freeDeliveryThreshold: number;
  codEnabled: boolean; onlinePaymentEnabled: boolean;
}
export interface Category { id: number; name: string; description: string; sortOrder: number; active: boolean }
export interface Book {
  id: number; title: string; author: string; categoryId: number; categoryName: string;
  price: number; compareAtPrice: number | null; stock: number; unlimited: boolean;
  imageRef: string | null; imageUrl: string | null; description: string;
  featured: boolean; latest: boolean; active: boolean; demo: boolean; createdAt: string;
}
export interface Customer { id: string; name: string; email: string; phone: string; createdAt: string }
export interface OrderItem {
  id: number; bookId: number | null; title: string; author: string;
  price: number; qty: number; imageRef: string | null; imageUrl: string | null;
}
export interface Order {
  id: number; orderNumber: string; customerId: string;
  status: "new" | "processing" | "shipped" | "delivered" | "cancelled";
  subtotal: number; deliveryCharge: number; total: number;
  paymentMethod: "cod" | "online";
  customerName: string; phone: string; address: string; area: string;
  deliveryLocation: string; cancelReason: string;
  deliveryEstimate: string; deliveryMessage: string;
  createdAt: string; items: OrderItem[];
}
export interface ReturnReq {
  id: number; orderId: number; orderNumber: string; customerId: string;
  reason: string; status: "requested" | "approved" | "rejected" | "refund_paid";
  adminNote: string; createdAt: string;
}
export interface StoreData {
  settings: Settings; categories: Category[]; books: Book[]; adminSetupNeeded: boolean;
}
export interface AdminData {
  settings: Settings; categories: Category[]; books: Book[];
  orders: Order[]; returns: ReturnReq[];
  visits?: { today: number; total: number } | null;
  customers: { id: string; name: string; email: string; phone: string; createdAt: string }[];
  stats: {
    totalOrders: number; revenue: number; totalBooks: number; totalCustomers: number;
    lowStock: { id: number; title: string; stock: number }[];
    counts: { new: number; processing: number; shipped: number; delivered: number; cancelled: number };
  };
}

async function currentToken(fallback?: string): Promise<string> {
  if (supabase) {
    const { data } = await supabase.auth.getSession();
    if (data.session?.access_token) return data.session.access_token;
  }
  return fallback ?? "";
}

async function req<T>(path: string, opts: { method?: string; body?: unknown; token?: string } = {}): Promise<T> {
  const token = await currentToken(opts.token);
  const res = await fetch(`${API_URL}${path}`, {
    method: opts.method ?? "GET",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
  });
  const data = (await res.json().catch(() => ({}))) as { error?: string } & T;
  if (!res.ok) throw new Error(data.error || "Something went wrong. Please try again.");
  return data;
}

async function supabaseSignUp(email: string, password: string, meta: Record<string, string>) {
  const { data, error } = await supabase!.auth.signUp({
    email, password, options: { data: meta },
  });
  if (error) throw new Error(error.message);
  if (!data.session) {
    // Email confirmation is ON in Supabase: sign-in works after confirming.
    throw new Error("Account created. Please confirm your email, then sign in.");
  }
  return data.session.access_token;
}
async function supabaseSignIn(email: string, password: string) {
  const { data, error } = await supabase!.auth.signInWithPassword({ email, password });
  if (error) throw new Error("Email or password is incorrect.");
  return data.session.access_token;
}

export const api = {
  recordVisit: async (sessionId: string) => {
    const response = await fetch(API_URL + "/api/visits", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sessionId }),
      keepalive: true,
    });
    if (!response.ok) throw new Error("Visit could not be recorded.");
  },

  getStore: (_args: Record<string, never>) => req<StoreData>("/api/store").then(withPublisherCopy),

  register: async (args: { name: string; email: string; phone: string; password: string }) => {
    const token = supabase
      ? await supabaseSignUp(args.email, args.password, { name: args.name, phone: args.phone })
      : (await req<{ token: string }>("/api/auth/register", { method: "POST", body: args })).token;
    const { customer } = await api.me({ token });
    return { token, customer: customer ?? { id: "", name: args.name, email: args.email, phone: args.phone, createdAt: "" } };
  },
  login: async (args: { email: string; password: string }) => {
    const token = supabase
      ? await supabaseSignIn(args.email, args.password)
      : (await req<{ token: string }>("/api/auth/login", { method: "POST", body: args })).token;
    const { customer } = await api.me({ token });
    return { token, customer: customer ?? { id: "", name: "", email: args.email, phone: "", createdAt: "" } };
  },
  logout: async (args: { token: string }) => {
    if (supabase) { await supabase.auth.signOut(); return { ok: true }; }
    return req<{ ok: boolean }>("/api/auth/logout", { method: "POST", token: args.token });
  },
  me: (args: { token: string }) =>
    req<{ customer: Customer | null }>("/api/me", { token: args.token }).catch(() => ({ customer: null })),
  myOrders: (args: { token: string }) =>
    req<{ orders: Order[]; returns: ReturnReq[] }>("/api/my-orders", { token: args.token }),

  placeOrder: (args: {
    token: string; items: { bookId: number; qty: number }[]; paymentMethod: "cod" | "online";
    name: string; phone: string; address: string; area: string; deliveryLocation: string;
  }) => req<{ order: Order }>("/api/orders", { method: "POST", token: args.token, body: args }),
  cancelOrder: (args: { token: string; orderId: number; reason: string }) =>
    req<{ ok: boolean }>(`/api/orders/${args.orderId}/cancel`, { method: "POST", token: args.token, body: { reason: args.reason } }),
  requestReturn: (args: { token: string; orderId: number; reason: string }) =>
    req<{ ok: boolean }>(`/api/orders/${args.orderId}/return`, { method: "POST", token: args.token, body: { reason: args.reason } }),

  // First Admin: sign up, then claim the admin role (RPC only allows it
  // while no admin exists). Later Admin sign-ins verify the role server-side.
  adminSetup: async (args: { email: string; password: string }) => {
    if (supabase) {
      let token: string;
      try {
        token = await supabaseSignUp(args.email, args.password, { name: "Admin" });
      } catch {
        // Email already registered (e.g. as a customer): sign in with the
        // same password, then claim the first-Admin role.
        token = await supabaseSignIn(args.email, args.password);
      }
      const { error } = await supabase.rpc("claim_first_admin");
      if (error) throw new Error(error.message);
      return { token };
    }
    return req<{ token: string }>("/api/admin/setup", { method: "POST", body: args });
  },
  adminLogin: async (args: { email: string; password: string }) => {
    if (supabase) {
      const token = await supabaseSignIn(args.email, args.password);
      await req("/api/admin/data", { token }); // 403 if this account is not Admin
      return { token };
    }
    return req<{ token: string }>("/api/admin/login", { method: "POST", body: args });
  },
  adminLogout: async (args: { token: string }) => {
    if (supabase) { await supabase.auth.signOut(); return { ok: true }; }
    return req<{ ok: boolean }>("/api/admin/logout", { method: "POST", token: args.token });
  },
  adminData: (args: { token: string }) => req<AdminData>("/api/admin/data", { token: args.token }).then(withPublisherCopy),
  adminSaveBook: (args: {
    token: string; id: number | null; title: string; author: string; categoryId: number;
    price: number; compareAtPrice: number | null; stock: number; unlimited: boolean;
    imageRef: string | null; description: string; featured: boolean; latest: boolean; active: boolean;
  }) => req<{ id: number }>("/api/admin/books", { method: "POST", token: args.token, body: args }),
  adminDeleteBook: (args: { token: string; id: number }) =>
    req<{ ok: boolean }>(`/api/admin/books/${args.id}`, { method: "DELETE", token: args.token }),
  adminSaveCategory: (args: {
    token: string; id: number | null; name: string; description: string; sortOrder: number; active: boolean;
  }) => req<{ id: number }>("/api/admin/categories", { method: "POST", token: args.token, body: args }),
  adminDeleteCategory: (args: { token: string; id: number }) =>
    req<{ ok: boolean }>(`/api/admin/categories/${args.id}`, { method: "DELETE", token: args.token }),
  adminUpdateOrder: (args: {
    token: string; orderId: number; status: Order["status"]; cancelReason: string;
    deliveryEstimate: string; deliveryMessage: string;
  }) => req<{ ok: boolean }>(`/api/admin/orders/${args.orderId}`, { method: "POST", token: args.token, body: args }),
  adminUpdateReturn: (args: { token: string; returnId: number; status: ReturnReq["status"]; adminNote: string }) =>
    req<{ ok: boolean }>(`/api/admin/returns/${args.returnId}`, { method: "POST", token: args.token, body: args }),
  adminSaveContent: (args: { token: string } & Record<string, string | boolean>) =>
    req<{ ok: boolean }>("/api/admin/content", { method: "POST", token: args.token, body: args }),
  adminSaveSettings: (args: {
    token: string; contactPhone: string; contactEmail: string; contactAddress: string;
    deliveryCharge: number; freeDeliveryThreshold: number; codEnabled: boolean; onlinePaymentEnabled: boolean;
  }) => req<{ ok: boolean }>("/api/admin/settings", { method: "POST", token: args.token, body: args }),
  adminChangePassword: async (args: { token: string; currentPassword: string; newPassword: string }) => {
    if (supabase) {
      const { data: userData } = await supabase.auth.getUser();
      const email = userData.user?.email;
      if (!email) throw new Error("Admin sign-in required. Please sign in again.");
      await supabaseSignIn(email, args.currentPassword).catch(() => {
        throw new Error("Current Admin password is incorrect.");
      });
      const { error } = await supabase.auth.updateUser({ password: args.newPassword });
      if (error) throw new Error(error.message);
      return { ok: true };
    }
    return req<{ ok: boolean }>("/api/admin/change-password", { method: "POST", token: args.token, body: args });
  },
  uploadImage: async (args: { token: string; dataBase64: string; contentType: string }) => {
    if (supabase) {
      const ext = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif" }[args.contentType];
      if (!ext) throw new Error("Please upload a JPG, PNG, WebP or GIF image.");
      const bytes = Uint8Array.from(atob(args.dataBase64), (c) => c.charCodeAt(0));
      const path = `${crypto.randomUUID()}.${ext}`;
      const { error } = await supabase.storage.from("book-images")
        .upload(path, new Blob([bytes], { type: args.contentType }), { contentType: args.contentType });
      if (error) throw new Error(error.message);
      const { data } = supabase.storage.from("book-images").getPublicUrl(path);
      return { ref: data.publicUrl, url: data.publicUrl };
    }
    return req<{ ref: string; url: string }>("/api/admin/upload-image", { method: "POST", token: args.token, body: args });
  },
};
