import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../assets/js/search-suggest.js',import.meta.url),'utf8');

test('suggestions elevate main header above sibling navigation only while visible',()=>{
  assert.match(source,/\.smh-main\.smss-open\{z-index:5\}/);
  assert.match(source,/headerMain\.classList\.add\('smss-open'\)/);
  assert.match(source,/headerMain\.classList\.remove\('smss-open'\)/);
  assert.match(source,/box\.hidden = false; if \(headerMain\) headerMain\.classList\.add/);
  assert.match(source,/box\.hidden = true; if \(headerMain\) headerMain\.classList\.remove/);
});
test('existing keyboard, accessibility and search functionality stay intact',()=>{
  for(const token of ['aria-expanded','aria-activedescendant','ArrowDown','ArrowUp','Escape','Enter','function paint','function run','function close'])
    assert.ok(source.includes(token),token);
});

import {runInNewContext} from 'node:vm';
function fixture({country='SA',raw=false,globalFailure=false}={}) {
  const row={id:'hhc-3768096',n:'CORACODE Triple Enzyme Exfoliating Gel (100g)',h:'coracode-triple-enzyme-exfoliating-gel-100g',fp:399,img:'https://example.com/item.webp'};
  const rows=[{...row,id:'draft',status:'draft'},row];
  const listeners={},attrs={}; let box;
  const header={classList:{add(){},remove(){}}};
  const form={style:{},closest(){return header;},appendChild(x){box=x;},addEventListener(){},contains(){return false;}};
  const input={dataset:{},value:'Coracode',closest(){return form;},setAttribute(k,v){attrs[k]=v;},removeAttribute(k){delete attrs[k];},addEventListener(k,f){listeners[k]=f;}};
  const document={readyState:'complete',currentScript:{src:'https://sastamilaga.com/assets/js/search-suggest.js'},documentElement:{},getElementById(){return input;},
    createElement(tag){return {style:{},setAttribute(){},addEventListener(){},querySelectorAll(){return [];},remove(){}};},
    head:{appendChild(el){if(el.src){queueMicrotask(()=>el.onerror());}}},addEventListener(){}};
  const window={SMMarket:{state:()=>({country})},SM_CJ:{cats:[]}};
  if(!globalFailure)window.SM_CJ_IDX={t:{},c:[],w:[]};
  if(raw)window.SASTA_PRODUCTS=rows;else window.SMApp={products:rows,price:p=>p.fp};
  runInNewContext(source,{window,document,location:{origin:'https://sastamilaga.com'},Intl,Map,Promise,MutationObserver:class{observe(){}},getComputedStyle:()=>({position:'relative'}),setTimeout,clearTimeout});
  return {input,listeners,attrs,html:()=>box.innerHTML,hidden:()=>box.hidden};
}
const flush=()=>new Promise(r=>setTimeout(r,0));
for(const country of ['PK','SA','US'])test('Pakistan catalogue matches are visible and explicitly limited to Pakistan: '+country,async()=>{
  const f=fixture({country});f.listeners.focus();await flush();
  assert.match(f.html(),/Pakistan delivery only/);
  assert.match(f.html(),/coracode-triple-enzyme-exfoliating-gel-100g-hhc-3768096\.html/);
  assert.doesNotMatch(f.html(),/hhc-3768096-draft|No suggestions yet/);
});
test('static page without SMApp uses existing raw catalogue and does not rely on global index',async()=>{
  const f=fixture({raw:true,globalFailure:true});f.listeners.focus();await flush();
  assert.match(f.html(),/CORACODE|<mark>Coracode<\/mark>/i);
  assert.match(f.html(),/Pakistan delivery only/);
  assert.match(f.html(),/Some catalogue suggestions are temporarily unavailable/);
});
test('clearing input invalidates an in-flight request and does not reopen the dropdown',async()=>{
  const f=fixture();f.listeners.focus();f.input.value='';f.listeners.input();await flush();
  assert.equal(f.hidden(),true);assert.equal(f.attrs['aria-expanded'],'false');
});
