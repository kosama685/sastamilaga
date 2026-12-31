// The browser map (assets/js/market.js) and the server map (wordpress/mu-plugins/sm-currency.php) must stay identical.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
test('country to currency maps match', () => {
  const js = Object.fromEntries([...read('assets/js/market.js').match(/var CUR = \{([^}]*)\}/)[1].matchAll(/([A-Z]{2}):'([A-Z]{3})'/g)].map(m => [m[1], m[2]]));
  const php = Object.fromEntries([...read('wordpress/mu-plugins/sm-currency.php').matchAll(/'([A-Z]{2})'=>'([A-Z]{3})'/g)].map(m => [m[1], m[2]]));
  assert.ok(Object.keys(js).length >= 249);
  assert.deepEqual(php, js);
});
test('flat shipping rate and weight limit match', () => {
  const num = (f, re) => Number(read(f).match(re)[1]);
  const js = 'assets/js/config.js', php = 'wordpress/mu-plugins/sm-currency.php';
  assert.equal(num(php, /define\( 'SMCUR_FLAT_USD', ([\d.]+)/), num(js, /globalFlatRateUSD: ([\d.]+)/));
  assert.equal(num(php, /SMCUR_FLAT_GRAMS\s*= (\d+)/), num(js, /globalFlatMaxGrams: (\d+)/));
});
