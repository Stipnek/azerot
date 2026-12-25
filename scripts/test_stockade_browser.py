"""The Stockade on the screen (owner 2026-12-24): the lobby (route, Bruegal's chance, loot by boss) and the rooms: every one shows its own client picture,
the phone one or the PC one, at 45% brightness, and its enemies with their own faces. The entrance is on the map of Elwynn, from level 15;
the six quests are taken, count every kill of the rooms at once and are turned in. Rooms are opened one by one from a shortened route; rules and numbers: test_stockade.cjs."""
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
            pg.evaluate("(d)=>{const h=d.h;h.party.forEach(k=>{h.hxp[k]=Battle.xpAt(25)});localStorage.clear();localStorage.setItem(d.k,JSON.stringify({chars:[h],cur:h.id,hardcoreTold:true,sound:false,compAll:true}))}", {'k': KEY, 'h': dict(HERO, at='ew_stockade')})
            pg.reload(wait_until='load'); pg.locator('#pa-enter').click(); pg.locator('#sel-enter').click(); pg.locator('#bnav [data-tab="map"]').wait_for(timeout=30000)
            pg.evaluate("(k)=>{const n=Battle.newRun;Battle.newRun=function(){const r=n.apply(this,arguments);r.rooms=[k];return r}}", room)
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
QUESTS = {'rr_stockade': [1], 'dw_stockade': [1], 'wt_stockade': [1], 'ew_uprising': [10, 8, 8], 'ew_bandanas': [10], 'ew_riots': [1]}
SAVED = "()=>JSON.parse(localStorage.getItem('%s')).chars[0]" % KEY

def quests(_):
    with sync_playwright() as p:
        b = p.chromium.launch(); errors = []
        def world(**o):
            pg = b.new_context(viewport=VIEWS['phone'], device_scale_factor=2).new_page(); pg.on('pageerror', lambda e: errors.append(str(e))); pg.route('https://**/*', lambda r: r.abort())
            pg.goto(URL + '?testspeed=256', wait_until='load', timeout=180000); h = dict(HERO, **o)
            pg.evaluate("(d)=>{const h=d.h;h.party.forEach(k=>{h.hxp[k]=Battle.xpAt(h.level)});localStorage.clear();localStorage.setItem(d.k,JSON.stringify({chars:[h],cur:h.id,hardcoreTold:true,sound:false,compAll:true}))}", {'k': KEY, 'h': h})
            pg.reload(wait_until='load'); pg.locator('#pa-enter').click(); pg.locator('#sel-enter').click(); pg.locator('#bnav [data-tab="map"]').wait_for(timeout=30000); pg.locator('#bnav [data-tab="map"]').click(); return pg
        # level 14: the door is closed as in Classic; the entrance is seen, no quest is offered yet
        pg = world(level=14); pg.locator('#dm-map-entry').click(); lobby = pg.locator('#dm-lobby[open]'); lobby.wait_for(); assert 'Вход с 15 уровня' in lobby.inner_text() and lobby.locator('[data-dm-start]').is_disabled(); pg.screenshot(path=str(out / 'level-14.png')); pg.context.close()
        # the gate offers its three quests; one is taken from the journal and leads to the lobby
        pg = world(); pg.screenshot(path=str(out / 'map.png')); pg.locator('#map [data-pl="ew_stormwind"]').click(); pg.locator('#jd [data-q]').first.wait_for()
        assert {'ew_uprising', 'ew_bandanas', 'ew_riots'} <= set(pg.evaluate("()=>[...document.querySelectorAll('#jd [data-q]')].map(e=>e.dataset.q)")); pg.screenshot(path=str(out / 'gate.png'))
        pg.locator('#jd [data-q="ew_uprising"]').click(); pg.screenshot(path=str(out / 'quest.png')); pg.locator('#q-take').click(); pg.locator('#q-fight').wait_for(timeout=30000)
        assert pg.evaluate(SAVED)['q']['ew_uprising'] == 1; pg.locator('#q-fight').click(); pg.locator('#dm-lobby[open]').wait_for(timeout=30000); assert pg.evaluate(SAVED)['at'] == 'ew_stockade'; pg.context.close()
        # one run with all six taken: enemies fall at the first blow, every bandana drops
        pg = world(q=dict({k: 1 for k in QUESTS}, wt_ironwar=3)); pg.evaluate("()=>{const B=Battle,make=B.createBattle;Math.random=()=>0;window.__fights=[];B.createBattle=function(o){const st=make(o);if(o.party.length>1){st.enemies.forEach(e=>{e.hp=1});__fights.push(st)}return st}}")
        pg.locator('#dm-map-entry').click(); pg.locator('[data-dm-start]').click()
        for n in range(8):
            pg.locator('#result:not([hidden])').wait_for(timeout=60000); text = pg.locator('#result').inner_text(); q = pg.evaluate(SAVED)
            if n == 0: assert '«Подавление бунта»: ' in text and 'Что происходит?' not in text and 'К следующему боссу' in text, text; pg.screenshot(path=str(out / 'between.png'))
            if n == 1: assert 'Задание «Что происходит?» выполнено.' in text and 'В следующую комнату' in text and q['q']['rr_stockade'] == 2, text; pg.screenshot(path=str(out / 'done.png'))
            if n < 7: pg.locator('#result').evaluate('e=>{e.hidden=true}'); pg.evaluate("()=>document.getElementById('rnext').click()")
        hero, kills = pg.evaluate(SAVED), pg.evaluate('()=>{const k={};__fights.forEach(s=>s.enemies.forEach(e=>{if(e.hp<=0)k[e.key]=(k[e.key]||0)+1}));return k}')  # an enemy that ran for help brings one more
        for k in ('rr_stockade', 'dw_stockade', 'wt_stockade', 'ew_bandanas', 'ew_riots'): assert hero['q'][k] == 2 and hero['qprog'][k] == QUESTS[k], (k, hero['q'], hero['qprog'])
        want = [kills['stockPrisoner'], kills['stockConvict'], kills['stockInsurgent']]; assert hero['q']['ew_uprising'] == 1 and hero['qprog']['ew_uprising'] == [min(a, b) for a, b in zip(want, QUESTS['ew_uprising'])], (hero['qprog'], kills)
        # turn-in at the gate: Classic money and experience, once
        pg.locator('#back').click(); pg.locator('#map [data-pl="ew_stormwind"]').click(); pg.locator('#jd [data-q="ew_riots"]').click(); before = pg.evaluate(SAVED); pg.locator('#q-turn').click()
        pg.wait_for_function("()=>JSON.parse(localStorage.getItem('%s')).chars[0].q.ew_riots===3" % KEY, timeout=30000); after = pg.evaluate(SAVED)
        assert after['money'] - before['money'] == 2500 and after['hxp']['me'] > before['hxp']['me'], (before['money'], after['money'])
        assert not errors, errors; b.close(); return 'quests'
try:
    with ThreadPoolExecutor(3) as pool:
        jobs = [pool.submit(check, k) for k in VIEWS] + [pool.submit(quests, None)]; print('ok', [j.result() for j in jobs])
finally:
    srv.shutdown()
print('Stockade browser test passed.')
