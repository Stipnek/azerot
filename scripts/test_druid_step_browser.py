"""A druid against two enemies (owner 2026-12-28: «кустует одного и он не отодвигается и продолжает бить»): on the screen the rooted one is left behind —
his figure goes away from the druid (on a wide screen past its place: in the close row the second one never leaves it) — while the free one stands by the druid. Built game, synthetic save, a phone and a desktop."""
import functools, http.server, json, threading
from pathlib import Path
from playwright.sync_api import sync_playwright
from browser_test_page import light_preview

class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=light_preview('combined.html')))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL, KEY = 'http://127.0.0.1:%d/combined.html?testentry=1' % srv.server_port, 'azeroth-arms-hero-v1'
OUT = Path('test-results/druid-step'); OUT.mkdir(parents=True, exist_ok=True)
hero = {'id': 'ds-1', 'name': 'Роща', 'race': 'nelf', 'cls': 'druid', 'level': 14, 'xpCurve': 2, 'hxp': {}, 'party': ['me'], 'specs': {'me': 'balance', 'druid': 'balance'}, 'items': {}, 'gear': {}, 'money': 0, 'q': {},
        'zone': 'elwynn', 'at': 'goldshire', 'intro': {'elwynn': 1}, 'onboarding': False, 'starterKit': 1, 'tav': {'st': 0, 'coll': {}}}
# the training fight becomes two gnolls, the same every run, with light blows (the hero wears nothing: against full ones he would turn into a bear, druidRisk); every 50 ms: who is rooted and how far each figure stands from its place
WATCH = """()=>{Battle.ENCOUNTERS.__two={name:'Двое',place:'Элвинн',type:'solo',size:1,level:14,enemies:['riverpawRunt','riverpawRunt']};const make=Battle.createBattle;
  Battle.createBattle=function(a){const o=Object.assign({},a,{seed:SEED,encounter:'__two'});delete o.test;const st=window.__st=make.call(this,o);st.enemies.forEach(e=>{e.atk*=.3});return st};window.__rows=[];
  setInterval(()=>{const s=window.__st;if(!s)return;const c=e=>{const t=document.getElementById('t-'+e.id);if(!t)return null;const r=t.querySelector('.tc').getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]},me=c(s.heroes[0]);
    __rows.push({run:!!(s.heroes[0].running&&s.heroes[0].runStep),t:performance.now(),foes:s.enemies.map(e=>({hp:e.hp,root:e.effects.some(f=>f.kind==='root'),left:e.approach>0,at:(document.getElementById('t-'+e.id)||{dataset:{}}).dataset.approach||'0,0',d:me&&c(e)?Math.hypot(c(e)[0]-me[0],c(e)[1]-me[1]):0}))})},50)}"""
try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        for name, w, h in (('phone', 412, 915), ('pc', 1600, 900)):
            c = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2); pg = c.new_page(); errors = []
            pg.on('pageerror', lambda e: errors.append(str(e))); pg.route('https://**/*', lambda r: r.abort()); pg.goto(URL, wait_until='load', timeout=60000)
            pg.evaluate("(d)=>{const h=d.h;h.hxp.me=Battle.xpAt(h.level);localStorage.clear();localStorage.setItem(d.k,JSON.stringify({chars:[h],cur:h.id,hardcoreTold:true,sound:false,compAll:false}))}", {'k': KEY, 'h': hero})
            pg.reload(wait_until='load'); pg.locator('#pa-enter').click(); pg.locator('#sel-enter').click(); pg.locator('#bnav [data-tab="map"]').wait_for()
            if name != 'pc': pg.locator('#bnav [data-tab="map"]').click()
            pg.locator('[data-poly]').first.click(); pg.locator('#poly-go').wait_for(); pg.evaluate(WATCH.replace('SEED', '3')); pg.locator('#poly-go').click()
            pg.wait_for_function("()=>__rows.some(r=>r.run)", timeout=60000); pg.wait_for_timeout(1700); pg.locator('#pause').click(); pg.wait_for_timeout(300); pg.screenshot(path=str(OUT / (name + '.png')))
            rows = pg.evaluate('()=>__rows'); k = next(i for i, r in enumerate(rows) if r['run']); far = lambda f: sum(float(x) ** 2 for x in f['at'].split(',')) ** .5
            who = next(i for i, f in enumerate(rows[k]['foes']) if f['root'] and f['left']); before, after = rows[max(0, k - 12)]['foes'], rows[-1]['foes']
            print(name, 'the rooted one: %.0f -> %.0f px from his place, %.0f -> %.0f px from the druid; the free one: %.0f px' % (far(before[who]), far(after[who]), before[who]['d'], after[who]['d'], after[1 - who]['d']))
            assert after[who]['root'] and after[who]['d'] > before[who]['d'] + 25, (name, before, after)
            assert not errors, errors; c.close()
        b.close()
finally:
    srv.shutdown()
print('Druid step passed: the rooted enemy is left behind on the screen.')
