"""The rogue strikes from behind (owner 2026-12-23): before a blow from behind his figure walks around the enemy, stands behind it
(on a phone — above it, on a desktop — to its right), lunges from there, stays there while he strikes from behind and is back in his place after it; hidden he is translucent."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from browser_test_page import game_clock, later, play_for, serve, shown

srv = serve()
URL = 'http://127.0.0.1:%d/combined.html?testentry=1' % srv.server_port
KEY = 'azeroth-arms-hero-v1'
out = Path('test-results/rogue-behind'); out.mkdir(parents=True, exist_ok=True)
coll = {'g1': {'cls': 'warrior', 'n': 'Вариан', 'sp': 'prot', 'br': 2, 'r': 2, 'k': 1, 'race': 'human', 't': 1},
        'g2': {'cls': 'priest', 'n': 'Тиранда', 'sp': 'holy', 'br': 2, 'r': 2, 'k': 1, 'race': 'nelf', 't': 2}}
hero = {'id': 'rb-1', 'name': 'Тень', 'race': 'human', 'cls': 'rogue', 'level': 20, 'xpCurve': 2, 'hxp': {}, 'party': ['me', 'g1', 'g2'],
        'specs': {'me': 'subt', 'rogue': 'subt', 'g1': 'prot', 'g2': 'holy'}, 'items': {}, 'gear': {}, 'money': 0, 'q': {}, 'zone': 'elwynn',
        'at': 'goldshire', 'intro': {'elwynn': 1}, 'onboarding': False, 'starterKit': 1, 'tav': {'st': 0, 'coll': coll}}
# every 20 ms: where the rogue figure and his enemy stand, by their circles
WATCH = """()=>{const make=Battle.createBattle;Battle.createBattle=function(a){return make.call(this,Object.assign({seed:7},a))};/* the same fight every run */window.__rb=[];window.__sl=0;window.__hit=()=>{const r=document.querySelector('.tok.hero:has(.crown)');return !!r&&!!r.dataset.behind&&(document.getElementById('fx-over').dataset.play||'').split(' ')[1]===r.dataset.id};setInterval(()=>{const r=document.querySelector('.tok.hero:has(.crown)');if(!r)return;
  if(__hit())__sl++;const c=e=>{const b=e.querySelector('.tc').getBoundingClientRect();return[b.left+b.width/2,b.top+b.height/2,b.width]};
  const f=r.dataset.behind&&document.getElementById('t-'+r.dataset.behind);__rb.push({t:performance.now(),me:c(r),foe:f?c(f):null,hid:r.classList.contains('stealthed'),op:+getComputedStyle(r).opacity,tr:r.style.translate,top:r.getBoundingClientRect().top})},20)}"""
def fight(pg, mode, count):
    pg.goto(URL, wait_until='load', timeout=180000)
    pg.evaluate("(d)=>{const h=d.h;for(const k of h.party)h.hxp[k]=Battle.xpAt(h.level);localStorage.clear();localStorage.setItem(d.k,JSON.stringify({chars:[h],cur:h.id,hardcoreTold:true,sound:false,compAll:false}))}", {'k': KEY, 'h': hero})
    pg.reload(wait_until='load'); pg.locator('#pa-enter').click(); pg.locator('#sel-enter').click()
    pg.locator('#bnav [data-tab="map"]').click(); pg.locator('[data-poly]').first.click(); shown(pg.locator('#poly-go'))
    pg.locator('[data-pmode="%s"]' % mode).click()
    if count: pg.locator('[data-pcount="%d"]' % count).click()
    pg.evaluate(WATCH); pg.locator('#poly-go').click()
try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        for name, vp, motion in (('phone', {'width': 412, 'height': 915}, 'no-preference'), ('desktop', {'width': 1280, 'height': 800}, 'no-preference'), ('calm', {'width': 412, 'height': 915}, 'reduce')):
            c = b.new_context(viewport=vp, reduced_motion=motion, device_scale_factor=2); pg = game_clock(c.new_page()); errors = []
            pg.on('pageerror', lambda e: errors.append(str(e))); pg.route('https://**/*', lambda r: r.abort())
            fight(pg, 'tank', 0)
            shown(pg.locator('.tok.stealthed').first); pg.screenshot(path=str(out / (name + '-hidden.png')))
            play_for(pg, '()=>document.querySelector(".tok[data-behind]")'); later(pg, 150); pg.screenshot(path=str(out / (name + '-walk.png')))
            if motion == 'no-preference': play_for(pg, '()=>__hit()')
            else: later(pg, 500)
            pg.screenshot(path=str(out / (name + '-strike.png')))
            # he keeps his place behind while he strikes from there (no running to and fro) ...
            pg.evaluate('()=>{window.__steps=0;window.__face=false;const o=Battle.step;Battle.step=function(){const r=o.apply(this,arguments);__steps++;if(__face)r.forEach(e=>{delete e.back});return r}}')
            t0 = pg.evaluate('()=>performance.now()'); play_for(pg, '()=>__steps>=60')
            assert pg.evaluate('(t)=>__rb.filter(x=>x.t>t).every(x=>x.foe)', t0), 'behind between his turns'
            # ... and comes back when he strikes from the front
            pg.evaluate('()=>{__face=true}'); play_for(pg, '()=>!document.querySelector(".tok[data-behind]")'); pg.locator('#pause').click(); later(pg, 700)  # paused: his next lunge would move the figure
            r = pg.evaluate('()=>({rb:__rb,sl:__sl})'); rb = r['rb']; back = [x for x in rb if x['foe']]
            assert rb[0]['hid'] and rb[0]['op'] < 0.6 and not rb[-1]['hid'], ('hidden, then seen', rb[0], rb[-1])
            far = max(back, key=lambda x: (x['foe'][1] - x['me'][1]) if vp['width'] < 800 else (x['me'][0] - x['foe'][0]))
            if vp['width'] < 800: assert far['me'][1] < far['foe'][1] - 0.5 * far['foe'][2], ('behind on a phone — above the enemy', far)
            else: assert far['me'][0] > far['foe'][0] + 0.5 * far['foe'][2], ('behind on a desktop — to the right', far)
            assert min(x['top'] for x in back) >= 0, 'stays on the screen'
            assert abs(rb[-1]['me'][0] - rb[0]['me'][0]) < 2 and abs(rb[-1]['me'][1] - rb[0]['me'][1]) < 2 and not rb[-1]['tr'], ('back in his place', rb[0], rb[-1])
            assert (r['sl'] > 0) == (motion == 'no-preference'), ('slash', r['sl']); assert not errors, errors
            print('ok', name, 'frames behind', len(back), 'slash', r['sl']); c.close()
        # Evasion and the priest's Fade: the portrait is translucent while it lasts; Premeditation shows its icon for a second (owner 2027-01-02)
        c = b.new_context(viewport={'width': 412, 'height': 915}); pg = game_clock(c.new_page()); pg.route('https://**/*', lambda r: r.abort()); fight(pg, 'tank', 0)
        pg.evaluate('''()=>{const o=Battle.step,seen=new WeakSet();Battle.step=function(st){const r=o.apply(this,arguments),me=st.heroes.find(h=>h.cls==='rogue'),i=me?r.findIndex(e=>e.t==='skill'&&e.src===me.id):-1;if(i<0||seen.has(st))return r;seen.add(st);
          r.splice(i,0,Object.assign({},r[i],{skill:'premeditation'}));const S=Battle.SKILLS,put=(u,f,s)=>u.effects.push(Object.assign(f,{sec:4,src:u.id,name:s.name,icon:s.icon}));
          put(me,{kind:'dodge',amt:0},S.evasion);put(st.heroes.find(h=>h.cls==='priest'),{kind:'faded'},S.fade);return r}}''')
        play_for(pg, '()=>document.querySelector(".tok.hero .bf [title=\\"Умысел\\"]")'); play_for(pg, '()=>document.querySelectorAll(".tok.faded").length===2')
        assert pg.evaluate('[...document.querySelectorAll(".tok.faded .tc")].every(e=>getComputedStyle(e).opacity==="0.5")'), 'translucent'
        play_for(pg, '()=>!document.querySelector(".tok.hero .bf [title=\\"Умысел\\"]")'); play_for(pg, '()=>!document.querySelector(".tok.faded")'); c.close()
        # an enemy caught in the middle of his own lunge (held 100 px aside here): the place behind him is counted from where he stands
        c = b.new_context(viewport={'width': 1280, 'height': 800}); pg = game_clock(c.new_page()); pg.route('https://**/*', lambda r: r.abort()); fight(pg, 'tank', 0)
        pg.evaluate('''()=>{const k={transform:'translate(calc(-50% - 100px),-100%)'};setInterval(()=>document.querySelectorAll('.tok:not(.hero)').forEach(e=>{if(!e.__a)e.__a=e.animate([k,k],{duration:1e6,fill:'both'})}),5)}''')
        play_for(pg, '()=>document.querySelector(".tok[data-behind]")')
        gap = pg.evaluate('''()=>{const r=document.querySelector('.tok[data-behind]'),f=document.getElementById('t-'+r.dataset.behind),step=f.dataset.approach?+f.dataset.approach.split(',')[0]:0;
          return[r.offsetLeft+parseFloat(r.style.translate)-f.offsetLeft-step,f.querySelector('.tc').getBoundingClientRect().width/2]}''')
        assert gap[0] > gap[1], ('behind a lunging enemy', gap); print('ok lunging enemy', gap); c.close()
        # x8: the walk never outlasts the turn
        pg = game_clock(b.new_context(viewport={'width': 412, 'height': 915}).new_page()); pg.route('https://**/*', lambda r: r.abort()); fight(pg, 'tank', 0)
        pg.locator('[data-speed="8"]').click(); later(pg, 8000);
        assert pg.evaluate('()=>__rb.filter(x=>x.foe).length') > 0; print('ok x8'); b.close()
finally:
    srv.shutdown()
print('Rogue behind passed: hidden look, walks behind the enemy, strikes from there, returns; works with reduced motion and at x8.')
