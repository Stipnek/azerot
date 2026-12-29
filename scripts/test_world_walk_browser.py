"""Walking between zones (owner 2026-12-23: «ходьба по всей карте, а не тп с одной карты на другую»): a zone chosen on the world map is reached
on foot — along the road to the crossing, over the border at the same spot, on to the zone's main place; lands without a zone file are walked
on the continent map. «Остановиться» leaves the hero on the road, «Повернуть назад» between the zones brings him back (owner 2026-12-27); an ambush stops it and the trip goes on after the fight."""
import functools, http.server, threading
from pathlib import Path
from playwright.sync_api import sync_playwright
from browser_test_page import settle

class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=str(Path(__file__).resolve().parents[1] / 'preview')))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = 'http://127.0.0.1:%d/combined.html?testspeed=256&ambush=1' % srv.server_port
KEY = 'azeroth-arms-hero-v1'
ZONES = ['elwynn', 'westfall', 'lochmodan', 'redridge', 'duskwood', 'wetlands_route', 'tirisfal', 'hillsbrad', 'alterac', 'arathi', 'stranglethorn', 'dunmorogh', 'badlands', 'teldrassil', 'darkshore', 'moonglade']
out = Path('test-results/world-walk'); out.mkdir(parents=True, exist_ok=True)
def hero(zone, at):
    return {'id': 'ww-1', 'name': 'Странник', 'race': 'human', 'cls': 'warrior', 'level': 24, 'xpCurve': 2, 'hxp': {}, 'party': ['me'], 'specs': {'me': 'arms'},
            'items': {}, 'gear': {}, 'money': 0, 'q': {}, 'zone': zone, 'at': at, 'intro': {z: 1 for z in ZONES}, 'onboarding': False, 'starterKit': 1, 'tav': {'st': 0, 'coll': {}}}
SAVED = "()=>{const d=JSON.parse(localStorage.getItem('%s'));const c=d.chars.find(c=>c.id===d.cur);return [c.zone,c.at]}" % KEY
STATE = """()=>{const m=document.querySelector('#me'),w=document.querySelector('#wmsheet.walking #wm-me'),e=w||m;if(!e)return null;const p=e.parentElement.getBoundingClientRect(),r=e.getBoundingClientRect();
 return {on:w?'world':document.querySelector('#map').dataset.zone,x:(r.left+r.width/2-p.left)/p.width*100,y:(r.top+r.height/2-p.top)/p.height*100,walk:!!document.querySelector('#mapui .wcap, #wm-cap')}}"""
def enter(pg, h, rnd=0.9, **s):
    pg.goto(URL, wait_until='load', timeout=180000)
    pg.evaluate("(d)=>{const h=d.h;h.hxp.me=Battle.xpAt(h.level);localStorage.clear();localStorage.setItem(d.k,JSON.stringify(Object.assign({chars:[h],cur:h.id,hardcoreTold:true,sound:false,compAll:false},d.s)))}", {'k': KEY, 'h': h, 's': s})
    pg.reload(wait_until='load'); pg.locator('#pa-enter').click(); pg.locator('#sel-enter').click(); pg.locator('#bnav [data-tab="map"]').click()
    pg.evaluate("(r)=>{Math.random=()=>r}", rnd)
def choose(pg, zone):
    pg.locator('[data-wm]').first.click(); pg.wait_for_timeout(200); pg.evaluate("(z)=>{document.querySelector('[data-wmz=\"'+z+'\"]').click();document.querySelector('[data-zgo]')?.click();}", zone)
def follow(pg, limit, shot=None):
    """Sample the hero until the trip ends: the maps he crossed, in order, and his steps on each of them."""
    seen = []
    for i in range(limit * 10):
        s = pg.evaluate(STATE)
        if s and not s['walk'] and i > 3: return seen
        if s and s['walk']:
            if not seen or seen[-1][0] != s['on']:
                seen.append((s['on'], []))
                if shot: pg.wait_for_timeout(900); pg.screenshot(path=str(out / ('%s-%d-%s.png' % (shot, len(seen), s['on']))))
            seen[-1][1].append((s['x'], s['y']))
        pg.wait_for_timeout(100)
    raise AssertionError('the trip did not end: ' + str([z for z, _ in seen]))
try:
    with sync_playwright() as p:
        b = p.chromium.launch(); errors = []
        def page():
            pg = b.new_context(viewport={'width': 412, 'height': 915}, device_scale_factor=2).new_page()
            pg.on('pageerror', lambda e: errors.append(str(e))); pg.route('https://**/*', lambda r: r.abort()); return pg
        pg = page(); enter(pg, hero('elwynn', 'goldshire'))
        # the world map: the Classic picture, the hero stands on it in Elwynn
        pg.locator('[data-wm]').first.click(); pg.wait_for_timeout(400); pg.screenshot(path=str(out / 'world.png'))
        assert 'webp' in pg.evaluate("()=>getComputedStyle(document.querySelector('.wm-land')).backgroundImage")
        x, y = pg.evaluate("()=>{const e=document.querySelector('#wm-me');return [parseFloat(e.style.left),parseFloat(e.style.top)]}")
        assert 34 < x < 39 and 70 < y < 74, ('hero on the world map', x, y)
        pg.locator('#wmclose').click()
        # a zone is only opened, as in Classic: the hero stands where he stood; the quests he has not reached are listed as closed, with what they wait for (owner 2026-12-28)
        ZONE = "()=>[document.querySelector('#map').dataset.zone,!!document.querySelector('#me'),document.querySelectorAll('#jl .jq.lock').length]"
        look = lambda z: (pg.locator('[data-wm]').first.click(), pg.wait_for_timeout(200), pg.evaluate("(z)=>document.querySelector('[data-wmz=\"'+z+'\"]').click()", z), pg.wait_for_timeout(200))
        look('badlands'); seen = pg.evaluate(ZONE); assert seen[0] == 'badlands' and not seen[1] and seen[2] > 5 and pg.evaluate(SAVED) == ['elwynn', 'goldshire'], seen
        pg.locator('#jhandle').click(); row = pg.locator('#jl .jq.lock').first; wait = row.locator('small').inner_text(); assert 'уровня' in wait or 'осле' in wait, wait
        row.click(); card = pg.locator('#jd').inner_text(); assert 'пока закрыт' in card and wait in card and 'Награда' in card and pg.locator('#q-take').count() == 0, card; pg.screenshot(path=str(out / 'look.png'))
        pg.keyboard.press('Escape'); pg.locator('#qsheet').wait_for(state='hidden'); pg.locator('#jhandle').click(); pg.locator('[data-zhome]').click(); assert pg.evaluate(ZONE) == ['elwynn', True, 0], pg.evaluate(ZONE)
        look('westfall'); pg.locator('.mzb [data-mz="0"]').click(); assert pg.evaluate(ZONE)[:2] == ['elwynn', True], pg.evaluate(ZONE)
        # next zone: Goldshire - the bridge - Sentinel Hill, no jump at the border
        choose(pg, 'westfall'); seen = follow(pg, 40, 'near')
        assert [z for z, _ in seen] == ['elwynn', 'westfall'], [z for z, _ in seen]
        assert pg.evaluate(SAVED) == ['westfall', 'sentinel'], pg.evaluate(SAVED)
        a, c = seen[0][1], seen[1][1]
        assert abs(a[-1][0] - 21) < 6 and abs(a[-1][1] - 80.5) < 6, ('left Elwynn by the road to the bridge', a[-1])
        assert abs(c[0][0] - 63) < 8 and abs(c[0][1] - 17) < 12, ('entered Westfall at the bridge', c[0])
        for _, pts in seen:
            assert max(((q[0] - r[0]) ** 2 + (q[1] - r[1]) ** 2) ** .5 for r, q in zip(pts[1:], pts[2:])) < 15, 'the hero walks, he does not jump'
        # far zone: the Deeprun Tram on the continent map, Dun Morogh and Loch Modan on their own maps, then Dun Algaz
        pg = page(); enter(pg, hero('elwynn', 'goldshire')); choose(pg, 'wetlands_route'); seen = follow(pg, 90, 'far')
        assert [z for z, _ in seen] == ['elwynn', 'world', 'dunmorogh', 'lochmodan', 'world', 'wetlands_route'], [z for z, _ in seen]
        assert pg.evaluate(SAVED) == ['wetlands_route', 'wt_inn'] and settle(pg).locator('#wmsheet').is_hidden(), pg.evaluate(SAVED)
        # stop: the whole trip is off on the zone map; between the zones he turns back to where he left his zone; then a new trip goes on
        pg = page(); enter(pg, hero('alterac', 'al_gallows')); choose(pg, 'elwynn'); pg.wait_for_timeout(500); pg.locator('#mapv [data-walkstop]').click(); pg.wait_for_timeout(1500)
        assert pg.evaluate(SAVED) == ['alterac', None] and not pg.evaluate(STATE)['walk'], pg.evaluate(SAVED)
        pg = page(); enter(pg, hero('lochmodan', 'lm_gate')); choose(pg, 'wetlands_route'); turn = pg.locator('#wm-cap [data-walkstop]'); turn.wait_for(timeout=30000); assert turn.inner_text() == 'Повернуть назад'; pg.wait_for_timeout(400); pg.screenshot(path=str(out / 'turn.png')); turn.click()
        assert 'Идём назад' in pg.locator('#wm-cap').inner_text() and turn.count() == 0; pg.locator('#wmsheet').wait_for(state='hidden', timeout=20000); pg.wait_for_timeout(500); back = pg.evaluate(SAVED)
        assert back[0] == 'lochmodan' and back[1] and not pg.evaluate(STATE)['walk'], back
        choose(pg, 'wetlands_route'); follow(pg, 40); assert pg.evaluate(SAVED) == ['wetlands_route', 'wt_inn'], pg.evaluate(SAVED)
        # ambush: the trip stops for the fight, then goes on to the chosen zone
        pg = page(); enter(pg, hero('elwynn', 'westbrook'), ambTest=True); choose(pg, 'westfall'); pg.locator('#battle:not([hidden])').wait_for(timeout=20000)
        assert pg.evaluate(SAVED)[0] == 'elwynn', 'the ambush is met on the way, before the border'
        assert not errors, errors
        b.close()
    print('World walk passed: Classic continent map with the hero on it, Elwynn - Westfall by the bridge without a jump, Elwynn - the tram - Dun Morogh - Loch Modan - Wetlands, a stop on the road, a turn back between the zones, an ambush on the way.')
finally:
    srv.shutdown()
