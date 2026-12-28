"""STAT-01 Э9 (owner 2026-12-12, 2026-12-24): the hero's consumable slots (script-06/184-consumable-slots.js): one set of four, the first two work in any battle, all of them in a dungeon.
Combined build, isolated synthetic saves, phone 412x915. «+» opens the bag over a dark page: consumables first, everything else red; a tap tells what the item
does, «В расходники» puts it in. The choice survives a reload; a scroll starts with the battle, leaves the bag, shows its battles left, goes with the hero's death;
a drunk potion leaves the bag at once; the dungeon takes all four. Frames: test-results/consumable-slots. Rules of the battle: test_consumables.cjs."""
import functools, http.server, threading
from pathlib import Path
from playwright.sync_api import sync_playwright
from browser_test_page import settle
from lib_journal import pick_quest

class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory='preview')); threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = 'http://127.0.0.1:%d/combined.html?testspeed=256' % srv.server_port
KEY = 'azeroth-arms-hero-v1'
OUT = Path('test-results/consumable-slots'); OUT.mkdir(parents=True, exist_ok=True)
SEED = "(d)=>{const h=d.h;h.hxp.me=Battle.xpAt(h.level);localStorage.clear();localStorage.setItem(d.k,JSON.stringify({chars:[h],cur:h.id,hardcoreTold:true,sound:false,compAll:false,allQ:true}))}"
# The fight starts at a share of health: 20% — the first thing the hero does is drink; 'die' — he is all but dead.
OBS = "(hp)=>{const o=Battle.createBattle;window.__arg=null;Battle.createBattle=function(a){const s=o.apply(this,arguments);if(a.encounter!=='test'){window.__arg=a.party[0].consumables;window.__enc=a.encounter;const h=s.heroes[0];if(hp==='die'){h.hp=1;h.items=[];s.enemies.forEach(e=>{e.maxHp=e.hp=99999;e.atk=9999});}else{h.hp=Math.round(h.maxHp*hp);s.enemies.forEach(e=>{e.atk*=0.05;e.meleeAP=0;e.foe=null});}}return s}}"

def hero(items, **more):
    return dict({'id': 'con-1', 'name': 'Проверка', 'race': 'human', 'cls': 'mage', 'level': 20, 'xpCurve': 2, 'hxp': {}, 'party': ['me'], 'specs': {'me': 'fire'}, 'items': items, 'gear': {},
                 'money': 0, 'q': {'hogger': 1}, 'zone': 'elwynn', 'at': 'fedge', 'intro': {'elwynn': 1, 'westfall': 1}, 'onboarding': False, 'starterKit': 1, 'starterMeals': 1, 'tav': {'st': 0, 'coll': {}}}, **more)
BAG = {'118': 4, '858': 2, '3385': 3, '1710': 1, '954': 2, '1711': 1, '724': 1, '4540': 5, '6215': 1, '2953': 1, '1127': 3}

with sync_playwright() as p:
    b = p.chromium.launch(); c = b.new_context(viewport={'width': 412, 'height': 915}, device_scale_factor=2); pg = c.new_page(); errors = []
    pg.on('pageerror', lambda e: errors.append(str(e))); pg.route('https://**/*', lambda r: r.abort()); pg.goto(URL, wait_until='load', timeout=180000); pg.set_default_timeout(8000)
    saved = lambda: pg.evaluate("(k)=>JSON.parse(localStorage.getItem(k)).chars[0]", KEY)
    def enter(h=None, hp=0.2):
        if h: pg.evaluate(SEED, {'k': KEY, 'h': h}); pg.evaluate('()=>{Storage.prototype.setItem=()=>{}}')  # a battle still running must not write over the new save before the reload
        pg.reload(wait_until='load'); pg.evaluate(OBS, hp); pg.locator('#pa-enter').click(); pg.locator('#sel-enter').click()
    def party():
        pg.locator('#bnav [data-tab="party"]').click(); pg.locator('.az-modes button', has_text='Состав').first.click(); pg.wait_for_timeout(200)
    def fight():
        pg.locator('#bnav [data-tab="map"]').click(); pick_quest(pg, 'hogger'); pg.locator('#q-take, #q-fight').first.wait_for(state='visible', timeout=20000)
        if pg.locator('#q-take').is_visible(): pg.locator('#q-take').click()
        pg.locator('#q-fight').click(); pg.wait_for_function('()=>!!window.__arg', timeout=60000); return pg.evaluate('()=>window.__arg')
    slot = lambda n: pg.locator('.pt-card:visible [data-con-slot="%d"]' % n); bag = pg.locator('#az-con-bag'); cell = lambda i: bag.locator('[data-con-item="%d"]' % i)
    def put(n, i):
        slot(n).click(); cell(i).click(); bag.locator('[data-con-put]').click(); assert not settle(bag.page).locator('#az-con-bag').is_visible()
    # an old save without the fields: empty slots; an empty bag says so
    enter(hero({})); party(); assert pg.locator('.pt-card:visible .az-con-slot.empty').count() == 6 # food and water after a fight first (186)
    slot(0).click(); assert 'Расходников нет' in bag.inner_text(); bag.locator('.ui-close').click()
    pg.locator('.pt-card:visible [data-prep="consumables"]').scroll_into_view_if_needed(); pg.screenshot(path=str(OUT / 'empty.png'))
    enter(hero(BAG)); party(); slot(0).click(); settle(pg)
    ids = [int(x.get_attribute('data-con-item')) for x in bag.locator('.az-cb-slot').all()]; red = [int(x.get_attribute('data-con-item')) for x in bag.locator('.az-cb-slot.red').all()]
    assert set(red) == {1710, 4540, 6215, 2953} and ids[-4:] == red and len(ids) == 11, (ids, red) # level 21, bread, gear
    assert bag.locator('.az-cb-count').inner_text() == '11 / 80' and len({round(x.bounding_box()['y']) for x in bag.locator('.az-cb-slot').all()}) == 2, 'the bag of «Экипировка»: 8 cells in a row, only the taken ones'
    cell(6215).click(); assert 'Не расходник' in bag.inner_text() and bag.locator('[data-con-put]').count() == 0; cell(4540).click(); assert 'Только «После боя»' in bag.inner_text() and bag.locator('[data-con-put]').count() == 0, 'ordinary food says where it goes'; cell(1710).click(); assert 'Нужен уровень 21' in bag.inner_text()
    cell(954).click(); assert 'Использование: +5 к силе на 10 боёв.' in bag.inner_text(); pg.wait_for_timeout(300); pg.screenshot(path=str(OUT / 'bag.png'))
    assert pg.evaluate("()=>getComputedStyle(document.getElementById('az-con-bag'),'::backdrop').backgroundColor") == 'rgba(0, 0, 0, 0.733)'
    bag.locator('[data-con-put]').click(); put(1, 858); put(2, 3385); put(3, 1711)
    put(3, 858); assert saved()['slots'] == [954, 0, 3385, 858], saved()['slots'] # one item — one slot
    slot(3).click(); bag.locator('[data-con-put="0"]').click(); put(1, 858); put(3, 1711)
    enter(); party(); assert saved()['slots'] == [954, 858, 3385, 1711], 'kept after a reload'
    pg.locator('.pt-card:visible [data-prep="consumables"]').scroll_into_view_if_needed(); pg.screenshot(path=str(OUT / 'slots.png'))
    # the same from the card of a thing in the bag of «Герой»: into the free slot, out of it; with every slot taken — instead of what; bread and water have their own places
    enter(hero(BAG, slots=[954, 0, 3385, 0])); pg.locator('#bnav [data-tab="hero"]').click(); pg.locator('#w-hero').get_by_role('button', name='Экипировка', exact=True).click(); tip = pg.locator('.az-cf-tip:visible')
    acts = lambda n: (pg.locator('.az-cb-slot:visible[aria-label*="%s"]' % n).first.click(), settle(pg), tip.locator('[data-supply-slot]').all_inner_texts())[2]
    assert acts('Слабое лечебное зелье') == ['В расходники'] and tip.inner_text().count('При здоровье') == 1, tip.inner_text(); pg.screenshot(path=str(OUT / 'card.png')); tip.locator('[data-supply-slot]').click(); settle(pg)
    assert saved()['slots'] == [954, 118, 3385, 0] and tip.locator('[data-supply-slot]').all_inner_texts() == ['Убрать из расходников'], (saved()['slots'], tip.inner_text()); pg.screenshot(path=str(OUT / 'card-in.png'))
    tip.locator('[data-supply-slot]').click(); settle(pg); assert saved()['slots'] == [954, 0, 3385, 0]
    assert acts('краюха хлеба') == ['В расходники']; tip.locator('[data-supply-slot]').click(); settle(pg); assert saved()['meals'] == [4540, 0], saved()['meals']
    enter(hero(BAG, slots=[954, 858, 3385, 1711])); pg.locator('#bnav [data-tab="hero"]').click(); pg.locator('#w-hero').get_by_role('button', name='Экипировка', exact=True).click(); got = acts('Слабое лечебное зелье'); assert len(got) == 4 and all(t.startswith('Вместо «') for t in got), got
    tip.locator('[data-supply-slot="1"]').click(); settle(pg); assert saved()['slots'] == [954, 118, 3385, 1711]; enter(hero(BAG, slots=[954, 858, 3385, 1711]))
    # the battle: the scroll starts and leaves the bag, the potion is drunk and leaves it too, the dungeon set stays
    a = fight(); pg.locator('.tok .bfs .bf img').first.wait_for(timeout=20000); look = pg.evaluate("()=>[...document.querySelectorAll('.tok .bfs .bf')].filter(x=>!/^\\+/.test(x.textContent)).map(x=>[Math.round(x.firstElementChild.getBoundingClientRect().width),x.firstElementChild.className])"); pg.screenshot(path=str(OUT / 'fight.png'))
    assert len({w for w, _ in look}) == 1 and all('az-skill-icon' in c for _, c in look), ('the badges of effects are of one size', look)
    assert [x['id'] for x in a['buffs']] == [954] and [(x['id'], x['count']) for x in a['items']] == [(858, 2)], a
    pg.wait_for_function("(k)=>JSON.parse(localStorage.getItem(k)).chars[0].items['858']===1", arg=KEY, timeout=30000); s = saved()
    assert s['items']['954'] == 1 and s['items']['118'] == 4 and s['items']['1711'] == 1 and s['buffs'] == [{'id': 954, 'left': 9}], s
    # a running buff: the line in «Герой», the slot shows the battles left; the next battle counts one down and starts nothing new
    enter(hero(BAG, slots=[954, 0, 3385, 1711], buffs=[{'id': 954, 'left': 4}]), hp=1); pg.locator('#bnav [data-tab="hero"]').click(); pg.wait_for_timeout(300)
    line = pg.locator('.az-con-buffs:visible'); assert '+5 к силе · ещё 4 боя' in line.inner_text(), line.inner_text(); pg.screenshot(path=str(OUT / 'hero.png'))
    party(); assert '4 боя' in slot(0).inner_text(); fight(); s = saved(); assert s['buffs'] == [{'id': 954, 'left': 3}] and s['items']['954'] == 2, s
    # the hero's death takes the buffs away
    enter(hero(BAG, buffs=[{'id': 954, 'left': 4}]), hp='die'); fight(); pg.wait_for_function("(k)=>JSON.parse(localStorage.getItem(k)).chars[0].buffs.length===0", arg=KEY, timeout=60000)
    # the dungeon: the same four slots in the lobby and in the battle
    enter(hero(BAG, level=24, zone='westfall', at='deadm', slots=[954, 858, 3385, 1711]), hp=1)
    pg.locator('#bnav [data-tab="map"]').click(); pg.locator('#dm-map-entry').click(); lobby = pg.locator('#dm-lobby'); assert lobby.locator('[data-con-slot]').count() == 4
    lobby.locator('[data-con-slot="0"]').scroll_into_view_if_needed(); pg.wait_for_timeout(200); pg.screenshot(path=str(OUT / 'dungeon.png'))
    lobby.locator('[data-con-slot="0"]').click(); assert bag.is_visible(); bag.locator('.ui-close').click(); lobby.locator('[data-dm-start]').click()
    pg.wait_for_function("()=>window.__arg&&window.__enc==='dm_mine'", timeout=60000); a = pg.evaluate('()=>window.__arg')
    assert [x['id'] for x in a['buffs']] == [954, 1711] and [x['id'] for x in a['items']] == [858, 3385], a
    assert not errors, errors
    b.close()
srv.shutdown()
print('Consumable slots passed: dark bag with red items, two and four slots, kept after a reload, scrolls count battles and go with death, potions leave the bag.')
