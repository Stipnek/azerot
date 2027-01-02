"""The Scarlet Monastery on the screen (owner 2027-01-02): one entrance on the map of Tirisfal opens the choice of the wing, four pictures from the client, two of them still shut; a wing leads to its lobby and
back; the loading screen of the client stands between the lobby and the first fight; every room shows its own picture on the phone and the PC. Rules and numbers: test_monastery.cjs."""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from playwright.sync_api import sync_playwright
from browser_test_page import game_clock, later, play_until, serve, shown
from dungeon_rooms_page import SCENE, VIEWS, enter

srv = serve()
URL = 'http://127.0.0.1:%d/combined.html?testentry=1' % srv.server_port
out = Path('test-results/monastery'); out.mkdir(parents=True, exist_ok=True)
HERO = {'id': 'sm-1', 'name': 'Проверка', 'race': 'human', 'cls': 'warrior', 'level': 36, 'xpCurve': 2, 'hxp': {}, 'party': ['me', 'priest', 'mage', 'rogue', 'hunter'], 'specs': {'me': 'prot'}, 'items': {}, 'gear': {},
        'money': 0, 'q': {}, 'zone': 'tirisfal', 'at': 'tg_monastery', 'intro': {'tirisfal': 1}, 'onboarding': False, 'starterKit': 1, 'tav': {'st': 0, 'coll': {}}}
ROOMS = {'monastery_graveyard': ['smg_chamber', 'smg_vishas', 'smg_yard', 'smg_alley', 'smg_crypt', 'smg_thalnos', 'smg_fallen', 'smg_ironspine'],
         'monastery_library': ['sml_gate', 'sml_kennel', 'sml_loksey', 'sml_gallery', 'sml_reading', 'sml_stacks', 'sml_doan']}
TEXT = {'monastery_graveyard': ('Кладбище', '6 основных боёв', 5), 'monastery_library': ('Библиотека', '7 основных боёв', 2)}

def check(job):
    kind, wing = job; errors, seen = [], {}
    with sync_playwright() as p:
        b = p.chromium.launch(); pg = game_clock(b.new_context(viewport=VIEWS[kind]).new_page()); pg.on('pageerror', lambda e: errors.append(str(e))); pg.route('https://**/*', lambda r: r.abort())
        pg.goto(URL, wait_until='load', timeout=180000)
        for n, room in enumerate(ROOMS[wing]):
            enter(pg, HERO); pg.evaluate("(k)=>{const n=Battle.newRun;Battle.newRun=function(){const r=n.apply(this,arguments);r.rooms=[k];return r}}", room)
            pg.locator('#bnav [data-tab="map"]').click()
            if n == 0: shown(pg.locator('#dm-map-entry')); pg.screenshot(path=str(out / f'{kind}-{wing}-map.png'))
            pg.locator('#dm-map-entry').click(); wings = pg.locator('#dm-wings[open]'); shown(wings); cards = wings.locator('.dm-wing'); assert cards.count() == 4
            if n == 0:
                assert [cards.nth(i).is_disabled() for i in range(4)] == [False, False, True, True]
                pics = pg.evaluate("()=>Promise.all([...document.querySelectorAll('#dm-wings .dm-wing-in')].map(e=>{const i=new Image();i.src=getComputedStyle(e).getPropertyValue('--art').slice(4,-1).replace(/['\"]/g,'');return i.decode().then(()=>i.naturalWidth>0,()=>false)}))"); assert pics == [True] * 4, pics
                box = pg.evaluate("()=>{const d=document.querySelector('#dm-wings').getBoundingClientRect();return [d.left>=0,d.right<=innerWidth,document.documentElement.scrollWidth<=innerWidth]}"); assert all(box), box
                pg.screenshot(path=str(out / f'{kind}-{wing}-wings.png'))
            cards.nth(list(ROOMS).index(wing)).click(); lobby = pg.locator('#dm-lobby[open]'); shown(lobby)
            if n == 0:
                text = ' '.join(lobby.inner_text().split()); name, fights, loot = TEXT[wing]; assert name in text and fights in text, text
                lobby.locator('nav button', has_text='Добыча').click(); assert lobby.locator('[data-dm-loot] details').count() == loot; pg.screenshot(path=str(out / f'{kind}-{wing}-lobby.png'))
            lobby.locator('[data-dm-start]').click(); shown(pg.locator('#dm-loading[open]'))
            if n == 0: later(pg, 900); pg.screenshot(path=str(out / f'{kind}-{wing}-loading.png'))
            play_until(pg, lambda: pg.locator('.scene-room img').count() and pg.evaluate(SCENE)); s = pg.wait_for_function(SCENE, timeout=30000).json_value(); assert pg.locator('#dm-loading[open]').count() == 0
            assert (s['h'] > s['w']) == (kind == 'phone'), (room, s['w'], s['h']); assert 'brightness(0.45)' in s['filter'], (room, s['filter']); seen[room] = s['src']
            later(pg, 300); pg.screenshot(path=str(out / f'{kind}-{room}.png'))
        own = {k: v for k, v in seen.items() if k != 'smg_ironspine'}; assert len(set(own.values())) == len(own); assert seen.get('smg_ironspine') == seen.get('smg_fallen')
        assert not errors, errors; b.close()
    return f'{kind} {wing}'
try:
    with ThreadPoolExecutor(4) as pool: print('ok', list(pool.map(check, [(k, w) for w in ROOMS for k in VIEWS])))
finally:
    srv.shutdown()
print('Scarlet Monastery browser test passed.')
