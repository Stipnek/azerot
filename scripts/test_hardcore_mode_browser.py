"""Owner 2026-12-24 («Хардкор»): a solo quest starts with 1–2 enemies; a checkbox in «Ещё» with its explanation makes it 1–3, the
choice is kept after a reload, «Пулл» still works; two enemies stand evenly, left and right on the phone, and the first pulled one takes the
middle. Built game (preview/index.html), synthetic save, test-only hook."""
import functools
import http.server
import os
from pathlib import Path
import threading
from playwright.sync_api import sync_playwright
from browser_test_page import page_dir

KEY = 'azeroth-arms-hero-v1'
html = Path('preview/index.html').read_text(encoding='utf-8')
anchor = '  if (S.chars.length) showSelect(); else openCreate();'
assert html.count(anchor) == 1, 'Test instrumentation anchor must be unique'
hook = r'''
  window.__cg = {
    more: function () { showWorld('more'); }, ready: function () { return !!S.hero; },
    sizes: function () { const q = QUESTS[qIdx('ef_candles')], r = Math.random, out = []; [0, 0.34, 0.5, 0.67, 0.99].forEach(function (v) { Math.random = function () { return v; }; prepareQuestEnemies(q); out.push(B.ENCOUNTERS.ef_candles.enemies.length); }); Math.random = r; return out; },
    start: function () { S.amb = null; S.enc = 'ef_candles'; setQ('ef_candles', 1); save(); startBattle(); paused = true; clearTimeout(timer); },
    foes: function () { const f = $('tokens').getBoundingClientRect(); return st.enemies.map(function (e) { const t = document.getElementById('t-' + e.id), r = t.getBoundingClientRect(); return { slot: e.slot, x: Math.round((r.left + r.width / 2 - f.left) / f.width * 100), y: Math.round(parseFloat(t.style.top)) }; }); }
  };
'''
html = html.replace(anchor, hook + anchor, 1)
hero = {'id': 'hardcore', 'name': 'Тихий', 'race': 'human', 'cls': 'warrior', 'level': 20, 'xpCurve': 2, 'hxp': {'me': 300000}, 'party': ['me'], 'specs': {'me': 'prot'},
        'tav': {'st': 0, 'coll': {}}, 'q': {'tutorial_team': 3}, 'qprog': {}, 'zone': 'elwynn', 'at': 'goldshire', 'onboarding': False,
        'intro': {'elwynn': 1}, 'items': {}, 'gear': {}, 'money': 0}
shots = os.environ.get('SHOT_DIR')
server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(http.server.SimpleHTTPRequestHandler, directory=page_dir(html)))
threading.Thread(target=server.serve_forever, daemon=True).start()
url = 'http://127.0.0.1:' + str(server.server_port) + '/?testspeed=256'
try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        for name, vp in (('phone', {'width': 412, 'height': 915}), ('desktop', {'width': 1280, 'height': 800})):
            ctx = b.new_context(viewport=vp, device_scale_factor=2 if shots else 1); pg = ctx.new_page(); errors = []
            pg.on('pageerror', lambda e: errors.append(str(e)))
            pg.route('https://**/*', lambda r: r.abort())
            pg.goto(url, wait_until='load', timeout=90000)
            pg.evaluate("(d)=>{localStorage.clear();localStorage.setItem(d.k,JSON.stringify({chars:[d.h],cur:d.h.id,hardcoreTold:true,sound:false,compAll:false,allQ:false}))}", {'k': KEY, 'h': hero})

            def enter():
                pg.reload(wait_until='load'); pg.locator('#sel-enter').click(timeout=30000)
                pg.wait_for_function('()=>window.__cg.ready()', timeout=30000)
            enter()
            pg.evaluate('()=>window.__cg.more()')
            box = pg.locator('#chk-hardcore')
            assert box.is_visible() and not box.is_checked(), 'an old save plays the ordinary game'
            assert pg.locator('#hardcore-text').is_visible(), 'the explanation is on the screen'
            assert 'случайно' not in pg.locator('#hardcore-text').inner_text(), 'owner 2026-12-23: that sentence is removed'
            assert pg.evaluate('()=>window.__cg.sizes()') == [1, 1, 2, 2, 2], 'ordinary: 1–2'
            box.check()
            assert pg.evaluate('()=>window.__cg.sizes()') == [1, 2, 2, 3, 3], 'hardcore: 1–3'
            # owner 2026-12-23: «Классические образы» goes to the bottom of the menu, full width
            # The row moves below a box added later (build info) 0.18 s later (mount of script-09): wait for the move, not for luck
            pg.wait_for_function("()=>{const b=[...document.querySelectorAll('#w-more>.box')].pop(),r=document.getElementById('looks-menu-row');return !!document.getElementById('az-build-info')&&!!r&&!!(b.compareDocumentPosition(r)&4)}", timeout=10000)
            lk = pg.evaluate('''()=>{const m=document.getElementById('w-more'),r=document.getElementById('looks-menu-row'),b=r.querySelector('button').getBoundingClientRect(),bx=[...m.querySelectorAll(':scope>.box')].map(x=>x.getBoundingClientRect());return {below:bx.every(x=>x.bottom<=b.top+1),w:b.width,box:bx[0].width}}''')
            assert lk['below'] and abs(lk['w'] - lk['box']) <= 2, ('looks button: last and full width', lk)
            if shots:
                pg.screenshot(path=f'{shots}/hardcore-{name}.png')
                pg.locator('#looks-menu-row').scroll_into_view_if_needed(); pg.screenshot(path=f'{shots}/looks-{name}.png')
            enter(); pg.evaluate('()=>window.__cg.more()')
            box = pg.locator('#chk-hardcore')
            assert box.is_checked(), 'kept after a reload'
            box.uncheck()
            pg.evaluate('()=>{const r=Math.random;Math.random=()=>0.99;window.__cg.start();Math.random=r}')
            pg.wait_for_selector('#skillbar #pull', timeout=60000); pg.wait_for_timeout(700)
            f = pg.evaluate('()=>window.__cg.foes()')
            assert [e['slot'] for e in f] == [1, 2] and f[0]['y'] == f[1]['y'], ('two enemies on one line', f)
            if name == 'phone': assert abs(f[0]['x'] + f[1]['x'] - 100) <= 2 and f[0]['x'] < 35, ('left and right, evenly', f)
            if shots: pg.screenshot(path=f'{shots}/pair-{name}.png')
            pg.locator('#pull').click(); pg.wait_for_timeout(700)
            f = pg.evaluate('()=>window.__cg.foes()')
            assert [e['slot'] for e in f] == [1, 2, 0], ('the pulled one takes the free middle place', f)
            if name == 'phone': assert abs(f[2]['x'] - 50) <= 2, f
            assert not errors, errors
            print('ok', name); ctx.close()
        b.close()
finally:
    server.shutdown()
print('Hardcore mode passed: 1–2 by default, 1–3 when on, kept in the save, two enemies stand evenly.')
