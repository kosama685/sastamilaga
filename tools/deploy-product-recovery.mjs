import fs from 'node:fs';
const token=process.env.CLOUDFLARE_API_TOKEN,account=process.env.CLOUDFLARE_ACCOUNT_ID,name='sasta-product-recovery-v3';
const legacy='sastamilaga-redirects';
const pattern='sastamilaga.com/product/*';
const powerlink='powerlink-beamer-4-in-1-led-rechargeable-flashlight-portable-lighting-tool-random-color';
const powerlinkTarget='powerlink-beamer-4-in-1-led-rechargeable-flashlight-portable-lighting-tool-rando-hhc-3767438';
if(!token||!account)throw Error('Existing Cloudflare CI credentials required');
async function api(path,init={}){
 const r=await fetch('https://api.cloudflare.com/client/v4'+path,{...init,headers:{Authorization:'Bearer '+token,...init.headers},signal:AbortSignal.timeout(30000)});
 const j=await r.json();if(!r.ok||!j.success)throw Error('Cloudflare HTTP '+r.status);return j.result;
}
// Preflight (read-only): the LEGACY target must exist, and the live map must already carry the verified additions,
// because the redirects Worker memoizes the map per isolate and this Worker exposes its WHOLE map on /product/<slug>/.
await api(`/accounts/${account}/workers/scripts/${legacy}/settings`);
const additions=JSON.parse(fs.readFileSync('tools/fixtures/verified-product-additions.json','utf8'));
const liveMap=await (await fetch('https://sastamilaga.com/data/redirects/products.json?preflight='+Date.now(),{signal:AbortSignal.timeout(60000)})).json();
const stale=Object.entries({...additions,[powerlink]:powerlinkTarget}).filter(([k,v])=>liveMap[k]!==v);
if(stale.length)throw Error(stale.length+' verified additions missing from the live map; publish data/redirects/products.json and refresh the redirects Worker first');
const zones=await api('/zones?name=sastamilaga.com');if(zones.length!==1)throw Error('Exact zone required');
const base='/zones/'+zones[0].id+'/workers/routes';
const before=await api(base);
const route=before.find(r=>r.pattern===pattern);
if(!route||route.script!=='sasta-product-recovery-v2')throw Error('Unexpected route owner for '+pattern+': '+route?.script);
if(before.some(r=>r.script===name))throw Error(name+' already owns a route; refusing to overwrite it');
fs.mkdirSync('artifacts',{recursive:true});fs.writeFileSync('artifacts/product-route-backup.json',JSON.stringify([route],null,2));
const form=new FormData();
form.append('metadata',JSON.stringify({main_module:'worker.mjs',compatibility_date:'2026-11-23',bindings:[{type:'service',name:'PRIMARY',service:'sasta-cj-storefront-v1'},{type:'service',name:'LEGACY',service:legacy}],observability:{enabled:true,logs:{enabled:true,invocation_logs:true},traces:{enabled:true}}}));
form.append('worker.mjs',new Blob([fs.readFileSync('workers/product-recovery/worker.mjs','utf8').replace("'../global-pdp/worker.js'","'./snapshot.mjs'")],{type:'application/javascript+module'}),'worker.mjs');
form.append('snapshot.mjs',new Blob([fs.readFileSync('workers/global-pdp/worker.js','utf8')],{type:'application/javascript+module'}),'snapshot.mjs');
const deployed=await api(`/accounts/${account}/workers/scripts/${name}`,{method:'PUT',body:form});
const put=(route,script)=>api(base+'/'+route.id,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:route.id,pattern:route.pattern,script,request_limit_fail_open:route.request_limit_fail_open??true})});
try{
 await put(route,name);
 const site='https://sastamilaga.com';
 const supplierUrl=site+'/product/2111897917664645122/catalog-product/';
 const replacement=site+'/p/'+powerlinkTarget+'.html';
 let verified=false;
 for(let attempt=0;attempt<8;attempt++){
  const probe='?recovery_check='+Date.now();
  const options={redirect:'manual',signal:AbortSignal.timeout(40000)};
  const [mapped,unknown,supplier]=await Promise.all([
   fetch(site+'/product/'+powerlink+'/'+probe,options),
   fetch(site+'/product/no-such-wordpress-product-'+Date.now()+'/',options),
   fetch(supplierUrl+probe,options)
  ]);
  const supplierHtml=await supplier.text();
  const location=mapped.headers.get('Location');
  verified=mapped.status===301&&location===replacement
   &&unknown.status===404&&!unknown.headers.has('Location')
   &&supplier.status===200&&supplierHtml.includes('2111897917664645122')
   &&!supplierHtml.includes('Supplier data is temporarily unavailable');
  console.log(JSON.stringify({attempt,mapped:mapped.status,location,unknown:unknown.status,supplier:supplier.status}));
  if(verified)break;
  await new Promise(resolve=>setTimeout(resolve,4000));
 }
 if(!verified)throw Error('Product route smoke failed after bounded propagation retries');
 const final=await fetch(replacement,{redirect:'manual',signal:AbortSignal.timeout(40000)});
 if(final.status!==200)throw Error('Powerlink redirect target must return 200 directly, got '+final.status);
 const after=await api(base);
 if(after.find(r=>r.id===route.id)?.script!==name)throw Error('Product route did not switch to '+name);
 for(const old of before.filter(r=>r.id!==route.id))if(JSON.stringify(after.find(r=>r.id===old.id))!==JSON.stringify(old))throw Error('Another route changed during deployment');
 fs.writeFileSync('artifacts/product-recovery-receipt.json',JSON.stringify({at:new Date().toISOString(),deployment:deployed.deployment_id,routes:[{pattern,previous_script:route.script}],legacy_worker:legacy},null,2));
}catch(e){await put(route,route.script);throw e;}
