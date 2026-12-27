"""Three heroes against five in a group quest (owner 2026-12-26: «можно сделать 3 на 5, если легко»): the fight starts with the enemies of the zone file
(src/core/quest-foes.js), and all five stand on the screen: a phone, a narrow phone and a computer.
Built game (preview/index.html), a synthetic save, a test-only hook. Screenshots in test-results/quest-group-foes/."""
import functools
import http.server
import json
import threading
from pathlib import Path

from playwright.sync_api import sync_playwright
from browser_test_page import page_dir

OUT = Path('test-results/quest-group-foes')
OUT.mkdir(parents=True, exist_ok=True)
KEY = 'azeroth-arms-hero-v1'
FIGHTS = json.loads(Path('src/generated/quest-fights.json').read_text(encoding='utf-8'))['fights']
html = Path('preview/index.html').read_text(encoding='utf-8')
ANCHOR = '  if (S.chars.length) showSelect(); else openCreate();'
assert html.count(ANCHOR) == 1, 'Test instrumentation anchor must be unique'
HOOK = r'''
  window.__foesReady = function () { return !!S.hero; };
  window.__foesStart = function (k) { S.amb = null; S.enc = k; setQ(k, 1); save(); startBattle(); paused = true; clearTimeout(timer); return st.enemies.map(function (e) { return e.key; }); };
  window.__foesBack = function () { $('result').hidden = true; toPrep(); };
  /* Every living unit: its picture and its bars; the stage they must stay on. */
  window.__foesBoxes = function () { const box = function (el) { const r = el.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; };
    return { heroes: st.heroes.length, stage: box($('stage')), foes: st.enemies.map(function (e) { const t = $('t-' + e.id); return { key: e.key, face: box(t.querySelector('.tc')), bars: box(t.querySelector('.bars')) }; }),
      own: st.heroes.map(function (h) { return box($('t-' + h.id).querySelector('.tc')); }) }; };
'''
html = html.replace(ANCHOR, HOOK + ANCHOR, 1)
mate = lambda cls, sp, name: {'cls': cls, 'n': name, 'sp': sp, 'br': 0, 'r': 0, 'k': 1, 'race': 'human', 't': 1}
hero = {'id': 'three-five', 'name': 'Проверка', 'race': 'human', 'cls': 'mage', 'level': 40, 'xpCurve': 2, 'hxp': {'me': 3000000, 'g1': 3000000, 'g2': 3000000}, 'party': ['me', 'g1', 'g2'],
        'specs': {'me': 'fire'}, 'tav': {'st': 0, 'coll': {'g1': mate('priest', 'holy', 'Мирелла'), 'g2': mate('warrior', 'prot', 'Торбин')}}, 'q': {'tutorial_team': 3}, 'qprog': {}, 'zone': 'elwynn',
        'at': 'goldshire', 'onboarding': False, 'intro': {'elwynn': 1}, 'items': {}, 'gear': {}, 'money': 0}
# One quest with ordinary neighbours, one with a list and no goals, one with a boss of its own frame.
QUESTS = [k for k in ('hogger', 'rr_fangore', 'wf_brother') if len(FIGHTS[k]['enc']['enemies']) == 5]
assert QUESTS, 'no fight of five to look at'


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=page_dir(html)))
threading.Thread(target=server.serve_forever, daemon=True).start()
URL = 'http://127.0.0.1:%d/?testspeed=8' % server.server_port
cross = lambda a, b: max(0, min(a[2], b[2]) - max(a[0], b[0])) * max(0, min(a[3], b[3]) - max(a[1], b[1]))
area = lambda a: (a[2] - a[0]) * (a[3] - a[1])
try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        for name, w, h in (('phone', 390, 844), ('narrow', 320, 640), ('pc', 1366, 768)):
            pg = b.new_context(viewport={'width': w, 'height': h}).new_page()
            errors = []
            pg.on('pageerror', lambda e: errors.append(str(e)))
            pg.route('https://**/*', lambda r: r.abort())
            pg.goto(URL, wait_until='load', timeout=90000)
            pg.evaluate("(d)=>{localStorage.clear();localStorage.setItem(d.k,JSON.stringify({chars:[d.h],cur:d.h.id,hardcoreTold:true,sound:false,compAll:false,allQ:false}))}", {'k': KEY, 'h': hero})
            pg.reload(wait_until='load')
            pg.locator('#sel-enter').click(timeout=30000)
            pg.wait_for_function('()=>window.__foesReady()', timeout=30000)
            for k in QUESTS:
                foes = pg.evaluate('(k)=>window.__foesStart(k)', k)
                assert foes == FIGHTS[k]['enc']['enemies'], (k, foes)
                pg.wait_for_function("()=>!document.getElementById('battle').hidden")
                pg.wait_for_timeout(700)
                pg.screenshot(path=str(OUT / f'{k}-{name}.png'))
                box = pg.evaluate('()=>window.__foesBoxes()')
                assert box['heroes'] == 3 and len(box['foes']) == 5, box
                for f in box['foes']:
                    for part in ('face', 'bars'):
                        x0, y0, x1, y1 = f[part]
                        assert x1 > x0 and y1 > y0 and x0 >= -0.5 and y0 >= -0.5 and x1 <= w + 0.5 and y1 <= h + 0.5, ('on the screen', name, k, f['key'], part, f[part])
                faces = [f['face'] for f in box['foes']] + box['own']
                for i, one in enumerate(faces):
                    for two in faces[i + 1:]:
                        assert cross(one, two) <= 0.05 * min(area(one), area(two)), ('one stands on another', name, k, one, two)
                bars = [f['bars'] for f in box['foes']]
                for i, one in enumerate(bars):
                    for two in bars[i + 1:]:
                        assert cross(one, two) < 1, ('the health bars do not cover each other', name, k, one, two)
                pg.evaluate('()=>window.__foesBack()')
            assert not errors, errors
            pg.context.close()
            print('ok', name, QUESTS)
        b.close()
finally:
    server.shutdown()
print('Three against five on the battle screen passed.')
