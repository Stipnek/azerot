"""Owner 2026-12-03: in the talent window an inactive tree has «Активировать» in place of «Сбросить очки» (the active tree keeps «Сбросить очки»).
It starts the usual 2 s spec switch cast; the cast bar shows inside the modal window; after the cast the spec is saved and the window redraws.
Combined build, Chromium, isolated synthetic save."""
import os
os.makedirs("test-results/talent-activate", exist_ok=True)
import json, functools, http.server, threading
from playwright.sync_api import sync_playwright
OUT='test-results/talent-activate/'; KEY='azeroth-arms-hero-v1'
class Q(http.server.SimpleHTTPRequestHandler):
  def log_message(self,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory='preview'))
threading.Thread(target=srv.serve_forever,daemon=True).start()
URL='http://127.0.0.1:%d/combined.html?testspeed=256'%srv.server_port
h={'id':'a1','name':'Брам','race':'dwarf','cls':'warrior','level':20,'xpCurve':2,'hxp':{},'party':['me'],'specs':{'me':'arms','warrior':'arms'},'armsTalents':{'ihs':3,'impcharge':2},
   'items':{},'gear':{},'money':0,'q':{},'zone':'elwynn','at':'goldshire','intro':{'elwynn':1},'onboarding':False,'starterKit':1,'tav':{'st':0,'coll':{}}}
with sync_playwright() as p:
  b=p.chromium.launch()
  for vname,vp in [('phone',dict(width=412,height=915)),('desktop',dict(width=1280,height=800))]:
    c=b.new_context(viewport=vp,device_scale_factor=2); pg=c.new_page(); errs=[]
    pg.on('pageerror',lambda e:errs.append(str(e))); pg.route('https://**/*',lambda r:r.abort())
    pg.goto(URL,wait_until='load',timeout=180000)
    pg.evaluate("(d)=>{const h=d.h;h.hxp.me=Battle.xpAt(h.level);localStorage.clear();localStorage.setItem(d.k,JSON.stringify({chars:[h],cur:h.id,hardcoreTold:true,sound:false,compAll:false}))}",{'k':KEY,'h':h})
    pg.reload(wait_until='load'); pg.locator('#pa-enter').click(); pg.locator('#sel-enter').click()
    pg.locator('#bnav [data-tab="book"]').click(); pg.locator('#w-book [data-book-tab="talents"]').click(); pg.locator('#w-book [data-tw-launch] [data-tree-view]').click()
    d=pg.locator('dialog.az-talents[open]'); d.wait_for()
    assert d.locator('[data-spec-activate]').count()==0 and d.locator('[data-tw-reset]').count()==1
    d.locator('[data-tw-tab="fury"]').click(); pg.wait_for_timeout(200)
    assert d.locator('[data-tw-reset]').count()==0
    btn=d.locator('[data-spec-activate="fury"]'); assert btn.inner_text()=='Активировать'
    pg.screenshot(path=OUT+vname+'-1.png'); btn.click(); pg.wait_for_timeout(900)
    assert d.locator('#az-spec-cast').is_visible(), 'cast bar inside the window'
    pg.screenshot(path=OUT+vname+'-2.png'); pg.wait_for_timeout(1700)
    assert pg.locator('#az-spec-cast').count()==0
    spec=pg.evaluate("(k)=>JSON.parse(localStorage.getItem(k)).chars[0].specs.me",KEY); assert spec=='fury',spec
    assert d.locator('[data-tw-reset]').count()==1 and d.locator('[data-spec-activate]').count()==0
    d.locator('[data-tw-tab="arms"]').click(); pg.wait_for_timeout(200); assert d.locator('[data-spec-activate="arms"]').count()==1
    d.locator('[data-tw-tab="fury"]').click(); pg.wait_for_timeout(200)
    pg.screenshot(path=OUT+vname+'-3.png'); print(vname,'ok',errs); assert not errs
    c.close()
srv.shutdown()
print('Talent activate passed.')
