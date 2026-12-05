import sys, json, os, time; sys.path.insert(0,'/tmp')
from adminlogin import totp, S, BASE
STATE='/tmp/adm-state.json'
STUB="window.turnstile={render:function(el,o){setTimeout(function(){o.callback('good-token')},50);return 'w1'},reset:function(){}};if(window.onTurnstileLoad)window.onTurnstileLoad();"
def stub_turnstile(ctx):
    ctx.route('**/challenges.cloudflare.com/**', lambda r: r.fulfill(status=200,content_type='application/javascript',body=STUB))
def admin_context(browser, viewport):
    if os.path.exists(STATE):
        ctx=browser.new_context(viewport=viewport, storage_state=STATE); stub_turnstile(ctx)
        pg=ctx.new_page(); pg.goto(BASE+'/admin'); pg.wait_for_timeout(800)
        if '/admin/login' not in pg.url: pg.close(); return ctx
        ctx.close()
    ctx=browser.new_context(viewport=viewport); stub_turnstile(ctx); pg=ctx.new_page()
    pg.goto(BASE+'/admin/login'); pg.fill('input[type=email]',S['email']); pg.fill('input[type=password]',S['password'])
    pg.wait_for_function("()=>!document.querySelector('button[type=submit]').disabled",timeout=8000); pg.click('button[type=submit]')
    pg.wait_for_selector('input[autocomplete=one-time-code]',timeout=8000)
    for attempt in range(2):
        for off in (0,1,-1):
            pg.fill('input[autocomplete=one-time-code]',totp(S['totp'],off)); pg.click('button[type=submit]'); pg.wait_for_timeout(900)
            if '/admin/login' not in pg.url: break
        if '/admin/login' not in pg.url: break
        time.sleep(31)
    assert '/admin/login' not in pg.url, 'could not sign in through the UI'
    ctx.storage_state(path=STATE); pg.close(); return ctx
