"""Bear Form by the Classic quests (owner 2026-12-28: «просто так не давать»): a new druid has a lock on it, a tap leads to the quest; the chain is played through: the spell
to Moonglade with the first quest, the Great Bear Spirit, the flight of Silva Fil'naveth to Rut'theran, Lunaclaw and the form. A druid who had the form keeps it, and
there is no way to Moonglade for others. Synthetic isolated saves, Chromium, phone."""
import functools, http.server, threading
from pathlib import Path
from playwright.sync_api import sync_playwright

class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=str(Path(__file__).resolve().parents[1] / 'preview')))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = 'http://127.0.0.1:%d/combined.html?ambush=0&testspeed=256' % srv.server_port
KEY = 'azeroth-arms-hero-v1'
out = Path('test-results/bear-form'); out.mkdir(parents=True, exist_ok=True)
CHAIN = ['td_moonglade', 'mg_greatbear', 'mg_back', 'ds_lunaclaw']
def hero(level, zone='teldrassil', at='td_dolanaar', **o):
    return {'id': 'bear-1', 'name': 'Онну', 'race': 'nelf', 'cls': 'druid', 'level': level, 'xpCurve': 2, 'hxp': {}, 'party': ['me'], 'specs': {'me': 'balance'}, 'talentsV': 2, 'items': {}, 'gear': {}, 'money': 0, 'bear': 0,
            'q': {k: 3 for k in ('tutorial_train', 'tutorial_hire', 'tutorial_party', 'tutorial_team')}, 'zone': zone, 'at': at, 'intro': {z: 1 for z in ('elwynn', 'teldrassil', 'darkshore', 'moonglade', 'wetlands_route')},
            'onboarding': False, 'starterKit': 1, 'tav': {'st': 0, 'coll': {}}, 'autoSpec15': {'version': 1, 'roll': .3, 'chosen': 'balance'}, **o}
saved = lambda pg: pg.evaluate("(k)=>{const d=JSON.parse(localStorage.getItem(k));return d.chars.find(c=>c.id===d.cur)}", KEY)
def enter(pg, h=None):
    if h: pg.evaluate("(d)=>{d.h.hxp.me=Battle.xpAt(d.h.level);localStorage.clear();localStorage.setItem(d.k,JSON.stringify({chars:[d.h],cur:d.h.id,hardcoreTold:true,sound:false}))}", {'k': KEY, 'h': h})
    pg.reload(wait_until='load'); pg.locator('#pa-enter').click(); pg.locator('#sel-enter').click(); pg.locator('#bnav [data-tab="book"]').wait_for(timeout=30000)
def shut(pg):
    if pg.locator('#qclose').is_visible(): pg.locator('#qclose').click(); pg.wait_for_timeout(200)
def tab(pg, name): shut(pg); pg.locator('#bnav [data-tab="%s"]' % name).click(); pg.wait_for_timeout(400)
def state(pg, quest, n): pg.wait_for_function("(d)=>{const s=JSON.parse(localStorage.getItem(d.k));return (s.chars.find(c=>c.id===s.cur).q[d.q]||0)===d.n}", arg={'k': KEY, 'q': quest, 'n': n}, timeout=90000)
def lock(pg, where):
    """The lock in the book leads to the quest the chain has come to."""
    tab(pg, 'book'); t = pg.locator('#w-book [data-spec-switch="book"] [data-skill-quest]').first; assert t.get_attribute('data-skill-quest') == where, t.get_attribute('data-skill-quest'); t.click(); pg.wait_for_timeout(400)
def sealed(pg):
    """The zone may be looked at, there is no way to it."""
    pg.locator('[data-wmz="moonglade"]').click(); go = pg.locator('.zgo .btn').first; go.wait_for(); assert go.is_disabled() and go.inner_text() == 'Дороги нет', go.inner_text(); assert pg.locator('[data-zgo]').count() == 0; pg.wait_for_timeout(300)
def news(pg):
    n = pg.locator('#az-newskill'); n.locator('[data-ns-close]').wait_for(timeout=15000); text = n.inner_text(); n.locator('[data-ns-close]').click(); return text
try:
    with sync_playwright() as p:
        b = p.chromium.launch(); errors = []
        pg = b.new_context(viewport={'width': 412, 'height': 915}, device_scale_factor=2).new_page(); pg.on('pageerror', lambda e: errors.append(str(e))); pg.route('https://**/*', lambda r: r.abort())
        pg.goto(URL, wait_until='load', timeout=180000)
        # the window of level 10: the card is locked and opens the quest
        enter(pg, hero(10, autoSpec15={'version': 1, 'roll': .3, 'chosen': None})); card = pg.locator('#az-specpick [data-skill-quest]'); card.wait_for(timeout=9000)
        assert pg.locator('#az-specpick [data-spec-first]').count() == 2 and 'Задание' in card.inner_text(); pg.screenshot(path=str(out / 'level10.png')); card.click(); pg.locator('#q-take').wait_for(timeout=5000)
        # the book: the skills of the bear wait for the quest, the level is not shown in vain
        enter(pg, hero(14)); tab(pg, 'book'); tile = pg.locator('#w-book .az-book-locked', has_text='задание'); assert tile.count() >= 3, tile.count(); tile.first.click(); pg.wait_for_timeout(300)
        assert 'Откроется по заданию «Лунная поляна»' in pg.locator('dialog[open]').inner_text(); pg.screenshot(path=str(out / 'book.png')); pg.locator('dialog[open] [data-skill-quest]').click(); pg.locator('#q-take').wait_for(timeout=5000)
        # no way to Moonglade without the spell
        pg.locator('#qclose').click(); pg.locator('[data-wm]').first.click(); pg.locator('[data-wmland="kalimdor"]').click(); sealed(pg); pg.locator('[data-zhome]').click()
        # the first quest teaches the spell
        lock(pg, CHAIN[0]); pg.locator('#q-take').click(); state(pg, CHAIN[0], 1); text = news(pg); assert 'Телепортация: Лунная поляна' in text, text
        enter(pg); tab(pg, 'map'); pg.screenshot(path=str(out / 'teleport.png')); lock(pg, CHAIN[0]); pg.screenshot(path=str(out / 'to-moonglade.png'))
        xp = saved(pg)['hxp']['me']; pg.locator('#q-go').click(); state(pg, CHAIN[0], 3); assert saved(pg)['zone'] == 'moonglade', saved(pg)['zone']; assert saved(pg)['hxp']['me'] - xp >= 210, (xp, saved(pg)['hxp'])
        pg.wait_for_timeout(1500); pg.screenshot(path=str(out / 'haven.png'))
        # the Great Bear Spirit: a talk on the spot, no fight
        lock(pg, CHAIN[1]); pg.locator('#q-take').click(); state(pg, CHAIN[1], 1); pg.wait_for_timeout(500)
        shut(pg); assert pg.locator('#map [data-az-gk="mg_greatbear"]').count() == 1, 'his mark is on the map'
        # one button: he walks there and listens (a second tap on the mark would stop it, and a slow machine hit just that)
        lock(pg, CHAIN[1]); pg.locator('#q-go').click(); pg.wait_for_timeout(1500); pg.screenshot(path=str(out / 'spirit.png'))
        state(pg, CHAIN[1], 2); lock(pg, CHAIN[1]); pg.locator('#q-turn').click(); state(pg, CHAIN[1], 3); assert not saved(pg)['items'].get('bearspirit')
        # Silva Fil'naveth: the flight to Rut'theran is free, the portal leads to Darnassus
        lock(pg, CHAIN[2]); pg.locator('#q-take').click(); state(pg, CHAIN[2], 1); money = saved(pg)['money']; lock(pg, CHAIN[2]); (pg.locator('#q-go') if pg.locator('#q-go').count() else pg.locator('#q-turn')).click()
        pg.wait_for_function("()=>document.querySelector('.me-flight')", timeout=20000); pg.wait_for_timeout(600); pg.screenshot(path=str(out / 'flight.png')); state(pg, CHAIN[2], 3)
        s = saved(pg); assert [s['zone'], s['at']] == ['teldrassil', 'td_darnassus'] and s['money'] >= money, [s['zone'], s['at'], s['money'], money]
        # Lunaclaw: a fight in Darkshore, then the form in Darnassus
        lock(pg, CHAIN[3]); pg.locator('#q-take').click(); state(pg, CHAIN[3], 1); lock(pg, CHAIN[3]); pg.screenshot(path=str(out / 'lunaclaw.png'))
        pg.locator('#q-fight').click(); back = pg.locator('#back'); back.wait_for(state='visible', timeout=90000); assert saved(pg)['q'][CHAIN[3]] == 2, 'Lunaclaw is beaten'
        pg.wait_for_timeout(500); pg.screenshot(path=str(out / 'fight.png')); pg.evaluate('()=>{const now=Date.now;Date.now=()=>now()+9e5}'); back.click(); pg.wait_for_timeout(600)
        lock(pg, CHAIN[3]); pg.locator('#q-turn').click(); state(pg, CHAIN[3], 3); text = news(pg); assert 'Облик медведя' in text, text; pg.wait_for_timeout(500)
        # the form is known, also after a reload; the card is a usual one
        for again in (False, True):
            if again: enter(pg)
            tab(pg, 'book'); assert pg.locator('#w-book [data-skill-quest]').count() == 0 and pg.locator('#w-book .az-book-locked', has_text='задание').count() == 0
        box = pg.locator('#w-book [data-spec-switch="book"]'); box.locator('[data-spec-pick="cat"]').click(); box.locator('[data-feral-form="bear"]').wait_for(); box.locator('[data-spec-activate]').click(); pg.wait_for_timeout(2500)
        assert saved(pg)['specs']['me'] in ('cat', 'bear') and saved(pg)['bear'] == 0, saved(pg)['specs']; pg.screenshot(path=str(out / 'form.png'))
        # from level 20 the cat of the trainer is open, the bear still waits for the quest
        enter(pg, hero(20, specs={'me': 'cat'})); tab(pg, 'book'); assert box.locator('[data-feral-form="cat"]').get_attribute('aria-pressed') == 'true' and 'задание' in box.locator('.az-form-pick [data-skill-quest]').inner_text().lower()
        box.screenshot(path=str(out / 'level20.png'))
        # a druid of level 10 and above who had the form before the quests keeps it; one below 10 gets it by the quest
        for level, spec, keeps in ((10, 'cat', 1), (30, 'bear', 1), (9, 'balance', 0)):
            h = hero(level, specs={'me': spec}); del h['bear']; enter(pg, h); tab(pg, 'book'); tab(pg, 'map'); tab(pg, 'book'); assert pg.locator('#w-book [data-skill-quest]').count() == 0; pg.evaluate("()=>window.dispatchEvent(new Event('pagehide'))"); enter(pg)
            tab(pg, 'book'); got = saved(pg).get('bear'); assert got in (keeps, None), (level, got); assert saved(pg)['specs']['me'] == spec
        # another class: no quests of the druid, no way to Moonglade
        enter(pg, hero(30, cls='warrior', specs={'me': 'arms'}, at='td_darnassus', bear=None)); tab(pg, 'map'); assert pg.locator('[data-q="td_moonglade"], [data-q="td_heed"]').count() == 0
        pg.locator('[data-wm]').first.click(); pg.wait_for_timeout(300); pg.screenshot(path=str(out / 'world.png')); sealed(pg); pg.screenshot(path=str(out / 'kalimdor.png'))
        assert not errors, errors; b.close()
    print('Bear form passed: the lock leads to the quest, the chain is played through, the old druid keeps the form, no way to Moonglade for others.')
finally:
    srv.shutdown()
