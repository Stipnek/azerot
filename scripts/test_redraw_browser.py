"""A window that is redrawn changes only what has changed (owner 2026-12-26; MOTION.patch and MOTION.turn in src/core/motion.js).
Combined build, phone 390x844, isolated synthetic save:
- patch gives exactly the markup innerHTML would give (400 random pairs), keeps the elements that stay, the focus, the scroll and the handlers;
- merchant, auction, mail, bag, book, journal: the pictures that stay are the same elements, so they do not blink; the list stays where it was;
- a new row fades in, the rows under it slide, a tab fades, money and bars go to the new number, which is true in the page at once;
- a touch on the name of a thing of the merchant opens it as a touch on its picture does; with «reduce motion» nothing moves."""
import functools, http.server, threading
from pathlib import Path
from playwright.sync_api import sync_playwright
from browser_test_page import light_preview, settle

KEY = 'azeroth-arms-hero-v1'


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=light_preview('combined.html')))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{srv.server_port}/combined.html?testspeed=256'
HERO = {'id': 'a', 'name': 'Ариан', 'race': 'human', 'cls': 'warrior', 'level': 21, 'xpCurve': 2, 'hxp': {}, 'party': ['me'], 'specs': {'me': 'arms'}, 'talentsV': 2, 'items': {'1455': 1, '3192': 1, '2954': 1, '858': 7, '2589': 30, '159': 12}, 'gear': {},
        'money': 28640, 'q': {}, 'zone': 'elwynn', 'at': 'ew_stormwind', 'explored': {'ew_stormwind': 1, 'goldshire': 1}, 'intro': {'elwynn': 1}, 'starterKit': 1, 'starterMeals': 1, 'onboarding': False, 'tav': {'st': 45, 'coll': {}},
        'mail': [{'no': n, 'from': 'Мира', 'money': 1000 + n, 'stones': 0, 'id': 0, 'n': 0} for n in (1, 2, 3)]}
SEED = """({key, hero}) => { hero.hxp = {me: Battle.xpAt(hero.level)}; localStorage.setItem(key, JSON.stringify({chars: [hero, Object.assign({}, hero, {id: 'm', name: 'Мира', mail: []})], cur: 'a', sound: false, compAll: true, hardcoreTold: true, allQ: true})); }"""
# Random old and new markup: after patch the page must be the one innerHTML gives.
FUZZ = """() => { let s = 7; const rnd = n => (s = s * 48271 % 2147483647) % n, pick = a => a[rnd(a.length)];
  const node = d => { const t = pick(['div', 'i']), key = rnd(3) ? '' : ' data-k="' + rnd(6) + '"', id = rnd(9) ? '' : ' id="z' + rnd(4) + '"', cls = rnd(2) ? ' class="' + pick(['cg', 'x', 'ui-bar', 'x y']) + '"' : '', st = rnd(4) ? '' : ' style="width: ' + rnd(100) + '%"';
    return '<' + t + key + id + cls + st + '>' + (d ? Array.from({length: rnd(5)}, () => rnd(3) ? node(d - 1) : 't' + rnd(9)).join('') : rnd(9)) + '</' + t + '>'; };
  const html = () => Array.from({length: rnd(7)}, () => rnd(5) ? node(2) : ' ' + rnd(9)).join(''), a = document.createElement('div'), b = document.createElement('div'); document.body.append(a); let bad = null, kept = 0;
  for (let i = 0; i < 400 && !bad; i++) { const h = html(), was = new Set(a.querySelectorAll('*')); AzMotion.patch(a, h, rnd(2) ? '[data-k]' : ''); b.innerHTML = h; kept += [...a.querySelectorAll('*')].filter(e => was.has(e)).length; if (!a.isEqualNode(b)) bad = [i, a.innerHTML, b.innerHTML]; }
  a.remove(); return {bad, kept}; }"""
UNIT = """() => { const box = document.createElement('div'); box.style.cssText = 'position:fixed;inset:0;height:60px;overflow:auto;z-index:9999'; document.body.append(box); const row = n => '<div data-r="' + n + '" style="height:30px"><input value="' + n + '"><img alt="' + n + '"></div>';
  AzMotion.patch(box, [1, 2, 3, 4, 5, 6].map(row).join(''), '[data-r]'); box.scrollTop = 60; const four = box.querySelector('[data-r="4"] input'), img = box.querySelector('[data-r="4"] img'); four.focus({preventScroll: true}); const quiet = box.getAnimations({subtree: true}).length;
  AzMotion.patch(box, [1, 7, 3, 4, 5, 6].map(row).join(''), '[data-r]'); const one = [document.activeElement === four, box.querySelector('[data-r="4"] img') === img, box.scrollTop], fresh = box.querySelector('[data-r="7"]').getAnimations().length;
  AzMotion.patch(box, [7, 3, 4, 5, 6].map(row).join(''), '[data-r]'); const slid = box.querySelector('[data-r="4"]').getAnimations().map(a => a.effect.getKeyframes()[0].translate), focus = document.activeElement === four; box.remove();
  const bar = document.createElement('div'); document.body.append(bar); const b = w => '<div class="ui-bar"><i style="width: ' + w + '%"></i></div>'; AzMotion.patch(bar, b(20)); AzMotion.patch(bar, b(40)); const i = bar.querySelector('i'), grow = [i.style.width, i.getAnimations().map(a => a.effect.getKeyframes()[0].scale)];
  const hot = () => { const d = document.createElement('div'), e = document.createElement('button'); d.append(e); return [d, e]; }; let hits = ''; const [d1, e1] = hot(), [d2, e2] = hot(); e1.onclick = () => { hits += 'a'; }; e2.onclick = () => { hits += 'b'; };
  AzMotion.patch(bar, d1); const e = bar.querySelector('button'); e.click(); AzMotion.patch(bar, d2); const stays = bar.querySelector('button') === e; e.click(); bar.remove(); return {quiet, one, fresh, slid, focus, grow, hits, stays}; }"""
MARK = """sel => { const all = [...document.querySelector(sel).querySelectorAll('img')]; window.__img = new Map(all.map(i => [i, i.src])); return all.length; }"""
KEPT = """sel => { const now = [...document.querySelector(sel).querySelectorAll('img')], left = new Map(); __img.forEach((src, i) => left.set(src, (left.get(src) || 0) + 1)); now.forEach(i => { if (__img.has(i)) left.set(i.src, left.get(i.src) - 1); });
  return now.filter(i => !__img.has(i) && left.get(i.src) > 0 && left.set(i.src, left.get(i.src) - 1)).length; }"""  # pictures that were there and have been made anew
MOVES = """sel => [...document.querySelectorAll(sel)].flatMap(e => e.getAnimations().filter(a => !(a instanceof CSSTransition)).flatMap(a => Object.keys(a.effect.getKeyframes()[0]).filter(k => /^(opacity|translate|scale)$/.test(k))))"""


def enter(browser, **opts):
    pg = browser.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True, **opts).new_page()
    pg.set_default_timeout(20000); pg.errors = []; pg.on('pageerror', lambda e: pg.errors.append(str(e))); pg.route('https://**/*', lambda r: r.abort())
    pg.goto(URL, wait_until='domcontentloaded', timeout=90000); pg.wait_for_function('!!window.Battle'); pg.evaluate(SEED, {'key': KEY, 'hero': HERO})
    pg.reload(wait_until='domcontentloaded'); pg.locator('#pa-enter').click(); pg.locator('#sel-enter').click(); pg.locator('#bnav [data-tab="map"]').click(); settle(pg)
    return pg


def town(pg, name):
    settle(pg); pg.locator('#bnav [data-tab="map"]').click(); pg.locator('#az-services-toggle').click(); pg.locator('#az-services-menu .az-svc-action', has_text=name).click(); settle(pg)


def click(pg, sel, look):
    """Press in the page itself and look in the same moment: what the redraw has done before the first frame."""
    return pg.evaluate("([sel, look]) => { document.querySelector(sel).click(); return (%s)(look); }" % MOVES, [sel, look])


with sync_playwright() as p:
    b = p.chromium.launch(); pg = enter(b)
    r = pg.evaluate(FUZZ); assert r['bad'] is None and r['kept'] > 100, r
    r = pg.evaluate(UNIT); assert r['quiet'] == 0 and r['one'] == [True, True, 60] and r['fresh'] == 1 and r['slid'] == ['0px 30px'] and r['focus'], r
    assert r['grow'][0] == '40%' and r['grow'][1] and r['grow'][1][0].startswith('0.5') and r['hits'] == 'ab' and r['stays'], r
    r = pg.evaluate("""async () => { const box = document.createElement('div'), gif = 'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%221%22 height=%221%22/%3E', icon = (src, n) => '<span class="az-skill-icon"><img src="' + src + '" onload="this.parentElement.classList.add(&quot;az-skill-loaded&quot;)" onerror="this.hidden=true;this.parentElement.classList.add(&quot;az-skill-unavailable&quot;)"></span>' + n;
      document.body.append(box); const out = []; for (const src of [gif, 'data:image/png;base64,AAAA']) { AzMotion.patch(box, icon(src, 1)); await new Promise(d => setTimeout(d, 150)); AzMotion.patch(box, icon(src, 2)); const e = box.firstElementChild; out.push(e.className, e.firstChild.hidden, box.textContent); } box.remove(); return out; }""")
    assert r == ['az-skill-icon az-skill-loaded', False, '2', 'az-skill-icon az-skill-unavailable', True, '2'], ('a picture that has come stays shown, one that has not stays hidden', r)
    print('ok patch')

    town(pg, 'Торговец'); assert pg.evaluate(MARK, '.az-mf') > 12
    pg.locator('.az-mf-item .az-mf-name').first.click(); pg.locator('.az-mf-tip').wait_for(); assert pg.evaluate(KEPT, '.az-mf') == 0 and pg.locator('.az-mf-item .az-mf-slot').first.get_attribute('aria-pressed') == 'true'
    pg.locator('.az-mf-item .az-mf-name').nth(4).click(); assert pg.locator('.az-mf-item .az-mf-slot').nth(4).get_attribute('aria-pressed') == 'true', 'другая вещь по названию'
    pg.locator('.az-mf-item .az-mf-name').nth(4).click(); assert pg.locator('.az-mf-tip').count() == 0, 'второе касание закрывает'
    settle(pg); pg.locator('.az-mf-item .az-mf-slot').first.click(); was = pg.locator('.az-mf-money').inner_text()
    moves = click(pg, '.az-mf-tip .az-mf-btn', '.az-mf-money span'); assert moves and pg.locator('.az-mf-money').inner_text() != was, (moves, was)
    r = click(pg, '#vendor-tab-food', '.az-mf-items'), pg.evaluate(KEPT, '.az-mf-money'); assert r == (['opacity'], 0), r; pg.locator('#vendor-tab-equipment').click()
    pg.locator('[data-vendor-filter="wear"]').focus(); pg.locator('[data-vendor-filter="wear"]').press('Space'); assert pg.evaluate("()=>document.activeElement.dataset.vendorFilter") == 'wear'
    pg.locator('.az-mf-close').click(); print('ok Торговец')

    town(pg, 'Аукцион'); pg.locator('[data-auction-filter="wear"]').evaluate('e=>{if(e.checked)e.click()}'); settle(pg); pg.evaluate("()=>{document.querySelector('.auction-list').scrollTop=150}"); pg.evaluate(MARK, '.auction-list')
    r = pg.evaluate("""() => { const list = document.querySelector('.auction-list'), box = list.getBoundingClientRect(), rows = [...list.querySelectorAll('[data-auction-row]')], row = rows.find(x => x.getBoundingClientRect().top > box.top + 40), under = rows[rows.indexOf(row) + 1], top = list.scrollTop; row.click();
      const kinds = e => e.getAnimations().filter(a => !(a instanceof CSSTransition)).flatMap(a => Object.keys(a.effect.getKeyframes()[0])); return {top: [top, list.scrollTop], same: row.isConnected && document.activeElement === row, info: kinds(row.nextElementSibling), under: kinds(under), next: row.nextElementSibling.className}; }""")
    assert r['top'][0] == r['top'][1] and r['same'] and 'opacity' in r['info'] and 'translate' in r['under'] and 'auction-info' in r['next'], r
    assert pg.evaluate(KEPT, '.auction-list') == 0; assert click(pg, '[data-auction-tab="sell"]', '.auction-list') == ['opacity']; pg.locator('[data-auction-close]').click(); print('ok Аукцион')

    town(pg, 'Почта'); pg.evaluate(MARK, '#mail'); r = click(pg, '[data-mail-take="3"]', '.mail-letter'); assert r.count('translate') == 2, r; assert pg.locator('.mail-letter').count() == 2 and pg.evaluate(KEPT, '#mail') == 0
    assert click(pg, '[data-mail-tab="send"]', '.mail-body') == ['opacity']; settle(pg); pg.evaluate(MARK, '#mail'); pg.locator('[data-mail-item]').nth(1).click(); assert pg.evaluate(KEPT, '#mail') == 0; pg.locator('[data-mail-close]').click(); print('ok Почта')

    settle(pg); pg.locator('#bnav [data-tab="hero"]').click(); pg.locator('#w-hero .ui-tab').nth(1).click(); settle(pg); assert pg.evaluate(MARK, 'dialog.az-full-gear') > 5
    pg.locator('.az-cb-slot').first.click(); assert pg.locator('.az-cf-tip').count() == 1 and pg.evaluate(KEPT, 'dialog.az-full-gear') == 0; pg.locator('.az-cf-close').first.click(); print('ok Сумка')

    settle(pg); pg.locator('#bnav [data-tab="book"]').click(); settle(pg); assert click(pg, '#w-book [data-book-tab="passive"]', '#w-book .az-book-grid') == ['opacity']; print('ok Умения')
    settle(pg); pg.locator('#bnav [data-tab="map"]').click(); settle(pg); pg.evaluate(MARK, '#map'); pg.locator('#map .qn:not(.rare)').first.click(); settle(pg); assert pg.evaluate(KEPT, '#map') == 0; pg.locator('#qclose').click(); print('ok Карта')
    assert not pg.errors, pg.errors; pg.context.close()

    pg = enter(b, reduced_motion='reduce'); r = pg.evaluate(UNIT); assert r['fresh'] == 0 and r['slid'] == [] and r['grow'][1] == [] and r['one'] == [True, True, 60], r
    town(pg, 'Аукцион'); assert click(pg, '[data-auction-tab="sell"]', '.auction-list') == []; assert not pg.errors, pg.errors; b.close()
print('Redraw: only what has changed changes, pictures, focus and scroll stay, rows slide, tabs fade, numbers go to the new value')
