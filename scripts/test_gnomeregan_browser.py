"""Gnomeregan on the screen (owner 2026-12-31): the lobby and the rooms with their own client pictures on the phone and the PC; the entrance is on the map of Dun Morogh, the quests are taken in
Brewnall next to it; after the first room the party may jump down onto the gear and leave two rooms behind: the run still counts as a full one. Rules and numbers: test_gnomeregan.cjs."""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from playwright.sync_api import sync_playwright
from browser_test_page import game_clock, serve, shown
from dungeon_rooms_page import KEY, VIEWS, check_rooms, enter

srv = serve()
URL = 'http://127.0.0.1:%d/combined.html?testentry=1' % srv.server_port
out = Path('test-results/gnomeregan'); out.mkdir(parents=True, exist_ok=True)
HERO = {'id': 'gn-1', 'name': 'Проверка', 'race': 'dwarf', 'cls': 'warrior', 'level': 32, 'xpCurve': 2, 'hxp': {}, 'party': ['me', 'priest', 'mage', 'rogue', 'hunter'], 'specs': {'me': 'prot'}, 'items': {}, 'gear': {},
        'money': 0, 'q': {}, 'zone': 'dunmorogh', 'at': 'dun_brewnall', 'intro': {'dunmorogh': 1}, 'onboarding': False, 'starterKit': 1, 'tav': {'st': 0, 'coll': {}}}
FULL = ['gn_caverns', 'gn_dormitory', 'gn_grubbis', 'gn_gears', 'gn_fallout', 'gn_quarters', 'gn_electro', 'gn_workshops', 'gn_pummeler', 'gn_labs', 'gn_court', 'gn_thermaplugg']
BOSSES = {'gn_grubbis', 'gn_fallout', 'gn_electro', 'gn_pummeler', 'gn_thermaplugg'}
SAVED = "()=>JSON.parse(localStorage.getItem('%s')).chars[0]" % KEY
QUESTS = ['dun_greenglow', 'dun_artificials', 'dun_robotguts', 'dun_betrayal', 'dun_punchcard', 'dun_kernobee', 'dun_grimering']

def look(pg, lobby):
    text = ' '.join(lobby.inner_text().split()); assert 'Гномреган' in text and '12 основных боёв' in text and '1 по выбору' in text, text
    lobby.locator('nav button', has_text='Правила').click(); assert 'За босса — 10, за прохождение — 50' in lobby.inner_text()
    lobby.locator('nav button', has_text='Добыча').click(); assert lobby.locator('[data-dm-loot] details').count() == 6, 'loot of five bosses and the Ambassador'

def check(kind):
    with sync_playwright() as p:
        return check_rooms(p, URL, kind, dict(HERO, at='dun_gnomeregan'), FULL + ['gn_ambassador'], out, look)

def quests(_):
    with sync_playwright() as p:
        b = p.chromium.launch(); errors = []
        def world(**o):
            pg = game_clock(b.new_context(viewport=VIEWS['phone'], device_scale_factor=2).new_page()); pg.on('pageerror', lambda e: errors.append(str(e))); pg.route('https://**/*', lambda r: r.abort())
            pg.goto(URL + '&testspeed=256', wait_until='load', timeout=180000); enter(pg, dict(HERO, **o)); pg.locator('#bnav [data-tab="map"]').click(); return pg
        # the entrance on the map; Brewnall gives the quests; one leads to the lobby
        pg = world(); pg.evaluate('()=>{Math.random=()=>0.99}'); shown(pg.locator('#dm-map-entry'))  # no ambush on the road
        pg.screenshot(path=str(out / 'map.png')); pg.locator('#map [data-pl="dun_brewnall"]').click(); shown(pg.locator('#jd [data-q]').first)
        offered = set(pg.evaluate("()=>[...document.querySelectorAll('#jd [data-q]')].map(e=>e.dataset.q)")); assert {'dun_gnogaine', 'dun_artificials', 'dun_betrayal', 'dun_techbot'} <= offered and 'dun_greenglow' not in offered, offered; pg.screenshot(path=str(out / 'brewnall.png'))
        pg.locator('#jd [data-q="dun_betrayal"]').click(); pg.screenshot(path=str(out / 'quest.png')); pg.locator('#q-take').click(); shown(pg.locator('#q-fight')); pg.locator('#q-fight').click(); shown(pg.locator('#dm-lobby[open]'))
        assert pg.evaluate(SAVED)['at'] == 'dun_gnomeregan' and pg.locator('[data-dm-auto]').count() == 0; pg.context.close()
        # a run with the jump: enemies fall at the first blow; the Ambassador is left out so that the way is always the same
        pg = world(q=dict({k: 1 for k in QUESTS}, dun_gnogaine=3), at='dun_gnomeregan')
        pg.evaluate("()=>{const B=Battle,make=B.createBattle,go=B.newRun;Math.random=()=>0;B.newRun=function(){const r=go.apply(this,arguments);r.found=[];return r};B.createBattle=function(o){const st=make(o);if(o.party.length>1&&!o.preview)st.enemies.forEach(e=>{e.hp=1});return st}}")
        pg.locator('#dm-map-entry').click(); pg.locator('[data-dm-start]').click(); way = [k for k in FULL if k not in ('gn_dormitory', 'gn_grubbis')]; bosses = 0
        for n, room in enumerate(way):
            shown(pg.locator('#result:not([hidden])')); text = pg.locator('#result').inner_text(); bosses += room in BOSSES; last = n == len(way) - 1
            assert pg.evaluate(SAVED)['tav']['st'] == bosses * 10 + n + 1 + (50 if last else 0), (room, pg.evaluate(SAVED)['tav'])
            if n == 0:
                assert '1 из 12' in text and 'По-нормальному тут никто не ходит' in text, text; pg.screenshot(path=str(out / 'jump.png')); pg.locator('#rjump').click()
                text = pg.locator('#result').inner_text(); assert pg.locator('#room').text_content().startswith('Комната 2 из 10') and 'Отряд спрыгнул' in text and pg.locator('#rnextname').inner_text() == 'Зал механизмов' and pg.locator('#rjump').is_hidden(), text; pg.screenshot(path=str(out / 'jumped.png'))
            else: assert pg.locator('#rjump').count() == 0, room
            if last: assert 'Подземелье пройдено' in text and 'за прохождение 50' in text, text; pg.screenshot(path=str(out / 'cleared.png'))
            else: pg.locator('#result').evaluate('e=>{e.hidden=true}'); pg.evaluate("()=>document.getElementById('rnext').click()")
        hero = pg.evaluate(SAVED); assert all(hero['q'][k] == 2 for k in ('dun_betrayal', 'dun_kernobee', 'dun_punchcard')), hero['q']
        # a jumped run counts as a full one: «Авто» is open next time
        pg.locator('#back').click(); pg.locator('#dm-map-entry').click(); shown(pg.locator('#dm-lobby[open]')); assert pg.locator('[data-dm-auto]').count() == 1; pg.context.close()
        # Techbot at the gate: a fight on the map
        pg = world(q={'dun_techbot': 1}, level=26); pg.locator('#map [data-pl="dun_techgate"]').click(); pg.screenshot(path=str(out / 'techbot.png')); assert 'Техбот' in pg.locator('body').inner_text(); pg.context.close()
        assert not errors, errors; b.close(); return 'quests'
try:
    with ThreadPoolExecutor(3) as pool:
        jobs = [pool.submit(check, k) for k in VIEWS] + [pool.submit(quests, None)]; print('ok', [j.result() for j in jobs])
finally:
    srv.shutdown()
print('Gnomeregan browser test passed.')
