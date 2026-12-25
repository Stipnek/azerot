"""The Stockade on the screen (owner 2026-12-24): the lobby (route, Bruegal's chance, loot by boss) and the rooms: every one shows its own client picture,
the phone one or the PC one, at 45% brightness, and its enemies with their own faces. The entrance is set by hand: Battle.DUNGEONS.stockade.at.
Rooms are opened one by one from a shortened route; rules and numbers: test_stockade.cjs."""
import functools, http.server, json, threading
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from playwright.sync_api import sync_playwright

class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=str(Path(__file__).resolve().parents[1] / 'preview')))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = 'http://127.0.0.1:%d/combined.html' % srv.server_port
KEY = 'azeroth-arms-hero-v1'
out = Path('test-results/stockade'); out.mkdir(parents=True, exist_ok=True)
HERO = {'id': 'st-1', 'name': 'Проверка', 'race': 'human', 'cls': 'warrior', 'level': 25, 'xpCurve': 2, 'hxp': {}, 'party': ['me', 'priest', 'mage', 'rogue', 'hunter'], 'specs': {'me': 'prot'}, 'items': {}, 'gear': {},
        'money': 0, 'q': {}, 'zone': 'elwynn', 'at': 'ew_stormwind', 'intro': {'elwynn': 1, 'westfall': 1}, 'onboarding': False, 'starterKit': 1, 'tav': {'st': 0, 'coll': {}}}
ROOMS = ['stock_hall', 'stock_targorr', 'stock_north', 'stock_ward', 'stock_south', 'stock_kam', 'stock_hamhock', 'stock_thredd', 'stock_bruegal']
VIEWS = {'phone': {'width': 412, 'height': 915}, 'pc': {'width': 1440, 'height': 810}}
SCENE = """()=>{const p=document.querySelector('.scene-room'),i=p.querySelector('img');return i.complete&&i.naturalWidth?{w:i.naturalWidth,h:i.naturalHeight,filter:getComputedStyle(i).filter+getComputedStyle(p).filter,src:i.currentSrc.length+i.currentSrc.slice(-80)}:null}"""

def check(kind):
    with sync_playwright() as p:
        b = p.chromium.launch(); errors, seen = [], set()
        pg = b.new_context(viewport=VIEWS[kind]).new_page(); pg.on('pageerror', lambda e: errors.append(str(e))); pg.route('https://**/*', lambda r: r.abort())
        pg.goto(URL, wait_until='load', timeout=180000)
        for room in ROOMS:
            pg.evaluate("(d)=>{const h=d.h;h.party.forEach(k=>{h.hxp[k]=Battle.xpAt(25)});localStorage.clear();localStorage.setItem(d.k,JSON.stringify({chars:[h],cur:h.id,hardcoreTold:true,sound:false,compAll:true}))}", {'k': KEY, 'h': HERO})
            pg.reload(wait_until='load'); pg.locator('#pa-enter').click(); pg.locator('#sel-enter').click(); pg.locator('#bnav [data-tab="map"]').wait_for(timeout=30000)
            pg.evaluate("(k)=>{Battle.DUNGEONS.stockade.at='ew_stormwind';const n=Battle.newRun;Battle.newRun=function(){const r=n.apply(this,arguments);r.rooms=[k];return r}}", room)
            pg.locator('#bnav [data-tab="map"]').click(); pg.locator('#dm-map-entry').click(); lobby = pg.locator('#dm-lobby[open]'); lobby.wait_for()
            if room == ROOMS[0]:
                text = ' '.join(lobby.inner_text().split()); assert 'Тюрьма Штормграда' in text and '8 основных боёв' in text and 'если встретится' in text, text
                lobby.locator('nav button', has_text='Боссы').click(); text = ' '.join(lobby.inner_text().split())
                assert 'встречается в 20% походов' in text and 'Базиль Тредд 29 ур.' in text and 'Таргорр Ужасный 24 ур.' in text, text
                lobby.locator('nav button', has_text='Добыча').click(); assert lobby.locator('[data-dm-loot] details').count() == 6, 'loot of the six bosses only'
                pg.screenshot(path=str(out / (kind + '-lobby.png')))
            lobby.locator('[data-dm-start]').click(); pg.locator('.scene-room img').first.wait_for(timeout=30000)
            s = pg.wait_for_function(SCENE, timeout=30000).json_value()
            assert (s['h'] > s['w']) == (kind == 'phone'), (room, s['w'], s['h']); assert 'brightness(0.45)' in s['filter'], (room, s['filter']); seen.add(s['src'])
            pg.screenshot(path=str(out / (kind + '-' + room + '.png')))
        assert len(seen) == len(ROOMS), 'every room has its own picture'; assert not errors, errors
        b.close(); return kind
try:
    with ThreadPoolExecutor(2) as pool: print('ok', list(pool.map(check, VIEWS)))
finally:
    srv.shutdown()
print('Stockade browser test passed.')
