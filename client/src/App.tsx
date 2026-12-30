import { useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  BadgeCheck,
  Bell,
  BellRing,
  Bike,
  Check,
  ClipboardList,
  Copy,
  Drumstick,
  Egg,
  KeyRound,
  Download,
  Lock,
  MapPin,
  MessageCircle,
  Minus,
  Phone,
  Plus,
  Search,
  Settings2,
  Share,
  ShieldCheck,
  ShoppingBasket,
  Smartphone,
  Store,
  Trash2,
  Truck,
  X,
} from "lucide-react";
import { actionFields } from "@hatch/space-sdk/fields" with { type: "macro" };
import type { Actions } from "../../server/src/actions";
import { api, type ApiResponse } from "./api";

const FIELDS = actionFields<typeof Actions>();

import logoImg from "./assets/logo.jpg";
import broilerImg from "./assets/products/broiler.jpg";
import curryCutImg from "./assets/products/curry-cut.jpg";
import nattuImg from "./assets/products/nattu.jpg";
import bonelessImg from "./assets/products/boneless.jpg";
import drumsticksImg from "./assets/products/drumsticks.jpg";
import wingsImg from "./assets/products/wings.jpg";
import lollipopImg from "./assets/products/lollipop.jpg";
import thighImg from "./assets/products/thigh.jpg";
import fullLegImg from "./assets/products/full-leg.jpg";
import keemaImg from "./assets/products/keema.jpg";
import biryaniCutImg from "./assets/products/biryani-cut.jpg";
import fryCutImg from "./assets/products/fry-cut.jpg";
import grillWholeImg from "./assets/products/grill-whole.jpg";
import liverImg from "./assets/products/liver.jpg";
import gizzardImg from "./assets/products/gizzard.jpg";
import neckImg from "./assets/products/neck.jpg";
import soupPiecesImg from "./assets/products/soup-pieces.jpg";
import skinImg from "./assets/products/skin.jpg";
import feetImg from "./assets/products/feet.jpg";
import farmEggsImg from "./assets/products/farm-eggs.jpg";
import nattuEggsImg from "./assets/products/nattu-eggs.jpg";

// Ovvoru cutting-kum andha cutting photo dhaan (user instruction 2026-12-29:
// "atha atha cutting etha mathiri picture add pannu"). Chicken varieties +
// eggs mattum dhaan — mutton / seafood kedayadhu.
const PRODUCT_IMAGES: Record<string, string> = {
  broiler: broilerImg,
  "curry-cut": curryCutImg,
  nattu: nattuImg,
  boneless: bonelessImg,
  drumsticks: drumsticksImg,
  wings: wingsImg,
  lollipop: lollipopImg,
  thigh: thighImg,
  "full-leg": fullLegImg,
  keema: keemaImg,
  "biryani-cut": biryaniCutImg,
  "fry-cut": fryCutImg,
  "grill-whole": grillWholeImg,
  liver: liverImg,
  gizzard: gizzardImg,
  neck: neckImg,
  "soup-pieces": soupPiecesImg,
  skin: skinImg,
  feet: feetImg,
  "farm-eggs": farmEggsImg,
  "nattu-eggs": nattuEggsImg,
};

// Pazhaya DB row-la imageKey empty-na pera vechu correct cutting photo edukku.
// Salman pudhu item add pannaalum peru match aana photo varum.
function productImage(product: { name: string; imageKey: string; category: string }): string | null {
  const byKey = PRODUCT_IMAGES[product.imageKey];
  if (byKey) return byKey;
  const n = product.name.toLowerCase();
  const rules: [RegExp, string][] = [
    [/lollipop/, "lollipop"],
    [/biryani/, "biryani-cut"],
    [/65|fry cut/, "fry-cut"],
    [/keema|mince/, "keema"],
    [/liver/, "liver"],
    [/gizzard/, "gizzard"],
    [/neck/, "neck"],
    [/soup/, "soup-pieces"],
    [/skin/, "skin"],
    [/feet|foot/, "feet"],
    [/nattu.*egg|egg.*nattu|country.*egg/, "nattu-eggs"],
    [/egg/, "farm-eggs"],
    [/nattu|country/, "nattu"],
    [/drumstick/, "drumsticks"],
    [/wing/, "wings"],
    [/full leg|leg quarter/, "full-leg"],
    [/thigh/, "thigh"],
    [/boneless|breast/, "boneless"],
    [/curry/, "curry-cut"],
    [/grill|tandoori/, "grill-whole"],
    [/whole|broiler/, "broiler"],
  ];
  for (const [re, key] of rules) {
    if (re.test(n)) return PRODUCT_IMAGES[key] ?? null;
  }
  return product.category === "Eggs" ? farmEggsImg : null;
}
const CATEGORY_ICONS: Record<string, typeof Drumstick> = {
  Chicken: Drumstick,
  Eggs: Egg,
};
const CATEGORIES = ["All", "Chicken", "Eggs"] as const;
const categoryIcon = (category: string) => CATEGORY_ICONS[category] ?? Drumstick;

type Shop = ApiResponse<typeof api, "getShop">;
type Product = Shop["products"][number];
type Settings = Shop["settings"];
type Order = ApiResponse<typeof api, "listOrders">["orders"][number];

type Pack = { size: number; label: string };
const PACKS: Record<Product["unit"], Pack[]> = {
  kg: [
    { size: 500, label: "500g" },
    { size: 1000, label: "1kg" },
    { size: 2000, label: "2kg" },
  ],
  dozen: [
    { size: 6, label: "6 eggs" },
    { size: 12, label: "12 eggs" },
    { size: 30, label: "30 eggs" },
  ],
  pack: [{ size: 1, label: "1 pack" }],
};

function packPrice(product: Product, packSize: number): number {
  const base = product.unit === "kg" ? 1000 : product.unit === "dozen" ? 12 : 1;
  return Math.round((product.price * packSize) / base);
}
function packMrp(product: Product, packSize: number): number | null {
  if (!product.mrp) return null;
  const base = product.unit === "kg" ? 1000 : product.unit === "dozen" ? 12 : 1;
  return Math.round((product.mrp * packSize) / base);
}
const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;

type CartLine = { productId: number; packSize: number; packLabel: string; qty: number };
type Cart = Record<string, CartLine>;
const cartKey = (productId: number, packSize: number) => `${productId}:${packSize}`;

const CUT_OPTIONS = ["Curry cut", "Biryani cut", "Small pieces", "Whole (cut venaam)", "Skin-oda", "Skin illaama"];

// Salman PIN login token + last paatha order id — indha device-la mattum store aagum.
const TOKEN_KEY = "eva-anna-token";
const LAST_ORDER_KEY = "eva-last-order-id";
const store = {
  get(key: string): string | null {
    try { return localStorage.getItem(key); } catch { return null; }
  },
  set(key: string, value: string) {
    try { localStorage.setItem(key, value); } catch { /* ignore */ }
  },
  remove(key: string) {
    try { localStorage.removeItem(key); } catch { /* ignore */ }
  },
};

// Pudhu order alert sound — rendu beep. Browser block panna silent-a poayidum,
// banner + vibration kandippa varum.
function playAlertSound() {
  try {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    const ctx = new AC();
    void ctx.resume();
    [880, 1174].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = freq;
      osc.type = "sine";
      gain.gain.setValueAtTime(0.25, ctx.currentTime + i * 0.22);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.22 + 0.2);
      osc.connect(gain).connect(ctx.destination);
      osc.start(ctx.currentTime + i * 0.22);
      osc.stop(ctx.currentTime + i * 0.22 + 0.22);
    });
  } catch { /* sound block aana paravaala */ }
}

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: string }>;
};
const isStandaloneApp = () =>
  window.matchMedia?.("(display-mode: standalone)").matches ||
  (navigator as unknown as { standalone?: boolean }).standalone === true;

type NewOrderAlert = { id: number; customerName: string; total: number; fulfilment: "pickup" | "delivery" };

export function App() {
  const queryClient = useQueryClient();
  const [adminToken, setAdminToken] = useState<string | null>(() => store.get(TOKEN_KEY));
  const shop = useQuery({
    queryKey: ["shop", adminToken],
    queryFn: () => api.getShop({ adminToken: adminToken ?? undefined }),
  });
  const [view, setView] = useState<"shop" | "orders" | "manage">("shop");
  const [pinOpen, setPinOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [installOpen, setInstallOpen] = useState(false);
  const [installDismissed, setInstallDismissed] = useState(() => store.get("eva-install-dismissed") === "1");
  const [standalone] = useState(isStandaloneApp);
  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setInstallPrompt(null);
      setInstallOpen(false);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);
  const [alertOrders, setAlertOrders] = useState<NewOrderAlert[]>([]);
  const [newBadge, setNewBadge] = useState(0);
  const [lastSeenId, setLastSeenId] = useState<number>(() => { const v = store.get(LAST_ORDER_KEY); return v === null ? -1 : Number(v) || 0; });
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>("All");
  const [cart, setCart] = useState<Cart>({});
  const [cartOpen, setCartOpen] = useState(false);
  const [placed, setPlaced] = useState<{ orderId: number; total: number } | null>(null);
  const productsRef = useRef<HTMLDivElement>(null);

  const unlocked = shop.data?.isAdmin === true;

  // Salman login-la irundha 8 second-ku oru thadava pudhu order check pannum.
  // Pudhu order vandha banner + sound + vibration + phone notification.
  const alerts = useQuery({
    queryKey: ["order-alerts", adminToken, lastSeenId],
    queryFn: () => api.getOrderAlerts({ adminToken: adminToken ?? undefined, afterId: Math.max(0, lastSeenId) }),
    enabled: unlocked,
    refetchInterval: 8000,
  });
  const alertsData = alerts.data;
  useEffect(() => {
    if (!alertsData) return;
    if (lastSeenId < 0) {
      // First time: pazhaya order-ku ellam alert poda venaam, baseline mattum.
      setLastSeenId(alertsData.latestId);
      store.set(LAST_ORDER_KEY, String(alertsData.latestId));
      return;
    }
    if (alertsData.newOrders.length > 0) {
      setAlertOrders(alertsData.newOrders);
      setNewBadge((b) => b + alertsData.newOrders.length);
      setLastSeenId(alertsData.latestId);
      store.set(LAST_ORDER_KEY, String(alertsData.latestId));
      playAlertSound();
      try { navigator.vibrate?.([200, 100, 200]); } catch { /* ignore */ }
      try {
        if ("Notification" in window && Notification.permission === "granted") {
          const first = alertsData.newOrders[0];
          if (first) {
            new Notification("🔔 Pudhu order vandhurukku!", {
              body: `#${first.id} · ${first.customerName} · ${inr(first.total)} · ${first.fulfilment === "delivery" ? "Home delivery" : "Shop pickup"}`,
            });
          }
        }
      } catch { /* notification block aana banner irukku */ }
      queryClient.invalidateQueries({ queryKey: ["orders"] });
    }
  }, [alertsData, lastSeenId, queryClient]);

  // Token expire / PIN change aana pazhaya token-a clean pannidu.
  useEffect(() => {
    if (adminToken && shop.data && !shop.data.isAdmin && shop.data.hasPin) {
      setAdminToken(null);
      store.remove(TOKEN_KEY);
      setView("shop");
    }
  }, [adminToken, shop.data]);

  const saveToken = (token: string) => {
    setAdminToken(token);
    store.set(TOKEN_KEY, token);
  };
  const lockNow = () => {
    if (adminToken) void api.logoutAdmin({ adminToken }).catch(() => {});
    setAdminToken(null);
    store.remove(TOKEN_KEY);
    setView("shop");
    setAlertOrders([]);
    setNewBadge(0);
  };

  const data = shop.data;
  const cartLines = useMemo(() => Object.values(cart).filter((l) => l.qty > 0), [cart]);
  const cartCount = cartLines.reduce((s, l) => s + l.qty, 0);
  const cartTotal = useMemo(() => {
    if (!data) return 0;
    const byId = new Map(data.products.map((p) => [p.id, p]));
    return cartLines.reduce((sum, l) => {
      const p = byId.get(l.productId);
      return p ? sum + packPrice(p, l.packSize) * l.qty : sum;
    }, 0);
  }, [cartLines, data]);

  const setQty = (product: Product, pack: Pack, qty: number) => {
    setCart((prev) => {
      const key = cartKey(product.id, pack.size);
      const next = { ...prev };
      if (qty <= 0) delete next[key];
      else next[key] = { productId: product.id, packSize: pack.size, packLabel: pack.label, qty };
      return next;
    });
  };

  if (shop.isPending) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--bg)] text-[var(--text)]">
        <p className="font-[family-name:var(--font-display)] text-xl font-bold">Shop load aagudhu…</p>
      </div>
    );
  }
  if (shop.error || !data) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-[var(--bg)] px-6 text-center text-[var(--text)]">
        <p className="font-[family-name:var(--font-display)] text-xl font-bold">Shop open aagala da</p>
        <button
          type="button"
          onClick={() => shop.refetch()}
          className="rounded-full bg-[var(--accent)] px-5 py-2 font-semibold text-[var(--on-accent)]"
        >
          Thirumba try pannu
        </button>
      </div>
    );
  }

  const { settings, isOwner, hasPin } = data;
  const visibleProducts = data.products.filter((p) => p.available);
  const filtered = visibleProducts.filter((p) => {
    if (category !== "All" && p.category !== category) return false;
    const q = search.trim().toLowerCase();
    return (
      !q ||
      p.name.toLowerCase().includes(q) ||
      p.tamilName.includes(search.trim()) ||
      p.category.toLowerCase().includes(q)
    );
  });

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      {/* Sticky header: location / search / cart */}
      <header className="sticky top-0 z-30 bg-[var(--accent-deep)] text-white shadow-md">
        <div className="pt-safe">
          <div className="mx-auto max-w-6xl px-4 pb-3 pt-3">
            <div className="flex items-start justify-between gap-3">
              <img src={logoImg} alt="E.V.A. Abdullah Broilers logo" className="h-12 w-12 shrink-0 rounded-full ring-2 ring-amber-400/70 sm:h-14 sm:w-14" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 text-xs font-medium text-amber-200">
                  <MapPin size={14} aria-hidden />
                  <span>{settings.location}</span>
                  <span
                    className={`ml-1 rounded-full px-2 py-0.5 text-[11px] font-bold ${
                      settings.isOpen ? "bg-[var(--green)] text-white" : "bg-red-600 text-white"
                    }`}
                  >
                    {settings.isOpen ? "OPEN" : "CLOSED"}
                  </span>
                </div>
                <h1 className="font-[family-name:var(--font-display)] text-xl font-extrabold leading-tight sm:text-2xl">
                  {settings.shopName}
                </h1>
                <p className="text-xs text-white/80">{settings.tagline}</p>
              </div>
              <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
                <button
                  type="button"
                  onClick={() => setShareOpen(true)}
                  aria-label="Shop details share pannu"
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-white/15 sm:h-11 sm:w-11"
                >
                  <Share size={20} aria-hidden />
                </button>
                <a
                  href={`tel:+${settings.whatsapp}`}
                  aria-label="Shop-ku call pannu"
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-white/15 sm:h-11 sm:w-11"
                >
                  <Phone size={20} aria-hidden />
                </a>
                <button
                  type="button"
                  aria-label={`Cart open pannu, ${cartCount} items`}
                  onClick={() => setCartOpen(true)}
                  className="relative flex h-10 w-10 items-center justify-center rounded-full bg-[var(--saffron)] text-[#3a1c00] sm:h-11 sm:w-11"
                >
                  <ShoppingBasket size={22} aria-hidden />
                  {cartCount > 0 && (
                    <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-white px-1 text-[11px] font-extrabold text-[var(--accent)]">
                      {cartCount}
                    </span>
                  )}
                </button>
              </div>
            </div>
            <div className="relative mt-3">
              <Search size={18} aria-hidden className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--dim)]" />
              <input
                aria-label="Item search pannu"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Lollipop, liver, egg, nattu kozhi thedu…"
                className="w-full rounded-full bg-white py-2.5 pl-10 pr-4 text-sm text-[#2a1210] outline-none placeholder:text-[#9a7b72]"
              />
            </div>
            {unlocked && (
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <span className="flex items-center gap-1.5 rounded-full bg-[var(--green)] px-3 py-1.5 text-xs font-extrabold text-white">
                  <ShieldCheck size={14} aria-hidden /> Owner Mode — Salman
                </span>
                {!hasPin && (
                  <button
                    type="button"
                    onClick={() => setPinOpen(true)}
                    aria-label="Salman PIN set pannu"
                    className="flex items-center gap-1.5 rounded-full bg-amber-400 px-3 py-1.5 text-xs font-extrabold text-[#3a1c00]"
                  >
                    <KeyRound size={14} aria-hidden /> PIN set pannu
                  </button>
                )}
                <span className="text-xs font-medium text-white/75">
                  {view === "orders" ? "Orders paakuringa" : view === "manage" ? "Rate set pandringa" : "Customer view preview"}
                </span>
              </div>
            )}
          </div>
        </div>
      </header>

      {view === "orders" && unlocked ? (
        <OrdersView adminToken={adminToken} />
      ) : view === "manage" && unlocked ? (
        <ManageView
          products={data.products}
          settings={settings}
          adminToken={adminToken}
          hasPin={hasPin}
          onOpenPin={() => setPinOpen(true)}
          onTokenChange={saveToken}
        />
      ) : (
        <main className={`mx-auto max-w-6xl px-4 ${cartCount > 0 ? "pb-44" : "pb-28"}`}>
          {!standalone && !installDismissed && (
            <section aria-label="App install" className="mt-4 flex items-center gap-3 rounded-3xl bg-[var(--surface)] px-4 py-3 shadow-sm ring-1 ring-[var(--border)]">
              <img src={logoImg} alt="" aria-hidden className="h-12 w-12 shrink-0 rounded-2xl" />
              <div className="min-w-0 flex-1">
                <p className="font-[family-name:var(--font-display)] font-extrabold leading-tight">EVA Chicken app-a home screen-la add pannunga</p>
                <p className="text-xs text-[var(--dim)]">Apram app mathiri oru tap-la open aagum, order seekiram podalam.</p>
              </div>
              <button
                type="button"
                onClick={() => setInstallOpen(true)}
                aria-label="Home screen-la app add pannu"
                className="flex shrink-0 items-center gap-1.5 rounded-full bg-[var(--accent)] px-4 py-2.5 text-sm font-extrabold text-[var(--on-accent)]"
              >
                <Download size={16} aria-hidden /> Install
              </button>
              <button
                type="button"
                aria-label="Install banner close pannu"
                onClick={() => {
                  setInstallDismissed(true);
                  store.set("eva-install-dismissed", "1");
                }}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--surface-alt)] text-[var(--dim)]"
              >
                <X size={15} aria-hidden />
              </button>
            </section>
          )}

          {/* Hero banner */}
          <section className="relative mt-4 overflow-hidden rounded-3xl bg-[#3d0d18] shadow-sm">
            <img src={curryCutImg} alt="Fresh chicken curry cut pieces" className="absolute inset-0 h-full w-full object-cover object-right" />
            <div aria-hidden className="absolute inset-0 bg-gradient-to-r from-[#3d0d18] via-[#5c1220]/90 to-[#5c1220]/20" />
            <div className="relative flex min-h-52 max-w-[78%] flex-col justify-center px-5 py-5 text-white sm:min-h-60 sm:max-w-md">
              <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-amber-300">
                <BadgeCheck size={15} aria-hidden /> 100% Halal · Fresh daily
              </p>
              <h2 className="mt-1 max-w-[16rem] font-[family-name:var(--font-display)] text-[26px] font-extrabold leading-tight sm:max-w-md sm:text-4xl">
                Fresh chicken & eggs, veetukke order pannunga
              </h2>
              <p className="mt-1 text-sm text-white/85">{settings.openNote}</p>
              <div className="mt-3 flex flex-wrap gap-2 text-xs font-semibold">
                <span className="flex items-center gap-1 rounded-full bg-white/20 px-2.5 py-1">
                  <Truck size={14} aria-hidden /> Pickup &amp; home delivery
                </span>
                <span className="flex items-center gap-1 rounded-full bg-white/20 px-2.5 py-1">
                  <Bike size={14} aria-hidden /> Wholesale &amp; function orders
                </span>
              </div>
            </div>
          </section>

          {!settings.isOpen && (
            <p role="status" className="mt-4 rounded-2xl bg-red-100 px-4 py-3 text-sm font-semibold text-red-800 dark:bg-red-950 dark:text-red-200">
              Shop ipo closed da. Order poda mudiyaadhu — call panni kelunga: {settings.whatsapp.replace(/^91/, "")}
            </p>
          )}

          {/* Products */}
          <section ref={productsRef} aria-label="Products" className="mt-7 scroll-mt-44">
            <div className="flex items-end justify-between gap-3">
              <h2 className="font-[family-name:var(--font-display)] text-xl font-extrabold">
                {category === "Eggs" ? "Fresh Eggs · முட்டை" : category === "Chicken" ? "Fresh Chicken · கோழி" : "Chicken & Eggs · கோழி & முட்டை"}
              </h2>
              <p className="text-xs font-medium text-[var(--dim)]">Rate daily maarum · inniki rate dhaan idhu</p>
            </div>
            <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Category filter">
              {CATEGORIES.map((c) => {
                const Icon = c === "Eggs" ? Egg : Drumstick;
                const count = c === "All" ? visibleProducts.length : visibleProducts.filter((p) => p.category === c).length;
                return (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setCategory(c)}
                    aria-pressed={category === c}
                    className={`flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-bold ring-1 ${
                      category === c
                        ? "bg-[var(--accent-deep)] text-white ring-transparent"
                        : "bg-[var(--surface)] text-[var(--text)] ring-[var(--border)]"
                    }`}
                  >
                    <Icon size={16} aria-hidden /> {c === "All" ? "Ellame" : c} · {count}
                  </button>
                );
              })}
            </div>
            {filtered.length === 0 ? (
              <div className="mt-4 rounded-3xl bg-[var(--surface)] px-5 py-8 text-center shadow-sm">
                <p className="font-[family-name:var(--font-display)] text-lg font-bold">
                  {search ? "Andha item kedakkala da" : "Ipo stock illa da"}
                </p>
                <p className="mx-auto mt-1 max-w-sm text-sm text-[var(--dim)]">
                  Venuma nu WhatsApp-la kelunga, stock irundha ready panni tharuvom.
                </p>
                <a
                  href={`https://wa.me/${settings.whatsapp}?text=${encodeURIComponent(`Salman, chicken / egg irukka? Inniki rate sollunga.`)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-4 inline-flex items-center gap-2 rounded-full bg-[var(--green)] px-5 py-2.5 font-bold text-white"
                >
                  <MessageCircle size={18} aria-hidden /> WhatsApp-la kelu
                </a>
              </div>
            ) : (
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
                {filtered.map((p) => (
                  <ProductCard
                    key={p.id}
                    product={p}
                    cart={cart}
                    disabled={!settings.isOpen}
                    onQty={(pack, qty) => setQty(p, pack, qty)}
                  />
                ))}
              </div>
            )}
          </section>

          {/* Wholesale strip */}
          <section className="mt-8 rounded-3xl bg-[var(--accent-deep)] px-5 py-5 text-white">
            <h2 className="font-[family-name:var(--font-display)] text-xl font-extrabold">Hotel / Function / Wholesale?</h2>
            <p className="mt-1 max-w-lg text-sm text-white/85">
              Bulk order-na oru naal munnadiye sollidunga. Biryani cut, curry cut — unga choice-la ready panni,
              wholesale rate-la supply pandrom.
            </p>
            <a
              href={`https://wa.me/${settings.whatsapp}?text=${encodeURIComponent("Salman, bulk / wholesale order pathi rate sollunga.")}`}
              target="_blank"
              rel="noreferrer"
              className="mt-3 inline-flex items-center gap-2 rounded-full bg-[var(--saffron)] px-5 py-2.5 font-bold text-[#3a1c00]"
            >
              <MessageCircle size={18} aria-hidden /> Wholesale rate kelu
            </a>
          </section>

          <footer className="mt-8 pb-2 text-center text-xs text-[var(--dim)]">
            <p>
              {settings.shopName} · {settings.location} · {settings.whatsapp.replace(/^91/, "")}
            </p>
            <p className="mt-1">Website by Sadham — unga shop-kum ipdi app venuma?</p>
            <button
              type="button"
              onClick={() => setShareOpen(true)}
              aria-label="Shop details share pannu"
              className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[var(--green)] px-4 py-2 text-xs font-extrabold text-white"
            >
              <Share size={13} aria-hidden /> Shop Details Share Pannu
            </button>
            {!standalone && (
              <button
                type="button"
                onClick={() => setInstallOpen(true)}
                aria-label="Home screen-la app add pannu"
                className="ml-2 mt-3 inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-deep)] px-4 py-2 text-xs font-extrabold text-white"
              >
                <Smartphone size={13} aria-hidden /> Home Screen-la Add Pannu
              </button>
            )}
            {!unlocked && (
              <button
                type="button"
                onClick={() => setPinOpen(true)}
                aria-label="Shop login, Salman PIN podu"
                className="ml-2 mt-3 inline-flex items-center gap-1.5 rounded-full bg-[var(--surface)] px-4 py-2 text-xs font-bold text-[var(--dim)] ring-1 ring-[var(--border)]"
              >
                <Lock size={13} aria-hidden /> Shop Login
              </button>
            )}
          </footer>
        </main>
      )}

      {/* Bottom tab bar — mobile app mathiri. Customer view vera, owner view vera. */}
      <nav
        aria-label={unlocked ? "Owner navigation" : "Customer navigation"}
        className="fixed inset-x-0 bottom-0 z-30 px-3 pb-safe"
      >
        <div className="mx-auto mb-2 flex max-w-xl items-stretch justify-around rounded-3xl bg-[var(--surface)] px-2 py-1.5 shadow-2xl ring-1 ring-[var(--border)]">
          {unlocked ? (
            <>
              {(
                [
                  { key: "shop", label: "Shop", icon: Store },
                  { key: "orders", label: "Orders", icon: ClipboardList },
                  { key: "manage", label: "Rate", icon: Settings2 },
                ] as const
              ).map(({ key, label, icon: Icon }) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    setView(key);
                    if (key === "orders") setNewBadge(0);
                  }}
                  aria-pressed={view === key}
                  aria-label={key === "orders" && newBadge > 0 ? `Orders, ${newBadge} pudhu order` : label}
                  className={`relative flex flex-1 flex-col items-center gap-0.5 rounded-2xl px-2 py-1.5 text-[11px] font-extrabold ${
                    view === key ? "bg-[var(--accent-deep)] text-white" : "text-[var(--dim)]"
                  }`}
                >
                  <Icon size={21} aria-hidden />
                  {label}
                  {key === "orders" && newBadge > 0 && (
                    <span className="absolute right-3 top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-[11px] font-extrabold text-white">
                      {newBadge}
                    </span>
                  )}
                </button>
              ))}
              <button
                type="button"
                onClick={lockNow}
                aria-label="Lock pannu, owner mode close pannu"
                className="flex flex-1 flex-col items-center gap-0.5 rounded-2xl px-2 py-1.5 text-[11px] font-extrabold text-[var(--dim)]"
              >
                <Lock size={21} aria-hidden />
                Lock
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => setView("shop")}
                aria-pressed={view === "shop"}
                aria-label="Shop"
                className="flex flex-1 flex-col items-center gap-0.5 rounded-2xl bg-[var(--accent-deep)] px-2 py-1.5 text-[11px] font-extrabold text-white"
              >
                <Store size={21} aria-hidden />
                Shop
              </button>
              <button
                type="button"
                onClick={() => setCartOpen(true)}
                aria-label={`Cart, ${cartCount} items`}
                className="relative flex flex-1 flex-col items-center gap-0.5 rounded-2xl px-2 py-1.5 text-[11px] font-extrabold text-[var(--dim)]"
              >
                <ShoppingBasket size={21} aria-hidden />
                Cart
                {cartCount > 0 && (
                  <span className="absolute right-3 top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--green)] px-1 text-[11px] font-extrabold text-white">
                    {cartCount}
                  </span>
                )}
              </button>
              <a
                href={`tel:+${settings.whatsapp}`}
                aria-label="Shop-ku call pannu"
                className="flex flex-1 flex-col items-center gap-0.5 rounded-2xl px-2 py-1.5 text-[11px] font-extrabold text-[var(--dim)]"
              >
                <Phone size={21} aria-hidden />
                Call
              </a>
              <a
                href={`https://wa.me/${settings.whatsapp}?text=${encodeURIComponent("Assalamu Alaikum Salman, chicken order panna venum.")}`}
                target="_blank"
                rel="noreferrer"
                aria-label="WhatsApp-la pesu"
                className="flex flex-1 flex-col items-center gap-0.5 rounded-2xl px-2 py-1.5 text-[11px] font-extrabold text-[var(--dim)]"
              >
                <MessageCircle size={21} aria-hidden />
                WhatsApp
              </a>
            </>
          )}
        </div>
      </nav>

      {/* Cart bar */}
      {view === "shop" && cartCount > 0 && !cartOpen && (
        <div className="fixed inset-x-0 bottom-safe-offset-24 z-30 px-4">
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            aria-label={`Cart paaru, ${cartCount} items, total ${inr(cartTotal)}`}
            className="mx-auto flex w-full max-w-xl items-center justify-between rounded-2xl bg-[var(--green)] px-5 py-3.5 font-bold text-white shadow-xl"
          >
            <span>
              {cartCount} item{cartCount > 1 ? "s" : ""} · {inr(cartTotal)}
            </span>
            <span>Cart paaru →</span>
          </button>
        </div>
      )}

      {alertOrders.length > 0 && (
        <div className="fixed inset-x-0 top-0 z-50 px-4 pt-safe" role="alert" aria-live="assertive">
          <div className="mx-auto mt-3 w-full max-w-lg rounded-3xl bg-[var(--green)] p-4 text-white shadow-2xl ring-4 ring-white/40">
            <p className="flex items-center gap-2 font-[family-name:var(--font-display)] text-lg font-extrabold">
              <BellRing size={22} aria-hidden className="animate-bounce" />
              Pudhu order vandhurukku Salman! 🔔
            </p>
            <ul className="mt-1 space-y-0.5 text-sm font-semibold">
              {alertOrders.map((o) => (
                <li key={o.id}>
                  #{o.id} · {o.customerName} · {inr(o.total)} ·{" "}
                  {o.fulfilment === "delivery" ? "Home delivery" : "Shop pickup"}
                </li>
              ))}
            </ul>
            <p className="mt-1 text-xs text-white/85">WhatsApp-layum order message varum. Inga Orders-la full details irukku.</p>
            <div className="mt-3 flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setAlertOrders([]);
                  setNewBadge(0);
                  setView("orders");
                }}
                className="flex-1 rounded-full bg-white py-2.5 font-extrabold text-[#0d6e35]"
              >
                Orders paaru
              </button>
              <button
                type="button"
                onClick={() => setAlertOrders([])}
                aria-label="Order notification close pannu"
                className="rounded-full bg-white/20 px-4 py-2.5 font-bold text-white"
              >
                Seri
              </button>
            </div>
          </div>
        </div>
      )}

      {shareOpen && <ShareSheet settings={settings} onClose={() => setShareOpen(false)} />}

      {installOpen && (
        <InstallSheet
          canPrompt={!!installPrompt}
          onClose={() => setInstallOpen(false)}
          onInstall={async () => {
            if (!installPrompt) return;
            await installPrompt.prompt();
            const choice = await installPrompt.userChoice.catch(() => ({ outcome: "dismissed" }));
            if (choice.outcome === "accepted") setInstallOpen(false);
            setInstallPrompt(null);
          }}
        />
      )}

      {pinOpen && (
        <PinSheet
          hasPin={hasPin}
          isOwner={isOwner}
          onClose={() => setPinOpen(false)}
          onUnlocked={(token, goTo) => {
            saveToken(token);
            setPinOpen(false);
            setView(goTo);
            playAlertSound();
          }}
        />
      )}

      {cartOpen && (
        <CartSheet
          products={data.products}
          settings={settings}
          cart={cart}
          lines={cartLines}
          subtotal={cartTotal}
          onQty={(product, pack, qty) => setQty(product, pack, qty)}
          onClose={() => setCartOpen(false)}
          onPlaced={(orderId, total) => {
            setCart({});
            setCartOpen(false);
            setPlaced({ orderId, total });
          }}
        />
      )}

      {placed && (
        <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/50 p-4 sm:items-center" role="dialog" aria-modal="true" aria-label="Order placed">
          <div className="w-full max-w-md rounded-3xl bg-[var(--surface)] p-6 text-center shadow-2xl">
            <p className="text-4xl" aria-hidden>✅</p>
            <h2 className="mt-2 font-[family-name:var(--font-display)] text-2xl font-extrabold">Order ready da!</h2>
            <p className="mt-1 text-sm text-[var(--dim)]">
              Order #{placed.orderId} · Total {inr(placed.total)}. WhatsApp open aayirukkum — anga
              <strong> Send</strong> tap panna order shop-ku poayidum. Shop-la irundhu confirm pannuvanga.
            </p>
            <button
              type="button"
              onClick={() => setPlaced(null)}
              className="mt-4 w-full rounded-full bg-[var(--accent)] py-3 font-bold text-[var(--on-accent)]"
            >
              Seri, purinjiduchu
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function ProductCard({
  product,
  cart,
  disabled,
  onQty,
}: {
  product: Product;
  cart: Cart;
  disabled: boolean;
  onQty: (pack: Pack, qty: number) => void;
}) {
  const packs = PACKS[product.unit];
  const [packSize, setPackSize] = useState(packs[0]?.size ?? 500);
  const pack = packs.find((p) => p.size === packSize) ?? packs[0] ?? { size: 500, label: "500g" };
  const qty = cart[cartKey(product.id, pack.size)]?.qty ?? 0;
  const price = packPrice(product, pack.size);
  const mrp = packMrp(product, pack.size);
  const off = mrp && mrp > price ? Math.round(((mrp - price) / mrp) * 100) : 0;

  return (
    <article className="flex flex-col overflow-hidden rounded-3xl bg-[var(--surface)] shadow-sm ring-1 ring-[var(--border)]">
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[var(--surface-alt)] text-[var(--accent)]">
        {(() => {
          const img = productImage(product);
          if (img) return <img src={img} alt={`${product.name} photo`} loading="lazy" className="h-full w-full object-cover" />;
          const Icon = categoryIcon(product.category);
          return (
            <span className="flex h-full w-full items-center justify-center">
              <Icon size={52} strokeWidth={1.4} aria-hidden />
            </span>
          );
        })()}
        {off > 0 && (
          <span className="absolute left-2 top-2 rounded-full bg-[var(--green)] px-2 py-0.5 text-[11px] font-extrabold text-white">
            {off}% OFF
          </span>
        )}
        <span className="absolute right-2 top-2 rounded-md bg-white/90 px-1.5 py-0.5 text-[10px] font-extrabold text-[#8c1d2f]">
          HALAL
        </span>
      </div>
      <div className="flex flex-1 flex-col px-3 pb-3 pt-2.5">
        <h3 className="font-[family-name:var(--font-display)] text-[15px] font-bold leading-snug">{product.name}</h3>
        {product.tamilName && <p className="text-xs text-[var(--dim)]">{product.tamilName}</p>}
        <p className="mt-0.5 line-clamp-2 text-xs text-[var(--dim)]">{product.description}</p>
        <div className="mt-2 flex flex-wrap gap-1.5" role="group" aria-label={`${product.name} pack size`}>
          {packs.map((p) => (
            <button
              key={p.size}
              type="button"
              onClick={() => setPackSize(p.size)}
              aria-pressed={pack.size === p.size}
              className={`rounded-full px-2.5 py-1 text-xs font-bold ${
                pack.size === p.size
                  ? "bg-[var(--accent-deep)] text-white"
                  : "bg-[var(--surface-alt)] text-[var(--text)]"
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
        <div className="mt-auto flex items-end justify-between gap-2 pt-3">
          <div>
            <p className="whitespace-nowrap font-[family-name:var(--font-display)] text-lg font-extrabold leading-none">{inr(price)}</p>
            {mrp && mrp > price && <p className="text-xs text-[var(--dim)] line-through">{inr(mrp)}</p>}
          </div>
          {qty === 0 ? (
            <button
              type="button"
              disabled={disabled}
              onClick={() => onQty(pack, 1)}
              aria-label={`${product.name} ${pack.label} cart-la add pannu`}
              className="rounded-full bg-[var(--accent)] px-5 py-2 font-[family-name:var(--font-display)] font-extrabold tracking-wide text-[var(--on-accent)] disabled:opacity-40"
            >
              ADD
            </button>
          ) : (
            <div className="flex items-center gap-1 rounded-full bg-[var(--accent)] text-[var(--on-accent)]">
              <button
                type="button"
                aria-label={`${product.name} ${pack.label} quantity kammi pannu`}
                onClick={() => onQty(pack, qty - 1)}
                className="flex h-9 w-9 items-center justify-center"
              >
                <Minus size={16} aria-hidden />
              </button>
              <span className="min-w-5 text-center font-extrabold" aria-label={`Quantity ${qty}`}>{qty}</span>
              <button
                type="button"
                aria-label={`${product.name} ${pack.label} quantity jaasthi pannu`}
                onClick={() => onQty(pack, qty + 1)}
                className="flex h-9 w-9 items-center justify-center"
              >
                <Plus size={16} aria-hidden />
              </button>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}

function CartSheet({
  products,
  settings,
  cart,
  lines,
  subtotal,
  onQty,
  onClose,
  onPlaced,
}: {
  products: Product[];
  settings: Settings;
  cart: Cart;
  lines: CartLine[];
  subtotal: number;
  onQty: (product: Product, pack: Pack, qty: number) => void;
  onClose: () => void;
  onPlaced: (orderId: number, total: number) => void;
}) {
  const byId = new Map(products.map((p) => [p.id, p]));
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [fulfilment, setFulfilment] = useState<"pickup" | "delivery">("pickup");
  const [address, setAddress] = useState("");
  const [cut, setCut] = useState(CUT_OPTIONS[0] ?? "Curry cut");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");

  const deliveryCharge =
    fulfilment === "delivery" && subtotal < settings.freeDeliveryAbove ? settings.deliveryCharge : 0;
  const total = subtotal + deliveryCharge;
  const toFree = settings.freeDeliveryAbove - subtotal;

  const place = useMutation({
    mutationFn: () =>
      api.placeOrder({
        customerName: name.trim(),
        phone: phone.trim(),
        fulfilment,
        address: address.trim(),
        cutPreference: cut,
        note: note.trim(),
        items: lines.map((l) => ({
          productId: l.productId,
          packSize: l.packSize,
          packLabel: l.packLabel,
          quantity: l.qty,
        })),
      }),
    onSuccess: (res) => {
      const textLines = [
        `🍗 *PUDHU ORDER — ${settings.shopName}*`,
        `Assalamu Alaikum Salman, order podren 🙏`,
        `🧾 *Order #${res.orderId}*`,
        "━━━━━━━━━━━━━━",
        ...res.lines.map((l) => `• *${l.productName}* (${l.packLabel}) x ${l.quantity} — ${inr(l.lineTotal)}`),
        "━━━━━━━━━━━━━━",
        `Subtotal: ${inr(res.subtotal)}`,
        ...(res.deliveryCharge > 0 ? [`Delivery: ${inr(res.deliveryCharge)}`] : []),
        `💰 *Total: ${inr(res.total)}*`,
        "",
        `👤 Peru: ${name.trim()}`,
        `📱 Phone: ${phone.trim()}`,
        fulfilment === "delivery" ? `🏠 Delivery address: ${address.trim()}` : "🏪 Shop-la vandhu eduthukuren (Pickup)",
        `🔪 Cut: ${cut}`,
        ...(note.trim() ? [`📝 Note: ${note.trim()}`] : []),
        "",
        "Order confirm pannunga Salman ✅",
      ];
      window.open(
        `https://wa.me/${settings.whatsapp}?text=${encodeURIComponent(textLines.join("\n"))}`,
        "_blank",
      );
      onPlaced(res.orderId, res.total);
    },
    onError: (e) => setError(e instanceof Error ? e.message : "Order poda mudiyala. Thirumba try pannunga."),
  });

  const submit = () => {
    if (lines.length === 0) return setError("Cart empty-a irukku da.");
    if (!name.trim()) return setError("Unga peru podunga.");
    if (phone.replace(/\D/g, "").length < 10) return setError("Correct phone number podunga (10 digit).");
    if (fulfilment === "delivery" && !address.trim()) return setError("Delivery-ku address podunga.");
    setError("");
    place.mutate();
  };

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/50 sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-label="Cart and checkout">
      <div className="max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-[var(--bg)] shadow-2xl sm:rounded-3xl">
        <div className="sticky top-0 flex items-center justify-between bg-[var(--bg)] px-5 pb-2 pt-4">
          <h2 className="font-[family-name:var(--font-display)] text-xl font-extrabold">Unga Cart</h2>
          <button type="button" onClick={onClose} aria-label="Cart close pannu" className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--surface)] ring-1 ring-[var(--border)]">
            <X size={18} aria-hidden />
          </button>
        </div>
        <div className="px-5 pb-safe">
          <div className="pb-6">
            {lines.length === 0 ? (
              <p className="py-8 text-center text-sm text-[var(--dim)]">Cart empty da. Item add pannunga.</p>
            ) : (
              <>
                <ul className="divide-y divide-[var(--border)] rounded-3xl bg-[var(--surface)] px-4 ring-1 ring-[var(--border)]">
                  {lines.map((l) => {
                    const p = byId.get(l.productId);
                    if (!p) return null;
                    const pack = { size: l.packSize, label: l.packLabel };
                    return (
                      <li key={cartKey(l.productId, l.packSize)} className="flex items-center gap-3 py-3">
                        <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[var(--surface-alt)] text-[var(--accent)]">
                          {(() => {
                            const img = productImage(p);
                            if (img) return <img src={img} alt="" aria-hidden className="h-full w-full object-cover" />;
                            const Icon = categoryIcon(p.category);
                            return <Icon size={24} aria-hidden />;
                          })()}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-bold leading-snug">{p.name}</p>
                          <p className="text-xs text-[var(--dim)]">{l.packLabel} · {inr(packPrice(p, l.packSize))}</p>
                        </div>
                        <div className="flex items-center gap-1 rounded-full bg-[var(--surface-alt)]">
                          <button type="button" aria-label={`${p.name} ${l.packLabel} kammi pannu`} onClick={() => onQty(p, pack, l.qty - 1)} className="flex h-8 w-8 items-center justify-center">
                            <Minus size={15} aria-hidden />
                          </button>
                          <span className="min-w-5 text-center text-sm font-extrabold">{l.qty}</span>
                          <button type="button" aria-label={`${p.name} ${l.packLabel} jaasthi pannu`} onClick={() => onQty(p, pack, l.qty + 1)} className="flex h-8 w-8 items-center justify-center">
                            <Plus size={15} aria-hidden />
                          </button>
                        </div>
                        <p className="w-16 text-right text-sm font-extrabold">{inr(packPrice(p, l.packSize) * l.qty)}</p>
                      </li>
                    );
                  })}
                </ul>
                <p className="sr-only">Cart items: {Object.keys(cart).length}</p>

                <div className="mt-4 grid grid-cols-2 gap-2" role="group" aria-label="Pickup or delivery">
                  {(
                    [
                      { key: "pickup", label: "Shop Pickup", icon: Store },
                      { key: "delivery", label: "Home Delivery", icon: Bike },
                    ] as const
                  ).map(({ key, label, icon: Icon }) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setFulfilment(key)}
                      aria-pressed={fulfilment === key}
                      className={`flex items-center justify-center gap-2 rounded-2xl py-3 font-bold ring-2 ${
                        fulfilment === key
                          ? "bg-[var(--accent-deep)] text-white ring-transparent"
                          : "bg-[var(--surface)] ring-[var(--border)]"
                      }`}
                    >
                      <Icon size={18} aria-hidden /> {label}
                    </button>
                  ))}
                </div>

                <div className="mt-4 space-y-3">
                  <div>
                    <label htmlFor="cust-name" className="text-sm font-bold">Unga peru</label>
                    <input {...FIELDS.placeOrder.customerName} id="cust-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Peru" autoComplete="name" className="mt-1 w-full rounded-2xl bg-[var(--surface)] px-4 py-3 ring-1 ring-[var(--border)] outline-none" />
                  </div>
                  <div>
                    <label htmlFor="cust-phone" className="text-sm font-bold">Phone number</label>
                    <input {...FIELDS.placeOrder.phone} id="cust-phone" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="10 digit mobile number" inputMode="tel" autoComplete="tel" className="mt-1 w-full rounded-2xl bg-[var(--surface)] px-4 py-3 ring-1 ring-[var(--border)] outline-none" />
                  </div>
                  {fulfilment === "delivery" && (
                    <div>
                      <label htmlFor="cust-address" className="text-sm font-bold">Delivery address</label>
                      <textarea {...FIELDS.placeOrder.address} id="cust-address" value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Veedu number, theru, area…" rows={2} className="mt-1 w-full rounded-2xl bg-[var(--surface)] px-4 py-3 ring-1 ring-[var(--border)] outline-none" />
                    </div>
                  )}
                  <div>
                    <label htmlFor="cut-pref" className="text-sm font-bold">Cut eppadi venum?</label>
                    <select id="cut-pref" value={cut} onChange={(e) => setCut(e.target.value)} className="mt-1 w-full rounded-2xl bg-[var(--surface)] px-4 py-3 ring-1 ring-[var(--border)] outline-none">
                      {CUT_OPTIONS.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="order-note" className="text-sm font-bold">Note (optional)</label>
                    <input {...FIELDS.placeOrder.note} id="order-note" value={note} onChange={(e) => setNote(e.target.value)} placeholder="E.g. liver extra, seekiram venum…" className="mt-1 w-full rounded-2xl bg-[var(--surface)] px-4 py-3 ring-1 ring-[var(--border)] outline-none" />
                  </div>
                </div>

                <div className="mt-4 rounded-3xl bg-[var(--surface)] px-4 py-3 ring-1 ring-[var(--border)]">
                  <div className="flex justify-between text-sm"><span>Subtotal</span><span className="font-bold">{inr(subtotal)}</span></div>
                  <div className="mt-1 flex justify-between text-sm">
                    <span>Delivery</span>
                    <span className="font-bold">{fulfilment === "pickup" ? "Pickup — free" : deliveryCharge === 0 ? "FREE" : inr(deliveryCharge)}</span>
                  </div>
                  {fulfilment === "delivery" && toFree > 0 && (
                    <p className="mt-1 text-xs font-medium text-[var(--dim)]">Innum {inr(toFree)} order panna delivery FREE!</p>
                  )}
                  <div className="mt-2 flex justify-between border-t border-dashed border-[var(--border)] pt-2 font-[family-name:var(--font-display)] text-lg font-extrabold">
                    <span>Total</span><span>{inr(total)}</span>
                  </div>
                  <p className="text-xs text-[var(--dim)]">Payment shop-la / delivery apo cash or UPI. Rate WhatsApp-la confirm pannuvom.</p>
                </div>

                {error && <p role="alert" className="mt-3 rounded-2xl bg-red-100 px-4 py-2.5 text-sm font-semibold text-red-800 dark:bg-red-950 dark:text-red-200">{error}</p>}

                <button
                  type="button"
                  onClick={submit}
                  disabled={place.isPending}
                  className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-[var(--green)] py-4 font-[family-name:var(--font-display)] text-lg font-extrabold text-white shadow-lg disabled:opacity-50"
                >
                  <MessageCircle size={22} aria-hidden />
                  {place.isPending ? "Order podren…" : `WhatsApp-la order anuppu · ${inr(total)}`}
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

const STATUS_LABEL: Record<Order["status"], string> = {
  new: "Pudhu order",
  confirmed: "Confirm aachu",
  preparing: "Ready pandrom",
  done: "Mudinjiduchu",
  cancelled: "Cancel",
};

// Share icon: shop details (peru, location, WhatsApp number) forward panna.
// App-oda public link idhula varadhu — andha link Muse shell dhaan create
// pannanum, app ulla irundhu link edukka mudiyaadhu. Adhaan sheet-laye
// clear-a solli irukku, customer confuse aaga koodadhu nu.
function formatPhone(digits: string): string {
  const d = digits.replace(/\D/g, "");
  if (d.length === 12 && d.startsWith("91")) return `+91 ${d.slice(2, 7)} ${d.slice(7)}`;
  if (d.length === 10) return `+91 ${d.slice(0, 5)} ${d.slice(5)}`;
  return `+${d}`;
}

function shopShareText(settings: Settings): string {
  return [
    `🍗 *${settings.shopName}*`,
    settings.tagline,
    `📍 ${settings.location}`,
    `📱 Call / WhatsApp order: ${formatPhone(settings.whatsapp)}`,
    "Fresh chicken & eggs daily · Pickup & home delivery · Wholesale & function orders",
    "Order panna WhatsApp-la message pannunga 🙏",
  ].join("\n");
}

function ShareSheet({ settings, onClose }: { settings: Settings; onClose: () => void }) {
  const text = shopShareText(settings);
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState("");
  const canNativeShare = typeof navigator !== "undefined" && typeof navigator.share === "function";

  const nativeShare = async () => {
    try {
      await navigator.share({ title: settings.shopName, text });
    } catch {
      // User cancel pannaalum, share block aanaalum sheet open-laye irukkum —
      // WhatsApp / Copy button use pannalam.
    }
  };
  const copyText = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setCopyError("");
    } catch {
      setCopyError("Copy aagala da. Keezha irukura text-a select panni copy pannunga, illa WhatsApp button use pannunga.");
    }
  };

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/50 p-4 sm:items-center" role="dialog" aria-modal="true" aria-label="Shop details share pannu">
      <div className="max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-3xl bg-[var(--surface)] p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <img src={logoImg} alt="E.V.A. Abdullah Broilers logo" className="h-14 w-14 rounded-2xl" />
            <div>
              <h2 className="font-[family-name:var(--font-display)] text-xl font-extrabold leading-tight">Shop Share Pannu</h2>
              <p className="text-xs text-[var(--dim)]">Friends &amp; family-ku shop details anuppunga</p>
            </div>
          </div>
          <button type="button" onClick={onClose} aria-label="Share close pannu" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--surface-alt)]">
            <X size={18} aria-hidden />
          </button>
        </div>

        <div className="mt-4 whitespace-pre-wrap rounded-2xl bg-[var(--surface-alt)] px-4 py-3 text-sm leading-relaxed ring-1 ring-[var(--border)]">
          {text}
        </div>

        <div className="mt-4 space-y-2.5">
          <a
            href={`https://wa.me/?text=${encodeURIComponent(text)}`}
            target="_blank"
            rel="noreferrer"
            aria-label="WhatsApp-la shop details share pannu"
            className="flex w-full items-center justify-center gap-2 rounded-full bg-[var(--green)] py-3.5 font-[family-name:var(--font-display)] text-lg font-extrabold text-white"
          >
            <MessageCircle size={20} aria-hidden /> WhatsApp-la Share Pannu
          </a>
          {canNativeShare && (
            <button
              type="button"
              onClick={nativeShare}
              aria-label="Phone share menu-la shop details share pannu"
              className="flex w-full items-center justify-center gap-2 rounded-full bg-[var(--accent)] py-3.5 font-[family-name:var(--font-display)] text-lg font-extrabold text-[var(--on-accent)]"
            >
              <Share size={20} aria-hidden /> Share Pannu
            </button>
          )}
          <button
            type="button"
            onClick={copyText}
            aria-label="Shop details copy pannu"
            className="flex w-full items-center justify-center gap-2 rounded-full bg-[var(--surface-alt)] py-3 font-bold ring-1 ring-[var(--border)]"
          >
            {copied ? <Check size={18} aria-hidden /> : <Copy size={18} aria-hidden />}
            {copied ? "Copy aachu ✅" : "Details Copy Pannu"}
          </button>
          {copyError && <p role="alert" className="text-sm font-semibold text-red-700 dark:text-red-300">{copyError}</p>}
        </div>

        <p className="mt-4 rounded-2xl bg-amber-100 px-4 py-3 text-xs font-semibold leading-relaxed text-amber-900 dark:bg-amber-950 dark:text-amber-200">
          Note: indha share-la shop peru, location, WhatsApp number mattum pogum. App-oda link idhula
          varadhu — customer indha number-ku WhatsApp panni order podalam.
        </p>
      </div>
    </div>
  );
}

function InstallSheet({
  canPrompt,
  onClose,
  onInstall,
}: {
  canPrompt: boolean;
  onClose: () => void;
  onInstall: () => void;
}) {
  const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent);
  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/50 p-4 sm:items-center" role="dialog" aria-modal="true" aria-label="Home screen-la app add pannu">
      <div className="w-full max-w-md rounded-3xl bg-[var(--surface)] p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <img src={logoImg} alt="E.V.A. Abdullah Broilers logo" className="h-14 w-14 rounded-2xl" />
            <div>
              <h2 className="font-[family-name:var(--font-display)] text-xl font-extrabold leading-tight">EVA Chicken</h2>
              <p className="text-xs text-[var(--dim)]">Home screen-la add panna app mathiri open aagum</p>
            </div>
          </div>
          <button type="button" onClick={onClose} aria-label="Install instructions close pannu" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--surface-alt)]">
            <X size={18} aria-hidden />
          </button>
        </div>

        {canPrompt ? (
          <>
            <p className="mt-4 text-sm text-[var(--dim)]">
              Install tap panna phone-la app icon vandhudum. Apram browser open pannaama, andha icon tap panna
              shop app direct-a open aagum.
            </p>
            <button
              type="button"
              onClick={onInstall}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-[var(--accent)] py-3.5 font-[family-name:var(--font-display)] text-lg font-extrabold text-[var(--on-accent)]"
            >
              <Download size={20} aria-hidden /> Install pannu
            </button>
          </>
        ) : isIos ? (
          <ol className="mt-4 space-y-3 text-sm">
            <li className="flex gap-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--accent-deep)] font-extrabold text-white">1</span>
              <span>Safari keezha irukura <strong>Share</strong> button <Share size={15} aria-hidden className="inline" /> tap pannunga</span>
            </li>
            <li className="flex gap-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--accent-deep)] font-extrabold text-white">2</span>
              <span><strong>“Add to Home Screen”</strong> select pannunga</span>
            </li>
            <li className="flex gap-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--accent-deep)] font-extrabold text-white">3</span>
              <span><strong>Add</strong> tap pannunga — EVA Chicken icon home screen-la vandhudum ✅</span>
            </li>
          </ol>
        ) : (
          <ol className="mt-4 space-y-3 text-sm">
            <li className="flex gap-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--accent-deep)] font-extrabold text-white">1</span>
              <span>Browser mela irukura <strong>⋮ menu</strong> tap pannunga</span>
            </li>
            <li className="flex gap-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--accent-deep)] font-extrabold text-white">2</span>
              <span><strong>“Install app”</strong> illa <strong>“Add to Home screen”</strong> select pannunga</span>
            </li>
            <li className="flex gap-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--accent-deep)] font-extrabold text-white">3</span>
              <span><strong>Install / Add</strong> tap pannunga — EVA Chicken icon home screen-la vandhudum ✅</span>
            </li>
          </ol>
        )}
        <p className="mt-4 text-xs text-[var(--dim)]">
          Salman-kum idhe mathiri add panna sollunga — app open-la vecha pudhu order notification bell adikkum.
        </p>
      </div>
    </div>
  );
}

function PinSheet({
  hasPin,
  isOwner,
  onClose,
  onUnlocked,
}: {
  hasPin: boolean;
  isOwner: boolean;
  onClose: () => void;
  onUnlocked: (token: string, goTo: "orders" | "manage") => void;
}) {
  const [mode, setMode] = useState<"login" | "setup" | "reset">(!hasPin ? "setup" : "login");
  const [pin, setPin] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");

  const submit = useMutation({
    mutationFn: async () => {
      if (mode === "login") return api.verifyPin({ pin });
      return api.setAdminPin({ pin });
    },
    onSuccess: (res) => onUnlocked(res.adminToken, mode === "setup" ? "manage" : "orders"),
    onError: (e) => setError(e instanceof Error ? e.message : "PIN work aagala. Thirumba try pannunga."),
  });

  const go = () => {
    if (!/^\d{4,6}$/.test(pin)) return setError("PIN 4 mudhal 6 number dhaan da.");
    if (mode !== "login" && pin !== confirm) return setError("Rendu PIN-um same-a podunga da.");
    setError("");
    submit.mutate();
  };

  const pinInput = (
    label: string,
    value: string,
    setValue: (v: string) => void,
    autoFocus = false,
  ) => (
    <div>
      <label htmlFor={`pin-${label}`} className="text-sm font-bold">{label}</label>
      <input
        id={`pin-${label}`}
        aria-label={label}
        type="password"
        inputMode="numeric"
        autoComplete="one-time-code"
        autoFocus={autoFocus}
        maxLength={6}
        value={value}
        onChange={(e) => setValue(e.target.value.replace(/\D/g, "").slice(0, 6))}
        onKeyDown={(e) => { if (e.key === "Enter") go(); }}
        placeholder="••••"
        className="mt-1 w-full rounded-2xl bg-[var(--surface-alt)] px-4 py-3 text-center text-2xl font-extrabold tracking-[0.5em] outline-none ring-1 ring-[var(--border)]"
      />
    </div>
  );

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/50 p-4 sm:items-center" role="dialog" aria-modal="true" aria-label="Salman PIN login">
      <div className="w-full max-w-md rounded-3xl bg-[var(--surface)] p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="flex items-center gap-2 font-[family-name:var(--font-display)] text-2xl font-extrabold">
              <Lock size={22} aria-hidden className="text-[var(--accent)]" />
              {mode === "setup" ? "Salman PIN Set Pannu" : mode === "reset" ? "PIN Reset Pannu" : "Salman Login"}
            </p>
            <p className="mt-1 text-sm text-[var(--dim)]">
              {mode === "setup"
                ? "4-6 number PIN set panni Salman-ku sollidu da. Apram rate + orders Salman PIN potta mattum dhaan theriyum. Customer-ku theriyaadhu."
                : mode === "reset"
                  ? "Sadham, pudhu PIN set pannu. Pazhaya login ellame cancel aayidum."
                  : "Salman, unga PIN podunga. Rate set panna, orders paaka idhu dhaan venum."}
            </p>
          </div>
          <button type="button" onClick={onClose} aria-label="PIN login close pannu" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--surface-alt)]">
            <X size={18} aria-hidden />
          </button>
        </div>

        {!hasPin && !isOwner ? (
          <p className="mt-4 rounded-2xl bg-amber-100 px-4 py-3 text-sm font-semibold text-amber-900 dark:bg-amber-950 dark:text-amber-200">
            PIN innum set pannala da. Sadham app-la login panni first PIN set pannanum, apram Salman andha PIN use pannalam.
          </p>
        ) : (
          <div className="mt-4 space-y-3">
            {pinInput(mode === "login" ? "PIN podunga" : "Pudhu PIN (4-6 number)", pin, setPin, true)}
            {mode !== "login" && pinInput("PIN thirumba podunga", confirm, setConfirm)}
            {error && <p role="alert" className="rounded-2xl bg-red-100 px-4 py-2.5 text-sm font-semibold text-red-800 dark:bg-red-950 dark:text-red-200">{error}</p>}
            <button
              type="button"
              onClick={go}
              disabled={submit.isPending}
              className="w-full rounded-full bg-[var(--accent)] py-3.5 font-[family-name:var(--font-display)] text-lg font-extrabold text-[var(--on-accent)] disabled:opacity-50"
            >
              {submit.isPending ? "Check pandren…" : mode === "login" ? "Login pannu" : "PIN save pannu"}
            </button>
            {hasPin && isOwner && mode === "login" && (
              <button type="button" onClick={() => { setMode("reset"); setError(""); }} className="w-full py-1 text-sm font-bold text-[var(--dim)] underline">
                PIN marandhutta? Sadham reset pannalam
              </button>
            )}
            {mode === "reset" && (
              <button type="button" onClick={() => { setMode("login"); setError(""); }} className="w-full py-1 text-sm font-bold text-[var(--dim)] underline">
                Thirumba login-ku po
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function NotificationCard() {
  const [permission, setPermission] = useState<string>(
    () => ("Notification" in window ? Notification.permission : "unsupported"),
  );
  const enable = async () => {
    try {
      if ("Notification" in window) setPermission(await Notification.requestPermission());
    } catch { /* ignore */ }
    playAlertSound();
  };
  return (
    <section className="mt-4 rounded-3xl bg-[var(--surface)] p-4 shadow-sm ring-1 ring-[var(--border)]">
      <h3 className="flex items-center gap-2 font-[family-name:var(--font-display)] text-lg font-extrabold">
        <Bell size={19} aria-hidden className="text-[var(--accent)]" /> Order Notification
      </h3>
      <p className="mt-1 text-sm text-[var(--dim)]">
        Pudhu order vandha <strong>WhatsApp-la message</strong> varum, adhe neram indha app open-la
        irundha <strong>bell sound + banner notification</strong> varum. App close panni vecha
        WhatsApp message dhaan alert — adhaan Salman phone-la WhatsApp notification ON-la vechukanum.
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        {permission === "granted" ? (
          <span className="rounded-full bg-[var(--green)] px-4 py-2 text-sm font-extrabold text-white">✅ Notification ON</span>
        ) : permission === "denied" ? (
          <span className="rounded-full bg-red-100 px-4 py-2 text-sm font-bold text-red-800 dark:bg-red-950 dark:text-red-200">
            Notification block aayirukku — phone settings-la allow pannunga
          </span>
        ) : permission === "unsupported" ? (
          <span className="rounded-full bg-[var(--surface-alt)] px-4 py-2 text-sm font-bold">Indha browser-la notification illa, banner + sound varum</span>
        ) : (
          <button type="button" onClick={enable} className="flex items-center gap-2 rounded-full bg-[var(--green)] px-5 py-2.5 font-extrabold text-white">
            <BellRing size={17} aria-hidden /> Notification ON pannu
          </button>
        )}
        <button type="button" onClick={playAlertSound} className="rounded-full bg-[var(--surface-alt)] px-4 py-2.5 text-sm font-bold">
          🔊 Sound check pannu
        </button>
      </div>
    </section>
  );
}

function OrdersView({ adminToken }: { adminToken: string | null }) {
  const queryClient = useQueryClient();
  const orders = useQuery({
    queryKey: ["orders", adminToken],
    queryFn: () => api.listOrders({ limit: 50, adminToken: adminToken ?? undefined }),
    refetchInterval: 10000,
  });
  const update = useMutation({
    mutationFn: (args: { orderId: number; status: Order["status"] }) =>
      api.updateOrderStatus({ ...args, adminToken: adminToken ?? undefined }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["orders"] }),
    onError: () => {},
  });

  return (
    <main className="mx-auto max-w-3xl px-4 pb-28 pt-5">
      <h2 className="font-[family-name:var(--font-display)] text-2xl font-extrabold">Orders</h2>
      <p className="mt-1 text-sm text-[var(--dim)]">Pudhu order vandha WhatsApp-layum, inga bell notification-layum theriyum. Indha page open-la vecha 10 second-la auto refresh aagum.</p>
      <NotificationCard />
      {orders.isPending && <p className="mt-4 text-sm text-[var(--dim)]">Load aagudhu…</p>}
      {orders.error && <p className="mt-4 text-sm font-semibold text-red-600">Orders load aagala.</p>}
      {orders.data?.orders.length === 0 && (
        <p className="mt-4 rounded-3xl bg-[var(--surface)] px-5 py-8 text-center text-sm text-[var(--dim)]">
          Innum order varala da. Customer order potta inga varum.
        </p>
      )}
      <div className="mt-4 space-y-3">
        {orders.data?.orders.map((o) => (
          <article key={o.id} className="rounded-3xl bg-[var(--surface)] p-4 shadow-sm ring-1 ring-[var(--border)]">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="font-[family-name:var(--font-display)] font-extrabold">
                  #{o.id} · {o.customerName}
                </p>
                <p className="text-xs text-[var(--dim)]">
                  {new Date(o.createdAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })} ·{" "}
                  {o.fulfilment === "delivery" ? "Home delivery" : "Shop pickup"}
                </p>
              </div>
              <span className={`rounded-full px-2.5 py-1 text-xs font-extrabold ${o.status === "new" ? "bg-[var(--saffron)] text-[#3a1c00]" : "bg-[var(--surface-alt)]"}`}>
                {STATUS_LABEL[o.status]}
              </span>
            </div>
            <ul className="mt-2 text-sm">
              {o.items.map((i, idx) => (
                <li key={idx} className="flex justify-between gap-3">
                  <span>{i.productName} ({i.packLabel}) x {i.quantity}</span>
                  <span className="font-semibold">{inr(i.lineTotal)}</span>
                </li>
              ))}
            </ul>
            <div className="mt-2 flex justify-between border-t border-dashed border-[var(--border)] pt-2 font-bold">
              <span>Total{o.deliveryCharge > 0 ? ` (delivery ${inr(o.deliveryCharge)} serthu)` : ""}</span>
              <span>{inr(o.total)}</span>
            </div>
            {(o.cutPreference || o.note || o.address) && (
              <p className="mt-1 text-xs text-[var(--dim)]">
                {[o.cutPreference && `Cut: ${o.cutPreference}`, o.address, o.note].filter(Boolean).join(" · ")}
              </p>
            )}
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <a href={`tel:${o.phone}`} className="flex items-center gap-1.5 rounded-full bg-[var(--surface-alt)] px-3.5 py-2 text-sm font-bold">
                <Phone size={15} aria-hidden /> {o.phone}
              </a>
              <a
                href={`https://wa.me/91${o.phone.replace(/\D/g, "").slice(-10)}?text=${encodeURIComponent(`Assalamu Alaikum, ${o.customerName}. Unga order #${o.id} pathi…`)}`}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-1.5 rounded-full bg-[var(--green)] px-3.5 py-2 text-sm font-bold text-white"
              >
                <MessageCircle size={15} aria-hidden /> WhatsApp
              </a>
              <label className="ml-auto flex items-center gap-2 text-sm font-semibold">
                Status
                <select
                  aria-label={`Order ${o.id} status`}
                  value={o.status}
                  onChange={(e) => update.mutate({ orderId: o.id, status: e.target.value as Order["status"] })}
                  className="rounded-full bg-[var(--surface-alt)] px-3 py-2 font-bold outline-none"
                >
                  {(Object.keys(STATUS_LABEL) as Order["status"][]).map((s) => (
                    <option key={s} value={s}>{STATUS_LABEL[s]}</option>
                  ))}
                </select>
              </label>
            </div>
          </article>
        ))}
      </div>
    </main>
  );
}

function ManageView({
  products,
  settings,
  adminToken,
  hasPin,
  onOpenPin,
  onTokenChange,
}: {
  products: Product[];
  settings: Settings;
  adminToken: string | null;
  hasPin: boolean;
  onOpenPin: () => void;
  onTokenChange: (token: string) => void;
}) {
  const queryClient = useQueryClient();
  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["shop"] });
  const [notice, setNotice] = useState("");

  const updateProduct = useMutation({
    mutationFn: (args: { id: number; price: number; mrp: number | null; available: boolean }) =>
      api.updateProduct({ ...args, adminToken: adminToken ?? undefined }),
    onSuccess: () => {
      setNotice("Rate save aayiduchu ✅");
      invalidate();
    },
    onError: (e) => setNotice(e instanceof Error ? e.message : "Save aagala"),
  });
  const deleteProduct = useMutation({
    mutationFn: (id: number) => api.deleteProduct({ id, adminToken: adminToken ?? undefined }),
    onSuccess: invalidate,
    onError: (e) => setNotice(e instanceof Error ? e.message : "Delete aagala"),
  });

  return (
    <main className="mx-auto max-w-3xl px-4 pb-28 pt-5">
      <h2 className="font-[family-name:var(--font-display)] text-2xl font-extrabold">Rate / Manage</h2>
      <p className="mt-1 rounded-2xl bg-amber-100 px-4 py-3 text-sm font-medium text-amber-900 dark:bg-amber-950 dark:text-amber-200">
        ⚠️ Ipo irukura rate ellame starting rate dhaan da. Chicken rate daily maarum — ovvoru naalum inniki
        correct rate-a inga update pannidu.
      </p>
      {notice && <p role="status" className="mt-3 text-sm font-bold">{notice}</p>}

      {!hasPin && (
        <section className="mt-4 rounded-3xl bg-[var(--accent-deep)] p-4 text-white shadow-sm">
          <h3 className="flex items-center gap-2 font-[family-name:var(--font-display)] text-lg font-extrabold">
            <KeyRound size={19} aria-hidden /> First Salman PIN set pannu da
          </h3>
          <p className="mt-1 text-sm text-white/85">
            PIN set panna apram rate column customer-ku theriyaadhu. Salman avar phone-la keezha irukura
            Shop Login-la PIN potta mattum dhaan rate set panna mudiyum.
          </p>
          <button type="button" onClick={onOpenPin} className="mt-3 rounded-full bg-[var(--saffron)] px-5 py-2.5 font-extrabold text-[#3a1c00]">
            PIN set pannu
          </button>
        </section>
      )}

      <NotificationCard />
      {hasPin && <ChangePinForm adminToken={adminToken} onTokenChange={onTokenChange} />}

      <div className="mt-4 space-y-3">
        {products.map((p) => (
          <ManageRow
            key={`${p.id}-${p.price}-${p.mrp}-${p.available}`}
            product={p}
            saving={updateProduct.isPending}
            onSave={(price, mrp, available) => updateProduct.mutate({ id: p.id, price, mrp, available })}
            onDelete={() => deleteProduct.mutate(p.id)}
          />
        ))}
      </div>

      <AddProductForm onDone={invalidate} adminToken={adminToken} />
      <SettingsForm settings={settings} onDone={invalidate} adminToken={adminToken} />
    </main>
  );
}

function ChangePinForm({
  adminToken,
  onTokenChange,
}: {
  adminToken: string | null;
  onTokenChange: (token: string) => void;
}) {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [notice, setNotice] = useState("");
  const change = useMutation({
    mutationFn: () =>
      api.setAdminPin({ pin: next, currentPin: current, adminToken: adminToken ?? undefined }),
    onSuccess: (res) => {
      onTokenChange(res.adminToken);
      setCurrent("");
      setNext("");
      setConfirm("");
      setNotice("PIN change aayiduchu ✅ Pudhu PIN Salman-ku mattum dhaan theriyum.");
    },
    onError: (e) => setNotice(e instanceof Error ? e.message : "PIN change aagala"),
  });
  const field = "mt-1 block w-full rounded-xl bg-[var(--surface-alt)] px-3 py-2.5 text-center text-lg font-extrabold tracking-[0.4em] outline-none";
  const pinProps = (value: string, set: (v: string) => void) => ({
    type: "password" as const,
    inputMode: "numeric" as const,
    autoComplete: "one-time-code",
    maxLength: 6,
    value,
    onChange: (e: { target: { value: string } }) => set(e.target.value.replace(/\D/g, "").slice(0, 6)),
    placeholder: "••••",
    className: field,
  });
  return (
    <section className="mt-4 rounded-3xl bg-[var(--surface)] p-4 shadow-sm ring-1 ring-[var(--border)]">
      <h3 className="flex items-center gap-2 font-[family-name:var(--font-display)] text-lg font-extrabold">
        <KeyRound size={19} aria-hidden className="text-[var(--accent)]" /> Salman PIN
      </h3>
      <p className="mt-1 text-sm text-[var(--dim)]">
        Rate Salman mattum dhaan set panna mudiyum. PIN vera yarukavadhu therinja inga change pannidunga.
      </p>
      <div className="mt-3 grid gap-3 sm:grid-cols-3">
        <label className="text-xs font-bold">Ipo irukura PIN<input aria-label="Ipo irukura PIN" {...pinProps(current, setCurrent)} /></label>
        <label className="text-xs font-bold">Pudhu PIN<input aria-label="Pudhu PIN" {...pinProps(next, setNext)} /></label>
        <label className="text-xs font-bold">Pudhu PIN thirumba<input aria-label="Pudhu PIN thirumba" {...pinProps(confirm, setConfirm)} /></label>
      </div>
      {notice && <p role="status" className="mt-2 text-sm font-bold">{notice}</p>}
      <button
        type="button"
        disabled={change.isPending}
        onClick={() => {
          if (!/^\d{4,6}$/.test(next)) return setNotice("Pudhu PIN 4-6 number dhaan da.");
          if (next !== confirm) return setNotice("Rendu pudhu PIN-um same-a podunga da.");
          if (!current) return setNotice("Ipo irukura PIN podunga da.");
          change.mutate();
        }}
        className="mt-3 rounded-full bg-[var(--accent)] px-6 py-2.5 font-bold text-[var(--on-accent)] disabled:opacity-40"
      >
        PIN change pannu
      </button>
    </section>
  );
}

function ManageRow({
  product,
  saving,
  onSave,
  onDelete,
}: {
  product: Product;
  saving: boolean;
  onSave: (price: number, mrp: number | null, available: boolean) => void;
  onDelete: () => void;
}) {
  const [price, setPrice] = useState(String(product.price));
  const [mrp, setMrp] = useState(product.mrp ? String(product.mrp) : "");
  const [available, setAvailable] = useState(product.available);
  const unitLabel = product.unit === "kg" ? "₹ / kg" : product.unit === "dozen" ? "₹ / dozen" : "₹ / pack";

  return (
    <article className="rounded-3xl bg-[var(--surface)] p-4 shadow-sm ring-1 ring-[var(--border)]">
      <div className="flex items-center gap-3">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[var(--surface-alt)] text-[var(--accent)]">
          {(() => {
            const img = productImage(product);
            if (img) return <img src={img} alt="" aria-hidden className="h-full w-full object-cover" />;
            const Icon = categoryIcon(product.category);
            return <Icon size={24} aria-hidden />;
          })()}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-bold">{product.name}</p>
          <p className="text-xs text-[var(--dim)]">{product.category} · {unitLabel}</p>
        </div>
        <label className="flex items-center gap-2 text-sm font-bold">
          <input
            type="checkbox"
            checked={available}
            onChange={(e) => setAvailable(e.target.checked)}
            aria-label={`${product.name} available`}
            className="h-5 w-5 accent-[#1faa55]"
          />
          {available ? "ON" : "OFF"}
        </label>
      </div>
      <div className="mt-3 flex flex-wrap items-end gap-2">
        <label className="text-xs font-bold">
          Rate ({unitLabel})
          <input
            aria-label={`${product.name} rate`}
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            inputMode="numeric"
            className="mt-1 block w-28 rounded-xl bg-[var(--surface-alt)] px-3 py-2 text-base font-bold outline-none"
          />
        </label>
        <label className="text-xs font-bold">
          MRP (strike price)
          <input
            aria-label={`${product.name} MRP`}
            value={mrp}
            onChange={(e) => setMrp(e.target.value)}
            inputMode="numeric"
            placeholder="—"
            className="mt-1 block w-28 rounded-xl bg-[var(--surface-alt)] px-3 py-2 text-base font-bold outline-none"
          />
        </label>
        <button
          type="button"
          disabled={saving || !price || Number(price) <= 0}
          onClick={() => onSave(Math.round(Number(price)), mrp ? Math.round(Number(mrp)) : null, available)}
          className="rounded-full bg-[var(--accent)] px-5 py-2.5 font-bold text-[var(--on-accent)] disabled:opacity-40"
        >
          Save pannu
        </button>
        <button
          type="button"
          onClick={onDelete}
          aria-label={`${product.name} delete pannu`}
          className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--surface-alt)] text-red-600"
        >
          <Trash2 size={17} aria-hidden />
        </button>
      </div>
    </article>
  );
}

function AddProductForm({ onDone, adminToken }: { onDone: () => void; adminToken: string | null }) {
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [cat, setCat] = useState<"Chicken" | "Eggs">("Chicken");
  const [error, setError] = useState("");
  const add = useMutation({
    mutationFn: () =>
      api.addProduct({ name: name.trim(), tamilName: "", category: cat, description: "", unit: cat === "Eggs" ? "dozen" : "kg", price: Math.round(Number(price)), adminToken: adminToken ?? undefined }),
    onSuccess: () => {
      setName("");
      setPrice("");
      setError("");
      onDone();
    },
    onError: (e) => setError(e instanceof Error ? e.message : "Add aagala"),
  });
  return (
    <section className="mt-6 rounded-3xl bg-[var(--surface)] p-4 shadow-sm ring-1 ring-[var(--border)]">
      <h3 className="font-[family-name:var(--font-display)] text-lg font-extrabold">Pudhu item add pannu</h3>
      <div className="mt-3 grid gap-2 sm:grid-cols-[1fr_auto_auto_auto]">
        <input {...FIELDS.addProduct.name} aria-label="Pudhu item peru" value={name} onChange={(e) => setName(e.target.value)} placeholder="Item peru (e.g. Chicken Liver)" className="rounded-xl bg-[var(--surface-alt)] px-3 py-2.5 outline-none" />
        <select aria-label="Category" value={cat} onChange={(e) => setCat(e.target.value as "Chicken" | "Eggs")} className="rounded-xl bg-[var(--surface-alt)] px-3 py-2.5 font-bold outline-none">
          <option value="Chicken">Chicken</option>
          <option value="Eggs">Eggs</option>
        </select>
        <input aria-label={cat === "Eggs" ? "Rate per dozen" : "Rate per kg"} value={price} onChange={(e) => setPrice(e.target.value)} placeholder={cat === "Eggs" ? "₹/dozen" : "₹/kg"} inputMode="numeric" className="w-24 rounded-xl bg-[var(--surface-alt)] px-3 py-2.5 outline-none" />
        <button
          type="button"
          disabled={add.isPending}
          onClick={() => {
            if (!name.trim() || !price || Number(price) <= 0) return setError("Peru + rate rendu-me podu da.");
            add.mutate();
          }}
          className="rounded-full bg-[var(--accent)] px-5 py-2.5 font-bold text-[var(--on-accent)] disabled:opacity-40"
        >
          Add pannu
        </button>
      </div>
      {error && <p role="alert" className="mt-2 text-sm font-semibold text-red-600">{error}</p>}
    </section>
  );
}

function SettingsForm({ settings, onDone, adminToken }: { settings: Settings; onDone: () => void; adminToken: string | null }) {
  const [shopName, setShopName] = useState(settings.shopName);
  const [whatsapp, setWhatsapp] = useState(settings.whatsapp);
  const [location, setLocation] = useState(settings.location);
  const [deliveryCharge, setDeliveryCharge] = useState(String(settings.deliveryCharge));
  const [freeAbove, setFreeAbove] = useState(String(settings.freeDeliveryAbove));
  const [isOpen, setIsOpen] = useState(settings.isOpen);
  const [openNote, setOpenNote] = useState(settings.openNote);
  const [notice, setNotice] = useState("");
  const save = useMutation({
    mutationFn: () =>
      api.updateSettings({
        shopName: shopName.trim(),
        whatsapp: whatsapp.trim(),
        location: location.trim(),
        deliveryCharge: Math.round(Number(deliveryCharge) || 0),
        freeDeliveryAbove: Math.round(Number(freeAbove) || 0),
        isOpen,
        openNote: openNote.trim(),
        adminToken: adminToken ?? undefined,
      }),
    onSuccess: () => {
      setNotice("Settings save aayiduchu ✅");
      onDone();
    },
    onError: (e) => setNotice(e instanceof Error ? e.message : "Save aagala"),
  });

  const field = "mt-1 block w-full rounded-xl bg-[var(--surface-alt)] px-3 py-2.5 outline-none";
  return (
    <section className="mt-4 rounded-3xl bg-[var(--surface)] p-4 shadow-sm ring-1 ring-[var(--border)]">
      <h3 className="font-[family-name:var(--font-display)] text-lg font-extrabold">Shop settings</h3>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <label className="text-xs font-bold">Shop peru<input {...FIELDS.updateSettings.shopName} aria-label="Shop peru" value={shopName} onChange={(e) => setShopName(e.target.value)} className={field} /></label>
        <label className="text-xs font-bold">WhatsApp number (91 serthu)<input {...FIELDS.updateSettings.whatsapp} aria-label="WhatsApp number" value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} inputMode="tel" className={field} /></label>
        <label className="text-xs font-bold">Location<input {...FIELDS.updateSettings.location} aria-label="Location" value={location} onChange={(e) => setLocation(e.target.value)} className={field} /></label>
        <label className="text-xs font-bold">Banner note<input {...FIELDS.updateSettings.openNote} aria-label="Banner note" value={openNote} onChange={(e) => setOpenNote(e.target.value)} className={field} /></label>
        <label className="text-xs font-bold">Delivery charge (₹)<input aria-label="Delivery charge" value={deliveryCharge} onChange={(e) => setDeliveryCharge(e.target.value)} inputMode="numeric" className={field} /></label>
        <label className="text-xs font-bold">Free delivery above (₹)<input aria-label="Free delivery above" value={freeAbove} onChange={(e) => setFreeAbove(e.target.value)} inputMode="numeric" className={field} /></label>
      </div>
      <label className="mt-3 flex items-center gap-2 font-bold">
        <input type="checkbox" checked={isOpen} onChange={(e) => setIsOpen(e.target.checked)} aria-label="Shop open" className="h-5 w-5 accent-[#1faa55]" />
        Shop {isOpen ? "OPEN — order edukalam" : "CLOSED — order varaadhu"}
      </label>
      {notice && <p role="status" className="mt-2 text-sm font-bold">{notice}</p>}
      <button type="button" disabled={save.isPending} onClick={() => save.mutate()} className="mt-3 rounded-full bg-[var(--accent)] px-6 py-2.5 font-bold text-[var(--on-accent)] disabled:opacity-40">
        Settings save pannu
      </button>
    </section>
  );
}
