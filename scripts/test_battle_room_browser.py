"""Enemies on a wide screen never stand on each other (found by test_battle_calm on 2026-12-27, once in several runs): one steps beside his
left neighbour, the neighbour goes back to his place (fear, regroup) — the one on the right gives the room back.
Built game (preview/index.html), synthetic save, test-only hooks."""
import functools
import http.server
import threading
from pathlib import Path
from playwright.sync_api import sync_playwright
from browser_test_page import page_dir

KEY = 'azeroth-arms-hero-v1'
html = Path('preview/index.html').read_text(encoding='utf-8')
anchor = '  if (S.chars.length) showSelect(); else openCreate();'
assert html.count(anchor) == 1, 'Test instrumentation anchor must be unique'
html = html.replace(anchor, r'''
  window.__room = { ready: function () { return !!S.hero; },
    start: function (k) { S.amb = null; S.enc = k; setQ(k, 1); save(); startBattle(); paused = true;
      while (this.row().length < 4) { const e = B.pullEnemy(st, st.enemies[0].key); if (!e) break; placePulled(e); syncFoes(); } return this.row().length; },
    row: function () { return st.enemies.filter(function (e) { return e.hp > 0 && !e.ghost; }).sort(function (a, b) { return toks[a.id].el.offsetLeft - toks[b.id].el.offsetLeft; }); },
    walk: function (i, share) { approachStep(this.row()[i], share, 0.05); }, back: function (i) { retreatStep(this.row()[i].id); },
    over: function () { const r = this.row().map(function (e) { return toks[e.id].tc.getBoundingClientRect(); }); return r.slice(1).map(function (b, i) { return Math.round(r[i].right - b.left); }); },
    step: function (i) { return toks[this.row()[i].id].el.dataset.approach || ''; } };
''' + anchor, 1)
hero = {'id': 'room-1', 'name': 'Ряд', 'race': 'human', 'cls': 'warrior', 'level': 10, 'xpCurve': 2, 'hxp': {'me': 28000}, 'party': ['me'], 'specs': {'me': 'arms'}, 'tav': {'st': 0, 'coll': {}},
        'q': {'tutorial_team': 3}, 'qprog': {}, 'zone': 'elwynn', 'at': 'goldshire', 'onboarding': False, 'intro': {'elwynn': 1}, 'items': {}, 'gear': {}, 'money': 0}


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=page_dir(html)))
threading.Thread(target=server.serve_forever, daemon=True).start()
url = 'http://127.0.0.1:%d/?testentry=1' % server.server_port
with sync_playwright() as p:
    b = p.chromium.launch()
    for w, h in ((1024, 768), (1366, 768)):
        pg = b.new_context(viewport={'width': w, 'height': h}).new_page(); errors = []
        pg.on('pageerror', lambda e: errors.append(str(e))); pg.route('https://**/*', lambda r: r.abort())
        pg.goto(url, wait_until='load', timeout=90000)
        pg.evaluate("(d)=>{localStorage.clear();localStorage.setItem(d.k,JSON.stringify({chars:[d.h],cur:d.h.id,hardcoreTold:true,sound:false,compAll:false,allQ:true}))}", {'k': KEY, 'h': hero})
        pg.reload(wait_until='load'); pg.locator('#sel-enter').click(timeout=30000); pg.wait_for_function('()=>__room.ready()')
        assert pg.evaluate("()=>__room.start('ef_candles')") >= 3; pg.wait_for_timeout(700)
        over = lambda: (pg.wait_for_timeout(900), pg.evaluate('()=>__room.over()'))[1]
        assert max(over()) <= 1, ('at the start', over())
        n = len(over()) + 1; gap = max(-9, max(over()))  # 10 px for the flinch of a blow, or as much as the row itself has
        for i in range(n):  # everyone comes nearer, the left one first: the next one takes the place he has left
            pg.evaluate('(i)=>__room.walk(i,1)', i); pg.wait_for_timeout(120)
        r = over(); assert max(r) <= gap, (w, 'all came nearer', r)
        stepped = pg.evaluate('()=>__room.step(1)'); assert float(stepped.split(',')[0]) < 0, (w, 'the second one did step', stepped)
        pg.evaluate('()=>__room.back(0)'); r = over(); assert max(r) <= gap, (w, 'the first went back: the second gives him room', r)
        pg.evaluate('()=>__room.back(1)'); r = over(); assert max(r) <= gap, (w, 'the second went back too', r)
        pg.evaluate('()=>{__room.walk(0,1)}'); pg.wait_for_timeout(200); pg.evaluate('()=>{__room.walk(1,.4);__room.back(0);__room.walk(1,1)}')  # the way of the second is under way when the first goes back
        r = over(); assert max(r) <= gap, (w, 'a way under way stops beside him', r)
        assert not errors, errors
    b.close()
server.shutdown()
print('Battle room passed: an enemy beside another gives him his place back.')
