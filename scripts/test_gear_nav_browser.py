"""The bottom buttons stay and work while the equipment window, the mail, the auction or a merchant is open (owner 2026-12-28: «чтобы нижние кнопки были и тут, как везде»): they stand where they
stood, nothing of the window lies under them, a tab leads to its screen, the button of the open tab leads back to it, a cross and Escape give them back."""
import functools, http.server, threading
from pathlib import Path
from playwright.sync_api import sync_playwright
from browser_test_page import light_preview

class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=light_preview('combined.html')))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL, KEY = 'http://127.0.0.1:%d/combined.html?testentry=1' % srv.server_port, 'azeroth-arms-hero-v1'
OUT = Path('test-results/gear-nav'); OUT.mkdir(parents=True, exist_ok=True)
hero = {'id': 'gn-1', 'name': 'Роща', 'race': 'nelf', 'cls': 'druid', 'level': 9, 'xpCurve': 2, 'hxp': {}, 'party': ['me'], 'specs': {'me': 'balance'}, 'items': {'858': 3, '1455': 1}, 'gear': {}, 'money': 500, 'q': {},
        'zone': 'elwynn', 'at': 'ew_stormwind', 'explored': {'ew_stormwind': 1, 'goldshire': 1}, 'intro': {'elwynn': 1}, 'onboarding': False, 'starterKit': 1, 'starterMeals': 1, 'tav': {'st': 0, 'coll': {}}}
BOX = "()=>{const r=document.getElementById('bnav').getBoundingClientRect();return [r.left,r.top,r.width,r.height].map(Math.round)}"
HOME = "()=>!document.getElementById('bnav').closest('dialog')&&!document.querySelector('dialog[open]:not(#az-services-menu)')"
try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        for name, w, h in (('phone', 412, 892), ('small', 360, 640), ('side', 844, 390), ('pc', 1920, 1080)):
            pg = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2, has_touch=True).new_page(); errors = []; pg.set_default_timeout(15000)
            pg.on('pageerror', lambda e: errors.append(str(e))); pg.route('https://**/*', lambda r: r.abort()); pg.goto(URL, wait_until='load', timeout=60000)
            pg.evaluate("(d)=>{const h=d.h;h.hxp.me=Battle.xpAt(h.level);localStorage.clear();localStorage.setItem(d.k,JSON.stringify({chars:[h],cur:h.id,hardcoreTold:true,sound:false,compAll:false}))}", {'k': KEY, 'h': hero})
            pg.reload(wait_until='load'); pg.locator('#pa-enter').click(); pg.locator('#sel-enter').click()
            tab = lambda t: pg.locator(f'#bnav [data-tab="{t}"]')
            gear = pg.locator('dialog.az-full-gear[open]')
            def open_gear():
                if tab('hero').get_attribute('aria-current') != 'page': tab('hero').click()
                pg.locator('#w-hero .ui-tab').nth(1).click(); gear.wait_for(); pg.wait_for_timeout(300)
            tab('hero').click(); pg.wait_for_timeout(200); at = pg.evaluate(BOX); order = pg.evaluate("()=>{const n=document.getElementById('bnav');return [n.previousElementSibling,n.nextElementSibling].map(e=>e&&(e.id||e.className)).join()}")
            if name != 'pc':
                open_gear(); assert pg.evaluate(BOX) == at, (name, 'the buttons moved', at, pg.evaluate(BOX)); pg.screenshot(path=str(OUT / (name + '.png')))
                for t in pg.locator('#bnav button').all():
                    r = t.bounding_box(); assert t.evaluate("(e,at)=>e.contains(document.elementFromPoint(...at))", [r['x'] + r['width'] / 2, r['y'] + r['height'] / 2]), (name, 'covered', t.inner_text())
                low = gear.evaluate("d=>Math.max(...[...d.querySelectorAll('.az-cf-wrap,.az-cb-scroll')].map(e=>e.getBoundingClientRect().bottom))"); assert low <= at[1] + 1, (name, 'the window goes under the buttons', low, at)
                tab('hero').click(); pg.wait_for_function(HOME); assert pg.locator('#w-hero').is_visible() and tab('hero').get_attribute('aria-current') == 'page'
                open_gear(); tab('party').click(); pg.wait_for_function(HOME); assert pg.locator('#prep').is_visible()
                open_gear(); tab('map').click(); pg.wait_for_function(HOME); assert pg.locator('#w-map').is_visible()
                open_gear(); pg.locator('#az-services-toggle').click(); pg.wait_for_function(HOME); assert pg.locator('#az-services-menu').is_visible(), 'the town menu, the window closed'; pg.keyboard.press('Escape'); pg.locator('#az-services-menu').wait_for(state='hidden')
                open_gear(); pg.locator('.az-cf-close').click(); pg.wait_for_function(HOME); open_gear(); pg.keyboard.press('Escape'); pg.wait_for_function(HOME)
            for town, sel, cross in (('Почта', '#mail', '[data-mail-close]'), ('Аукцион', '#auction', '[data-auction-close]'), ('Торговец', '.az-mf-dialog', '.az-mf-close')):
                def open_town():
                    pg.locator('#az-services-toggle').click(); pg.locator('#az-services-menu .az-svc-action', has_text=town).click(); pg.locator(sel + '[open]').wait_for(); pg.wait_for_timeout(300)
                tab('map').click() if tab('map').get_attribute('aria-current') != 'page' else None
                if name == 'side':  # too low for the buttons: the window as before, over them
                    open_town(); assert not pg.evaluate("()=>!!document.getElementById('bnav').closest('dialog')"); pg.keyboard.press('Escape'); pg.wait_for_function(HOME); continue
                open_town(); now = pg.evaluate(BOX); assert now == at, (name, town, 'the buttons moved', at, now); pg.screenshot(path=str(OUT / f'{name}-{sel.strip("#.")}.png'))
                low = pg.evaluate("s=>(document.querySelector(s+' .az-mf-wrap')||document.querySelector(s)).getBoundingClientRect().bottom", sel); assert low <= at[1] + 1, (name, town, 'goes under the buttons', low, at)
                for t in pg.locator('#bnav button').all():
                    r = t.bounding_box(); assert t.evaluate("(e,at)=>e.contains(document.elementFromPoint(...at))", [r['x'] + r['width'] / 2, r['y'] + r['height'] / 2]), (name, town, 'covered', t.inner_text())
                tab('map').click(); pg.wait_for_function(HOME); assert pg.locator('#w-map').is_visible(), 'back to the map'
                open_town(); tab('hero').click(); pg.wait_for_function(HOME); assert pg.locator('#w-hero').is_visible(); tab('map').click()
                open_town(); pg.locator(sel).locator(cross).first.click(); pg.wait_for_function(HOME); open_town(); pg.keyboard.press('Escape'); pg.wait_for_function(HOME)
            tab('book').click(); assert pg.locator('#w-book').is_visible(), 'the buttons work as before'
            assert pg.evaluate(BOX) == at and pg.evaluate("()=>{const n=document.getElementById('bnav');return [n.previousElementSibling,n.nextElementSibling].map(e=>e&&(e.id||e.className)).join()}") == order and not errors, (name, errors); print('ok', name, at); pg.context.close()
        b.close()
finally:
    srv.shutdown()
print('Gear nav passed: the bottom buttons stay in the equipment window, the mail, the auction and at a merchant.')
