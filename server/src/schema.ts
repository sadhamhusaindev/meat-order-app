import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const products = sqliteTable("products", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  tamilName: text("tamil_name").notNull().default(""),
  category: text("category").notNull(),
  description: text("description").notNull().default(""),
  unit: text("unit", { enum: ["kg", "dozen", "pack"] }).notNull().default("kg"),
  price: integer("price").notNull(),
  mrp: integer("mrp"),
  imageKey: text("image_key").notNull().default(""),
  available: integer("available").notNull().default(1),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const settings = sqliteTable("settings", {
  id: integer("id").primaryKey(),
  shopName: text("shop_name").notNull(),
  tagline: text("tagline").notNull().default(""),
  whatsapp: text("whatsapp").notNull(),
  location: text("location").notNull().default(""),
  deliveryCharge: integer("delivery_charge").notNull().default(30),
  freeDeliveryAbove: integer("free_delivery_above").notNull().default(499),
  isOpen: integer("is_open").notNull().default(1),
  openNote: text("open_note").notNull().default(""),
  // Salman (shop owner) PIN: "salt:sha256(salt+pin)". Empty = PIN innum set pannala.
  adminPinHash: text("admin_pin_hash").notNull().default(""),
  pinFailCount: integer("pin_fail_count").notNull().default(0),
  pinLockedUntil: integer("pin_locked_until", { mode: "timestamp_ms" }),
});

// PIN login sessions — Salman oda phone-la rate/orders unlock panna.
// Token oda hash mattum dhaan store aagum, raw token client kitta mattum.
export const adminSessions = sqliteTable("admin_sessions", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  tokenHash: text("token_hash").notNull(),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
  expiresAt: integer("expires_at", { mode: "timestamp_ms" }).notNull(),
});

export const orders = sqliteTable("orders", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  customerName: text("customer_name").notNull(),
  phone: text("phone").notNull(),
  fulfilment: text("fulfilment", { enum: ["pickup", "delivery"] })
    .notNull()
    .default("pickup"),
  address: text("address").notNull().default(""),
  cutPreference: text("cut_preference").notNull().default(""),
  note: text("note").notNull().default(""),
  subtotal: integer("subtotal").notNull(),
  deliveryCharge: integer("delivery_charge").notNull().default(0),
  total: integer("total").notNull(),
  status: text("status", {
    enum: ["new", "confirmed", "preparing", "done", "cancelled"],
  })
    .notNull()
    .default("new"),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const orderItems = sqliteTable("order_items", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  orderId: integer("order_id").notNull(),
  productName: text("product_name").notNull(),
  packLabel: text("pack_label").notNull(),
  quantity: integer("quantity").notNull(),
  lineTotal: integer("line_total").notNull(),
});
