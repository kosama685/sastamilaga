import fs from 'node:fs';
fs.mkdirSync(process.env.AUDIT_DIR||'seo-audit-out',{recursive:true});
const BASE='https://sastamilaga.com',DIR=process.env.AUDIT_DIR||'seo-audit-out',CHUNK=500,CONC=8,UA={'User-Agent':'Mozilla/5.0 (compatible; SastaSeoAudit/2.0)'};
const get=async(u,t=30000,rd='manual')=>{const r=await fetch(u,{headers:UA,redirect:rd,signal:AbortSignal.timeout(t)});return {status:r.status,loc:r.headers.get('location'),body:r.status===200?await r.text():''}};
const dec=s=>String(s).replace(/&#x([0-9a-f]+);/gi,(_,h)=>String.fromCodePoint(parseInt(h,16))).replace(/&#(\d+);/g,(_,d)=>String.fromCodePoint(+d)).replace(/&quot;/g,'"').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&');
const pick=(h,re)=>(h.match(re)||[])[1]??null;
const type=u=>{const p=new URL(u).pathname;if(p==='/')return'home';if(/^\/p\//.test(p))return'product';if(/^\/c\/global\//.test(p))return'global-category';if(/^\/c\//.test(p))return'category';if(/^\/global-shop\//.test(p))return'global-product';if(/^\/b\//.test(p)||/^\/blog/.test(p))return'blog';if(/^\/live-tv/.test(p))return'live-tv';if(/^\/shipping-to\//.test(p))return'shipping-to';if(/^\/visa/.test(p))return'visa';return'other'};
function check(u,r){const iss=[];if(r.status!==200){iss.push('non200:'+r.status);return iss}const h=r.body;
 const title=dec((pick(h,/<title>([\s\S]*?)<\/title>/)||'').trim()),desc0=pick(h,/name="description" content="([^"]*)"/),desc=desc0===null?null:dec(desc0),can=pick(h,/rel="canonical" href="([^"]*)"/),rob=pick(h,/name="robots" content="([^"]*)"/);
 if(!title)iss.push('no-title');else{if(title.length>70)iss.push('title>70');if(title.length<15)iss.push('title<15')}
 if(!desc)iss.push('no-desc');else{if(desc.length>170)iss.push('desc>170');if(desc.length<50)iss.push('desc<50')}
 if(!can)iss.push('no-canonical');else if(can.replace(/\/$/,'')!==u.replace(/\/$/,'')&&!/\.html$/.test(u))iss.push('canonical-differs');
 if(rob&&/noindex/i.test(rob))iss.push('noindex');
 if(!/property="og:image"/.test(h))iss.push('no-og-image');if(!/name="twitter:card"/.test(h))iss.push('no-twitter-card');
 const ld=[...h.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/g)];if(!ld.length)iss.push('no-jsonld');
 for(const m of ld){if(!m[1].trim())continue;try{JSON.parse(m[1])}catch{iss.push('bad-jsonld');break}}
 const h1=(h.match(/<h1[\s>]/g)||[]).length;if(h1===0)iss.push('no-h1');if(h1>1)iss.push('multi-h1');
 if(!/<html[^>]*\blang=/.test(h))iss.push('no-lang');
 if(/Worldwide delivery on global items|Hassle-free 7-day returns|Step by step, pay on delivery/.test(h))iss.push('overpromise-header');
 if(/cash on delivery across Pakistan/i.test(h))iss.push('unqualified-cod');
 return iss}
let urls;const uf=DIR+'/urls.json';
if(fs.existsSync(uf))urls=JSON.parse(fs.readFileSync(uf));else{
 const idx=await get(BASE+'/sitemap.xml',30000,'follow');urls=[];
 for(const c of [...idx.body.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1])){try{const r=await get(c,60000,'follow');if(r.status!==200){console.log('child',r.status,c);continue}urls.push(...[...r.body.matchAll(/<loc>([^<]+)</g)].map(m=>m[1]))}catch(e){console.log('child err',c,e.message)}}
 urls=[...new Set(urls)];if(+process.env.SAMPLE_EVERY>1)urls=urls.filter((_,i)=>i%+process.env.SAMPLE_EVERY===0);fs.writeFileSync(uf,JSON.stringify(urls))}
console.log('urls',urls.length);
for(let s=0;s<urls.length;s+=CHUNK){const f=`${DIR}/chunk-${String(s/CHUNK).padStart(3,'0')}.jsonl`;if(fs.existsSync(f+'.done'))continue;
 const part=urls.slice(s,s+CHUNK),out=[];let i=0;
 await Promise.all(Array.from({length:CONC},async()=>{while(i<part.length){const u=part[i++];let rec;try{const r=await get(u);rec={u,t:type(u),i:check(u,r)}}catch(e){rec={u,t:type(u),i:['fetch-error:'+e.name]}}out.push(rec)}}));
 fs.writeFileSync(f,out.map(r=>JSON.stringify(r)).join('\n'));fs.writeFileSync(f+'.done','');console.log('chunk',s/CHUNK,'done');}
console.log('ALL DONE');
