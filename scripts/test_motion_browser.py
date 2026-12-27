"""Smooth and responsive interface (owner 2026-12-26): one set of movements for all windows (src/styles.css «Движение», src/core/motion.js).
Combined build, phone 390x844, isolated synthetic save:
- every window opens and closes in 120-200 ms, only opacity and translate change, the window stands where it stood without the movement;
- a closed window is closed at once: it catches no touch, what lies under it answers while the window is still fading;
- a touch is seen in less than 100 ms on everything that can be pressed, a touch shorter than a frame too, and no quick touch is lost;
- with «reduce motion» nothing moves."""
import functools, http.server, threading
from pathlib import Path
from playwright.sync_api import sync_playwright
from browser_test_page import light_preview

KEY = 'azeroth-arms-hero-v1'


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=light_preview('combined.html')))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{srv.server_port}/combined.html?testspeed=256'
HERO = {'name': 'Ариан', 'race': 'human', 'cls': 'warrior', 'level': 21, 'xpCurve': 2, 'hxp': {}, 'party': ['me'], 'specs': {'me': 'arms'}, 'talentsV': 2, 'items': {'1455': 1, '858': 7}, 'gear': {}, 'money': 28640, 'q': {},
        'zone': 'elwynn', 'at': 'ew_stormwind', 'explored': {'ew_stormwind': 1, 'goldshire': 1}, 'intro': {'elwynn': 1}, 'starterKit': 1, 'starterMeals': 1, 'onboarding': False, 'tav': {'st': 45, 'coll': {}}}
SEED = """({key, hero}) => { const chars = ['a', 'm'].map((id, i) => Object.assign({}, hero, {id: id, name: i ? 'Мира' : hero.name, hxp: {me: Battle.xpAt(hero.level)}, lastEntered: 2 - i}));
  localStorage.setItem(key, JSON.stringify({chars, cur: 'a', sound: false, compAll: true, hardcoreTold: true, allQ: true})); }"""
# What moved while a window opened or closed: names of the animated properties, the time the movement itself takes (not the frames of a busy machine),
# how solid the window is at a third of it, the box at the end.
WATCH = """([sel, open]) => new Promise(done => { const t0 = performance.now(), props = new Set(); let seen = 0, ms = 0, mid = 0;
  const shown = e => e && getComputedStyle(e).display !== 'none';
  const tick = () => { const e = document.querySelector(sel), now = performance.now();
    const all = e ? e.getAnimations({subtree: true}).filter(a => { const n = a.effect.target; return n === e || n.parentElement === e; }) : [];
    all.forEach(a => a.effect.getKeyframes().forEach(k => Object.keys(k).forEach(p => { if (!/^(offset|computedOffset|easing|composite)$/.test(p)) props.add(p); })));
    const fades = all.filter(a => a.effect.getKeyframes().some(k => 'opacity' in k));
    if (fades.length && !seen) { seen = now; const at = fades.map(a => a.currentTime), long = a => a.effect.getComputedTiming().endTime; ms = Math.max(...fades.map(long));
      fades.forEach(a => { a.pause(); a.currentTime = long(a) / 3; }); mid = Math.min(+getComputedStyle(e).opacity, ...[...e.children].map(c => +getComputedStyle(c).opacity)); fades.forEach((a, i) => { a.currentTime = at[i]; a.play(); }); }
    if (now - t0 > 3000 || seen && !all.length && (open ? shown(e) : !shown(e))) { const r = shown(e) ? e.getBoundingClientRect() : null; done({props: [...props].sort(), ms: Math.round(ms), mid: mid, box: r && [r.left, r.top, r.width, r.height].map(Math.round), shown: shown(e)}); }
    else requestAnimationFrame(tick); };
  requestAnimationFrame(tick); })"""


def enter(browser, **opts):
    pg = browser.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True, **opts).new_page()
    pg.set_default_timeout(20000); pg.errors = []; pg.on('pageerror', lambda e: pg.errors.append(str(e))); pg.route('https://**/*', lambda r: r.abort())
    pg.goto(URL, wait_until='domcontentloaded', timeout=90000); pg.wait_for_function('!!window.Battle'); pg.evaluate(SEED, {'key': KEY, 'hero': HERO})
    pg.reload(wait_until='domcontentloaded'); pg.locator('#pa-enter').click(); pg.locator('#sel-enter').click(); pg.locator('#bnav [data-tab="map"]').click(); pg.wait_for_timeout(300)
    return pg


def windows(pg):
    """name, the element that moves, how to open it, how to close it."""
    tab = lambda t: pg.locator(f'#bnav [data-tab="{t}"]').click()
    def town(name):
        tab('map'); pg.wait_for_timeout(200); pg.locator('#az-services-toggle').click(); pg.wait_for_timeout(250); pg.locator('#az-services-menu .az-svc-action', has_text=name).evaluate('b=>setTimeout(()=>b.click(),60)')
    late = lambda s: pg.locator(s).first.evaluate('b=>setTimeout(()=>b.click(),60)')
    def hero(t, s):
        tab(t); pg.wait_for_timeout(250); late(s)
    return [
        ('Город', '#az-services-menu', lambda: hero('map', '#az-services-toggle'), lambda: pg.locator('#az-services-menu').evaluate('d=>setTimeout(()=>d.close(),60)')),
        ('Почта', '#mail', lambda: town('Почта'), lambda: late('[data-mail-close]')),
        ('Аукцион', '#auction', lambda: town('Аукцион'), lambda: late('[data-auction-close]')),
        ('Торговец', '.az-mf-dialog', lambda: town('Торговец'), lambda: late('.az-mf-close')),
        ('Таверна', '#tavsheet', lambda: town('Таверна'), lambda: late('#tavclose')),
        ('Полёты', '#flightsheet', lambda: town('Полёты'), lambda: late('#flightclose')),
        ('Задание', '#qsheet', lambda: hero('map', '#map .qn:not(.rare)'), lambda: late('#qclose')),
        ('Карта мира', '#wmsheet', lambda: hero('map', '.wmb'), lambda: late('#wmclose')),
        ('Сумка', 'dialog.az-full-gear', lambda: hero('hero', '#w-hero .ui-tab >> nth=1'), lambda: late('.az-cf-close')),
        ('Умение', 'dialog.az-book-dlg:has([data-book-close])', lambda: hero('book', '#w-book [data-book-skill="rend"]'), lambda: late('dialog[open] [data-book-close]')),
        ('Спутники', 'dialog.compbag-pick', lambda: hero('party', '#slots [data-empty-slot]'), lambda: late('dialog[open] [data-close]')),
    ]


FINGER = """(at) => { window.__tap = {first: 0, at: performance.now()}; const el = document.elementFromPoint(...at).closest('button, summary, label, [role=button]'), was = getComputedStyle(el).scale;
  const k = () => { if (getComputedStyle(el).scale !== was) { __tap.first = performance.now() - __tap.down; return; } if (performance.now() - __tap.at < 1500) requestAnimationFrame(k); };
  document.addEventListener('pointerdown', () => { __tap.down = performance.now(); requestAnimationFrame(k); }, {capture: true, once: true}); }"""


def touch(pg, loc, hold=0):
    b = loc.bounding_box(); at = [b['x'] + b['width'] / 2, b['y'] + b['height'] / 2]; cdp = pg.context.new_cdp_session(pg)
    pg.evaluate(FINGER, at)
    cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': at[0], 'y': at[1]}]})
    if hold:
        pg.wait_for_timeout(hold)
    cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []}); pg.wait_for_timeout(260); cdp.detach()
    return pg.evaluate('()=>__tap.first')


with sync_playwright() as p:
    b = p.chromium.launch(); pg = enter(b)
    for name, sel, opened, closed in windows(pg):
        for step, act, is_open in (('открытие', opened, True), ('закрытие', closed, False)):
            pg.evaluate("([a,o])=>{window.__w=(%s)([a,o])}" % WATCH, [sel, is_open]); act(); r = pg.evaluate('()=>__w')
            assert set(r['props']) <= {'opacity', 'translate', 'display', 'overlay'} and 'opacity' in r['props'], (name, step, r)
            assert 120 <= r['ms'] <= 200 and .03 < r['mid'] < .97, (name, step, 'плавно, 120–200 мс', r)
            assert bool(r['shown']) == is_open, (name, step, r)
            print('ok', name, step, r['ms'], 'мс, на трети видно', round(r['mid'], 2))
    # the closed window is out of the way at once: the next touch lands on what is under it
    pg.locator('#bnav [data-tab="map"]').click(); pg.locator('.wmb').first.click(); pg.wait_for_timeout(350)
    r = pg.evaluate("""() => { const nav = document.querySelector('#bnav [data-tab="hero"]').getBoundingClientRect(), at = [nav.left + 10, nav.top + 10], hit = () => !!document.elementFromPoint(...at).closest('#bnav');
      const before = hit(); document.getElementById('wmclose').click(); const s = getComputedStyle(document.getElementById('wmsheet')); return [before, s.display, hit()]; }""")
    assert r == [False, 'flex', True], ('погасающее окно не ловит касаний', r)
    r = pg.evaluate("""() => { document.getElementById('az-services-toggle').click(); const d = document.getElementById('az-services-menu'); d.close(); const nav = document.querySelector('#bnav [data-tab="hero"]').getBoundingClientRect(); return [d.open, !!document.elementFromPoint(nav.left + 10, nav.top + 10).closest('#bnav')]; }""")
    assert r == [False, True], r
    # the quest under the window of a town changes when it closes: until it is gone the old list is seen
    pg.wait_for_timeout(300); pg.locator('#map .qn:has(.cnt)').first.click(); pg.wait_for_timeout(300)
    r = pg.evaluate("() => { const t = () => document.querySelector('#qsheet .jd:not([style*=none]) h3, #qsheet [inert] h3').textContent, a = t(); document.getElementById('qclose').click(); return [a, t(), document.querySelectorAll('#qsheet [inert]').length]; }")
    assert r[0] == r[1] and r[2] == 1, r; pg.wait_for_timeout(300); assert pg.locator('#qsheet [inert]').count() == 0 and pg.evaluate("()=>document.getElementById('jd').style.display") == ''
    # closed and opened again at once: the new page is there, not the fading old one
    r = pg.evaluate("() => { const go = q => document.querySelector('#journal [data-q=\"' + q + '\"], #map [data-q=\"' + q + '\"]').click(), all = [...new Set([...document.querySelectorAll('#journal [data-q]')].map(e => e.dataset.q))]; go(all[0]); const a = document.querySelector('#jd h3').textContent; document.getElementById('qclose').click(); go(all[1]); return Promise.resolve().then(() => [a !== document.querySelector('#jd h3').textContent, document.getElementById('jd').style.display, document.querySelectorAll('#qsheet [inert]').length]); }")
    assert r == [True, '', 0], r; pg.locator('#qclose').click(); pg.wait_for_timeout(300)
    # a touch is seen at once, however short
    for name, tab, sel in (('меню', 'map', '#bnav [data-tab="more"]'), ('кнопка', 'more', '#tav-give'), ('флажок', 'more', '#w-more label.chk'), ('вкладка', 'book', '#w-book [data-book-tab="passive"]'), ('карточка', 'book', '#w-book [data-book-skill] >> nth=0'), ('значок карты', 'map', '.wmb')):
        for hold in (0, 80):
            pg.locator(f'#bnav [data-tab="{tab}"]').click(); pg.wait_for_timeout(300); loc = pg.locator(sel).first
            if name == 'вкладка':
                pg.locator('#w-book [data-book-tab="all"]').click(); pg.wait_for_timeout(200)
            loc.scroll_into_view_if_needed(); ms = touch(pg, loc, hold); assert 0 < ms < 100, (name, hold, ms)
            pg.evaluate("()=>{document.querySelectorAll('dialog[open]').forEach(d=>d.close());if(!document.getElementById('wmsheet').hidden)document.getElementById('wmclose').click()}"); pg.wait_for_timeout(200)
    assert pg.locator('.ui-press, .ui-let').count() == 0, 'после касания ничего не осталось сжатым'
    # quick touches are not lost: ten in a row, 40 ms apart
    pg.locator('#bnav [data-tab="more"]').click(); pg.wait_for_timeout(300); give = pg.locator('#tav-give'); give.scroll_into_view_if_needed(); pg.evaluate("()=>{window.__n=0;document.getElementById('tav-give').addEventListener('click',()=>__n++)}")
    q = give.bounding_box(); cdp = pg.context.new_cdp_session(pg)
    for _ in range(10):
        cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': q['x'] + 40, 'y': q['y'] + 20}]}); cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []}); pg.wait_for_timeout(40)
    assert pg.evaluate('()=>__n') == 10, pg.evaluate('()=>__n')
    assert not pg.errors, pg.errors; pg.context.close()
    # reduced motion: windows appear and go at once
    pg = enter(b, reduced_motion='reduce')
    pg.locator('#az-services-toggle').click(); r = pg.evaluate("()=>{const d=document.getElementById('az-services-menu'),a=[d.getAnimations({subtree:true}).length,getComputedStyle(d).opacity];d.close();return a.concat(getComputedStyle(d).display)}"); assert r == [0, '1', 'none'], r
    pg.locator('.wmb').first.click(); r = pg.evaluate("()=>{const d=document.getElementById('wmsheet'),a=getComputedStyle(d).opacity;document.getElementById('wmclose').click();return [a,getComputedStyle(d).display]}"); assert r == ['1', 'none'], r
    pg.locator('#bnav [data-tab="hero"]').click(); pg.locator('#w-hero .ui-tab').nth(1).click(); pg.locator('.az-cf-close').first.click(); pg.wait_for_timeout(50); assert pg.locator('dialog.az-full-gear').count() == 0
    assert not pg.errors, pg.errors; b.close()
print('Motion: eleven windows open and close smoothly, touches answer at once, none is lost, reduced motion is still')
