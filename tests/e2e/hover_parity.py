import json
from playwright.sync_api import sync_playwright
S='http://localhost:8000/'; N='http://localhost:8810'
PAGES=[('home','#home','/',['.hero .btn-p','.hero .btn-o','.stg','.pillar','.card','.tile']),('projects','#projects','/projects',['.item.is-click','.fbtn','.tag']),('courses','#courses','/courses',['.course-card','.course-card .course-open']),('about','#about','/about',['.member','.fbtn','.node','.card']),('contact','#contact','/contact',['.find-card','.ct-b1','.ct-b2','.crow .icon-btn']),('case-studies','#case-studies','/case-studies',['.item .it-link','.item']),('home-nav','#home','/',['header .nav > li > a','header .logo','header .icon-btn','footer a'])]
PROPS=['transform','boxShadow','borderColor','backgroundColor','color','opacity','filter']
JS="""(sel)=>{const e=[...document.querySelectorAll(sel)].find(x=>x.offsetParent!==null&&x.getBoundingClientRect().width>0);
 if(!e) return null; e.scrollIntoView({block:'center'}); const r=e.getBoundingClientRect(); const cs=getComputedStyle(e);
 return {x:r.x+r.width/2,y:r.y+r.height/2,props:Object.fromEntries(%s.map(p=>[p,cs[p]])),trans:cs.transitionProperty+' '+cs.transitionDuration}}""" % PROPS
with sync_playwright() as p:
    b=p.chromium.launch(); res={}
    for name,sh,nx,sels in PAGES:
        for side,url in (('static',S+sh),('next',N+nx)):
            pg=b.new_context(viewport={'width':1440,'height':900}).new_page(); pg.goto(url); pg.wait_for_timeout(2600)
            pg.add_style_tag(content='*{scroll-behavior:auto!important}')
            for sel in sels:
                a=pg.evaluate(JS,sel)
                if not a: res.setdefault(f'{name}|{sel}',{})[side]=None; continue
                pg.mouse.move(2,2); pg.wait_for_timeout(100); a=pg.evaluate(JS,sel)
                pg.mouse.move(a['x'],a['y']); pg.wait_for_timeout(700)
                after=pg.evaluate(JS.replace("e.scrollIntoView({block:'center'});",""),sel)
                res.setdefault(f'{name}|{sel}',{})[side]={'before':a['props'],'after':after['props'] if after else None,'trans':a['trans']}
            pg.context.close()
    b.close()
bad=0
for k,v in res.items():
    s,n=v.get('static'),v.get('next')
    if s is None or n is None: print(f"{k:42} missing: static={'ok' if s else 'NONE'} next={'ok' if n else 'NONE'}"); continue
    ds={p:(s['before'][p],s['after'][p]) for p in PROPS if s['before'][p]!=s['after'][p]}
    dn={p:(n['before'][p],n['after'][p]) for p in PROPS if n['before'][p]!=n['after'][p]}
    same=(s['after']==n['after'])   # compare the hovered state itself (the resting state of an element can differ by a few ms of its fade-in)
    if not same:
        bad+=1; print(f"\n{k}\n   static hover changes: { {p:v[1][:48] for p,v in ds.items()} }  transition[{s['trans']}]\n   next   hover changes: { {p:v[1][:48] for p,v in dn.items()} }  transition[{n['trans']}]")
print('\nelements whose hover differs:',bad,'of',len(res))
