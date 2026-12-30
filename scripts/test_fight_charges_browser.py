"""The abilities that charge by fights (Lay on Hands 5, Divine Protection 2): the party tab says nothing about them (owner 2026-12-30), the book of skills does.

Built game (preview/index.html), synthetic save: paladin 40 with Lay on Hands charging (2 of 5). In the book the dark sector covers
the icon (owner 2026-12-09), the tile and the window name the term and the fights; a ready ability has no mark. External HTTPS blocked.
"""
from pathlib import Path
from playwright.sync_api import sync_playwright
from browser_test_page import light_preview, serve

KEY = 'azeroth-arms-hero-v1'
OUT = Path('test-results/fight-charges-browser')
OUT.mkdir(parents=True, exist_ok=True)
hero = {'id': 'charges-browser', 'name': 'Заряды', 'race': 'human', 'cls': 'paladin', 'level': 40, 'xpCurve': 2, 'hxp': {'me': 499000},
        'party': ['me'], 'specs': {'me': 'holy'}, 'tav': {'st': 0, 'coll': {}}, 'q': {'tutorial_team': 3}, 'qprog': {}, 'zone': 'elwynn',
        'at': 'goldshire', 'onboarding': False, 'intro': {'elwynn': 1}, 'items': {}, 'gear': {}, 'money': 0,
        'fightCharges': {'me': {'layhands': 2}}}
server = serve(light_preview())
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
            pg.locator('#slots [data-sel="me"]').wait_for(state='visible', timeout=20000)
            assert not pg.locator('#az-charges').count(), 'no row about charges in the party'
            for word in ('аряжен', 'аряжает', 'рисковать'):
                assert word not in pg.locator('body').inner_text(), word
            pg.locator('#bnav [data-tab="book"]').click(); pg.locator('#w-book [data-book-tab="all"]').click()
            lay, prot = (pg.locator(f'#w-book [data-book-skill="{x}"]') for x in ('layhands', 'divprot'))
            lay.scroll_into_view_if_needed()
            fit = lay.evaluate("(n)=>{const r=e=>e.getBoundingClientRect(),i=r(n.querySelector('.az-book-ic')),s=r(n.querySelector('i.az-ch'));return [s.width-i.width,s.height-i.height]}")
            assert all(abs(x) <= 4 for x in fit), fit
            assert 'раз в 5 боёв' in lay.inner_text() and 'заряд 2/5' in lay.inner_text(), lay.inner_text()
            assert 'раз в 2 боя' in prot.inner_text() and 'аряж' not in prot.inner_text() and not prot.locator('i.az-ch').count(), prot.inner_text()
            lay.click(); info = pg.locator('.az-book-side' if label == 'desktop' else 'dialog[open]').last; info.wait_for(state='visible'); said = info.inner_text()
            assert '2 из 5 боёв' in said and 'Заряжается 5 боёв' in said and 'Перезарядка 1 ч' in said, said
            pg.screenshot(path=str(OUT / f'{label}.png'))
            assert not errors, errors
            ctx.close()
        b.close()
finally:
    server.shutdown()
print('No charge row on the party tab; the book of skills shows Lay on Hands 2 of 5 and its terms (phone and desktop).')
