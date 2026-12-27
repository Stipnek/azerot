"""Owner 2026-12-05 («как в вове»): «хп бар как в вов» — the boss bar is the WoW Classic elite target frame (gold dragon):
name, health, portrait in the ring, level in the orb coloured by difficulty; tokens carry no ring. Built game (preview/index.html), synthetic save.
Owner 2026-12-05 (texture revision): Classic textures — bars are UI-StatusBar tinted by the resource, the name background is
LevelBackground, the level digit sits in the centre of the orb, a skull replaces the level when the boss is 10+ levels above,
enemy portraits are WoW icons, and the portrait follows the boss from one battle to the next (enemy ids repeat between battles)."""
import functools, http.server, threading
from pathlib import Path
from playwright.sync_api import sync_playwright
from browser_test_page import page_dir  # instrumented page served from disk, not through page.route (12 s a load)
KEY='azeroth-arms-hero-v1'
html=Path('preview/index.html').read_text(encoding='utf-8')
anchor='  if (S.chars.length) showSelect(); else openCreate();'
hook=r'''
  window.__bs = function (k) { S.amb = null; S.enc = k; startBattle(); paused = true; return true; };
  window.__ready = function () { return !!S.hero; };
'''
html=html.replace(anchor,hook+anchor,1)
hero={'id':'boss-shot','name':'Тест','race':'human','cls':'warrior','level':6,'xpCurve':2,'hxp':{'me':3000},'party':['me'],'specs':{'me':'arms'},'tav':{'st':0,'coll':{}},'q':{'tutorial_team':3},'qprog':{},'zone':'elwynn','at':'goldshire','onboarding':False,'intro':{'elwynn':1},'items':{},'gear':{},'money':0}
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(http.server.SimpleHTTPRequestHandler,directory=page_dir(html, pictures_inline=True)))
threading.Thread(target=srv.serve_forever,daemon=True).start()
url='http://127.0.0.1:'+str(srv.server_port)+'/?testspeed=256'  # заставка входа в мир и бои на тестовой скорости (script-06/230)
with sync_playwright() as p:
    b=p.chromium.launch()
    for name,vp in (('phone',{'width':412,'height':915}),('desktop',{'width':1280,'height':800})):
        ctx=b.new_context(viewport=vp,device_scale_factor=2);pg=ctx.new_page();err=[]
        pg.on('pageerror',lambda e:err.append(str(e)))
        pg.route('https://**/*',lambda r:r.abort())
        pg.goto(url,wait_until='load',timeout=90000)
        pg.evaluate("(d)=>{localStorage.clear();localStorage.setItem(d.k,JSON.stringify({chars:[d.h],cur:d.h.id,hardcoreTold:true,sound:false,compAll:false,allQ:false}))}",{'k':KEY,'h':hero})
        pg.reload(wait_until='load');pg.locator('#sel-enter').click(timeout=30000)
        pg.wait_for_function('()=>window.__ready()')
        pg.evaluate("()=>window.__bs('goldtooth')")
        pg.wait_for_timeout(200); pg.evaluate("()=>{const i=document.querySelector('#bn-por img');window.__goldPor=i?i.src:''}")
        pg.wait_for_function("()=>{const i=document.querySelector('#bossbar.on .wtf-img');return i&&i.complete&&i.naturalWidth>0}", timeout=30000)
        r=pg.evaluate('''()=>{const f=document.querySelector('#bossbar .wtf'),i=f.querySelector('.wtf-img'),l=document.getElementById('bn-l');
          return {w:i.naturalWidth,h:i.naturalHeight,name:document.getElementById('bn-n').textContent,hp:document.getElementById('bb-t').textContent,lv:l.textContent,col:getComputedStyle(l).color,
            por:!!document.querySelector('#bn-por').textContent.trim()||!!document.querySelector('#bn-por img'),ratio:f.clientWidth/f.clientHeight}}''')
        assert r['w']==768 and r['h']==384, r  # the sharp copy, 3x of 256x128 (sharpen_ui_textures.py)
        assert r['name']=='Фикс' and '/' in r['hp'] and r['por'], r
        assert r['lv']=='8' and r['col']=='rgb(255, 128, 64)', ('level 8 vs hero 4: orange, as in WoW', r)
        assert abs(r['ratio']-2)<0.02, r
        t=pg.evaluate('''()=>{const cs=e=>getComputedStyle(document.querySelector(e));const hp=cs('#bb-i'),nm=cs('#bossbar .wtf-name'),tok=cs('.tok.foe .hp i');
          const img=document.querySelector('#bn-por img'),f=document.querySelector('#bossbar .wtf-img').getBoundingClientRect(),b=document.querySelector('#bn-l b').getBoundingClientRect();
          return {hp:hp.backgroundImage.slice(0,26),hpc:hp.backgroundColor,blend:hp.backgroundBlendMode,nm:nm.backgroundImage.slice(0,26),tok:tok.backgroundImage.slice(0,26),
            por:img?img.src.slice(0,22):'',dx:(b.left+b.width/2-(f.left+f.width*202.5/256))/f.width*256,dy:(b.top+b.height/2-(f.top+f.height*65.8/128))/f.height*128}}''')
        assert t['hp'].startswith('url("data:image/png') and t['hpc']=='rgb(0, 255, 0)' and t['blend'].startswith('multiply'), ('UI-StatusBar tinted green', t)
        assert t['nm'].startswith('url("data:image/png') and t['tok'].startswith('url("data:image/png'), t
        assert t['por'].startswith('data:image/webp'), ('Goldtooth portrait is a WoW icon', t)
        assert abs(t['dx'])<1.5 and abs(t['dy'])<1.5, ('level box centred on the orb (texture px)', t)
        pg.evaluate("()=>window.__bs('db4')")
        pg.wait_for_function("()=>document.getElementById('bn-n').textContent==='Подручный из Братства Справедливости'", timeout=30000)  # db4 leader since STAT-01 Э3 step 2 (Defias Henchman 594)
        k=pg.evaluate('''()=>{const l=document.getElementById('bn-l'),i=document.querySelector('#bn-por img');return {skull:l.classList.contains('skull'),txt:l.textContent,bg:l.style.backgroundImage.slice(0,26),por:i?i.src:''}}''')
        assert k['skull'] and k['txt']=='' and k['bg'].startswith('url("data:image/webp'), ('level 17 vs hero 4: skull', k)
        assert k['por'] and k['por']!=pg.evaluate("()=>window.__goldPor||''"), k
        # a rare enemy: the silver dragon; a rare elite and a boss: the golden one (TargetFrame_CheckClassification of 1.12.1); the silver is not left to the next boss
        look=lambda k,n:(pg.evaluate("(k)=>window.__bs(k)",k),pg.wait_for_function("(n)=>document.getElementById('bn-n').textContent===n",arg=n,timeout=30000),pg.wait_for_function("()=>{const i=document.querySelector('#bossbar.on .wtf-img');return i.complete&&i.naturalWidth===768}"),pg.evaluate("()=>[document.querySelector('#bossbar .wtf-img').src,document.querySelector('#bossbar .wtf').getAttribute('aria-label'),document.querySelectorAll('.tok.boss').length]"))[-1]
        gold=pg.evaluate("()=>document.querySelector('#bossbar .wtf-img').src"); rare=look('rare_thuros','Турос Ловкорук'); assert rare[0]!=gold and rare[1:]==['Редкий враг',0], rare[1:]
        pg.wait_for_timeout(300); c=pg.evaluate("()=>{const b=e=>document.querySelector(e).getBoundingClientRect(),f=b('#bossbar .wtf-hp'),t=b('.tok.foe .tc'),i=b('#bossbar .wtf-img');return {over:!(f.bottom<=t.top||f.right<=t.left||t.right<=f.left),left:i.left,right:innerWidth-i.right}}"); assert not c['over'] and c['left']>=0 and c['right']>=0, c
        Path('test-results').mkdir(exist_ok=True); pg.screenshot(path=f'test-results/rare-frame-{name}.png')
        elite=look('rare_noble',pg.evaluate("()=>Battle.ENEMIES.rare_noble.name")); assert elite[0]==gold and elite[1:]==['Редкий враг',0], elite[1:]; pg.screenshot(path=f'test-results/rare-elite-frame-{name}.png')
        boss=look('goldtooth','Фикс'); assert boss[0]==gold and boss[1:]==['Босс',1], boss[1:]
        assert not err, err
        print('ok',name,r)
        ctx.close()
    b.close()
srv.shutdown()
print('Elite frame passed: the boss bar is the Classic elite target frame with a difficulty-coloured level.')
