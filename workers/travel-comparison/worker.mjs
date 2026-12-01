// Isolated read-only Ktemia gateway. No booking, payment, credential disclosure or arbitrary proxy.
const PREFIX='/api/travel-comparison/';
const kinds={flights:'flights',stays:'hotels',cars:'cars'};
// Ktemia picks the market with `country`, and there is no currency field: the country decides the price currency.
// PKR is not a documented Ktemia market, so it is deliberately absent instead of being converted here.
const markets={
 USD:'US',GBP:'GB',EUR:'DE',SAR:'SA',AED:'AE',CAD:'CA',AUD:'AU',INR:'IN',TRY:'TR',JPY:'JP',
 CHF:'CH',SGD:'SG',PLN:'PL',ZAR:'ZA',UAH:'UA',BRL:'BR',MXN:'MX',MYR:'MY',THB:'TH',IDR:'ID',
 PHP:'PH',KRW:'KR',TWD:'TW',HKD:'HK',NZD:'NZ',SEK:'SE',NOK:'NO',DKK:'DK',CZK:'CZ',RON:'RO',
 HUF:'HU',BGN:'BG',ILS:'IL',EGP:'EG',QAR:'QA',KWD:'KW',OMR:'OM',BHD:'BH',JOD:'JO',LKR:'LK',
 BDT:'BD',NPR:'NP',CNY:'CN'
};
const day=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x;
const code=x=>typeof x==='string'&&/^[A-Z]{3,4}$/.test(x);
const token=x=>typeof x==='string'&&x.length<=2048&&/^[A-Za-z0-9_.~-]+$/.test(x);
const id=x=>typeof x==='string'&&x.length<=120&&/^[A-Za-z0-9_-]+$/.test(x);
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex, nofollow'}});
class Problem extends Error{constructor(status){super('Supplier request unavailable');this.status=status;}}
const check=(ok,status=400)=>{if(!ok)throw new Problem(status);};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));

// One upstream call. Returns the HTTP status and parsed body instead of throwing, because a search is
// asynchronous: /results answers 202 (or an empty page) while the supplier is still collecting offers.
async function call(env,path,body){
 const ctl=new AbortController(), timer=setTimeout(()=>ctl.abort(),25000);
 try{
  const r=await fetch('https://api.ktemia.com'+path,{method:body?'POST':'GET',headers:{'X-API-Key':env.KTEMIA_API_KEY,Accept:'application/json',...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined,signal:ctl.signal,redirect:'error'});
  let payload=null;
  try{payload=await r.json();}catch{payload=null;}
  const ok=r.ok&&payload&&payload.success!==false;
  return {status:r.status,ok,data:ok?(payload.data??payload):null,error:ok?null:(payload&&(payload.error||payload.code))||null};
 }finally{clearTimeout(timer);}
}
async function upstream(env,path,body){
 const r=await call(env,path,body);
 if(!r.ok)throw new Problem([400,404,410,429].includes(r.status)?r.status:502);
 return r.data;
}

export function searchBody(b){
 const kind=kinds[b.type],country=markets[b.currency];
 check(kind&&country&&day(b.dep)&&b.dep>=new Date().toISOString().slice(0,10));
 check(Number.isInteger(b.pax)&&b.pax>=1&&b.pax<=9);
 if(kind==='flights'){
  const cabin={economy:'economy',premium:'premiumEconomy',premium_economy:'premiumEconomy',business:'business',first:'first'}[b.cabin];
  check(code(b.from)&&code(b.to)&&b.from!==b.to&&cabin&&(!b.ret||day(b.ret)&&b.ret>=b.dep));
  const body={origin:b.from,destination:b.to,departureDate:b.dep,cabin,passengers:{adults:b.pax,children:0,infantsOnLap:0},country};
  if(b.ret)body.returnDate=b.ret;
  if(Number.isInteger(b.maxStops)&&b.maxStops>=0&&b.maxStops<=2)body.maxStops=b.maxStops;
  if(Array.isArray(b.airlines)&&b.airlines.length&&b.airlines.length<=20&&b.airlines.every(a=>typeof a==='string'&&/^[A-Z0-9]{2}$/.test(a)))body.airlines=b.airlines;
  return {kind,country,body};
 }
 check(day(b.ret)&&b.ret>b.dep&&typeof b.city==='string'&&b.city.trim().length>=1&&b.city.length<=80);
 if(kind==='hotels')check(Number.isInteger(b.rooms)&&b.rooms>=1&&b.rooms<=8&&(Date.parse(b.ret)-Date.parse(b.dep))/86400000<=30);
 if(!b.locationId)return {kind,country,lookup:b.city.trim()};
 check(id(b.locationId));
 return {kind,country,body:kind==='hotels'?{location:b.locationId,checkin:b.dep,checkout:b.ret,adults:b.pax,rooms:b.rooms,country}:{pickupLocation:b.locationId,pickupDate:b.dep,dropoffDate:b.ret,country}};
}

// Ktemia answers a search with a token, not offers. Poll /results until offers arrive, the supplier says
// there are none (404 NO_RESULTS), or the wait budget is spent. `wait` is injectable for tests.
export async function collectResults(env,kind,tokenValue,opts={}){
 const tries=opts.tries||8, wait=opts.wait||sleep;
 let data=null;
 for(let i=0;i<tries;i++){
  const r=await call(env,'/'+kind+'/results?'+new URLSearchParams({token:tokenValue}));
  if(r.status===404)return {noResults:true};
  if(r.ok){
   data=r.data||{};
   const list=data.flights||data.hotels||data.cars;
   if(Array.isArray(list)&&list.length)return data;
   if(data.nextToken)return data;
   if(Array.isArray(list)&&!data.pending&&i>0)return data;
  }else if(![202,425,503,504].includes(r.status)){
   throw new Problem([400,410,429].includes(r.status)?r.status:502);
  }
  if(i<tries-1)await wait(Math.min(700*Math.pow(1.5,i),2500));
 }
 return Object.assign({pending:true},data||{});
}

export default {async fetch(req,env){
 const path=new URL(req.url).pathname;
 if(!path.startsWith(PREFIX))return json({error:'Not found'},404);
 if(req.method!=='POST')return json({error:'Method not allowed'},405);
 // Binding must be installed and explicitly enabled. Never run without limits.
 if(env.SEARCH_ENABLED!=='true'||!env.KTEMIA_API_KEY||!env.TRAVEL_RATE_LIMIT||!env.TRAVEL_BUDGET)return json({error:'Supplier gateway not enabled'},503);
 const origin=req.headers.get('Origin');
 if(origin!=='https://sastamilaga.com'&&origin!=='https://www.sastamilaga.com')return json({error:'Origin not allowed'},403);
 if(!/^application\/json(?:;|$)/i.test(req.headers.get('Content-Type')||''))return json({error:'Expected JSON'},415);
 try{
  const ip=req.headers.get('CF-Connecting-IP');check(ip,403);
  const rate=await env.TRAVEL_RATE_LIMIT.limit({key:ip});check(rate.success,429);
  const raw=await req.text();check(raw.length<=4096,413);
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
    return json({locations:(data.locations||[]).map(x=>({locationId:x.locationId,name:x.name})).filter(x=>id(x.locationId)&&typeof x.name==='string')});
   }
   const started=await upstream(env,'/'+kind+'/search',prepared.body);
   check(token(started.searchToken),502);
   const data=await collectResults(env,kind,started.searchToken);
   if(data.noResults)return json({flights:[],hotels:[],cars:[],noResults:true,searchToken:started.searchToken,expiresIn:started.expiresIn||3600});
   return json({...data,searchToken:started.searchToken,expiresIn:started.expiresIn||3600});
  }
  if(op==='results'){
   const data=await collectResults(env,kind,b.token);
   if(data.noResults)return json({flights:[],hotels:[],cars:[],noResults:true,searchToken:b.token});
   return json({...data,searchToken:b.token});
  }
  const params=new URLSearchParams({token:b.token,resultId:b.resultId});
  const data=await upstream(env,'/'+kind+'/details?'+params);
  return json({...data,searchToken:b.token});
 }catch(e){return json({error:'Supplier request unavailable'},e instanceof Problem?e.status:502);}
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
  return new Response(allowed?null:'',{status:allowed?204:429});
 }
}
