"""The rogue before the fight (owner 2026-12-08): the «Незаметно» toggle and the poison choice in «Отряд» are saved; on the road a hidden rogue
walks slower and meets no ambush — he sees the enemy first and may rob, attack or leave; caught at stealing, he fights unhidden."""
import functools, http.server, json, threading
from pathlib import Path
from playwright.sync_api import sync_playwright

class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=str(Path(__file__).resolve().parents[1] / 'preview')))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = 'http://127.0.0.1:%d/combined.html?testspeed=256&ambush=1' % srv.server_port
KEY = 'azeroth-arms-hero-v1'
out = Path('test-results/rogue-travel'); out.mkdir(parents=True, exist_ok=True)
def hero(cls='rogue', **o):
    return dict({'id': 'rt-1', 'name': 'Тень', 'race': 'human', 'cls': cls, 'level': 24, 'xpCurve': 2, 'hxp': {}, 'party': ['me'], 'specs': {'me': o.pop('spec', 'subt')},
                 'items': {}, 'gear': {}, 'money': 0, 'q': {}, 'zone': 'westfall', 'at': 'sentinel', 'intro': {'elwynn': 1, 'westfall': 1}, 'onboarding': False, 'starterKit': 1,
                 'tav': {'st': 0, 'coll': {}}}, **o)
SAVED = "()=>{const d=JSON.parse(localStorage.getItem('%s'));return d.chars.find(c=>c.id===d.cur)}" % KEY
def enter(pg, h, **s):
    pg.goto(URL, wait_until='load', timeout=180000)
    pg.evaluate("(d)=>{const h=d.h;h.hxp.me=Battle.xpAt(h.level);localStorage.clear();localStorage.setItem(d.k,JSON.stringify(Object.assign({chars:[h],cur:h.id,hardcoreTold:true,sound:false,compAll:false},d.s)))}", {'k': KEY, 'h': h, 's': s})
    pg.reload(wait_until='load'); pg.locator('#pa-enter').click(); pg.locator('#sel-enter').click(); pg.locator('#bnav [data-tab="map"]').wait_for(timeout=20000)
def walk(pg):
    """Walk to another place of the zone: take or do the first quest that needs a road."""
    pg.locator('#bnav [data-tab="map"]').click()
    pg.evaluate("()=>{Math.random=()=>window.__r===undefined?0.3:window.__r}")
    for q in pg.evaluate("()=>[...new Set([...document.querySelectorAll('.jq[data-q]')].map(e=>e.dataset.q))].slice(0,12)"):
        pg.evaluate("(k)=>document.querySelector('.jq[data-q=\"'+k+'\"]').click()", q); pg.wait_for_timeout(100)
        if pg.evaluate("()=>{const g=document.querySelector('#q-take,#q-go,#q-turn');if(g)g.click();return !!document.querySelector('#map .route')}"): return q
        pg.evaluate("()=>{const c=document.querySelector('#qclose');if(c)c.click()}")
    raise AssertionError('no road quest')
try:
    with sync_playwright() as p:
        b = p.chromium.launch(); errors = []
        def page():
            pg = b.new_context(viewport={'width': 412, 'height': 915}, device_scale_factor=2).new_page()
            pg.on('pageerror', lambda e: errors.append(str(e))); pg.route('https://**/*', lambda r: r.abort()); return pg
        pg = page(); enter(pg, hero(), ambTest=True); pg.locator('#bnav [data-tab="party"]').click()
        # «Отряд»: the way across the map and the poisons
        pg.locator('[data-csneak="on"]').click(); pg.locator('[data-cpoison="main:cripplingpoison"]').click(); pg.locator('[data-cpoison="off:mindpoison"]').click()
        assert pg.locator('[data-cpoison="off:deadlypoison"]').is_disabled(), 'Deadly Poison from 30'
        assert 'Скорость −' in pg.locator('[data-prep="sneak"] .hint').inner_text()
        assert [pg.locator('[data-c%s]' % x).get_attribute('aria-checked') for x in ('sneak="on"', 'poison="main:cripplingpoison"', 'poison="off:mindpoison"')] == ['true'] * 3
        pg.locator('[data-prep="sneak"]').scroll_into_view_if_needed(); pg.screenshot(path=str(out / 'party.png'))
        h = pg.evaluate(SAVED); assert h['sneak'] is True and h['poisons'] == {'me': {'main': 'cripplingpoison', 'off': 'mindpoison'}}, h.get('poisons')
        pg.reload(wait_until='load'); pg.locator('#pa-enter').click(); pg.locator('#sel-enter').click(); pg.locator('#bnav [data-tab="party"]').click()
        assert pg.locator('[data-csneak="on"]').get_attribute('aria-checked') == 'true', 'kept after a reload'; print('ok party choices')
        # the road: he sees the enemy first
        walk(pg); assert pg.locator('#me.sneaking').count() == 1
        box = pg.locator('.az-sneak'); box.wait_for(timeout=60000); assert pg.locator('.ambx').count() == 0 and pg.locator('#battle').is_hidden(); pg.wait_for_timeout(200); pg.screenshot(path=str(out / 'meet.png'))
        rob = pg.locator('[data-sneak="rob"]'); assert rob.is_enabled() == ('карманов нет' not in rob.inner_text())
        print('ok meeting:', box.inner_text().replace('\n', ' | '))
        # leave: no fight, the way goes on to its end
        pg.locator('[data-sneak="leave"]').click(); pg.wait_for_function("()=>!document.querySelector('.az-sneak')&&!document.querySelector('#mapv.walking')", timeout=60000)
        assert pg.locator('#battle').is_hidden() or pg.locator('.ambx').count() == 0; print('ok leave')
        # robbing: 0.95 picks the looters (last of the pool, humanoid, three of them in «Хардкор»), then a lucky and an unlucky hand
        pg = page(); enter(pg, hero(sneak=True), ambTest=True, hardcore=True); pg.evaluate('()=>{window.__r=0.95}'); walk(pg); box = pg.locator('.az-sneak'); box.wait_for(timeout=60000)
        pg.evaluate('()=>{window.__r=0.45}'); before = pg.evaluate(SAVED)['money']; pg.locator('[data-sneak="rob"]').click()
        assert 'Украдено' in box.inner_text(), box.inner_text(); assert pg.evaluate(SAVED)['money'] == before + 100; assert 'Деньги: 1' in pg.locator('#w-head').inner_text(); pg.screenshot(path=str(out / 'robbed.png'))  # 10 x (5 + 5)
        pg.evaluate('()=>{window.__r=0.95}'); pg.locator('[data-sneak="rob"]').click(); assert 'заметили' in pg.locator('.ambx').inner_text()
        pg.evaluate('()=>{window.__r=0.5}'); pg.locator('#battle').wait_for(state='visible', timeout=20000); assert pg.locator('.tok.stealthed').count() == 0, 'caught — not hidden'
        pg.locator('#result').wait_for(state='visible', timeout=100000); assert 'Засада' not in pg.locator('#result').inner_text(); print('ok robbed, caught, fought')
        # without the toggle — the ordinary ambush
        pg = page(); enter(pg, hero(), ambTest=True); walk(pg); pg.locator('.ambx').wait_for(timeout=60000); assert pg.locator('.az-sneak').count() == 0; print('ok open road ambush')
        # other classes have neither panel
        pg = page(); enter(pg, hero('warrior', spec='arms', sneak=True)); pg.locator('#bnav [data-tab="party"]').click(); pg.wait_for_timeout(300)
        assert pg.locator('[data-prep="sneak"], [data-prep="poison"]').count() == 0; assert not errors, errors; b.close()
finally:
    srv.shutdown()
print('Rogue travel passed: toggle and poisons saved, no ambush while hidden, rob / attack / leave, caught — unhidden fight.')
