"""The skill book shows every skill once (owner 2026-12-27: «почему 2 раза?» — Mark of the Wild came both as a skill and as a permanent effect).
Every class and specialization, levels 1-60, the training kit before the specialization too."""
import functools
import http.server
import threading
from pathlib import Path
from playwright.sync_api import sync_playwright
from browser_test_page import page_dir

html = Path('preview/index.html').read_text(encoding='utf-8')
anchor = '  if (S.chars.length) showSelect(); else openCreate();'
assert html.count(anchor) == 1
html = html.replace(anchor, '''  window.__bookTwice = function () {
    const out = {}; let seen = 0;
    Object.keys(B.CLASSES).forEach(function (cls) { Object.keys(B.CLASSES[cls].specs).forEach(function (spec) { [1, 4, 6, 10, 14, 15, 20, 30, 40, 50, 60].forEach(function (lv) {
      S.main = cls; S.hero = Object.assign({}, S.hero, { cls: cls, level: lv, hxp: { me: B.xpAt(lv) }, specs: lv < SPEC_LEVEL ? {} : { me: spec } });
      const names = bookEntries('me').map(function (e) { return e.name; }); seen += names.length;
      names.forEach(function (n, i) { if (names.indexOf(n) !== i) { const k = cls + ': ' + n; out[k] = (out[k] || []).concat(spec + ' ' + lv); } });
    }); }); });
    S.main = 'druid'; S.hero = Object.assign({}, S.hero, { cls: 'druid', level: 4, hxp: { me: B.xpAt(4) }, specs: {} });
    return { out: out, seen: seen, mark: bookEntries('me').find(function (e) { return e.id === 'motw'; }) };
  };
''' + anchor, 1)


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=page_dir(html)))
threading.Thread(target=srv.serve_forever, daemon=True).start()
KEY = 'azeroth-arms-hero-v1'
HERO = {'id': 'book-1', 'name': 'Книга', 'race': 'human', 'cls': 'warrior', 'level': 1, 'xpCurve': 2, 'hxp': {}, 'party': ['me'], 'specs': {}, 'tav': {'st': 0, 'coll': {}}, 'q': {}, 'zone': 'elwynn', 'at': 'goldshire', 'onboarding': False, 'intro': {'elwynn': 1}, 'items': {}, 'gear': {}, 'money': 0}
try:
    with sync_playwright() as p:
        b = p.chromium.launch(); pg = b.new_page(viewport={'width': 1366, 'height': 768})
        pg.route('https://**/*', lambda r: r.abort()); pg.goto('http://127.0.0.1:%d/' % srv.server_port, wait_until='load', timeout=90000)
        pg.evaluate("(d)=>{localStorage.clear();localStorage.setItem(d.k,JSON.stringify({chars:[d.h],cur:d.h.id,hardcoreTold:true,sound:false}))}", {'k': KEY, 'h': HERO})
        pg.reload(wait_until='load'); pg.locator('#sel-enter').click(timeout=30000); pg.locator('#mapv').wait_for()
        r = pg.evaluate('()=>window.__bookTwice()')
        assert r['seen'] > 5000, r['seen']
        assert not r['out'], 'shown twice:\n' + '\n'.join('%s — %s' % (k, ', '.join(v)) for k, v in r['out'].items())
        assert 'к броне' in r['mark']['text'] and r['mark']['meta'].startswith('ранг') and r['mark']['when'], ('one card: the numbers, the rank and when', r['mark'])
        # learned first, then the locked ones by their level (owner 2026-12-27)
        pg.locator('nav button', has_text='Умения').first.click(); rows = pg.evaluate("()=>[...document.querySelectorAll('#w-book .az-book-tile')].map(e=>e.classList.contains('az-book-locked')?+(/с (\\d+) ур/.exec(e.textContent)||[0,99])[1]:0)")
        assert rows == sorted(rows) and rows[0] == 0 and rows[-1] > 0, rows
        # few skills: the tabs and the cards keep their height, the free place stays below (owner 2026-12-27)
        pg.locator('nav button', has_text='Умения').first.click(); pg.locator('#w-book [data-book-tab="race"]').click()
        tall = pg.evaluate("()=>[...document.querySelectorAll('#w-book .az-book-tile, #w-book [data-book-tab]')].map(e=>e.offsetHeight)"); assert tall and max(tall) < 90, tall
        b.close()
finally:
    srv.shutdown()
print('Skill book: %d entries over every class, specialization and level, nothing twice.' % r['seen'])
