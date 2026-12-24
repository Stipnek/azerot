"""TALENT-01 spec selector (owner 2026-11-27, mock-up A) in the built hero-mode game: the selector lives in the «Умения» book header
(owner 2026-12-04: not in «Герой», it made that tab shift on phones; no talents button there, the book has its «Таланты» tab)
and the party tab (with the talents button); switching is a 2-second cast (В16) with a bar, cancellable, saved after it ends; each spec keeps its own talent build.
Synthetic isolated save; Chromium only, not physical-device acceptance. Screenshots go to test-results/spec-switch/."""
import functools, http.server, json, threading, time
from pathlib import Path
from playwright.sync_api import sync_playwright
from browser_test_page import page_dir  # instrumented page served from disk, not through page.route (12 s a load)

html = Path('preview/arms-hero.html').read_text(encoding='utf-8')
out = Path('test-results/spec-switch'); out.mkdir(parents=True, exist_ok=True)
q = {k: 3 for k in ['tutorial_train', 'tutorial_hire', 'tutorial_party', 'tutorial_team']}
hero = {'id': 'ss-hero', 'talentsV': 2, 'name': 'Торвин', 'race': 'human', 'cls': 'warrior', 'level': 30, 'hxp': {'me': 499000}, 'party': ['me'], 'specs': {'me': 'prot'},
        'tav': {'st': 0, 'coll': {}}, 'q': q, 'qprog': {}, 'zone': 'elwynn', 'at': 'goldshire', 'onboarding': True, 'intro': {'elwynn': 1},
        'items': {}, 'gear': {}, 'money': 0, 'xpCurve': 2, 'armsTalents': {'imprend': 3}, 'specTalents': {'prot': {'shieldspec': 5, 'impbloodrage': 2, 'toughness': 1}}}
KEY = 'azeroth-ab-setup-v5'
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(http.server.SimpleHTTPRequestHandler, directory=page_dir(html)))
threading.Thread(target=srv.serve_forever, daemon=True).start()
url = 'http://127.0.0.1:%d/?testspeed=256' % srv.server_port  # заставка входа в мир и бои на тестовой скорости (script-06/230)
def stored(pg):
    vals = pg.evaluate("Object.keys(localStorage).map(k=>{try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}}).filter(v=>v&&Array.isArray(v.chars))")
    return [c for v in vals for c in v['chars'] if c['id'] == 'ss-hero']
def tab(pg, name):
    pg.locator('#bnav [data-tab="%s"]' % name).click(); pg.wait_for_timeout(400)
try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        for name, w, h in [('phone', 390, 844), ('desktop', 1280, 800)]:
            c = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2 if name == 'phone' else 1); pg = c.new_page(); errors = []
            pg.on('pageerror', lambda e: errors.append(str(e)))
            # looping media = the ambience of the place (Classic, ogg): not a spec sound
            pg.add_init_script("window.__plays=[];window.__fx=0;HTMLMediaElement.prototype.play=function(){if(!this.loop)window.__plays.push(this.src.slice(0,14));return Promise.resolve();};const st0=AudioBufferSourceNode.prototype.start;AudioBufferSourceNode.prototype.start=function(){window.__fx++;return st0.apply(this,arguments);};")
            pg.goto(url, wait_until='load', timeout=90000)
            pg.evaluate('(d)=>{localStorage.clear();localStorage.setItem(d.k,d.v)}', {'k': KEY, 'v': json.dumps({'chars': [hero], 'cur': 'ss-hero', 'hardcoreTold': True, 'compAll': False, 'sound': True}, ensure_ascii=False)})
            pg.reload(wait_until='load')
            pg.locator('#sel-enter').click(timeout=30000); pg.locator('#bnav [data-tab="hero"]').wait_for(state='visible', timeout=30000)
            tab(pg, 'hero')
            assert pg.locator('#w-hero [data-spec-switch], #w-hero [data-spec-pick], #w-hero [data-hero-spec], #w-hero [data-tw-launch]').count() == 0, 'owner 2026-12-04: no spec block in «Герой»'
            assert pg.locator('#w-hero .hstats').count() == 1 and 'Специализация' not in pg.locator('#w-hero').inner_text(), 'hero tab keeps the stats, no spec title'
            pg.locator('#w-hero').screenshot(path=str(out / (name + '-hero-tab.png')))
            tab(pg, 'book')
            sel = pg.locator('#w-book [data-spec-switch="book"]')
            assert sel.count() == 1, 'one selector in the book header'
            assert pg.evaluate("(()=>{const s=document.querySelector('#w-book [data-spec-switch=book]'),t=document.querySelector('#w-book .az-book-tabs');return !!(s&&t&&s.compareDocumentPosition(t)&Node.DOCUMENT_POSITION_FOLLOWING)})()"), 'selector above the book tabs'
            assert sel.locator('[data-tw-launch], [data-tree-view]').count() == 0, 'no talents button in the book header (the book has a «Таланты» tab)'
            cards = sel.locator('[data-spec-pick]')
            assert cards.count() == 3 and sel.locator('[data-spec-pick="prot"]').get_attribute('aria-checked') == 'true'
            assert not any(w in sel.inner_text() for w in ('/21', 'свободно', 'бесплатно', 'Нажмите')), 'owner 2026-12-02: no points or hints on the selector, points live in the talent window: ' + sel.inner_text()
            sel.scroll_into_view_if_needed(); sel.screenshot(path=str(out / (name + '-book.png')))
            # pick, then cancel the cast
            y0 = pg.evaluate('scrollY'); sel.locator('[data-spec-pick="fury"]').click(); pg.wait_for_timeout(200)
            assert abs(pg.evaluate('scrollY') - y0) < 4, 'picking a spec keeps the scroll position: %s -> %s' % (y0, pg.evaluate('scrollY'))
            go = pg.locator('#w-book [data-spec-activate="fury"]'); assert go.count() == 1 and go.inner_text().strip() == 'Активировать «Неистовство»'
            assert stored(pg)[0]['specs']['me'] == 'prot', 'picking alone changes nothing'
            go.click()
            bar = pg.locator('#az-spec-cast'); bar.wait_for(state='visible')
            assert 'data:audio/ogg' not in pg.evaluate('window.__plays') and pg.evaluate('window.__fx') == 0, 'no spec sound during the cast'
            pg.wait_for_timeout(500)
            assert pg.locator('#w-book [data-spec-pick]').first.is_disabled(), 'cards locked during the cast'
            bar.screenshot(path=str(out / (name + '-cast.png')))
            bar.locator('[data-spec-cancel]').click(); pg.wait_for_timeout(300)
            assert pg.locator('#az-spec-cast').count() == 0 and all(x['specs']['me'] == 'prot' for x in stored(pg)), 'cancel keeps the spec'
            assert 'data:audio/ogg' not in pg.evaluate('window.__plays'), 'no spec sound on cancel: %s' % pg.evaluate('window.__plays')
            # full cast
            pg.locator('#w-book [data-spec-pick="fury"]').click(); pg.locator('#w-book [data-spec-activate="fury"]').click()
            t0 = time.time(); pg.locator('#az-spec-cast').wait_for(state='detached', timeout=9000); took = time.time() - t0
            assert 1.2 <= took <= 4.0, 'cast takes about 2 s (В16): %.1f' % took
            assert any(x['specs']['me'] == 'fury' for x in stored(pg)), 'switch saved'
            pg.wait_for_function('window.__fx===1', timeout=5000)
            assert 'data:audio/ogg' not in pg.evaluate('window.__plays'), 'completion sound goes through the WebAudio effects bus, not a media element that interrupts music: %s' % pg.evaluate('window.__plays')
            sel = pg.locator('#w-book [data-spec-switch="book"]')
            assert sel.locator('[data-spec-pick="fury"]').get_attribute('aria-checked') == 'true' and sel.locator('[data-tree-view]').count() == 0, 'Fury build is its own'
            assert all(x.get('specTalents', {}).get('prot') == {'shieldspec': 5, 'impbloodrage': 2, 'toughness': 1} for x in stored(pg)), 'Protection build kept'
            # party tab (owner 2026-12-02): the same selector with talent points and the active spec's talents button,
            # so a role change is finished without leaving «Отряд».
            tab(pg, 'party')
            ps = pg.locator('[data-spec-switch="party"]')
            assert ps.count() == 1 and ps.locator('[data-tree-view]').count() == 1 and ps.locator('[data-spec-pick="fury"]').get_attribute('aria-checked') == 'true'
            assert ps.locator('[data-tree-view]').inner_text().strip() == 'Таланты «Неистовство»' and 'свободно' not in ps.inner_text() and 'активна' not in ps.inner_text(), ps.inner_text()
            ps.locator('[data-tree-view]').click(); pg.locator('dialog.az-talents[open]').wait_for(timeout=5000)
            assert 'Свободно очков: 21' in pg.locator('dialog.az-talents[open]').inner_text(), 'points are shown in the talent window'
            pg.keyboard.press('Escape'); pg.locator('dialog.az-talents[open]').wait_for(state='detached', timeout=5000)
            assert pg.evaluate("document.activeElement && !!document.activeElement.closest('[data-spec-switch=\"party\"]')"), 'focus returns to the party launcher'
            ps.scroll_into_view_if_needed(); ps.screenshot(path=str(out / (name + '-party.png')))
            ps.locator('[data-spec-pick="prot"]').click()
            pg.locator('[data-spec-switch="party"] [data-spec-activate="prot"]').click()
            pg.locator('#az-spec-cast').wait_for(state='detached', timeout=9000)
            assert any(x['specs']['me'] == 'prot' for x in stored(pg)), 'switch from the party tab'
            assert not errors, errors
            print('ok', name)
            c.close()
        b.close()
finally:
    srv.shutdown(); srv.server_close()
