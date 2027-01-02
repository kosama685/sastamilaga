// The "Added to cart" confirmation in assets/js/woo-bridge.js, for a local product page and a global item.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { createRequire } from 'node:module';
const { parseHTML } = createRequire(import.meta.url)('linkedom');
const code = fs.readFileSync(new URL('../assets/js/woo-bridge.js', import.meta.url), 'utf8');

function open(html) {
  const { document, window } = parseHTML(`<!doctype html><html><head></head><body><span class="smh-cart__count">0</span><main>${html}</main></body></html>`);
  Object.defineProperty(document, 'scripts', { value: [] });   // linkedom has no document.scripts
  const store = {}, handlers = {};
  const localStorage = { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); } };
  const g = { document, localStorage, CustomEvent: window.CustomEvent, URL, setTimeout: (f, ms) => { if (!ms) f(); }, clearTimeout() {},
    location: { pathname: '/p/mug-hhc-1.html', href: 'https://sastamilaga.com/p/mug-hhc-1.html', origin: 'https://sastamilaga.com', hash: '', search: '' },
    addEventListener: (type, f) => { (handlers[type] ||= []).push(f); } };
  g.window = g; vm.runInNewContext(code, g);
  const click = target => handlers.click.forEach(f => f({ target, preventDefault() {}, stopImmediatePropagation() {} }));
  return { document, store, click, SMStore: g.SMStore, panel: () => document.getElementById('sm-store-feedback') };
}

test('a local product page confirms the item, the chosen quantity, the cart size and a checkout button', () => {
  const p = open('<section class="pdp"><div class="gallery-main"><img src="https://x.test/mug.jpg"></div><h1>Mug &amp;amp; Lid</h1><b id="qty">3</b><a id="add" href="../#/product/mug">Add to cart</a></section>');
  p.click(p.document.getElementById('add'));
  assert.deepEqual(JSON.parse(p.store.sm_cart), [{ id: 'hhc-1', qty: 3 }]);
  assert.match(p.panel().textContent, /Added to cart.*Mug & Lid.*Quantity added: 3 · 3 items in cart/s);
  assert.deepEqual([...p.panel().querySelectorAll('a')].map(a => a.textContent + ' ' + a.getAttribute('href')), ['View cart /#/cart', 'Checkout /#/checkout']);
  assert.equal(p.document.querySelector('.smh-cart__count').textContent, '3');
});

test('a global item confirms its option, and a refused second add clears the old confirmation', () => {
  const p = open(''), item = { id: 'P1', name: 'Bag', vkey: 'V1', vname: 'Black', unit: 12, qty: 2, ship: 'Flat rate' };
  assert.equal(p.SMStore.addCj(item).ok, true);
  p.SMStore.added(item);
  assert.match(p.panel().textContent, /Bag.*Black.*Quantity added: 2 · 2 items in cart/s);
  assert.equal(p.SMStore.addCj(item).ok, false);
  assert.equal(p.panel(), null);
});
