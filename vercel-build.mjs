import fs from 'node:fs';
import path from 'node:path';
import * as esbuild from 'esbuild';
import postcss from 'postcss';
import tailwindcss from '@tailwindcss/postcss';
const SHOP_WHATSAPP = '918121968540';
const SHOP_PHONE = '+91 81219 68540';
fs.rmSync('dist', { recursive: true, force: true });
fs.mkdirSync('dist', { recursive: true });
try {
  const actions = fs.readFileSync('server/src/actions.ts', 'utf8');
  const extract = (name) => { const match = actions.match(new RegExp('const ' + name + '[^=]*=\\s*([\\[\\{][\\s\\S]*?\\n[\\]\\}]);')); if (!match) throw new Error('Could not extract ' + name); return Function('return (' + match[1].replace(/\bas const\b/g, '') + ')')(); };
  const products = extract('SEED_PRODUCTS').map((p, i) => ({ id: i + 1, active: 1, sortOrder: i, description: '', unit: 'kg', category: 'Chicken', imageKey: '', ...p, available: p.available === undefined ? true : Boolean(p.available) }));
  let seedSettings = {};
  try { seedSettings = extract('SEED_SETTINGS'); } catch {}
  const settings = { shopName: 'E.V.A. Abdullah Broilers', tagline: '', announcement: '', address: '', upiId: '', openTime: '07:00', closeTime: '21:00', deliveryFee: 0, freeDeliveryAbove: 0, minOrder: 0, isOpen: true, ...seedSettings, phone: SHOP_PHONE, whatsapp: SHOP_WHATSAPP, whatsappNumber: SHOP_WHATSAPP };
  settings.isOpen = Boolean(settings.isOpen);
  fs.mkdirSync('hatch-stub', { recursive: true });
  fs.writeFileSync('hatch-stub/catalog.json', JSON.stringify({ products, settings }));
  const client = fs.readFileSync('hatch-stub/client.js', 'utf8');
  const placeOrder = `placeOrder: async (input) => { const data = input && typeof input === 'object' ? input : {}; const raw = data.lines || data.items || []; const lines = raw.map((line) => { const product = catalog.products.find((p) => String(p.id) === String(line.productId ?? line.id)) || {}; const qty = Number(line.qty ?? line.quantity ?? 1); const packs = product.packs || product.packOptions || product.options || []; const pack = Array.isArray(packs) ? packs.find((x) => String(x.label || x.name || x.size) === String(line.packLabel || line.pack || line.size)) : null; let price = Number(line.price ?? line.unitPrice ?? pack?.price ?? pack?.amount ?? 0); if (!price && product.price) { const grams = parseFloat(String(line.packLabel || line.pack || '').replace(/[^0-9.]/g, '')) || 0; const isKg = /kg/i.test(String(line.packLabel || '')) && grams <= 10; price = grams ? Math.round(Number(product.price) * (isKg ? grams : grams / 1000)) : Number(product.price); } if (!price) price = Number(product.price500 ?? product.pricePer500g ?? product.mrp ?? 0); const amount = price * qty; const name = line.name || line.productName || product.name || product.title || 'Item'; return { ...line, productId: line.productId ?? product.id, name, productName: name, qty, quantity: qty, price, unitPrice: price, amount, lineTotal: amount, total: amount }; }); const total = lines.reduce((sum, line) => sum + line.amount, 0); return { ...data, ok: true, success: true, id: Date.now(), orderId: Date.now(), orderNumber: 'WA-' + Date.now(), lines, items: lines, total, grandTotal: total, amount: total, totalAmount: total, subtotal: total, subtotalAmount: total, deliveryFee: 0, deliveryCharge: 0, discount: 0 }; }`;
  const patched = "import catalog from './catalog.json';\n" + client.replace('return new Proxy({}, { get: () => ok });', 'return new Proxy({ getShop: async () => ({ products: catalog.products, settings: catalog.settings, isOpen: catalog.settings.isOpen !== false }), ' + placeOrder + ' }, { get: (t, p) => t[p] || ok });');
  fs.writeFileSync('hatch-stub/client.js', patched);
  console.log('Embedded catalogue:', products.length, 'products');
} catch (error) { console.warn('Catalogue embed failed:', error.message); }
const cssPlugin = { name: 'tailwind-css', setup(build) { build.onLoad({ filter: /\.css$/ }, async (args) => { let css = fs.readFileSync(args.path, 'utf8'); css = css.replace(/@import\s+["']tailwindcss-safe-area["'];?/g, ''); const result = await postcss([tailwindcss()]).process(css, { from: args.path }); return { contents: result.css, loader: 'css', resolveDir: path.dirname(args.path) }; }); } };
const sourcePlugin = { name: 'strip-macro-attributes', setup(build) { build.onLoad({ filter: /\.(tsx|ts|jsx|js)$/ }, (args) => { if (args.path.includes('node_modules')) return null; let contents = fs.readFileSync(args.path, 'utf8'); contents = contents.replace(/\s+with\s*\{\s*type:\s*["']macro["']\s*\}/g, ''); const loader = args.path.endsWith('.tsx') ? 'tsx' : args.path.endsWith('.ts') ? 'ts' : args.path.endsWith('.jsx') ? 'jsx' : 'js'; return { contents, loader, resolveDir: path.dirname(args.path) }; }); } };
await esbuild.build({ entryPoints: ['client/src/main.tsx'], bundle: true, minify: true, format: 'esm', platform: 'browser', target: ['es2020'], jsx: 'automatic', outfile: 'dist/app.js', assetNames: '[name]-[hash]', publicPath: './', alias: { '@hatch/space-sdk/fields': './hatch-stub/client.js', '@hatch/space-sdk/client': './hatch-stub/client.js', '@hatch/space-sdk': './hatch-stub/index.js' }, loader: { '.jpg': 'file', '.jpeg': 'file', '.png': 'file', '.svg': 'file', '.webp': 'file', '.gif': 'file', '.json': 'json' }, define: { 'process.env.NODE_ENV': '"production"' }, plugins: [sourcePlugin, cssPlugin], logLevel: 'info' });
let html = fs.readFileSync('client/index.html', 'utf8');
html = html.replace('./src/main.tsx', './app.js');
if (!html.includes('app.css')) html = html.replace('</head>', '  <link rel="stylesheet" href="./app.css" />\n  </head>');
fs.writeFileSync('dist/index.html', html);
for (const file of ['manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png']) { const src = path.join('client', file); if (fs.existsSync(src)) fs.copyFileSync(src, path.join('dist', file)); }
console.log('Static build written to dist/');
