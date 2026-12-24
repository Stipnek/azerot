"""Owner 2026-12-05: the battle skill bar shows unavailable skills as WoW Classic does. A skill that cannot be used now — Charge once
the fight has started (Classic: out of combat only; here the warrior's first turn), Revenge and Overpower without their trigger — is
darkened (colour ×0.4); a skill short of mana, rage or energy turns blue (×0.5, 0.5, 1). Combined build, polygon fight, level 8 warrior,
isolated synthetic save. Presentation only."""
import functools, http.server, threading
from pathlib import Path
from playwright.sync_api import sync_playwright

class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory='preview'))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = 'http://127.0.0.1:%d/combined.html?testspeed=256' % srv.server_port
KEY = 'azeroth-arms-hero-v1'
out = Path('test-results/skill-bar-unusable'); out.mkdir(parents=True, exist_ok=True)
hero = {'id': 'unus-1', 'name': 'Бранн', 'race': 'dwarf', 'cls': 'warrior', 'level': 8, 'xpCurve': 2, 'hxp': {}, 'party': ['me'],
        'specs': {'me': 'arms', 'warrior': 'arms'}, 'items': {}, 'gear': {}, 'money': 0, 'q': {},
        'zone': 'elwynn', 'at': 'goldshire', 'intro': {'elwynn': 1}, 'onboarding': False, 'starterKit': 1, 'tav': {'st': 0, 'coll': {}}}
CELL = """(sk)=>{const c=document.querySelector('#skillbar .ab[data-sk="'+sk+'"]');if(!c)return null;const t=c.querySelector('.az-tint');
  return {cls:[...c.classList],tint:t?getComputedStyle(t).backgroundColor:null,blend:t?getComputedStyle(t).mixBlendMode:null,title:c.title,op:getComputedStyle(c).opacity,after:getComputedStyle(c,'::after').content}}"""
try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        pg = b.new_context(viewport={'width': 412, 'height': 915}, device_scale_factor=2).new_page(); errors = []
        pg.on('pageerror', lambda e: errors.append(str(e))); pg.route('https://**/*', lambda r: r.abort())
        pg.goto(URL, wait_until='load', timeout=180000)
        pg.evaluate("(d)=>{const h=d.h;h.hxp.me=Battle.xpAt(h.level);localStorage.clear();localStorage.setItem(d.k,JSON.stringify({chars:[h],cur:h.id,hardcoreTold:true,sound:false,compAll:false}))}", {'k': KEY, 'h': hero})
        pg.reload(wait_until='load'); pg.locator('#pa-enter').click(); pg.locator('#sel-enter').click()
        pg.locator('#bnav [data-tab="map"]').click(); pg.locator('[data-poly]').first.click(); pg.locator('#poly-go').wait_for(timeout=20000)
        pg.locator('#poly-go').click(); pg.locator('[data-speed="4"]').click()
        # after the warrior's first turn (Charge) the Charge cell is darkened for the rest of the fight
        pg.wait_for_function("()=>{const c=document.querySelector('#skillbar .ab[data-sk=\"charge\"]');if(!c||!c.classList.contains('unusable')||document.getElementById('skillbar').classList.contains('idle'))return false;document.getElementById('pause').click();return true}", timeout=60000)
        pg.wait_for_timeout(400)  # paused in the same moment: a fight against one enemy may end before a click from outside
        c = pg.evaluate(CELL, 'charge')
        assert c and 'unusable' in c['cls'] and c['tint'] == 'rgb(102, 102, 102)' and c['blend'] == 'multiply', c
        assert 'только в начале боя' in c['title'] and c['op'] == '1', c
        pg.screenshot(path=str(out / 'charge-darkened.png'))
        # short of rage: blue tint, no old «!» mark or transparency (checked on a cell the game renders the same way)
        n = pg.evaluate("""()=>{const bar=document.querySelector('#skillbar .abrow');const d=document.createElement('div');d.className='ab norage nores';d.innerHTML='<span></span><span class="az-tint"></span>';bar.appendChild(d);
          const r={tint:getComputedStyle(d.querySelector('.az-tint')).backgroundColor,op:getComputedStyle(d).opacity,after:getComputedStyle(d,'::after').content};d.remove();return r;}""")
        assert n['tint'] == 'rgb(128, 128, 255)' and n['op'] == '1' and n['after'] in ('none', 'normal'), n
        # a skill that can be used has no tint
        ok = pg.evaluate("()=>[...document.querySelectorAll('#skillbar .abrow .ab[data-sk]')].filter(c=>!c.classList.contains('unusable')&&!c.classList.contains('nores')).every(c=>!c.querySelector('.az-tint'))")
        assert ok, 'usable skill tinted'
        assert not errors, errors
        b.close()
finally:
    srv.shutdown()
print('Skill bar unusable passed: Charge darkened after the opening turn (×0.4), short of resource blue (×0.5,0.5,1), usable skills untinted.')
