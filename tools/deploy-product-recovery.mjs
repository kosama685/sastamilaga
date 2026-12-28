import fs from 'node:fs';
const token=process.env.CLOUDFLARE_API_TOKEN,account=process.env.CLOUDFLARE_ACCOUNT_ID,name='sasta-product-recovery-v3';
const legacy=process.env.LEGACY_REDIRECTS_WORKER;
if(!token||!account)throw Error('Existing Cloudflare CI credentials required');
if(!legacy||legacy===name)throw Error('LEGACY_REDIRECTS_WORKER must name the existing redirects Worker (not '+name+')');
async function api(path,init={}){
 const r=await fetch('https://api.cloudflare.com/client/v4'+path,{...init,headers:{Authorization:'Bearer '+token,...init.headers},signal:AbortSignal.timeout(30000)});
 const j=await r.json();if(!r.ok||!j.success)throw Error('Cloudflare HTTP '+r.status);return j.result;
}
// Preflight (read-only): the LEGACY target must exist, and the live map must already carry the verified additions,
// because the redirects Worker memoizes the map per isolate and this Worker exposes its WHOLE map on /product/<slug>/.
await api(`/accounts/${account}/workers/scripts/${legacy}/settings`);
const additions=JSON.parse(fs.readFileSync('tools/fixtures/verified-product-additions.json','utf8'));
const liveMap=await (await fetch('https://sastamilaga.com/data/redirects/products.json?preflight='+Date.now(),{signal:AbortSignal.timeout(60000)})).json();
const stale=Object.entries(additions).filter(([k,v])=>liveMap[k]!==v);
if(stale.length)throw Error(stale.length+' verified additions missing from the live map; publish data/redirects/products.json and refresh the redirects Worker first');
const zones=await api('/zones?name=sastamilaga.com');if(zones.length!==1)throw Error('Exact zone required');
const base='/zones/'+zones[0].id+'/workers/routes';
const before=await api(base);
const allowed={
 'sastamilaga.com/product/*':['sasta-cj-storefront-v1','sasta-product-recovery-v1','sasta-product-recovery-v2',name],
 'sastamilaga.com/global/p/*':['sasta-global-legacy-resilient-v2','sasta-global-legacy-canonical-v1','sasta-product-recovery-v2',name],
 'sastamilaga.com/global-shop/p/*':['sasta-global-pdp-v6','sasta-product-recovery-v2',name]
};
const routes=Object.entries(allowed).map(([pattern,owners])=>{
 const r=before.find(r=>r.pattern===pattern);
 if(!r||!owners.includes(r.script))throw Error('Unexpected route owner for '+pattern+': '+r?.script);
 return r;
});
if(routes.some(r=>r.script===name))throw Error(name+' already owns a route; use a new Worker name so the previous owner can be restored');
fs.mkdirSync('artifacts',{recursive:true});fs.writeFileSync('artifacts/product-route-backup.json',JSON.stringify(routes,null,2));
const form=new FormData();
form.append('metadata',JSON.stringify({main_module:'worker.mjs',compatibility_date:'2026-11-23',bindings:[{type:'service',name:'PRIMARY',service:'sasta-cj-storefront-v1'},{type:'service',name:'LEGACY',service:legacy}],observability:{enabled:true,logs:{enabled:true,invocation_logs:true},traces:{enabled:true}}}));
form.append('worker.mjs',new Blob([fs.readFileSync('workers/product-recovery/worker.mjs','utf8').replace("'../global-pdp/worker.js'","'./snapshot.mjs'")],{type:'application/javascript+module'}),'worker.mjs');
form.append('snapshot.mjs',new Blob([fs.readFileSync('workers/global-pdp/worker.js','utf8')],{type:'application/javascript+module'}),'snapshot.mjs');
const deployed=await api(`/accounts/${account}/workers/scripts/${name}`,{method:'PUT',body:form});
const put=(route,script)=>api(base+'/'+route.id,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:route.id,pattern:route.pattern,script,request_limit_fail_open:route.request_limit_fail_open??true})});
try{
 for(const route of routes)await put(route,name);
 const probes=[
  ['/global/p/headband-and-hair-band-and-hairpin/1386583701764313088','1386583701764313088'],
  ['/global/p/garden-tools/1992883421086261249','1992883421086261249'],
  ['/global/p/coats/0af026c6-b83f-4fc8-85b5-cd638a556ef7','0AF026C6-B83F-4FC8-85B5-CD638A556EF7'],
  ['/product/2111897917664645122/catalog-product/','2111897917664645122'],
  ['/global-shop/p/1386583701764313088/mori-girl-s-moving-butterfly-hairpin-headdress/','1386583701764313088']
 ];
 for(const [path,id] of probes){
  let ok=false;
  for(let attempt=0;attempt<8;attempt++){
   const r=await fetch('https://sastamilaga.com'+path+'?recovery_check='+Date.now(),{signal:AbortSignal.timeout(40000)}),html=await r.text();
   ok=r.status===200&&html.includes(id)&&!html.includes('Supplier data is temporarily unavailable');
   console.log(JSON.stringify({probe:id,attempt,status:r.status,renderer:r.headers.get('x-sasta-renderer'),recovery:r.headers.get('x-sasta-recovery')}));
   if(ok)break;
   await new Promise(resolve=>setTimeout(resolve,4000));
  }
  if(!ok)throw Error('Product smoke failed after bounded propagation retries');
  console.log('PASS verified product '+id+': HTTP 200');
 }
 const mapped=Object.keys(additions)[0],unmapped='no-such-wordpress-product-'+Date.now();
 const hit=await fetch('https://sastamilaga.com/product/'+mapped+'/',{redirect:'manual',signal:AbortSignal.timeout(40000)});
 if(hit.status!==301||!/^(https:\/\/sastamilaga\.com)?\/p\/[a-z0-9-]+\.html$/i.test(hit.headers.get('location')||''))throw Error('Mapped legacy slug did not 301 to a product page: '+hit.status);
 const miss=await fetch('https://sastamilaga.com/product/'+unmapped+'/',{redirect:'manual',signal:AbortSignal.timeout(40000)});
 if(miss.status===301||miss.status===410)throw Error('Unmapped legacy slug must keep the primary response, got '+miss.status);
 console.log('PASS legacy map: mapped 301, unmapped '+miss.status);
 const after=await api(base);
 for(const old of before.filter(r=>!routes.some(x=>x.id===r.id)))if(JSON.stringify(after.find(r=>r.id===old.id))!==JSON.stringify(old))throw Error('Another route changed during deployment');
 fs.writeFileSync('artifacts/product-recovery-receipt.json',JSON.stringify({at:new Date().toISOString(),deployment:deployed.deployment_id,legacy_worker:legacy,routes:routes.map(r=>({pattern:r.pattern,previous_script:r.script})),script:name},null,2));
}catch(e){for(const route of routes)await put(route,route.script);throw e;}
