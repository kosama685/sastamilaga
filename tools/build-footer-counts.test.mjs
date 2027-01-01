import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {catalogueCounts, setCounts} from './build-footer-counts.mjs';

const read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const rows = html => [...html.matchAll(/<li><a href="([^"]*)">[^<]*<\/a>(?: <span class="smf-category-count">([\d,]+)<\/span>)?<\/li>/g)];
const footer = JSON.parse(read('partials/chrome.json')).footer;
const list = footer.match(/<ul class="smf-storefront-categories">[\s\S]*?<\/ul>/)[0];

test('every footer count equals the count printed on its category page', () => {
  const found = rows(list);
  assert.ok(found.length > 20);
  for (const [, href, count] of found) {
    if (!/^c\//.test(href)) { assert.equal(count, undefined, href + ' has no catalogue category'); continue; }
    const page = read(href);
    assert.equal(count, page.slice(page.indexOf('<main')).match(/([\d,]+) products/)[1], href);
  }
});
test('the shared footer, its runtime copy and built-in footers agree with the catalogue', () => {
  const counts = catalogueCounts(read('assets/data/products-lite.js'));
  for (const f of ['partials/chrome.json', 'partials/chrome-runtime.json', 'index.html', 'about/index.html', 'ur/about/index.html']) assert.equal(setCounts(read(f), counts), read(f), f);
});
test('works on escaped JSON, and removes a count that has no category', () => {
  const html = '<ul class="smf-storefront-categories"><li><a href="../c/toys.html">Toys</a> <span class="smf-category-count">9</span></li><li><a href="search/?q=x">X</a> <span class="smf-category-count">8</span></li></ul>';
  const want = '<ul class="smf-storefront-categories"><li><a href="../c/toys.html">Toys</a> <span class="smf-category-count">1,200</span></li><li><a href="search/?q=x">X</a></li></ul>';
  assert.equal(setCounts(html, {toys: 1200}), want);
  assert.equal(setCounts(JSON.stringify(html), {toys: 1200}), JSON.stringify(want));
});
