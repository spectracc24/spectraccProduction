import sys; sys.path.insert(0,'/tmp')
from uilogin import *
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(); ctx=admin_context(b,{'width':1366,'height':680}); pg=ctx.new_page()
    pg.goto(BASE+'/admin/projects/new'); pg.wait_for_timeout(1200)
    # 1) sticky action bar while scrolled in the middle of a long form
    pg.evaluate("window.scrollTo(0,300)"); pg.wait_for_timeout(300)
    box=pg.get_by_role('button',name='Publish').first.bounding_box()
    print(f"scrolled to y=300 of a 1639px form: 'Publish' button y={box['y']:.0f}..{box['y']+box['height']:.0f} (viewport 680) -> sticky and in view: {box['y']>=0 and box['y']+box['height']<=680}")
    # 2) save with a missing title from the bottom: the page should scroll to the problem field by itself
    pg.evaluate("window.scrollTo(0,document.documentElement.scrollHeight)"); pg.wait_for_timeout(300)
    y_before=pg.evaluate('Math.round(scrollY)'); pg.get_by_role('button',name='Publish').first.click(); pg.wait_for_timeout(1800)
    y_after=pg.evaluate('Math.round(scrollY)'); err=pg.locator('.adm-f .adm-err').first; eb=err.bounding_box() if err.count() else None
    print(f"clicked Publish with an empty title: scrollY {y_before} -> {y_after}; first field error text: {err.inner_text()[:50] if err.count() else None!r}; error box y={eb['y']:.0f} -> visible in viewport: {bool(eb) and 0<=eb['y']<=680}")
    pg.screenshot(path='/tmp/shots/admin-after-error.png')
    # 3) sidebar on a short screen
    sb=pg.evaluate("(()=>{const s=document.querySelector('.adm-sidebar');return s?{ch:s.clientHeight,sh:s.scrollHeight,oy:getComputedStyle(s).overflowY}:null})()")
    print('sidebar on 680px-high screen:',sb)
    b.close()
