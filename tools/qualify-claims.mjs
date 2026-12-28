#!/usr/bin/env node
/**
 * Qualifies the blanket payment/returns claims on generated product (p/) and category (c/) pages so they match
 * /terms/, /faq/ and /returns/: cash on delivery is "if eligible", returns are "return requests".
 * Exact-string, idempotent replacements only; nothing else on the page is touched.
 *
 * Usage: node tools/qualify-claims.mjs [--check] [--limit=N] [dir]   (dir defaults to ./p; run once per directory, e.g. ./c)
 *   --check  report what would change without writing
 *   --limit  process only the first N files (use for a sample run before a bulk run)
 */
import fs from 'node:fs';
import path from 'node:path';
const args = process.argv.slice(2);
const CHECK = args.includes('--check');
const LIMIT = Number((args.find((a) => a.startsWith('--limit=')) || '').slice(8)) || Infinity;
const DIR = path.resolve(args.find((a) => !a.startsWith('--')) || 'p');

export const RULES = [
  ['meta tail', 'Cash on delivery across Pakistan, 7-day returns.', 'Eligible cash on delivery, 7-day return requests.'],
  ['meta tail (with fees)', 'Cash on delivery across Pakistan, Rs 250 delivery (free above Rs 5,000) and 7-day returns.', 'Cash on delivery if eligible, Rs 250 delivery (free above Rs 5,000) and 7-day return requests.'],
  ['body sentence', 'Pay cash on delivery anywhere in Pakistan; delivery is Rs 250, free on orders above Rs 5,000, with 7-day returns.', 'Cash on delivery may be available for eligible addresses in Pakistan; delivery is Rs 250, free on orders above Rs 5,000. Return requests can be made within 7 days.'],
  ['COD phrase', 'cash on delivery across Pakistan', 'cash on delivery if eligible'],
  ['COD sentence', 'Every order is cash on delivery in Pakistan.', 'Cash on delivery may be available for eligible local orders.'],
  ['returns sentence', 'Products can be returned within 7 days.', 'Return requests can be made within 7 days.'],
  ['returns sentence (accepted)', 'Returns accepted within 7 days.', 'Return requests within 7 days.'],
  ['returns sentence (short)', /\. 7-day returns\.(?=["<\s])/g, '. 7-day return requests.'],
  ['product-meta line', /(<p class="product-meta">[^<]*?)Cash on delivery across Pakistan(<\/p>)/g, '$1Cash on delivery if eligible$2'],
  ['buy fact', '<li>Cash on delivery across Pakistan</li>', '<li>Cash on delivery if eligible</li>'],
  ['FAQ cod answer', 'Yes. Sasta Milaga Local products are cash on delivery in Pakistan, with checkout in PKR.',
    'Cash on delivery may be available for Sasta Milaga Local products in Pakistan if your address is eligible; payment methods are confirmed at checkout.'],
  ['FAQ returns answer', 'Yes. Sasta Milaga Local products have 7-day returns in Pakistan. See the',
    'You can request a return within 7 days of receiving a Sasta Milaga Local product; support confirms eligibility. See the'],
];
export function qualify(html) {
  const hits = {};
  let out = html;
  for (const [name, from, to] of RULES) {
    const next = typeof from === 'string' ? out.split(from).join(to) : out.replace(from, to);
    if (next !== out) hits[name] = typeof from === 'string' ? out.split(from).length - 1 : (out.match(from) || []).length;
    out = next;
  }
  return { out, hits };
}
if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'))) {
  const files = fs.readdirSync(DIR).filter((f) => /\.(html|md)$/.test(f)).slice(0, LIMIT);
  const total = {}, over = [], left = []; let changed = 0;
  for (const f of files) {
    const p = path.join(DIR, f), html = fs.readFileSync(p, 'utf8'), { out, hits } = qualify(html);
    if (/across Pakistan|7-day returns|Yes\. Sasta Milaga Local/.test(out)) left.push(f);
    if (out === html) continue;
    for (const m of out.matchAll(/name="description" content="([^"]*)"/g)) if (m[1].length > 160) over.push(f);
    changed++; for (const [k, v] of Object.entries(hits)) total[k] = (total[k] || 0) + v;
    if (!CHECK) fs.writeFileSync(p, out);
  }
  console.log(JSON.stringify({ dir: DIR, scanned: files.length, changed, replacements: total, descriptionsOver160: over.length, filesStillHavingOldClaims: left.length, firstLeft: left.slice(0, 3), check: CHECK }));
}
