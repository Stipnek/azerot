"""Owner 2026-12-24: «кнопку „Следующий бой“ делай» and experience «как в классике». After a victory with goals left the summary offers the next
fight at once (goal progress goes on), after the last goal only the map, after a defeat only the map; the summary tells the experience the hero
got in this fight, not the reward of the quest. Walking to a place for the first time gives its Classic experience once, kept in the save; a new
level just before a fight shows its windows on the map after the fight, not over it. Built game (preview/index.html), synthetic save, test-only hook."""
import functools
import http.server
from pathlib import Path
import threading
from playwright.sync_api import sync_playwright
from browser_test_page import page_dir

KEY = 'azeroth-arms-hero-v1'
html = Path('preview/index.html').read_text(encoding='utf-8')
anchor = '  if (S.chars.length) showSelect(); else openCreate();'
assert html.count(anchor) == 1, 'Test instrumentation anchor must be unique'
hook = r'''
  window.__nf = {
    ready: function () { return !!S.hero; }, xp: function () { return S.hero.hxp.me; }, prog: function () { return ((S.hero.qprog || {}).ef_candles || [0])[0] || 0; },
    start: function () { S.amb = null; S.enc = 'ef_candles'; setQ('ef_candles', 1); save(); startBattle(); },
    end: function (win) { (win ? st.enemies : st.heroes).forEach(function (u) { u.hp = 0; }); st.over = true; st.result = win ? 'win' : 'lose'; finish(); },
    battle: function () { return { on: !$('battle').hidden, over: !st || !!st.over, foes: st ? st.enemies.length : 0 }; },
    stop: function () { paused = true; clearTimeout(timer); },
    go: function (at) { travel(at, function () { window.__nfAt = at; renderMap(); }); }, explore: exploreHere, cross: function (at) { crossZone(at, function () {}); }, map: function () { toPrep(); },
    level: function (l) { S.hero.hxp.me = B.xpAt(l) - 1; syncLevel(); save(); }, candles: function (n) { S.hero.qprog.ef_candles = [n]; }
  };
'''
html = html.replace(anchor, hook + anchor, 1)
hero = {'id': 'next', 'name': 'Свеча', 'race': 'human', 'cls': 'warrior', 'level': 7, 'xpCurve': 2, 'hxp': {'me': 12000}, 'party': ['me'], 'specs': {'me': 'arms'},
        'tav': {'st': 0, 'coll': {}}, 'q': {'tutorial_team': 3}, 'qprog': {}, 'zone': 'elwynn', 'at': 'abbey', 'onboarding': False,
        'intro': {'elwynn': 1}, 'items': {}, 'gear': {}, 'money': 0}
server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(http.server.SimpleHTTPRequestHandler, directory=page_dir(html)))
threading.Thread(target=server.serve_forever, daemon=True).start()
Path('test-results/next-fight').mkdir(parents=True, exist_ok=True)
try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        ctx = b.new_context(viewport={'width': 412, 'height': 915}, device_scale_factor=2); pg = ctx.new_page(); errors = []
        pg.on('pageerror', lambda e: errors.append(str(e)))
        pg.route('https://**/*', lambda r: r.abort())
        pg.add_init_script('Math.random=()=>0.5;')  # no ambush on the road, every kobold drops its candle (Classic: 66%), a fight starts with two
        pg.goto('http://127.0.0.1:' + str(server.server_port) + '/?testspeed=256', wait_until='load', timeout=90000)
        pg.evaluate("(d)=>{localStorage.clear();localStorage.setItem(d.k,JSON.stringify({chars:[d.h],cur:d.h.id,hardcoreTold:true,sound:false,compAll:false}))}", {'k': KEY, 'h': hero})

        def enter():
            pg.reload(wait_until='load'); pg.locator('#sel-enter').click(timeout=30000)
            pg.wait_for_function('()=>window.__nf.ready()', timeout=30000)
        xp = lambda: pg.evaluate('()=>window.__nf.xp()')

        def walk(at):
            pg.evaluate("(at)=>{window.__nfAt='';window.__nf.go(at)}", at)
            if pg.locator('[data-walkskip]').count():
                pg.locator('[data-walkskip]').click()
            pg.wait_for_function('(at)=>window.__nfAt===at', arg=at, timeout=20000)
        enter()
        # a place gives its experience once: Goldshire, area level 5 -> 45 of Classic
        x0 = xp(); walk('goldshire')
        assert xp() == x0 + 45, ('Goldshire discovered', x0, xp())
        pg.wait_for_selector('#gtoast.on'); assert pg.locator('#gtoast').inner_text() == 'Открыто: Златоземье\n+45 опыта'
        pg.wait_for_timeout(400); pg.screenshot(path='test-results/next-fight/explore.png')
        walk('abbey'); walk('goldshire'); assert xp() == x0 + 45, 'only once; the abbey has no experience in Classic'
        enter(); walk('abbey'); walk('goldshire'); assert xp() == x0 + 45, 'kept in the save'

        def fight(win):
            pg.wait_for_function('()=>window.__nf.battle().on&&!window.__nf.battle().over', timeout=20000)
            pg.evaluate('()=>window.__nf.stop()'); before, foes = xp(), pg.evaluate('()=>window.__nf.battle().foes')
            pg.evaluate('(w)=>window.__nf.end(w)', win)
            pg.wait_for_selector('#result:not([hidden])')
            return xp() - before, foes, pg.locator('#result').inner_text(), [t.strip() for t in pg.locator('#result .btns button').all_inner_texts()]
        pg.evaluate('()=>window.__nf.start()')
        got, foes, text, buttons = fight(True)
        assert got > 0 and f'Опыт за бой: {got}' in text, ('the experience of this fight', got, text[:200])
        assert buttons == ['Следующий бой', 'На карту'] and pg.evaluate('()=>window.__nf.prog()') == foes == 2, (buttons, foes)
        pg.screenshot(path='test-results/next-fight/summary.png')
        pg.locator('#nextfight').click()
        got, foes, text, buttons = fight(True)
        assert pg.evaluate('()=>window.__nf.prog()') == 4 and buttons[0] == 'Следующий бой', 'the goals go on in the next fight'
        pg.locator('#nextfight').click()
        got, foes, text, buttons = fight(False)
        assert buttons == ['На карту'] and got == 0 and 'Опыт за бой' not in text, (buttons, got)
        pg.evaluate('()=>window.__nf.candles(7)'); pg.locator('#back').click(); pg.locator('[data-walkskip]').click(); pg.wait_for_function("()=>!document.querySelector('#mapui .wcap')"); pg.evaluate('()=>window.__nf.start()')
        got, foes, text, buttons = fight(True)
        assert buttons == ['На карту'] and 'Задание выполнено' in text, ('the last goal: no next fight', buttons)
        pg.locator('#back').click(); pg.wait_for_function("()=>document.getElementById('battle').hidden")
        # a place that brings a new level right before a fight: its windows wait for the map
        pg.evaluate("()=>{window.__nf.level(8);window.__nf.explore('azora');window.__nf.start()}")
        pg.wait_for_selector('#lvup.on', timeout=5000); pg.evaluate('()=>window.__nf.stop()'); pg.locator('#lvup').click(); pg.wait_for_timeout(300)
        assert pg.locator('#az-newskill:not([hidden])').count() == 0, 'no window over the fight'
        pg.evaluate('()=>window.__nf.end(false)'); pg.locator('#back').click()
        pg.wait_for_selector('#az-newskill:not([hidden])', timeout=5000)
        # a border place counts as well: Dun Algaz of the Wetlands
        pg.evaluate("()=>window.__nf.map()"); x0 = xp(); pg.evaluate("()=>window.__nf.cross('wt_algaz')"); x1 = xp(); assert x1 > x0, 'crossing into a zone discovers its border place'
        pg.evaluate("()=>window.__nf.cross('wt_algaz')"); assert xp() == x1
        assert not errors, errors
        b.close()
finally:
    server.shutdown()
print('Next fight passed: the button while goals are left, the experience of the fight, places discovered once, level windows after the fight.')
