import {test} from 'node:test';
import assert from 'node:assert/strict';
import provider, {eligibleCJVideos} from './cj-video-provider.mjs';
const base={id:'abc39e6946dc4aa6b53f1813b53cfcb1',videoState:'ON_STATE',videoUrl:'https://download-only-api.cjdropshipping.com/a/x.mp4',isFree:'1',isBuy:false,videoName:'Product demo'};
test('only listed, licensed, source-allowlisted video records survive',()=>{
 const result=eligibleCJVideos([
  base,{...base,id:'down0002',videoState:'DOWN_STATE'},
  {...base,id:'paid0003',isFree:'0',isBuy:false},
  {...base,id:'paid0004',isFree:'0',isBuy:true},
  {...base,id:'host0005',videoUrl:'https://attacker.test/x.mp4'},
  {...base,id:'insecure6',videoUrl:'http://download-only-api.cjdropshipping.com/a/x.mp4'},
  {...base,id:'query007',videoUrl:'https://download-only-api.cjdropshipping.com/a/x.mp4?tracking=1'},
  base
 ]);
 assert.deepEqual(result.map(x=>x.id),[base.id,'paid0004']);
 assert.equal(result[0].url,base.videoUrl);
 assert.equal(result[1].free,false);
});
test('missing or unlicensed videos return an empty, truthful list',()=>{
 assert.deepEqual(eligibleCJVideos(null),[]);
 assert.deepEqual(eligibleCJVideos([{...base,videoState:'DELETE_STATE'}]),[]);
});
test('supplier network failure returns retryable non-cacheable 503 without fabricated freight', async()=>{
 const originalFetch=globalThis.fetch, originalCaches=globalThis.caches;
 try{
  globalThis.caches={default:{match:async()=>null,put:async()=>{}}};
  globalThis.fetch=async(url,init)=>{assert.ok(init.signal instanceof AbortSignal);throw Error('network unavailable');};
  const r=await provider.fetch(new Request('https://sastamilaga.com/api/cj/shipping',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({country:'PK',items:[{pid:'1234567890123456789',qty:1}]})}),{CJ_API_KEY:'test-only'},{waitUntil(){}});
  assert.equal(r.status,503);assert.equal(r.headers.get('cache-control'),'no-store');assert.equal(r.headers.get('retry-after'),'10');
  const body=await r.json();assert.equal(body.error,'supplier_temporarily_unavailable');assert.equal(body.methods,undefined);
 }finally{globalThis.fetch=originalFetch;if(originalCaches===undefined)delete globalThis.caches;else globalThis.caches=originalCaches;}
});
test('upstream throttling is bounded to two attempts and returns 503', async()=>{
 const originalFetch=globalThis.fetch, originalCaches=globalThis.caches;let calls=0;
 try{
  globalThis.caches={default:{match:async()=>null,put:async()=>{}}};
  globalThis.fetch=async()=>{calls++;return Response.json({message:'QPS limit'},{status:429});};
  const r=await provider.fetch(new Request('https://sastamilaga.com/api/cj/product?pid=1234567890123456789'),{CJ_API_KEY:'test-only'},{waitUntil(){}});
  assert.equal(r.status,503);assert.equal(calls,2);
 }finally{globalThis.fetch=originalFetch;if(originalCaches===undefined)delete globalThis.caches;else globalThis.caches=originalCaches;}
});
