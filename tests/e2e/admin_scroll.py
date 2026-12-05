import sys; sys.path.insert(0,'/tmp')
from uilogin import *
from playwright.sync_api import sync_playwright
PAGES=['/admin','/admin/projects/new','/admin/case-studies' if False else '/admin/cases/new','/admin/publications/new','/admin/team/new','/admin/courses/new','/admin/settings']
VPS=[(1366,680),(1280,600),(1024,700),(390,844)]
with sync_playwright() as p:
    b=p.chromium.launch(); bad=0
    for (w,h) in VPS:
        ctx=admin_context(b,{'width':w,'height':h}); 
        for path in PAGES:
            pg=ctx.new_page(); pg.goto(BASE+path); pg.wait_for_timeout(1200)
            info=pg.evaluate("""()=>({cls:document.documentElement.className,ovY:getComputedStyle(document.documentElement).overflowY,H:document.documentElement.scrollHeight,vh:innerHeight})""")
            pg.mouse.move(w/2,h/2); pg.mouse.wheel(0,200); pg.wait_for_timeout(250); y1=pg.evaluate('scrollY')
            pg.evaluate("window.scrollTo(0,document.documentElement.scrollHeight)"); pg.wait_for_timeout(350)
            y2=pg.evaluate('Math.round(scrollY)'); maxy=info['H']-info['vh']
            # primary action reachable and not covered?
            act=pg.locator('.adm-actions button').last; box=act.bounding_box() if act.count() else None
            reachable = (box is None) or (0<=box['y'] and box['y']+box['height']<=h)
            scrolls = info['H']<=info['vh'] or (y1>0 and y2>=maxy-2)
            ok = (info['ovY']!='hidden') and scrolls and reachable and 'booting' not in info['cls']
            bad+= (not ok)
            print(f"{w}x{h} {path:26} docH={info['H']:>5} wheel->{int(y1):>4} bottom->{y2:>5}/{maxy:>5} actions-bar-in-view={reachable} html.class='{info['cls']}' overflowY={info['ovY']}  {'OK' if ok else '<<< PROBLEM'}")
            pg.close()
        ctx.close()
    b.close(); print('\nproblems:',bad)
