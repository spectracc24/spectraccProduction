from playwright.sync_api import sync_playwright
N='http://localhost:8810'
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_context(viewport={'width':1440,'height':900}).new_page(); n=[0]; pg.on('load',lambda *_: n.__setitem__(0,n[0]+1))
    pg.goto(N+'/'); pg.wait_for_timeout(2500)
    for t,c in (('Showcase','Projects'),('Showcase','Case Studies'),('Publications',None),('Course',None),('About Us','Our Team'),('Contact','Find us'),('Home',None)):
        if c: pg.locator('header .nav > li > a',has_text=t).first.hover(); pg.wait_for_timeout(200); pg.locator('header .sub a',has_text=c).first.click()
        else: pg.locator('header .nav > li > a',has_text=t).first.click()
        pg.wait_for_timeout(1000)
    pg.locator('header a.logo').first.click(); pg.wait_for_timeout(900)
    print('full page loads during 9 navigations (logo included):', n[0], '(1 = only the first visit; the page never reloaded)')
    b.close()
