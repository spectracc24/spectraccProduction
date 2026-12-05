import sys, io, json
from playwright.sync_api import sync_playwright
from PIL import Image, ImageChops
S='http://localhost:8000/'; N='http://localhost:8810'
def settle(pg):
    pg.wait_for_function("()=>!document.querySelector('#boot')||document.querySelector('#boot').hidden||getComputedStyle(document.querySelector('#boot')).display==='none'",timeout=15000); pg.wait_for_timeout(900)
    pg.add_style_tag(content='*{scroll-behavior:auto!important}')
def reveal(pg):
    h=pg.evaluate("document.documentElement.scrollHeight"); y=0
    while y<h: pg.evaluate(f"window.scrollTo(0,{y})"); pg.wait_for_timeout(80); y+=500
    pg.evaluate("window.scrollTo(0,0)"); pg.wait_for_timeout(500)
def dark(pg): pg.evaluate("document.documentElement.setAttribute('data-theme','dark')"); pg.wait_for_timeout(400)
def hover_nav(pg,t): pg.locator('header .nav > li > a',has_text=t).first.hover(); pg.wait_for_timeout(600)
SC=[ # name, static hash, next path, viewport, steps
 ('desk-dark-home','#home','/',(1440,900),[dark]),
 ('desk-dark-projects','#projects','/projects',(1440,900),[dark,reveal]),
 ('desk-dark-courses','#courses','/courses',(1440,900),[dark,reveal]),
 ('desk-dark-about','#about','/about',(1440,900),[dark]),
 ('desk-submenu','#home','/',(1440,900),[lambda pg:hover_nav(pg,'Showcase')]),
 ('desk-team-modal','#about','/about',(1440,900),[reveal,lambda pg:(pg.locator('.member').first.scroll_into_view_if_needed(),pg.locator('.member').first.click(),pg.wait_for_timeout(900))]),
 ('desk-team-node','#about','/about',(1440,900),[reveal,lambda pg:(pg.locator('.node').nth(2).scroll_into_view_if_needed(),pg.locator('.node').nth(2).click(),pg.wait_for_timeout(900))]),
 ('desk-proj-filter','#projects','/projects',(1440,900),[lambda pg:(pg.locator('.fbtn',has_text='Training').first.click(),pg.wait_for_timeout(900))]),
 ('desk-proj-search','#projects','/projects',(1440,900),[lambda pg:(pg.locator('input[type=search]').first.fill('land'),pg.wait_for_timeout(900))]),
 ('desk-course-free','#courses','/courses',(1440,900),[lambda pg:(pg.locator('.course-filter select').nth(1).select_option('free'),pg.wait_for_timeout(700))]),
 ('desk-home-stage3','#home','/',(1440,900),[lambda pg:(pg.locator('.stg').nth(2).scroll_into_view_if_needed(),pg.locator('.stg').nth(2).click(),pg.wait_for_timeout(700))]),
 ('mob-home','#home','/',(390,844),[reveal]),
 ('mob-menu','#home','/',(390,844),[lambda pg:(pg.locator('.menu-btn').click(),pg.wait_for_timeout(700))]),
 ('mob-about','#about','/about',(390,844),[reveal]),
 ('mob-projects','#projects','/projects',(390,844),[reveal]),
 ('mob-cases','#case-studies','/case-studies',(390,844),[reveal]),
 ('mob-courses','#courses','/courses',(390,844),[reveal]),
 ('mob-course-detail','#course-detail/remote-sensing-foundations','/courses/remote-sensing-foundations',(390,844),[reveal]),
 ('mob-contact','#contact','/contact',(390,844),[reveal]),
 ('mob-dark-home','#home','/',(390,844),[dark,reveal]),
]
sel=sys.argv[1:] 
res=[]
with sync_playwright() as p:
    b=p.chromium.launch()
    for name,sh,nx,vp,steps in SC:
        if sel and name not in sel: continue
        imgs={}
        for side,url in (('static',S+sh),('next',N+nx)):
            ctx=b.new_context(viewport={'width':vp[0],'height':vp[1]}, device_scale_factor=1); pg=ctx.new_page(); pg.goto(url); settle(pg)
            for s in steps: s(pg)
            full = name.startswith('mob-') and name not in ('mob-menu',)
            png=pg.screenshot(full_page=full); imgs[side]=Image.open(io.BytesIO(png)).convert('RGB'); ctx.close()
        a,c=imgs['static'],imgs['next']; h=min(a.height,c.height)
        d=ImageChops.difference(a.crop((0,0,a.width,h)),c.crop((0,0,c.width,h))).convert('L').point(lambda v:255 if v>24 else 0)
        pct=100*sum(1 for v in d.getdata() if v)/(a.width*h)
        a.save(f'/tmp/shots/st-{name}-s.png'); c.save(f'/tmp/shots/st-{name}-n.png')
        res.append((name,a.height,c.height,pct)); print(f"{name:20} static h={a.height:>5} next h={c.height:>5}  diff={pct:6.2f}%")
    b.close()
