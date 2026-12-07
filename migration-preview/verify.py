#!/usr/bin/env python3
import os, json, pathlib, ssl, time, urllib.request, urllib.error, hashlib
from html.parser import HTMLParser
BASE='https://sasta-static-assets-preview-20261207.usamaestonia.workers.dev'
TOKEN=os.environ['PREVIEW_TOKEN']
class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,*a,**kw): return None
opener=urllib.request.build_opener(NoRedirect,urllib.request.HTTPSHandler(context=ssl.create_default_context()))
def get(path,auth=True,method='GET'):
    h={'Authorization':'Bearer '+TOKEN} if auth else {}
    try:
        with opener.open(urllib.request.Request(BASE+path,headers=h,method=method),timeout=25) as r: return r.status,r.headers,r.read()
    except urllib.error.HTTPError as e: return e.code,e.headers,e.read()
class Canon(HTMLParser):
    def __init__(self):super().__init__();self.c=[]
    def handle_starttag(self,t,a):
        d=dict(a)
        if t=='link' and 'canonical' in d.get('rel','').split(): self.c.append(d.get('href'))
def check(path,expected=200,auth=True,method='GET',release=None,canonical=False):
    s,h,b=get(path,auth,method)
    row={'path':path,'status':s,'expected':expected,'release':h.get('X-Sasta-Preview-Release'),'noindex':'noindex' in h.get('X-Robots-Tag',''),'sha256':hashlib.sha256(b).hexdigest()}
    row['pass']=s==expected and row['noindex'] and (release is None or row['release']==release)
    if canonical:
        p=Canon();p.feed(b.decode('utf-8',errors='replace'));row['canonical']=p.c
        row['pass']=row['pass'] and p.c==['https://sastamilaga.com'+path]
    print(json.dumps(row),flush=True)
    return row
if __name__=='__main__':
    release=os.environ.get('EXPECTED_RELEASE','canary-a')
    paths=['/','/shop/','/visa/guides/visit-visa/','/travel/','/live-tv/','/b/budget-kitchen-gadgets-small-kitchens.html','/p/car-seat-headrest-cushion-memory-foam-pillow-neck-support-pad-universal-headrest-hhc-1128355.html']
    rows=[check(p,release=release,canonical=True) for p in paths]
    rows.extend(check(p,release=release) for p in ['/styles.css','/app.js','/assets/data/products-lite.js','/sitemap_index.xml','/sitemap-blog.xml','/sitemaps/sitemap-static-00001.xml','/robots.txt'])
    rows.extend([check('/',401,False,release=release),check('/api/cj/shipping',403,release=release),check('/checkout/',403,release=release),check('/',405,method='POST',release=release),check('/__preview_missing__',404,release=release),check('/',method='HEAD',release=release)])
    p=pathlib.Path('migration-preview')/('smoke-'+release+'.json');p.write_text(json.dumps(rows,indent=2))
    if not all(r['pass'] for r in rows):raise SystemExit('Preview smoke failed')
