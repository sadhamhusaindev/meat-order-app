import fs from 'node:fs';
import path from 'node:path';
import * as esbuild from 'esbuild';
import postcss from 'postcss';
import tailwindcss from '@tailwindcss/postcss';
fs.rmSync('dist', { recursive: true, force: true });
fs.mkdirSync('dist', { recursive: true });
const cssPlugin = {
  name: 'tailwind-css',
  setup(build) {
    build.onLoad({ filter: /\.css$/ }, async (args) => {
      let css = fs.readFileSync(args.path, 'utf8');
      css = css.replace(/@import\s+["']tailwindcss-safe-area["'];?/g, '');
      const result = await postcss([tailwindcss()]).process(css, { from: args.path });
      return { contents: result.css, loader: 'css', resolveDir: path.dirname(args.path) };
    });
  }
};
await esbuild.build({
  entryPoints: ['client/src/main.tsx'],
  bundle: true,
  minify: true,
  format: 'esm',
  platform: 'browser',
  target: ['es2020'],
  jsx: 'automatic',
  outfile: 'dist/app.js',
  assetNames: '[name]-[hash]',
  publicPath: './',
  alias: {
    '@hatch/space-sdk/fields': './hatch-stub/client.js',
    '@hatch/space-sdk/client': './hatch-stub/client.js',
    '@hatch/space-sdk': './hatch-stub/index.js'
  },
  loader: { '.jpg': 'file', '.jpeg': 'file', '.png': 'file', '.svg': 'file', '.webp': 'file', '.gif': 'file' },
  define: { 'process.env.NODE_ENV': '"production"' },
  plugins: [cssPlugin],
  logLevel: 'info'
});
let html = fs.readFileSync('client/index.html', 'utf8');
html = html.replace('./src/main.tsx', './app.js');
if (!html.includes('app.css')) html = html.replace('</head>', '  <link rel="stylesheet" href="./app.css" />\n  </head>');
fs.writeFileSync('dist/index.html', html);
for (const file of ['manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png']) {
  const src = path.join('client', file);
  if (fs.existsSync(src)) fs.copyFileSync(src, path.join('dist', file));
}
console.log('Static build written to dist/');
