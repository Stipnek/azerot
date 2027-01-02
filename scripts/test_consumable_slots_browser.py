"""STAT-01 Э9 (owner 2026-12-12, 2026-12-24): the hero's consumable slots (script-06/184-consumable-slots.js): one row of six for everything: food, water, potions, scrolls, the same in any battle and in a dungeon.
Combined build, isolated synthetic saves, phone 412x915. «+» opens the bag over a dark page: consumables first, everything else red; a tap tells what the item
does, «В расходники» puts it in. The choice survives a reload; a scroll starts with the battle, leaves the bag, shows its battles left, goes with the hero's death;
a drunk potion leaves the bag at once; the dungeon takes the same row. Frames: test-results/consumable-slots. Rules of the battle: test_consumables.cjs."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from browser_test_page import game_clock, later, play_for, serve, settle, shown
from lib_journal import pick_quest

srv = serve()
URL = 'http://127.0.0.1:%d/combined.html?testspeed=256' % srv.server_port
KEY = 'azeroth-arms-hero-v1'
OUT = Path('test-results/consumable-slots'); OUT.mkdir(parents=True, exist_ok=True)
SEED = "(d)=>{const h=d.h;h.hxp.me=Battle.xpAt(h.level);localStorage.clear();localStorage.setItem(d.k,JSON.stringify({chars:[h],cur:h.id,hardcoreTold:true,sound:false,compAll:false,allQ:true}));Storage.prototype.setItem=()=>{}}"  # in one step: a battle still running must not write over the new save before the reload
# The fight starts at a share of health: 20% — the first thing the hero does is drink; 'die' — he is all but dead.
OBS = "(hp)=>{const o=Battle.createBattle;window.__arg=null;Battle.createBattle=function(a){const s=o.apply(this,arguments);if(a.encounter!=='test'){window.__arg=a.party[0].consumables;window.__enc=a.encounter;const h=s.heroes[0];if(hp==='die'){h.hp=1;h.items=[];s.enemies.forEach(e=>{e.maxHp=e.hp=99999;e.atk=9999});}else{h.hp=Math.round(h.maxHp*hp);s.enemies.forEach(e=>{e.atk*=0.05;e.meleeAP=0;e.foe=null});}}return s}}"

def hero(items, **more):
    return dict({'id': 'con-1', 'name': 'Проверка', 'race': 'human', 'cls': 'mage', 'level': 20, 'xpCurve': 2, 'hxp': {}, 'party': ['me'], 'specs': {'me': 'fire'}, 'items': items, 'gear': {},
                 'money': 0, 'q': {'hogger': 1}, 'zone': 'elwynn', 'at': 'fedge', 'intro': {'elwynn': 1, 'westfall': 1}, 'onboarding': False, 'starterKit': 1, 'starterMeals': 1, 'tav': {'st': 0, 'coll': {}}}, **more)
BAG = {'118': 4, '858': 2, '3385': 3, '1710': 1, '954': 2, '1711': 1, '724': 1, '4540': 5, '6215': 1, '2953': 1, '1127': 3}

with sync_playwright() as p:
    b = p.chromium.launch(); c = b.new_context(viewport={'width': 412, 'height': 915}, device_scale_factor=2); pg = game_clock(c.new_page()); errors = []
    pg.on('pageerror', lambda e: errors.append(str(e))); pg.route('https://**/*', lambda r: r.abort()); pg.goto(URL, wait_until='load', timeout=180000); pg.set_default_timeout(8000)
    saved = lambda: pg.evaluate("(k)=>JSON.parse(localStorage.getItem(k)).chars[0]", KEY)
    def enter(h=None, hp=0.2):
        if h: pg.evaluate(SEED, {'k': KEY, 'h': h})
        pg.reload(wait_until='load'); pg.evaluate(OBS, hp); pg.locator('#pa-enter').click(); pg.locator('#sel-enter').click()
    def party():
        pg.locator('#bnav [data-tab="party"]').click(); pg.locator('.az-modes button', has_text='Состав').first.click(); later(pg, 200)
    def fight():
        pg.locator('#bnav [data-tab="map"]').click(); pick_quest(pg, 'hogger'); shown(pg.locator('#q-take, #q-fight').first)
        if pg.locator('#q-take').is_visible(): pg.locator('#q-take').click()
        pg.locator('#q-fight').click(); play_for(pg, '()=>!!window.__arg'); return pg.evaluate('()=>window.__arg')
    slot = lambda n: pg.locator('.pt-card:visible [data-con-slot="%d"]' % n); bag = pg.locator('#az-con-bag'); cell = lambda i: bag.locator('[data-con-item="%d"]' % i)
    def put(n, i):
        slot(n).click(); cell(i).click(); bag.locator('[data-con-put]').click(); assert not settle(bag.page).locator('#az-con-bag').is_visible()
    # an old save without the fields: empty slots; an empty bag says so
    enter(hero({})); party(); assert pg.locator('.pt-card:visible .az-con-slot.empty').count() == 6
    slot(0).click(); assert 'Расходников нет' in bag.inner_text(); bag.locator('.ui-close').click()
    pg.locator('.pt-card:visible [data-prep="consumables"]').scroll_into_view_if_needed(); pg.screenshot(path=str(OUT / 'empty.png'))
    enter(hero(BAG)); party(); slot(0).click(); settle(pg)
    ids = [int(x.get_attribute('data-con-item')) for x in bag.locator('.az-cb-slot').all()]; red = [int(x.get_attribute('data-con-item')) for x in bag.locator('.az-cb-slot.red').all()]
    assert set(red) == {1710, 6215, 2953} and ids[-3:] == red and len(ids) == 11, (ids, red) # level 21, gear
    assert bag.locator('.az-cb-count').inner_text() == '11 / 80' and len({round(x.bounding_box()['y']) for x in bag.locator('.az-cb-slot').all()}) == 2, 'the bag of «Экипировка»: 8 cells in a row, only the taken ones'
    cell(6215).click(); assert 'Не расходник' in bag.inner_text() and bag.locator('[data-con-put]').count() == 0; cell(4540).click(); assert 'После боя, когда не хватает здоровья' in bag.inner_text() and bag.locator('[data-con-put]').count() == 1, 'ordinary food goes into any slot'; cell(1710).click(); assert 'Нужен уровень 21' in bag.inner_text()
    cell(954).click(); assert 'Использование: +5 к силе на 10 боёв.' in bag.inner_text(); later(pg, 300); pg.screenshot(path=str(OUT / 'bag.png'))
    assert pg.evaluate("()=>getComputedStyle(document.getElementById('az-con-bag'),'::backdrop').backgroundColor") == 'rgba(0, 0, 0, 0.733)'
    bag.locator('[data-con-put]').click(); put(1, 858); put(2, 3385); put(3, 1711)
    put(3, 858); assert saved()['slots'] == [954, 0, 3385, 858, 0, 0], saved()['slots'] # one item — one slot
    slot(3).click(); bag.locator('[data-con-put="0"]').click(); put(1, 858); put(3, 1711)
    enter(); party(); assert saved()['slots'] == [954, 858, 3385, 1711, 0, 0], 'kept after a reload'
    pg.locator('.pt-card:visible [data-prep="consumables"]').scroll_into_view_if_needed(); pg.screenshot(path=str(OUT / 'slots.png'))
    # the settings of any hero take the whole card, the long names stay inside their tiles (owner 2027-01-02)
    pg.set_viewport_size({'width': 360, 'height': 780}); enter(hero({}, cls='hunter', race='dwarf', level=25, specs={'me': 'bm'}, pets={'me': 'cat'}, traps={'me': 'immotrap'})); party(); tiles = pg.locator('.pt-card:visible [data-prep-skill]')
    assert {'Крадущийся зверь', 'Обжигающая ловушка'} <= set(tiles.locator('b').all_inner_texts()), tiles.locator('b').all_inner_texts()
    wide = pg.evaluate("()=>[...document.querySelectorAll('.pt-card [data-prep-skill]')].filter(t=>t.offsetParent).filter(t=>{const r=document.createRange();r.selectNodeContents(t.querySelector('.az-book-nm'));return r.getBoundingClientRect().right>t.getBoundingClientRect().right-4}).map(t=>t.innerText)")
    tiles.first.scroll_into_view_if_needed(); pg.screenshot(path=str(OUT / 'hunter.png')); assert not wide, wide; pg.set_viewport_size({'width': 412, 'height': 915})
    # the same from the card of a thing in the bag of «Герой»: into the free slot, out of it; with every slot taken — instead of what
    enter(hero(BAG, slots=[954, 0, 3385, 0])); pg.locator('#bnav [data-tab="hero"]').click(); pg.locator('#w-hero').get_by_role('button', name='Экипировка', exact=True).click(); tip = pg.locator('.az-cf-tip:visible')
    acts = lambda n: (pg.locator('.az-cb-slot:visible[aria-label*="%s"]' % n).first.click(), settle(pg), tip.locator('[data-supply-slot]').all_inner_texts())[2]
    assert acts('Слабое лечебное зелье') == ['В расходники'] and tip.inner_text().count('При здоровье') == 1, tip.inner_text(); pg.screenshot(path=str(OUT / 'card.png')); tip.locator('[data-supply-slot]').click(); settle(pg)
    assert saved()['slots'] == [954, 118, 3385, 0, 0, 0] and tip.locator('[data-supply-slot]').all_inner_texts() == ['Убрать из расходников'], (saved()['slots'], tip.inner_text()); pg.screenshot(path=str(OUT / 'card-in.png'))
    tip.locator('[data-supply-slot]').click(); settle(pg); assert saved()['slots'] == [954, 0, 3385, 0, 0, 0]
    assert acts('краюха хлеба') == ['В расходники']; tip.locator('[data-supply-slot]').click(); settle(pg); assert saved()['slots'] == [954, 4540, 3385, 0, 0, 0], saved()['slots']
    enter(hero(BAG, slots=[954, 858, 3385, 1711, 4540, 724])); pg.locator('#bnav [data-tab="hero"]').click(); pg.locator('#w-hero').get_by_role('button', name='Экипировка', exact=True).click(); got = acts('Слабое лечебное зелье'); assert len(got) == 6 and all(t.startswith('Вместо «') for t in got), got
    tip.locator('[data-supply-slot="1"]').click(); settle(pg); assert saved()['slots'] == [954, 118, 3385, 1711, 4540, 724]; enter(hero(BAG, slots=[954, 858, 3385, 1711]))
    # the battle: the scroll starts and leaves the bag, the potion is drunk and leaves it too, the dungeon set stays
    a = fight(); shown(pg.locator('.tok .bfs .bf img').first); look = pg.evaluate("()=>[...document.querySelectorAll('.tok .bfs .bf')].filter(x=>!/^\\+/.test(x.textContent)).map(x=>[Math.round(x.firstElementChild.getBoundingClientRect().width),x.firstElementChild.className])"); pg.screenshot(path=str(OUT / 'fight.png'))
    assert len({w for w, _ in look}) == 1 and all('az-skill-icon' in c for _, c in look), ('the badges of effects are of one size', look)
    assert [x['id'] for x in a['buffs']] == [954, 1711] and [(x['id'], x['count']) for x in a['items']] == [(858, 2), (3385, 3)], a
    play_for(pg, "(k)=>JSON.parse(localStorage.getItem(k)).chars[0].items['858']===1", KEY); s = saved()
    assert s['items']['954'] == 1 and s['items']['118'] == 4 and '1711' not in s['items'] and s['buffs'] == [{'id': 954, 'left': 9}, {'id': 1711, 'left': 9}], s
    # a running buff: the line in «Герой», the slot shows the battles left; the next battle counts one down and starts nothing new
    enter(hero(BAG, slots=[954, 0, 3385], buffs=[{'id': 954, 'left': 4}]), hp=1); pg.locator('#bnav [data-tab="hero"]').click(); later(pg, 300)
    line = pg.locator('.az-con-buffs:visible'); assert '+5 к силе · ещё 4 боя' in line.inner_text(), line.inner_text(); pg.screenshot(path=str(OUT / 'hero.png'))
    party(); assert '4 боя' in slot(0).inner_text(); fight(); s = saved(); assert s['buffs'] == [{'id': 954, 'left': 3}] and s['items']['954'] == 2, s
    # the hero's death takes the buffs away
    enter(hero(BAG, buffs=[{'id': 954, 'left': 4}]), hp='die'); fight(); play_for(pg, "(k)=>JSON.parse(localStorage.getItem(k)).chars[0].buffs.length===0", KEY)
    # the dungeon: the same six slots in the lobby and in the battle
    enter(hero(BAG, level=24, zone='westfall', at='deadm', slots=[954, 858, 3385, 1711]), hp=1)
    pg.locator('#bnav [data-tab="map"]').click(); pg.locator('#dm-map-entry').click(); lobby = pg.locator('#dm-lobby'); assert lobby.locator('[data-con-slot]').count() == 6
    lobby.locator('[data-con-slot="0"]').scroll_into_view_if_needed(); later(pg, 200); pg.screenshot(path=str(OUT / 'dungeon.png'))
    lobby.locator('[data-con-slot="0"]').click(); assert bag.is_visible(); bag.locator('.ui-close').click(); lobby.locator('[data-dm-start]').click()
    play_for(pg, "()=>window.__arg&&window.__enc==='dm_mine'"); a = pg.evaluate('()=>window.__arg')
    assert [x['id'] for x in a['buffs']] == [954, 1711] and [x['id'] for x in a['items']] == [858, 3385], a
    assert not errors, errors
    b.close()
srv.shutdown()
print('Consumable slots passed: dark bag with red items, one row of six slots, kept after a reload, scrolls count battles and go with death, potions leave the bag.')
