"""The computer layout (owner 2026-12-24): the map is wider than the journal and a quest lies over the map; the equipment stands on «Герой» and changes the
numbers beside it; the text of a skill is beside the list; the party is a column; windows are in the middle; the wheel and the keys of WoW work, also with
a Russian keyboard; nothing leaves the screen on five monitors. A phone keeps its own layout. Built game, synthetic save."""
import functools, http.server, threading
from pathlib import Path
from playwright.sync_api import sync_playwright
from browser_test_page import settle

class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=str(Path(__file__).resolve().parents[1] / 'preview')))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = 'http://127.0.0.1:%d/combined.html?testentry=1' % srv.server_port
KEY = 'azeroth-arms-hero-v1'
out = Path('test-results/hero-layout'); out.mkdir(parents=True, exist_ok=True)
HERO = {'id': 'pc-1', 'name': 'Проверка', 'race': 'human', 'cls': 'warrior', 'level': 18, 'xpCurve': 2, 'hxp': {}, 'party': ['me', 'priest', 'mage', 'rogue'], 'specs': {'me': 'prot'}, 'items': {}, 'gear': {},
        'money': 500, 'q': {}, 'zone': 'westfall', 'at': 'sentinel', 'intro': {'elwynn': 1, 'westfall': 1}, 'onboarding': False, 'starterKit': 0, 'tav': {'st': 0, 'coll': {}}}
SCREENS = [(1000, 600), (1366, 650), (1600, 850), (1920, 950), (2560, 1300)]
BOX = "s=>{const e=[...document.querySelectorAll(s)].find(x=>x.getBoundingClientRect().width>2);if(!e)return null;const r=e.getBoundingClientRect();return {l:r.left,t:r.top,r:r.right,b:r.bottom,w:r.width,h:r.height}}"
try:
    with sync_playwright() as p:
        b = p.chromium.launch(); errors = []

        def start(w, h):
            pg = b.new_context(viewport={'width': w, 'height': h}).new_page(); pg.set_default_timeout(15000)
            pg.on('pageerror', lambda e: errors.append(str(e))); pg.route('https://**/*', lambda r: r.abort())
            pg.goto(URL, wait_until='load', timeout=180000); pg.wait_for_function('!!(window.Battle&&Battle.armsIntegrated)', timeout=60000)
            pg.evaluate("(d)=>{const h=d.h;h.party.forEach(k=>{h.hxp[k]=Battle.xpAt(18)});localStorage.clear();localStorage.setItem(d.k,JSON.stringify({chars:[h],cur:h.id,hardcoreTold:true,sound:false,compAll:true}))}", {'k': KEY, 'h': HERO})
            pg.goto(URL, wait_until='load'); pg.locator('#pa-enter').click(); pg.locator('#sel-enter').click(); pg.locator('#w-map .jq').first.wait_for()
            return pg

        def inside(pg, sel, size):
            r = settle(pg).evaluate(BOX, sel); assert r and r['l'] >= -1 and r['t'] >= -1 and r['r'] <= size[0] + 1 and r['b'] <= size[1] + 1, (size, sel, r)
            return r

        def middle(pg, sel, size):
            r = inside(pg, sel, size); assert abs((r['l'] + r['r']) / 2 - size[0] / 2) < 12 and abs((r['t'] + r['b']) / 2 - size[1] / 2) < 12, (size, sel, 'not in the middle', r)

        for size in SCREENS:
            pg = start(*size); journal = inside(pg, '#journal', size); field = inside(pg, '#mapv', size); nav = pg.evaluate(BOX, '#bnav')
            assert field['w'] > journal['w'] * 1.3 and field['b'] <= nav['t'] + 1 and journal['b'] <= nav['t'] + 1, (size, field, journal, nav)
            art = pg.evaluate(BOX, '#map'); assert art['w'] >= field['w'] - 3 and art['h'] >= field['h'] - 3, (size, 'the map does not fill its frame', art, field)
            pg.locator('#w-map .jq').first.click(); quest = inside(pg, '#qsheet .qs-in', size); assert quest['r'] <= journal['l'], (size, quest, journal)
            assert abs(pg.evaluate(BOX, '#journal')['h'] - journal['h']) < 2, (size, 'an open quest squeezes the journal')
            pg.keyboard.press('Escape'); assert settle(pg).locator('#qsheet').is_hidden(), size
            pg.keyboard.press('KeyM'); middle(pg, '#wmsheet .qs-in', size); pg.keyboard.press('KeyM'); assert settle(pg).locator('#wmsheet').is_hidden(), size
            pg.evaluate("()=>document.body.dispatchEvent(new KeyboardEvent('keydown',{key:'с',code:'KeyC',bubbles:true}))"); inside(pg, '#w-hero .az-cf-wrap', size); inside(pg, '#w-hero .az-cb-wrap', size); assert pg.evaluate(BOX, '#w-hero .az-cf-wrap')['r'] <= pg.evaluate(BOX, '#w-hero .hstats')['l'], size
            pg.keyboard.press('KeyP'); row = pg.locator('#w-book .az-book-tile').nth(3); row.click()
            assert not pg.locator('dialog[open]').count() and row.locator('.az-book-nm b, b').first.inner_text() in pg.locator('.az-book-side').inner_text(), size
            inside(pg, '#w-book .az-book-side', size); pg.keyboard.press('KeyN'); inside(pg, '.az-talents .tw-box', size); inside(pg, '.az-talents .tw-bar', size); pg.locator('.tw-node').first.click(); inside(pg, '.tw-info', size)
            pg.keyboard.press('KeyN'); assert not pg.locator('dialog[open]').count(), size
            pg.locator('#bnav [data-tab="party"]').click(); cells = pg.evaluate("()=>[...document.querySelectorAll('#slots>*')].map(e=>{const r=e.getBoundingClientRect();return [Math.round(r.left),Math.round(r.top)]})")
            assert len({x for x, _ in cells}) == 1 and pg.evaluate(BOX, '#pt-card')['l'] > cells[0][0], (size, cells)
            pg.screenshot(path=str(out / f'desktop-{size[0]}.png')); pg.locator('#az-services-toggle').click(); pg.wait_for_timeout(250); middle(pg, '#az-services-menu', size); pg.keyboard.press('Escape')
            pg.context.close()
        # the bag scrolls over its cells only: the frames of the last row, drawn larger than a cell, are no more place to scroll to (owner 2026-12-26, a cut row and a hole under it)
        for size in ((1366, 768), (1920, 950), (1000, 600)):
            pg = start(*size); pg.evaluate("()=>document.querySelector('#bnav [data-tab=\"hero\"]')?.click()"); pg.locator('#w-hero .az-cb-scroll').first.wait_for(state='attached')
            for rows in (1, 6, 10):
                r = pg.evaluate('''n=>{const g=document.querySelector('#w-hero .az-cb-grid'),s=g.parentElement,c=g.querySelector('.az-cb-slot')||g.appendChild(Object.assign(document.createElement('button'),{className:'az-cb-slot'}));
                  g.style.setProperty('--rows',n);c.style.setProperty('--x',0);c.style.setProperty('--y',n-1);s.scrollTop=1e5;
                  const b=e=>e.getBoundingClientRect().bottom;return {end:Math.abs(b(g)-b(s)),foot:Math.abs(b(s)-g.closest('.az-cb-wrap').querySelector('.az-cb-foot').getBoundingClientRect().top),top:s.scrollTop}}''', rows)
                assert r['end'] < 1.5 and r['foot'] < 1.5 and (rows > 1 or r['top'] < 1), (size, rows, 'a hole under the cells of the bag', r)
            pg.context.close()
        # the wheel keeps the place under the cursor; equipment on «Герой» changes the numbers beside it at once
        pg = start(1366, 768); at = "()=>{const s=document.getElementById('mapsc').getBoundingClientRect(),m=document.getElementById('map').getBoundingClientRect();return [(s.left+500-m.left)/m.width,(s.top+300-m.top)/m.height,m.width]}"
        f = pg.evaluate(BOX, '#mapsc'); pg.mouse.move(f['l'] + 500, f['t'] + 300); one = pg.evaluate(at); pg.mouse.wheel(0, -200); pg.wait_for_timeout(300); two = pg.evaluate(at)
        assert two[2] > one[2] * 1.4 and abs(one[0] - two[0]) < .01 and abs(one[1] - two[1]) < .01, (one, two)
        pg.keyboard.press('KeyB'); worn = pg.locator('#w-hero .az-cf-slot[data-item-id]'); n = worn.count(); assert n, 'the starter clothes are on'
        text = lambda: pg.locator('#w-hero .hstats').inner_text()
        before = text(); worn.first.click(); pg.locator('#w-hero').get_by_text('Снять', exact=True).click(); pg.wait_for_timeout(200)
        assert worn.count() == n - 1 and text() != before, 'taking a thing off changes the numbers'
        pg.set_viewport_size({'width': 700, 'height': 900}); pg.wait_for_timeout(300); assert not pg.locator('#w-hero .az-cf-wrap').count() and pg.locator('#w-hero').get_by_text('Экипировка', exact=True).is_visible(), 'a narrow window gets the phone layout'
        pg.context.close()
        # creation: the story of the people and the class with its skills stand in the panel, no window
        pg = start(1366, 650); pg.evaluate("()=>localStorage.clear()"); pg.goto(URL, wait_until='load'); pg.locator('#pa-enter').click()
        assert len(pg.locator('#cr-page .skillinfo-inline').inner_text()) > 200; pg.locator('#cr-go').click(); pg.locator('[data-crcls=mage]').click(); box = pg.locator('#cr-page .skillinfo-inline')
        box.locator('[data-skillinfo-tab]').nth(1).click(); assert box.locator('[data-skillinfo-panel]:not([hidden])').count() == 1; box.locator('[data-skillinfo-panel]:not([hidden]) .skillinfo-sk').first.click()
        assert 'У нас' in box.locator('[data-skillinfo-panel]:not([hidden]) .skillinfo-skcard').inner_text() and not pg.locator('dialog[open]').count(); pg.context.close()
        # creation, the last step: a click on the name moves nothing (owner 2026-12-27); the druid has the three trees of Classic, bear and cat in one
        for size in SCREENS + [(844, 390)]:
            pg = start(*size); pg.evaluate("()=>localStorage.clear()"); pg.goto(URL, wait_until='load'); pg.locator('#pa-enter').click(); pg.locator('[data-race=nelf]').first.click(); pg.locator('#cr-go').click()
            pg.locator('[data-crcls=druid]').click()
            if size == SCREENS[1]:
                box = pg.locator('#cr-page .skillinfo-inline'); assert box.locator('[data-skillinfo-tab] b').all_inner_texts() == ['Баланс', 'Сила зверя', 'Исцеление']
                box.locator('[data-skillinfo-tab=feral]').click(); panel = box.locator('[data-skillinfo-panel=feral]'); assert 'Танк или урон' in panel.inner_text()
                kit = pg.evaluate("()=>__skillinfoDescribe('nelf','druid',1).specs[1].kit.base"); assert len({x['id'] for x in kit}) == len(kit)
                for skill in ('maul', 'claw'): assert not next(x for x in kit if x['id'] == skill)['when'].startswith('Не применяется'), skill
                # «Таланты» of the overview: the trees of the class to look at, no points and no save
                saved = pg.evaluate("()=>JSON.stringify(localStorage)"); panel.locator('[data-talent-view]').click(); win = pg.locator('.az-talents'); assert win.locator('.tw-title').inner_text() == 'Сила зверя'
                win.locator('.tw-node').first.click(); assert len(win.locator('.tw-desc').inner_text()) > 10 and not win.locator('[data-tw-add],[data-tw-reset],[data-spec-activate],.tw-need').count()
                win.locator('[data-tw-tab=resto]').click(); assert win.locator('.tw-title').inner_text() == 'Исцеление'; pg.keyboard.press('Escape'); assert not settle(pg).locator('dialog[open]').count() and pg.evaluate("()=>JSON.stringify(localStorage)") == saved
            pg.locator('#cr-go').click(); places = lambda: [settle(pg).evaluate(BOX, s) for s in ('#create .cr-fig', '#create .screen-controls', '#cr-name', '#cr-go')]
            typed = pg.evaluate("()=>['#create .screen-title','#cr-name'].map(s=>{const c=getComputedStyle(document.querySelector(s));return [c.userSelect,c.caretColor==='rgba(0, 0, 0, 0)']})"); assert typed == [['none', True], ['text', False]], ('a caret outside a field', typed)
            was = places(); pg.locator('#cr-name').click(); pg.wait_for_timeout(200); assert places() == was, (size, 'a click on the name moves the screen', was, places()); pg.context.close()
        # a 4K monitor at 175% (owner 2026-12-27): the game is small and reaches both sides, the full-screen button covers nothing
        c = b.new_context(viewport={'width': 2194, 'height': 1234}, device_scale_factor=1.75); pg = c.new_page(); pg.route('https://**/*', lambda r: r.abort()); pg.goto(URL, wait_until='load')
        saved = start(1366, 768); state = saved.evaluate("()=>Object.entries(localStorage)"); saved.context.close(); pg.evaluate("(s)=>s.forEach(([k,v])=>localStorage.setItem(k,v))", state)
        pg.goto(URL, wait_until='load'); pg.locator('#pa-enter').click(); pg.locator('#sel-enter').click(); pg.locator('#mapv').wait_for(); r = settle(pg).evaluate("""()=>{const q=s=>document.querySelector(s).getBoundingClientRect(),f=q('#fsb');
          return {left:q('#mapv').left,right:innerWidth-q('#journal').right,tab:q('#bnav [data-tab=map]').height,under:[...document.querySelectorAll('.ui-bar')].filter(e=>{const b=e.getBoundingClientRect();return b.width&&b.right>f.left&&b.left<f.right&&b.bottom>f.top&&b.top<f.bottom}).length}}""")
        assert r['left'] < 40 and abs(r['left'] - r['right']) < 2 and r['tab'] < 34 and not r['under'], r; c.close()
        # the choice and the creation of a hero have two windows only: on a big monitor they grow with the screen (owner 2026-12-28, 4K: a small list in the middle of a black screen)
        for w, h, dots in ((1920, 950, 1), (2194, 1234, 1.75), (2648, 1485, 1.45), (3840, 2160, 1)):
            c = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=dots); pg = c.new_page(); pg.route('https://**/*', lambda r: r.abort()); pg.goto(URL, wait_until='load')
            pg.evaluate("(s)=>s.forEach(([k,v])=>localStorage.setItem(k,v))", state); pg.goto(URL, wait_until='load'); pg.locator('#pa-enter').click(); pg.locator('#sel-enter').wait_for()
            for name in ('select', 'create'):
                if name == 'create': pg.locator('#select').get_by_role('button', name='Создать персонажа').click(); pg.locator('#cr-go').wait_for()
                middle(pg, f'#{name} .screen-shell', (w, h)); r = pg.evaluate(BOX, f'#{name} .screen-shell'); assert .64 < r['h'] / h < .85 and r['w'] < w * .75, (w, h, name, r)
                gear, full = (pg.evaluate(BOX, s) for s in ('#settings-open', '#fsb')); assert abs(gear['w'] - full['w']) < 1 and abs(gear['t'] - full['t']) < 1 and gear['r'] <= full['l'], (w, name, gear, full)
            c.close()
        # a phone is as it was: a card of a skill is a window, the equipment has its own window
        pg = start(384, 740); pg.locator('#bnav [data-tab="book"]').click(); assert not pg.locator('.az-book-side').count(); pg.locator('#w-book .az-book-tile').nth(3).click(); assert pg.locator('dialog[open]').count() == 1
        assert not errors, errors
        b.close(); print('Desktop layout: map, quest, hero with equipment, skills, party, windows and keys on', len(SCREENS), 'monitors; phone unchanged')
finally:
    srv.shutdown()
