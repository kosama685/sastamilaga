// Checks the flat shipping rate and its weight limit in assets/js/checkout-pricing.js, using the real config.js, with fetch mocked (no network).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { execFileSync } from 'node:child_process';

const read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
function load(shippingBehaviour, cfg = {}) {
  const calls = [];
  const fetchMock = async (url, opts = {}) => {
    const ok = body => ({ ok: true, status: 200, json: async () => body });
    if (String(url).includes('/api/cj/product')) return ok({ variants: [{ vid: 'V1', sku: 'S1', price: 5, weight: 100 }, { vid: 'V2', sku: 'S2', price: 7.5, weight: 490 }, { vid: 'V3', sku: 'S3', price: 5 }] });
    if (String(url).includes('/api/cj/shipping')) {
      if (shippingBehaviour === 'down') return { ok: false, status: 503, json: async () => ({ error: 'supplier_temporarily_unavailable' }) };
      calls.push(JSON.parse(opts.body).items.map(i => i.vid + 'x' + i.qty).join());
      return ok({ currency: 'USD', country: JSON.parse(opts.body).country, methods: [{ name: 'Packet', price: 80.1 }] });
    }
    throw new Error('unexpected url ' + url);
  };
  const win = {};
  const ctx = vm.createContext({ window: win, fetch: fetchMock, AbortSignal, setTimeout, Date, Error, Number, Math, JSON, Promise, console });
  vm.runInContext(read('assets/js/config.js'), ctx);
  Object.assign(win.SM_CONFIG, cfg);
  vm.runInContext(read('assets/js/checkout-pricing.js'), ctx);
  return { quote: win.SMCheckoutPricing.quote, calls };
}
const row = (id, vkey, qty) => ({ type: 'cj', id, vkey, qty });

test('light lines ship at USD 10 each, without a freight lookup', async () => {
  const { quote, calls } = load('down');
  const r = await quote([row('PID-A', 'V1', 2), row('PID-B', 'V1', 1)], 'BR', '');
  assert.equal(r.globalShipping, 20);
  assert.equal(r.totalUSD, 5 * 1.2 * 3 + 20);
  assert.deepEqual(calls, []);
});

test('ten 490 g items pay the live carrier rate, not USD 10', async () => {
  const { quote } = load();
  assert.equal((await quote([row('PID-B', 'V2', 10)], 'US', '10001')).globalShipping, 80.1);
});

test('the limit is weight x quantity: 200 g is flat, 300 g is quoted', async () => {
  const { quote } = load();
  assert.equal((await quote([row('PID-A', 'V1', 2)], 'US', '')).globalShipping, 10);
  assert.equal((await quote([row('PID-A', 'V1', 3)], 'US', '')).globalShipping, 80.1);
});

test('a mixed cart quotes only the heavy lines and those without a weight', async () => {
  const { quote, calls } = load();
  const r = await quote([row('PID-A', 'V1', 1), row('PID-B', 'V2', 1), row('PID-C', 'V3', 1)], 'US', '');
  assert.equal(r.globalShipping, 90.1);
  assert.equal(r.service, 'flat rate + Packet');
  assert.deepEqual(calls, ['V2x1,V3x1']);
});

test('no live rate for a heavy line: no total, never the flat rate', async () => {
  await assert.rejects(load('down').quote([row('PID-B', 'V2', 10)], 'US', ''), /quotation/);
});

test('rate 0 sends every line to the live quote', async () => {
  const { quote } = load(undefined, { globalFlatRateUSD: 0 });
  assert.equal((await quote([row('PID-A', 'V1', 1)], 'DE', '')).globalShipping, 80.1);
});

test('the product page template loads the shop settings before the page script', () => {
  for (const f of ['assets/templates/global-pdp.html', 'workers/global-pdp/worker.js'])
    assert.match(read(f), /config\.js\?v=[^"]+" defer><\/script>\s*<script src="\/assets\/js\/global-pdp\.js/);
});

test('checkout ignores a saved delivery price that expired or was for another quantity or country', () => {
  const app = read('app.js');
  const current = new Function('return ' + /const gShipCurrent = (.+);/.exec(app)[1])();
  const line = {ship: 'Flat rate', shipCountry: 'SA', qty: 1, shipQty: 1, shipExpiresAt: Date.now() + 60000};
  assert.equal(current(line, 'SA'), true);
  assert.equal(current(line, 'US'), false);
  assert.equal(current({...line, qty: 2}, 'SA'), false);
  assert.equal(current({...line, shipExpiresAt: Date.now() - 1}, 'SA'), false);
  assert.equal(current({...line, ship: ''}, 'SA'), false);
  assert.match(app, /shipping: \$\{gShipCurrent\(x, checkoutCountry\(\)\) \? x\.ship : 'to be confirmed'\}/);   // saved order
});

test('scripts cached from before the weight limit find no flat rate in the new settings', () => {
  assert.doesNotMatch(read('assets/js/config.js'), /^\s*globalFlatShippingUSD\s*:/m);
});

test('every page loads the shipping scripts with the same version tag', () => {
  // Bump it everywhere when one of these files changes. Without a tag, /app.js and /assets/js/config.js come from the live TV Worker's frozen copy.
  const out = execFileSync('git', ['grep', '--cached', '-hoE', '["/](app|assets/js/(config|global|global-pdp|checkout-pricing))\\.js[^"]*"',
    '--', '*.html', 'workers/global-pdp/worker.js', ':!backup', ':!docs', ':!reports', ':!staging', ':!old-index.html'], { encoding: 'utf8', cwd: new URL('..', import.meta.url) });
  const versions = new Set(out.match(/\.js[^"]*/g));
  assert.equal(versions.size, 1, [...versions].join(', '));
  assert.match([...versions][0], /^\.js\?v=[\w.-]+$/);
});
