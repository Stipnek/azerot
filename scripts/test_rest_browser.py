"""Rested experience (PLAN 1.4): script-06/188-rest.js on the combined build, phone 390x844 and desktop 1366x768, isolated synthetic saves.
An old save opens with an empty pool; a night in the tavern turns the experience bar blue with a mark, elsewhere it gives a quarter; a fight doubles only the experience of the enemies,
for the companions too, and says how much; a quest and a new place are not doubled; a clock turned back takes nothing. Frames: test-results/rest."""
import functools, http.server, json, threading
from pathlib import Path
from playwright.sync_api import sync_playwright
from lib_journal import pick_quest

class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory='preview')); threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = 'http://127.0.0.1:%d/combined.html?testspeed=256' % srv.server_port
KEY = 'azeroth-arms-hero-v1'
OUT = Path('test-results/rest'); OUT.mkdir(parents=True, exist_ok=True)
SEED = "(d)=>{const h=d.h;h.hxp.me=Battle.xpAt(h.level)+d.cur;Object.keys(h.tav.coll).forEach(k=>h.hxp[k]=Battle.xpAt(h.level));if(d.rest)h.rest={at:Date.now()-d.rest[0]*3600e3,xp:d.rest[1]};localStorage.clear();localStorage.setItem(d.k,JSON.stringify({chars:[h],cur:h.id,hardcoreTold:true,sound:false,compAll:false,allQ:true}))}"
OBS = "()=>{const o=Battle.createBattle;Battle.createBattle=function(a){const s=o.call(this,Object.assign({seed:7},a));if(a.encounter!=='test')s.enemies.forEach(e=>{e.hp=1});return s}}"
MATE = {'g1': {'cls': 'priest', 'n': 'Тиранда', 'sp': 'holy', 'br': 2, 'r': 2, 'k': 1, 'race': 'nightelf', 't': 1}}
FEDGE = json.loads(Path('src/generated/quest-data.json').read_text(encoding='utf-8'))['places']['fedge']['explore']
def hero(**more):
    return dict({'id': 'rest-1', 'name': 'Проверка', 'race': 'human', 'cls': 'warrior', 'level': 12, 'xpCurve': 2, 'hxp': {}, 'party': ['me'], 'specs': {'me': 'arms'}, 'items': {}, 'gear': {}, 'money': 0,
                 'q': {'hogger': 1}, 'zone': 'elwynn', 'at': 'goldshire', 'explored': {'goldshire': 1, 'fedge': 1}, 'intro': {'elwynn': 1, 'westfall': 1}, 'onboarding': False, 'starterKit': 1, 'starterMeals': 1, 'tav': {'st': 0, 'coll': {}}}, **more)

with sync_playwright() as p:
    b = p.chromium.launch(); c = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2); pg = c.new_page(); errors = []
    pg.on('pageerror', lambda e: errors.append(str(e))); pg.route('https://**/*', lambda r: r.abort()); pg.goto(URL, wait_until='load', timeout=180000); pg.set_default_timeout(15000)
    saved = lambda: pg.evaluate("(k)=>JSON.parse(localStorage.getItem(k)).chars[0]", KEY)
    def enter(h, rest=None, cur=3000):
        pg.evaluate(SEED, {'h': h, 'k': KEY, 'rest': rest, 'cur': cur}); pg.reload(wait_until='load'); pg.locator('#pa-enter').click(); pg.locator('#sel-enter').click(); pg.locator('#bnav').wait_for(state='visible'); pg.evaluate(OBS)
    def fight():
        pick_quest(pg, 'hogger'); pg.locator('#q-fight').click(); pg.locator('#result').wait_for(state='visible', timeout=60000); return pg.locator('#result .res-gain').inner_text().replace('\n', ' ')
    bar = pg.locator('#w-head [data-xpbar]'); need = pg.evaluate('()=>Battle.xpNeed(12)')
    # an old save without the field: nothing saved up, the hero rests in Goldshire; the violet bar
    enter(hero()); assert bar.inner_text() == '3000 / %d · отдыхаете' % need, bar.inner_text(); assert 'rested' not in bar.get_attribute('class') and bar.locator('em').count() == 0
    r = saved()['rest']; assert r['xp'] < 1 and abs(r['at'] - pg.evaluate('()=>Date.now()')) < 60000, r
    enter(hero(at='fedge')); assert bar.inner_text() == '3000 / %d' % need, bar.inner_text()
    # 48 hours in the tavern: 30% of the level, half of it is the bonus; elsewhere a quarter; the cap
    enter(hero(), [48, 0]); left = int(need * .3 / 2); assert bar.inner_text().endswith(' · отдых +%d' % left), (bar.inner_text(), left); assert 'rested' in bar.get_attribute('class') and bar.locator('em.mark').count() == 1
    box, em = bar.bounding_box(), bar.locator('em').bounding_box(); assert abs(em['x'] + em['width'] - box['x'] - box['width'] * (3000 / need + .3)) < 3, (box, em)
    pg.screenshot(path=str(OUT / 'map-phone.png')); bar.click(); assert 'двойной' in pg.locator('#gtoast').inner_text() and 'и когда игра закрыта' in pg.locator('#gtoast').inner_text()
    enter(hero(at='fedge'), [48, 0]); assert bar.inner_text().endswith('+%d' % int(need * .3 / 8)), bar.inner_text()
    enter(hero(), [9000, 0]); assert bar.inner_text().endswith('+%d' % int(need * .75)) and bar.locator('em.mark').count() == 0, bar.inner_text()
    # the clock turned back: the pool stays
    enter(hero(), [-500, 400]); assert bar.inner_text().endswith('+200'), bar.inner_text()
    # the same fight without rest and with it: the hero and the companion get twice as much, the pool loses both parts
    mates = dict(party=['me', 'g1'], tav={'st': 0, 'coll': MATE}, at='fedge')
    enter(hero(**mates)); base = saved()['hxp']; text = fight(); plain = saved()['hxp']; assert 'отдых' not in text, text; own = plain['me'] - base['me']; assert own > 0 and 'Опыт за бой: %d' % own in text, (own, text)
    enter(hero(**mates), [0, 4000]); base = saved()['hxp']; text = fight(); s = saved(); got = s['hxp']['me'] - base['me']; assert got == own * 2 and 'Опыт за бой: %d (отдых +%d)' % (got, own) in text, (got, own, text)
    assert s['hxp']['g1'] - base['g1'] == 2 * (plain['g1'] - base['g1']) and abs(s['rest']['xp'] - (4000 - 2 * own)) < 1, s['rest']; pg.screenshot(path=str(OUT / 'result-phone.png'))
    # a new place on the way to the fight: its experience is not doubled and leaves the pool alone
    enter(hero(explored={'goldshire': 1}, **{k: v for k, v in mates.items() if k != 'at'}), [0, 4000]); base = saved()['hxp']['me']; fight(); s = saved()
    explored = s['hxp']['me'] - base - 2 * own; assert s['explored'].get('fedge') and explored == pg.evaluate('(l)=>Battle.exploreXp(12,l)', FEDGE), (explored, own); assert abs(s['rest']['xp'] - (4000 - 2 * own)) < 2, s['rest']
    # the last level has no rest
    enter(hero(level=60), [48, 500], 0); assert pg.locator('#w-head .xpbar').inner_text() == 'Максимальный уровень'
    # the longest text fits the narrow phone and the desktop
    for w, h in ((320, 568), (844, 390), (1366, 768)):
        pg.set_viewport_size({'width': w, 'height': h}); enter(hero(level=59), [9000, 0], 100000); pg.wait_for_timeout(200)
        assert bar.locator('span').evaluate('(e)=>e.scrollWidth<=e.clientWidth+1&&e.getBoundingClientRect().height<=22'), (w, bar.inner_text()); pg.screenshot(path=str(OUT / ('map-%d.png' % w)))
    assert not errors, errors
    b.close()
print('PASS rested experience in the browser')
