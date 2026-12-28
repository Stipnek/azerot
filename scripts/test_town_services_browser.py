"""«Город» leads to the nearest place of the service (owner 2026-12-27), and the places are those of Classic 1.12: the merchant, the tavern, the mail and the auction.
At the place the window opens at once; away from it the hero walks there first and the window opens on arrival. The sign on the map: a mug — an inn or a city, a bag — a merchant only.
Combined build, synthetic isolated saves, phone and desktop."""
import functools, http.server, threading
from pathlib import Path
from playwright.sync_api import sync_playwright
from browser_test_page import light_preview

class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=light_preview('combined.html')))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = 'http://127.0.0.1:%d/combined.html?testspeed=256&ambush=0' % srv.server_port
KEY = 'azeroth-arms-hero-v1'
OUT = Path('test-results/town-services'); OUT.mkdir(parents=True, exist_ok=True)
WINDOW = {'Торговец': '.az-mf-dialog[open]', 'Таверна': '#tavsheet', 'Почта': '#mail[open]', 'Аукцион': '#auction[open]'}
# where the hero stands, the service, where it is, who trades there
WAYS = [('elwynn', 'goldshire', 'Торговец', 'goldshire', 'Корина Сталль'), ('elwynn', 'abbey', 'Торговец', 'abbey', 'Годрик Ротгер'), ('elwynn', 'fargo', 'Торговец', 'goldshire', 'Корина Сталль'),
        ('elwynn', 'eastvale', 'Таверна', 'goldshire', None), ('elwynn', 'abbey', 'Почта', 'goldshire', None), ('elwynn', 'abbey', 'Аукцион', 'ew_stormwind', None),
        ('dunmorogh', 'dun_anvilmar', 'Таверна', 'dun_kharanos', None), ('westfall', 'moonbrook', 'Торговец', 'sentinel', 'Интендант Льюис'),
        ('alterac', 'al_sofera', 'Таверна', 'hb_southshore', None), ('arathi', 'ar_refuge', 'Почта', 'hb_southshore', None), ('arathi', 'ar_keep', 'Торговец', 'ar_refuge', 'Джаннос Неуступ')]
def hero(zone, at, **more):
    return dict({'id': 'tw-1', 'name': 'Торвин', 'race': 'human', 'cls': 'warrior', 'level': 35, 'xpCurve': 2, 'hxp': {}, 'party': ['me'], 'specs': {'me': 'arms'}, 'talentsV': 2, 'items': {}, 'gear': {}, 'money': 0,
                 'q': {}, 'zone': zone, 'at': at, 'intro': {z: 1 for z in ('elwynn', 'dunmorogh', 'westfall', 'alterac', 'arathi', 'hillsbrad')}, 'onboarding': False, 'starterKit': 1, 'starterMeals': 1,
                 'tav': {'st': 0, 'coll': {}}}, **more)
saved = lambda pg: pg.evaluate('(k)=>JSON.parse(localStorage.getItem(k)).chars[0]', KEY)
def enter(pg, h):
    pg.evaluate("(d)=>{d.h.hxp.me=Battle.xpAt(d.h.level);localStorage.clear();localStorage.setItem(d.k,JSON.stringify({chars:[d.h],cur:d.h.id,hardcoreTold:true,sound:false}))}", {'k': KEY, 'h': h})
    pg.reload(wait_until='domcontentloaded'); pg.locator('#pa-enter').click(); pg.locator('#sel-enter').click(); pg.locator('#az-services-toggle').wait_for()
try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        for name, w, h in (('phone', 390, 844), ('desktop', 1280, 800)):
            pg = b.new_page(viewport={'width': w, 'height': h}); pg.set_default_timeout(60000); errors = []
            pg.on('pageerror', lambda e: errors.append(str(e))); pg.route('https://**/*', lambda r: r.abort())
            pg.goto(URL, wait_until='domcontentloaded', timeout=180000); pg.wait_for_function('!!window.Battle')
            for zone, at, what, to, who in WAYS if name == 'phone' else WAYS[2:4]:
                enter(pg, hero(zone, at)); pg.locator('#az-services-toggle').click()
                item = pg.locator('#az-services-menu .az-svc-action', has_text=what).first
                assert ('az-svc-far' in item.get_attribute('class')) == (at != to), (zone, at, what, item.inner_text())
                if at == 'fargo': pg.screenshot(path=str(OUT / (name + '-menu.png')))
                item.click(); win = pg.locator(WINDOW[what]); win.wait_for(state='visible')
                s = saved(pg); assert s['at'] == to, (zone, at, what, s['at'])
                if who: assert win.get_attribute('aria-label') == who, (at, win.get_attribute('aria-label'))
                assert not errors, errors
            # a save from the separate «Таверна» of Stormwind (until 2026-12-28) stands in Stormwind
            enter(pg, hero('elwynn', 'tavern')); pg.wait_for_timeout(300); pg.locator('#az-services-toggle').click(); assert 'az-svc-far' not in pg.locator('#az-services-menu .az-svc-action', has_text='Таверна').get_attribute('class'); pg.keyboard.press('Escape')
            # the signs on the map
            enter(pg, hero('elwynn', 'goldshire')); pg.wait_for_timeout(500); pg.screenshot(path=str(OUT / (name + '-map.png')))
            signs = pg.evaluate("()=>[...document.querySelectorAll('#map [data-inn]')].map(e=>e.dataset.inn+':'+e.getAttribute('aria-label').split(':')[0]).sort()")
            assert signs == ['abbey:Торговец', 'azora:Торговец', 'eastvale:Торговец', 'ew_stormwind:Таверна', 'goldshire:Таверна', 'westbrook:Торговец'], signs
            pg.locator('[data-inn="abbey"]').click(); pg.locator(WINDOW['Торговец']).wait_for(); assert saved(pg)['at'] == 'abbey'; pg.locator('.az-mf-close').click()
            pg.locator('[data-inn="ew_stormwind"]').click(); pg.locator('#az-services-menu[open]').wait_for(timeout=60000); assert saved(pg)['at'] == 'ew_stormwind'
            pg.locator('#az-services-menu .az-svc-action', has_text='Таверна').click(); pg.locator('#tavsheet').wait_for(state='visible')
            pg.locator('#tavclose').click(); pg.locator('#az-services-toggle').click(); pg.locator('#az-services-menu .az-svc-action', has_text='Почта').click(); pg.locator('#mail[open]').wait_for(); assert saved(pg)['at'] == 'ew_stormwind', 'a mailbox stands in Stormwind too'
            assert not errors, errors; print('ok', name); pg.close()
        b.close()
finally:
    srv.shutdown()
print('Town services passed: the window at the place, the way to the nearest one, the merchant of the place, the signs on the map.')
