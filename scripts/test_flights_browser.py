"""Gryphons (plan 2.3): script-06/308-flights.js on the combined build, phone 390x844 and desktop 1366x768, isolated synthetic saves.
«Город» -> «Полёты»: known points with prices, one tap flies; the hero walks to the nearest master first; money and place change together at the landing;
less motion, no money, a closed page in the air, old and broken saves. Frames: test-results/flights."""
import functools, http.server, json, threading
from pathlib import Path
from playwright.sync_api import sync_playwright
from browser_test_page import settle

class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory='preview')); threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = 'http://127.0.0.1:%d/combined.html' % srv.server_port
KEY = 'azeroth-arms-hero-v1'
OUT = Path('test-results/flights'); OUT.mkdir(parents=True, exist_ok=True)
WORLD = json.loads(Path('src/generated/quest-data.json').read_text(encoding='utf-8'))
POINTS = json.loads(Path('src/generated/flight-paths.json').read_text(encoding='utf-8'))['points']
SEED = "(d)=>{const h=d.h;h.hxp.me=Battle.xpAt(h.level);localStorage.clear();localStorage.setItem(d.k,JSON.stringify({chars:[h],cur:h.id,hardcoreTold:true,sound:false,compAll:false}))}"
def hero(**more):
    return dict({'id': 'flight-1', 'name': 'Проверка', 'race': 'human', 'cls': 'warrior', 'level': 24, 'xpCurve': 2, 'hxp': {}, 'party': ['me'], 'specs': {'me': 'arms'}, 'items': {}, 'gear': {}, 'money': 1000,
                 'q': {}, 'zone': 'westfall', 'at': 'sentinel', 'explored': {k: 1 for k in WORLD['places']}, 'intro': {z['key']: 1 for z in WORLD['zones']}, 'onboarding': False, 'starterKit': 1, 'starterMeals': 1, 'tav': {'st': 0, 'coll': {}}}, **more)
SOME = {'ew_stormwind': 1, 'sentinel': 1, 'lakeshire': 1, 'dun_ironforge': 1, 'lm_thelsamar': 1}

# the flights are three times slower since 2026-12-28 (SLOW, src/core/flights.js); the test plays the ways at the old speed
QUICK = "(()=>{const a=Element.prototype.animate;Element.prototype.animate=function(){const x=a.apply(this,arguments);x.playbackRate=3;return x}})()"
with sync_playwright() as p:
    b = p.chromium.launch(); errors = []
    def page(**kw):
        c = b.new_context(**kw); c.add_init_script(QUICK); pg = c.new_page(); pg.on('pageerror', lambda e: errors.append(str(e))); pg.route('https://**/*', lambda r: r.abort()); pg.goto(URL, wait_until='load', timeout=180000); pg.set_default_timeout(15000); return pg
    def run(pg, name):
        saved = lambda: pg.evaluate("(k)=>JSON.parse(localStorage.getItem(k)).chars[0]", KEY)
        def login():
            pg.reload(wait_until='load'); pg.locator('#pa-enter').click(); pg.locator('#sel-enter').click(); pg.locator('#bnav').wait_for(state='visible'); pg.evaluate("()=>{Math.random=()=>.9}")
        def enter(h):
            pg.evaluate(SEED, {'h': h, 'k': KEY}); login()
        def menu():
            pg.locator('#az-services-toggle').click(); pg.locator('#az-services-menu').wait_for(state='visible')
        def window():
            menu(); pg.locator('#az-services-menu .az-svc-action', has_text='Полёты').click(); pg.locator('#flightsheet').wait_for(state='visible')
        row = lambda k: pg.locator('[data-fly="%s"]' % k); rows = lambda: pg.locator('[data-fly]').evaluate_all('l=>l.map(x=>x.dataset.fly)')
        at = lambda: (saved()['zone'], saved()['at'], saved()['money']); skip = pg.locator('#wm-cap')
        landed = lambda k: pg.wait_for_function("(d)=>JSON.parse(localStorage.getItem(d[0])).chars[0].at===d[1]", arg=[KEY, k], timeout=30000)
        # the list: known points but this one, the near first, the price of a flight with a change is the sum
        enter(hero(flights=SOME)); menu(); pg.wait_for_timeout(200); assert pg.evaluate("()=>[...document.querySelectorAll('.az-svc-action')].find(x=>x.textContent.includes('Полёты')).querySelector('svg path').getBoundingClientRect().width") > 0; pg.screenshot(path=str(OUT / ('town-%s.png' % name))); pg.keyboard.press('Escape'); window(); pg.wait_for_timeout(150); pg.screenshot(path=str(OUT / ('list-%s.png' % name)))
        assert rows() == ['ew_stormwind', 'lakeshire', 'dun_ironforge', 'lm_thelsamar'], rows(); text = pg.locator('#flightbody').inner_text(); assert 'Тор, Сторожевой холм' in text and 'Темнолесье' in text, text
        assert 'через Штормград, Стальгорн' in row('lm_thelsamar').inner_text(); boxes = [row(k).bounding_box() for k in rows()]; assert all(x['height'] >= 44 and x['x'] >= 0 and x['x'] + x['width'] <= pg.viewport_size['width'] for x in boxes), boxes
        assert pg.evaluate("()=>document.querySelector('#flightsheet .qs-in').scrollWidth<=document.querySelector('#flightsheet .qs-in').clientWidth")
        # one tap: the gryphon is on the world map, the money is still here; a page closed in the air loses nothing
        row('lm_thelsamar').click(); skip.wait_for(); assert len(pg.locator('.wm-route polyline').get_attribute('points').split()) > 80, 'the curves of the client'; assert 'Летим: Телсамар' in pg.locator('#wm-cap').inner_text() and pg.locator('#wm-me .me-flight').count() == 1; pg.wait_for_timeout(900); pg.screenshot(path=str(OUT / ('flight-%s.png' % name)))
        assert at() == ('westfall', 'sentinel', 1000), at(); login(); assert at() == ('westfall', 'sentinel', 1000)
        # the whole flight: place and money together, the hero stands on the new map, the head shows the money
        window(); row('ew_stormwind').click(); landed('ew_stormwind'); assert at() == ('elwynn', 'ew_stormwind', 890), at(); assert settle(pg).locator('#wmsheet').is_hidden() and pg.locator('#map').get_attribute('data-zone') == 'elwynn'
        head = pg.locator('#w-head').inner_text(); assert '90' in head, head
        # a flight with changes: 50 + 110; the button offers the next point of the route
        window(); row('lm_thelsamar').click(); assert skip.locator('button').inner_text().startswith('Сойти: '), skip.inner_text(); pg.screenshot(path=str(OUT / ('off-%s.png' % name))); landed('lm_thelsamar'); assert at() == ('lochmodan', 'lm_thelsamar', 730), at(); login(); assert at() == ('lochmodan', 'lm_thelsamar', 730)
        # «Сойти»: he lands at the next point and pays for the flown part; past it the button names the one after it; a direct flight has no button
        ME = "()=>{const r=document.querySelector('#wm-me').getBoundingClientRect();return [r.left,r.top]}"
        enter(hero(flights=SOME)); window(); off = skip.locator('button'); a, c, label = pg.evaluate("()=>{document.querySelector('[data-fly=lm_thelsamar]').click();const f=%s,b=document.querySelector('[data-walkstop]');document.querySelector('#wm-me').getAnimations()[0].currentTime=400;const a=f();b.click();return [a,f(),b.textContent]}" % ME); assert label == 'Сойти: Штормград', label; assert abs(a[0] - c[0]) < 2 and abs(a[1] - c[1]) < 2, ('the gryphon jumped', a, c)
        assert 'Летим: Штормград' in skip.inner_text() and off.count() == 0; landed('ew_stormwind'); assert at() == ('elwynn', 'ew_stormwind', 890), at(); assert settle(pg).locator('#wmsheet').is_hidden()
        enter(hero(flights=SOME)); window(); row('lm_thelsamar').click(); pg.wait_for_function("()=>{const b=document.querySelector('#wm-off button');return b&&b.textContent==='Сойти: Стальгорн'}"); off.click(); landed('dun_ironforge'); assert at() == ('dunmorogh', 'dun_ironforge', 840), at()
        enter(hero(flights=SOME)); window(); row('ew_stormwind').click(); skip.wait_for(); pg.wait_for_timeout(300); assert off.count() == 0; landed('ew_stormwind')
        # not at a master: the hero walks to the nearest one and flies; the visited point opens
        enter(hero(at='wf_elwynn', flights={'ew_stormwind': 1})); window(); assert 'Идти к: ' in pg.locator('#flightbody').inner_text() and rows() == ['ew_stormwind']; row('ew_stormwind').click()
        assert pg.locator('.wcap').inner_text().startswith('Идём: Тор, Сторожевой холм'); landed('ew_stormwind'); assert at()[2] == 890 and saved()['flights'] == {'ew_stormwind': 1, 'sentinel': 1}, saved()['flights']
        # from another tab
        enter(hero(flights=SOME)); pg.locator('#bnav [data-tab="hero"]').click(); window(); row('lakeshire').click(); landed('lakeshire'); assert at() == ('redridge', 'lakeshire', 790) and pg.locator('#w-map').is_visible()
        # no money and a point behind an unknown one are closed and say why
        enter(hero(money=109, hearth={'home': 'goldshire'}, flights={'ew_stormwind': 1, 'lakeshire': 1, 'lm_thelsamar': 1})); window(); assert row('ew_stormwind').is_disabled() and 'не хватает денег' in row('ew_stormwind').inner_text(); assert row('lm_thelsamar').is_disabled() and 'не открыт: Стальгорн' in row('lm_thelsamar').inner_text()
        pg.locator('#flightclose').click(); assert settle(pg).locator('#flightsheet').is_hidden(); window(); pg.keyboard.press('Escape'); assert settle(pg).locator('#flightsheet').is_hidden()
        # the hearthstone is stopped by the window, as by any other action
        pg.locator('[data-hearth]').click(); assert pg.locator('.hearth-cast').count() == 1; window(); assert pg.locator('.hearth-cast').count() == 0; pg.locator('#flightclose').click()
        # the first visit on foot opens the point and says so
        enter(hero(at='wf_elwynn', explored={}, flights={'ew_stormwind': 1})); pg.locator('[data-wm]').click(); pg.locator('[data-wmz="westfall"]').click()
        if pg.locator('.wcap').count() == 0: # the hero is in this zone: the world map only shows it
            enter(hero(zone='elwynn', at='goldshire', explored={}, flights={'ew_stormwind': 1})); pg.locator('[data-wm]').click(); pg.locator('[data-wmz="westfall"]').click()
        landed('sentinel'); toast = pg.locator('#gtoast').inner_text(); assert 'Открыто: Сторожевой холм' in toast and 'Новая точка полёта' in toast, toast; assert saved()['flights']['sentinel'] == 1
        # an old save and a broken one: visited places are open
        enter(hero(explored={'sentinel': 1, 'dw_town': 1})); window(); assert rows() == ['ew_stormwind', 'dw_town'], rows()
        enter(hero(flights='broken', explored={}, race='dwarf', zone='dunmorogh', at='dun_kharanos')); window(); assert rows() == [] and 'Лететь некуда' in pg.locator('#flightbody').inner_text()
        return enter, window, row, landed, at
    phone = page(viewport={'width': 390, 'height': 844}, device_scale_factor=2); run(phone, 'phone')
    pc = page(viewport={'width': 1366, 'height': 768}); run(pc, 'pc')
    # the wings (a flap is .75 s, a glide 4; browsers read the length of an ogg a little differently): flaps while the gryphon flies, none after the landing
    loud = page(viewport={'width': 390, 'height': 844}); loud.evaluate(SEED.replace('sound:false', 'sound:true'), {'h': hero(flights=SOME), 'k': KEY}); loud.reload(wait_until='load'); loud.locator('#pa-enter').click(); loud.locator('#sel-enter').click(); loud.locator('#bnav').wait_for(state='visible')
    loud.evaluate("()=>{Math.random=()=>.1;window.__flap=0;const P=AudioBufferSourceNode.prototype,a=P.start;P.start=function(){if(this.buffer.duration<1)__flap++;return a.apply(this,arguments)}}")
    loud.locator('#az-services-toggle').click(); loud.locator('#az-services-menu .az-svc-action', has_text='Полёты').click(); assert loud.evaluate('()=>__flap') == 0; loud.locator('[data-fly="lm_thelsamar"]').click(); loud.wait_for_function('()=>__flap>=3', timeout=8000)
    loud.wait_for_function("()=>document.querySelector('#wmsheet').hidden", timeout=30000); n = loud.evaluate('()=>__flap'); loud.wait_for_timeout(2000); assert loud.evaluate('()=>__flap') == n, 'silent on the ground'
    # every point is open: the list fits the narrow phone and the landscape one
    for w, h in ((320, 568), (844, 390)):
        phone.set_viewport_size({'width': w, 'height': h}); phone.evaluate(SEED, {'h': hero(flights={k: 1 for k in POINTS}), 'k': KEY}); phone.reload(wait_until='load'); phone.locator('#pa-enter').click(); phone.locator('#sel-enter').click()
        phone.locator('#az-services-toggle').click(); phone.locator('#az-services-menu .az-svc-action', has_text='Полёты').click(); assert phone.locator('[data-fly]:enabled').count() == 9; last = phone.locator('[data-fly]').last; last.scroll_into_view_if_needed(); x = last.bounding_box()
        assert x['x'] >= 0 and x['x'] + x['width'] <= w and x['y'] + x['height'] <= h, x; phone.screenshot(path=str(OUT / ('all-%d.png' % w)))
    # less motion: no flight across the map, the hero is there at once
    calm = page(viewport={'width': 390, 'height': 844}, reduced_motion='reduce'); calm.evaluate(SEED, {'h': hero(flights=SOME), 'k': KEY}); calm.reload(wait_until='load'); calm.locator('#pa-enter').click(); calm.locator('#sel-enter').click()
    calm.locator('#az-services-toggle').click(); calm.locator('#az-services-menu .az-svc-action', has_text='Полёты').click(); calm.locator('[data-fly="ew_stormwind"]').click()
    assert calm.locator('#wmsheet').is_hidden() and calm.evaluate("(k)=>JSON.parse(localStorage.getItem(k)).chars[0]", KEY)['at'] == 'ew_stormwind'
    assert not errors, errors
    b.close()
print('PASS flights in the browser')
