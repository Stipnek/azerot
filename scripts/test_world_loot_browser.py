"""LOOT-05 in the combined build, Chromium, phone, isolated synthetic save: a won quest fight with fixed drops (cloth ×2, a green sword «со знаком медведя»).
The result screen lists the drops, wearable first, with WoW icons; the item is in the bag after a reload and stays worn after another one.
The rolls and the tables are in scripts/test_world_drop.cjs."""
import functools, http.server, json, threading
from pathlib import Path
from playwright.sync_api import sync_playwright
from lib_journal import pick_quest

class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory='preview'))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = 'http://127.0.0.1:%d/combined.html?testspeed=256' % srv.server_port
KEY, SWORD = 'azeroth-arms-hero-v1', 118203196  # Наточенный полуторный меч (3196) со знаком медведя (1182)
out = Path('test-results/world-loot'); out.mkdir(parents=True, exist_ok=True)
hero = {'id': 'loot-1', 'name': 'Бранн', 'race': 'dwarf', 'cls': 'warrior', 'level': 20, 'xpCurve': 2, 'hxp': {}, 'party': ['me'], 'specs': {'me': 'arms', 'warrior': 'arms'},
        'items': {}, 'gear': {}, 'money': 0, 'q': {'hogger': 1}, 'zone': 'elwynn', 'at': 'fedge', 'intro': {'elwynn': 1}, 'onboarding': False, 'starterKit': 1, 'tav': {'st': 0, 'coll': {}}}
DROPS = "()=>{const o=Battle.createBattle;Battle.createBattle=function(){const s=o.apply(this,arguments);s.enemies.forEach(e=>{e.hp=1;});return s;};let n=0;Battle.rollEnemyLoot=()=>n++?[]:[[2589,2,0],[3196,1,1182]];}"
saved = lambda pg: json.loads(pg.evaluate('(k)=>localStorage.getItem(k)', KEY))['chars'][0]
with sync_playwright() as p:
    b = p.chromium.launch(); c = b.new_context(viewport={'width': 412, 'height': 915}, device_scale_factor=2); pg = c.new_page(); errors = []
    pg.on('pageerror', lambda e: errors.append(str(e))); pg.route('https://**/*', lambda r: r.abort())
    pg.goto(URL, wait_until='load', timeout=180000)
    pg.evaluate("(d)=>{const h=d.h;h.hxp.me=Battle.xpAt(h.level);localStorage.clear();localStorage.setItem(d.k,JSON.stringify({chars:[h],cur:h.id,hardcoreTold:true,sound:false,compAll:false,allQ:true}))}", {'k': KEY, 'h': hero})
    pg.reload(wait_until='load'); pg.evaluate(DROPS); pg.locator('#pa-enter').click(); pg.locator('#sel-enter').click()
    pg.locator('#bnav [data-tab="map"]').click(); pick_quest(pg, 'hogger')
    pg.locator('#q-take, #q-fight').first.wait_for(state='visible', timeout=20000)
    if pg.locator('#q-take').is_visible():
        pg.locator('#q-take').click()
    pg.locator('#q-fight').click()
    pg.locator('#back').wait_for(state='visible', timeout=120000)
    box = pg.locator('.az-loot-receipt'); names = box.locator('[data-loot] b').all_inner_texts()
    assert names == ['Наточенный полуторный меч со знаком медведя', 'Льняной материал'], names
    assert box.locator('[data-loot] img').count() == 2, 'icons'
    pg.wait_for_function("()=>[...document.querySelectorAll('.az-loot-receipt img')].every(i=>i.complete&&i.naturalWidth>0)", timeout=5000)  # the pictures load a moment after the window; a broken one still fails here
    assert box.locator('.ui-slot small').all_inner_texts() == ['2'], 'count only when there is more than one'
    box.locator('[data-loot-open]').first.click(); gear = pg.locator('dialog.az-full-gear[open]'); assert 'Урон: ' in gear.locator('.az-cf-tip').inner_text(), 'a touch opens the card with the weapon damage'; gear.locator('.az-cf-close').click()
    box.scroll_into_view_if_needed(); pg.wait_for_timeout(300); pg.screenshot(path=str(out / 'receipt.png'))
    items = saved(pg)['items']; assert items.get(str(SWORD)) == 1 and items.get('2589') == 2, items
    print('ok receipt', names)
    pg.reload(wait_until='load'); items = saved(pg)['items']; assert items.get(str(SWORD)) == 1, ('kept after a reload', items)
    h = saved(pg); h['gear'] = {'mainhand': SWORD}
    pg.evaluate("(d)=>{const s=JSON.parse(localStorage.getItem(d.k));s.chars[0]=d.h;localStorage.setItem(d.k,JSON.stringify(s))}", {'k': KEY, 'h': h})
    pg.reload(wait_until='load'); pg.locator('#pa-enter').click(); pg.locator('#sel-enter').click(); pg.wait_for_timeout(500)
    assert saved(pg)['gear'].get('mainhand') == SWORD, ('worn after a reload', saved(pg)['gear'])
    assert not errors, errors
    print('ok a suffixed sword is kept and worn after a reload'); b.close()
