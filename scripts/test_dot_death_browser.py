"""Owner 2026-12-04 (Garrick bounty): a unit killed by a periodic tick at the start of its own turn must show the cause
(banner and a log line «Hero: «Effect» по Target, N» before «… погибает»). Combined build, isolated synthetic save; the polygon
fight is turned into an ordinary fight with a 30 HP dummy carrying the hero's Corruption. The dummy moves first, so the hero or the imp
cannot kill it before the tick, and the tick is always lethal (2026-12-05: the test failed when a weak first tick left the kill to the imp).
The fight level is set to the hero's (2026-12-10): the polygon fight is level 20 and the hero 12, so with st.test removed every DoT tick
rolled the level-gap miss and the test failed when all five ticks missed (failed in CI on PR #95; locally 1 of 6 on main too)."""
import functools, http.server, threading
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path('.'); out=Path('test-results/dot-death'); out.mkdir(parents=True, exist_ok=True)
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=str(root/'preview')))
threading.Thread(target=srv.serve_forever,daemon=True).start()
URL='http://127.0.0.1:%d/combined.html?testspeed=256'%srv.server_port; KEY='azeroth-arms-hero-v1'
hero={'id':'dot-1','name':'Нокс','race':'human','cls':'warlock','level':12,'xpCurve':2,'hxp':{},'party':['me'],'specs':{'me':'aff','warlock':'aff'},'items':{},'gear':{},'money':0,'q':{},'zone':'elwynn','at':'goldshire','intro':{'elwynn':1},'onboarding':False,'starterKit':1,'talentsV':2,'tav':{'st':0,'coll':{}}}
HOOK="""()=>{const B=window.Battle,orig=B.createBattle;B.createBattle=function(o){const st=orig.apply(this,arguments);if(!st.test)return st;st.test=undefined;const e=st.enemies[0],h=st.heroes[0];st.encLevel=h.level;e.maxHp=e.hp=30;e.boss=true;e.ai='dummy';e.effects.push({kind:'dot',mult:50,turns:5,src:h.id,name:'Порча',icon:'☠️'});e.tm=Math.max(...st.heroes.concat(st.pets||[],st.enemies).map(u=>u.tm))+5000;return st;};}"""
try:
  with sync_playwright() as p:
    b=p.chromium.launch(); c=b.new_context(viewport={'width':412,'height':915},device_scale_factor=2); pg=c.new_page(); errs=[]
    pg.on('pageerror',lambda e: errs.append(str(e))); pg.route('https://**/*',lambda r:r.abort())
    pg.goto(URL,wait_until='load',timeout=180000)
    pg.evaluate("(d)=>{const h=d.h;h.hxp.me=Battle.xpAt(h.level);localStorage.clear();localStorage.setItem(d.k,JSON.stringify({chars:[h],cur:h.id,hardcoreTold:true,sound:false,compAll:false}))}",{'k':KEY,'h':hero})
    pg.reload(wait_until='load'); pg.locator('#pa-enter').click(); pg.locator('#sel-enter').click()
    pg.locator('#bnav [data-tab="map"]').click(); pg.locator('[data-poly]').first.click(); pg.locator('#poly-go').wait_for(timeout=20000)
    pg.evaluate(HOOK); pg.locator('#poly-go').click()
    pg.wait_for_function("()=>/погибает/.test(document.getElementById('log').textContent)",timeout=60000); pg.wait_for_timeout(200)
    pg.screenshot(path=str(out/'phone.png'))
    lines=[l.strip() for l in pg.locator('#log').inner_text().split('\n') if l.strip()]
    i=next(i for i,l in enumerate(lines) if l.endswith('погибает'))
    assert i>0 and lines[i-1]=='Нокс: «Порча» по Манекен, 30', lines
    assert not errs, errs
    print('ok: lethal tick shown before the death line:', lines[i-1])
    b.close()
finally: srv.shutdown()
