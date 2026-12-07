import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const source=fs.readFileSync(new URL('../partials/404-recovery.fragment',import.meta.url),'utf8');
const script=source.match(/<script id="sm-recovery-runtime">([\s\S]*?)<\/script>/)[1];
function run(path,query='',hostname='sastamilaga.com'){
  let redirected=null;
  vm.runInNewContext(script,{location:{pathname:path,search:query,hostname,replace(value){redirected=value;}},document:{readyState:'loading',addEventListener(){}}});
  return redirected;
}
test('missing named products open a concise relevant search',()=>{
  assert.equal(run('/product/rain-money-gun-paper-playing-spray-money-toy-gun-prop-money-gunred-color/'),'/search/?q=rain%20money%20gun%20paper');
  assert.equal(run('/p/blue-running-shoes-hhc-123456.html'),'/search/?q=blue%20running%20shoes');
  assert.equal(run('/ur/product/blue-blue-running-shoes/'),'/search/?q=blue%20running%20shoes');
  assert.equal(run('/global-shop/p/1386583701764313088/blue-running-shoes/'),'/search/?q=blue%20running%20shoes');
  assert.equal(run('/sastamilaga/product/blue-running-shoes/','','kosama685.github.io'),'/sastamilaga/search/?q=blue%20running%20shoes');
});
test('no redirect for unrelated, transactional, ambiguous or malformed URLs',()=>{
  for(const p of ['/blog/deleted-post/','/checkout/','/product/1234567890123456789/','/product/%2fcheckout/','/product/blue/shoes/','/search/','/wp-admin/'])assert.equal(run(p),null,p);
  assert.equal(run('/product/blue-shoes/','?add-to-cart=123'),null);
  assert.equal(run('/privacy-policy/'),'/privacy/');
});
