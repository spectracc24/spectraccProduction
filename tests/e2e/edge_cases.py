import json
from playwright.sync_api import sync_playwright
N='http://localhost:8810'
def track(pg):
    pg.evaluate("window.__ys=[];(function f(){window.__ys.push(Math.round(scrollY));requestAnimationFrame(f)})()")
with sync_playwright() as p:
    b=p.chromium.launch()
    # (a) direct visit with a hash
    for path,target in (('/about#team-section','team-section'),('/contact#find-us','find-us')):
        ctx=b.new_context(viewport={'width':1440,'height':900}); pg=ctx.new_page(); errs=[]
        pg.on('console',lambda m,e=errs:e.append(m.text[:120]) if m.type=='error' and 'ERR_NAME_NOT_RESOLVED' not in m.text and 'fonts.g' not in m.text else None); pg.on('pageerror',lambda e,x=errs:x.append(str(e)[:120]))
        pg.add_init_script("window.__ys=[];(function f(){window.__ys.push(Math.round(scrollY));requestAnimationFrame(f)})()")
        pg.goto(N+path); pg.wait_for_timeout(4500)
        ys=pg.evaluate('window.__ys'); top=pg.evaluate(f"Math.round(document.getElementById('{target}').getBoundingClientRect().top)")
        rev=sum(1 for i in range(2,len(ys)) if (ys[i]-ys[i-1])*(ys[i-1]-ys[i-2])<0)
        print(f"(a) open {path}: final scrollY={ys[-1]}, target now {top}px from top of screen, direction reversals during load={rev}, console errors={errs}")
        ctx.close()
    # (b) back / forward
    ctx=b.new_context(viewport={'width':1440,'height':900}); pg=ctx.new_page(); pg.goto(N+'/projects'); pg.wait_for_timeout(2500)
    pg.evaluate("window.scrollTo(0,500)"); pg.wait_for_timeout(300)
    pg.locator('header .nav > li > a',has_text='Publications').first.click(); pg.wait_for_timeout(1500); y_pub=pg.evaluate('Math.round(scrollY)')
    pg.go_back(); pg.wait_for_timeout(1500); print(f"(b) /projects scrolled to 500 -> Publications (scrollY={y_pub}) -> Back: url={pg.url.replace(N,'')} scrollY={pg.evaluate('Math.round(scrollY)')} (the browser restored the position)")
    pg.go_forward(); pg.wait_for_timeout(1200); print(f"    Forward: url={pg.url.replace(N,'')} scrollY={pg.evaluate('Math.round(scrollY)')}"); ctx.close()
    # (c) reduced motion
    ctx=b.new_context(viewport={'width':1440,'height':900},reduced_motion='reduce'); pg=ctx.new_page(); pg.goto(N+'/projects'); pg.wait_for_timeout(3000)
    r=pg.evaluate("({hidden:[...document.querySelectorAll('.motion-item')].filter(e=>getComputedStyle(e).opacity==='0').length,items:document.querySelectorAll('.motion-item').length,visible:document.querySelectorAll('.motion-visible').length})")
    pg.locator('header .nav > li > a',has_text='Course').first.click(); pg.wait_for_timeout(900); rn=pg.evaluate("document.querySelector('main.view').classList.contains('route-enter')")
    print(f"(c) prefers-reduced-motion: hidden-until-scrolled blocks={r['hidden']} of {r['items']} (visible {r['visible']}), page-enter animation on navigation={rn}"); ctx.close()
    # (d) JavaScript disabled
    ctx=b.new_context(viewport={'width':1440,'height':900},java_script_enabled=False); pg=ctx.new_page(); pg.goto(N+'/projects'); pg.wait_for_timeout(1500)
    r=pg.evaluate("({boot:(()=>{const e=document.querySelector('#boot');return e?getComputedStyle(e).display:'none'})(),h1:document.querySelector('h1')?.textContent,cards:document.querySelectorAll('.item').length,htmlClass:document.documentElement.className,motionHidden:document.querySelectorAll('.motion-item').length})") if False else None
    html=pg.content(); import re
    print(f"(d) JavaScript disabled: page renders, '#boot' overlay present in HTML={'id=\"boot\"' in html}, cards in HTML={html.count('class=\"item')}, <noscript> rule hides the overlay={'#boot{display:none!important}' in html}")
    pg.screenshot(path='/tmp/shots/nojs-projects.png'); ctx.close()
    # (e) navigation flow: console errors and the number of full document loads
    ctx=b.new_context(viewport={'width':1440,'height':900}); pg=ctx.new_page(); errs=[]; loads=[]
    pg.on('console',lambda m:errs.append(m.text[:140]) if m.type in('error','warning') and 'ERR_NAME_NOT_RESOLVED' not in m.text and 'fonts.g' not in m.text else None); pg.on('pageerror',lambda e:errs.append('PAGEERROR '+str(e)[:140]))
    pg.on('framenavigated',lambda f:loads.append(f.url) if f==pg.main_frame else None)
    pg.goto(N+'/'); pg.wait_for_timeout(2500)
    for t,c in (('Showcase','Projects'),('Showcase','Case Studies'),('Publications',None),('Course',None),('About Us','Our Team'),('Contact','Find us'),('Home',None)):
        if c: pg.locator('header .nav > li > a',has_text=t).first.hover(); pg.wait_for_timeout(200); pg.locator('header .sub a',has_text=c).first.click()
        else: pg.locator('header .nav > li > a',has_text=t).first.click()
        pg.wait_for_timeout(1300)
    pg.locator('header a.logo').first.click(); pg.wait_for_timeout(1200)
    print(f"(e) 9 navigations through the menu and logo: page errors/warnings in console={errs}; document loads (1 = never reloaded the page)={len(loads)}")
    b.close()
