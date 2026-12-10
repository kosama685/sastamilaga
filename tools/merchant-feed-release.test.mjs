import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { loadTaxonomy, classify, RULES, BROAD } from './merchant-categories.mjs';
import { galleryOf } from './merchant-gallery.mjs';
import { sniff, dims } from './merchant-image-probe.mjs';
const tax = loadTaxonomy(new URL('../data/google-product-taxonomy.en-US.txt', import.meta.url).pathname.replace(/^\/(\w:)/, '$1'));

test('every taxonomy path used by the rules and fallbacks exists in the official file', () => {
  for (const [, p] of RULES) assert.ok(tax.byPath.has(p), p);
  for (const p of Object.values(BROAD)) assert.ok(tax.byPath.has(p), p);
});
test('category rules pick the specific node and fall back to a true broad ancestor', () => {
  assert.equal(classify('Matte Liquid Lipstick', 'Health & Beauty', tax).path, 'Health & Beauty > Personal Care > Cosmetics > Makeup > Lip Makeup');
  assert.equal(classify('Wireless Bluetooth Earbuds', 'Electronics & Appliances', tax).path, 'Electronics > Audio > Audio Components > Headphones & Headsets');
  assert.equal(classify('Trail Loop Strap Band for Watch', 'Smart Watches', tax).confidence, 'broad');
  const b = classify('Mystery thing', 'Tools & DIY', tax); assert.equal(b.confidence, 'broad'); assert.equal(b.path, 'Hardware');
  assert.equal(classify('Mystery thing', 'Uncategorized', tax), null);
});
test('split supplier file names are re-joined and placeholders dropped', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gal-')); const f = path.join(dir, 'p.html');
  const img = ['https://admin.yourmart.pk/storage/x/Name', 'End(1)_1.webp', '../assets/brand/no-image.svg', 'https://hhcnewapp.blr1.cdn.digitaloceanspaces.com/a/b.jpg'];
  fs.writeFileSync(f, '<script type="application/ld+json">' + JSON.stringify({ '@graph': [{ '@type': 'Product', sku: 'T-1', image: img }] }) + '</script>');
  assert.deepEqual(galleryOf(f, null), ['https://admin.yourmart.pk/storage/x/Name,End(1)_1.webp', 'https://hhcnewapp.blr1.cdn.digitaloceanspaces.com/a/b.jpg']);
});
test('image sniffing trusts bytes, not the extension', () => {
  const png = Buffer.alloc(40); png.writeUInt32BE(0x89504e47, 0); png.writeUInt32BE(640, 16); png.writeUInt32BE(480, 20);
  assert.equal(sniff(png), 'png'); assert.deepEqual(dims(png, 'png'), [640, 480]);
  assert.equal(sniff(Buffer.from('....ftypisom....')), 'mp4');
});
