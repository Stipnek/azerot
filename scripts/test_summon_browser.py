"""The tavern: a legend at the latest on the 50th summon, the count is shown and saved, a hero at the limit does not come again, an old save works.
The combined build, phone and desktop, isolated synthetic saves. Frames: test-results/summon."""
import functools, http.server, json, threading
from pathlib import Path
from playwright.sync_api import sync_playwright


class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory='preview')); threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = 'http://127.0.0.1:%d/combined.html' % srv.server_port
KEY = 'azeroth-arms-hero-v1'
OUT = Path('test-results/summon'); OUT.mkdir(parents=True, exist_ok=True)
MATE = {'cls': 'priest', 'n': 'Мирелла', 'sp': 'holy', 'br': 0, 'r': 0, 'k': 1, 'race': 'human', 't': 1}
FULL = {'cls': 'warrior', 'n': 'Торбин', 'sp': 'prot', 'br': 0, 'r': 4, 'k': 5, 'race': 'human', 't': 1}


def hero(tav):
    return {'id': 'summon-1', 'name': 'Проверка', 'race': 'human', 'cls': 'warrior', 'level': 20, 'xpCurve': 2, 'hxp': {}, 'party': ['me', 'g1'], 'specs': {'me': 'arms'}, 'items': {}, 'money': 0, 'q': {},
            'zone': 'elwynn', 'at': 'ew_stormwind', 'intro': {'elwynn': 1}, 'onboarding': False, 'starterKit': 1, 'starterMeals': 1, 'tav': tav}


with sync_playwright() as p:
    b = p.chromium.launch(); errors = []
    for name, w, h in (('phone', 390, 844), ('desktop', 1366, 768)):
        c = b.new_context(viewport={'width': w, 'height': h}, reduced_motion='reduce'); pg = c.new_page(); pg.set_default_timeout(8000)
        pg.on('pageerror', lambda e: errors.append(str(e))); pg.route('https://**/*', lambda r: r.abort()); pg.goto(URL, wait_until='load', timeout=180000)
        tav = lambda: pg.evaluate("(k)=>JSON.parse(localStorage.getItem(k)).chars[0].tav", KEY)
        line = lambda: pg.locator('#tav-coll').inner_text().replace('\xa0', ' ')

        def enter(t=None):
            if t is not None:
                pg.evaluate("(d)=>{d.h.hxp.me=Battle.xpAt(20);localStorage.clear();localStorage.setItem(d.k,JSON.stringify({chars:[d.h],hardcoreTold:true}))}", {'k': KEY, 'h': hero(t)})
            pg.goto(URL, wait_until='load'); pg.locator('#pa-enter').click(); pg.locator('#sel-enter').click(); pg.locator('#bnav').wait_for(state='visible')
            pg.locator('#az-services-toggle').click(); pg.locator('#az-services-menu .az-svc-action', has_text='Таверна').click(); pg.locator('#tavsheet').wait_for(state='visible')

        # An old save has no count: fifty summons are left. The next one never is the hero at the limit.
        enter({'st': 10000, 'coll': {'g1': MATE, 'g2': FULL}})
        assert 'Легенда — за 50 призывов' in line(), line()
        pull = pg.locator('#tav-pull')
        pg.evaluate("Math.random=()=>0")  # the first line of the first rarity: the full hero, if he could come
        pull.click(); pg.wait_for_function("!document.querySelector('#tav-pull').textContent.includes('Пропустить')")
        assert tav()['since'] == 1 and tav()['coll']['g2']['k'] == 5 and tav()['st'] == 9950, tav()
        assert 'Легенда — за 49 призывов' in line(), line()
        for i in range(48):
            pull.click()
        assert tav()['since'] == 49 and not any(g['br'] == 4 for g in tav()['coll'].values()), tav()
        assert 'Легенда — за 1 призыв' in line() and 'призывов' not in line(), line()
        pg.screenshot(path=str(OUT / ('before-%s.png' % name)))
        # The count survives a reload; the fiftieth summon is a legend and the count starts again.
        enter()
        assert 'Легенда — за 1 призыв' in line(), line()
        pg.evaluate("Math.random=()=>0")
        pull.click()
        got = [g for g in tav()['coll'].values() if g['br'] == 4]
        assert len(got) == 1 and tav()['since'] == 0 and tav()['st'] == 7500, tav()
        assert 'Легенда — за 50 призывов' in line(), line()
        pg.screenshot(path=str(OUT / ('legend-%s.png' % name)))
        assert pg.evaluate("document.querySelector('#tavsheet .tav-in').scrollWidth<=document.querySelector('#tavsheet .tav-in').clientWidth"), 'fits the width'
        c.close()
    assert not errors, errors
    b.close()
print('Summon in the tavern passed: the count, the reload, the fiftieth summon, the hero at the limit; phone and desktop')
