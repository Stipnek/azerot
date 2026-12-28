"""Health and mana outside battle (owner 2026-12-25): script-06/186-recovery.js on the combined build, phone 390x844 and landscape 844x390, isolated synthetic saves.
An old save is full and gets the starter food once; wounds go into the next fight and into the save; after a fight the wounded eat from the slot, the piece leaves
the bag and ticks while the game stands; a new fight breaks the meal; after a fight a healer casts for mana, himself and the party (owner 2026-12-28); the polygon starts full and changes nothing. Frames: test-results/recovery."""
import functools, http.server, threading
from pathlib import Path
from browser_test_page import open_tab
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
# Real fights remember what they started with; the hero ends the fight at the given share of health. The same fight every run: a wounded hero may lose by chance; the test is about the meals, so Hogger stands alone (his gnolls flee and bring help).
OBS = "(hp)=>{const o=Battle.createBattle;window.__starts=[];Battle.createBattle=function(a){const s=o.call(this,Object.assign({seed:7},a));if(a.encounter!=='test'){window.__starts.push({carry:a.carry||null,hp:s.heroes[0].hp/s.heroes[0].maxHp});s.enemies.splice(1);s.enemies[0].hp=1;if(hp)s.heroes.forEach(h=>{h.hp=Math.min(h.hp,h.maxHp*hp)})}return s}}"
MATE = {'g1': {'cls': 'priest', 'n': 'Тиранда', 'sp': 'holy', 'br': 2, 'r': 2, 'k': 1, 'race': 'nightelf', 't': 1}}
ALONE = 'ef_bounty'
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
    def fight(quest='hogger'):
        pick_quest(pg, quest); pg.locator('#q-fight').click()
        pg.wait_for_function("()=>window.__starts.length", timeout=30000)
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
    enter(hero(items={'4541': 6}, meals=[4541, 0], starterMeals=1), hp=0.3); fight(); text = over(); assert pg.evaluate('()=>window.__starts[0].carry') is None
    assert '«Свежевыпеченный хлеб» ×1' in text and pg.locator('#result .vit-buff').count() == 1, text; pg.screenshot(path=str(OUT / 'result.png'))
    s = saved(); v = s['vitals']['who']['me']; assert s['items']['4541'] == 5 and v['food'][0] == 4541 and 0 < v['hp'] <= 0.36, (s['items'], s['vitals'])
    pg.wait_for_function("()=>/ 1[0-9] с/.test(' '+document.querySelector('#result .vit-buff').textContent)"); low = v['hp']
    # the hero is wounded: the meal is broken, the next fight starts with what has come back
    enter(hero(items={'4541': 6}, meals=[4541, 0], starterMeals=1), {'me': {'hp': 0.3, 'mana': 1, 'food': [4541, 10, 24.36]}}, hp=None)
    assert head().locator('.vit-buff').count() == 1; pg.wait_for_function("()=>{const t=document.querySelector('#w-head .vit-hp').textContent.split(' / ');return t[0]/t[1]>.4}", timeout=20000); pg.screenshot(path=str(OUT / 'map.png'))
    pg.evaluate(SEED, {'h': hero(items={'4541': 6}, meals=[4541, 0], starterMeals=1), 'k': KEY, 'who': {'me': {'hp': 0.3, 'mana': 1}}}); enter(); fight()
    st = pg.evaluate('()=>window.__starts[0]'); assert 0.29 < st['hp'] < 0.75 and st['carry'][0]['hp'] > 0, st; over()
    # a closed game: an hour later everybody is full, without food too
    enter(hero(starterMeals=1), {'me': {'hp': 0.1, 'mana': 1}}); pg.evaluate("(k)=>{const d=JSON.parse(localStorage.getItem(k));d.chars[0].vitals={at:Date.now()-3600e3,who:{me:{hp:.1,mana:1}}};localStorage.clear();localStorage.setItem(k,JSON.stringify(d))}", KEY)
    enter(); now, full = head().locator('.vit-hp').inner_text().split(' / '); assert now == full, (now, full)
    # healing after the fight (owner 2026-12-28): the priest of the party casts for mana while the food stays in the bag
    enter(hero(items={'4541': 6}, meals=[4541, 0], starterMeals=1, party=['me', 'g1'], tav={'st': 0, 'coll': MATE}), hp=0.3); fight(); text = over()
    pg.locator('#result .mend-row').wait_for(); row = pg.locator('#result .mend-row').inner_text(); assert ': Малое исцеление' in row or ': Исцеление' in row, row; pg.locator('#result .mend-row', has_text='→ Проверка').wait_for(timeout=60000); assert 'Из сумки' not in text, text
    pg.wait_for_timeout(700); pg.screenshot(path=str(OUT / 'healer.png')); low = saved(); assert low['items']['4541'] == 6, low['items']
    pg.wait_for_function("()=>{const t=document.querySelector('#result .vit-row .vit-hp').textContent.split(' / ');return +t[0]>=+t[1]}", timeout=60000)
    # a solo task: the priest of the party was not there — not in the results, no cast from him, also on the map and after a reload (owner 2026-12-28)
    enter(hero(items={'4541': 6}, meals=[4541, 0], starterMeals=1, party=['me', 'g1'], tav={'st': 0, 'coll': MATE}, q={ALONE: 1}), {'me': {'hp': 1, 'mana': 1}, 'g1': {'hp': 1, 'mana': 0.5}}, hp=0.3); fight(ALONE); text = over(); s = saved()
    assert s['vitals']['solo'] is True and 'Тиранда' not in text and pg.locator('#result .vit-row').count() == 1 and pg.locator('#result .mend').count() == 0, (text, s['vitals'])
    assert s['items']['4541'] == 5, s['items']; pg.wait_for_timeout(700); pg.screenshot(path=str(OUT / 'alone.png')); pg.locator('#back').click(); pg.wait_for_timeout(2500); assert pg.locator('#w-head .mend-row').count() == 0
    enter(); pg.wait_for_timeout(2500); assert saved()['vitals']['solo'] is True and pg.locator('#w-head .mend-row').count() == 0
    # the mage of the party feeds after a group task only: alone the hero eats his own bread (owner 2026-12-28)
    MAGE = {'g2': dict(MATE['g1'], cls='mage', n='Ианта', sp='frost', race='human')}
    for quest, own in ((ALONE, 5), ('hogger', 6)):
        enter(hero(items={'4541': 6}, meals=[4541, 0], starterMeals=1, party=['me', 'g2'], tav={'st': 0, 'coll': MAGE}, q={ALONE: 1, 'hogger': 1}), hp=0.3); fight(quest); over(); f = saved()['vitals']['who']['me']['food'][0]
        assert saved()['items']['4541'] == own and f == (4541 if quest == ALONE else 'mage'), (quest, f, saved()['items'])
    # a group task after it: the whole party helps again
    enter(hero(items={'4541': 6}, meals=[4541, 0], starterMeals=1, party=['me', 'g1'], tav={'st': 0, 'coll': MATE}, vitals={'at': 1, 'solo': True, 'who': {}}), hp=0.3); fight(); over(); pg.locator('#result .mend-row').wait_for(); assert 'solo' not in saved()['vitals']
    # a druid in the bear form heals himself on the map: the bar in place of the experience; walking stops it
    bear = hero(cls='druid', race='nelf', specs={'me': 'bear'}, talentsV=2, level=12, items={}, starterMeals=1); enter(bear, {'me': {'hp': 0.25, 'mana': 1}})
    pg.locator('#w-head .mend-row').wait_for(); assert 'Целительное прикосновение' in pg.locator('#w-head .mend').inner_text() and '→' not in pg.locator('#w-head .mend').inner_text(), pg.locator('#w-head .mend').inner_text()
    pg.wait_for_timeout(900); pg.screenshot(path=str(OUT / 'heal-map.png'))
    hpm = lambda: [int(x) for x in head().locator('.vit-hp').inner_text().split(' / ')]; mana = lambda: [int(x) for x in head().locator('.vit-mp').inner_text().split(' / ')]
    pg.wait_for_function("()=>{const t=document.querySelector('#w-head .vit-mp').textContent.split(' / ');return +t[0]<+t[1]}", timeout=15000); assert hpm()[0] > hpm()[1] * 0.3, (hpm(), mana())
    # the bar moves nothing and covers nothing: the map stands where it stands without a cast, the experience gives its place
    map_top = lambda: pg.evaluate("()=>document.querySelector('#w-map').getBoundingClientRect().top"); with_cast = map_top(); bare = pg.evaluate("()=>{const m=document.querySelector('#w-head .mend'),h=m.innerHTML;m.innerHTML='';const t=document.querySelector('#w-map').getBoundingClientRect().top;m.innerHTML=h;return t}"); assert with_cast == bare, (with_cast, bare)
    x, y = pg.locator('#w-head .xpbar').bounding_box(), pg.locator('#w-head .mend').bounding_box(); assert abs(x['y'] - y['y']) < 1.5 and abs(x['height'] - y['height']) < 1.5 and abs(x['width'] - y['width']) < 1.5, (x, y)
    c2 = pg.viewport_size; pg.set_viewport_size({'width': 844, 'height': 390}); pg.wait_for_timeout(400); pg.screenshot(path=str(OUT / 'heal-land.png')); pg.set_viewport_size({'width': 1920, 'height': 1080}); pg.wait_for_timeout(600); pg.screenshot(path=str(OUT / 'heal-pc.png')); pg.set_viewport_size(c2)
    # the polygon: full, nothing eaten, the wounds stay as they were; the look inside the fight takes a slow speed
    pg.goto(URL.replace('=256', '=4'), wait_until='load')
    enter(hero(starterMeals=1), {'me': {'hp': 0.2, 'mana': 1}}, hp=0.5); pg.evaluate("()=>{const o=Battle.createBattle;window.__poly=null;Battle.createBattle=function(a){const s=o.call(this,Object.assign({seed:7},a));if(a.test)window.__poly=[a.carry||null,s.heroes[0].hp/s.heroes[0].maxHp];return s}}")
    before = saved()['vitals']['who']['me']['hp']; pg.locator('[data-poly]').first.click(); pg.locator('#poly-go').click(); pg.wait_for_function('()=>window.__poly'); assert pg.evaluate('()=>window.__poly') == [None, 1]
    pg.wait_for_timeout(1500); pg.locator('#quit').click(); s = saved(); assert before <= s['vitals']['who']['me']['hp'] < 0.5 and s['items'] == {}, s['vitals']
    pg.goto(URL, wait_until='load')
    # water begun before the battle goes on in it as an effect of the hero (owner 2026-12-27)
    enter(hero(cls='priest', specs={'me': 'shadow'}, items={'1179': 5}, meals=[0, 1179], starterMeals=1), {'me': {'hp': 1, 'mana': 0.1}}, hp=None)
    pg.evaluate("()=>{const o=Battle.createBattle;window.__drink=null;Battle.createBattle=function(a){const s=o.call(this,a);window.__drink=[(a.carry||[])[0],s.heroes[0].effects.filter(f=>f.kind==='drink').map(f=>[f.meal,f.sec,f.desc])];return s}}")
    fight(); pg.wait_for_function('()=>window.__drink'); d = pg.evaluate('()=>window.__drink'); assert d[0]['drink']['id'] == 1179 and d[1][0][0] == 1179 and 0 < d[1][0][1] <= 30 and 'маны каждые 2 с' in d[1][0][2], d
    # what the card says is what the hero gets (owner 2026-12-27): mana in the units of the game, the potion too
    enter(hero(cls='priest', specs={'me': 'shadow'}, items={'1179': 5, '2455': 2, '858': 1, '1970': 1}, meals=[0, 1179], starterMeals=1), None, hp=None)
    said = lambda i: (pg.locator('.az-cb-slot:visible[data-item-id="%d"]' % i).click(), pg.wait_for_timeout(200), pg.locator('.az-cf-tip:visible').inner_text())[2]
    pg.locator('#bnav [data-tab="hero"]').click(); pg.locator('#w-hero').get_by_role('button', name='Экипировка', exact=True).click(); water, potion, health, balm = said(1179), said(2455), said(858), said(1970)
    unit = pg.evaluate("()=>{const l=JSON.parse(localStorage.getItem('%s')).chars[0].level;return Battle.createBattle({party:[{cls:'priest',spec:'shadow',level:l}],main:'priest',encounter:'hogger',level:l}).heroes[0].manaUnit}" % KEY); js = lambda x: int(x * unit + 0.5)
    assert 'Восстанавливает %d маны за 21 с' % js(436.8) in water and '%d–%d маны' % (js(140), js(180)) in potion and '140–180 здоровья' in health and 'пока не действует' in balm, (unit, water, potion, health, balm)
    # the slot opens the bag of food; the head and the card fit the narrow phone and the landscape
    enter(hero(cls='mage', specs={'me': 'fire'}, items={'4541': 6, '1179': 5}, meals=[0, 1179], starterMeals=1), {'me': {'hp': 0.4, 'mana': 0.2}})
    pg.locator('#bnav [data-tab="party"]').click(); pg.locator('.az-modes button', has_text='Состав').first.click(); slot = pg.locator('.pt-card:visible [data-con-slot="meal0"]'); assert slot.bounding_box()['height'] >= 44
    slot.click(); bag = pg.locator('#az-con-bag'); cell = lambda i: bag.locator('[data-con-item="%d"]' % i); assert 'red' not in cell(1179).get_attribute('class') + cell(4541).get_attribute('class'), 'food and water go into either slot (owner 2026-12-28)'
    put = lambda n, i: (pg.locator('.pt-card:visible [data-con-slot="meal%d"]' % n).click(), cell(i).click(), bag.locator('[data-con-put]').click(), pg.wait_for_timeout(250)) if n is not None else None
    cell(1179).click(); bag.locator('[data-con-put]').click(); pg.wait_for_timeout(250); assert saved()['meals'] == [1179, 0], 'one thing, one slot'
    put(1, 4541); assert saved()['meals'] == [1179, 4541]; pg.wait_for_timeout(1500); who = saved()['vitals']['who']['me']; assert who.get('food') and who.get('water'), who # the water on the left and the bread on the right are both used
    assert pg.locator('.pt-card:visible [data-vitals="card"] .vit-bar').count() == 2 and pg.locator('[data-vitals="mini"] .vit-bar').count() == 2
    for w, h in ((320, 568), (430, 932), (844, 390)):
        pg.set_viewport_size({'width': w, 'height': h})
        for tab, box in (('party', '.pt-card:visible [data-vitals="card"]'), ('map', '#w-head [data-vitals="head"]')):
            open_tab(pg, tab); pg.wait_for_timeout(250); pg.screenshot(path=str(OUT / ('%s-%d.png' % (tab, w))))
            r = pg.locator(box).first.evaluate("(e)=>{const p=e.getBoundingClientRect(),k=[...e.querySelectorAll('.vit-bar,.vit-stock,.vit-buff')].map(x=>x.getBoundingClientRect());return [k.length,k.every(a=>a.right<=Math.min(p.right,innerWidth)+1&&a.width>0),[...e.querySelectorAll('.vit-bar>span')].every(x=>x.scrollWidth<=x.clientWidth+1)]}")
            assert r[0] >= 2 and r[1] and r[2], (w, h, tab, r)
    assert not errors, errors
    b.close()
srv.shutdown()
print('Recovery browser test passed: old save, starter food, carry, food in real time, closed game, healer, slots and layout.')
