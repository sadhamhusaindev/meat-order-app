import fs from 'node:fs';
import path from 'node:path';
import * as esbuild from 'esbuild';
import postcss from 'postcss';
import tailwindcss from '@tailwindcss/postcss';
fs.rmSync('dist', { recursive: true, force: true });
fs.mkdirSync('dist', { recursive: true });
try {
  const actions = fs.readFileSync('server/src/actions.ts', 'utf8');
  const extract = (name) => {
    const match = actions.match(new RegExp('const ' + name + '[^=]*=\\s*([\\[\\{][\\s\\S]*?\\n[\\]\\}]);'));
    if (!match) throw new Error('Could not extract ' + name);
    const literal = match[1].replace(/\bas const\b/g, '');
    return Function('return (' + literal + ')')();
  };
  const products = extract('SEED_PRODUCTS').map((p, i) => ({ id: i + 1, active: 1, sortOrder: i, description: '', unit: 'kg', category: 'Chicken', imageKey: '', ...p, available: p.available === undefined ? true : Boolean(p.available) }));
  let seedSettings = {};
  try { seedSettings = extract('SEED_SETTINGS'); } catch {}
  const settings = { shopName: 'E.V.A. Abdullah Broilers', tagline: '', announcement: '', address: '', phone: '', whatsapp: '919751665121', whatsappNumber: '919751665121', upiId: '', openTime: '07:00', closeTime: '21:00', deliveryFee: 0, freeDeliveryAbove: 0, minOrder: 0, isOpen: true, ...seedSettings };
  settings.isOpen = Boolean(settings.isOpen);
  if (!settings.whatsapp || settings.whatsapp.includes('X')) settings.whatsapp = '919751665121';
  fs.mkdirSync('hatch-stub', { recursive: true });
  fs.writeFileSync('hatch-stub/catalog.json', JSON.stringify({ products, settings }));
  const client = fs.readFileSync('hatch-stub/client.js', 'utf8');
  const patched = "import catalog from './catalog.json';\n" + client.replace('return new Proxy({}, { get: () => async () => { throw new Error("Backend unavailable in static deployment"); } });', 'return new Proxy({ getShop: async () => ({ products: catalog.products, settings: catalog.settings, isOpen: catalog.settings.isOpen !== false }) }, { get: (t, p) => t[p] || (async () => { throw new Error("Backend unavailable in static deployment"); }) });');
  fs.writeFileSync('hatch-stub/client.js', patched);
  console.log('Embedded catalogue:', products.length, 'products');
} catch (error) { console.warn('Catalogue embed failed:', error.message); }
const cssPlugin = { name: 'tailwind-css', setup(build) { build.onLoad({ filter: /\.css$/ }, async (args) => { let css = fs.readFileSync(args.path, 'utf8'); css = css.replace(/@import\s+["']tailwindcss-safe-area["'];?/g, ''); const result = await postcss([tailwindcss()]).process(css, { from: args.path }); return { contents: result.css, loader: 'css', resolveDir: path.dirname(args.path) }; }); } };
const sourcePlugin = { name: 'strip-macro-attributes', setup(build) { build.onLoad({ filter: /\.(tsx|ts|jsx|js)$/ }, (args) => { if (args.path.includes('node_modules')) return null; let contents = fs.readFileSync(args.path, 'utf8'); contents = contents.replace(/\s+with\s*\{\s*type:\s*["']macro["']\s*\}/g, ''); const loader = args.path.endsWith('.tsx') ? 'tsx' : args.path.endsWith('.ts') ? 'ts' : args.path.endsWith('.jsx') ? 'jsx' : 'js'; return { contents, loader, resolveDir: path.dirname(args.path) }; }); } };
await esbuild.build({ entryPoints: ['client/src/main.tsx'], bundle: true, minify: true, format: 'esm', platform: 'browser', target: ['es2020'], jsx: 'automatic', outfile: 'dist/app.js', assetNames: '[name]-[hash]', publicPath: './', alias: { '@hatch/space-sdk/fields': './hatch-stub/client.js', '@hatch/space-sdk/client': './hatch-stub/client.js', '@hatch/space-sdk': './hatch-stub/index.js' }, loader: { '.jpg': 'file', '.jpeg': 'file', '.png': 'file', '.svg': 'file', '.webp': 'file', '.gif': 'file', '.json': 'json' }, define: { 'process.env.NODE_ENV': '"production"' }, plugins: [sourcePlugin, cssPlugin], logLevel: 'info' });
let html = fs.readFileSync('client/index.html', 'utf8');
html = html.replace('./src/main.tsx', './app.js');
if (!html.includes('app.css')) html = html.replace('</head>', '  <link rel="stylesheet" href="./app.css" />\n  </head>');
html = html.replace('</body>', '<script>window.addEventListener("error",function(e){var d=document.createElement("pre");d.style.cssText="position:fixed;inset:0;background:#fff;color:#900;padding:16px;z-index:99999;white-space:pre-wrap";d.textContent="Error: "+(e.message||e.error);document.body.appendChild(d)});</script></body>');
fs.writeFileSync('dist/index.html', html);
for (const file of ['manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png']) { const src = path.join('client', file); if (fs.existsSync(src)) fs.copyFileSync(src, path.join('dist', file)); }
console.log('Static build written to dist/');
