"""Health and mana outside battle (owner 2026-12-25): script-06/186-recovery.js on the combined build, phone 390x844 and landscape 844x390, isolated synthetic saves.
An old save is full and gets the starter food once; wounds go into the next fight and into the save; after a fight the wounded eat from the slot, the piece leaves
the bag and ticks while the game stands; a new fight breaks the meal; a healer of the party heals at once; the polygon starts full and changes nothing. Frames: test-results/recovery."""
import functools, http.server, threading
from pathlib import Path
from playwright.sync_api import sync_playwright
from lib_journal import pick_quest

class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory='preview')); threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = 'http://127.0.0.1:%d/combined.html?testspeed=256' % srv.server_port
KEY = 'azeroth-arms-hero-v1'
OUT = Path('test-results/recovery'); OUT.mkdir(parents=True, exist_ok=True)
SEED = "(d)=>{const h=d.h;h.hxp.me=Battle.xpAt(h.level);Object.keys(h.tav.coll).forEach(k=>h.hxp[k]=Battle.xpAt(h.level));if(d.who)h.vitals={at:Date.now(),who:d.who};localStorage.clear();localStorage.setItem(d.k,JSON.stringify({chars:[h],cur:h.id,hardcoreTold:true,sound:false,compAll:false,allQ:true}))}"
# Real fights remember what they started with; the hero ends the fight at the given share of health.
OBS = "(hp)=>{const o=Battle.createBattle;window.__starts=[];Battle.createBattle=function(a){const s=o.apply(this,arguments);if(a.encounter!=='test'){window.__starts.push({carry:a.carry||null,hp:s.heroes[0].hp/s.heroes[0].maxHp});s.enemies.forEach(e=>{e.hp=1});if(hp)s.heroes.forEach(h=>{h.hp=Math.min(h.hp,h.maxHp*hp)})}return s}}"
MATE = {'g1': {'cls': 'priest', 'n': 'Тиранда', 'sp': 'holy', 'br': 2, 'r': 2, 'k': 1, 'race': 'nightelf', 't': 1}}
def hero(**more):
    return dict({'id': 'rec-1', 'name': 'Проверка', 'race': 'human', 'cls': 'warrior', 'level': 12, 'xpCurve': 2, 'hxp': {}, 'party': ['me'], 'specs': {'me': 'arms'}, 'items': {}, 'gear': {}, 'money': 0,
                 'q': {'hogger': 1}, 'zone': 'elwynn', 'at': 'fedge', 'intro': {'elwynn': 1, 'westfall': 1}, 'onboarding': False, 'starterKit': 1, 'tav': {'st': 0, 'coll': {}}}, **more)

with sync_playwright() as p:
    b = p.chromium.launch(); c = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2); pg = c.new_page(); errors = []
    pg.on('pageerror', lambda e: errors.append(str(e))); pg.route('https://**/*', lambda r: r.abort()); pg.goto(URL, wait_until='load', timeout=180000); pg.set_default_timeout(15000)
    saved = lambda: pg.evaluate("(k)=>JSON.parse(localStorage.getItem(k)).chars[0]", KEY)
    def enter(h=None, who=None, hp=None):
        if h: pg.evaluate(SEED, {'h': h, 'k': KEY, 'who': who})
        pg.reload(wait_until='load'); pg.locator('#pa-enter').click(); pg.locator('#sel-enter').click(); pg.locator('#bnav').wait_for(state='visible'); pg.evaluate(OBS, hp)
    def fight():
        pick_quest(pg, 'hogger'); warn = pg.locator('#jd [data-vitals="warn"]').inner_text(); pg.locator('#q-fight').click()
        pg.wait_for_function("()=>window.__starts.length", timeout=30000); return warn
    def over():
        pg.locator('#result').wait_for(state='visible', timeout=60000); return pg.locator('#result').inner_text()
    head = lambda: pg.locator('#w-head [data-vitals="head"]')
    # an old save: full, the food of a new Classic warrior once, in the slot at once
    enter(hero()); s = saved(); food = {k: v for k, v in s['items'].items()}
    assert sum(food.values()) == 4 and s['starterMeals'] == 1 and str(s['meals'][0]) in food and s['meals'][1] == 0, s
    bar = head().locator('.vit-hp'); now, full = bar.inner_text().split(' / '); assert now == full, bar.inner_text()
    assert head().locator('.vit-mp').count() == 0, 'a warrior has no mana bar'
    enter(); assert saved()['items'] == food, 'only once'
    # full: the fight starts without a carry; after it the wounded hero eats the cheese of the slot
    enter(hero(items={'4541': 6}, meals=[4541, 0], starterMeals=1), hp=0.3); warn = fight(); assert warn == '', warn; text = over(); assert pg.evaluate('()=>window.__starts[0].carry') is None
    assert '«Свежевыпеченный хлеб» ×1' in text and pg.locator('#result .vit-buff').count() == 1, text; pg.screenshot(path=str(OUT / 'result.png'))
    s = saved(); v = s['vitals']['who']['me']; assert s['items']['4541'] == 5 and v['food'][0] == 4541 and 0 < v['hp'] <= 0.36, (s['items'], s['vitals'])
    pg.wait_for_function("()=>/ 1[0-9] с/.test(' '+document.querySelector('#result .vit-buff').textContent)"); low = v['hp']
    # the hero is wounded: a warning by the button, the meal is broken, the next fight starts with what has come back
    enter(hero(items={'4541': 6}, meals=[4541, 0], starterMeals=1), {'me': {'hp': 0.3, 'mana': 1, 'food': [4541, 10, 24.36]}}, hp=None)
    assert head().locator('.vit-buff').count() == 1; pg.wait_for_function("()=>{const t=document.querySelector('#w-head .vit-hp').textContent.split(' / ');return t[0]/t[1]>.4}", timeout=20000); pg.screenshot(path=str(OUT / 'map.png'))
    pg.evaluate(SEED, {'h': hero(items={'4541': 6}, meals=[4541, 0], starterMeals=1), 'k': KEY, 'who': {'me': {'hp': 0.3, 'mana': 1}}}); enter(); warn = fight(); assert 'ещё не восстановился' in warn and 'Бой прервёт еду' in warn, warn
    st = pg.evaluate('()=>window.__starts[0]'); assert 0.29 < st['hp'] < 0.75 and st['carry'][0]['hp'] > 0, st; over()
    # a closed game: an hour later everybody is full, without food too
    enter(hero(starterMeals=1), {'me': {'hp': 0.1, 'mana': 1}}); pg.evaluate("(k)=>{const d=JSON.parse(localStorage.getItem(k));d.chars[0].vitals={at:Date.now()-3600e3,who:{me:{hp:.1,mana:1}}};localStorage.clear();localStorage.setItem(k,JSON.stringify(d))}", KEY)
    enter(); now, full = head().locator('.vit-hp').inner_text().split(' / '); assert now == full, (now, full)
    # a healer of the party heals at once, nothing is eaten
    enter(hero(items={'4541': 6}, meals=[4541, 0], starterMeals=1, party=['me', 'g1'], tav={'st': 0, 'coll': MATE}), hp=0.3); fight(); text = over()
    assert ' лечит отряд до 100%' in text and 'Из сумки' not in text, text; pg.screenshot(path=str(OUT / 'healer.png')); s = saved(); assert s['items']['4541'] == 6 and 'me' not in s['vitals']['who'], s
    # the polygon: full, nothing eaten, the wounds stay as they were; the look inside the fight takes a slow speed
    pg.goto(URL.replace('=256', '=4'), wait_until='load')
    enter(hero(starterMeals=1), {'me': {'hp': 0.2, 'mana': 1}}, hp=0.5); pg.evaluate("()=>{const o=Battle.createBattle;window.__poly=null;Battle.createBattle=function(a){const s=o.apply(this,arguments);if(a.test)window.__poly=[a.carry||null,s.heroes[0].hp/s.heroes[0].maxHp];return s}}")
    before = saved()['vitals']['who']['me']['hp']; pg.locator('[data-poly]').first.click(); pg.locator('#poly-go').click(); pg.wait_for_function('()=>window.__poly'); assert pg.evaluate('()=>window.__poly') == [None, 1]
    pg.wait_for_timeout(1500); pg.locator('#quit').click(); s = saved(); assert before <= s['vitals']['who']['me']['hp'] < 0.5 and s['items'] == {}, s['vitals']
    pg.goto(URL, wait_until='load')
    # the slot opens the bag of food; the head and the card fit the narrow phone and the landscape
    enter(hero(cls='mage', specs={'me': 'fire'}, items={'4541': 6, '1179': 5}, meals=[0, 1179], starterMeals=1), {'me': {'hp': 0.4, 'mana': 0.2}})
    pg.locator('#bnav [data-tab="party"]').click(); pg.locator('.az-modes button', has_text='Состав').first.click(); slot = pg.locator('.pt-card:visible [data-con-slot="health"]'); assert slot.bounding_box()['height'] >= 44
    slot.click(); bag = pg.locator('#az-con-bag'); assert 'red' in bag.locator('[data-con-item="1179"]').get_attribute('class'); bag.locator('[data-con-item="4541"]').click(); bag.locator('[data-con-put]').click(); assert saved()['meals'] == [4541, 1179]
    assert pg.locator('.pt-card:visible [data-vitals="card"] .vit-bar').count() == 2 and pg.locator('[data-vitals="mini"] .vit-bar').count() == 2
    for w, h in ((320, 568), (430, 932), (844, 390)):
        pg.set_viewport_size({'width': w, 'height': h})
        for tab, box in (('party', '.pt-card:visible [data-vitals="card"]'), ('map', '#w-head [data-vitals="head"]')):
            pg.locator('#bnav [data-tab="%s"]' % tab).click(); pg.wait_for_timeout(250); pg.screenshot(path=str(OUT / ('%s-%d.png' % (tab, w))))
            r = pg.locator(box).first.evaluate("(e)=>{const p=e.getBoundingClientRect(),k=[...e.querySelectorAll('.vit-bar,.vit-stock,.vit-buff')].map(x=>x.getBoundingClientRect());return [k.length,k.every(a=>a.right<=Math.min(p.right,innerWidth)+1&&a.width>0),[...e.querySelectorAll('.vit-bar>span')].every(x=>x.scrollWidth<=x.clientWidth+1)]}")
            assert r[0] >= 2 and r[1] and r[2], (w, h, tab, r)
    assert not errors, errors
    b.close()
srv.shutdown()
print('Recovery browser test passed: old save, starter food, carry, food in real time, warning, closed game, healer, slots and layout.')
