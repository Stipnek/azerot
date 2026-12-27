"""Владелец 2026-12-09: на вкладке «Отряд» иконки Возложения рук и щита меньше своих рамок — растянуть на всю рамку.

Built game (preview/index.html), synthetic save: paladin 40 with Lay on Hands charging (2 of 5). The WoW icon inside
each .az-charge-ic frame must fill it (within 1 px), the dark sector must cover the same box. External HTTPS blocked.
"""
import functools
import http.server
import threading
from pathlib import Path
from playwright.sync_api import sync_playwright
from browser_test_page import light_preview

KEY = 'azeroth-arms-hero-v1'
OUT = Path('test-results/fight-charges-browser')
OUT.mkdir(parents=True, exist_ok=True)
hero = {'id': 'charges-browser', 'name': 'Заряды', 'race': 'human', 'cls': 'paladin', 'level': 40, 'xpCurve': 2, 'hxp': {'me': 499000},
        'party': ['me'], 'specs': {'me': 'holy'}, 'tav': {'st': 0, 'coll': {}}, 'q': {'tutorial_team': 3}, 'qprog': {}, 'zone': 'elwynn',
        'at': 'goldshire', 'onboarding': False, 'intro': {'elwynn': 1}, 'items': {}, 'gear': {}, 'money': 0,
        'fightCharges': {'me': {'layhands': 2}}}
server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(http.server.SimpleHTTPRequestHandler, directory=light_preview()))
threading.Thread(target=server.serve_forever, daemon=True).start()
url = f'http://127.0.0.1:{server.server_port}/index.html?testspeed=256'
try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        for label, vp in (('s23fe', {'width': 412, 'height': 915}), ('desktop', {'width': 1280, 'height': 900})):
            ctx = b.new_context(viewport=vp, device_scale_factor=1)
            pg = ctx.new_page(); errors = []
            pg.on('pageerror', lambda e: errors.append(str(e)))
            pg.route('https://**/*', lambda r: r.abort())
            pg.goto(url, wait_until='domcontentloaded', timeout=90000)
            pg.wait_for_function('!!window.Battle')
            pg.evaluate("(d)=>{localStorage.clear();localStorage.setItem(d.k,JSON.stringify({chars:[d.h],cur:d.h.id,hardcoreTold:true,sound:false,compAll:false}))}", {'k': KEY, 'h': hero})
            pg.reload(wait_until='domcontentloaded'); pg.locator('#sel-enter').click(timeout=30000)
            pg.locator('#bnav [data-tab="party"]').click()
            pg.locator('#az-charges .az-charge-ic').first.wait_for(state='visible', timeout=20000)
            boxes = pg.evaluate("""() => [...document.querySelectorAll('#az-charges .az-charge-ic')].map(f => {
                const r = f.getBoundingClientRect(), ic = f.querySelector('.az-skill-icon').getBoundingClientRect(), sh = f.querySelector('i').getBoundingClientRect();
                const bw = parseFloat(getComputedStyle(f).borderLeftWidth);
                return {frame: [r.width - 2 * bw, r.height - 2 * bw], icon: [ic.width, ic.height], shade: [sh.width, sh.height], title: f.parentElement.title}; })""")
            assert len(boxes) == 2, boxes  # Lay on Hands, Divine Protection (Divine Shield comes later)
            for x in boxes:
                for a, c in zip(x['icon'], x['frame']):
                    assert abs(a - c) <= 1, f'{label}: иконка {x["icon"]} не на всю рамку {x["frame"]} ({x["title"]})'
                assert x['shade'] == x['icon'], x
            assert any('2 из 5' in x['title'] for x in boxes), boxes
            pg.locator('#az-charges').screenshot(path=str(OUT / f'{label}.png'))
            assert not errors, errors
            ctx.close()
        b.close()
finally:
    server.shutdown()
print('Fight charge icons fill their frames on the party tab (phone and desktop); Lay on Hands shows 2 of 5.')
