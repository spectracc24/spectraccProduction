from playwright.sync_api import sync_playwright
N='http://localhost:8810'
with sync_playwright() as p:
    b=p.chromium.launch()
    for rate in (1,4,8):
        stuck_total=0; runs=4
        for _ in range(runs):
            ctx=b.new_context(viewport={'width':1440,'height':900}); pg=ctx.new_page()
            cdp=ctx.new_cdp_session(pg); cdp.send('Emulation.setCPUThrottlingRate',{'rate':rate})
            pg.goto(N+'/projects'); pg.wait_for_timeout(6000)
            stuck=pg.evaluate("[...document.querySelectorAll('.imgw.is-loading')].filter(e=>e.querySelector('img')&&e.querySelector('img').complete&&e.querySelector('img').naturalWidth>0).length")
            stuck_total+=stuck; ctx.close()
        print(f"CPU throttle x{rate}: images that finished loading but are stuck in the shimmer state: {stuck_total} (over {runs} page loads)")
    b.close()
