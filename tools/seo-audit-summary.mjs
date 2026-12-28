// Summarize chunked audit output by page type and issue; exit 1 when critical (P0) thresholds are exceeded.
import fs from 'node:fs';
const DIR=process.env.AUDIT_DIR||'seo-audit-out';
const recs=fs.readdirSync(DIR).filter(f=>f.endsWith('.jsonl')).flatMap(f=>fs.readFileSync(`${DIR}/${f}`,'utf8').split('\n').filter(Boolean).map(JSON.parse));
const by={},tot={};
for(const r of recs){by[r.t]??={n:0,i:{}};by[r.t].n++;for(const i of r.i){const k=i.split(':')[0];by[r.t].i[k]=(by[r.t].i[k]||0)+1;tot[k]=(tot[k]||0)+1;}}
const P0=['non200','noindex','fetch-error','bad-jsonld','overpromise-header','unqualified-cod'];
let md=`# SEO audit ${new Date().toISOString()}\n\nURLs audited: ${recs.length}\n\n## Issues by type\n\n| issue | count |\n|---|---|\n`+Object.entries(tot).sort((a,b)=>b[1]-a[1]).map(([k,v])=>`| ${k} | ${v} |`).join('\n')+'\n\n## By page type\n';
for(const [t,v] of Object.entries(by))md+=`\n- **${t}** (${v.n}): `+Object.entries(v.i).sort((a,b)=>b[1]-a[1]).map(([k,c])=>`${k} ${c}`).join(', ');
fs.writeFileSync(`${DIR}/SUMMARY.md`,md+'\n');console.log(md);
const crit=P0.filter(k=>(tot[k]||0)>Math.max(2,recs.length*0.005));
if(crit.length){console.error('P0 thresholds exceeded:',crit.join(', '));process.exit(1);}
