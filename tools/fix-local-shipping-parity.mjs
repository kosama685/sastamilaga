#!/usr/bin/env node
/**
 * Align static local product shipping claims with the published checkout policy:
 * local delivery is Rs 250, and free on orders above Rs 5,000 (config.js deliveryFee/freeDeliveryFrom,
 * /shipping/ page, Merchant feed). Products priced above Rs 5,000 ship free.
 * Idempotent; writes only shippingRate and the visible buy-panel delivery fact.
 * Run: node tools/fix-local-shipping-parity.mjs
 */
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const dir = path.join(root, 'p');
const files = fs.readdirSync(dir).filter(f => f.endsWith('.html')).sort();
const FEE = 250, FREE_ABOVE = 5000;
const counts = {files: files.length, changed: 0, schemaUpdated: 0, factUpdated: 0, missingPrice: 0, missingSchema: 0, freePages: 0, paidPages: 0};

const schemaRe = /("shippingRate"\s*:\s*\{\s*"@type"\s*:\s*"MonetaryAmount",\s*"value"\s*:\s*"?)([^",}]+)("?)/;
const factRe = /<li>Delivery charge(?: Rs [0-9,]+)?, shown at checkout<\/li>/;

for (const name of files) {
  const file = path.join(dir, name);
  let html = fs.readFileSync(file, 'utf8');
  const priceMatch = html.match(/"offers":\s*\{[^}]*"price"\s*:\s*"(\d+(?:\.\d+)?)"/);
  if (!priceMatch) { counts.missingPrice++; continue; }
  const price = Number(priceMatch[1]);
  const free = price > FREE_ABOVE;
  const expected = free ? '0' : String(FEE);
  if (free) counts.freePages++; else counts.paidPages++;
  const before = html;
  let changedSchema = false, changedFact = false;
  const sm = schemaRe.exec(html);
  if (!sm) counts.missingSchema++;
  else if (sm[2] !== expected) {
    html = html.replace(schemaRe, (_, pre, _val, post) => pre + expected + post);
    changedSchema = true;
  }
  const fact = free
    ? '<li>Free local delivery in Pakistan (orders above Rs 5,000)</li>'
    : `<li>Delivery charge Rs ${FEE}, free on orders above Rs 5,000</li>`;
  if (factRe.test(html)) {
    const next = html.replace(factRe, fact);
    if (next !== html) { html = next; changedFact = true; }
  }
  if (html !== before) {
    fs.writeFileSync(file, html);
    counts.changed++;
    if (changedSchema) counts.schemaUpdated++;
    if (changedFact) counts.factUpdated++;
  }
}
console.log(JSON.stringify({policy: {deliveryFeePKR: FEE, freeAbovePKR: FREE_ABOVE}, ...counts}, null, 2));
