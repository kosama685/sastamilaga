#!/usr/bin/env python3
"""Repair the checked-in local Merchant feed, using exact SKU landing-page media.
Candidate only: never overwrite the production XML or invent product facts."""
import argparse, collections, concurrent.futures, html, io, json, os, pathlib, re, time, urllib.error, urllib.parse, urllib.request, xml.etree.ElementTree as ET
from PIL import Image
G="http://base.google.com/ns/1.0"
ET.register_namespace("g",G)
def tag(k): return "{"+G+"}"+k
PHOTO=re.compile(r"\.(?:jpe?g|png|webp|gif)$",re.I)
VIDEO=re.compile(r"\.(?:mp4|webm|mov|m4v|avi|mkv)$",re.I)
HOSTS={"hhcnewapp.blr1.cdn.digitaloceanspaces.com","admin.yourmart.pk","sastamilaga.com"}
MIME={"image/jpeg":"JPEG","image/png":"PNG","image/webp":"WEBP","image/gif":"GIF"}
MAX_BYTES=16*1024*1024
Image.MAX_IMAGE_PIXELS=64_000_000
MAP={}
for group, names in [
 ("Apparel & Accessories", "Fashion & Apparel|Men's Fashion|Women's Fashion|Apparel & Clothing|Kids & Baby Wear|Bags & Handbags"),
 ("Health & Beauty", "Health & Beauty|Beauty & Cosmetics|Personal Care|Personal Care & Beauty|Skincare|Health & Wellness|Perfume & Fragrances|Haircare|Grooming Products"),
 ("Electronics", "Electronics & Appliances|Mobile & Accessories|Smart Gadgets|Gadgets|Airpods & Headsets|Audio & Entertainment"),
 ("Cameras & Optics", "Cameras & Photography"),
 ("Vehicles & Parts", "Automotive|Motorbike Accessories|Car Accessories|Oils & Lubricants"),
 ("Home & Garden", "Home & Living|Home|Kitchen & Dining|Cleaning & Organization|Bedding & Linen|Home Appliances|Home Decor|Baking and Cooking"),
 ("Hardware", "Tools & DIY|Plumbing Fixtures|Paint & Renovation"),
 ("Toys & Games", "Toys & Games|Dolls & Action Figures|Outdoor & Sports Toys|Kids & Gaming|Educational & Creative"),
 ("Animals & Pet Supplies", "Pets & Animals|Pet Toys & Beds"),
 ("Baby & Toddler", "Baby & Kids Accessories"),
 ("Furniture", "Furniture"),
 ("Sporting Goods", "Fitness Gear"),
 ("Luggage & Bags", "Backpacks & Duffel Bags|Travel Accessories"),
 ("Food, Beverages & Tobacco > Food Items", "Groceries"),
]:
 for name in names.split("|"): MAP[name.casefold()]=group
# Broad, ambiguous merchant categories deliberately need per-SKU review.
for key in ["electronics & appliances","kids & gaming","educational & creative","home","oils & lubricants","outdoor & sports toys"]:
 MAP.pop(key,None)
def url_ok(url):
 try:
  u=urllib.parse.urlsplit(url)
  return u.scheme=="https" and u.hostname in HOSTS and not u.username and not u.password and u.port in (None,443)
 except (ValueError,TypeError): return False
def normalize_url(url):
 if not isinstance(url,str): return url
 try:
  u=urllib.parse.urlsplit(url)
  return urllib.parse.urlunsplit((u.scheme,u.netloc,urllib.parse.quote(u.path,safe="/%:@!$&'()*+,;=-._~"),urllib.parse.quote(u.query,safe="%=&?/:@!$'()*+,;-._~"),""))
 except ValueError: return url
def photo(url):
 return isinstance(url,str) and url_ok(url) and bool(PHOTO.search(urllib.parse.urlsplit(url).path))
def is_video(url):
 return isinstance(url,str) and bool(VIDEO.search(urllib.parse.urlsplit(url).path))
def values(value):
 if not isinstance(value,list): value=[value]
 return [x if isinstance(x,str) else x.get("contentUrl") or x.get("url") if isinstance(x,dict) else None for x in value]
LD=re.compile(r'<script\b[^>]*type=["\']application/ld\+json["\'][^>]*>(.*?)</script>',re.I|re.S)
def page_product(raw,sku):
 nodes=[]
 for m in LD.finditer(raw):
  try: obj=json.loads(m[1])
  except ValueError: continue
  nodes.extend(obj if isinstance(obj,list) else obj.get("@graph",[obj]) if isinstance(obj,dict) else [])
 matches=[n for n in nodes if isinstance(n,dict) and n.get("@type")=="Product" and str(n.get("sku"))==sku]
 if len(matches)!=1: raise ValueError("exact Product SKU absent or ambiguous")
 return matches[0]
def media(p,raw,api_urls=()):
 # Schema is authoritative; gallery adds only product-specific image nodes.
 urls=values(p.get("image"))
 for m in re.finditer(r'<meta\b[^>]*>',raw,re.I):
  attrs=dict((k.lower(),html.unescape(v)) for k,_,v in re.findall(r"""([\w:-]+)\s*=\s*(["'])(.*?)\2""",m[0]))
  if attrs.get("property")=="og:image" and attrs.get("content") in urls:
   urls=[attrs["content"]]+urls
   break
 m=re.search(r'<div class="gallery-panel">(.*?)</div>\s*</div>',raw,re.S)
 if m:
  urls.extend(html.unescape(x) for x in re.findall(r'<img\b[^>]*\bsrc="([^"]+)"',m[1],re.I))
 urls.extend(api_urls)
 return list(dict.fromkeys(normalize_url(x) for x in urls if photo(x)))

def api_products():
 """Read local products by exact SKU; never use a numeric API id as a feed id."""
 token=(os.environ.get("DEALSTREND_API_TOKEN") or os.environ.get("DEALSTREND_APIKEY") or "").strip()
 if not token: return {},0
 opener=urllib.request.build_opener(NoRedirect)
 by_sku={};processed=0
 for page in range(1,100001):
  url="https://dealstrend.com/api/v1/products?basket=local&page="+str(page)+"&per_page=100"
  req=urllib.request.Request(url,headers={"Authorization":"Bearer "+token,"Accept":"application/json"})
  for attempt in range(4):
   try:
    with opener.open(req,timeout=20) as response:
     if response.status!=200: raise ValueError("Deals Trend products HTTP "+str(response.status))
     body=response.read(4*1024*1024+1)
     if len(body)>4*1024*1024: raise ValueError("Deals Trend product page exceeds 4 MB")
     result=json.loads(body)
    break
   except (urllib.error.URLError,TimeoutError):
    if attempt==3: raise
    time.sleep(0.5*2**attempt)
  rows=result if isinstance(result,list) else next((result[k] for k in ("data","products","items") if isinstance(result.get(k),list)),None)
  if not isinstance(rows,list): raise ValueError("Unrecognized Deals Trend products response")
  for product in rows:
   processed+=1
   if not isinstance(product,dict): continue
   urls=values(product.get("image"))+values(product.get("images"))
   clean=list(dict.fromkeys(normalize_url(x) for x in urls if photo(x)))
   for key in (product.get("sku"),product.get("source_id")):
    if isinstance(key,str) and key and key not in by_sku: by_sku[key]=clean
  total=result.get("total") if isinstance(result,dict) else None
  if len(rows)<100 or (isinstance(total,int) and page*100>=total): return by_sku,processed
 raise ValueError("Deals Trend pagination exceeded safety limit")
def category(p,existing,official,overrides,sku):
 override=overrides.get(sku)
 if override: return override if override in official else None
 existing=existing.strip()
 if existing in official: return existing
 if isinstance(official,dict) and existing in official.values(): return next(k for k,v in official.items() if v==existing)
 parts=[x.strip().casefold() for x in str(p.get("category","")).split(">")]
 for part in reversed(parts):
  if part in MAP and MAP[part] in official: return MAP[part]
 return None
class NoRedirect(urllib.request.HTTPRedirectHandler):
 def redirect_request(self,req,fp,code,msg,headers,newurl):
  if not url_ok(newurl) or not photo(newurl): raise ValueError("unapproved image redirect")
  return super().redirect_request(req,fp,code,msg,headers,newurl)
def probe(url):
 try:
  if not photo(url): return {"ok":False,"reason":"not_allowed_photo_url"}
  req=urllib.request.Request(normalize_url(url),headers={"User-Agent":"Sasta-Merchant-Image-QA/1.0","Accept":"image/jpeg,image/png,image/webp,image/gif"})
  with urllib.request.build_opener(NoRedirect).open(req,timeout=15) as r:
   if r.status!=200: raise ValueError("HTTP "+str(r.status))
   mime=r.headers.get_content_type()
   if mime not in MIME: raise ValueError("unsupported content type")
   data=r.read(MAX_BYTES+1)
   if len(data)>MAX_BYTES: raise ValueError("image exceeds probe size")
  with Image.open(io.BytesIO(data)) as im:
   w,h=im.size
   if w*h>=64_000_000: raise ValueError("image exceeds megapixel limit")
   if im.format!=MIME[mime]: raise ValueError("decoded format differs from MIME")
   if getattr(im,"is_animated",False): raise ValueError("animated image")
   if w<500 or h<500: return {"ok":False,"reason":"undersized","width":w,"height":h}
   im.load()
   return {"ok":True,"width":w,"height":h,"format":im.format}
 except Exception as e: return {"ok":False,"reason":str(e)[:180]}
def read_taxonomy(file):
 return {x.split(" - ",1)[1].strip():x.split(" - ",1)[0] for x in pathlib.Path(file).read_text(encoding="utf-8-sig").splitlines() if re.match(r"^\d+ - ",x)}
def run(root,source,out,taxonomy,overrides,workers):
 root=pathlib.Path(root);out=pathlib.Path(out);out.mkdir(parents=True,exist_ok=True)
 tree=ET.parse(source);channel=tree.getroot().find("channel")
 if channel is None: raise ValueError("RSS channel missing")
 rows=channel.findall("item")
 if not rows: raise ValueError("empty source")
 official=read_taxonomy(taxonomy)
 if len(official)<1000: raise ValueError("official taxonomy missing/incomplete")
 api_by_sku,api_count=api_products()
 records=[];held=[];seen=set();counts=collections.Counter();all_urls=set()
 for item in rows:
  sku=item.findtext(tag("id"),"");link=item.findtext(tag("link"),"");old=item.findtext(tag("image_link"),"")
  if not sku or sku in seen: raise ValueError("duplicate or absent SKU")
  seen.add(sku);counts["video_main_before"]+=is_video(old)
  try:
   u=urllib.parse.urlsplit(link)
   if u.scheme!="https" or u.netloc!="sastamilaga.com" or not re.fullmatch(r"/p/[a-z0-9-]+\.html",u.path): raise ValueError("unexpected landing URL")
   raw=(root/u.path.lstrip("/")).read_text(encoding="utf-8")
   p=page_product(raw,sku)
   photos=media(p,raw,api_by_sku.get(sku,()))
   photos=list(dict.fromkeys(photos+[normalize_url(x) for x in [old]+[n.text for n in item.findall(tag("additional_image_link"))] if photo(x)]))
   if not photos: raise ValueError("no exact-SKU photo")
   cat=category(p,item.findtext(tag("google_product_category"),""),official,overrides,sku)
   records.append((item,sku,old,photos,cat))
   all_urls.update(photos)
  except (ValueError,OSError) as e:
   held.append({"id":sku,"reason":str(e)})
 # Cache per URL for this run only, so stale dimensions/404s never pass next time.
 with concurrent.futures.ThreadPoolExecutor(max_workers=workers) as pool:
  results=dict(zip(sorted(all_urls),pool.map(probe,sorted(all_urls))))
 for item,sku,old,photos,cat in records:
  good=[u for u in photos if results[u]["ok"]]
  if not good:
   held.append({"id":sku,"reason":"no_verified_500px_photo" if not good else "taxonomy_review_required","failed_images":[{"url":u,**results[u]} for u in photos if not results[u]["ok"]]})
   continue
  for k in ("image_link","additional_image_link","google_product_category"):
   for n in item.findall(tag(k)): item.remove(n)
  ET.SubElement(item,tag("image_link")).text=good[0]
  for url in good[1:11]: ET.SubElement(item,tag("additional_image_link")).text=url
  if cat: ET.SubElement(item,tag("google_product_category")).text=official[cat]
  else: counts["taxonomy_unmapped"]+=1
  counts["main_changed"]+=old!=good[0];counts["video_main_repaired"]+=is_video(old);counts["additional_images"]+=len(good[1:11]);counts["categorized"]+=bool(cat)
 rejected={x["id"] for x in held}
 for item in rows:
  if item.findtext(tag("id")) in rejected: channel.remove(item)
 for item in channel.findall("item"):
  imgs=[item.findtext(tag("image_link"))]+[x.text for x in item.findall(tag("additional_image_link"))]
  assert len(imgs)<=11 and len(set(imgs))==len(imgs) and all(results.get(u,{}).get("ok") for u in imgs)
  assert item.findtext(tag("google_product_category")) is None or item.findtext(tag("google_product_category")) in official.values()
 failures=[{"id":sku,"url":u,"reason":results[u]["reason"]} for _,sku,_,photos,_ in records for u in photos if not results[u]["ok"]]
 (out/"image-failures.json").write_text(json.dumps(failures,indent=2)+"\n")
 report={"source_items":len(rows),"candidate_items":len(rows)-len(held),"held":held,"counts":dict(counts),"unique_image_urls_checked":len(all_urls),"api_products_read":api_count,"api_skus_matched":sum(sku in api_by_sku for _,sku,_,_,_ in records),"release_ready":False,"reason":"Independent overlay review, commercial parity and explicit release approval still required; never auto-publish a reduced catalogue."}
 (out/"report.json").write_text(json.dumps(report,indent=2)+"\n",encoding="utf-8")
 (out/"image-evidence.json").write_text(json.dumps(results,indent=2)+"\n",encoding="utf-8")
 if len(rows)>len(held): tree.write(out/"google-merchant-optimized.xml",encoding="utf-8",xml_declaration=True)
 print(json.dumps({k:v for k,v in report.items() if k!="held"}))
 if held: print("HELD:",len(held),"See report.json; do not switch production source.")
if __name__=="__main__":
 a=argparse.ArgumentParser();a.add_argument("--root",default=".");a.add_argument("--source",default="feeds/google-merchant.xml");a.add_argument("--out",default="artifacts/merchant-photo");a.add_argument("--taxonomy",required=True);a.add_argument("--overrides");a.add_argument("--workers",type=int,default=12);v=a.parse_args()
 if not 1<=v.workers<=20: a.error("workers must be 1..20")
 run(v.root,v.source,v.out,v.taxonomy,json.loads(pathlib.Path(v.overrides).read_text()) if v.overrides else {},v.workers)
