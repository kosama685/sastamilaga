// Isolated read-only Ktemia gateway. No booking, payment, credential disclosure or arbitrary proxy.
const PREFIX='/api/travel-comparison/';
const kinds={flights:'flights',stays:'hotels',cars:'cars'};
const markets={USD:'US',SAR:'SA',AED:'AE',GBP:'GB',EUR:'DE',CAD:'CA',AUD:'AU',INR:'IN',TRY:'TR',JPY:'JP'};
const day=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x;
const code=x=>typeof x==='string'&&/^[A-Z]{3}$/.test(x);
const token=x=>typeof x==='string'&&x.length<=2048&&/^[A-Za-z0-9_.~=-]+$/.test(x);
const id=x=>typeof x==='string'&&x.length<=120&&/^[A-Za-z0-9_-]+$/.test(x);
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex, nofollow'}});
class Problem extends Error{constructor(status){super('Supplier request unavailable');this.status=status;}}
const check=(ok,status=400)=>{if(!ok)throw new Problem(status);};
async function upstream(env,path,body){
 const ctl=new AbortController(), timer=setTimeout(()=>ctl.abort(),45000);
 try{
  const r=await fetch('https://api.ktemia.com'+path,{method:body?'POST':'GET',headers:{'X-API-Key':env.KTEMIA_API_KEY,Accept:'application/json',...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined,signal:ctl.signal,redirect:'error'});
  if(!r.ok){const e=new Problem([400,404,410,429].includes(r.status)?r.status:502);try{const d=await r.json();if(/^[A-Z_]{1,60}$/.test(d.error?.code||''))e.code=d.error.code;if(/^[A-Za-z0-9_.\[\]]{1,60}$/.test(d.error?.param||''))e.param=d.error.param;}catch{}throw e;}
  const data=await r.json();if(!data||data.success===false)throw new Problem(502);return data.data??data;
 }finally{clearTimeout(timer);}
}
export function searchBody(b){
 const kind=kinds[b.type],country=markets[b.currency]||(b.currency==='PKR'?'US':null);
 check(kind&&country&&day(b.dep)&&b.dep>=new Date().toISOString().slice(0,10));
 check(Number.isInteger(b.pax)&&b.pax>=1&&b.pax<=9);
 if(kind==='flights'){
  const cabin={economy:'economy',premium:'premiumEconomy',premium_economy:'premiumEconomy',business:'business',first:'first'}[b.cabin];
  check(code(b.from)&&code(b.to)&&b.from!==b.to&&cabin&&(!b.ret||day(b.ret)&&b.ret>=b.dep));
  return {kind,country,body:{origin:b.from,destination:b.to,departureDate:b.dep,...(b.ret?{returnDate:b.ret}:{}),cabin,passengers:{adults:b.pax,children:0,infantsOnLap:0},country}};
 }
 check(day(b.ret)&&b.ret>b.dep&&typeof b.city==='string'&&b.city.trim().length>=1&&b.city.length<=80);
 if(kind==='hotels')check(Number.isInteger(b.rooms)&&b.rooms>=1&&b.rooms<=8&&(Date.parse(b.ret)-Date.parse(b.dep))/86400000<=30);
 if(!b.locationId)return {kind,country,lookup:b.city.trim()};
 check(id(b.locationId));
 return {kind,country,body:kind==='hotels'?{location:b.locationId,checkin:b.dep,checkout:b.ret,adults:b.pax,rooms:b.rooms,country}:{pickupLocation:b.locationId,pickupDate:b.dep,dropoffDate:b.ret,pickupTime:'12:00',dropoffTime:'12:00',driverAge:35,priceMode:'total',country}};
}
export default {async fetch(req,env){
 const path=new URL(req.url).pathname;
 if(!path.startsWith(PREFIX))return json({error:'Not found'},404);
 if(path===PREFIX+'health'&&req.method==='GET')return json({enabled:env.SEARCH_ENABLED==='true'&&!!env.KTEMIA_API_KEY&&!!env.TRAVEL_RATE_LIMIT&&!!env.TRAVEL_BUDGET});
 if(req.method!=='POST')return json({error:'Method not allowed'},405);
 // Binding must be installed and explicitly enabled. Never run without limits.
 if(env.SEARCH_ENABLED!=='true'||!env.KTEMIA_API_KEY||!env.TRAVEL_RATE_LIMIT||!env.TRAVEL_BUDGET)return json({error:'Supplier gateway not enabled'},503);
 if(req.headers.get('Origin')!=='https://sastamilaga.com')return json({error:'Origin not allowed'},403);
 if(!/^application\/json(?:;|$)/i.test(req.headers.get('Content-Type')||''))return json({error:'Expected JSON'},415);
 try{
  const ip=req.headers.get('CF-Connecting-IP');check(ip,403);
  const rate=await env.TRAVEL_RATE_LIMIT.limit({key:ip});check(rate.success,429);
  const reader=req.body?.getReader();check(reader);let bytes=0,parts=[];while(true){const {done,value}=await reader.read();if(done)break;bytes+=value.byteLength;if(bytes>4096){await reader.cancel();throw new Problem(413);}parts.push(value);}const raw=await new Blob(parts).text();
  let b;try{b=JSON.parse(raw);}catch{throw new Problem(400);}
  check(b&&typeof b==='object'&&!Array.isArray(b)&&kinds[b.type]);
  const kind=kinds[b.type],op=path.slice(PREFIX.length);
  check(['search','results','details'].includes(op),404);
  let prepared;
  if(op==='search')prepared=searchBody(b);
  else{check(token(b.token));if(op==='details')check(id(b.resultId));}
  // Durable Object reserves a conservative daily allowance before any paid upstream call.
  const budget=env.TRAVEL_BUDGET.get(env.TRAVEL_BUDGET.idFromName('global'));
  const reservation=await budget.fetch('https://budget.internal/reserve',{method:'POST',body:String(op==='search'&&!prepared.lookup?2:1)});
  check(reservation.ok,429);
  if(op==='search'){
   if(prepared.lookup){
    const p=new URLSearchParams({query:prepared.lookup,country:prepared.country,...(kind==='cars'?{type:'all'}:{})});
    const data=await upstream(env,'/'+kind+'/locations?'+p);
    return json({locations:(data.locations||[]).map(x=>({locationId:String(x.locationId??''),name:x.name})).filter(x=>id(x.locationId)&&typeof x.name==='string')});
   }
   const started=await upstream(env,'/'+kind+'/search',prepared.body);
   check(token(started.searchToken),502);
   const data=await upstream(env,'/'+kind+'/results?'+new URLSearchParams({token:started.searchToken}));
   return json({...data,searchToken:started.searchToken});
  }
  const params=new URLSearchParams({token:b.token,...(op==='details'?{resultId:b.resultId}:{})});
  const data=await upstream(env,'/'+kind+'/'+op+'?'+params);
  return json({...data,searchToken:b.token});
 }catch(e){return json({error:'Supplier request unavailable',code:e.code||undefined,param:e.param||undefined},e instanceof Problem?e.status:502);}
}};
export class TravelBudget{
 constructor(state,env){this.state=state;this.env=env;}
 async fetch(req){
  if(req.method!=='POST'||new URL(req.url).pathname!=='/reserve')return new Response(null,{status:404});
  const count=Number(await req.text()),limit=Number(this.env.DAILY_REQUEST_CAP);
  if(![1,2].includes(count)||!Number.isSafeInteger(limit)||limit<1)return new Response(null,{status:503});
  const today=new Date().toISOString().slice(0,10);
  const allowed=await this.state.storage.transaction(async tx=>{
   const existing=await tx.get('counter'),used=existing?.day===today?existing.used:0;
   if(used+count>limit)return false;
   await tx.put('counter',{day:today,used:used+count});return true;
  });
  return new Response(null,{status:allowed?204:429});
 }
}
