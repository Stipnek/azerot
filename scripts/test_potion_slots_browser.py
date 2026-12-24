"""STAT-01 Э9 (owner 2026-12-12): the hero's two potion slots in «Отряд» (script-06/184-potion-slots.js). Combined build, isolated synthetic saves,
phone 412x915: an old save has empty slots; potions of the bag are chosen by a tap, a third one replaces the first, a high-level one is closed; the choice
survives a reload, reaches the battle, and a drunk potion leaves the bag at once. Frames: test-results/potion-slots. Rules of the battle: test_consumables.cjs."""
import functools, http.server, threading
from pathlib import Path
from playwright.sync_api import sync_playwright
from lib_journal import pick_quest

class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory='preview')); threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = 'http://127.0.0.1:%d/combined.html?testspeed=256' % srv.server_port
KEY = 'azeroth-arms-hero-v1'
OUT = Path('test-results/potion-slots'); OUT.mkdir(parents=True, exist_ok=True)
SEED = "(d)=>{const h=d.h;h.hxp.me=Battle.xpAt(h.level);localStorage.clear();localStorage.setItem(d.k,JSON.stringify({chars:[h],cur:h.id,sound:false,compAll:false,allQ:true}))}"
# The fight starts at 20% of health: the first thing the hero does is drink.
OBS = "()=>{const o=Battle.createBattle;window.__arg=null;Battle.createBattle=function(a){const s=o.apply(this,arguments);if(a.encounter!=='test'){window.__arg=a.party[0].potions;s.heroes[0].hp=Math.round(s.heroes[0].maxHp*0.2);}return s}}"

def hero(items):
    return {'id': 'pot-1', 'name': 'Проверка', 'race': 'human', 'cls': 'mage', 'level': 15, 'xpCurve': 2, 'hxp': {}, 'party': ['me'], 'specs': {'me': 'fire'}, 'items': items, 'gear': {},
            'money': 0, 'q': {'hogger': 1}, 'zone': 'elwynn', 'at': 'fedge', 'intro': {'elwynn': 1}, 'onboarding': False, 'starterKit': 1, 'tav': {'st': 0, 'coll': {}}}

with sync_playwright() as p:
    b = p.chromium.launch(); c = b.new_context(viewport={'width': 412, 'height': 915}, device_scale_factor=2); pg = c.new_page(); errors = []
    pg.on('pageerror', lambda e: errors.append(str(e))); pg.route('https://**/*', lambda r: r.abort()); pg.goto(URL, wait_until='load', timeout=180000); pg.set_default_timeout(8000)
    saved = lambda: pg.evaluate("(k)=>JSON.parse(localStorage.getItem(k)).chars[0]", KEY)
    def party():
        pg.reload(wait_until='load'); pg.evaluate(OBS); pg.locator('#pa-enter').click(); pg.locator('#sel-enter').click()
        pg.locator('#bnav [data-tab="party"]').click(); pg.locator('.az-modes button', has_text='Состав').first.click(); pg.wait_for_timeout(200)
    panel = pg.locator('.pt-card:visible [data-prep="potions"]'); card = lambda i: panel.locator('[data-cpotion="%d"]' % i)
    on = lambda: [int(x.get_attribute('data-cpotion')) for x in panel.locator('[aria-checked="true"]').all()]
    # an old save: no field, no potions — nothing changes by looking
    pg.evaluate(SEED, {'k': KEY, 'h': hero({})}); party()
    assert panel.count() == 1 and 'зелий нет' in panel.inner_text() and not saved().get('potions'), panel.inner_text()
    pg.evaluate(SEED, {'k': KEY, 'h': hero({'118': 4, '858': 2, '3385': 3, '1710': 1})}); party()
    assert on() == [] and '0 из 2' in panel.inner_text()
    assert card(1710).is_disabled() and 'с 21 ур.' in card(1710).inner_text() and '×4' in card(118).inner_text()
    card(118).click(); card(858).click(); assert sorted(on()) == [118, 858]
    card(3385).click(); assert sorted(on()) == [858, 3385], 'the third replaces the first'
    card(858).click(); assert on() == [3385], 'the second tap takes it out'
    card(858).click(); panel.scroll_into_view_if_needed(); pg.wait_for_timeout(200); pg.screenshot(path=str(OUT / 'potions.png'))
    wide = pg.evaluate("()=>[...document.querySelectorAll('[data-cpotion]')].filter(b=>b.scrollWidth>b.clientWidth+1).length"); assert wide == 0, wide
    party(); assert sorted(on()) == [858, 3385] and sorted(saved()['potions']) == [858, 3385], 'kept after a reload'
    # the battle gets them; the drunk one leaves the bag at once
    pg.locator('#bnav [data-tab="map"]').click(); pick_quest(pg, 'hogger'); pg.locator('#q-take, #q-fight').first.wait_for(state='visible', timeout=20000)
    if pg.locator('#q-take').is_visible(): pg.locator('#q-take').click()
    pg.locator('#q-fight').click(); pg.wait_for_function('()=>!!window.__arg', timeout=60000); arg = pg.evaluate('()=>window.__arg')
    assert sorted((a['id'], a['count']) for a in arg) == [(858, 2), (3385, 3)], arg
    pg.wait_for_function("(k)=>JSON.parse(localStorage.getItem(k)).chars[0].items['858']===1", arg=KEY, timeout=30000)
    assert saved()['items']['118'] == 4 and not errors, errors
    b.close()
srv.shutdown()
print('Potion slots passed: old save, two slots, closed by level, kept after a reload, reach the battle, a drunk potion leaves the bag.')
