"""The party dies in a dungeon as in Classic (owner 2026-12-26: «да, как в классик»): script-06/187 and 220 on the combined build, isolated synthetic saves.
Phone 390x844 — the Deadmines, PC 1366x768 — the Stockade: the second boss kills the party, the spirit runs over the grey map to the entrance (the page is closed on the road), the party stands
in the same room with a half, the first boss stays dead, stones, experience and loot are given once. The rest, the exit, broken and old saves, less motion.
Rules: test_dungeon_run.cjs. Frames: test-results/dungeon-death."""
import re
from pathlib import Path
from playwright.sync_api import sync_playwright
from browser_test_page import game_clock, later, light_preview, play_for, serve, shown
hp = lambda pg: pg.evaluate("()=>{const r=[...document.querySelectorAll('#runvitals .vit-hp')].map(e=>e.textContent.split(' / ')).map(x=>x[0]/x[1]);return r.reduce((a,x)=>a+x,0)/r.length}")  # the party's health by the bars

srv = serve(light_preview('combined.html'))
URL = 'http://127.0.0.1:%d/combined.html?testspeed=256' % srv.server_port
KEY = 'azeroth-arms-hero-v1'
OUT = Path('test-results/dungeon-death'); OUT.mkdir(parents=True, exist_ok=True)
SEED = "(d)=>{const h=d.h;['me'].concat(h.party).forEach(k=>h.hxp[k]=Battle.xpAt(h.level));localStorage.clear();localStorage.setItem(d.k,JSON.stringify({chars:[h],cur:h.id,hardcoreTold:true,sound:false,compAll:true}))}"
# Rooms of `lost` are lost: the enemies after the first one fall, then the party — the hero with a soulstone last (dead earlier, it stands up in the fight itself); the others are won at the first blow. __starts: [room, health share of every hero, enemies].
OBS = """(lost)=>{const B=Battle,make=B.createBattle,step=B.step;window.__starts=[];window.__lost=lost;Math.random=()=>.99;
B.createBattle=function(o){const s=make.call(this,Object.assign({seed:7},o));if(!B.ENCOUNTERS[o.encounter].room||o.party.length<5)return s;window.__starts.push([o.encounter,s.heroes.map(h=>h.hp/h.maxHp),s.enemies.map(e=>e.key)]);
 s.plan=window.__lost.includes(o.encounter)?'lose':'win';s.enemies.forEach((e,i)=>{if(s.plan==='win')e.hp=1;else if(i)e.hp=1;else e.maxHp=e.hp=1e7});return s};
B.step=function(s){if(s.plan==='lose'&&s.enemies.filter(e=>e.hp>0).length===1)s.heroes.forEach(h=>{if(h.hp>0)h.hp=h.soulstone&&s.heroes.some(o=>o!==h&&o.hp>0)?h.maxHp:1});return step.apply(this,arguments)}}"""
LOOK = """()=>{const m=document.getElementById('map'),me=document.getElementById('me'),c=m.querySelector('.corpse'),at=e=>e&&[parseFloat(e.style.left),parseFloat(e.style.top)];
 return {grey:m.classList.contains('spirit'),me:at(me),body:at(c),cap:(document.querySelector('#mapui .wcap')||{}).innerText||''}}"""
# The road takes about four seconds, a slow machine may look only after it: the page itself keeps how it started.
WATCH = "()=>{const look=%s;window.__road=null;new MutationObserver(()=>{if(!window.__road){const l=look();if(l.grey&&l.cap)window.__road=l}}).observe(document.body,{subtree:true,childList:true,attributes:true})}" % LOOK
near = lambda a, b, d=0.2: all(abs(x - y) <= d for x, y in zip(a, b))
PLAN = {'phone': dict(dk='deadmines', zone='westfall', at='deadm', door=[42, 72], yard=[51.7, 49.7], first='dm_rhahk', name='Крошшер Снида', second='dm_sneed', won=2, left=['shredder'], next='dm_mast'),
        'pc': dict(dk='stockade', zone='elwynn', at='ew_stockade', door=[18.5, 46], yard=[39.5, 60.5], first='stock_targorr', name='Декстрен Вард', second='stock_ward', won=3, left=['dextrenWard'], next='stock_south')}
def hero(p, **more):
    return dict({'id': 'dd-1', 'name': 'Проверка', 'race': 'human', 'cls': 'warrior', 'level': 24, 'xpCurve': 2, 'hxp': {}, 'party': ['me', 'priest', 'mage', 'rogue', 'hunter'], 'specs': {'me': 'prot'}, 'items': {'4541': 6}, 'slots': [], 'starterMeals': 1, 'gear': {}, 'money': 500,
                 'q': {}, 'zone': p['zone'], 'at': p['at'], 'intro': {'elwynn': 1, 'westfall': 1}, 'onboarding': False, 'starterKit': 1, 'tav': {'st': 0, 'coll': {}}}, **more)

# A broken axe (80 of 80, 9 silver) and a worn chest (9 of 90, 68 copper): test_durability.cjs.
WORN = {'items': {'5194': 1, '2041': 1, '4541': 6}, 'gear': {'mainhand': 5194, 'chest': 2041}, 'wear': {'5194': 80, '2041': 9}}

def page(b, **ctx):
    pg = game_clock(b.new_context(**ctx).new_page()); errors = []
    pg.on('pageerror', lambda e: errors.append(str(e))); pg.route('https://**/*', lambda r: r.abort()); pg.goto(URL, wait_until='load', timeout=180000); pg.set_default_timeout(20000)
    return pg, errors
def saved(pg): return pg.evaluate("(k)=>JSON.parse(localStorage.getItem(k)).chars[0]", KEY)
def enter(pg, h=None, lost=()):
    if h: pg.evaluate(SEED, {'h': h, 'k': KEY})
    pg.reload(wait_until='load'); pg.locator('#pa-enter').click(); shown(pg.locator('#sel-enter')); pg.evaluate(OBS, list(lost)); pg.evaluate(WATCH); pg.locator('#sel-enter').click()
def over(pg, n):
    """The results of the fight number n."""
    play_for(pg, "(n)=>window.__starts.length===n&&!document.getElementById('result').hidden", n); return pg.locator('#result').inner_text()
def road(pg):
    play_for(pg, '()=>window.__road'); return pg.evaluate('()=>window.__road')
def starts(pg): return pg.evaluate('()=>window.__starts')

def scenario(b, view, **ctx):
    p = PLAN[view]; pg, errors = page(b, **ctx); shot = lambda name: (later(pg, 400), pg.screenshot(path=str(OUT / f'{view}-{name}.png')))
    def lose(more=None):
        """A new run up to the second boss, which kills the party."""
        enter(pg, hero(p, **(more or {})), [p['second']]); pg.locator('#dm-map-entry').click(); pg.locator('[data-dm-start]').click()
        for n in range(1, p['won'] + 1): over(pg, n); pg.locator('#rnext').click()
        return over(pg, p['won'] + 1)
    text = lose(); s = saved(pg); shot('lost')
    assert text.upper().startswith('ПОРАЖЕНИЕ') and 'Дух' not in text and 'Новый забег' not in text, text
    assert s['spirit'] == {'z': p['zone'], 'x': p['door'][0], 'y': p['door'][1], 'at': p['at']} and near([s['pos']['x'], s['pos']['y']], p['yard']), s['spirit']
    rec = s['dungeon']; assert rec['dk'] == p['dk'] and rec['idx'] == p['won'] and rec['left'] == {p['second']: p['left']}, rec
    assert s['tav']['st'] == 10, 'the stones of the first boss'; same = lambda: {k: saved(pg)[k] for k in ('hxp', 'items', 'money', 'q', 'qprog', 'dungeon', 'tav')}; was = same()
    # the road: grey map, the spirit from the graveyard, the body at the entrance; the page is closed on it
    pg.locator('#back').click(); l = road(pg); assert l['grey'] and near(l['me'], p['yard']) and near(l['body'], p['door']) and 'Дух бежит ко входу' in l['cap'], l
    shot('run'); enter(pg); assert near(road(pg)['body'], p['door'])
    # the entrance: the same room, a half for everybody, nothing given twice
    shown(pg.locator('#rnext')); text = pg.locator('#result').inner_text(); shot('risen'); s = saved(pg)
    assert p['name'] in text and f" · {p['won']} из 10" in text and hp(pg) >= .48 and 'врагов: 1' in text, text
    assert not s['spirit'] and s['at'] == p['at'] and s['zone'] == p['zone'] and same() == was, (same(), was); assert starts(pg) == []
    enter(pg); shown(pg.locator('#rnext')); assert same() == was and hp(pg) >= .48, 'closed on this screen: the same screen'
    pg.evaluate("()=>{window.__lost=[]}"); pg.locator('#rnext').click(); over(pg, 1); assert starts(pg)[0][0] == p['second'] and starts(pg)[0][2] == p['left'] and all(.48 < x <= 1 for x in starts(pg)[0][1]), starts(pg)
    s = saved(pg); assert s['dungeon'] is None and s['tav']['st'] == 20 and s['hxp']['me'] > was['hxp']['me'], 'the second boss gives its own'
    pg.locator('#rnext').click(); over(pg, 2); assert starts(pg)[1][0] == p['next'] and len(starts(pg)[1][2]) >= 4, starts(pg)
    # killed in the same room again: only the boss is left; the wounds are of the death, no advice to wait and eat; no «Ещё раз»
    lose(); n = p['won'] + 1; assert pg.locator('#again').count() == 0; pg.locator('#back').click(); pg.locator('#rnext').click(); text = over(pg, n + 1); a = starts(pg)[n]; assert a[0] == p['second'] and a[2] == p['left'] and all(.48 < x <= 1 for x in a[1]) and 'раненым' not in text, (a, text)
    assert saved(pg)['spirit']['at'] == p['at'] and saved(pg)['dungeon']['idx'] == p['won'] and saved(pg)['tav']['st'] == 10
    # the rest is kept over a reload; the exit ends the run
    pg.locator('#back').click(); rest = pg.locator('#rrest'); shown(rest); rest.click(); play_for(pg, '()=>document.querySelector("#rrest").textContent==="Отдохнуть"'); assert hp(pg) == 1
    enter(pg); shown(rest); assert saved(pg)['dungeon']['used'] == 1 and hp(pg) == 1, pg.locator('#result').inner_text()
    pg.locator('#rexit').click(); assert 'Вы вышли'.upper() in pg.locator('#result').inner_text().upper(); pg.locator('#back').click(); pg.locator('#bnav').wait_for(state='visible'); s = saved(pg); assert s['dungeon'] is None and s['at'] == p['at'] and not pg.evaluate(LOOK)['grey']
    pg.locator('#dm-map-entry').click(); pg.locator('[data-dm-start]').click(); over(pg, 1); assert starts(pg)[0][0] != p['second'], 'a new run starts from the first room'
    if view == 'phone':
        shown(pg.locator('#rnext'))
        # the rules in the lobby; an old save; a broken record: the spirit still rises, the run is new
        enter(pg, hero(p)); pg.locator('#dm-map-entry').click(); lobby = pg.locator('#dm-lobby[open]'); lobby.locator('nav button', has_text='Правила').click(); assert 'Гибель отряда' in lobby.inner_text() and 'Та же комната' in lobby.inner_text(); shot('rules')
        for bad in ('x', {'dk': 'nowhere'}, dict(rec, idx=99)):
            enter(pg, hero(p, dungeon=bad)); pg.locator('#bnav').wait_for(state='visible'); assert not saved(pg).get('dungeon') and pg.locator('#battle').is_hidden(), bad
        # leaving a fight after a death: the run is over, as before
        enter(pg, hero(p, dungeon=rec, vitals={'at': 1, 'who': {}}), [p['second']]); pg.locator('#rnext').click(); play_for(pg, '()=>window.__starts.length===1'); pg.locator('#quit').click(); pg.locator('#bnav').wait_for(state='visible'); s = saved(pg); assert s['dungeon'] is None and not s['spirit'], s['dungeon']
    # a soulstone on the healer: she stands up in the same room and raises the others, no road; the stone is once a run
    text = lose({'party': ['me', 'priest', 'mage', 'rogue', 'warlock'], **WORN}); assert pg.locator('#stonerise').is_visible(), text
    shot('stone'); pg.locator('#stonerise').click(); shown(pg.locator('#rnext')); text = pg.locator('#result').inner_text(); shot('stone-risen'); s = saved(pg)
    assert p['name'] in text and not s['spirit'] and s['dungeon']['cd']['warlock'] == ['soulstoneUsed'] and s['dungeon']['inside'] == 1 and s['wear'] and pg.locator('#rrepair').count() == 0 and not pg.evaluate(LOOK)['grey'], (text, s['dungeon'])
    pg.locator('#rnext').click(); text = over(pg, p['won'] + 2); assert starts(pg)[p['won'] + 1][0] == p['second'] and pg.locator('#stonerise').count() == 0, text
    assert not errors, errors
    pg.context.close()

with sync_playwright() as pw:
    b = pw.chromium.launch()
    scenario(b, 'phone', viewport={'width': 390, 'height': 844}, device_scale_factor=2, has_touch=True)
    scenario(b, 'pc', viewport={'width': 1366, 'height': 768})
    # less motion: the spirit does not glide, then the party is in the room
    p = PLAN['phone']; pg, errors = page(b, viewport={'width': 390, 'height': 844}, reduced_motion='reduce')
    rec = {'dk': 'deadmines', 'rooms': pg.evaluate("()=>Battle.DUNGEONS.deadmines.rooms"), 'idx': 2, 'left': {}, 'found': [], 'used': 0, 'max': 2, 'xp': 5, 'kills': 2, 'loot': [], 'cd': {}}
    enter(pg, hero(p, at=None, pos={'x': 51.7, 'y': 49.7}, spirit={'z': 'westfall', 'x': 42, 'y': 72, 'at': 'deadm'}, dungeon=rec)); play_for(pg, "()=>document.querySelector('#map.spirit .me.spirit')")
    assert pg.evaluate("()=>document.getElementById('me').getAnimations().filter(a=>!(a instanceof CSSTransition)).length") == 0; shown(pg.locator('#rnext')); assert 'Крошшер Снида' in pg.locator('#result').inner_text() and not errors, errors
    # the repair at the entrance (owner 2026-12-31): all that is worn for the price of the merchant, the run goes on; no money — the button is off; whole — no button
    door = dict(at='deadm', spirit=None, dungeon=rec, vitals={'at': 1, 'who': {}}, **WORN); fix = pg.locator('#rrepair')
    enter(pg, hero(p, money=967, **door)); shown(fix); assert fix.is_disabled() and 'Не хватает денег' in fix.inner_text() and 'Сломано и не действует' in pg.locator('#doorspoilt').inner_text()
    enter(pg, hero(p, money=1000, **door)); shown(fix); later(pg, 400); pg.screenshot(path=str(OUT / 'phone-repair.png')); fix.click(); s = saved(pg)
    assert s['money'] == 32 and not s.get('wear') and s['dungeon']['idx'] == 2 and fix.count() == 0 and 'починены' in pg.locator('#doorspoilt').inner_text(), s
    later(pg, 200); pg.screenshot(path=str(OUT / 'phone-repaired.png')); enter(pg); shown(pg.locator('#rnext')); assert fix.count() == 0 and pg.locator('#doorspoilt').count() == 0
    enter(pg, hero(p, money=1000, **dict(door, dungeon=dict(rec, inside=1)))); shown(pg.locator('#rnext')); assert fix.count() == 0, 'inside, after a soulstone: no smith'
    pg.locator('#rnext').click(); over(pg, 1); assert fix.count() == 0 and not errors, 'between the rooms: no smith'
    b.close()
srv.shutdown()
print('Dungeon death browser test passed: second boss, grey map, reload on the road, same room, rests, killed again, soulstone, skip, exit, broken saves, less motion, repair at the entrance.')
