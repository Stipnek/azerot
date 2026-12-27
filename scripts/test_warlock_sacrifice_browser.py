"""Owner 2026-12-18: Demonic Sacrifice is the player's choice before the fight — block «Жертвоприношение до боя» in «Отряд»
(src/scripts/script-06/180-battle-start.js: sacPanel, data-csac, save key hero.sacrifices; engine: warlockPreSacrifice in script-05/229).
Combined build, Chromium, isolated synthetic saves (no real save is touched), phone 412x915 x2:
- a level-35 Demonology warlock without the Demonic Sacrifice talent has no block;
- with the talent the block shows «Демон в бою» (chosen) and «В жертву»; «В жертву» is saved in hero.sacrifices and survives a reload;
- the hint names the Classic buff of the chosen demon (Battle.warlockClassic.sacrificeBuff: the voidwalker's «Выносливость скверны»);
- in a quest fight the demon does not come out and the warlock carries the buff; «Демон в бою» brings the demon back in the next fight.
Screenshot of the block: test-results/warlock-sacrifice/phone-block.png. The engine rules are in scripts/test_warlock_classic.cjs."""
import functools, http.server, threading
from pathlib import Path
from playwright.sync_api import sync_playwright
from lib_journal import pick_quest

class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory='preview'))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = 'http://127.0.0.1:%d/combined.html?testspeed=256' % srv.server_port
KEY = 'azeroth-arms-hero-v1'
OUT = Path('test-results/warlock-sacrifice'); OUT.mkdir(parents=True, exist_ok=True)
LEVEL = 35
# 20 points in Demonology tiers 1-4 open Demonic Sacrifice (tier 5); 21 points fit level 30+ (one point a level from 10)
WITH = {'impimp': 3, 'demonicembrace': 5, 'felintellect': 5, 'felstamina': 5, 'unholypower': 2, 'sacrifice': 1}
WITHOUT = {'impimp': 3, 'demonicembrace': 5, 'felintellect': 5, 'felstamina': 5, 'unholypower': 3}

def hero(talents):
    return {'id': 'sac-1', 'name': 'Гул', 'race': 'human', 'cls': 'warlock', 'level': LEVEL, 'xpCurve': 2, 'hxp': {}, 'party': ['me'],
            'specs': {'me': 'demo', 'warlock': 'demo'}, 'specTalents': {'demo': talents}, 'talentsV': 2, 'autoSpec15': {'version': 1, 'roll': 0, 'chosen': 'demo'},
            'pets': {'me': 'voidwalker'}, 'items': {}, 'gear': {}, 'money': 0, 'q': {'hogger': 1},
            'zone': 'elwynn', 'at': 'fedge', 'intro': {'elwynn': 1}, 'onboarding': False, 'starterKit': 1, 'tav': {'st': 0, 'coll': {}}}

SEED = "(d)=>{const h=d.h;h.hxp.me=Battle.xpAt(h.level);localStorage.clear();localStorage.setItem(d.k,JSON.stringify({chars:[h],cur:h.id,hardcoreTold:true,sound:false,compAll:false,allQ:true}))}"
# The battle state the UI creates, read at the first turn (the engine's own object: no UI text parsing)
OBS = "()=>{const o=Battle.createBattle;Battle.createBattle=function(){const s=o.apply(this,arguments);if(!arguments[0].preview&&arguments[0].encounter!=='test')window.__sacSt=s;return s;};}"
STATE = """()=>{const s=window.__sacSt,h=s.heroes[0],f=h.effects.find(x=>x.sacrifice);
  return {pets:(s.pets||[]).filter(p=>p.hp>0).map(p=>p.spec||p.pet||p.name),buff:f?{name:f.name,sec:f.sec}:null};}"""

def enter(pg):
    pg.reload(wait_until='load'); pg.evaluate(OBS); pg.locator('#pa-enter').click(); pg.locator('#sel-enter').click()

def party_tab(pg):
    pg.locator('#bnav [data-tab="party"]').click(); pg.wait_for_timeout(200)

def saved(pg):
    return pg.evaluate("(k)=>JSON.parse(localStorage.getItem(k)).chars[0].sacrifices||null", KEY)

def fight(pg):
    pg.locator('#bnav [data-tab="map"]').click(); pick_quest(pg, 'hogger')
    pg.locator('#q-take, #q-fight').first.wait_for(state='visible', timeout=20000)
    if pg.locator('#q-take').is_visible():
        pg.locator('#q-take').click()
    pg.locator('#q-fight').click()
    pg.wait_for_function('()=>!!window.__sacSt', timeout=60000)
    return pg.evaluate(STATE)

with sync_playwright() as p:
    b = p.chromium.launch()
    c = b.new_context(viewport={'width': 412, 'height': 915}, device_scale_factor=2); pg = c.new_page(); errors = []
    pg.on('pageerror', lambda e: errors.append(str(e))); pg.route('https://**/*', lambda r: r.abort())
    pg.goto(URL, wait_until='load', timeout=180000)

    pg.evaluate(SEED, {'k': KEY, 'h': hero(WITHOUT)}); enter(pg); party_tab(pg)
    assert pg.locator('[data-prep="pet"]').count() == 1, 'the pet block is there'
    assert pg.locator('[data-prep="sacrifice"]').count() == 0, 'no sacrifice block without the talent'

    pg.evaluate(SEED, {'k': KEY, 'h': hero(WITH)}); enter(pg); party_tab(pg)
    blk = pg.locator('[data-prep="sacrifice"]').first
    assert blk.count() == 1, 'the block is there with the talent'
    assert blk.locator('[data-csac="keep"]').get_attribute('aria-checked') == 'true', 'by default the demon fights'
    assert blk.locator('.hint').count() == 0
    blk.locator('[data-csac="sacrifice"]').click(); pg.wait_for_timeout(200)
    assert saved(pg) == {'me': True}, saved(pg)

    enter(pg); party_tab(pg)
    blk = pg.locator('[data-prep="sacrifice"]').first
    assert blk.locator('[data-csac="sacrifice"]').get_attribute('aria-checked') == 'true', 'the choice survives a reload'
    want = pg.evaluate("(l)=>Battle.warlockClassic.sacrificeBuff('voidwalker',l)", LEVEL)
    hint = blk.locator('.hint').inner_text()
    assert want['name'] == 'Выносливость скверны', want
    assert hint.startswith('«Выносливость скверны»:') and hint.endswith(', 30 мин.'), hint
    blk.scroll_into_view_if_needed(); pg.wait_for_timeout(200)
    blk.screenshot(path=str(OUT / 'phone-block.png')); pg.screenshot(path=str(OUT / 'phone-party.png'))

    st = fight(pg)
    assert st['pets'] == [], 'the sacrificed demon stays out: %r' % st
    assert st['buff'] and st['buff']['name'] == 'Выносливость скверны' and st['buff']['sec'] == 1800, st

    enter(pg); party_tab(pg)
    pg.locator('[data-prep="sacrifice"] [data-csac="keep"]').first.click(); pg.wait_for_timeout(200)
    assert saved(pg) == {}, saved(pg)
    assert pg.locator('[data-prep="sacrifice"] .hint').count() == 0
    st = fight(pg)
    assert len(st['pets']) == 1 and st['buff'] is None, 'the demon is back: %r' % st
    assert not errors, errors
    c.close(); b.close()
srv.shutdown()
print('Warlock sacrifice block: hidden without the talent, choice saved, Classic buff hint, demon out of the fight and back.')
