#!/usr/bin/env python3
"""Read-only Deals Trend API contract inspection. No customer/order access or product mutations."""
import os,json,urllib.request,urllib.error,pathlib,urllib.parse
BASE="https://dealstrend.com/api/v1"
class NoRedirect(urllib.request.HTTPRedirectHandler):
 def redirect_request(self,*args,**kwargs): return None
def get(path,token):
 req=urllib.request.Request(BASE+path,headers={"Authorization":"Bearer "+token,"Accept":"application/json"})
 with urllib.request.build_opener(NoRedirect).open(req,timeout=30) as r:
  data=r.read(4*1024*1024+1)
  if len(data)>4*1024*1024: raise ValueError("Response too large")
  return json.loads(data)
def shape(x,depth=0):
 if depth>=5: return type(x).__name__
 if isinstance(x,dict): return {k:shape(v,depth+1) for k,v in x.items() if isinstance(k,str) and len(k)<100}
 if isinstance(x,list): return [shape(x[0],depth+1)] if x else []
 return type(x).__name__
def main():
 token=os.environ.get("DEALSTREND_APIKEY","").strip()
 if not token: raise SystemExit("Missing repository secret DEALSTREND_APIKEY")
 result={}
 for name,path in [("local_products","/products?basket=local&page=1&per_page=1"),("global_products","/products?basket=global&page=1&per_page=1"),("categories","/categories")]:
  try: result[name]={"status":200,"schema":shape(get(path,token))}
  except urllib.error.HTTPError as e: result[name]={"status":e.code}
  except Exception as e: result[name]={"error":type(e).__name__}
 out=pathlib.Path("artifacts/dealstrend-contract.json");out.parent.mkdir(parents=True,exist_ok=True);out.write_text(json.dumps(result,indent=2)+"\n")
 print(json.dumps(result))
 if any(v.get("status")!=200 for v in result.values()): raise SystemExit("API contract verification failed")
if __name__=="__main__": main()
