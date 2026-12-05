import json, sys
from playwright.sync_api import sync_playwright
S='http://localhost:8000/#home'; N='http://localhost:8810/'
REC="""
(()=>{window.__mark=window.__mark||'boot';let t0=performance.now();
 const q=s=>document.querySelector(s);
 const tick=()=>{const v=q('.view:not([hidden])')||q('main');const cs=v?getComputedStyle(v):null;
  const b=q('#boot');
  window.__push({m:window.__mark,t:Math.round(performance.now()-t0),y:Math.round(scrollY),
   boot:!!b&&!b.hidden&&getComputedStyle(b).display!=='none'&&!b.classList.contains('out'),
   loading:!!q('.site-loading,.vload,.ovl,.adm-loading'),
   top:!!q('#topbar.on'),
   op:cs?+(+cs.opacity).toFixed(2):1, ty:cs&&cs.transform!=='none'?cs.transform:'', path:location.pathname+location.hash});
  requestAnimationFrame(tick)};tick()})();
"""
def step(pg,label,fn,wait=2600):
    pg.evaluate(f"window.__mark={json.dumps(label)}"); fn(); pg.wait_for_timeout(wait)
def menu(pg,parent,child=None):
    if child:
        pg.locator('header .nav > li > a',has_text=parent).first.hover(); pg.wait_for_timeout(250)
        pg.locator('header .sub a',has_text=child).first.click()
    else: pg.locator('header .nav > li > a',has_text=parent).first.click()
def run(url,label):
    with sync_playwright() as p:
        b=p.chromium.launch(); ctx=b.new_context(viewport={'width':1440,'height':900}); pg=ctx.new_page(); LOG=[]; NAV=[]; pg.expose_function('__push',lambda e:LOG.append(e)); pg.on('framenavigated',lambda f:NAV.append((len(LOG),f.url)) if f==pg.main_frame else None); pg.add_init_script(REC)
        pg.goto(url); pg.wait_for_timeout(3500)
        step(pg,'to-Projects',lambda:menu(pg,'Showcase','Projects'))
        step(pg,'scroll-down-then-to-Case',lambda:(pg.evaluate("window.scrollTo(0,700)"),pg.wait_for_timeout(500),menu(pg,'Showcase','Case Studies')))
        step(pg,'to-Publications',lambda:menu(pg,'Publications'))
        step(pg,'to-Course',lambda:menu(pg,'Course'))
        step(pg,'open-course-card',lambda:pg.locator('.course-card').first.click())
        step(pg,'to-OurTeam',lambda:menu(pg,'About Us','Our Team'),3200)
        step(pg,'to-FindUs',lambda:menu(pg,'Contact','Find us'),3200)
        step(pg,'logo-home',lambda:pg.locator('header a.logo').first.click())
        b.close(); return {'log':LOG,'nav':NAV}
out={'static':run(S,'static'),'next':run(N,'next')}
json.dump(out,open('/tmp/behav.json','w'))
print({k:len(v['log']) for k,v in out.items()})
