"""Druid, one «Сила зверя» (owner 2026-12-27: a druid has three specializations, as in Classic): three cards; the form (bear tank, cat damage) is a button under them,
changed at once and saved; one talent build for both forms, also for an old save that had two; the window at level 10 offers three cards.
Synthetic isolated saves, Chromium, phone and desktop."""
import functools, http.server, json, threading
from pathlib import Path
from playwright.sync_api import sync_playwright

class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory='preview'))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = 'http://127.0.0.1:%d/combined.html?testspeed=256' % srv.server_port
KEY = 'azeroth-arms-hero-v1'
out = Path('test-results/druid-feral'); out.mkdir(parents=True, exist_ok=True)
CAT, BEAR = {'ferocity': 5, 'feralaggr': 5}, {'ferocity': 5, 'thickhide': 5}
def hero(level, spec, **more):
    return dict({'id': 'dr-1', 'name': 'Онну', 'race': 'nelf', 'cls': 'druid', 'level': level, 'xpCurve': 2, 'hxp': {}, 'party': ['me'], 'specs': {'me': spec}, 'talentsV': 2,
                 'specTalents': {'cat': CAT, 'bear': BEAR, 'resto': {}}, 'items': {}, 'gear': {}, 'money': 0, 'q': {}, 'zone': 'elwynn', 'at': 'goldshire', 'intro': {'elwynn': 1},
                 'onboarding': False, 'starterKit': 1, 'tav': {'st': 0, 'coll': {}}}, **more)
saved = lambda pg: pg.evaluate('(k)=>JSON.parse(localStorage.getItem(k)).chars[0]', KEY)
try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        for name, w, h in (('phone', 390, 844), ('desktop', 1280, 800)):
            pg = b.new_page(viewport={'width': w, 'height': h}); errors = []
            pg.on('pageerror', lambda e: errors.append(str(e))); pg.route('https://**/*', lambda r: r.abort())
            pg.goto(URL, wait_until='load', timeout=180000)
            def enter(hr):
                if hr: pg.evaluate("(d)=>{d.h.hxp.me=Battle.xpAt(d.h.level);localStorage.clear();localStorage.setItem(d.k,JSON.stringify({chars:[d.h],cur:d.h.id,hardcoreTold:true,sound:false}))}", {'k': KEY, 'h': hr})
                pg.reload(wait_until='load'); pg.locator('#pa-enter').click(); pg.locator('#sel-enter').click(); pg.locator('#bnav [data-tab="book"]').wait_for(timeout=30000)
            enter(hero(30, 'cat')); pg.locator('#bnav [data-tab="book"]').click(); pg.wait_for_timeout(400)
            box = pg.locator('#w-book [data-spec-switch="book"]'); names = box.locator('[data-spec-pick] > span').all_inner_texts()
            assert names == ['Баланс', 'Сила зверя', 'Исцеление'], names
            form = lambda k: box.locator('[data-feral-form="%s"]' % k)
            assert form('cat').get_attribute('aria-pressed') == 'true' and form('bear').inner_text() == 'Медведь · танк' or form('bear').inner_text().lower() == 'медведь · танк', form('bear').inner_text()
            assert box.evaluate('e=>e.scrollWidth<=e.clientWidth+1'); box.screenshot(path=str(out / (name + '-forms.png')))
            form('bear').click(); pg.wait_for_timeout(300); s = saved(pg)
            assert s['specs']['me'] == 'bear' and form('bear').get_attribute('aria-pressed') == 'true' and pg.locator('#az-spec-cast').count() == 0, 'the form changes at once'
            assert s['specTalents']['bear'] == s['specTalents']['cat'] == CAT, ('the build of the form in use stays, for both', s['specTalents'])
            pg.locator('#w-book [data-book-tab="talents"]').click(); pg.locator('#w-book [data-tree-view]').first.click(); dlg = pg.locator('dialog.az-talents'); dlg.wait_for()
            dlg.locator('[data-tw-node="sharpclaws"]').click(); dlg.locator('[data-tw-add]').click(); pg.wait_for_timeout(200); s = saved(pg)
            assert s['specTalents']['bear'] == s['specTalents']['cat'] == dict(CAT, sharpclaws=1), s['specTalents']; pg.keyboard.press('Escape'); pg.wait_for_timeout(300)
            enter(None); assert saved(pg)['specTalents']['cat'] == dict(CAT, sharpclaws=1)
            # from another specialization: the card and the form are chosen first, then the usual cast
            enter(hero(30, 'balance', specTalents={})); pg.locator('#bnav [data-tab="book"]').click(); pg.wait_for_timeout(300)
            assert box.locator('[data-feral-form]').count() == 0
            box.locator('[data-spec-pick="cat"]').click(); form('bear').click(); assert saved(pg)['specs']['me'] == 'balance' and box.locator('[data-spec-pick]').count() == 3
            box.locator('[data-spec-activate="bear"]').click(); pg.wait_for_timeout(2500); assert saved(pg)['specs']['me'] == 'bear'
            # level 10: three cards
            enter(hero(10, 'cat', specTalents={}, autoSpec15={'version': 1, 'roll': .3, 'chosen': None})); win = pg.locator('#az-specpick'); win.locator('[data-spec-first]').first.wait_for(timeout=9000)
            assert win.locator('[data-spec-first]').count() == 3; pg.screenshot(path=str(out / (name + '-level10.png'))); win.locator('[data-spec-first="cat"]').click()
            pg.locator('#bnav [data-tab="book"]').click(); pg.wait_for_timeout(300); assert 'с 20 уровня' in box.inner_text(), box.inner_text()
            assert form('cat').is_disabled() and form('cat').get_attribute('aria-pressed') == 'false' and form('bear').get_attribute('aria-pressed') == 'true', 'no cat before 20 (owner 2026-12-28)'; box.screenshot(path=str(out / (name + '-level10-forms.png')))
            assert not errors, errors; print('ok', name); pg.close()
        b.close()
finally:
    srv.shutdown()
print('Druid feral passed: three specializations, the form under the card, one talent build.')
