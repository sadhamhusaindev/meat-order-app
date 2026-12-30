import { defineAction, z, type ActionsModule, type Ctx } from "@hatch/space-sdk";
import { asc, desc, eq, gt } from "drizzle-orm";
import * as schema from "./schema";

// Starter catalog from the shop's real item list (E.V.A. Abdullah Broilers,
// Sithayankottai). Chicken varieties + eggs only — no mutton or seafood
// (owner instruction, 2026-12-29). Rates are starting values only —
// chicken rates change daily, so the owner edits today's rate in Manage.
const SEED_PRODUCTS = [
  { name: "Broiler Chicken (Whole)", tamilName: "பிராய்லர் கோழி", category: "Chicken", description: "Fresh whole broiler, cleaned & cut unga choice-la", unit: "kg" as const, price: 260, mrp: 300, imageKey: "broiler", available: 1, sortOrder: 1 },
  { name: "Chicken Curry Cut", tamilName: "கறி கட்", category: "Chicken", description: "Curry-ku ready small pieces, bone-oda", unit: "kg" as const, price: 320, mrp: 360, imageKey: "curry-cut", available: 1, sortOrder: 2 },
  { name: "Nattu Kozhi", tamilName: "நாட்டுக் கோழி", category: "Chicken", description: "Country chicken, taste-um strength-um jaasthi", unit: "kg" as const, price: 650, mrp: 720, imageKey: "nattu", available: 1, sortOrder: 3 },
  { name: "Boneless / Breast", tamilName: "எலும்பில்லாதது", category: "Chicken", description: "65, fry, grill — ellathukkum perfect", unit: "kg" as const, price: 420, mrp: 460, imageKey: "boneless", available: 1, sortOrder: 4 },
  { name: "Chicken Drumsticks", tamilName: "கால் துண்டு", category: "Chicken", description: "Leg pieces mattum, biryani & fry-ku best", unit: "kg" as const, price: 340, mrp: 380, imageKey: "drumsticks", available: 1, sortOrder: 5 },
  { name: "Chicken Wings", tamilName: "இறக்கை", category: "Chicken", description: "Fry & grill-ku super wings", unit: "kg" as const, price: 240, mrp: 280, imageKey: "wings", available: 1, sortOrder: 6 },
  { name: "Chicken Lollipop", tamilName: "லாலிபாப்", category: "Chicken", description: "Fry-ku ready lollipop pieces, starter-ku super", unit: "kg" as const, price: 360, mrp: 400, imageKey: "lollipop", available: 1, sortOrder: 7 },
  { name: "Chicken Thigh", tamilName: "தொடை", category: "Chicken", description: "Juicy thigh pieces, curry & grill-ku best", unit: "kg" as const, price: 340, mrp: 380, imageKey: "thigh", available: 1, sortOrder: 8 },
  { name: "Chicken Full Leg", tamilName: "முழு கால்", category: "Chicken", description: "Thigh + drumstick serndha full leg piece", unit: "kg" as const, price: 350, mrp: 390, imageKey: "full-leg", available: 1, sortOrder: 9 },
  { name: "Chicken Keema (Mince)", tamilName: "கொத்து கறி", category: "Chicken", description: "Keema, cutlet, samosa filling-ku ready mince", unit: "kg" as const, price: 400, mrp: 440, imageKey: "keema", available: 1, sortOrder: 10 },
  { name: "Chicken Biryani Cut", tamilName: "பிரியாணி கட்", category: "Chicken", description: "Biryani-ku periya pieces, bone-oda", unit: "kg" as const, price: 330, mrp: 370, imageKey: "biryani-cut", available: 1, sortOrder: 11 },
  { name: "Chicken 65 / Fry Cut", tamilName: "65 கட்", category: "Chicken", description: "65 & fry-ku chinna pieces", unit: "kg" as const, price: 340, mrp: 380, imageKey: "fry-cut", available: 1, sortOrder: 12 },
  { name: "Grill Chicken (Whole)", tamilName: "கிரில் கோழி", category: "Chicken", description: "Grill / tandoori-ku whole chicken, skin-oda", unit: "kg" as const, price: 300, mrp: 340, imageKey: "grill-whole", available: 1, sortOrder: 13 },
  { name: "Chicken Liver", tamilName: "ஈரல்", category: "Chicken", description: "Fresh liver, fry & curry-ku taste jaasthi", unit: "kg" as const, price: 200, mrp: 240, imageKey: "liver", available: 1, sortOrder: 14 },
  { name: "Chicken Gizzard", tamilName: "கிஸார்ட்", category: "Chicken", description: "Gizzard pieces, pepper fry-ku nalla irukkum", unit: "kg" as const, price: 180, mrp: 220, imageKey: "gizzard", available: 1, sortOrder: 15 },
  { name: "Chicken Neck", tamilName: "கழுத்து", category: "Chicken", description: "Soup & curry-ku neck pieces", unit: "kg" as const, price: 160, mrp: 200, imageKey: "neck", available: 1, sortOrder: 16 },
  { name: "Chicken Soup Pieces", tamilName: "சூப் துண்டு", category: "Chicken", description: "Bony pieces, soup-ku flavour jaasthi", unit: "kg" as const, price: 180, mrp: 220, imageKey: "soup-pieces", available: 1, sortOrder: 17 },
  { name: "Chicken Skin", tamilName: "தோல்", category: "Chicken", description: "Crispy fry-ku chicken skin", unit: "kg" as const, price: 180, mrp: 220, imageKey: "skin", available: 1, sortOrder: 18 },
  { name: "Chicken Feet", tamilName: "கால் பாதம்", category: "Chicken", description: "Cleaned feet, soup & fry-ku", unit: "kg" as const, price: 120, mrp: 160, imageKey: "feet", available: 1, sortOrder: 19 },
  { name: "Farm Eggs", tamilName: "முட்டை", category: "Eggs", description: "Fresh farm eggs, daily stock", unit: "dozen" as const, price: 72, mrp: 84, imageKey: "farm-eggs", available: 1, sortOrder: 20 },
  { name: "Nattu Kozhi Eggs", tamilName: "நாட்டுக் கோழி முட்டை", category: "Eggs", description: "Country chicken eggs, strength jaasthi", unit: "dozen" as const, price: 180, mrp: 210, imageKey: "nattu-eggs", available: 1, sortOrder: 21 },
];

const SEED_SETTINGS = {
  id: 1,
  shopName: "E.V.A. Abdullah Broilers",
  tagline: "100% Halal · Fresh Chicken Daily",
  whatsapp: "91XXXXXXXXXX" // set the shop WhatsApp number in shop settings,
  location: "Sithayankottai, Dindigul",
  deliveryCharge: 30,
  freeDeliveryAbove: 499,
  isOpen: 1,
  openNote: "Daily fresh stock · Wholesale & Retail",
};

async function ensureSeeded(ctx: Ctx) {
  const db = ctx.db<typeof schema>();
  const existing = await db.select({ id: schema.products.id }).from(schema.products).limit(1);
  if (existing.length === 0) {
    await db.insert(schema.products).values(SEED_PRODUCTS);
  }
  const s = await db.select({ id: schema.settings.id }).from(schema.settings).limit(1);
  if (s.length === 0) {
    await db.insert(schema.settings).values(SEED_SETTINGS);
  }
}

function isOwner(ctx: Ctx): boolean {
  return ctx.viewer?.isOwner === true;
}

// --- Salman PIN login -------------------------------------------------------
// Rate / orders / settings ellame PIN lock. Customer public link open panna
// rate edit panna mudiyaadhu. Salman avar phone-la PIN potta session token
// varum; andha token irundha mattum dhaan admin actions work aagum.
// PIN set pannadha varaikkum app owner (Sadham) mattum first PIN set pannalam.
const adminTokenArg = z.string().trim().max(200).optional();
const PIN_MAX_FAILS = 5;
const PIN_LOCK_MS = 15 * 60 * 1000;
const SESSION_MS = 30 * 24 * 60 * 60 * 1000;

async function sha256Hex(input: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(input));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function randomHex(bytes: number): string {
  return [...crypto.getRandomValues(new Uint8Array(bytes))]
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

async function loadSettingsRow(ctx: Ctx) {
  await ensureSeeded(ctx);
  const db = ctx.db<typeof schema>();
  const [row] = await db.select().from(schema.settings).where(eq(schema.settings.id, 1));
  if (!row) throw new Error("Shop settings kedakkala. Thirumba try pannunga.");
  return row;
}

async function pinMatches(stored: string, pin: string): Promise<boolean> {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  return (await sha256Hex(`${salt}:${pin}`)) === hash;
}

// PIN check with brute-force lockout (public link-la PIN try panna mudiyum,
// adhaan 5 thadava thappa potta 15 nimisham lock).
async function checkPin(ctx: Ctx, pin: string): Promise<boolean> {
  const row = await loadSettingsRow(ctx);
  if (!row.adminPinHash) return false;
  const now = Date.now();
  if (row.pinLockedUntil && row.pinLockedUntil.getTime() > now) {
    const mins = Math.max(1, Math.ceil((row.pinLockedUntil.getTime() - now) / 60000));
    throw new Error(`PIN lock aayiduchu da. ${mins} nimisham kalichu try pannunga.`);
  }
  const db = ctx.db<typeof schema>();
  if (await pinMatches(row.adminPinHash, pin)) {
    if (row.pinFailCount > 0) {
      await db
        .update(schema.settings)
        .set({ pinFailCount: 0, pinLockedUntil: null })
        .where(eq(schema.settings.id, 1));
    }
    return true;
  }
  const fails = row.pinFailCount + 1;
  await db
    .update(schema.settings)
    .set({
      pinFailCount: fails >= PIN_MAX_FAILS ? 0 : fails,
      pinLockedUntil: fails >= PIN_MAX_FAILS ? new Date(now + PIN_LOCK_MS) : null,
    })
    .where(eq(schema.settings.id, 1));
  if (fails >= PIN_MAX_FAILS) {
    throw new Error("PIN 5 thadava thappu da. 15 nimisham lock — apram try pannunga.");
  }
  return false;
}

async function createAdminSession(ctx: Ctx): Promise<string> {
  const db = ctx.db<typeof schema>();
  const token = randomHex(32);
  await db.insert(schema.adminSessions).values({
    tokenHash: await sha256Hex(token),
    expiresAt: new Date(Date.now() + SESSION_MS),
  });
  return token;
}

async function hasValidSession(ctx: Ctx, token: string | undefined): Promise<boolean> {
  if (!token) return false;
  const db = ctx.db<typeof schema>();
  const [session] = await db
    .select()
    .from(schema.adminSessions)
    .where(eq(schema.adminSessions.tokenHash, await sha256Hex(token)));
  return !!session && session.expiresAt.getTime() > Date.now();
}

// Admin-na: PIN login session irukkanum. PIN innum set pannala-na app owner
// (Sadham) mattum — first PIN set panna. PIN set aanadhum owner-kum PIN dhaan.
async function isAdmin(ctx: Ctx, token: string | undefined): Promise<boolean> {
  if (await hasValidSession(ctx, token)) return true;
  if (!isOwner(ctx)) return false;
  const row = await loadSettingsRow(ctx);
  return !row.adminPinHash;
}

async function requireAdmin(ctx: Ctx, token: string | undefined) {
  if (!(await isAdmin(ctx, token))) {
    throw new Error("PIN login pannunga da. Rate Salman mattum dhaan maatha mudiyum.");
  }
}

const productOut = z.object({
  id: z.number(),
  name: z.string(),
  tamilName: z.string(),
  category: z.string(),
  description: z.string(),
  unit: z.enum(["kg", "dozen", "pack"]),
  price: z.number(),
  mrp: z.number().nullable(),
  imageKey: z.string(),
  available: z.boolean(),
  sortOrder: z.number(),
});

const settingsOut = z.object({
  shopName: z.string(),
  tagline: z.string(),
  whatsapp: z.string(),
  location: z.string(),
  deliveryCharge: z.number(),
  freeDeliveryAbove: z.number(),
  isOpen: z.boolean(),
  openNote: z.string(),
});

type ProductRow = typeof schema.products.$inferSelect;
const toProduct = (p: ProductRow) => ({
  id: p.id,
  name: p.name,
  tamilName: p.tamilName,
  category: p.category,
  description: p.description,
  unit: p.unit,
  price: p.price,
  mrp: p.mrp,
  imageKey: p.imageKey,
  available: p.available === 1,
  sortOrder: p.sortOrder,
});

async function loadSettings(ctx: Ctx) {
  const db = ctx.db<typeof schema>();
  const [row] = await db.select().from(schema.settings).where(eq(schema.settings.id, 1));
  const s = row ?? SEED_SETTINGS;
  return {
    shopName: s.shopName,
    tagline: s.tagline,
    whatsapp: s.whatsapp,
    location: s.location,
    deliveryCharge: s.deliveryCharge,
    freeDeliveryAbove: s.freeDeliveryAbove,
    isOpen: s.isOpen === 1,
    openNote: s.openNote,
  };
}

// Pack price: kg packs are in grams, dozen packs in egg count.
export function packPrice(pricePerUnit: number, unit: "kg" | "dozen" | "pack", packSize: number): number {
  const base = unit === "kg" ? 1000 : unit === "dozen" ? 12 : 1;
  return Math.round((pricePerUnit * packSize) / base);
}

export const Actions = {
  getShop: defineAction({
    description: "Loads the shop catalog, settings, and whether Salman PIN login is active.",
    request: z.object({ adminToken: adminTokenArg }),
    response: z.object({
      products: z.array(productOut),
      settings: settingsOut,
      isOwner: z.boolean(),
      hasPin: z.boolean(),
      isAdmin: z.boolean(),
    }),
    async handler(ctx, args) {
      await ensureSeeded(ctx);
      const db = ctx.db<typeof schema>();
      const rows = await db
        .select()
        .from(schema.products)
        .orderBy(asc(schema.products.sortOrder), asc(schema.products.id));
      const settingsRow = await loadSettingsRow(ctx);
      const admin = await isAdmin(ctx, args.adminToken);
      return {
        products: rows.filter((p) => admin || p.available === 1).map(toProduct),
        settings: await loadSettings(ctx),
        isOwner: isOwner(ctx),
        hasPin: !!settingsRow.adminPinHash,
        isAdmin: admin,
      };
    },
  }),

  verifyPin: defineAction({
    description: "Salman PIN login — correct PIN-na rate/orders unlock panna session token tharum.",
    request: z.object({ pin: z.string().trim().regex(/^\d{4,6}$/, "PIN 4-6 number dhaan da") }),
    response: z.object({ adminToken: z.string() }),
    async handler(ctx, args) {
      const row = await loadSettingsRow(ctx);
      if (!row.adminPinHash) {
        throw new Error("PIN innum set pannala da. Sadham app-la irundhu first PIN set pannanum.");
      }
      if (!(await checkPin(ctx, args.pin))) {
        throw new Error("PIN thappu da. Correct PIN podunga.");
      }
      return { adminToken: await createAdminSession(ctx) };
    },
  }),

  setAdminPin: defineAction({
    description: "Sets or changes Salman PIN (first time app owner only; later current PIN or owner reset).",
    request: z.object({
      pin: z.string().trim().regex(/^\d{4,6}$/, "PIN 4-6 number dhaan da"),
      currentPin: z.string().trim().max(6).optional(),
      adminToken: adminTokenArg,
    }),
    response: z.object({ adminToken: z.string() }),
    async handler(ctx, args) {
      const row = await loadSettingsRow(ctx);
      if (!row.adminPinHash) {
        // First PIN: Sadham (app owner) mattum set panni Salman-ku sollanum.
        // Illana customer yaravadhu PIN set panni shop-a lock panniduvaanga.
        if (!isOwner(ctx)) {
          throw new Error("First PIN Sadham mattum dhaan set panna mudiyum da.");
        }
      } else if (!isOwner(ctx)) {
        // PIN change: ipo irukura PIN theriyanum.
        if (!args.currentPin || !(await checkPin(ctx, args.currentPin))) {
          throw new Error("Ipo irukura PIN correct-a podunga da.");
        }
      }
      // Owner (Sadham) reset: PIN marandhutta recovery. Customer-ku idhu illa.
      const salt = randomHex(16);
      const db = ctx.db<typeof schema>();
      await db
        .update(schema.settings)
        .set({
          adminPinHash: `${salt}:${await sha256Hex(`${salt}:${args.pin}`)}`,
          pinFailCount: 0,
          pinLockedUntil: null,
        })
        .where(eq(schema.settings.id, 1));
      // Pazhaya login ellame cancel — pudhu PIN-la thirumba login pannanum.
      await db.delete(schema.adminSessions);
      ctx.invalidateQueries();
      return { adminToken: await createAdminSession(ctx) };
    },
  }),

  logoutAdmin: defineAction({
    description: "Locks rate/orders on this device by cancelling the PIN session.",
    request: z.object({ adminToken: adminTokenArg }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      if (args.adminToken) {
        const db = ctx.db<typeof schema>();
        await db
          .delete(schema.adminSessions)
          .where(eq(schema.adminSessions.tokenHash, await sha256Hex(args.adminToken)));
      }
      return { ok: true };
    },
  }),

  getOrderAlerts: defineAction({
    description: "Salman-ku pudhu order notification: last paatha order-ku apram vandha orders (PIN login venum).",
    request: z.object({
      adminToken: adminTokenArg,
      afterId: z.number().int().min(0).default(0),
    }),
    response: z.object({
      latestId: z.number(),
      newCount: z.number(),
      newOrders: z.array(
        z.object({
          id: z.number(),
          customerName: z.string(),
          total: z.number(),
          fulfilment: z.enum(["pickup", "delivery"]),
          createdAt: z.string(),
        }),
      ),
    }),
    async handler(ctx, args) {
      await requireAdmin(ctx, args.adminToken);
      const db = ctx.db<typeof schema>();
      const [latest] = await db
        .select({ id: schema.orders.id })
        .from(schema.orders)
        .orderBy(desc(schema.orders.id))
        .limit(1);
      const fresh = await db
        .select()
        .from(schema.orders)
        .where(gt(schema.orders.id, args.afterId))
        .orderBy(desc(schema.orders.id))
        .limit(20);
      return {
        latestId: latest?.id ?? 0,
        newCount: fresh.filter((o) => o.status === "new").length,
        newOrders: fresh.map((o) => ({
          id: o.id,
          customerName: o.customerName,
          total: o.total,
          fulfilment: o.fulfilment,
          createdAt: o.createdAt.toISOString(),
        })),
      };
    },
  }),

  placeOrder: defineAction({
    description: "Places a chicken order, prices it from the catalog, and returns the order summary for WhatsApp.",
    request: z.object({
      customerName: z.string().trim().min(1, "Peru podunga").max(80),
      phone: z.string().trim().min(10, "Correct phone number podunga").max(15),
      fulfilment: z.enum(["pickup", "delivery"]),
      address: z.string().trim().max(300).default(""),
      cutPreference: z.string().trim().max(80).default(""),
      note: z.string().trim().max(300).default(""),
      items: z
        .array(
          z.object({
            productId: z.number().int().positive(),
            packSize: z.number().int().positive().max(10000),
            packLabel: z.string().trim().min(1).max(30),
            quantity: z.number().int().min(1).max(50),
          }),
        )
        .min(1, "Cart empty-a irukku")
        .max(30),
    }),
    response: z.object({
      orderId: z.number(),
      subtotal: z.number(),
      deliveryCharge: z.number(),
      total: z.number(),
      lines: z.array(
        z.object({
          productName: z.string(),
          packLabel: z.string(),
          quantity: z.number(),
          lineTotal: z.number(),
        }),
      ),
    }),
    async handler(ctx, args) {
      await ensureSeeded(ctx);
      const db = ctx.db<typeof schema>();
      const settingsRow = await loadSettings(ctx);
      if (!settingsRow.isOpen) throw new Error("Shop ipo closed da. Konjam neram kalichu try pannunga.");
      if (args.fulfilment === "delivery" && !args.address) {
        throw new Error("Delivery-ku address podunga.");
      }
      const catalog = await db.select().from(schema.products);
      const byId = new Map(catalog.map((p) => [p.id, p]));
      const lines = args.items.map((item) => {
        const product = byId.get(item.productId);
        if (!product || product.available !== 1 || (product.category !== "Chicken" && product.category !== "Eggs")) {
          throw new Error("Oru item ipo stock illa. Cart-a refresh pannunga.");
        }
        const unitPrice = packPrice(product.price, product.unit, item.packSize);
        return {
          productName: product.name,
          packLabel: item.packLabel,
          quantity: item.quantity,
          lineTotal: unitPrice * item.quantity,
        };
      });
      const subtotal = lines.reduce((sum, l) => sum + l.lineTotal, 0);
      const deliveryCharge =
        args.fulfilment === "delivery" && subtotal < settingsRow.freeDeliveryAbove
          ? settingsRow.deliveryCharge
          : 0;
      const total = subtotal + deliveryCharge;
      const [order] = await db
        .insert(schema.orders)
        .values({
          customerName: args.customerName,
          phone: args.phone,
          fulfilment: args.fulfilment,
          address: args.address,
          cutPreference: args.cutPreference,
          note: args.note,
          subtotal,
          deliveryCharge,
          total,
          status: "new",
        })
        .returning();
      if (!order) throw new Error("Order save aagala. Thirumba try pannunga.");
      await db.insert(schema.orderItems).values(
        lines.map((l) => ({
          orderId: order.id,
          productName: l.productName,
          packLabel: l.packLabel,
          quantity: l.quantity,
          lineTotal: l.lineTotal,
        })),
      );
      ctx.invalidateQueries();
      return { orderId: order.id, subtotal, deliveryCharge, total, lines };
    },
  }),

  listOrders: defineAction({
    description: "Lists recent orders for Salman (PIN login), newest first.",
    request: z.object({ limit: z.number().int().positive().max(100).default(50), adminToken: adminTokenArg }),
    response: z.object({
      orders: z.array(
        z.object({
          id: z.number(),
          customerName: z.string(),
          phone: z.string(),
          fulfilment: z.enum(["pickup", "delivery"]),
          address: z.string(),
          cutPreference: z.string(),
          note: z.string(),
          subtotal: z.number(),
          deliveryCharge: z.number(),
          total: z.number(),
          status: z.enum(["new", "confirmed", "preparing", "done", "cancelled"]),
          createdAt: z.string(),
          items: z.array(
            z.object({
              productName: z.string(),
              packLabel: z.string(),
              quantity: z.number(),
              lineTotal: z.number(),
            }),
          ),
        }),
      ),
    }),
    async handler(ctx, args) {
      await requireAdmin(ctx, args.adminToken);
      const db = ctx.db<typeof schema>();
      const rows = await db
        .select()
        .from(schema.orders)
        .orderBy(desc(schema.orders.id))
        .limit(args.limit);
      const items = await db.select().from(schema.orderItems).orderBy(asc(schema.orderItems.id));
      return {
        orders: rows.map((o) => ({
          id: o.id,
          customerName: o.customerName,
          phone: o.phone,
          fulfilment: o.fulfilment,
          address: o.address,
          cutPreference: o.cutPreference,
          note: o.note,
          subtotal: o.subtotal,
          deliveryCharge: o.deliveryCharge,
          total: o.total,
          status: o.status,
          createdAt: o.createdAt.toISOString(),
          items: items
            .filter((i) => i.orderId === o.id)
            .map((i) => ({
              productName: i.productName,
              packLabel: i.packLabel,
              quantity: i.quantity,
              lineTotal: i.lineTotal,
            })),
        })),
      };
    },
  }),

  updateOrderStatus: defineAction({
    description: "Updates an order's status (Salman PIN login only).",
    request: z.object({
      orderId: z.number().int().positive(),
      status: z.enum(["new", "confirmed", "preparing", "done", "cancelled"]),
      adminToken: adminTokenArg,
    }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      await requireAdmin(ctx, args.adminToken);
      const db = ctx.db<typeof schema>();
      await db
        .update(schema.orders)
        .set({ status: args.status })
        .where(eq(schema.orders.id, args.orderId));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  updateProduct: defineAction({
    description: "Edits a product's rate, MRP or availability (Salman PIN login only).",
    request: z.object({
      id: z.number().int().positive(),
      price: z.number().int().min(1).max(100000),
      mrp: z.number().int().min(0).max(100000).nullable(),
      available: z.boolean(),
      adminToken: adminTokenArg,
    }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      await requireAdmin(ctx, args.adminToken);
      const db = ctx.db<typeof schema>();
      await db
        .update(schema.products)
        .set({ price: args.price, mrp: args.mrp, available: args.available ? 1 : 0 })
        .where(eq(schema.products.id, args.id));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  addProduct: defineAction({
    description: "Adds a new product to the catalog (Salman PIN login only).",
    request: z.object({
      name: z.string().trim().min(1).max(80),
      tamilName: z.string().trim().max(80).default(""),
      category: z.enum(["Chicken", "Eggs"]).default("Chicken"),
      description: z.string().trim().max(200).default(""),
      unit: z.enum(["kg", "dozen"]).default("kg"),
      price: z.number().int().min(1).max(100000),
      adminToken: adminTokenArg,
    }),
    response: z.object({ id: z.number() }),
    async handler(ctx, args) {
      await requireAdmin(ctx, args.adminToken);
      const db = ctx.db<typeof schema>();
      const rows = await db.select({ sortOrder: schema.products.sortOrder }).from(schema.products);
      const nextSort = rows.reduce((m, r) => Math.max(m, r.sortOrder), 0) + 1;
      const [inserted] = await db
        .insert(schema.products)
        .values({ ...args, mrp: null, imageKey: "", available: 1, sortOrder: nextSort })
        .returning();
      if (!inserted) throw new Error("Product add aagala.");
      ctx.invalidateQueries();
      return { id: inserted.id };
    },
  }),

  deleteProduct: defineAction({
    description: "Removes a product from the catalog (Salman PIN login only).",
    request: z.object({ id: z.number().int().positive(), adminToken: adminTokenArg }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      await requireAdmin(ctx, args.adminToken);
      const db = ctx.db<typeof schema>();
      await db.delete(schema.products).where(eq(schema.products.id, args.id));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  updateSettings: defineAction({
    description: "Updates shop settings: WhatsApp number, delivery charge, open/closed (Salman PIN login only).",
    request: z.object({
      shopName: z.string().trim().min(1).max(80),
      whatsapp: z.string().trim().min(10).max(15),
      location: z.string().trim().max(120),
      deliveryCharge: z.number().int().min(0).max(1000),
      freeDeliveryAbove: z.number().int().min(0).max(100000),
      isOpen: z.boolean(),
      openNote: z.string().trim().max(160),
      adminToken: adminTokenArg,
    }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      await requireAdmin(ctx, args.adminToken);
      await ensureSeeded(ctx);
      const db = ctx.db<typeof schema>();
      await db
        .update(schema.settings)
        .set({
          shopName: args.shopName,
          whatsapp: args.whatsapp.replace(/\D/g, ""),
          location: args.location,
          deliveryCharge: args.deliveryCharge,
          freeDeliveryAbove: args.freeDeliveryAbove,
          isOpen: args.isOpen ? 1 : 0,
          openNote: args.openNote,
        })
        .where(eq(schema.settings.id, 1));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),
} satisfies ActionsModule;
