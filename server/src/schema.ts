import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const settings = sqliteTable("settings", {
  id: integer("id").primaryKey(),
  data: text("data").notNull(),
  adminPasswordHash: text("admin_password_hash"),
  adminSalt: text("admin_salt"),
  demoSeeded: integer("demo_seeded").notNull().default(0),
});

export const categories = sqliteTable("categories", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  description: text("description").notNull().default(""),
  sortOrder: integer("sort_order").notNull().default(0),
  active: integer("active").notNull().default(1),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
});

export const books = sqliteTable("books", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  title: text("title").notNull(),
  author: text("author").notNull().default(""),
  categoryId: integer("category_id").notNull(),
  price: integer("price").notNull().default(0),
  compareAtPrice: integer("compare_at_price"),
  stock: integer("stock").notNull().default(0),
  unlimited: integer("unlimited").notNull().default(0),
  imageRef: text("image_ref"),
  description: text("description").notNull().default(""),
  featured: integer("featured").notNull().default(0),
  latest: integer("latest").notNull().default(0),
  active: integer("active").notNull().default(1),
  demo: integer("demo").notNull().default(0),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
});

export const customers = sqliteTable("customers", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  phone: text("phone").notNull().default(""),
  passwordHash: text("password_hash").notNull(),
  salt: text("salt").notNull(),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
});

export const sessions = sqliteTable("sessions", {
  token: text("token").primaryKey(),
  customerId: integer("customer_id").notNull(),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
});

export const adminSessions = sqliteTable("admin_sessions", {
  token: text("token").primaryKey(),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
});

export const orders = sqliteTable("orders", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  orderNumber: text("order_number").notNull().unique(),
  customerId: integer("customer_id").notNull(),
  status: text("status", { enum: ["new", "processing", "shipped", "delivered", "cancelled"] }).notNull().default("new"),
  subtotal: integer("subtotal").notNull(),
  deliveryCharge: integer("delivery_charge").notNull(),
  total: integer("total").notNull(),
  paymentMethod: text("payment_method", { enum: ["cod", "online"] }).notNull(),
  customerName: text("customer_name").notNull(),
  phone: text("phone").notNull(),
  address: text("address").notNull(),
  area: text("area").notNull().default(""),
  deliveryLocation: text("delivery_location").notNull().default(""),
  cancelReason: text("cancel_reason").notNull().default(""),
  stockRestored: integer("stock_restored").notNull().default(0),
  deliveryEstimate: text("delivery_estimate").notNull().default(""),
  deliveryMessage: text("delivery_message").notNull().default(""),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
});

export const orderItems = sqliteTable("order_items", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  orderId: integer("order_id").notNull(),
  bookId: integer("book_id"),
  title: text("title").notNull(),
  author: text("author").notNull().default(""),
  price: integer("price").notNull(),
  qty: integer("qty").notNull(),
  imageRef: text("image_ref"),
});

export const returnRequests = sqliteTable("return_requests", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  orderId: integer("order_id").notNull(),
  customerId: integer("customer_id").notNull(),
  reason: text("reason").notNull(),
  status: text("status", { enum: ["requested", "approved", "rejected", "refund_paid"] }).notNull().default("requested"),
  adminNote: text("admin_note").notNull().default(""),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
});
