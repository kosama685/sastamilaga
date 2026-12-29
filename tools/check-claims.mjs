// Guard: fails if unqualified delivery/payment/returns claims return to shared sources or sampled live pages.
// Usage: node tools/check-claims.mjs [--live[=N]]   (default: sources only)
import fs from 'node:fs';
export const BANNED = [   // matched case-insensitively
  'Worldwide delivery on global items',
  'Step by step, pay on delivery',
  'Hassle-free 7-day returns',
  'cash on delivery across Pakistan',
  'Cash on delivery is available across Pakistan',
  'bank transfer and wallets also work',
  'PayPal, bank transfer, COD',
];
export const SOURCES = ['partials/chrome.json', 'partials/chrome-runtime.json', 'tools/enhance-faq-schema.mjs',
  'tools/enrich-categories.mjs', 'tools/build-blog.mjs', 'assets/js/pdp-static.js', 'app.js', '404.html'];
export const scan = (name, text) => BANNED.filter(b => text.toLowerCase().includes(b.toLowerCase())).map(b => `${name}: "${b}"`);
async function main() {
  const bad = [];
  for (const f of SOURCES) if (fs.existsSync(f)) bad.push(...scan(f, fs.readFileSync(f, 'utf8')));
  const live = process.argv.find(a => a.startsWith('--live'));
  if (live) {
    const n = +(live.split('=')[1] || 60), UA = { 'User-Agent': 'sm-claims-guard' };
    const idx = await (await fetch('https://sastamilaga.com/sitemap_index.xml', { headers: UA })).text();
    const maps = [...idx.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
    const urls = [];
    for (const m of maps) {
      const x = await (await fetch(m, { headers: UA })).text();
      const all = [...x.matchAll(/<loc>([^<]+)<\/loc>/g)].map(r => r[1]);
      for (let i = 0; i < all.length; i += Math.max(1, Math.floor(all.length / 8))) urls.push(all[i]);
    }
    for (const u of urls.slice(0, n)) {
      const r = await fetch(u, { headers: UA });
      if (r.ok) bad.push(...scan(u, await r.text()));
    }
    console.log(`live pages sampled: ${Math.min(n, urls.length)}`);
  }
  if (bad.length) { console.error('Unqualified claims found:\n' + bad.join('\n')); process.exit(1); }
  console.log('claims guard OK');
}
if (process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/').split('/').pop())) main();
