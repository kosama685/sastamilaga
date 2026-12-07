#!/usr/bin/env python3
"""Preview-only, pinned-source staging. Never uploads files directly."""
import hashlib, json, pathlib, re, shutil, subprocess, xml.etree.ElementTree as ET
from urllib.parse import urlsplit, unquote
R=pathlib.Path.cwd()
P=R/'migration-preview'
F=P/'full-assets'; C=P/'canary-assets'
for d in (F,C):
    if d.exists(): shutil.rmtree(d)
    d.mkdir(parents=True)
ns={'s':'http://www.sitemaps.org/schemas/sitemap/0.9'}
def locs(file): return [x.text.strip() for x in ET.parse(file).findall('.//s:loc',ns)]
def path_for(u):
    p=urlsplit(u)
    assert p.scheme=='https' and p.netloc=='sastamilaga.com' and not p.query and not p.fragment,u
    s=unquote(p.path).lstrip('/')
    assert not any(x in ('.','..') for x in s.split('/')),u
    return s+'index.html' if s.endswith('/') or not s else s
leaves=locs(R/'sitemap_index.xml')
urls=sorted(u for s in leaves for u in locs(R/path_for(s)))
assert len(urls)==len(set(urls)), 'duplicate inventory'
inventory=set(path_for(u) for u in urls)
deny={'backup','docs','reports','tools','scripts','workers','server','wordpress','integrations','editorial','staging','examples','apps-script','edge','products-csv','migration-preview','node_modules'}
private={'cart','checkout','cod-checkout','request-cart','account','my-account','track','track-order','thank-you','register','seller','portal','wishlist','refer','rewards','earn-points','daily-spin','api','wp-admin','wp-json','wc-api'}
data_roots={'blog-fallback','campaigns','cj','i18n','landing','livetv','redirects','shipping','travel','visa','wp'}
exts={'.html','.css','.js','.mjs','.json','.xml','.txt','.webmanifest','.ico','.svg','.png','.jpg','.jpeg','.webp','.gif','.avif','.woff','.woff2','.ttf','.otf','.mp4','.webm','.vtt'}
root_runtime={'app.js','app-new.js','app.single.js','products.js','styles.css','products.csv','llms.txt','robots.txt','favicon.ico','manifest.json','manifest.webmanifest','sasta-milaga-logo-final.jpg','sasta-milaga-logo-final.png'}
def candidate(s):
    p=pathlib.PurePosixPath(s); a=p.parts
    if not a or any(x.startswith('.') for x in a) or a[0] in deny or any(x in {'tests','__tests__','private'} for x in a): return False
    if a[0] in private or (a[0]=='ur' and len(a)>1 and a[1] in private): return False
    if a[0]=='partials': return s=='partials/chrome-runtime.json'
    if a[0]=='data': return (len(a)>2 and a[1] in data_roots and p.suffix.lower() in exts) or s in {'data/prices.json','data/market-counts.json','data/legacy-root-routes.json'}
    if len(a)==1: return s in root_runtime or p.suffix.lower() in {'.html','.xml','.ico','.png','.jpg','.svg','.webp'} or bool(re.fullmatch(r'google[a-zA-Z0-9]+\.html',s))
    return p.suffix.lower() in exts
tracked=subprocess.check_output(['git','ls-files','-z']).decode().split('\0')
selected=sorted(s for s in tracked if s and candidate(s))
oversize=[]; rejected=[]; copied=[]; bytes_total=0
for s in selected:
    f=R/s
    if f.is_symlink() or not f.is_file(): rejected.append(s); continue
    size=f.stat().st_size
    bytes_total+=size
    if size>25*1024*1024: oversize.append({'path':s,'bytes':size}); continue
    dest=F/s; dest.parent.mkdir(parents=True,exist_ok=True); shutil.copyfile(f,dest); copied.append(s)
# Public URLs not represented by a static file may belong to existing dynamic Workers.
missing=sorted(inventory-set(copied))
# Canary is deliberately a limited subset; no claim of full parity.
canary=['index.html','404.html','shop/index.html','robots.txt','sitemap_index.xml','sitemap-blog.xml','sitemaps/sitemap-static-00001.xml','styles.css','app.js','assets/data/products-lite.js','assets/data/blog.js','assets/data/blog-wp.js','visa/guides/visit-visa/index.html','travel/index.html','live-tv/index.html','b/budget-kitchen-gadgets-small-kitchens.html','p/car-seat-headrest-cushion-memory-foam-pillow-neck-support-pad-universal-headrest-hhc-1128355.html']
for s in canary:
    src=F/s
    if not src.is_file(): raise SystemExit('Missing canary file: '+s)
    dst=C/s; dst.parent.mkdir(parents=True,exist_ok=True); shutil.copyfile(src,dst)
# Add public CSS/JS/images/fonts referenced by preview pages where feasible.
for s in copied:
    if s.startswith(('assets/css/','assets/js/','assets/brand/','assets/fonts/','assets/vendor/')) or s in {'partials/chrome-runtime.json'}:
        dst=C/s; dst.parent.mkdir(parents=True,exist_ok=True); shutil.copyfile(F/s,dst)
canary_count=sum(x.is_file() for x in C.rglob('*'))
assert canary_count<20000
report={'source':subprocess.check_output(['git','rev-parse','HEAD'],text=True).strip(),'inventory_count':len(urls),'inventory_sha256':hashlib.sha256('\n'.join(urls).encode()).hexdigest(),'child_sitemaps':len(leaves),'candidate_files':len(selected),'candidate_bytes':bytes_total,'staged_files':len(copied),'oversized':oversize,'unsafe_or_missing_source':rejected,'sitemap_missing_static_files':missing,'canary_files':canary_count,'free_file_limit':20000,'paid_file_limit':100000,'full_candidate_ready':not oversize and not rejected and not missing and len(copied)<=100000,'scope':'static candidate; dynamic routes and browser integrations require separate parity tests'}
(P/'inventory.json').write_text(json.dumps(report,indent=2))
(P/'urls.txt').write_text('\n'.join(urls)+'\n')
print(json.dumps({**report,'sitemap_missing_static_files':missing[:20]},indent=2))

# Audit every inventory path locally, preserving missing/dynamic and invalid cases.
from html.parser import HTMLParser
class Head(HTMLParser):
    def __init__(self):super().__init__();self.in_head=False;self.canonical=[];self.robots=[]
    def handle_starttag(self,t,a):
        d=dict(a)
        if t=='head':self.in_head=True
        if not self.in_head:return
        if t=='link' and 'canonical' in (d.get('rel') or '').lower().split():self.canonical.append(d.get('href'))
        if t=='meta' and (d.get('name') or '').lower() in ('robots','googlebot'):self.robots.append(d.get('content') or '')
    def handle_endtag(self,t):
        if t=='head':self.in_head=False
audit=[]
for u in urls:
    p=F/path_for(u)
    row={'url':u,'source_file':path_for(u)}
    if not p.is_file():row['result']='missing_static_or_dynamic_route'
    else:
        h=Head();h.feed(p.read_text(encoding='utf-8',errors='replace'))
        row['canonical']=h.canonical;row['robots']=h.robots
        row['result']='pass' if h.canonical==[u] and not re.search(r'\b(noindex|none)\b',','.join(h.robots),re.I) else 'metadata_mismatch'
    audit.append(row)
(P/'source-url-audit.json').write_text(json.dumps(audit,indent=2))
report['local_url_audit']={k:sum(a['result']==k for a in audit) for k in ('pass','missing_static_or_dynamic_route','metadata_mismatch')}
report['full_candidate_ready']=report['full_candidate_ready'] and report['local_url_audit']['pass']==len(urls)
(P/'inventory.json').write_text(json.dumps(report,indent=2))
print(json.dumps({'local_url_audit':report['local_url_audit'],'full_candidate_ready':report['full_candidate_ready']}))
