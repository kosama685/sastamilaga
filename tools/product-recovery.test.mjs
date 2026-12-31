import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {recover} from '../workers/product-recovery/worker.mjs';
import {bucketOf} from '../workers/global-pdp/worker.js';
import redirects from '../workers/redirects/worker.js';
const id='2111897917664645122';
const fetcher=async url=>String(url).includes('/lookup/')?Response.json({snapshot:'2026-11-05',items:{[id]:['CJ123','Smart Watch','Smart Watches','smart-watches','https://cf.cjdropshipping.com/watch.jpg']}}):new Response('',{status:404});
test('supplier outage renders exact catalog product without inventing a payable price',async()=>{
 const r=await recover(new Request('https://sastamilaga.com/product/'+id+'/smart-watch/'),{LEGACY:{fetch:async()=>{throw Error('Supplier route reached legacy worker');}},PRIMARY:{fetch:async()=>new Response('down',{status:503})}},fetcher);
 assert.equal(r.status,200);assert.equal(r.headers.get('X-Sasta-Recovery'),'verified-catalog-snapshot');
 const html=await r.text();assert.ok(html.includes('Smart Watch'));assert.ok(html.includes('https://sastamilaga.com/global-shop/p/'+id+'/smart-watch/'));assert.ok(!html.includes('"@type":"Offer"'));
});
test('healthy supplier and transactional responses remain owned by primary',async()=>{
 for(const [path,status,method] of [['/product/'+id+'/watch/',200,'GET'],['/product/'+id+'/watch/',503,'POST']]){
  const original=new Response('original',{status});
  const r=await recover(new Request('https://sastamilaga.com'+path,{method}),{PRIMARY:{fetch:async()=>original}},()=>{throw Error('Unexpected snapshot call');});
  assert.equal(r,original);
 }
});
test('single-slug legacy products use the redirect worker without touching supplier routes',async()=>{
 for(const method of ['GET','HEAD']){
  const request=new Request('https://sastamilaga.com/product/old-wordpress-slug/?ref=old',{method});
  const expected=new Response(null,{status:301,headers:{Location:'https://sastamilaga.com/p/current.html'}});
  const response=await recover(request,{LEGACY:{fetch:async forwarded=>{assert.equal(forwarded,request);return expected;}},PRIMARY:{fetch:async()=>new Response('missing',{status:404})}});
  assert.equal(response,expected);
 }
});
test('a single-slug page the primary route serves is never redirected by the legacy map',async()=>{
 for(const status of [200,500]){
  let legacyCalls=0;const original=new Response('primary',{status});
  const response=await recover(new Request('https://sastamilaga.com/product/live-slug/'),{LEGACY:{fetch:async()=>{legacyCalls++;return new Response(null,{status:301,headers:{Location:'https://sastamilaga.com/p/x.html'}});}},PRIMARY:{fetch:async()=>original}});
  assert.equal(response,original);assert.equal(legacyCalls,0,'status '+status);
 }
});
test('unmapped legacy products keep the primary 404 instead of becoming 410',async()=>{
 const request=new Request('https://sastamilaga.com/product/unknown-old-item/');
 const response=await recover(request,{LEGACY:{fetch:async()=>new Response('gone',{status:410})},PRIMARY:{fetch:async()=>new Response('not found',{status:404})}});
 assert.equal(response.status,404);
});
test('missing legacy service binding leaves the primary response unchanged',async()=>{
 const original=new Response('not found',{status:404});
 const response=await recover(new Request('https://sastamilaga.com/product/old-wordpress-slug/'),{PRIMARY:{fetch:async()=>original}});
 assert.equal(response,original);
});
test('legacy errors and unsafe responses leave the primary response unchanged',async()=>{
 for(const fetchLegacy of [async()=>{throw Error('unavailable')},async()=>new Response('error',{status:503}),async()=>new Response('missing',{status:404}),async()=>new Response(null,{status:301,headers:{Location:'https://other.example/p/item.html'}}),async()=>new Response(null,{status:301,headers:{Location:'https://sastamilaga.com/'}}),async()=>new Response(null,{status:301}),async()=>{const r=new Response('locked');r.body.getReader();return r;}]){
  const original=new Response('primary',{status:404});
  const response=await recover(new Request('https://sastamilaga.com/product/old-wordpress-slug/'),{LEGACY:{fetch:fetchLegacy},PRIMARY:{fetch:async()=>original}});
  assert.equal(response,original);
 }
});
test('verified legacy map redirects, unknown slugs remain 404, and supplier URLs stay primary-owned',async()=>{
 const additions=JSON.parse(await readFile(new URL('./fixtures/verified-product-additions.json',import.meta.url),'utf8'));
 assert.equal(Object.keys(additions).length,57);
 const products=JSON.parse(await readFile(new URL('../data/redirects/products.json',import.meta.url),'utf8'));
 const originalFetch=globalThis.fetch;
 let primaryCalls=0,legacyCalls=0;
 globalThis.fetch=async url=>{
  assert.equal(String(url),'https://sastamilaga.com/data/redirects/products.json');
  return Response.json(products);
 };
 const env={LEGACY:{fetch:request=>{legacyCalls++;return redirects.fetch(request,{})}},PRIMARY:{fetch:async()=>{primaryCalls++;return new Response('primary',{status:404});}}};
 try{
  for(const [slug,target] of Object.entries(additions)){
   assert.equal(products[slug],target);
   const response=await recover(new Request('https://sastamilaga.com/product/'+encodeURIComponent(slug)+'/'),env);
   assert.equal(response.status,301,slug);
   assert.equal(response.headers.get('Location'),'https://sastamilaga.com/p/'+target+'.html',slug);
  }
  const powerlink='powerlink-beamer-4-in-1-led-rechargeable-flashlight-portable-lighting-tool-random-color';
  const replacement='https://sastamilaga.com/p/powerlink-beamer-4-in-1-led-rechargeable-flashlight-portable-lighting-tool-rando-hhc-3767438.html';
  for(const method of ['GET','HEAD']){
   const response=await recover(new Request('https://sastamilaga.com/product/'+powerlink+'/',{method}),env);
   assert.equal(response.status,301);
   assert.equal(response.headers.get('Location'),replacement);
  }
  const unknown=await recover(new Request('https://sastamilaga.com/product/unmapped-legacy-product/'),env);
  assert.equal(unknown.status,404);
  assert.equal(unknown.headers.get('Location'),null);
  assert.equal(primaryCalls,Object.keys(additions).length+3);
  const supplier=await recover(new Request('https://sastamilaga.com/product/'+id+'/smart-watch/'),{...env,PRIMARY:{fetch:async()=>new Response('supplier',{status:200})}});
  assert.equal(supplier.status,200);
  assert.equal(await supplier.text(),'supplier');
  assert.equal(primaryCalls,Object.keys(additions).length+3);
  assert.equal(legacyCalls,Object.keys(additions).length+3);
 }finally{globalThis.fetch=originalFetch;}
});
test('a partial live catalog 404 recovers the exact product from the complete snapshot',async()=>{
 const r=await recover(new Request('https://sastamilaga.com/product/'+id+'/smart-watch/'),{PRIMARY:{fetch:async()=>new Response('missing',{status:404})}},fetcher);
 assert.equal(r.status,200);assert.ok((await r.text()).includes('Smart Watch'));
 const unknown=await recover(new Request('https://sastamilaga.com/product/9999999999999999999/unknown/'),{PRIMARY:{fetch:async()=>new Response('missing',{status:404})}},fetcher);
 assert.equal(unknown.status,404);
});
test('fresh legacy link redirects without using a session or incomplete database',async()=>{
 const requested='1386583701764313088';
 const f=async url=>Response.json({items:{[requested]:['CJH','Mori Girl\'s Moving Butterfly Hairpin Headdress','Headband & Hair Band & Hairpin','headband-and-hair-band-and-hairpin','']}});
 for(const method of ['GET','HEAD']){
  const r=await recover(new Request('https://sastamilaga.com/global/p/headband-and-hair-band-and-hairpin/'+requested+'?utm_source=shared',{method}),{PRIMARY:{fetch(){throw Error('Must not use database renderer');}}},f);
  assert.equal(r.status,301);assert.equal(await r.text(),'');
  assert.equal(r.headers.get('location'),'https://sastamilaga.com/global-shop/p/'+requested+'/mori-girl-s-moving-butterfly-hairpin-headdress/?utm_source=shared');
 }
});
test('lowercase UUID reads the canonical uppercase bucket, preserving product identity',async()=>{
 const pid='0AF026C6-B83F-4FC8-85B5-CD638A556EF7';
 const f=async url=>{
  assert.ok(String(url).endsWith('/'+bucketOf(pid).toString(16).padStart(3,'0')+'.json'));
  return Response.json({items:{[pid]:['CJ1','Rainbow Coat','Coats','coats','']}});
 };
 const r=await recover(new Request('https://sastamilaga.com/global/p/coats/'+pid.toLowerCase()),{},f);
 assert.equal(r.headers.get('location'),'https://sastamilaga.com/global-shop/p/'+pid+'/rainbow-coat/');
});
test('unknown and malformed legacy links remain genuine 404, not homepage redirects',async()=>{
 for(const path of ['/global/p/toys/9999999999999999999','/global/p/toys/not-an-id','/global/p/toys/1386583701764313088/unexpected/extra']){
  const r=await recover(new Request('https://sastamilaga.com'+path),{},async()=>Response.json({items:{}}));
  assert.equal(r.status,404);assert.equal(r.headers.get('Location'),null);
 }
});
test('a cached catalog error retries once using a distinct key and never caches errors',async()=>{
 let calls=0;
 const f=async(url,init)=>{
  assert.equal(init.cf.cacheTtlByStatus['300-599'],-1);
  if(calls++===0)return new Response('Temporary gateway error',{status:503});
  assert.ok(String(url).endsWith('?catalog_recovery=20261123'));
  return Response.json({items:{[id]:['CJ1','Smart Watch','Watches','smart-watches','']}});
 };
 const r=await recover(new Request('https://sastamilaga.com/global/p/smart-watches/'+id),{},f);
 assert.equal(r.status,301);assert.equal(calls,2);
});
