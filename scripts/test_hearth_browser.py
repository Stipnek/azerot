"""The hearthstone (owner 2026-12-26): script-06/189-hearth.js on the combined build, phone 390x844 and desktop 1366x768, isolated synthetic saves.
A tap casts 10 seconds and brings the hero home without a road; another action or a tap on «Отмена» stops the cast and spends nothing; 15 minutes of cooldown lives through a reload
and through a changed clock; a home is set in a tavern; the stone does not open places; no pin of any map stays out of reach under the button. Frames: test-results/hearth."""
import functools, http.server, json, threading, time
from pathlib import Path
from playwright.sync_api import sync_playwright

class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory='preview')); threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = 'http://127.0.0.1:%d/combined.html?testentry=1' % srv.server_port
KEY = 'azeroth-arms-hero-v1'
OUT = Path('test-results/hearth'); OUT.mkdir(parents=True, exist_ok=True)
WORLD = json.loads(Path('src/generated/quest-data.json').read_text(encoding='utf-8'))
SEED = "(d)=>{const h=d.h;h.hxp.me=Battle.xpAt(h.level);if(d.used!==null){h.hearth=h.hearth||{};h.hearth.used=Date.now()-d.used*900e3}localStorage.clear();localStorage.setItem(d.k,JSON.stringify({chars:[h],cur:h.id,hardcoreTold:true,sound:false,compAll:false,allQ:true}))}"
def hero(**more):
    return dict({'id': 'hearth-1', 'name': 'Проверка', 'race': 'human', 'cls': 'warrior', 'level': 24, 'xpCurve': 2, 'hxp': {}, 'party': ['me'], 'specs': {'me': 'arms'}, 'items': {}, 'gear': {}, 'money': 0,
                 'q': {}, 'zone': 'westfall', 'at': 'sentinel', 'explored': {'goldshire': 1}, 'intro': {z['key']: 1 for z in WORLD['zones']}, 'onboarding': False, 'starterKit': 1, 'starterMeals': 1, 'tav': {'st': 0, 'coll': {}}}, **more)
GOLD = {'home': 'goldshire'}

with sync_playwright() as p:
    b = p.chromium.launch(); c = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2); pg = c.new_page(); errors = []
    pg.on('pageerror', lambda e: errors.append(str(e))); pg.route('https://**/*', lambda r: r.abort()); pg.goto(URL, wait_until='load', timeout=180000); pg.set_default_timeout(15000)
    saved = lambda: pg.evaluate("(k)=>JSON.parse(localStorage.getItem(k)).chars[0]", KEY)
    def login():
        pg.reload(wait_until='load'); pg.locator('#pa-enter').click(); pg.locator('#sel-enter').click(); pg.locator('#bnav').wait_for(state='visible'); pg.evaluate("()=>{Math.random=()=>.9}")
    def enter(h, used=None):
        pg.evaluate(SEED, {'h': h, 'k': KEY, 'used': used}); login()
    stone, cast, home = pg.locator('[data-hearth]'), pg.locator('.hearth-cast'), pg.locator('[data-hearth-home]')
    text = lambda: stone.inner_text().replace('\n', ' '); toast = lambda: pg.locator('#gtoast').inner_text().replace('\n', ' ')
    where = lambda: (saved()['zone'], saved().get('at'))
    # an old save in a tavern: the tavern is the home; elsewhere — the inn of the start zone. The button is big enough
    enter(hero()); assert text() == 'Сторожевой холм' and home.count() == 0, text(); stone.click(); assert 'вы здесь' in toast(), toast(); assert cast.count() == 0
    enter(hero(at='wf_elwynn')); assert text() == 'Златоземье', text(); box = stone.bounding_box(); assert box['height'] >= 44 and box['x'] + box['width'] <= 390, box
    # the full cast: 10 seconds, home, no new place opened, 15 minutes of cooldown, the rest starts, the health stays as it was
    enter(hero(explored={}, hearth=GOLD)); xp = saved()['hxp']['me']; stone.click(); t0 = time.time(); assert 'Возвращение: Златоземье' in cast.inner_text(); pg.wait_for_timeout(5000)
    pg.screenshot(path=str(OUT / 'cast-phone.png')); assert where() == ('westfall', 'sentinel'); cast.wait_for(state='detached'); assert 9 < time.time() - t0 < 12, time.time() - t0
    s = saved(); assert (s['zone'], s['at']) == ('elwynn', 'goldshire') and s['hxp']['me'] == xp and not s['explored'].get('goldshire'), (s['zone'], s['at'], s['explored']); assert abs(s['hearth']['used'] - pg.evaluate('()=>Date.now()')) < 5000
    assert text() == 'Златоземье 15 мин' and pg.locator('#map').get_attribute('data-zone') == 'elwynn' and 'отдыхаете' in pg.locator('#w-head [data-xpbar]').inner_text(), text(); pg.screenshot(path=str(OUT / 'home-phone.png'))
    stone.click(); assert 'Готов через 15 мин' in toast() and cast.count() == 0, toast(); login(); assert text() == 'Златоземье 15 мин', text()
    # «Отмена», a second tap, another tab, a trip, the world map: the cast is over, nothing is spent. The zoom does not stop it
    enter(hero(hearth=GOLD))
    for act in ('[data-hearth-stop]', '[data-hearth]', '#bnav [data-tab="hero"]', '[data-wm]'):
        stone.click(); assert cast.count() == 1, act; pg.locator('.mzb [data-mz="1"]').click(); assert cast.count() == 1; pg.locator('.mzb [data-mz="-1"]').click(); pg.locator(act).first.click(); assert cast.count() == 0, act
        if 'tab' in act: pg.locator('#bnav [data-tab="map"]').click()
        if 'wm' in act: pg.locator('#wmclose').click()
    assert where() == ('westfall', 'sentinel') and not saved()['hearth']['used'] and text() == 'Златоземье', saved()['hearth']
    # a reload in the middle of the cast spends nothing
    stone.click(); login(); assert cast.count() == 0 and text() == 'Златоземье'
    # the cast cannot be skipped: one button, «Отмена»
    stone.click(); assert cast.locator('button').all_inner_texts() == ['Отмена']; pg.wait_for_function("(k)=>JSON.parse(localStorage.getItem(k)).chars[0].at==='goldshire'", arg=KEY, timeout=60000); assert where() == ('elwynn', 'goldshire') and saved()['hearth']['used'] > 0
    # on the road the button is away; the road leads on after a stopped cast
    enter(hero(hearth=GOLD)); pg.evaluate("()=>{document.querySelector('[data-wm]').click();document.querySelector('[data-wmz=\"elwynn\"]').click()}"); pg.locator('[data-zgo]').click();
    pg.locator('.wcap').first.wait_for(); assert not stone.is_visible(); pg.wait_for_function("(k)=>JSON.parse(localStorage.getItem(k)).chars[0].at==='goldshire'", arg=KEY, timeout=60000); assert not saved()['hearth']['used']
    # a hero stopped between places (a lost ambush) can go home
    enter(hero(at=None, pos={'x': 50, 'y': 40}, hearth=GOLD)); stone.click(); pg.wait_for_function("(k)=>JSON.parse(localStorage.getItem(k)).chars[0].at==='goldshire'", arg=KEY, timeout=60000); assert where() == ('elwynn', 'goldshire')
    # the clock (15 minutes): 5 minutes ago — 10 left; 15 minutes ago — ready; back — 15 minutes, not longer, and written down
    enter(hero(hearth=GOLD), 1 / 3); assert text() == 'Златоземье 10 мин', text(); enter(hero(hearth=GOLD), 1.01); assert text() == 'Златоземье'
    enter(hero(hearth=GOLD), -500); assert text() == 'Златоземье 15 мин' and saved()['hearth']['used'] <= pg.evaluate('()=>Date.now()'), text()
    # a new home: in a tavern and in Stormwind; not in the prison, not on the road, not on the map of another zone; the cooldown stays
    enter(hero(hearth=GOLD), 1 / 3); pg.screenshot(path=str(OUT / 'inn-phone.png')); assert home.bounding_box()['height'] >= 44; home.click(); h = saved()['hearth']; assert h['home'] == 'sentinel' and h['used'] > 0 and home.count() == 0 and 'Новый дом: Сторожевой холм' in toast(), h
    assert text() == 'Сторожевой холм 10 мин', text(); login(); assert saved()['hearth']['home'] == 'sentinel'
    for zone, at, n in (('elwynn', 'ew_stormwind', 1), ('elwynn', 'ew_stockade', 0), ('dunmorogh', 'dun_ironforge', 1), ('westfall', 'wf_elwynn', 0), ('tirisfal', 'tg_brill', 0)):
        enter(hero(zone=zone, at=at, hearth=GOLD)); assert home.count() == n, at
    # a mage has both; nothing overlaps on the narrow phone, in landscape and on the desktop
    for w, hh in ((320, 568), (390, 844), (844, 390), (1366, 768)):
        pg.set_viewport_size({'width': w, 'height': hh}); enter(hero(cls='mage', specs={'me': 'fire'}, zone='stranglethorn', at='st_booty', hearth={'home': 'sentinel'}), .1); pg.wait_for_timeout(300)
        r = [pg.locator(q).bounding_box() for q in ('[data-wm]', '[data-teleport-list]', '[data-hearth]', '[data-hearth-home]')]
        for a, d in zip(r, r[1:]): assert a['y'] + a['height'] <= d['y'] and d['x'] >= 0 and d['x'] + d['width'] <= w, (w, r)
        m = pg.locator('.mzb').bounding_box(); assert all(x['x'] >= m['x'] + m['width'] for x in r), (w, m, r); pg.screenshot(path=str(OUT / ('mage-%d.png' % w)))
        pg.locator('[data-teleport-list]').click(); r = [x.bounding_box() for x in pg.locator('.map-side .btn').all()]; v = pg.locator('#mapv').bounding_box(); assert len(r) == 3 and all(m['x'] + m['width'] <= x['x'] and x['y'] + x['height'] <= v['y'] + v['height'] for x in r), (w, r, v); pg.screenshot(path=str(OUT / ('mage-cities-%d.png' % w)))
    # every place of every map can be moved out from under the stone (the widest name)
    hidden = {}
    for w, hh in ((390, 844), (1366, 768)):
        pg.set_viewport_size({'width': w, 'height': hh})
        for z in WORLD['zones']:
            at = z['entry']; enter(hero(zone=z['key'], at=at, hearth={'home': 'sentinel'}), .1); pg.wait_for_timeout(120)
            bad = pg.evaluate("""(pl)=>{const sc=document.querySelector('#mapsc'),m=document.querySelector('#map'),q=document.querySelector('[data-hearth]').getBoundingClientRect();sc.scrollLeft=1e6;sc.scrollTop=0;
              const r=m.getBoundingClientRect();return pl.filter(p=>{const x=r.left+r.width*p.x/100,y=r.top+r.height*p.y/100;return x>q.left&&x<q.right&&y>q.top&&y<q.bottom}).map(p=>p.name)}""", [v for v in WORLD['places'].values() if v['z'] == z['key']])
            if bad: hidden['%s %d' % (z['key'], w)] = bad
    assert not hidden, hidden
    pg.set_viewport_size({'width': 1366, 'height': 768}); enter(hero(hearth=GOLD)); pg.screenshot(path=str(OUT / 'inn-pc.png')); stone.click(); pg.wait_for_timeout(5000); pg.screenshot(path=str(OUT / 'cast-pc.png'))
    cast.wait_for(state='detached'); pg.screenshot(path=str(OUT / 'home-pc.png'))
    # its sounds (spell 8690): the reading loops until «Отмена» or the arrival; the arrival is two more; «Звук» off — silence
    LISTEN = "()=>{window.__snd=[];const P=AudioBufferSourceNode.prototype,a=P.start,z=P.stop;P.start=function(){const x={loop:this.loop,sec:+this.buffer.duration.toFixed(1),on:true};__snd.push(x);this.__x=x;return a.apply(this,arguments)};P.stop=function(){if(this.__x)this.__x.on=false;return z.apply(this,arguments)}}"
    def loud(on):
        enter(hero(hearth=GOLD)); pg.evaluate("(d)=>{const s=JSON.parse(localStorage.getItem(d.k));s.sound=d.on;localStorage.setItem(d.k,JSON.stringify(s))}", {'k': KEY, 'on': on}); login(); pg.evaluate(LISTEN); stone.click()
    read = lambda: [x for x in pg.evaluate('()=>__snd') if x['loop'] and x['sec'] == 4.1]
    loud(True); pg.wait_for_function('()=>__snd.some(x=>x.loop&&x.on)'); pg.locator('[data-hearth-stop]').click(); pg.wait_for_timeout(200); assert len(read()) == 1 and not read()[0]['on'], read()
    stone.click(); pg.wait_for_timeout(600); n = len(pg.evaluate('()=>__snd')); pg.wait_for_function("()=>__snd.some(x=>x.sec>.5&&x.sec<.8)&&__snd.some(x=>x.sec===3)"); assert len(read()) == 2 and not any(x['on'] for x in read()), read()
    loud(False); pg.wait_for_timeout(800); assert read() == []
    assert not errors, errors
    b.close()
print('PASS the hearthstone in the browser')
