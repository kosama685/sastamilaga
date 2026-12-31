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
    const loadFailures = [];
    async function load(url) {
      try {
        const response = await fetch(url, { headers: UA, signal: AbortSignal.timeout(10000) });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return await response.text();
      } catch (error) {
        loadFailures.push(`${url}: ${error.message}`);
        return '';
      }
    }
    const idx = await load('https://sastamilaga.com/sitemap_index.xml');
    const maps = [...idx.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
    const urls = [];
    for (const m of maps) {
      const x = await load(m);
      const all = [...x.matchAll(/<loc>([^<]+)<\/loc>/g)].map(r => r[1]);
      for (let i = 0; i < all.length; i += Math.max(1, Math.floor(all.length / 8))) urls.push(all[i]);
    }
    const required = 'https://sastamilaga.com/live-tv/';
    const sample = [required, ...new Set(urls.filter(url => url !== required))].slice(0, Math.max(1, n || 1));
    for (const url of sample) {
      bad.push(...scan(url, await load(url)));
    }
    console.log(`live pages attempted: ${sample.length}`);
    if (loadFailures.length) {
      console.error('Live URLs that failed to load:\n' + loadFailures.join('\n'));
      process.exitCode = 1;
    }
  }
  if (bad.length) { console.error('Unqualified claims found:\n' + bad.join('\n')); process.exit(1); }
  if (!process.exitCode) console.log('claims guard OK');
}
if (process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/').split('/').pop())) main();
