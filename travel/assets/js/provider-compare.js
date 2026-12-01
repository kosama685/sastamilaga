/* Public comparison, explicit search only. Never store or request provider keys. */
(() => {
  'use strict';
  const host=document.querySelector('[data-provider-compare]'); if(!host)return;
  const q=new URLSearchParams(location.search);
  const api='/wp-json/sm-travel/v1/';
  const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n};
  const button=(text,fn)=>{const n=el('button',text,'pc-button');n.type='button';n.addEventListener('click',fn);return n};
  const field=(label,n)=>{const l=el('label',label,'pc-field');l.append(n);return l};
  const input=(type,val)=>{const n=el('input');n.type=type;n.value=val||'';return n};
  const select=(choices,val)=>{const n=el('select');for(const [k,v] of choices){const o=el('option',v);o.value=k;n.append(o)}if(choices.some(x=>x[0]===val))n.value=val;return n};
  const money=(p)=>{if(!p||typeof p.amount!=='number'||!Number.isFinite(p.amount)||!p.currency)return 'Price unavailable';try{return new Intl.NumberFormat(undefined,{style:'currency',currency:p.currency,currencyDisplay:'code'}).format(p.amount)}catch{return p.currency+' '+p.amount}};
  const call=async(path,body)=>{const r=await fetch(api+path,{method:body===undefined?'GET':'POST',credentials:'omit',cache:'no-store',headers:{Accept:'application/json',...(body===undefined?{}:{'Content-Type':'application/json'})},body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout(50000)});let d;try{d=await r.json()}catch{throw Error('Supplier service unavailable.')}if(!r.ok)throw Error(typeof d.message==='string'?d.message:'Supplier unavailable.');return d};
  const form=el('form',null,'pc-form');
  const type=select([['flights','Flights'],['hotels','Hotels'],['cars','Car rental']],q.get('type')==='stays'?'hotels':q.get('type'));
  const origin=input('text',q.get('from'));origin.maxLength=4;origin.placeholder='DMM';
  const dest=input('text',q.get('to'));dest.maxLength=4;dest.placeholder='KHI';
  const city=input('text',q.get('city')||q.get('to'));city.maxLength=80;city.placeholder='City or airport';
  const loc=select([['','Select a matching location']]);loc.disabled=true;
  const dep=input('date',q.get('dep')),ret=input('date',q.get('ret'));
  const local=new Date();const today=new Date(local.getTime()-local.getTimezoneOffset()*60000).toISOString().slice(0,10);dep.min=today;ret.min=today;
  const pax=input('number',q.get('pax')||'1');pax.min=1;pax.max=9;pax.step=1;
  const rooms=input('number',q.get('rooms')||'1');rooms.min=1;rooms.max=9;
  const age=input('number','');age.min=18;age.max=99;age.placeholder='Driver age';
  const cabin=select([['economy','Economy'],['premiumEconomy','Premium economy'],['business','Business'],['first','First']],q.get('cabin'));
  const currency=select([['USD','USD'],['SAR','SAR'],['AED','AED'],['EUR','EUR'],['GBP','GBP'],['PKR','PKR (where supported)']],q.get('cur')||'USD');
  const ages=input('text',q.get('ages')||'');ages.placeholder='e.g. 5, 12';ages.maxLength=30;
  const state=el('p','Checking available providers…','pc-status');state.setAttribute('role','status');
  const results=el('div',null,'pc-results');
  const lookup=button('Find locations',async()=>{const k=type.value;loc.disabled=true;lookup.disabled=true;state.textContent='Looking up locations…';try{const d=await call('ktemia/'+k+'/locations',{query:city.value});if(k!==type.value)return;loc.replaceChildren(el('option','Select a matching location'));loc.options[0].value='';for(const x of d.locations||[]){const o=el('option',x.name+' ('+x.type+')');o.value=x.id;loc.append(o)}loc.disabled=false;state.textContent=d.locations?.length?'Choose the exact city or airport.':'No matching location.'}catch(e){state.textContent=e.message}finally{lookup.disabled=false}});
  const groups={origin:field('Departure airport code',origin),dest:field('Arrival airport code',dest),city:field('City / airport',city),location:field('Supplier location',loc),rooms:field('Rooms',rooms),age:field('Driver age',age),cabin:field('Cabin',cabin),pax:field('Adults',pax),ages:field('Child ages, comma-separated (optional)',ages),currency:field('Preferred flight currency',currency)};
  const go=el('button','Compare available offers','pc-button pc-primary');go.type='submit';
  form.append(field('Service',type),groups.origin,groups.dest,groups.city,lookup,groups.location,field('Departure / check-in / pickup',dep),field('Return / checkout / dropoff',ret),groups.pax,groups.rooms,groups.age,groups.cabin,groups.ages,groups.currency,go);
  let gen=0,busy=false,kt=false,cfg={};
  function toggle(){const f=type.value==='flights',h=type.value==='hotels';groups.origin.hidden=groups.dest.hidden=groups.cabin.hidden=groups.currency.hidden=!f;groups.city.hidden=groups.location.hidden=lookup.hidden=f;groups.rooms.hidden=!h;groups.age.hidden=f||h;groups.pax.hidden=groups.ages.hidden=!(f||h);loc.disabled=true;loc.replaceChildren(el('option','Select a matching location'));loc.options[0].value='';results.replaceChildren();gen++;go.disabled=busy;lookup.disabled=!kt;}
  type.addEventListener('change',toggle);city.addEventListener('input',()=>{loc.disabled=true;loc.value=''});
  const block=(title,subtitle)=>{const s=el('section',null,'pc-source');s.append(el('h3',title),el('p',subtitle,'pc-muted'));results.append(s);return s};
  const card=(title,meta)=>{const a=el('article',null,'pc-card');a.append(el('h4',title));for(const m of meta||[])if(m)a.append(el('p',m,'pc-muted'));return a};
  const safeLink=(url)=>{try{const u=new URL(url);return u.protocol==='https:'&&!u.username&&!u.password?u.href:null}catch{return null}};
  function options(box,rows){for(const o of rows||[]){const line=el('div',null,'pc-rate');const info=el('div');info.append(el('strong',o.provider||'Supplier'),el('p',o.basis+(o.taxEstimated?' · estimated taxes':'')+(o.memberRate?' · member rate':''),'pc-muted'));line.append(info,el('strong',money(o.price),'pc-money'));const u=safeLink(o.url);if(u){const a=el('a','Open seller','pc-button');a.href=u;a.target='_blank';a.rel='noopener nofollow sponsored';line.append(a)}box.append(line)}}
  function ktemia(s,k,p,id){
    if(!kt){s.append(el('p','Ktemia is not enabled on the server. Use the partner links below.','pc-status'));return Promise.resolve()}
    if(k!=='flights'&&!p.location){s.append(el('p','Find and select a supplier location first.','pc-status'));return Promise.resolve()}
    const list=el('div'),notice=el('p','Searching Ktemia…','pc-status');s.append(notice,list);
    let next,token,loaded=0;const seen=new Set();
    const more=button('Load more results',()=>page(next));more.hidden=true;s.append(more);
    async function page(t){more.disabled=true;try{const d=await call('ktemia/'+k+'/page',{token:t});if(id!==gen)return;for(const row of d.items||[]){if(seen.has(row.id))continue;seen.add(row.id);loaded++;const a=card(row.title,row.meta);options(a,row.options);const detail=button('Compare seller details',async()=>{detail.disabled=true;try{const dd=await call('ktemia/'+k+'/details',{token,id:row.id});if(id!==gen)return;const box=el('div',null,'pc-details');if(dd.item?.options?.length)options(box,dd.item.options);else box.append(el('p','No seller details returned.','pc-muted'));detail.replaceWith(box)}catch(e){detail.textContent=e.message;detail.disabled=false}});a.append(detail);list.append(a)}next=d.nextToken;more.hidden=!next;notice.textContent=loaded+' results loaded'+(d.totalResults!=null?' / '+d.totalResults:'')+'. Supplier prices may change.'}catch(e){if(id===gen)notice.textContent=e.message}finally{more.disabled=false}}
    return call('ktemia/'+k+'/search',p).then(async d=>{if(id!==gen)return;token=d.token;await page(token)}).catch(e=>{if(id===gen)notice.textContent=e.message});
  }
  function duffel(s,p,id){if(!cfg.search){s.append(el('p','Live Duffel flight search is not enabled. Request a confirmed fare from the travel team.','pc-status'));return Promise.resolve()}return call('duffel/flights',p).then(d=>{if(id!==gen)return;const rows=d.results||[];s.append(el('p',rows.length+' supplier offers returned.','pc-muted'));for(const o of rows){const a=card((o.carriers||[]).join(' · ')||'Airline offer',(o.journeys||[]).map(j=>j.map(v=>v.origin+' '+v.departingAt+' → '+v.destination+' '+v.arrivingAt).join(' / ')));options(a,[{provider:'Duffel',price:{amount:Number(o.price),currency:o.currency},basis:'Whole party · confirm availability and rules'}]);const link=el('a','Request through travel desk','pc-button');link.href='/travel/contact/';a.append(link);s.append(a)}}).catch(e=>{if(id===gen)s.append(el('p',e.message,'pc-status'))})}
  function market(s,p,id){if(!cfg.market){s.append(el('p','Recent market data is not enabled.','pc-status'));return Promise.resolve()}if((p.ages||[]).length||p.cabin!=='economy'){s.append(el('p','Market prices are economy, per adult; not comparable to this search.','pc-status'));return Promise.resolve()}return call('market-prices',p).then(d=>{if(id!==gen)return;if(!(d.results||[]).length)s.append(el('p','No recent route prices.','pc-status'));for(const o of d.results||[]){const a=card(o.airlineName||o.airline||'Airline',[o.from+' → '+o.to+' · '+o.departureAt,o.returnAt?'Return '+o.returnAt:'']);options(a,[{provider:'Aviasales',price:{amount:Number(o.price),currency:o.currency},basis:'Per adult · recent observation · may have changed',url:o.url}]);s.append(a)}}).catch(e=>{if(id===gen)s.append(el('p',e.message,'pc-status'))})}
  form.addEventListener('submit',async e=>{e.preventDefault();if(busy)return;const k=type.value,p={origin:origin.value.trim().toUpperCase(),destination:dest.value.trim().toUpperCase(),departure:dep.value,return:ret.value,oneway:!ret.value,adults:Number(pax.value),rooms:Number(rooms.value),driverAge:Number(age.value),cabin:cabin.value==='premiumEconomy'?'premium':cabin.value,currency:currency.value,location:loc.value,ages:ages.value.trim()?ages.value.split(',').map(x=>Number(x.trim())):[]};p.children=p.ages.length;
    if(!p.departure||p.departure<today||(p.return&&p.return<p.departure)||(k!=='flights'&&(!p.return||p.return<=p.departure))){state.textContent='Choose valid future dates.';return}if(k==='flights'&&(!/^[A-Z]{3,4}$/.test(p.origin)||!/^[A-Z]{3,4}$/.test(p.destination)||p.origin===p.destination)){state.textContent='Enter different valid airport codes.';return}if(p.ages.some(x=>!Number.isInteger(x)||x<0||x>17)){state.textContent='Enter child ages from 0 to 17.';return}if(k==='cars'&&(!age.value||p.driverAge<18||p.driverAge>99)){state.textContent='Enter driver age.';return}
    const id=++gen;busy=true;go.disabled=true;type.disabled=true;results.replaceChildren();state.textContent='Checking available provider results…';
    const jobs=[];if(k==='flights'){jobs.push(duffel(block('Duffel · live airline fares','Exact search dates · party total · existing travel desk handles booking.'),p,id));jobs.push(market(block('Travelpayouts · Aviasales','Historical market observations, not guaranteed live fares.'),p,id))}
    jobs.push(ktemia(block('Ktemia · seller comparison','Partner rates, not Sasta Milaga booking confirmation. Expand each result for seller links.'),k,p,id));
    await Promise.allSettled(jobs);if(id===gen)state.textContent='Search finished. Compare dates, price units, fees and seller rules before choosing.';busy=false;go.disabled=false;type.disabled=false;
  });
  host.append(form,state,results);toggle();
  Promise.allSettled([call('booking/config'),call('ktemia/config')]).then(a=>{if(a[0].status==='fulfilled')cfg=a[0].value||{};kt=a[1].status==='fulfilled'&&a[1].value?.enabled===true;lookup.disabled=!kt;state.textContent='Duffel flights: '+(cfg.search?'enabled':'not enabled')+' · Aviasales: '+(cfg.market?'enabled':'not enabled')+' · Ktemia: '+(kt?'enabled':'not enabled')+'. Choose a service and search.'});
})();