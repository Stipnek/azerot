"""The fastest way by itself (owner 2026-12-29: «путь всегда самый лучший»): «Отправиться» says by what and for how much; the hero reads the hearthstone, flies for money or
teleports in the middle of a trip and goes on to the place; «Отмена» of the stone and «Сойти» of the gryphon end the trip. Combined build, isolated synthetic saves, phone.
Frames: test-results/best-way."""
import json
from pathlib import Path
from playwright.sync_api import sync_playwright
from browser_test_page import serve, until

srv = serve()
URL = 'http://127.0.0.1:%d/combined.html?testentry=1&ambush=0&testwalk=%%d' % srv.server_port
KEY = 'azeroth-arms-hero-v1'
OUT = Path('test-results/best-way'); OUT.mkdir(parents=True, exist_ok=True)
WORLD = json.loads(Path('src/generated/quest-data.json').read_text(encoding='utf-8'))
NOW = 9e12  # the stone was used «in the future»: the count begins anew, it is not ready
def hero(**o):
    return {'id': 'way-1', 'name': 'Путник', 'race': 'human', 'cls': 'warrior', 'level': 24, 'xpCurve': 2, 'hxp': {}, 'party': ['me'], 'specs': {'me': 'arms'}, 'items': {}, 'gear': {}, 'money': 1000, 'q': {}, 'zone': 'westfall', 'at': 'sentinel',
            'explored': {k: 1 for k in WORLD['places']}, 'intro': {z['key']: 1 for z in WORLD['zones']}, 'onboarding': False, 'starterKit': 1, 'starterMeals': 1, 'tav': {'st': 0, 'coll': {}}, 'flights': {'sentinel': 1}, 'hearth': {'home': 'goldshire', 'used': NOW}, **o}
with sync_playwright() as p:
    b = p.chromium.launch(); errors = []
    def enter(h, walk=8):
        c = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2); pg = c.new_page(); pg.on('pageerror', lambda e: errors.append(str(e))); pg.route('https://**/*', lambda r: r.abort()); pg.goto(URL % walk, wait_until='load', timeout=180000)
        pg.evaluate("(d)=>{const h=d.h;h.hxp.me=Battle.xpAt(h.level);localStorage.clear();localStorage.setItem(d.k,JSON.stringify({chars:[h],cur:h.id,hardcoreTold:true,sound:false,compAll:false}))}", {'h': h, 'k': KEY})
        pg.reload(wait_until='load'); pg.locator('#pa-enter').click(); pg.locator('#sel-enter').click(); pg.locator('#bnav [data-tab="map"]').wait_for(timeout=30000); return pg
    def look(pg, zone):
        pg.locator('[data-wm]').first.click(); land = next(z['land'] for z in WORLD['zones'] if z['key'] == zone)
        pg.locator('[data-wmland="%s"]' % land).click(); pg.evaluate("(z)=>document.querySelector('[data-wmz=\"'+z+'\"]').click()", zone); go = pg.locator('[data-zgo]'); go.wait_for(); return go
    saved = lambda pg: pg.evaluate("(k)=>JSON.parse(localStorage.getItem(k)).chars[0]", KEY)
    def came(pg, place): until(pg, lambda: saved(pg)['at'] == place and pg.locator('.wcap').count() == 0, 'at %s, not %s' % (place, saved(pg)['at']), 60)
    entry = {z['key']: z['entry'] for z in WORLD['zones']}
    # on foot: nothing is said, nothing is spent
    pg = enter(hero()); go = look(pg, 'elwynn'); assert go.locator('small').count() == 0, go.inner_text(); go.click(); came(pg, entry['elwynn']); assert saved(pg)['money'] == 1000; pg.context.close()
    # a known flight: the button names it with the price, the money goes at the landing, the hero goes on to the place itself
    pg = enter(hero(flights={'sentinel': 1, 'ew_stormwind': 1, 'dun_ironforge': 1, 'lm_thelsamar': 1, 'wt_inn': 1})); go = look(pg, 'wetlands_route'); text = go.inner_text(); assert 'полёт: ' in text, text; pg.wait_for_timeout(300); pg.screenshot(path=str(OUT / 'button.png'))
    go.click(); pg.locator('#wm-cap', has_text='Летим').wait_for(timeout=20000); pg.wait_for_timeout(200); pg.screenshot(path=str(OUT / 'flight.png')); came(pg, entry['wetlands_route']); assert saved(pg)['money'] < 1000, saved(pg)['money']; pg.context.close()
    # left the gryphon on the way: he stays there and the trip is over
    pg = enter(hero(flights={'sentinel': 1, 'ew_stormwind': 1, 'dun_ironforge': 1, 'wt_inn': 1}), 1); look(pg, 'wetlands_route').click(); off = pg.locator('#wm-off button'); off.wait_for(timeout=20000); off.click(); came(pg, 'ew_stormwind'); pg.wait_for_timeout(700); assert saved(pg)['at'] == 'ew_stormwind' and pg.locator('.wcap').count() == 0; pg.context.close()
    # the stone, then the road; «Отмена» ends the trip and keeps the stone
    far = dict(zone='wetlands_route', at='wt_inn', flights={'wt_inn': 1}, hearth={'home': 'goldshire', 'used': 0})
    pg = enter(hero(**far), 1); go = look(pg, 'westfall'); assert 'камень: ' in go.inner_text(), go.inner_text(); go.click(); pg.locator('[data-hearth-stop]').wait_for(); pg.wait_for_timeout(300); pg.screenshot(path=str(OUT / 'hearth.png')); pg.locator('[data-hearth-stop]').click()
    pg.wait_for_timeout(500); assert saved(pg)['at'] == 'wt_inn' and saved(pg)['hearth']['used'] == 0 and pg.locator('.hearth-cast').count() == 0; pg.context.close()
    pg = enter(hero(**far)); look(pg, 'westfall').click(); came(pg, entry['westfall']); assert saved(pg)['hearth']['used'] > 0 and saved(pg)['money'] == 1000; pg.context.close()
    # a mage is on the other island at once
    pg = enter(hero(cls='mage', specs={'me': 'fire'}, level=30)); go = look(pg, 'teldrassil'); assert 'телепорт: Дарнас' in go.inner_text(), go.inner_text(); go.click(); came(pg, entry['teldrassil']); pg.context.close()
    assert not errors, errors
    b.close()
print('PASS the fastest way in the browser')
