#!/usr/bin/env python3
"""Repair the checked-in local Merchant feed, using exact SKU landing-page media.
Candidate only: never overwrite the production XML or invent product facts."""
import argparse, collections, concurrent.futures, html, io, json, pathlib, re, urllib.parse, urllib.request, xml.etree.ElementTree as ET
from PIL import Image
G="http://base.google.com/ns/1.0"
ET.register_namespace("g",G)
def tag(k): return "{"+G+"}"+k
PHOTO=re.compile(r"\.(?:jpe?g|png|webp)$",re.I)
VIDEO=re.compile(r"\.(?:mp4|webm|mov|m4v|avi|mkv)$",re.I)
HOSTS={"hhcnewapp.blr1.cdn.digitaloceanspaces.com","admin.yourmart.pk","sastamilaga.com"}
MIME={"image/jpeg":"JPEG","image/png":"PNG","image/webp":"WEBP"}
MAX_BYTES=32*1024*1024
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
  return urllib.parse.urlunsplit((u.scheme,u.netloc,urllib.parse.quote(u.path,safe="/%:@!def photo(url):'()*+,;=-._~"),urllib.parse.quote(u.query,safe="%=&?/:@!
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
def media(p,raw):
 # Schema is authoritative; gallery adds only product-specific image nodes.
 urls=values(p.get("image"))
 m=re.search(r'<div class="gallery-panel">(.*?)</div>\s*</div>',raw,re.S)
 if m:
  urls.extend(html.unescape(x) for x in re.findall(r'<img\b[^>]*\bsrc="([^"]+)"',m[1],re.I))
 return list(dict.fromkeys(normalize_url(x) for x in urls if photo(x)))
def category(p,existing,official,overrides,sku):
 override=overrides.get(sku)
 if override: return override if override in official else None
 existing=existing.strip()
 if existing in official: return existing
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
  req=urllib.request.Request(normalize_url(url),headers={"User-Agent":"Sasta-Merchant-Image-QA/1.0","Accept":"image/jpeg,image/png,image/webp"})
  with urllib.request.build_opener(NoRedirect).open(req,timeout=15) as r:
   if r.status!=200: raise ValueError("HTTP "+str(r.status))
   mime=r.headers.get_content_type()
   if mime not in MIME: raise ValueError("unsupported content type")
   data=r.read(MAX_BYTES+1)
   if len(data)>MAX_BYTES: raise ValueError("image exceeds probe size")
  with Image.open(io.BytesIO(data)) as im:
   w,h=im.size
   if im.format!=MIME[mime]: raise ValueError("decoded format differs from MIME")
   if getattr(im,"is_animated",False): raise ValueError("animated image")
   if w<500 or h<500: return {"ok":False,"reason":"undersized","width":w,"height":h}
   im.load()
   return {"ok":True,"width":w,"height":h,"format":im.format}
 except Exception as e: return {"ok":False,"reason":str(e)[:180]}
def read_taxonomy(file):
 return {x.split(" - ",1)[1].strip() for x in pathlib.Path(file).read_text(encoding="utf-8-sig").splitlines() if re.match(r"^\d+ - ",x)}
def run(root,source,out,taxonomy,overrides,workers):
 root=pathlib.Path(root);out=pathlib.Path(out);out.mkdir(parents=True,exist_ok=True)
 tree=ET.parse(source);channel=tree.getroot().find("channel")
 if channel is None: raise ValueError("RSS channel missing")
 rows=channel.findall("item")
 if not rows: raise ValueError("empty source")
 official=read_taxonomy(taxonomy)
 if len(official)<1000: raise ValueError("official taxonomy missing/incomplete")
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
   photos=media(p,raw)
   # Existing feed media belongs to this exact SKU; validate rather than discard.
   photos=list(dict.fromkeys(photos+[normalize_url(x) for x in [old]+[n.text for n in item.findall(tag("additional_image_link"))] if photo(x)]))
   if not photos: raise ValueError("no exact-SKU photo")
   cat=category(p,item.findtext(tag("google_product_category"),""),official,overrides,sku)
   records.append((item,sku,old,photos,cat))
   all_urls.update(photos)
  except (ValueError,OSError) as e:
   held.append({"id":sku,"link":link,"reason":str(e)})
 # Cache per URL for this run only, so stale dimensions/404s never pass next time.
 with concurrent.futures.ThreadPoolExecutor(max_workers=workers) as pool:
  results=dict(zip(sorted(all_urls),pool.map(probe,sorted(all_urls))))
 for item,sku,old,photos,cat in records:
  good=[u for u in photos if results[u]["ok"]]
  if not good or not cat:
   held.append({"id":sku,"link":item.findtext(tag("link"),""),"title":item.findtext(tag("title"),""),"product_type":item.findtext(tag("product_type"),""),"verified_photos":good,"reason":"no_verified_500px_photo" if not good else "taxonomy_review_required","failed_images":[{"url":u,**results[u]} for u in photos if not results[u]["ok"]]})
   continue
  for k in ("image_link","additional_image_link","google_product_category"):
   for n in item.findall(tag(k)): item.remove(n)
  ET.SubElement(item,tag("image_link")).text=good[0]
  for url in good[1:11]: ET.SubElement(item,tag("additional_image_link")).text=url
  ET.SubElement(item,tag("google_product_category")).text=cat
  counts["main_changed"]+=old!=good[0];counts["video_main_repaired"]+=is_video(old);counts["additional_images"]+=len(good[1:11]);counts["categorized"]+=1
 rejected={x["id"] for x in held}
 for item in rows:
  if item.findtext(tag("id")) in rejected: channel.remove(item)
 for item in channel.findall("item"):
  imgs=[item.findtext(tag("image_link"))]+[x.text for x in item.findall(tag("additional_image_link"))]
  assert len(imgs)<=11 and len(set(imgs))==len(imgs) and all(results.get(u,{}).get("ok") for u in imgs)
  assert item.findtext(tag("google_product_category")) in official
 report={"source_items":len(rows),"candidate_items":len(rows)-len(held),"held":held,"counts":dict(counts),"unique_image_urls_checked":len(all_urls),"release_ready":False,"reason":"Independent overlay review, commercial parity and explicit release approval still required; never auto-publish a reduced catalogue."}
 (out/"report.json").write_text(json.dumps(report,indent=2)+"\n")
 (out/"image-evidence.json").write_text(json.dumps(results,indent=2)+"\n")
 if len(rows)>len(held): tree.write(out/"google-merchant-optimized.xml",encoding="utf-8",xml_declaration=True)
 print(json.dumps({k:v for k,v in report.items() if k!="held"}))
 if held: print("HELD:",len(held),"See report.json; do not switch production source.")
if __name__=="__main__":
 a=argparse.ArgumentParser();a.add_argument("--root",default=".");a.add_argument("--source",default="feeds/google-merchant.xml");a.add_argument("--out",default="artifacts/merchant-photo");a.add_argument("--taxonomy",required=True);a.add_argument("--overrides");a.add_argument("--workers",type=int,default=12);v=a.parse_args()
 if not 1<=v.workers<=20: a.error("workers must be 1..20")
 run(v.root,v.source,v.out,v.taxonomy,json.loads(pathlib.Path(v.overrides).read_text()) if v.overrides else {},v.workers)
()*+,;-._~"),""))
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
def media(p,raw):
 # Schema is authoritative; gallery adds only product-specific image nodes.
 urls=values(p.get("image"))
 m=re.search(r'<div class="gallery-panel">(.*?)</div>\s*</div>',raw,re.S)
 if m:
  urls.extend(html.unescape(x) for x in re.findall(r'<img\b[^>]*\bsrc="([^"]+)"',m[1],re.I))
 return list(dict.fromkeys(x for x in urls if photo(x)))
def category(p,existing,official,overrides,sku):
 override=overrides.get(sku)
 if override: return override if override in official else None
 existing=existing.strip()
 if existing in official: return existing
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
  req=urllib.request.Request(url,headers={"User-Agent":"Sasta-Merchant-Image-QA/1.0","Accept":"image/jpeg,image/png,image/webp"})
  with urllib.request.build_opener(NoRedirect).open(req,timeout=15) as r:
   if r.status!=200: raise ValueError("HTTP "+str(r.status))
   mime=r.headers.get_content_type()
   if mime not in MIME: raise ValueError("unsupported content type")
   data=r.read(MAX_BYTES+1)
   if len(data)>MAX_BYTES: raise ValueError("image exceeds probe size")
  with Image.open(io.BytesIO(data)) as im:
   w,h=im.size
   if im.format!=MIME[mime]: raise ValueError("decoded format differs from MIME")
   if getattr(im,"is_animated",False): raise ValueError("animated image")
   if w<500 or h<500: return {"ok":False,"reason":"undersized","width":w,"height":h}
   im.load()
   return {"ok":True,"width":w,"height":h,"format":im.format}
 except Exception as e: return {"ok":False,"reason":str(e)[:180]}
def read_taxonomy(file):
 return {x.split(" - ",1)[1].strip() for x in pathlib.Path(file).read_text(encoding="utf-8-sig").splitlines() if re.match(r"^\d+ - ",x)}
def run(root,source,out,taxonomy,overrides,workers):
 root=pathlib.Path(root);out=pathlib.Path(out);out.mkdir(parents=True,exist_ok=True)
 tree=ET.parse(source);channel=tree.getroot().find("channel")
 if channel is None: raise ValueError("RSS channel missing")
 rows=channel.findall("item")
 if not rows: raise ValueError("empty source")
 official=read_taxonomy(taxonomy)
 if len(official)<1000: raise ValueError("official taxonomy missing/incomplete")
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
   photos=media(p,raw)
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
  if not good or not cat:
   held.append({"id":sku,"reason":"no_verified_500px_photo" if not good else "taxonomy_review_required","failed_images":[{"url":u,**results[u]} for u in photos if not results[u]["ok"]]})
   continue
  for k in ("image_link","additional_image_link","google_product_category"):
   for n in item.findall(tag(k)): item.remove(n)
  ET.SubElement(item,tag("image_link")).text=good[0]
  for url in good[1:11]: ET.SubElement(item,tag("additional_image_link")).text=url
  ET.SubElement(item,tag("google_product_category")).text=cat
  counts["main_changed"]+=old!=good[0];counts["video_main_repaired"]+=is_video(old);counts["additional_images"]+=len(good[1:11]);counts["categorized"]+=1
 rejected={x["id"] for x in held}
 for item in rows:
  if item.findtext(tag("id")) in rejected: channel.remove(item)
 for item in channel.findall("item"):
  imgs=[item.findtext(tag("image_link"))]+[x.text for x in item.findall(tag("additional_image_link"))]
  assert len(imgs)<=11 and len(set(imgs))==len(imgs) and all(results.get(u,{}).get("ok") for u in imgs)
  assert item.findtext(tag("google_product_category")) in official
 report={"source_items":len(rows),"candidate_items":len(rows)-len(held),"held":held,"counts":dict(counts),"unique_image_urls_checked":len(all_urls),"release_ready":False,"reason":"Independent overlay review, commercial parity and explicit release approval still required; never auto-publish a reduced catalogue."}
 (out/"report.json").write_text(json.dumps(report,indent=2)+"\n")
 (out/"image-evidence.json").write_text(json.dumps(results,indent=2)+"\n")
 if len(rows)>len(held): tree.write(out/"google-merchant-optimized.xml",encoding="utf-8",xml_declaration=True)
 print(json.dumps({k:v for k,v in report.items() if k!="held"}))
 if held: print("HELD:",len(held),"See report.json; do not switch production source.")
if __name__=="__main__":
 a=argparse.ArgumentParser();a.add_argument("--root",default=".");a.add_argument("--source",default="feeds/google-merchant.xml");a.add_argument("--out",default="artifacts/merchant-photo");a.add_argument("--taxonomy",required=True);a.add_argument("--overrides");a.add_argument("--workers",type=int,default=12);v=a.parse_args()
 if not 1<=v.workers<=20: a.error("workers must be 1..20")
 run(v.root,v.source,v.out,v.taxonomy,json.loads(pathlib.Path(v.overrides).read_text()) if v.overrides else {},v.workers)
