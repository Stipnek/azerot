"""Death outside a dungeon as in Classic (owner 2026-12-26): script-06/187-spirit-run.js on the combined build, phone 390x844 and PC 1366x768, isolated synthetic saves.
A lost fight leaves the body where the hero fell; the spirit runs from the graveyard of the zone over a grey map and rises at the body with half of health and mana.
The music of the dead plays on the road, the music of the zone after it. The road can be skipped; a page closed on the results or on the road goes on; no «Ещё раз»: the next fight starts at the body with a half; a healer of the party and a win change nothing. A dungeon: test_dungeon_death_browser.py.
Frames: test-results/spirit."""
import functools, http.server, threading
from pathlib import Path
from playwright.sync_api import sync_playwright
from browser_test_page import light_preview
from lib_journal import pick_quest

class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=light_preview('combined.html'))); threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = 'http://127.0.0.1:%d/combined.html?testspeed=256' % srv.server_port
KEY = 'azeroth-arms-hero-v1'
OUT = Path('test-results/spirit'); OUT.mkdir(parents=True, exist_ok=True)
SEED = "(d)=>{const h=d.h;h.hxp.me=Battle.xpAt(h.level);Object.keys(h.tav.coll).forEach(k=>h.hxp[k]=Battle.xpAt(h.level));localStorage.clear();localStorage.setItem(d.k,JSON.stringify({chars:[h],cur:h.id,hardcoreTold:true,sound:false,compAll:false,allQ:true,ambTest:!!d.amb}))}"
# The same fight every run: the heroes fall to the first blow (or the enemies do).
OBS = "(win)=>{const o=Battle.createBattle;window.__starts=[];Battle.createBattle=function(a){const s=o.call(this,Object.assign({seed:7},a));if(a.encounter==='test')return s;window.__starts.push([a.encounter,s.heroes[0].hp/s.heroes[0].maxHp]);if(win)s.enemies.forEach(e=>{e.hp=1});else{s.heroes.forEach(h=>{h.hp=1});s.enemies.forEach(e=>{e.maxHp=e.hp=1e7})}return s}}"
LOOK = """()=>{const m=document.getElementById('map'),me=document.getElementById('me'),c=m.querySelector('.corpse'),at=e=>e&&[parseFloat(e.style.left),parseFloat(e.style.top)],now=e=>{const a=getComputedStyle(e),r=m.getBoundingClientRect();return [parseFloat(a.left)/r.width*100,parseFloat(a.top)/r.height*100]};
 return {zone:m.dataset.zone,grey:m.classList.contains('spirit')&&getComputedStyle(m).backgroundBlendMode,me:me&&at(me),now:me&&now(me),spirit:!!me&&me.classList.contains('spirit')&&+getComputedStyle(me).opacity,body:at(c),cap:(document.querySelector('#mapui .wcap')||{}).innerText||''}}"""
MATE = {'g1': {'cls': 'priest', 'n': 'Тиранда', 'sp': 'holy', 'br': 2, 'r': 2, 'k': 1, 'race': 'nightelf', 't': 1}}
FEDGE, GOLDSHIRE_YARD = [27, 86], [39.5, 60.5]
MUSIC = "()=>document.getElementById('az-status').textContent"
ALONE = 'ef_bounty'
near = lambda a, b, d=0.2: all(abs(x - y) <= d for x, y in zip(a, b))
def hero(**more):
    return dict({'id': 'sp-1', 'name': 'Проверка', 'race': 'human', 'cls': 'paladin', 'level': 12, 'xpCurve': 2, 'hxp': {}, 'party': ['me'], 'specs': {'me': 'ret'}, 'items': {'4541': 6}, 'meals': [4541, 0], 'starterMeals': 1, 'gear': {}, 'money': 500,
                 'q': {'hogger': 1}, 'zone': 'elwynn', 'at': 'fedge', 'intro': {'elwynn': 1, 'westfall': 1, 'alterac': 1, 'hillsbrad': 1}, 'onboarding': False, 'starterKit': 1, 'tav': {'st': 0, 'coll': {}}}, **more)

def scenario(b, name, view, **ctx):
    c = b.new_context(viewport=view, **ctx); pg = c.new_page(); errors = []
    pg.on('pageerror', lambda e: errors.append(str(e))); pg.route('https://**/*', lambda r: r.abort()); pg.goto(URL, wait_until='load', timeout=180000); pg.set_default_timeout(15000)
    saved = lambda: pg.evaluate("(k)=>JSON.parse(localStorage.getItem(k)).chars[0]", KEY)
    look = lambda: pg.evaluate(LOOK)
    def enter(h=None, win=False, amb=False):
        if h: pg.evaluate(SEED, {'h': h, 'k': KEY, 'amb': amb})
        pg.reload(wait_until='load'); pg.locator('#pa-enter').click(); pg.locator('#sel-enter').click(); pg.locator('#bnav').wait_for(state='visible'); pg.evaluate(OBS, win)
    def fight(k='hogger'):
        pick_quest(pg, k); pg.locator('#q-fight').click(); return over()
    def over():
        pg.locator('#result').wait_for(state='visible', timeout=60000); return pg.locator('#result').inner_text()
    alive = lambda: pg.wait_for_function("()=>!document.getElementById('map').classList.contains('spirit')&&!document.querySelector('#mapui .wcap')")
    def risen(at, zone='elwynn', half=True):
        s = saved(); assert not s['spirit'] and s['zone'] == zone and s['at'] == at, (s['spirit'], s['zone'], s['at'])
        v = s['vitals']['who']['me']; assert .5 <= v['hp'] < .7 and v['mana'] >= .5, v
        l = look(); assert not l['grey'] and l['body'] is None and l['spirit'] is False, l
        return s
    # the fight is lost: the advice stays, no «Ещё раз», the body lies here, nobody eats yet
    enter(hero()); text = fight(); s = saved()
    assert text.upper().startswith('ПОРАЖЕНИЕ') and 'Дух сам добежит от кладбища к телу' in text and pg.locator('#again').count() == 0 and pg.locator('#back').is_visible(), text
    assert pg.locator('#result p.hint').count() >= 1, 'the advice'
    assert s['spirit'] == {'z': 'elwynn', 'x': 27, 'y': 86, 'at': 'fedge'} and near([s['pos']['x'], s['pos']['y']], GOLDSHIRE_YARD) and s['at'] is None and s['items']['4541'] == 6 and s['money'] == 500, s
    pg.screenshot(path=str(OUT / (name + '-lost.png')))
    # the grey map: a translucent spirit runs from the Goldshire graveyard, the body waits, one health
    pg.locator('#back').click(); l = look()
    assert l['grey'] == 'luminosity' and 0 < l['spirit'] < 1 and near(l['body'], FEDGE) and near(l['me'], GOLDSHIRE_YARD) and 'Дух бежит к телу' in l['cap'], l
    assert pg.locator('#w-head .vit-hp').inner_text().startswith('1 / '), 'a spirit has 1 health'
    pg.wait_for_timeout(700); m = look(); assert not near(m['now'], GOLDSHIRE_YARD, .5) and not near(m['now'], FEDGE, .5), m
    pg.screenshot(path=str(OUT / (name + '-run.png')))
    assert 'GhostMusic' in pg.evaluate(MUSIC), 'the music of the dead: ' + pg.evaluate(MUSIC)
    pg.locator('#bnav [data-tab="hero"]').click(); assert pg.locator('#w-map').is_visible(), 'the road is not left, as with walking'
    # a reload on the road: the run goes on, by itself, and ends at the body
    enter(); assert near(look()['body'], FEDGE) and look()['grey'] and 'GhostMusic' in pg.evaluate(MUSIC); alive(); s = risen('fedge'); assert 'Элвиннский лес' in pg.evaluate(MUSIC) and 'GhostMusic' not in pg.evaluate(MUSIC), 'the zone plays again: ' + pg.evaluate(MUSIC)
    assert 'снова живы' in pg.locator('#gtoast').inner_text() and '50% здоровья и маны' in pg.locator('#gtoast').inner_text(); assert s['items']['4541'] == 5, 'now he eats'
    assert near(look()['me'], FEDGE); pg.wait_for_timeout(500); pg.screenshot(path=str(OUT / (name + '-risen.png')))
    # closed on the results; the road skipped by the button
    enter(hero()); fight(); enter(); assert look()['grey']; pg.locator('[data-walkskip]').click(); alive(); risen('fedge')
    # the same fight again from the body, with a half
    enter(hero(items={}, meals=[0, 0])); fight(); pg.locator('#back').click(); pg.locator('[data-walkskip]').click(); alive(); fight(); pg.wait_for_function('()=>window.__starts.length===2'); a = pg.evaluate('()=>window.__starts'); assert a[0][1] == 1 and .49 < a[1][1] < .53, a
    over(); assert saved()['spirit']['at'] == 'fedge' and near([saved()['pos']['x']], [GOLDSHIRE_YARD[0]])
    # a soulstone (Classic: the window of death offers the stone or the release): stand up here with its rank 1, 400 health, or run
    lock = lambda: hero(cls='warlock', level=28, specs={'me': 'affli'}, items={}, meals=[0, 0]); up = pg.locator('#stonerise')
    enter(lock()); text = fight(); assert 'На тебе камень души' in text and up.inner_text() == 'Встать с камнем души' and pg.locator('#back').inner_text() == 'Бежать с кладбища', text
    pg.wait_for_timeout(300); pg.screenshot(path=str(OUT / (name + '-stone.png'))); up.click(); pg.wait_for_function("()=>document.getElementById('gtoast').innerText.includes('Камень души')"); l, s = look(), saved()
    assert not l['grey'] and l['body'] is None and near(l['me'], FEDGE) and not s['spirit'] and s['at'] == 'fedge', (l, s['spirit'])
    hp = pg.locator('#w-head .vit-hp').inner_text().split(' / '); assert 400 <= int(hp[0]) < 440 and int(hp[1]) > 420, hp
    enter(lock()); fight(); pg.locator('#back').click(); assert look()['grey'] and 'Дух бежит к телу' in look()['cap']; pg.locator('[data-walkskip]').click(); alive(); risen('fedge')
    enter(lock()); fight(); enter(); assert look()['grey'], 'a page closed on the choice: the spirit runs'; pg.locator('[data-walkskip]').click(); alive()
    enter(hero()); fight(); assert up.count() == 0, 'no stone, no choice'
    # Alterac: its graveyard is Southshore, over the border
    if name == 'phone':
        enter(hero(level=32, zone='hillsbrad', at=None, pos={'x': 51.8, 'y': 52.6}, spirit={'z': 'alterac', 'x': 50, 'y': 80, 'at': 'al_foothills'}, vitals={'at': 1, 'who': {'me': {'hp': .5, 'mana': .5}}}))
        l = look(); assert l['zone'] == 'hillsbrad' and l['grey'] and l['body'] is None, l
        pg.wait_for_function("()=>document.getElementById('map').dataset.zone==='alterac'"); assert look()['grey'] and near(look()['body'], [50, 80]) and 'GhostMusic' in pg.evaluate(MUSIC); alive(); risen('al_foothills', 'alterac')
        # an ambush on the road: the body lies on the road, not in a place; the message comes when he stands up
        enter(hero(at='goldshire'), amb=True); pick_quest(pg, 'hogger'); pg.locator('#q-fight').click(); over(); s = saved(); assert s['spirit'] and s['spirit']['at'] is None, s['spirit']
        body = [s['spirit']['x'], s['spirit']['y']]; pg.locator('#back').click(); assert near(look()['body'], body); pg.locator('[data-walkskip]').click(); alive(); risen(None); assert near(look()['me'], body) and 'Засада не отбита' in pg.locator('#jmsg').inner_text()
        # a solo task: the priest of the party did not fight and raises him; a win: no spirit
        enter(hero(level=20, party=['me', 'g1'], tav={'st': 0, 'coll': MATE}, q={ALONE: 1})); assert '«Воскрешение»' in fight(ALONE) and not saved()['spirit'], saved()['spirit']
        enter(hero(), win=True); fight(); assert not saved()['spirit']
        # broken records open as a living hero; an unknown place is only a point
        for bad in ('x', 7, {'z': 'nowhere', 'x': 1, 'y': 1}, {'z': 'elwynn', 'x': None, 'y': 5}, {'z': 'elwynn', 'x': 500, 'y': 5}):
            enter(hero(spirit=bad)); assert not look()['grey'] and saved()['at'] == 'fedge', bad
        enter(hero(spirit={'z': 'elwynn', 'x': 30, 'y': 80, 'at': 'gone'}, vitals={'at': 1, 'who': {'me': {'hp': .5, 'mana': .5}}})); alive(); assert saved()['at'] is None and near(look()['me'], [30, 80])
    assert not errors, errors
    c.close()

with sync_playwright() as p:
    b = p.chromium.launch()
    scenario(b, 'phone', {'width': 390, 'height': 844}, device_scale_factor=2, has_touch=True)
    scenario(b, 'pc', {'width': 1366, 'height': 768})
    # less motion: the spirit does not glide, it stands and then is at the body
    c = b.new_context(viewport={'width': 390, 'height': 844}, reduced_motion='reduce'); pg = c.new_page(); pg.route('https://**/*', lambda r: r.abort()); pg.goto(URL, wait_until='load', timeout=180000)
    pg.evaluate(SEED, {'h': hero(zone='elwynn', at=None, pos={'x': 39.5, 'y': 60.5}, spirit={'z': 'elwynn', 'x': 27, 'y': 86, 'at': 'fedge'}, vitals={'at': 1, 'who': {'me': {'hp': .5, 'mana': .5}}}), 'k': KEY})
    pg.reload(wait_until='load'); pg.locator('#pa-enter').click(); pg.locator('#sel-enter').click(); pg.wait_for_function("()=>document.querySelector('#map.spirit .me.spirit')")
    assert pg.evaluate("()=>document.getElementById('me').getAnimations().filter(a=>!(a instanceof CSSTransition)).length") == 0; pg.wait_for_function("()=>!document.querySelector('#map.spirit')"); c.close(); b.close()
srv.shutdown()
print('Spirit browser test passed: grey map, graveyard, road, skip, reload, again, soulstone, border, ambush, broken saves, less motion.')
