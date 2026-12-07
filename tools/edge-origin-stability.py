#!/usr/bin/env python3
"""Read-only edge/origin diagnostic. No cookies, checkout, API mutations, or TLS bypass."""
import json, os, pathlib, subprocess, tempfile, time
from datetime import datetime, timezone

BASE = "https://sastamilaga.com"
UA = "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)"
BROWSER = "Mozilla/5.0 (compatible; SastaMilaga-AvailabilityMonitor/1.0)"
IPS = ["185.199.108.153", "185.199.109.153", "185.199.110.153", "185.199.111.153"]
out = []
def probe(path, ua, ip=None):
    with tempfile.TemporaryDirectory() as d:
        headers = pathlib.Path(d)/"headers"
        body = pathlib.Path(d)/"body"
        cmd = ["curl", "--silent", "--show-error", "--connect-timeout", "5", "--max-time", "12",
               "--user-agent", ua, "--dump-header", str(headers), "--output", str(body),
               "--write-out", "%{http_code} %{time_total} %{ssl_verify_result} %{remote_ip}"]
        if ip:
            cmd += ["--resolve", "sastamilaga.com:443:"+ip]
        result = subprocess.run(cmd+[BASE+path], capture_output=True, text=True, timeout=16)
        parts = result.stdout.split()
        status = int(parts[0]) if parts and parts[0].isdigit() else 0
        h = {}
        if headers.exists():
            for line in headers.read_text(errors="replace").splitlines():
                if ":" in line:
                    k,v = line.split(":",1)
                    h[k.lower()] = v.strip()
        content = body.read_bytes()[:1500000].decode("utf8", errors="replace") if body.exists() else ""
        if path == "/robots.txt":
            content_ok = "user-agent:" in content.lower()
        elif path == "/sitemap_index.xml":
            content_ok = "<sitemapindex" in content
        else:
            content_ok = "<html" in content.lower() and "just a moment..." not in content.lower()
        row = {"utc":datetime.now(timezone.utc).isoformat(), "path":path, "via":"direct-origin" if ip else "public-edge",
               "ip":ip, "agent":"googlebot-style" if ua == UA else "normal", "status":status,
               "seconds":float(parts[1]) if len(parts)>1 else None, "tls_verify":parts[2] if len(parts)>2 else None,
               "remote_ip":parts[3] if len(parts)>3 else None, "cf_ray":h.get("cf-ray"), "cache":h.get("cf-cache-status"),
               "server":h.get("server"), "github_request_id":h.get("x-github-request-id"),
               "pass":status==200 and result.returncode==0 and content_ok, "curl_exit":result.returncode,
               "error":result.stderr.strip()[:200]}
        out.append(row)
        print(json.dumps(row), flush=True)

repeat = 20 if os.environ.get("GITHUB_EVENT_NAME") in ("push","workflow_dispatch") else 2
for i in range(repeat):
    probe("/",UA)
    if i+1<repeat: time.sleep(2)
for p in ["/","/shop/","/robots.txt","/sitemap_index.xml","/search/"]:
    probe(p,BROWSER)
for ip in IPS:
    probe("/",BROWSER,ip)
summary={"created_utc":datetime.now(timezone.utc).isoformat(),"scope":"sampled availability, not authenticated Googlebot or continuous uptime",
         "checks":out,"edge_failures":sum(not r["pass"] for r in out if r["via"]=="public-edge"),
         "origin_failures":sum(not r["pass"] for r in out if r["via"]=="direct-origin")}
pathlib.Path("artifacts").mkdir(exist_ok=True)
pathlib.Path("artifacts/edge-origin-stability.json").write_text(json.dumps(summary,indent=2))
print(json.dumps({k:v for k,v in summary.items() if k!="checks"}))
if summary["edge_failures"] or summary["origin_failures"]: raise SystemExit(1)
