const HOST='sasta-static-assets-preview-20261207.usamaestonia.workers.dev';
const privatePath=/^\/(?:ur\/)?(?:api|wp-json|wp-admin|wp-login(?:\.php)?|wc-api|cart|checkout|cod-checkout|request-cart|account|my-account|track|track-order|thank-you|register|seller|portal|wishlist|refer|rewards|earn-points|daily-spin)(?:\/|$)/i;
const csp="default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:; connect-src 'self'; form-action 'none'; frame-src 'none'; frame-ancestors 'none'; object-src 'none'; base-uri 'self'";
function response(body,status,env,extra={}){return new Response(body,{status,headers:{'X-Robots-Tag':'noindex, nofollow, noarchive','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':csp,'X-Sasta-Preview-Release':env.PREVIEW_RELEASE||'unknown',...extra}})}
export default {async fetch(req,env){
 const url=new URL(req.url);
 if(url.hostname!==HOST||!env.PREVIEW_TOKEN||req.headers.get('Authorization')!=='Bearer '+env.PREVIEW_TOKEN)return response('Protected migration preview',401,env,{'WWW-Authenticate':'Bearer'});
 if(!['GET','HEAD'].includes(req.method))return response('Read-only preview',405,env,{'Allow':'GET, HEAD'});
 let p;try{p=decodeURIComponent(url.pathname)}catch{return response('Bad path',400,env)}
 if(privatePath.test(p)||p.includes('\\')||p.split('/').some(x=>x==='..'||x.startsWith('.')))return response('Production integration disabled in preview',403,env);
 if(p==='/robots.txt')return response(req.method==='HEAD'?null:'User-agent: *\nDisallow: /\n',200,env,{'Content-Type':'text/plain; charset=utf-8'});
 if(p.endsWith('/'))url.pathname=p+'index.html';
 url.search='';
 const asset=await env.ASSETS.fetch(new Request(url,{method:req.method}));
 if(asset.status===404){
   const fallback=await env.ASSETS.fetch(new Request(new URL('/404.html',url),{method:req.method}));
   return response(req.method==='HEAD'?null:fallback.body,404,env,{'Content-Type':'text/html; charset=utf-8'});
 }
 const h=new Headers(asset.headers);
 for(const [k,v] of Object.entries({'X-Robots-Tag':'noindex, nofollow, noarchive','Cache-Control':'private, no-store','Content-Security-Policy':csp,'X-Content-Type-Options':'nosniff','X-Sasta-Preview-Release':env.PREVIEW_RELEASE||'unknown'}))h.set(k,v);
 h.delete('set-cookie');
 return new Response(asset.body,{status:asset.status,headers:h});
}};
