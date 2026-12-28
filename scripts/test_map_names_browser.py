"""Names on the zone maps (owner 2026-12-27: the Ponomar font, no plate behind a name) and taverns: a mug at the name of every place with an innkeeper
of Classic (rest: inn); a tap walks the hero there and opens «Город» with the mail. Every zone, a wide screen and a phone: names do not cover each other."""
import functools
import http.server
import threading
from pathlib import Path
from playwright.sync_api import sync_playwright
from browser_test_page import page_dir

html = Path('preview/index.html').read_text(encoding='utf-8')
anchor = '  if (S.chars.length) showSelect(); else openCreate();'
assert html.count(anchor) == 1
html = html.replace(anchor, '''  window.__zones = function () { return Object.keys(ZONES).map(function (z) { return { z: z, inns: Object.keys(PLACES).filter(function (k) { return PLACES[k].z === z && townSign(k); }).sort() }; }); };
  window.__marks = function () { /* a taken quest: swords only where there is a fight (owner 2026-12-27) */
    const out = { fight: 0, talk: 0, gather: 0, bad: [] };
    QUESTS.forEach(function (q) { const e = encOf(q.k), g = GATHER[q.k], kind = g ? 'gather' : e.type === 'talk' ? 'talk' : 'fight', swords = questMark(q.k, 1) === gameIcon('fight'); out[kind]++; if (kind !== 'gather' && swords !== (kind === 'fight') || /undefined/.test(questMark(q.k, 1))) out.bad.push(q.k); });
    return out;
  };
  window.__names = function (z) {
    S.view = z; renderMap();
    const t = Array.from(document.querySelectorAll('#map .town'), function (e) { return [e.textContent, e.getBoundingClientRect(), getComputedStyle(e)]; }), over = [];
    t.forEach(function (a, i) { t.slice(i + 1).forEach(function (b) { const x = Math.min(a[1].right, b[1].right) - Math.max(a[1].left, b[1].left), y = Math.min(a[1].bottom, b[1].bottom) - Math.max(a[1].top, b[1].top); if (x > 6 && y > 6) over.push(a[0] + ' / ' + b[0]); }); });
    /* a sign (tavern, merchant) stands exactly at its place (owner 2026-12-28) and lies on no quest mark and no name; the mark of a place with a sign stands beside it (.by); a tap on a mark always takes the quest */
    const map = document.getElementById('map'), m = map.getBoundingClientRect(), hid = [], mark = document.createElement('button'), box = function (e) { const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, r: r.width / 2 }; };
    const signs = Array.from(document.querySelectorAll('[data-inn]'), function (e) { return { k: e.dataset.inn, c: box(e.querySelector('.game-ic')) }; });
    signs.forEach(function (s) { const p = PLACES[s.k]; if (Math.hypot(m.left + p.x / 100 * m.width - s.c.x, m.top + p.y / 100 * m.height - s.c.y) > 1.5) hid.push(s.k + ' is not at its place'); t.forEach(function (a) { const q = a[1], x = Math.max(q.left, Math.min(s.c.x, q.right)), y = Math.max(q.top + 3, Math.min(s.c.y, q.bottom - 3)); if (Math.hypot(x - s.c.x, y - s.c.y) < s.c.r - 4) hid.push('the sign of ' + s.k + ' on the name ' + a[0]); }); });
    Object.keys(PLACES).filter(function (k) { return PLACES[k].z === z && QUESTS.some(function (q) { return [q.t, q.d, q.e].indexOf(k) !== -1; }); }).forEach(function (k) {
      const p = PLACES[k]; mark.className = 'qn' + (p.x > 78 ? ' rgt' : '') + (townSign(k) ? ' by' : ''); mark.style.cssText = 'left:' + p.x + '%;top:' + p.y + '%'; mark.innerHTML = '<span class="mk"></span>'; map.append(mark); const c = box(mark.firstChild); mark.remove();
      signs.forEach(function (s) { if (Math.hypot(c.x - s.c.x, c.y - s.c.y) < c.r + s.c.r - 6) hid.push(s.k + ' on the mark of ' + k); });
    });
    document.querySelectorAll('#map .qn').forEach(function (q) { const r = q.getBoundingClientRect(); document.querySelectorAll('[data-inn]').forEach(function (e) { if (e.compareDocumentPosition(q) & 2 || getComputedStyle(e).zIndex !== 'auto') hid.push('a tap on ' + q.dataset.pl + ' goes to ' + e.dataset.inn); }); });
    return { n: t.length, over: over, hid: hid, plain: t.every(function (a) { return /Ponomar/.test(a[2].fontFamily) && a[2].backgroundColor === 'rgba(0, 0, 0, 0)'; }), inns: Array.from(document.querySelectorAll('[data-inn]'), function (e) { return e.dataset.inn; }).sort() };
  };
''' + anchor, 1)


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=page_dir(html)))
threading.Thread(target=srv.serve_forever, daemon=True).start()
KEY = 'azeroth-arms-hero-v1'
HERO = {'id': 'map-1', 'name': 'Карта', 'race': 'human', 'cls': 'warrior', 'level': 5, 'xpCurve': 2, 'hxp': {}, 'party': ['me'], 'specs': {}, 'tav': {'st': 0, 'coll': {}}, 'q': {}, 'zone': 'elwynn', 'at': 'abbey', 'onboarding': False, 'intro': {'elwynn': 1}, 'items': {}, 'gear': {}, 'money': 0}
out = Path('test-results/map-names'); out.mkdir(parents=True, exist_ok=True)
bad = []; hid = []
try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        for name, vp in (('pc', {'width': 1920, 'height': 950}), ('phone', {'width': 390, 'height': 844})):
            pg = b.new_context(viewport=vp).new_page(); errors = []; pg.on('pageerror', lambda e: errors.append(str(e)))
            pg.route('https://**/*', lambda r: r.abort()); pg.goto('http://127.0.0.1:%d/?ambush=0&testspeed=256' % srv.server_port, wait_until='load', timeout=90000)
            pg.evaluate("(d)=>{localStorage.clear();localStorage.setItem(d.k,JSON.stringify({chars:[d.h],cur:d.h.id,hardcoreTold:true,sound:false}))}", {'k': KEY, 'h': HERO})
            pg.reload(wait_until='load'); pg.locator('#sel-enter').click(timeout=30000); pg.locator('#mapv').wait_for(); pg.evaluate("()=>document.fonts.load('20px Ponomar','Ж')"); pg.wait_for_timeout(500)
            m = pg.evaluate('()=>window.__marks()'); assert not m['bad'] and min(m['fight'], m['talk'], m['gather']) > 20, m
            for z in pg.evaluate('()=>window.__zones()'):
                r = pg.evaluate('(z)=>window.__names(z)', z['z'])
                assert r['plain'], (name, z['z'], 'font or plate'); assert r['inns'] == z['inns'], (name, z, r['inns'])
                bad += ['%s %s: %s' % (name, z['z'], o) for o in r['over']]; hid += ['%s %s: %s' % (name, z['z'], o) for o in r['hid']]
            r = pg.evaluate("()=>window.__names('elwynn')"); pg.screenshot(path=str(out / (name + '.png')))
            pg.locator('[data-inn="goldshire"]').click(); pg.locator('#az-services-menu[open]').wait_for(timeout=60000)
            assert pg.evaluate('(k)=>JSON.parse(localStorage.getItem(k)).chars[0].at', KEY) == 'goldshire'
            pg.locator('#az-services-menu .az-svc-action', has_text='Почта').click(); pg.locator('#mail[open]').wait_for(timeout=5000); assert not errors, errors
        b.close()
finally:
    srv.shutdown()
assert not bad, 'names over names:\n' + '\n'.join(bad)
assert not hid, 'signs over quest marks:\n' + '\n'.join(hid)
print('Map names passed: Ponomar without plates, no name over another in any zone, a sign at every inn, city and merchant, the walk to the mail.')
