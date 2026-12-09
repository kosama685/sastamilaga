import subprocess, sys, os, re, time, shutil

WORK = r"D:\sastamilaga\sastamilaga\storefront-safe-20261208"
CHROME = r"C:\Program Files\Google\Chrome\Application\chrome.exe"

MEASURE_SCRIPT = r'''
<script>
(function(){
  window.__cls=0; window.__clsN=0;
  try{new PerformanceObserver(l=>{for(const e of l.getEntries()){if(!e.hadRecentInput)window.__cls+=e.value;window.__clsN++;}}).observe({type:'layout-shift',buffered:true});}catch(e){window.__clsErr=String(e);}
  window.__events=[];
  try{new PerformanceObserver(l=>{for(const e of l.getEntries()){window.__events.push({name:e.name,dur:Math.round(e.duration),target:e.target?e.target.tagName:''});}}).observe({type:'event',buffered:true,durationThreshold:16});}catch(e){window.__evtErr=String(e);}
  window.__lcp=null;
  try{new PerformanceObserver(l=>{const e=l.getEntries().pop();if(e)window.__lcp=Math.round(e.startTime);}).observe({type:'largest-contentful-paint',buffered:true});}catch(e){window.__lcpErr=String(e);}
  const nav=performance.getEntriesByType('navigation')[0];
  window.__ttfb=nav?Math.round(nav.responseStart):null;
  window.__loadEnd=nav?Math.round(nav.loadEventEnd):null;
  window.__clickSel=__CLICKSEL__;
  setTimeout(function(){ console.log('CLS_RESULT=' + window.__cls); }, 3000);
  setTimeout(function(){
    try{
      var el=null;
      if(window.__clickSel){ el=document.querySelector(window.__clickSel); }
      if(!el){ el=document.querySelector('button:not([disabled])'); }
      if(el){
        var t0=performance.now();
        el.click();
        console.log('CLICKED=' + (el.tagName||'') + ' ' + (el.id||'') + ' ' + (el.className||'').slice(0,40));
        requestAnimationFrame(function(){ requestAnimationFrame(function(){ var t1=performance.now(); window.__interactionMs=Math.round(t1-t0); console.log('INTERACTION_MS=' + window.__interactionMs); }); });
      } else { console.log('NO_CLICK_TARGET'); }
    }catch(e){ console.log('CLICK_ERR=' + e); }
  }, 4000);
  setTimeout(function(){
    var maxEvt = window.__events.length ? Math.max.apply(null, window.__events.map(e=>e.dur)) : 0;
    console.log('PERF_RESULT=' + JSON.stringify({
      cls:+window.__cls.toFixed(4),
      clsEntries:window.__clsN,
      lcp:window.__lcp,
      ttfb:window.__ttfb,
      loadEnd:window.__loadEnd,
      eventCount:window.__events.length,
      maxEventMs:maxEvt,
      interactionMs:window.__interactionMs,
      topEvents:window.__events.slice().sort((a,b)=>b.dur-a.dur).slice(0,6)
    }));
  }, 8000);
})();
</script>
'''

def measure(src_rel, click_sel=None):
    src = os.path.join(WORK, src_rel)
    base = os.path.basename(src_rel)
    name, ext = os.path.splitext(base)
    tmp_rel = os.path.join(os.path.dirname(src_rel), "measure-" + name + ext)
    tmp = os.path.join(WORK, tmp_rel)
    s = open(src, encoding='utf-8').read()
    script = MEASURE_SCRIPT.replace("__CLICKSEL__", repr(click_sel) if click_sel else "null")
    assert s.count("</body>") == 1, (src_rel, s.count("</body>"))
    s2 = s.replace("</body>", script + "\n</body>", 1)
    open(tmp, "w", encoding='utf-8', newline="").write(s2)
    url = "http://127.0.0.1:8765/" + tmp_rel.replace(os.sep, "/")
    cmd = [CHROME, "--headless=new", "--disable-gpu", "--no-sandbox",
           "--virtual-time-budget=60000", "--enable-logging=stderr", "--v=1", url]
    proc = subprocess.run(cmd, capture_output=True, text=True, timeout=180)
    out = proc.stderr + proc.stdout
    # parse
    cls = lcp = ttfb = loadEnd = maxEvt = None
    events = []
    interMs = None
    import json, re as _re
    mcls = _re.search(r"CLS_RESULT=([0-9.eE+-]+)", out)
    if mcls and cls is None:
        try: cls = float(mcls.group(1))
        except: pass
    m = _re.search(r"PERF_RESULT=(\{.*\})", out)
    if m:
        payload = m.group(1)
        try:
            data = json.loads(payload)
            cls = data.get("cls"); lcp = data.get("lcp"); ttfb = data.get("ttfb")
            loadEnd = data.get("loadEnd"); maxEvt = data.get("maxEventMs")
            events = data.get("topEvents", [])
            clsEntries = data.get("clsEntries")
            interMs = data.get("interactionMs")
        except Exception as e:
            print("PARSE ERR", e, payload[:300])
    else:
        print("NO PERF_RESULT FOUND")
        print(out[-500:])
    for line in out.splitlines():
        if "CLICKED=" in line or "NO_CLICK_TARGET" in line or "CLICK_ERR" in line or "INTERACTION_MS=" in line:
            print("   ", line.strip()[:140])
    # cleanup
    try: os.remove(tmp)
    except: pass
    print(f"\n=== {src_rel} ===")
    print(f"  CLS={cls} (entries={clsEntries})  LCP={lcp}ms  TTFB={ttfb}ms  loadEnd={loadEnd}ms")
    print(f"  maxEvent(INP-proxy)={maxEvt}ms  events={len(events)}  interactionMs={interMs}")
    if events:
        for e in events[:5]:
            print(f"     {e['dur']}ms  {e['name']}  target={e['target']}")
    return {"cls":cls,"lcp":lcp,"ttfb":ttfb,"loadEnd":loadEnd,"maxEvent":maxEvt,"events":events}

if __name__ == "__main__":
    src = sys.argv[1]
    click = sys.argv[2] if len(sys.argv) > 2 else None
    measure(src, click)
