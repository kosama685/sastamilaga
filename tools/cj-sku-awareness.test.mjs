import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const base=new URL('../assets/js/',import.meta.url);
const rails=readFileSync(new URL('cj-home-rails.js',base),'utf8');
test('homepage CJ option dialog adds the exact supplier option to the site cart; Buy now opens the static checkout',()=>{
 assert.match(rails,/store\.addCj\(\{/);
 assert.match(rails,/vkey:String\(v\.sku\|\|v\.vid\)/);
 assert.match(rails,/if\(!v\?\.sku\|\|!v\?\.vid\)/);   // never an unidentified option
 assert.match(rails,/location\.assign\(store\.checkoutUrl\(\)\)/);
 assert.doesNotMatch(rails,/woo\.add|SMWoo/);   // no WooCommerce dependency
});
