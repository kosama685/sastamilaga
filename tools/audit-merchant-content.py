#!/usr/bin/env python3
"""Read-only Merchant content inventory. Never equate numeric SMCS IDs with HHC SKUs."""
import argparse, collections, json, pathlib, re, xml.etree.ElementTree as ET
G="{http://base.google.com/ns/1.0}"
GROUPS={
"policy":"2921 25713 25932 41373 8346 25100 35035 35036 35037 64416 40766",
"health":"1147 1148 1149 1150 20030 28732 35343 37193 37196 37198 38864 62170 67584 7783 26568",
"broken":"60888 61526 61528 61530 63853 63855 63857",
"overlay":"1844 11088 11333 11484 11520 12145 13219 14045 14071 14997 18591 21473 22113 25121 32067 35483 38820 59017 63091",
"small":"768 866 891 8484 13476 14540 22055 29052 29630 39367"}
PROMO=re.compile(r"\b(?:new style|new design(?:er)?|branded|free shipping|wholesale|cheap|on sale|for sale|designed for\b.*?\broutine)\b",re.I)
HEALTH=re.compile(r"\b(?:cures?|treats?|insulin stimulation|sugar control|vasodilation|prevents hair loss|alopecia|arthritis|asthma|diabetes|anti-inflammatory|blood pressure|immunity|migraine relief)\b",re.I)
POLICY=re.compile(r"\b(?:spy camera|hidden camera|cigarette accessories|gel blaster|digital e-?book)\b",re.I)
def audit(source):
 rows=ET.parse(source).getroot().findall("./channel/item")
 if not rows: raise ValueError("Empty feed")
 seen=set();titles=collections.defaultdict(list);issues=[];counts=collections.Counter()
 for row in rows:
  get=lambda k:row.findtext(G+k,"")
  sku,title,desc,link=map(get,("id","title","description","link"))
  if not sku or sku in seen: raise ValueError("Duplicate or missing SKU")
  seen.add(sku);titles[title.casefold().strip()].append(sku)
  reasons=[]
  if len(title)>70: reasons.append("title_over_70")
  if re.search(r"(?:\.{3}|…)\s*$",title): reasons.append("title_truncated")
  if not title.strip(): reasons.append("title_missing")
  if PROMO.search(title) or re.search(r"FOR (?:KIDS AND BABY|BABY AND KIDS)\s*$",title,re.I): reasons.append("title_promotional")
  if PROMO.search(desc) or re.search(r"\bsale\b",desc,re.I): reasons.append("description_promotional")
  if HEALTH.search(title+" "+desc): reasons.append("health_claim_review")
  if POLICY.search(title+" "+desc): reasons.append("policy_review")
  if not get("google_product_category"): reasons.append("taxonomy_missing")
  if reasons:
   counts.update(reasons);issues.append({"id":sku,"link":link,"title":title,"reasons":reasons})
 duplicates=[ids for ids in titles.values() if len(ids)>1]
 matches={k:{"exact_ids_present":sorted(set(v.split())&seen),"missing_ids":sorted(set(v.split())-seen)} for k,v in GROUPS.items()}
 return {"source_items":len(rows),"counts":dict(counts),"issues":issues,"duplicate_title_groups":duplicates,"reported_id_reconciliation":matches,"release_ready":False,"notes":"Text patterns flag review only; not policy determinations. Exact numeric matches alone do not establish cross-catalog identity. Overlay and variant parity need visual or supplier evidence."}
if __name__=="__main__":
 a=argparse.ArgumentParser();a.add_argument("--source",default="feeds/google-merchant.xml");a.add_argument("--out",default="artifacts/merchant-content-audit.json");v=a.parse_args()
 r=audit(v.source);p=pathlib.Path(v.out);p.parent.mkdir(parents=True,exist_ok=True);p.write_text(json.dumps(r,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
 print(json.dumps({"source_items":r["source_items"],"counts":r["counts"],"duplicate_groups":len(r["duplicate_title_groups"]),"reported_id_reconciliation":r["reported_id_reconciliation"]}))
