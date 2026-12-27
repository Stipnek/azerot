"""Review 2026-12-14, bug Б2: the skill bar and «Пулл» were empty until the hero's first turn — when enemies go first the player saw
neither the abilities nor the pull button (owner 2026-12-05: «кнопка пула должна работать всегда»). Now the main hero's bar is drawn
when the fight starts and stays as bright whoever acts (live battle, 2026-12-25); «Пулл» is there and lit; the bar is cleared after the fight.
Built game (preview/index.html), synthetic save, test-only hooks; Chromium phone and desktop sizes."""
import functools
import http.server
from pathlib import Path
import threading
from playwright.sync_api import sync_playwright
from browser_test_page import page_dir  # instrumented page served from disk, not through page.route (12 s a load)

KEY = 'azeroth-arms-hero-v1'
html = Path('preview/index.html').read_text(encoding='utf-8')
anchor = '  if (S.chars.length) showSelect(); else openCreate();'
assert html.count(anchor) == 1, 'Test instrumentation anchor must be unique'
hook = r'''
  window.__sbReady = function () { return !!S.hero; };
  /* Start a solo kill quest with the playback held: the state right after beginBattle, before any turn. */
  window.__sbStart = function (k) { S.amb = null; S.enc = k; setQ(k, 1); save(); startBattle(); paused = true; return true; };
  window.__sbInfo = function () { const el = document.getElementById('skillbar'), m = st.heroes.find(function (h) { return h.isMain; }), pull = document.getElementById('pull');
    return { current: st.current, over: st.over, row: !!el.querySelector('.abrow'), op: +getComputedStyle(el.querySelector('.abrow .ab:not(.pullc)') || el).opacity, skills: el.querySelectorAll('.abrow .ab[data-sk]').length,
      pull: !!pull, pullOff: !pull || pull.classList.contains('unusable'), mainSkills: (m.skills || []).length, alive: st.enemies.filter(function (e) { return e.hp > 0; }).length }; };
  window.__sbEnemyTurn = function () { st.current = st.enemies[0].id; renderSkillBar(); };
  window.__sbHeroTurn = function () { st.current = st.heroes.find(function (h) { return h.isMain; }).id; renderSkillBar(); };
  window.__sbEnd = function () { st.over = true; st.result = 'win'; renderSkillBar(); };
'''
html = html.replace(anchor, hook + anchor, 1)
hero = {'id': 'skill-bar-start', 'name': 'Панель', 'race': 'human', 'cls': 'warrior', 'level': 10, 'xpCurve': 2, 'hxp': {'me': 28000}, 'party': ['me'], 'specs': {'me': 'arms'},
        'tav': {'st': 0, 'coll': {}}, 'q': {'tutorial_team': 3}, 'qprog': {}, 'zone': 'elwynn', 'at': 'goldshire', 'onboarding': False,
        'intro': {'elwynn': 1}, 'items': {}, 'gear': {}, 'money': 0}


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=page_dir(html)))
threading.Thread(target=server.serve_forever, daemon=True).start()
url = 'http://127.0.0.1:' + str(server.server_port) + '/?testspeed=256'
Path('test-results/skill-bar-start').mkdir(parents=True, exist_ok=True)
try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        for name, vp in (('phone', {'width': 412, 'height': 915}), ('desktop', {'width': 1280, 'height': 800})):
            ctx = b.new_context(viewport=vp); pg = ctx.new_page(); errors = []
            pg.on('pageerror', lambda e: errors.append(str(e)))
            pg.route('https://**/*', lambda r: r.abort())
            pg.goto(url, wait_until='load', timeout=90000)
            pg.evaluate("(d)=>{localStorage.clear();localStorage.setItem(d.k,JSON.stringify({chars:[d.h],cur:d.h.id,hardcoreTold:true,sound:false,compAll:false,allQ:false}))}", {'k': KEY, 'h': hero})
            pg.reload(wait_until='load'); pg.locator('#sel-enter').click(timeout=30000)
            pg.wait_for_function('()=>window.__sbReady()', timeout=30000)
            pg.evaluate("()=>window.__sbStart('ef_candles')")
            pg.wait_for_function("()=>!document.getElementById('battle').hidden")
            i = pg.evaluate('()=>window.__sbInfo()')
            assert i['current'] is None, ('no turn has been played yet', i)
            assert i['row'] and i['op'] > 0.99, ('the hero bar is there from the start, bright', i)
            assert i['skills'] >= 2 and i['mainSkills'] > 0, ('the main hero auto-attack and abilities are on the bar', i)
            assert i['pull'] and not i['pullOff'], ('«Пулл» is there and lit before the first turn', i)
            pg.screenshot(path='test-results/skill-bar-start/start-%s.png' % name)
            pg.evaluate('()=>window.__sbEnemyTurn()')
            i = pg.evaluate('()=>window.__sbInfo()')
            assert i['row'] and i['op'] > 0.99 and i['pull'], ('an enemy acts before the hero: the bar stays, bright, with «Пулл»', i)
            pg.evaluate('()=>window.__sbHeroTurn()')
            i = pg.evaluate('()=>window.__sbInfo()')
            assert i['row'] and i['op'] > 0.99 and i['pull'], ('the hero acts: the same bar', i)
            pg.evaluate('()=>window.__sbEnd()')
            i = pg.evaluate('()=>window.__sbInfo()')
            assert not i['row'] and not i['pull'], ('the bar is cleared after the fight', i)
            assert not errors, errors
            print('ok', name)
            ctx.close()
        b.close()
finally:
    server.shutdown()
print('Skill bar at the fight start passed: the hero bar and «Пулл» from the start, as bright whoever acts, cleared after the fight.')
