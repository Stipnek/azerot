"""PLAY-18 (owner 2026-11-27), STAT-01 E2v (owner 2026-12-13): the Classic starting outfit of the race and class. Real built game (preview/index.html), Chromium, isolated synthetic saves.
Checks: a new hero is created in the set; an old save without the flag gets the set once, into empty slots only (equipped quest gear stays);
the flag persists; an unequipped and sold starter item is not granted again after reload; a save with the old invented set (920001-920084)
has it replaced by the outfit of its race (a dwarf warrior: axe, no shield). Not covered: hero-mode key, physical devices."""
import functools, http.server, json, threading
from playwright.sync_api import sync_playwright
from browser_test_page import light_preview

KEY = 'azeroth-arms-hero-v1'
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(http.server.SimpleHTTPRequestHandler, directory=light_preview()))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = 'http://127.0.0.1:%d/index.html?testspeed=256' % srv.server_port
MAGE = {'chest': 56, 'legs': 1395, 'feet': 55, 'mainhand': 35}  # human mage: Apprentice's Robe, Pants, Boots, Bent Staff
WARRIOR = {'legs': 39, 'feet': 40, 'mainhand': 25, 'offhand': 2362}  # human warrior: Recruit's Pants, Boots, Worn Shortsword, Worn Wooden Shield
DWARF_WARRIOR = {'legs': 39, 'feet': 40, 'mainhand': 12282}  # Worn Battleaxe

def stored(pg):
    return pg.evaluate('(k)=>JSON.parse(localStorage.getItem(k))', KEY)

try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        c = b.new_context(viewport={'width': 390, 'height': 844}); pg = c.new_page(); errors = []
        pg.on('pageerror', lambda e: errors.append(str(e)))
        pg.route('https://**/*', lambda r: r.abort())
        pg.goto(URL, wait_until='domcontentloaded', timeout=120000); pg.wait_for_function('!!window.Battle', timeout=120000)
        # 1. Old save: warrior with quest chest equipped, no flag.
        hero = {'id': 'kit-old', 'name': 'Старый', 'race': 'human', 'cls': 'warrior', 'level': 5, 'xpCurve': 2, 'hxp': {'me': 3000}, 'party': ['me'], 'specs': {'me': 'prot'},
                'items': {'1433': 1}, 'gear': {'chest': 1433}, 'money': 7, 'q': {}, 'zone': 'elwynn', 'at': 'goldshire', 'intro': {'elwynn': 1}, 'onboarding': False, 'tav': {'st': 0, 'coll': {}}}
        pg.evaluate('(d)=>localStorage.setItem(d.k,JSON.stringify({chars:[d.h],cur:d.h.id,hardcoreTold:true,sound:false,compAll:false}))', {'k': KEY, 'h': hero})
        pg.reload(wait_until='domcontentloaded'); pg.wait_for_function('!!window.Battle', timeout=120000)
        pg.locator('#sel-enter').click(); pg.wait_for_function('(k)=>JSON.parse(localStorage.getItem(k)).chars[0].starterKit===1', arg=KEY, timeout=20000)
        h = stored(pg)['chars'][0]
        assert h['gear']['chest'] == 1433, 'equipped quest gear stays: %s' % h['gear']
        assert all(h['gear'][s] == WARRIOR[s] for s in WARRIOR), h['gear']
        assert all(h['items'][str(i)] == 1 for i in WARRIOR.values()) and h['items']['1433'] == 1 and h['money'] == 7, h
        # 2. Unequip and drop the starter weapon; reload must not grant it again.
        pg.evaluate('(k)=>{const s=JSON.parse(localStorage.getItem(k));const h=s.chars[0];delete h.gear.mainhand;delete h.items["25"];localStorage.setItem(k,JSON.stringify(s));}', KEY)
        pg.reload(wait_until='domcontentloaded'); pg.wait_for_function('!!window.Battle', timeout=120000)
        pg.locator('#sel-enter').click(); pg.wait_for_timeout(1500)
        h = stored(pg)['chars'][0]
        assert 'mainhand' not in h['gear'] and '25' not in h['items'] and h['starterKit'] == 1, h
        # 3. A dwarf warrior with the old invented set: replaced by the dwarf outfit; every invented item is gone (owner 2026-12-23), Classic gear kept.
        old = dict(hero, id='kit-dw', race='dwarf', starterKit=1, items={'1433': 1, '910001': 1, '930201': 2, '920001': 1, '920002': 1, '920003': 1, '920004': 1},
                   gear={'chest': 1433, 'legs': 920002, 'feet': 920003, 'mainhand': 920004, 'head': 930001})
        pg.evaluate('(d)=>localStorage.setItem(d.k,JSON.stringify({chars:[d.h],cur:d.h.id,hardcoreTold:true,sound:false,compAll:false}))', {'k': KEY, 'h': old})
        pg.reload(wait_until='domcontentloaded'); pg.wait_for_function('!!window.Battle', timeout=120000)
        pg.locator('#sel-enter').click(); pg.wait_for_timeout(1500)
        h = stored(pg)['chars'][0]
        assert h['gear'] == dict(DWARF_WARRIOR, chest=1433), h['gear']
        assert not any(int(k) >= 25000 for k in h['items']) and all(h['items'][str(i)] == 1 for i in DWARF_WARRIOR.values()), h['items']
        # 4. New mage hero is created in the set.
        pg.evaluate('(k)=>localStorage.removeItem(k)', KEY)
        pg.reload(wait_until='domcontentloaded'); pg.wait_for_function('!!window.Battle', timeout=120000)
        pg.locator('#cr-go').click(); pg.locator('[data-crcls="mage"]').click(); pg.locator('#cr-go').click()
        pg.locator('#cr-name').fill('Новичок'); pg.locator('#cr-go').click()
        pg.wait_for_function('(k)=>{const s=JSON.parse(localStorage.getItem(k)||"null");return s&&s.chars&&s.chars.length===1}', arg=KEY, timeout=20000)
        h = stored(pg)['chars'][0]
        assert h['cls'] == 'mage' and h['starterKit'] == 1 and h['gear'] == {k: v for k, v in MAGE.items()}, h
        assert all(h['items'][str(i)] == 1 for i in MAGE.values()), h
        assert not errors, errors
        c.close(); b.close()
    print('Starter kit browser test passed: old save once into empty slots, flag persists, no re-grant, new hero in the set.')
finally:
    srv.shutdown(); srv.server_close()
