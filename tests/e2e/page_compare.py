import json, sys, time
from playwright.sync_api import sync_playwright
S='http://localhost:8000/'; N='http://localhost:8810'
PAGES=[('home','#home','/'),('about','#about','/about'),('team','#team','/team'),('case-studies','#case-studies','/case-studies'),('projects','#projects','/projects'),('publications','#publications','/publications'),('courses','#courses','/courses'),('course-detail','#course-detail/remote-sensing-foundations','/courses/remote-sensing-foundations'),('contact','#contact','/contact'),('find-us','#find-us','/find-us')]
W,H=int(sys.argv[1]) if len(sys.argv)>1 else 1440, int(sys.argv[2]) if len(sys.argv)>2 else 900
tag=sys.argv[3] if len(sys.argv)>3 else 'd'
def settle(pg, static):
    pg.wait_for_function("()=>!document.querySelector('#boot') || document.querySelector('#boot').hidden || getComputedStyle(document.querySelector('#boot')).display==='none'", timeout=15000)
    pg.wait_for_timeout(1500)
    # scroll through so scroll-triggered motion / lazy states resolve, then return to top
    h=pg.evaluate("document.documentElement.scrollHeight")
    y=0
    while y<h:
        pg.evaluate(f"window.scrollTo(0,{y})"); pg.wait_for_timeout(120); y+=H//2
        h=pg.evaluate("document.documentElement.scrollHeight")
    pg.evaluate("window.scrollTo(0,0)"); pg.wait_for_timeout(600)
def grab(pg, static):
    return pg.evaluate("""(st)=>{const v=st?document.querySelector('.view:not([hidden])'):document.querySelector('main');
      const t=e=>e?e.innerText.replace(/[ \\t]+\\n/g,'\\n').replace(/\\n{3,}/g,'\\n\\n').trim():'';
      return {view:t(v),header:t(document.querySelector('header.hdr')),footer:t(document.querySelector('footer.ftr')),title:document.title,
        h:document.documentElement.scrollHeight, imgs:[...(v||document).querySelectorAll('img')].map(i=>[i.currentSrc||i.src,i.naturalWidth]).slice(0,12)}}""", static)
out={}
with sync_playwright() as p:
    b=p.chromium.launch()
    for name,sh,nx in PAGES:
        for side,url,static in (('static',S+sh,True),('next',N+nx,False)):
            ctx=b.new_context(viewport={'width':W,'height':H}); pg=ctx.new_page()
            errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)[:200])); pg.on('console',lambda m: errs.append('console.'+m.type+': '+m.text[:160]) if m.type in('error','warning') else None)
            pg.goto(url, wait_until='load'); 
            try: settle(pg, static)
            except Exception as e: errs.append('settle: '+str(e)[:120])
            if name=='team' and static: pg.wait_for_timeout(1200)
            if name in('team','find-us') and not static: pg.wait_for_timeout(1200)
            pg.screenshot(path=f'/tmp/shots/{side}/{name}-{tag}.png', full_page=True)
            d=grab(pg,static); d['errs']=errs; out[f'{side}/{name}']=d; ctx.close()
    b.close()
json.dump(out, open(f'/tmp/cmp-{tag}.json','w'))
print('done', len(out))
