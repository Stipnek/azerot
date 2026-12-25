"""The Deadmines on the screen (owner 2026-12-25): the lobby (route, Johnson's chance, loot by boss), all twelve rooms with their own client pictures at 45%
brightness (dungeon_rooms_page.py), and the entrance from level 10. Rules and numbers: test_deadmines.cjs."""
import functools, http.server, threading
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from playwright.sync_api import sync_playwright
from dungeon_rooms_page import VIEWS, check_rooms, enter

class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=str(Path(__file__).resolve().parents[1] / 'preview')))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = 'http://127.0.0.1:%d/combined.html' % srv.server_port
out = Path('test-results/deadmines'); out.mkdir(parents=True, exist_ok=True)
HERO = {'id': 'dm-1', 'name': 'Проверка', 'race': 'human', 'cls': 'warrior', 'level': 20, 'xpCurve': 2, 'hxp': {}, 'party': ['me', 'priest', 'mage', 'rogue', 'hunter'], 'specs': {'me': 'prot'}, 'items': {}, 'gear': {},
        'money': 0, 'q': {}, 'zone': 'westfall', 'at': 'deadm', 'intro': {'elwynn': 1, 'westfall': 1}, 'onboarding': False, 'starterKit': 1, 'tav': {'st': 0, 'coll': {}}}
ROOMS = ['dm_mine', 'dm_rhahk', 'dm_johnson', 'dm_sneed', 'dm_mast', 'dm_gilnid', 'dm_tunnel', 'dm_deck', 'dm_smite', 'dm_green', 'dm_cookie', 'vancleef']

def look(pg, lobby):
    text = ' '.join(lobby.inner_text().split()); assert 'Мёртвые копи' in text and '10 основных боёв' in text, text
    lobby.locator('nav button', has_text='Боссы').click(); text = ' '.join(lobby.inner_text().split())
    assert '2 необязательных' in text and 'встречается в 20% походов' in text and 'Эдвин ван Клиф 21 ур.' in text and "Рак'Зор 19 ур." in text, text
    lobby.locator('nav button', has_text='Добыча').click(); assert lobby.locator('[data-dm-loot] details').count() == 8, 'loot of the eight bosses only'

def check(kind):
    with sync_playwright() as p:
        if kind != 'low': return check_rooms(p, URL, kind, HERO, ROOMS, out, look)
        b = p.chromium.launch(); pg = b.new_context(viewport=VIEWS['phone']).new_page(); pg.route('https://**/*', lambda r: r.abort()); pg.goto(URL, wait_until='load', timeout=180000)
        enter(pg, dict(HERO, level=9)); pg.locator('#bnav [data-tab="map"]').click(); pg.locator('#dm-map-entry').click(); lobby = pg.locator('#dm-lobby[open]'); lobby.wait_for()
        assert 'Вход с 10 уровня' in lobby.inner_text() and lobby.locator('[data-dm-start]').is_disabled(); b.close(); return kind

try:
    with ThreadPoolExecutor(3) as pool: done = list(pool.map(check, ['phone', 'pc', 'low']))
    print('Deadmines on the screen passed:', ', '.join(done) + ':', len(ROOMS), 'rooms with their own pictures, lobby, entrance from level 10.')
finally:
    srv.shutdown()
