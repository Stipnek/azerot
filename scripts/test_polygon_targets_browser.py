"""The training ground has one, three or five targets (owner 2026-12-27: five, as a group in a dungeon): with a party of five every target
is on the screen and apart from the others, the results and the history name the number, an old record without it still opens."""
import functools, http.server, json, threading
from pathlib import Path
from playwright.sync_api import sync_playwright
from browser_test_page import light_preview

class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=light_preview('combined.html')))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL, KEY = 'http://127.0.0.1:%d/combined.html?testentry=1' % srv.server_port, 'azeroth-arms-hero-v1'
OUT = Path('test-results/polygon-targets'); OUT.mkdir(parents=True, exist_ok=True)
mate = lambda cls, n, sp, race: {'cls': cls, 'n': n, 'sp': sp, 'br': 2, 'r': 2, 'k': 1, 'race': race, 't': 1}
coll = {'g1': mate('warrior', 'Вариан', 'prot', 'human'), 'g2': mate('priest', 'Тиранда', 'holy', 'nelf'), 'g3': mate('rogue', 'Валира', 'combat', 'human'), 'g4': mate('warlock', 'Вилфред', 'destro', 'gnome')}
old = {'t': 1, 'mode': 'dps', 'level': 20, 'limit': 30, 'turns': 30, 'rows': []}
hero = {'id': 'pt-1', 'name': 'Проба', 'race': 'human', 'cls': 'mage', 'level': 20, 'xpCurve': 2, 'hxp': {}, 'party': ['me', 'g1', 'g2', 'g3', 'g4'], 'specs': {'me': 'fire', 'mage': 'fire', 'g1': 'prot', 'g2': 'holy', 'g3': 'combat', 'g4': 'destro'},
        'items': {}, 'gear': {}, 'money': 0, 'q': {}, 'zone': 'elwynn', 'at': 'goldshire', 'intro': {'elwynn': 1}, 'onboarding': False, 'starterKit': 1, 'tests': [old], 'tav': {'st': 0, 'coll': coll}}
FOES = """()=>[...document.querySelectorAll('.tok:not(.hero)')].map(e=>{const r=e.querySelector('.tc').getBoundingClientRect(),s=document.querySelector('#stage').getBoundingClientRect();
  return {x:r.left+r.width/2,y:r.top+r.height/2,w:r.width,inside:r.left>=s.left-1&&r.right<=s.right+1&&r.top>=s.top-1&&r.bottom<=s.bottom+1}})"""
try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        for name, w, h in (('phone', 412, 915), ('small', 360, 640), ('pc', 1600, 900)):
            c = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2); pg = c.new_page(); errors = []
            pg.on('pageerror', lambda e: errors.append(str(e))); pg.route('https://**/*', lambda r: r.abort())
            pg.goto(URL, wait_until='load', timeout=60000)
            pg.evaluate("(d)=>{const h=d.h;for(const k of h.party)h.hxp[k]=Battle.xpAt(h.level);localStorage.clear();localStorage.setItem(d.k,JSON.stringify({chars:[h],cur:h.id,hardcoreTold:true,sound:false,compAll:false}))}", {'k': KEY, 'h': hero})
            pg.reload(wait_until='load'); pg.locator('#pa-enter').click(); pg.locator('#sel-enter').click(); pg.locator('#bnav [data-tab="map"]').wait_for()
            if name != 'pc': pg.locator('#bnav [data-tab="map"]').click()
            pg.locator('[data-poly]').first.click(); go = pg.locator('#poly-go'); go.wait_for()
            assert [t.strip() for t in pg.locator('[data-pcount]').all_inner_texts()] == ['Одна цель', 'Три цели', 'Пять целей'] and 'одна цель' in pg.locator('.phist').inner_text()
            pg.locator('[data-pcount="5"]').click(); assert pg.locator('[data-pcount][aria-pressed="true"]').inner_text().strip() == 'Пять целей'
            pg.wait_for_timeout(250); pg.screenshot(path=str(OUT / (name + '-choice.png')))
            go.click(); pg.locator('.tok:not(.hero)').nth(4).wait_for(timeout=20000); pg.wait_for_timeout(2500); pg.locator('#pause').click(); pg.wait_for_timeout(700)
            f = pg.evaluate(FOES); pg.screenshot(path=str(OUT / (name + '-fight.png')))
            assert len(f) == 5 and all(x['inside'] for x in f), (name, f)
            near = [(i, j) for i in range(5) for j in range(i) if ((f[i]['x'] - f[j]['x']) ** 2 + (f[i]['y'] - f[j]['y']) ** 2) ** .5 < f[i]['w'] * .95]; assert not near, (name, 'targets lie on each other', near, f)
            pg.locator('#pause').click(); pg.wait_for_timeout(1500); pg.locator('#quit').click(); pg.locator('#tset').wait_for()
            assert 'пять целей' in pg.locator('.pnote').first.inner_text(); pg.wait_for_timeout(300); pg.screenshot(path=str(OUT / (name + '-result.png')))
            assert pg.evaluate("(k)=>JSON.parse(localStorage.getItem(k)).chars[0].tests.at(-1).count", KEY) == 5
            pg.locator('#tset').click(); assert 'пять целей' in pg.locator('.phist li').first.inner_text(); assert not errors, errors; print('ok', name); c.close()
        b.close()
finally:
    srv.shutdown()
print('Training ground targets passed.')
