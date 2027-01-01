"""Sounds outside the fight (script-06/176, Classic; owner 2027-01-01): windows, a thing in the hand, coins, the smith. Chromium, isolated synthetic save.
Each step is done by a tap and must be heard by exactly its sounds; with the sound off nothing plays and the save comes out the same.
The page gets a probe while it is served; the game itself has none.
python3 scripts/build_combined_preview.py && python3 scripts/test_window_sound_browser.py"""
import functools, http.server, json, threading
from pathlib import Path
from playwright.sync_api import sync_playwright
from browser_test_page import game_clock, later, play_for, settle, shown

ROOT = Path(__file__).resolve().parents[1]; KEY, ANCHOR = 'azeroth-arms-hero-v1', '  function soundClear() {'
S = json.loads((ROOT / 'scripts/data/classic-spell-sounds.json').read_text(encoding='utf-8'))
PROBE = r"""  window.__heard = []; const spellPlain = spellSound; spellSound = function (key, event, sec, who) { const v = spellPlain(key, event, sec, who); if (v) window.__heard.push(key + ':' + event); return v; };
"""
HERO = {'id': 'window-1', 'name': 'Звук', 'race': 'human', 'cls': 'warrior', 'level': 19, 'xpCurve': 2, 'party': ['me'], 'specs': {'me': 'arms'}, 'talentsV': 2, 'items': {'5194': 1, '1819': 1, '1433': 3, '2589': 20, '723': 3, '159': 5},
        'gear': {'mainhand': 5194, 'chest': 1433}, 'wear': {'5194': 40, '1433': 20}, 'money': 90000, 'q': {}, 'zone': 'elwynn', 'at': 'goldshire', 'intro': {'elwynn': 1}, 'starterKit': 1, 'starterMeals': 1, 'onboarding': False, 'tav': {'st': 3, 'coll': {}}}

VEST = 3151
ROOM = '''(vest)=>{const run=Battle.newRun;Battle.newRun=function(){const r=run.apply(this,arguments);r.rooms=['stock_hall','stock_targorr'];return r};let n=0;Battle.rollEnemyLoot=()=>n++?[[2589,2,0]]:[[vest,1,0],[2589,2,0]];
  const make=Battle.createBattle;Battle.createBattle=function(a){const s=make.call(this,Object.assign({},a,{seed:7}));if(a.encounter!=='test')s.heroes.forEach(u=>{u.hp*=50;u.maxHp*=50}),s.enemies.forEach(e=>{e.hp=1;e.dodgeBase=e.parryBase=-9});return s}}'''


class Page(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass

    def do_GET(self):
        if self.path.split('?')[0] != '/combined.html': return super().do_GET()
        text = (ROOT / 'preview/combined.html').read_text(encoding='utf-8'); assert text.count(ANCHOR) == 1, 'the place of the probe (script-06/175)'
        body = text.replace(ANCHOR, PROBE + ANCHOR).encode(); self.send_response(200); self.send_header('Content-Type', 'text/html; charset=utf-8'); self.send_header('Content-Length', str(len(body))); self.end_headers(); self.wfile.write(body)


def thing(item, event): return 'thing:%s:%s' % (next(g for g, x in S['things'].items() if item in x['items']), event)
def ui(*names): return ['ui:%s:play' % n for n in names]


def walk(b, sound, phone):
    pg = game_clock(b.new_context(viewport={'width': 412, 'height': 915} if phone else {'width': 1366, 'height': 768}).new_page()); errors = []; pg.set_default_timeout(20000)
    pg.on('pageerror', lambda e: errors.append(str(e))); pg.route('https://**/*', lambda r: r.abort()); pg.goto('http://127.0.0.1:%d/combined.html?ambush=0' % srv.server_port, wait_until='load', timeout=180000)
    pg.evaluate("(d)=>{d.h.hxp={me:Battle.xpAt(19)};localStorage.clear();localStorage.setItem(d.k,JSON.stringify({chars:[d.h],cur:d.h.id,hardcoreTold:true,sound:d.s,compAll:false}))}", {'k': KEY, 'h': HERO, 's': sound}); pg.reload(wait_until='load')
    pg.locator('#pa-enter').click(); pg.locator('#sel-enter').click(); shown(pg.locator('#az-services-toggle')); settle(pg)

    def step(what, act, *want):
        pg.evaluate('()=>{__heard.length=0}'); act(); later(pg, 700); got = pg.evaluate('()=>__heard.slice()')
        assert got == (list(want) if sound else []), (what, 'sound' if sound else 'silence', got, want)
    tap = lambda sel: (lambda: pg.locator(sel).first.click())
    step('the hero', tap('#bnav [data-tab="hero"]'), *ui('sheetOpen'))
    gear = 'dialog.az-full-gear[open]' if phone else '#w-hero .az-hero-gear'
    if phone: step('the bag', lambda: pg.locator('#w-hero').get_by_role('button', name='Экипировка', exact=True).click(), *ui('bagOpen'))
    pg.locator(gear + ' .az-cb-slot[data-item-id="1819"]').click(); step('a weapon put on', lambda: pg.locator(gear + ' .az-cf-tip button', has_text='Надеть').or_(pg.locator(gear + ' .az-cf-tip [data-gear-key]')).first.click(), thing(1819, 'put'))
    if phone: step('the bag closed', tap(gear + ' .az-cf-close'), *ui('bagClose'))
    step('the book', tap('#bnav [data-tab="book"]'), *ui('bookOpen')); step('the book closed', tap('#bnav [data-tab="book"]'), *ui('bookClose'))

    def service(name): pg.locator('#az-services-toggle').click(); pg.locator('#az-services-menu button', has_text=name).first.click()
    step('the merchant', lambda: service('Торговец'), *ui('sheetOpen')); step('a tab', tap('#vendor-tab-sale'), *ui('sheetTab'))
    step('all junk sold: one sound of coins', tap('.az-mf-junk'), *ui('coins'))
    step('the smith', tap('.az-mf-repair'), *ui('sheetTab')); step('all repaired', tap('[data-repair-all]'), *ui('repair'))
    step('goods', tap('#vendor-tab-food'), *ui('sheetTab')); pg.locator('.az-mf-item:not([disabled])').first.click()
    had = pg.evaluate('k=>JSON.parse(localStorage.getItem(k)).chars[0].items', KEY); pg.evaluate('()=>{__heard.length=0}'); pg.locator('.az-mf-tip .btn').first.click(); later(pg, 700); now = pg.evaluate('k=>JSON.parse(localStorage.getItem(k)).chars[0].items', KEY)
    got, = [int(i) for i in now if now[i] != had.get(i)]; assert pg.evaluate('()=>__heard') == ([*ui('coins'), thing(got, 'put')] if sound else []), ('bought', got)
    step('the merchant closed', lambda: pg.evaluate("()=>document.querySelector('dialog.az-mf-dialog').close()"), *ui('sheetClose'))
    step('the talents', tap('#bnav [data-tab="hero"]'), *ui('sheetOpen')); step('the tree', lambda: pg.keyboard.press('n'), *ui('talentOpen')); step('the tree closed', lambda: pg.keyboard.press('Escape'), *ui('talentClose')); step('the map', tap('#bnav [data-tab="map"]'), *ui('sheetClose'))
    save = pg.evaluate("k=>{const h=JSON.parse(localStorage.getItem(k)).chars[0];return JSON.stringify([h.items,h.gear,h.wear,h.money])}", KEY)  # before the fight: its coins are drawn at random
    # a room won at once: the coins of the dead, then one thing, the best one, however many there are
    pg.evaluate(ROOM, VEST); pg.evaluate('()=>{__heard.length=0}'); pg.locator('#dm-map-entry').click(); shown(pg.locator('#dm-lobby [data-dm-start]')); pg.locator('#dm-lobby [data-dm-start]').click()
    play_for(pg, "()=>!!document.querySelector('#result [data-loot]')", 'the loot', seconds=60); later(pg, 900); got = [x for x in pg.evaluate('()=>__heard') if x.startswith(('ui:', 'thing:'))]
    assert got == ([*ui('coins'), thing(VEST, 'take')] if sound else []), ('the loot of the room', got)
    assert not errors, errors; pg.context.close(); return save


srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Page, directory=str(ROOT / 'preview'))); threading.Thread(target=srv.serve_forever, daemon=True).start()
try:
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required'])
        for phone in (True, False):
            assert walk(b, True, phone) == walk(b, False, phone), 'sounds change nothing in the save'; print('ok', 'phone' if phone else 'computer')
        b.close()
finally:
    srv.shutdown()
