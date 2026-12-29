// Checks the global flat shipping rate in assets/js/checkout-pricing.js with fetch mocked (no network).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

function load(cfg, shippingBehaviour) {
  const calls = [];
  const fetchMock = async (url, opts = {}) => {
    calls.push(String(url));
    const ok = body => ({ ok: true, status: 200, json: async () => body });
    if (String(url).includes('/api/cj/product')) return ok({ variants: [{ vid: 'V1', sku: 'S1', price: 5 }, { vid: 'V2', sku: 'S2', price: 7.5 }] });
    if (String(url).includes('/api/cj/shipping')) {
      if (shippingBehaviour === 'down') return { ok: false, status: 503, json: async () => ({ error: 'supplier_temporarily_unavailable' }) };
      return ok({ currency: 'USD', country: JSON.parse(opts.body).country, methods: [{ name: 'Packet', price: 3.5 }] });
    }
    throw new Error('unexpected url ' + url);
  };
  const win = { SM_CONFIG: { cjShippingWorker: 'https://worker.example', ...cfg } };
  const ctx = vm.createContext({ window: win, fetch: fetchMock, AbortSignal, setTimeout, Date, Error, Number, Math, JSON, Promise, console });
  vm.runInContext(fs.readFileSync(new URL('../assets/js/checkout-pricing.js', import.meta.url), 'utf8').replace(/\}\)\(window\);?\s*$/, '})(window);'), ctx);
  return { quote: win.SMCheckoutPricing.quote, calls };
}
const row = (id, vkey, qty) => ({ type: 'cj', id, vkey, qty });

test('flat rate is USD 10 per global item line, whatever the quantity or destination', async () => {
  const { quote, calls } = load({ globalFlatShippingUSD: 10 });
  const r = await quote([row('PID-A', 'V1', 3), row('PID-B', 'V2', 1)], 'DE', '10115');
  assert.equal(r.globalShipping, 20);
  assert.equal(r.globalSubtotal, 5 * 1.2 * 3 + 7.5 * 1.2);
  assert.equal(r.totalUSD, Math.round((r.globalSubtotal + 20) * 100) / 100);
  assert.match(r.service, /flat rate/);
  assert.equal(calls.some(u => u.includes('/api/cj/shipping')), false);
});

test('flat rate still works when the supplier shipping service is down', async () => {
  const { quote } = load({ globalFlatShippingUSD: 10 }, 'down');
  const r = await quote([row('PID-A', 'V1', 1)], 'BR', '');
  assert.equal(r.globalShipping, 10);
});

test('setting the flat rate to 0 restores live supplier quotes', async () => {
  const { quote, calls } = load({ globalFlatShippingUSD: 0 });
  const r = await quote([row('PID-A', 'V1', 1)], 'DE', '10115');
  assert.equal(r.globalShipping, 3.5);
  assert.equal(calls.some(u => u.includes('/api/cj/shipping')), true);
});
