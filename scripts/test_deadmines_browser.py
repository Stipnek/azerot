"""The Deadmines on the screen (owner 2026-12-25): the lobby (route, Johnson's chance, loot by boss), all twelve rooms with their own client pictures at 45%
brightness (dungeon_rooms_page.py), the entrance from level 10, and the quests given in Moonbrook. Rules and numbers: test_deadmines.cjs."""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from playwright.sync_api import sync_playwright
from browser_test_page import game_clock, later, play_for, play_until, serve
from dungeon_rooms_page import KEY, VIEWS, check_rooms, enter

srv = serve()
URL = 'http://127.0.0.1:%d/combined.html?testentry=1' % srv.server_port
out = Path('test-results/deadmines'); out.mkdir(parents=True, exist_ok=True)
HERO = {'id': 'dm-1', 'name': 'Проверка', 'race': 'human', 'cls': 'warrior', 'level': 20, 'xpCurve': 2, 'hxp': {}, 'party': ['me', 'priest', 'mage', 'rogue', 'hunter'], 'specs': {'me': 'prot'}, 'items': {}, 'gear': {},
        'money': 0, 'q': {}, 'zone': 'westfall', 'at': 'deadm', 'intro': {'elwynn': 1, 'westfall': 1}, 'onboarding': False, 'starterKit': 1, 'tav': {'st': 0, 'coll': {}}}
ROOMS = ['dm_mine', 'dm_rhahk', 'dm_johnson', 'dm_sneed', 'dm_mast', 'dm_gilnid', 'dm_tunnel', 'dm_deck', 'dm_smite', 'dm_green', 'dm_cookie', 'vancleef']

def look(pg, lobby):
    text = ' '.join(lobby.inner_text().split()); assert 'Мёртвые копи' in text and '10 основных боёв' in text, text
    lobby.locator('nav button', has_text='Боссы').click(); text = ' '.join(lobby.inner_text().split())
    assert '2 необязательных' in text and 'Необязательный · 20%' in text and 'Эдвин ван Клиф 21 ур.' in text and "Рак'Зор 19 ур." in text, text
    lobby.locator('nav button', has_text='Добыча').click(); assert lobby.locator('[data-dm-loot] details').count() == 8, 'loot of the eight bosses only'

SAVED = "()=>JSON.parse(localStorage.getItem('%s')).chars[0]" % KEY
def quests(p):
    b = p.chromium.launch(); errors = []
    def world(**o):
        pg = game_clock(b.new_context(viewport=VIEWS['phone'], device_scale_factor=2).new_page()); pg.on('pageerror', lambda e: errors.append(str(e))); pg.route('https://**/*', lambda r: r.abort())
        pg.goto(URL + '&testspeed=256', wait_until='load', timeout=180000); enter(pg, dict(HERO, **{'at': 'moonbrook', **o})); pg.locator('#bnav [data-tab="map"]').click(); return pg
    pg = world(q={'db4': 3}); sign = pg.locator('#dm-map-entry .dm-sign'); sign.wait_for(); assert 'Задание: можно взять' in pg.locator('#dm-map-entry').get_attribute('aria-label')  # the quest of the dungeon is seen at its entrance (owner 2026-12-30)
    pg.screenshot(path=str(out / 'quest-sign.png')); sign.click(); play_for(pg, "()=>!document.getElementById('qsheet').hidden&&document.getElementById('jd').innerText.includes('Мёртвые копи')"); assert pg.locator('#dm-lobby[open]').count() == 0; pg.context.close()
    pg = world(); pg.screenshot(path=str(out / 'quest-map.png')); pg.locator('#map [data-pl="moonbrook"]').first.click(); pg.locator('#jd [data-q]').first.wait_for()
    rows = pg.evaluate("()=>[...document.querySelectorAll('#jd .hubl .jq')].map(e=>[e.classList.contains('grp')?1:0,Battle.ENCOUNTERS[e.dataset.q].level])"); assert rows == sorted(rows), ('solo quests first, the easy ones above', rows)
    assert {'wf_memories', 'wf_brother', 'wf_shredder'} <= set(pg.evaluate("()=>[...document.querySelectorAll('#jd [data-q]')].map(e=>e.dataset.q)")); pg.screenshot(path=str(out / 'quest-list.png'))
    # the shredder quest leads to the lobby
    pg.locator('#jd [data-q="wf_shredder"]').click(); pg.screenshot(path=str(out / 'quest-shredder.png')); pg.locator('#q-take').click(); play_until(pg, pg.locator('#q-fight').is_visible); pg.locator('#q-fight').click(); play_until(pg, pg.locator('#dm-lobby[open]').is_visible); pg.context.close()
    # the group quest is fought at the entrance and turned in there
    pg = world(party=['me', 'priest', 'mage'], q={'wf_memories': 1}, qprog={'wf_memories': [2]}); pg.evaluate("()=>{const B=Battle,make=B.createBattle;B.createBattle=function(o){const st=make(o);st.enemies.forEach(e=>{e.hp=1});return st}}")
    pg.locator('#map [data-pl="moonbrook"]').first.click(); pg.locator('#jd [data-q="wf_memories"]').click(); pg.locator('#q-fight').click(); later(pg, 300); pg.screenshot(path=str(out / 'quest-fight.png')); play_until(pg, pg.locator('#result:not([hidden])').is_visible)
    assert pg.evaluate(SAVED)['qprog']['wf_memories'] == [4] and pg.evaluate(SAVED)['q']['wf_memories'] == 2; pg.context.close()
    # one run: the shredder gives his part, the bandanas of quest 214 count inside too
    pg = world(at='deadm', q={'wf_shredder': 1, 'wf_silk': 1}); pg.evaluate("()=>{const B=Battle,make=B.createBattle,run=B.newRun;Math.random=()=>0;B.newRun=function(){const r=run.apply(this,arguments);r.rooms=['dm_mine','dm_sneed','vancleef'];return r};B.createBattle=function(o){const st=make(o);st.enemies.forEach(e=>{e.hp=1});return st}}")
    pg.locator('#dm-map-entry').click(); pg.locator('[data-dm-start]').click(); play_until(pg, pg.locator('#result:not([hidden])').is_visible); h = pg.evaluate(SAVED); assert h['qprog']['wf_silk'][0] >= 5, h['qprog'] # five of the room, more if a fleeing Overseer brings help
    pg.locator('#result').evaluate('e=>{e.hidden=true}'); pg.evaluate("()=>document.getElementById('rnext').click()"); play_until(pg, pg.locator('#result:not([hidden])').is_visible)
    text = pg.locator('#result').inner_text(); h = pg.evaluate(SAVED); assert 'Задание «Битва под землей» выполнено.' in text and h['q']['wf_shredder'] == 2, (text, h['q']); pg.screenshot(path=str(out / 'quest-done.png'))
    assert not errors, errors; b.close(); return 'quests'

def check(kind):
    with sync_playwright() as p:
        if kind == 'quests': return quests(p)
        if kind != 'low': return check_rooms(p, URL, kind, HERO, ROOMS, out, look)
        b = p.chromium.launch(); pg = game_clock(b.new_context(viewport=VIEWS['phone']).new_page()); pg.route('https://**/*', lambda r: r.abort()); pg.goto(URL, wait_until='load', timeout=180000)
        enter(pg, dict(HERO, level=9)); pg.locator('#bnav [data-tab="map"]').click(); pg.locator('#dm-map-entry').click(); lobby = pg.locator('#dm-lobby[open]'); lobby.wait_for()
        assert 'Вход с 10 уровня' in lobby.inner_text() and lobby.locator('[data-dm-start]').is_disabled(); b.close(); return kind

try:
    with ThreadPoolExecutor(4) as pool: done = list(pool.map(check, ['phone', 'pc', 'low', 'quests']))
    print('Deadmines on the screen passed:', ', '.join(done) + ':', len(ROOMS), 'rooms with their own pictures, lobby, entrance from level 10.')
finally:
    srv.shutdown()
