#!/usr/bin/env node
/** Verify static local /p/*.html shipping schema and visible buy-panel fact against the published
 * checkout policy (Rs 250, free above Rs 5,000; config.js deliveryFee/freeDeliveryFrom, /shipping/).
 * Read-only. Run: node tools/audit-local-shipping-parity.mjs [--enforce]
 */
import fs from 'node:fs';
import path from 'node:path';
const ROOT = process.cwd(), folder = path.join(ROOT, 'p');
const output = path.join(ROOT, 'reports', 'seo', 'local-shipping-parity.json');
const FEE = 250, FREE_ABOVE = 5000;
const files = fs.readdirSync(folder).filter(f => f.endsWith('.html'));
const groups = new Map(), samples = [];
const counts = {files: files.length, withShippingSchema: 0, withVisiblePolicyRate: 0, conflicts: 0, factConflicts: 0, unparseable: 0, unknown: 0, freeAboveThreshold: 0};
for (const name of files) {
  const html = fs.readFileSync(path.join(folder, name), 'utf8');
  const priceMatch = html.match(/"offers":\s*\{[^}]*"price"\s*:\s*"(\d+(?:\.\d+)?)"/);
  if (!priceMatch) { counts.unknown++; continue; }
  const price = Number(priceMatch[1]);
  const expected = price > FREE_ABOVE ? '0' : String(FEE);
  if (price > FREE_ABOVE) counts.freeAboveThreshold++;
  const schema = html.match(/"shippingDetails"\s*:\s*\{[^}]*"shippingRate"\s*:\s*\{[^}]*"value"\s*:\s*"?(\d+(?:\.\d+)?)/);
  if (!schema) { counts.unknown++; continue; }
  counts.withShippingSchema++;
  const schemaRate = String(Number(schema[1]));
  if (schemaRate !== expected) {
    counts.conflicts++;
    const k = schemaRate + ' vs ' + expected;
    groups.set(k, (groups.get(k) || 0) + 1);
    if (samples.length < 30) samples.push({url: 'https://sastamilaga.com/p/' + name, pricePKR: price, schemaRatePKR: schemaRate, expectedShippingPKR: Number(expected)});
  }
  const fact = html.match(/<li>Delivery charge(?: Rs ([0-9,]+))?, shown at checkout<\/li>|<li>(Free local delivery[^<]*|Delivery charge Rs [0-9,]+[^<]*)<\/li>/);
  if (fact) {
    counts.withVisiblePolicyRate++;
    const factRate = /Free local delivery/.test(fact[0]) ? '0' : (fact[1] || (fact[0].match(/Rs ([0-9,]+)/) || [])[1] || '').replace(/,/g, '');
    if (factRate !== expected) {
      counts.factConflicts++;
      if (samples.length < 30) samples.push({url: 'https://sastamilaga.com/p/' + name, visibleFact: fact[0], expectedShippingPKR: Number(expected)});
    }
  }
}
const report = {generatedAt: new Date().toISOString(), policy: {deliveryFeePKR: FEE, freeAbovePKR: FREE_ABOVE}, scope: 'Static local /p/*.html shipping schema and buy-panel delivery fact compared with published checkout policy', counts, conflictGroups: Object.fromEntries(groups), samples, safe: true};
fs.mkdirSync(path.dirname(output), {recursive: true});
fs.writeFileSync(output, JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({counts, groups: Object.fromEntries(groups), report: output}));
if (process.argv.includes('--enforce') && (counts.conflicts || counts.factConflicts)) process.exitCode = 1;
