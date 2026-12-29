"""Rare enemies on the map (script-06/307-rare-enemies.js) on the combined build, phone 390x844 and desktop 1366x768, isolated synthetic saves, the clock set by
the test, fights with a fixed seed. The mark stands only while the enemy is there, covers no quest and no other mark; its window, the walk, the fight, the experience and
the Classic loot; after the win it is gone for the whole respawn, through a reload; a lost fight changes nothing; quests and an old save stay as they were.
Rules and data: test_rare_enemies.cjs. Frames: test-results/rare-enemies."""
import functools, http.server, json, threading
from pathlib import Path
from playwright.sync_api import sync_playwright
from browser_test_page import settle

class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=str(Path(__file__).resolve().parents[1] / 'preview')))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = 'http://127.0.0.1:%d/combined.html?testspeed=256&testwalk=8' % srv.server_port
KEY, OUT = 'azeroth-arms-hero-v1', Path('test-results/rare-enemies'); OUT.mkdir(parents=True, exist_ok=True)
WORLD = json.loads(Path('src/generated/quest-data.json').read_text(encoding='utf-8'))
DATA = json.loads(Path('src/generated/rare-enemies.json').read_text(encoding='utf-8'))
START = 1798000000000  # any moment: the test looks for the next one it needs
# the first quarter of an hour after d.from when d.on stand on the map of their zones and d.off do not
FIND = "(d)=>{for(let t=d.from;;t+=9e5)if(d.on.every(k=>Battle.rareSpawns.spot(k,Battle.rares[k],{},t)>=0)&&d.off.every(k=>Battle.rareSpawns.spot(k,Battle.rares[k],{},t)<0))return t}"
SEEDED = "()=>{let n=7;Math.random=()=>{n=(n*16807)%2147483647;return n/2147483647};const o=Battle.createBattle;Battle.createBattle=(a)=>o(Object.assign({},a,{seed:11}))}"
OVERLAPS = """()=>{const b=[...document.querySelectorAll('#map .qn, #map .az-gather, #map .inn')].map(e=>{const r=e.getBoundingClientRect();return {rare:e.classList.contains('rare'),x:r.x+r.width/2,y:r.y+r.height/2,r:Math.max(r.width,r.height)/2,name:e.getAttribute('aria-label')}});
 const bad=[];b.forEach((a,i)=>b.forEach((c,j)=>{if(a.rare&&(j<i||!c.rare)&&Math.hypot(a.x-c.x,a.y-c.y)<a.r+c.r-1.5)bad.push(a.name+' / '+c.name)}));return bad}"""
def hero(**more):
    return dict({'id': 'rare-1', 'name': 'Проверка', 'race': 'human', 'cls': 'warrior', 'level': 16, 'xpCurve': 2, 'hxp': {}, 'party': ['me'], 'specs': {'me': 'arms'}, 'items': {}, 'gear': {}, 'money': 0,
                 'q': {}, 'zone': 'elwynn', 'at': 'goldshire', 'explored': {k: 1 for k in WORLD['places']}, 'intro': {z['key']: 1 for z in WORLD['zones']}, 'onboarding': False, 'starterKit': 1, 'starterMeals': 1, 'tav': {'st': 0, 'coll': {}}}, **more)

def check(p, kind, w, h, scale):
    b = p.chromium.launch(); c = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=scale); pg = c.new_page(); errors = []
    pg.on('pageerror', lambda e: errors.append(str(e))); pg.route('https://**/*', lambda r: r.abort()); pg.goto(URL, wait_until='load', timeout=180000); pg.set_default_timeout(30000)
    saved = lambda: pg.evaluate("(k)=>JSON.parse(localStorage.getItem(k)).chars[0]", KEY)
    shot = lambda name: (pg.wait_for_timeout(350), pg.screenshot(path=str(OUT / f'{name}-{kind}.png')))
    marks = lambda: pg.locator('#map .qn.rare').evaluate_all('l=>l.map(e=>e.dataset.rare)')
    def login():
        pg.reload(wait_until='load'); pg.evaluate(SEEDED); pg.locator('#pa-enter').click(); pg.locator('#sel-enter').click(); pg.locator('#bnav').wait_for(state='visible')
        pg.locator('#bnav [data-tab="map"]').click()
    def enter(d, at):
        pg.clock.set_fixed_time(at / 1000)
        pg.evaluate("(d)=>{const h=d.h;h.hxp.me=Battle.xpAt(h.level);localStorage.clear();localStorage.setItem(d.k,JSON.stringify({chars:[h],cur:h.id,hardcoreTold:true,sound:false,compAll:false,allQ:true}))}", {'h': d, 'k': KEY}); login()
    when = lambda on, off=(), after=START: pg.evaluate(FIND, {'on': list(on), 'off': list(off), 'from': after})
    THUROS, GRUFF = 'rare_thuros', 'rare_gruff'; mark = lambda k: pg.locator(f'#map [data-rare="{k}"]')

    # nobody there — no mark; there — the mark in its own place, with its face, covering nothing
    enter(hero(), when([], [k for k, r in DATA['rares'].items() if r['zone'] == 'elwynn'])); assert marks() == [], marks()
    here = when([THUROS, GRUFF]); enter(hero(), here); assert {THUROS, GRUFF} <= set(marks()), marks()
    assert 'rares' not in hero() and saved().get('rares') in (None, {}), 'an old save opens'
    spot = pg.evaluate("(k)=>Battle.rareSpawns.spot(k,Battle.rares[k],{},Date.now())", THUROS)
    assert mark(THUROS).evaluate('e=>[parseFloat(e.style.left),parseFloat(e.style.top)]') == DATA['rares'][THUROS]['spots'][spot]
    assert mark(THUROS).evaluate("e=>{const a=e.querySelector('.mk').getBoundingClientRect(),b=e.querySelector('.az-crw').getBoundingClientRect();return Math.hypot(a.x+a.width/2-b.x-b.width/2,a.y+a.height/2-b.y-b.height/2)<1}"), 'the face is in the middle of its ring'
    assert mark(THUROS).locator('img').evaluate('i=>i.complete&&i.naturalWidth>0'); box = mark(THUROS).bounding_box(); assert box['width'] >= 34 and box['height'] >= 34, box; assert mark(THUROS).locator('.rare-dragon:not(.elite)').count() == 1
    assert pg.evaluate(OVERLAPS) == [], pg.evaluate(OVERLAPS); shot('map')
    # the window
    mark(THUROS).evaluate("e=>e.scrollIntoView({block:'center',inline:'center'})"); mark(THUROS).click(); text = ' '.join(pg.locator('#jd').inner_text().split())
    assert pg.evaluate("()=>[...document.querySelectorAll('#jd .rare-skills .ui-slot')].every(e=>e.firstElementChild.getBoundingClientRect().width>.9*e.getBoundingClientRect().width)"), 'the picture of a skill fills its cell'
    plates = pg.evaluate("()=>[...document.querySelectorAll('#jd .az-quest-rewards .ui-item-row')].map(e=>[e.querySelectorAll('.ui-name > small').length,!!e.closest('details')])"); assert plates and all(n and not d for n, d in plates), ('the stats stand on the plate, as in quest rewards', plates)
    shot('window')
    xp = pg.evaluate("(k)=>Battle.xpFor(16,Battle.ENCOUNTERS[k])", THUROS)
    assert 'Турос Ловкорук' in text and 'Уровень 11' in text and 'Гуманоид · Редкий враг' in text and 'Чем опасен' in text and 'Удар в спину' in text and 'Каждые' not in text and 'вернётся через 1,5–2,5 ч' in text and 'Здоровье: 222' in text and f'{xp} опыта' in text, text; assert mark(THUROS).get_attribute('aria-pressed') == 'true'; shot('window')
    pg.locator('#qclose').click(); assert settle(pg).locator('#qsheet').is_hidden() and mark(THUROS).get_attribute('aria-pressed') == 'false'
    # a quest opened after it is a quest again
    q = pg.locator('#jl [data-q]').first; q.evaluate('e=>e.click()'); assert pg.locator('#rare-fight').count() == 0 and pg.locator('#jd h3').inner_text(); pg.locator('#qclose').click()
    # the walk, the fight, the win
    before = saved(); mark(THUROS).evaluate('e=>e.click()'); pg.locator('#rare-fight').click(); pg.locator('.wcap').wait_for(state='visible'); assert 'Идём: Турос Ловкорук' in pg.locator('.wcap').inner_text(), pg.locator('.wcap').inner_text(); shot('walk')
    while pg.locator('#battle').is_hidden():
        pg.wait_for_timeout(50)
    # the light behind the fight is the place of the enemy
    assert pg.locator('.scene-map').evaluate('e=>[+e.dataset.x,+e.dataset.y]') == DATA['rares'][THUROS]['spots'][spot]
    pg.locator('#pause').click(); shot('battle'); pg.locator('#pause').click(); pg.locator('#back').wait_for(state='visible', timeout=120000)
    text = ' '.join(pg.locator('#result').inner_text().split()); assert 'Победа' in text and f'Опыт за бой: {xp}' in text, text
    after = saved(); assert after['rares'] == {THUROS: here} and after['hxp']['me'] - before['hxp']['me'] == xp and after['q'] == before['q'] and after.get('qprog') == before.get('qprog'), after['rares']
    assert after['zone'] == 'elwynn' and after.get('at') is None and [after['pos']['x'], after['pos']['y']] == DATA['rares'][THUROS]['spots'][spot]
    got = {k: n for k, n in after['items'].items() if n != before['items'].get(k)}; shot('win'); print(kind, 'loot', got)
    pg.locator('#back').click(); assert THUROS not in marks() and GRUFF in marks(), marks(); login(); assert THUROS not in marks() and saved()['rares'] == {THUROS: here}
    # not back before its respawn; back after it; the place is free of the record
    low, high = DATA['rares'][THUROS]['respawn']; enter(saved(), here + low * 1000 - 60000); assert THUROS not in marks()
    enter(dict(hero(), rares={THUROS: here}), when([THUROS], after=here + high * 1000)); assert THUROS in marks() and not saved().get('rares'), saved().get('rares')
    # damage in the save: unknown names, wrong values and a win «in the future» do not break the map or keep the enemy away for ever
    enter(dict(hero(), rares={THUROS: here + 9e11, 'rare_nobody': 5, GRUFF: 'x'}), here); assert GRUFF in marks() and THUROS not in marks(), marks()
    # a lost fight: nothing is written, the enemy stays, the fight can be tried again
    LORD = 'rare_sakrasis'; there = when([LORD]); enter(hero(zone='stranglethorn', at='st_booty'), there); mark(LORD).evaluate('e=>e.click()'); pg.locator('#rare-fight').click()
    while pg.locator('#battle').is_hidden():
        pg.wait_for_timeout(50)
    pg.locator('#back').wait_for(state='visible', timeout=120000); assert 'Поражение' in pg.locator('#result').inner_text() and not saved().get('rares'); pg.locator('#back').click(); assert LORD in marks()
    # a rare elite is a fight for three; a zone without quests of ours has marks and the window too
    assert mark(LORD).locator('.rare-dragon').count() == 1; NOBLE = 'rare_narillasanz'; enter(hero(level=40, zone='alterac', at=next(z['entry'] for z in WORLD['zones'] if z['key'] == 'alterac'), party=['me', 'priest', 'mage', 'rogue']), when([NOBLE])); assert mark(NOBLE).locator('.rare-dragon.elite').count() == 1, 'a golden dragon for the elite, a silver one for the rest'; mark(NOBLE).evaluate('e=>e.click()')
    text = ' '.join(pg.locator('#jd').inner_text().split()); assert 'до 3 героев' in text and 'элита' in text and 'Пойдут:' in text, text; shot('elite'); pg.locator('#rare-party').click(); assert pg.locator('#prep').is_visible(); pg.locator('#pick-ok').click(); assert 'Нарилласанз' in pg.locator('#jd h3').inner_text()
    BAYNE = 'rare_bayne'; enter(hero(zone='tirisfal', at='tg_brill'), when([BAYNE])); mark(BAYNE).evaluate('e=>e.click()'); assert 'Зверр' in pg.locator('#jd h3').inner_text() and pg.locator('#rare-fight').is_visible(); pg.locator('#qclose').click(); assert settle(pg).locator('#qsheet').is_hidden()
    # no mark covers a quest or another mark anywhere, whoever is there; every one can be reached
    for zone in [z['key'] for z in WORLD['zones']]:
        entry = next(z['entry'] for z in WORLD['zones'] if z['key'] == zone);
        enter(hero(zone=zone, at=entry), here); pg.evaluate("()=>{const r=Battle.rareSpawns;Battle.rareSpawns=Object.assign({},r,{spot:()=>0})}"); pg.locator('#bnav [data-tab="hero"]').click(); pg.locator('#bnav [data-tab="map"]').click()
        assert set(marks()) == {k for k, r in DATA['rares'].items() if r['zone'] == zone}, zone; bad = pg.evaluate(OVERLAPS); assert not bad, (kind, zone, bad)
        if zone == 'westfall': shot('all')
    assert not errors, errors; b.close(); print('ok', kind)

with sync_playwright() as p:
    for view in (('phone', 390, 844, 2), ('pc', 1366, 768, 1)):
        check(p, *view)
