"""Owner 2026-12-05 («как в вове»): a boss token sits in the gold elite dragon ring of the WoW Classic target frame, its level in
the orb coloured by difficulty; ordinary enemies and heroes have no ring. Built game (preview/index.html), synthetic save."""
import functools, http.server, threading
from pathlib import Path
from playwright.sync_api import sync_playwright
KEY='azeroth-ab-setup-v5'
html=Path('preview/index.html').read_text(encoding='utf-8')
anchor='  if (S.chars.length) showSelect(); else openCreate();'
hook=r'''
  window.__bs = function (k) { S.amb = null; S.enc = k; startBattle(); paused = true; return true; };
  window.__ready = function () { return !!S.hero; };
'''
html=html.replace(anchor,hook+anchor,1)
hero={'id':'boss-shot','name':'Тест','race':'human','cls':'warrior','level':6,'xpCurve':2,'hxp':{'me':3000},'party':['me'],'specs':{'me':'arms'},'tav':{'st':0,'coll':{}},'q':{'tutorial57_team':3},'qprog':{},'zone':'elwynn','at':'goldshire','v57onboarding':False,'v57migrated':True,'intro':{'elwynn':1},'items':{},'gear':{},'money':0}
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(http.server.SimpleHTTPRequestHandler,directory='preview'))
threading.Thread(target=srv.serve_forever,daemon=True).start()
url='http://127.0.0.1:'+str(srv.server_port)+'/'
with sync_playwright() as p:
    b=p.chromium.launch()
    for name,vp in (('phone',{'width':412,'height':915}),('desktop',{'width':1280,'height':800})):
        ctx=b.new_context(viewport=vp,device_scale_factor=2);pg=ctx.new_page();err=[]
        pg.on('pageerror',lambda e:err.append(str(e)))
        pg.route(url,lambda r:r.fulfill(status=200,content_type='text/html; charset=utf-8',body=html))
        pg.route('https://**/*',lambda r:r.abort())
        pg.goto(url,wait_until='load',timeout=90000)
        pg.evaluate("(d)=>{localStorage.clear();localStorage.setItem(d.k,JSON.stringify({chars:[d.h],cur:d.h.id,sound:false,compAll:false,allQ:false}))}",{'k':KEY,'h':hero})
        pg.reload(wait_until='load');pg.locator('#sel-enter').click(timeout=30000)
        pg.wait_for_function('()=>window.__ready()')
        pg.evaluate("()=>window.__bs('goldtooth')")
        pg.wait_for_function("()=>{const i=document.querySelector('.tok.boss .tc img.elite');return i&&i.complete&&i.naturalWidth>0}", timeout=30000)
        r=pg.evaluate('''()=>{const t=document.querySelector('.tok.boss .tc'),i=t.querySelector('img.elite'),l=t.querySelector('.elv'),a=t.getBoundingClientRect(),b=i.getBoundingClientRect();
          return {w:i.naturalWidth,h:i.naturalHeight,lv:l.textContent,col:getComputedStyle(l).color,others:document.querySelectorAll('.tok:not(.boss) img.elite').length,
            ratio:b.width/t.clientWidth,cx:(a.left+a.width/2-b.left)/b.width,cy:(a.top+a.height/2-b.top)/b.height}}''')
        assert r['w']==124 and r['h']==100, r
        assert r['lv']=='5' and r['col']=='rgb(255, 255, 0)', ('level 5 vs hero 6: yellow, as in WoW', r)
        assert r['others']==0, 'only bosses get the ring'
        assert abs(r['ratio']-124/54)<0.05 and abs(r['cx']-49/124)<0.02 and abs(r['cy']-45/100)<0.02, ('the ring hole is centred on the token', r)
        if name=='phone': pg.screenshot(path='/tmp/claude-0/s/437488842951/scratchpad/boss-phone.png')
        assert not err, err
        print('ok',name,r)
        ctx.close()
    b.close()
srv.shutdown()
print('Elite frame passed: bosses in the gold dragon ring with a difficulty-coloured level, nobody else.')
