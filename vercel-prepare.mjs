import fs from 'node:fs';
fs.mkdirSync('hatch-stub', { recursive: true });
fs.writeFileSync('hatch-stub/package.json', JSON.stringify({ name: '@hatch/space-sdk', version: '0.0.0', type: 'module', exports: { '.': './index.js', './client': './client.js', './fields': './client.js' } }, null, 2));
const actionClient = [
  'export function createActionClient() {',
  '  const ok = async () => ({ ok: true, success: true, id: Date.now(), orderId: Date.now(), orderNumber: "WA-" + Date.now(), products: [], settings: {}, orders: [] });',
  '  return new Proxy({}, { get: () => ok });',
  '}'
];
fs.writeFileSync('hatch-stub/index.js', [...actionClient, 'export default {};'].join('\n'));
fs.writeFileSync('hatch-stub/client.js', [
  'import React from "react";',
  'import { QueryClient } from "@tanstack/react-query";',
  'export const spaceQueryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });',
  'export function SpaceProvider({ children }) { return React.createElement(React.Fragment, null, children); }',
  'export function useSpaceQueryClient() { return spaceQueryClient; }',
  ...actionClient,
  'function fields(prefix) { return new Proxy(function () {}, { get: (t, p) => { if (p === Symbol.toPrimitive) return () => prefix; if (p === "toString") return () => prefix; return fields(prefix ? prefix + "." + String(p) : String(p)); }, apply: () => prefix }); }',
  'export function actionFields() { return fields(""); }',
  'export default {};'
].join('\n'));
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
pkg.dependencies = pkg.dependencies || {};
for (const section of ['dependencies', 'devDependencies']) {
  if (!pkg[section]) continue;
  for (const [name, version] of Object.entries(pkg[section])) {
    if (typeof version === 'string' && version.startsWith('file:/')) delete pkg[section][name];
  }
}
Object.assign(pkg.dependencies, {
  '@hatch/space-sdk': 'file:./hatch-stub',
  'lucide-react': '^0.469.0',
  '@tanstack/react-query': '^5.62.0',
  'esbuild': '^0.25.0',
  'tailwindcss': '^4.0.0',
  '@tailwindcss/postcss': '^4.0.0',
  'postcss': '^8.4.49'
});
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2));
console.log('Prepared package.json and Hatch SDK stub for Vercel static build');
