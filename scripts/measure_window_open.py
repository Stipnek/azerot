"""What the first opening of the vendor, the auction, the party and the bag costs (owner 2026-12-26: a smooth interface).
python3 scripts/measure_window_open.py [folder with combined.html, default preview] [--n 2] [--rate 4]
Every opening is on a fresh page of the same made-up save, the processor slowed from the entry on; prints for each window [longest piece of work, script time], ms.
Two builds by turns, only on a free machine."""
import argparse,functools,http.server,json,threading
from pathlib import Path
from playwright.sync_api import sync_playwright
a=argparse.ArgumentParser();a.add_argument('folder', nargs='?', default='preview'); a.add_argument('--n', type=int, default=2); a.add_argument('--rate', type=int, default=4); A = a.parse_args()
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=str(Path(A.folder).resolve())));threading.Thread(target=srv.serve_forever,daemon=True).start()
URL=f'http://127.0.0.1:{srv.server_port}/combined.html?ambush=0'
HERO={'id':'m-1','name':'Аэлин','race':'human','cls':'warrior','level':21,'xpCurve':2,'hxp':{},'party':['me','priest'],'specs':{'me':'arms'},'talentsV':2,'items':{'1455':1,'3192':1,'2954':1,'858':7,'2589':30,'159':12,'2175':1,'4540':9},'gear':{'mainhand':3192},'money':128640,'q':{},'zone':'elwynn','at':'ew_stormwind','explored':{'ew_stormwind':1,'goldshire':1},'intro':{'elwynn':1,'westfall':1,'dunmorogh':1},'starterKit':1,'starterMeals':1,'onboarding':False,'tav':{'st':45,'coll':{}}}
STEPS={'vendor':['#az-services-toggle',('#az-services-menu .az-svc-action','Торговец')],'auction':['#az-services-toggle',('#az-services-menu .az-svc-action','Аукцион')],'party':['#bnav [data-tab="party"]'],'bag':['#bnav [data-tab="hero"]',('#w-hero .ui-tab','Экипировка')]}
res={k:[] for k in STEPS}
with sync_playwright() as p:
    b=p.chromium.launch();ctx=b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True);pg=ctx.new_page();pg.set_default_timeout(15000);pg.route('https://**/*',lambda r:r.abort())
    pg.goto(URL,wait_until='load');pg.wait_for_function('!!window.Battle')
    SEED="h=>{h.party.forEach(k=>h.hxp[k]=Battle.xpAt(h.level));localStorage.clear();localStorage.setItem('azeroth-arms-hero-v1',JSON.stringify({chars:[h],cur:'m-1',sound:false,compAll:true,hardcoreTold:true,allQ:true}))}"
    for i in range(A.n):
        for name,steps in STEPS.items():
            pg.evaluate(SEED,HERO);pg.reload(wait_until='load');pg.locator('#pa-enter').click();pg.locator('#sel-enter').click();pg.locator('#bnav [data-tab="map"]').click();pg.wait_for_timeout(500)
            loc=[pg.locator(s) if isinstance(s,str) else pg.locator(s[0],has_text=s[1]) for s in steps]
            c = ctx.new_cdp_session(pg); c.send('Emulation.setCPUThrottlingRate', {'rate': A.rate}); pg.wait_for_timeout(200)
            for l in loc[:-1]:
                l.first.click(); pg.wait_for_timeout(700)  # the menu is open for this long before the choice
            r=pg.evaluate("""()=>new Promise(d=>{window.__L=[];new PerformanceObserver(l=>l.getEntries().forEach(e=>__L.push(Math.round(e.duration)))).observe({entryTypes:['longtask']});d()})""")
            c.send('Performance.enable');m=lambda:{x['name']:x['value'] for x in c.send('Performance.getMetrics')['metrics']};m0=m();loc[-1].first.click();pg.wait_for_timeout(700);m1=m()
            res[name].append((max(pg.evaluate('()=>__L') or [0]),round(1000*(m1['ScriptDuration']-m0['ScriptDuration']))))
            c.detach()
    b.close()
print(json.dumps(res))
