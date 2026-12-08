#!/usr/bin/env node
// Offline static remediation for the exact SMCS RSS export. Never calls WordPress,
// changes commercial fields, submits to Google, or guesses a cross-catalog ID.
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
const blocked=new Set('2921 25713 25932 41373 8346 25100 35035 35036 35037 64416 40766'.split(' '));
const health=new Set('1147 1148 1149 1150 20030 28732 35343 37193 37196 37198 38864 62170 67584 7783 26568'.split(' '));
const broken=new Set('60888 61526 61528 61530 63853 63855 63857'.split(' '));
const overlay=new Set('1844 11088 11333 11484 11520 12145 13219 14045 14071 14997 18591 21473 22113 25121 32067 35483 38820 59017 63091'.split(' '));
const small=new Set('768 866 891 8484 13476 14540 22055 29052 29630 39367'.split(' '));
const promo=/\b(?:new style|new design(?:er)?|branded|free shipping|wholesale|cheap|on sale|for sale)\b/i;
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&apos;');
const decode=s=>s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g,'$1').replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos);/gi,(_,v)=>v[0]==='#'?String.fromCodePoint(v[1].toLowerCase()==='x'?parseInt(v.slice(2),16):Number(v.slice(1))):({amp:'&',lt:'<',gt:'>',quot:'"',apos:"'"})[v.toLowerCase()]);
function field(row,key){const re=new RegExp('<g:'+key+'>([\\s\\S]*?)<\\/g:'+key+'>','g');const m=[...row.matchAll(re)];if(m.length!==1)throw Error('missing or ambiguous g:'+key);return decode(m[0][1]).trim()}
function replace(row,key,value){field(row,key);return row.replace(new RegExp('(<g:'+key+'>)[\\s\\S]*?(<\\/g:'+key+'>)'),(_,a,b)=>a+esc(value)+b)}
export function cleanTitle(s){return s.replace(/\b(?:new style|new design(?:er)?|branded)\b/gi,' ').replace(/\b(?:FOR KIDS AND BABY|FOR BABY AND KIDS)\s*$/i,'').replace(/\s+/g,' ').replace(/^[\s,;:|–-]+|[\s,;:|–-]+$/g,'').trim()}
const https=s=>{try{const u=new URL(s);return u.protocol==='https:'&&!u.username&&!u.password}catch{return false}};
export function remediate(xml,reviews={},expected=12281){
 if(!/xmlns:g=["']http:\/\/base\.google\.com\/ns\/1\.0["']/.test(xml)||/<!DOCTYPE|<!ENTITY/i.test(xml))throw Error('Expected Google RSS XML without DTD');
 const items=[...xml.matchAll(/<item(?:\s[^>]*)?>[\s\S]*?<\/item>/g)];
 if(items.length!==expected)throw Error('Source count mismatch: '+items.length+' vs '+expected);
 const seen=new Set(), rows=[], issues=[], excluded=[], changes=[];
 for(const m of items){
  let row=m[0];const id=field(row,'id');
  if(!id||seen.has(id))throw Error('Duplicate/missing exact source ID: '+id);seen.add(id);
  if(blocked.has(id)){excluded.push(id);continue}
  const original={title:field(row,'title'),description:field(row,'description'),image_link:field(row,'image_link'),link:field(row,'link')};
  const r=reviews[id]||{}, problems=[];
  const approved=r.source_link===original.link&&r.reviewed===true&&typeof r.evidence==='string'&&r.evidence.trim().length>=8;
  const title=approved&&typeof r.title==='string'?r.title.trim():cleanTitle(original.title);
  const description=approved&&typeof r.description==='string'?r.description.trim():original.description;
  const image=approved&&typeof r.image_link==='string'?r.image_link:original.image_link;
  if(!title||[...title].length>70||/(\.{3}|…)$/.test(title)||promo.test(title)||/\bdesigned for\b.*\broutine\b/i.test(title))problems.push('title_requires_exact_review');
  if(!description||[...description].length>5000||promo.test(description)||/\bsale\b/i.test(description))problems.push('description_requires_exact_review');
  if(health.has(id)&&!(approved&&r.health_reviewed===true&&r.title&&r.description))problems.push('health_text_review_required');
  if(!https(image))problems.push('invalid_image_url');
  if(broken.has(id)||overlay.has(id)||small.has(id)){
   if(!(approved&&r.image_reviewed===true&&image!==original.image_link&&Number.isInteger(r.width)&&Number.isInteger(r.height)&&r.width>=500&&r.height>=500&&r.same_variant===true))problems.push('replacement_image_evidence_required');
  }
  if(title!==original.title||description!==original.description||image!==original.image_link){
   // The landing page must be corrected and verified before release, not just the feed.
   if(!(approved&&r.landing_matches===true))problems.push('landing_page_parity_required');
  }
  if(problems.length)issues.push({id,link:original.link,reasons:problems});
  for(const [key,value] of Object.entries({title,description,image_link:image}))if(value!==original[key]){row=replace(row,key,value);changes.push({id,field:key,old:original[key],new:value})}
  rows.push({id,title,row});
 }
 const titles=new Map();for(const r of rows){const k=r.title.toLowerCase();if(!titles.has(k))titles.set(k,[]);titles.get(k).push(r.id)}
 for(const ids of titles.values())if(ids.length>1)issues.push({ids,reasons:['duplicate_title_review_variant_attributes']});
 // All requested IDs must be accounted for; a different catalogue cannot pass.
 const missing=[...new Set([...blocked,...health,...broken,...overlay,...small])].filter(id=>!seen.has(id));
 if(missing.length)issues.push({ids:missing,reasons:['reported_ids_missing_from_source']});
 const report={sourceItems:items.length,excluded,remaining:rows.length,changes,issues,releaseReady:false,contentChecksPassed:issues.length===0,merchantApproval:'NOT_VERIFIED',commercialParity:'NOT_VERIFIED'};
 // Preserve the source RSS channel and every non-edited item field verbatim.
 let n=0;const byId=new Map(rows.map(r=>[r.id,r.row]));
 const candidate=xml.replace(/<item(?:\s[^>]*)?>[\s\S]*?<\/item>/g,row=>{n++;return byId.get(field(row,'id'))||''});
 if(n!==items.length)throw Error('Item replacement mismatch');
 return {candidate,report};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href){
 const [source,reviewFile,outDir='artifacts/merchant-static-repair']=process.argv.slice(2);
 if(!source||!reviewFile)throw Error('Usage: node tools/merchant-static-remediation.mjs source.xml reviewed-overrides.json [outDir]');
 const result=remediate(fs.readFileSync(source,'utf8'),JSON.parse(fs.readFileSync(reviewFile,'utf8')));
 fs.mkdirSync(outDir,{recursive:true});
 fs.writeFileSync(path.join(outDir,'report.json'),JSON.stringify(result.report,null,2)+'\n');
 fs.writeFileSync(path.join(outDir,'candidate.xml'),result.candidate);
 console.log(JSON.stringify({sourceItems:result.report.sourceItems,excluded:result.report.excluded.length,remaining:result.report.remaining,issues:result.report.issues.length,releaseReady:false}));
 // A candidate is never a publishable feed until live stock, price, shipping and crawl checks are separately completed.
 if(!result.report.contentChecksPassed)process.exitCode=2;
}
