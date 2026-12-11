const UPSTREAM="https://script.google.com/macros/s/AKfycbyEwVNl22bQ0iolQYOKLEDlqFPohYUTx015tHd0kQjq2gt0rgKZRlsAHAO69fUYwg8/exec";
const json=(body,status=200)=>Response.json(body,{status,headers:{"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
export default {async fetch(request,env){
 const u=new URL(request.url);
 if(u.pathname!=="/api/orders/health"||request.method!=="GET")return json({ok:false,error:"not_found"},404);
 try{
 const r=await fetch(UPSTREAM,{redirect:"follow",signal:AbortSignal.timeout(10000)});
 if(!r.ok)return json({ok:false,error:"upstream_http"},503);
 const p=await r.json();
 if(p.ok!==true||p.service!=="sasta-milaga-orders"||String(p.version)!=="2.1")return json({ok:false,error:"unexpected_contract"},503);
 return json({ok:true,service:p.service,version:p.version,submission_enabled:false});
 }catch{return json({ok:false,error:"upstream_unavailable"},503);}
}};
