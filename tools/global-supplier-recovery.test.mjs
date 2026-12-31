import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const src = readFileSync(new URL('../assets/js/global-pdp.js', import.meta.url), 'utf8');
const block = src.slice(src.indexOf('  // The deployed same-origin Worker'), src.indexOf('  /* Options do not depend'));

function harness(response, data, status = 200) {
  const calls = [], chosen = [], unavailable = [];
  const state = {data: null, option: null};
  const ctx = {
    P: {pid: '123456789'}, state,
    els: {price: {}, qtyWrap: {}, dest: {}, status: {querySelector: () => null, appendChild: () => {}}},
    document: {createElement: () => ({setAttribute() {}, addEventListener() {}})},
    countrySelect: {}, destination: () => '', countryName: x => x,
    renderDescription() {}, buildGallery() {}, renderOptions() {},
    choose: o => {state.option = o; chosen.push(o);}, say() {}, setOrderable() {},
    requestFallback() {}, unavailableFallback: reason => unavailable.push(reason),
    api: () => Promise.resolve(response),
    fetch: async u => {calls.push(u); return {ok: status === 200, status, json: async () => data};},
    AbortController, setTimeout, clearTimeout,
  };
  return {ctx, calls, chosen, unavailable};
}

const fresh = {pid: '123456789', stale: false, source: 'cj_api', verifiedAt: 1796130856,
  variants: [{vid: 'variant1', sku: 'A', indicativeRetailUsd: 12}]};
const cases = [
  ['404 falls back to live supplier options', {ok: false, status: 404}, fresh, 200, 1, 1],
  ['empty WordPress options fall back to live supplier options', {ok: true, j: {options: []}}, fresh, 200, 1, 1],
  ['wrong PID rejected', {ok: false, status: 404}, {...fresh, pid: 'wrong'}, 200, 0, 1],
  ['stale supplier cache rejected', {ok: false, status: 404}, {...fresh, stale: true}, 200, 0, 1],
  ['expired supplier verification rejected', {ok: false, status: 404}, {...fresh, verifiedAt: 1796040856}, 200, 0, 1],
  ['zero-price option rejected', {ok: false, status: 404}, {...fresh, variants: [{vid: 'v', indicativeRetailUsd: 0}]}, 200, 0, 1],
  ['429 retried once then rejected', {ok: false, status: 404}, {}, 429, 0, 2],
  ['503 retried once then rejected', {ok: false, status: 404}, {}, 503, 0, 2],
  ['WordPress priced options win and read weights from the supplier list', {ok: true, j: {options: [{vid: 'store', usd: 15}], ordering_enabled: true}}, fresh,  200, 1, 1],
  ['duplicate supplier option removed', {ok: false, status: 404}, {...fresh, variants: [fresh.variants[0], fresh.variants[0]]}, 200, 1, 1],
  ['fresh empty supplier variant list is unavailable, not a quote request', {ok: false, status: 404}, {...fresh, variants: []}, 200, 0, 1],
];
for (const [name, response, raw, status, n, calls] of cases) {
  test(name, async () => {
    const data = raw && raw.verifiedAt ? {...raw, verifiedAt: Math.floor(Date.now() / 1000) - (name.startsWith('expired') ? 90000 : 0)} : raw;
    const h = harness(response, data, status);
    vm.createContext(h.ctx);
    vm.runInContext(block + '\nthis.run=load;this.normalize=normalizeSupplierOptions;', h.ctx);
    await h.ctx.run();
    assert.equal(h.chosen.length, n);
    assert.equal(h.calls.length, calls);
    if (calls) assert.equal(h.calls[0], '/api/cj/variants?pid=123456789');
    if (name.startsWith('404')) assert.equal(h.chosen[0].usd, 12);
    if (name.startsWith('duplicate')) assert.equal(h.ctx.normalize(data, Date.now()).length, 1);
    if (name.startsWith('fresh empty')) {
      assert.equal(h.unavailable.length, 1);
      assert.match(h.unavailable[0], /not available/i);
    }
  });
}
