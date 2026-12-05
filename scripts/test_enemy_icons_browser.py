"""Owner 2026-12-05: every enemy shows a WoW icon instead of an emoji («это ещё что за трешак?» — the murloc frog); icons from WoW up to
Cataclysm, but no severed heads (inv_misc_head_*: those are for «bring me the head» quest items). Training dummies keep their emoji.
Built game (preview/index.html), test-only hook; the icon is a vendored data: URI (no load from Wowhead)."""
import functools
import http.server
import re
import threading
from pathlib import Path
from playwright.sync_api import sync_playwright

html = Path('preview/index.html').read_text(encoding='utf-8')
anchor = '  if (S.chars.length) showSelect(); else openCreate();'
assert html.count(anchor) == 1, 'Test instrumentation anchor must be unique'
hook = r'''
  window.__icons = function () { return Object.keys(B.ENEMIES).map(function (k) { const e = B.ENEMIES[k]; return { k: k, dummy: !!e.dummy || /dummy/.test(k), html: unitBadge({ side: 'enemy', key: k, icon: e.icon }) }; }); };
'''
html = html.replace(anchor, hook + anchor, 1)
src = Path('src/scripts/script-06/100-icons-registry.js').read_text(encoding='utf-8')
table = src[src.index('const ENEMY_WOW_ICON = {'):]
table = table[:table.index('};')]
assert 'inv_misc_head_' not in table, 'no severed heads as enemy icons (owner 2026-12-05)'
server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(http.server.SimpleHTTPRequestHandler, directory='preview'))
threading.Thread(target=server.serve_forever, daemon=True).start()
url = 'http://127.0.0.1:' + str(server.server_port) + '/'
try:
    with sync_playwright() as p:
        b = p.chromium.launch(); pg = b.new_page(); errors = []
        pg.on('pageerror', lambda e: errors.append(str(e)))
        pg.route(url, lambda r: r.fulfill(status=200, content_type='text/html; charset=utf-8', body=html))
        pg.route('https://**/*', lambda r: r.abort())
        pg.goto(url, wait_until='load', timeout=90000)
        rows = pg.evaluate('()=>window.__icons()')
        bad = [r['k'] for r in rows if not r['dummy'] and not re.search(r'<img src="data:image/jpeg;base64,', r['html'])]
        assert not bad, ('enemies without a WoW icon', bad)
        assert not errors, errors
        b.close()
finally:
    server.shutdown()
print('Enemy icons passed: %d enemies with a vendored WoW icon, no severed heads, dummies keep their emoji.' % len([r for r in rows if not r['dummy']]))
