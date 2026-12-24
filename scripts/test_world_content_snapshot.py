"""World content guard (owner 2026-12-11, docs/PLAN.md): the quests, their fights, places, roads and zones the built game
ends up with must equal the committed snapshot.

Moving data between sources (code into the quest machine, renames) must not change the game: this test proves it. A deliberate
content change regenerates the snapshot and the diff is reviewed in the PR:

  python3 scripts/build_game.py && python3 scripts/test_world_content_snapshot.py [--update]

Reads preview/index.html with a read-only hook before the first screen; no save, no network.
"""
import functools
import http.server
import json
import sys
import tempfile
import threading
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
SNAPSHOT = ROOT / 'scripts' / 'fixtures' / 'world-content-snapshot.json'
ANCHOR = '  if (S.chars.length) showSelect(); else openCreate();'
HOOK = '''  window.__azWorldContent = function () {
    const keys = new Set(QUESTS.map(function (q) { return q.k; })), enc = {};
    Object.keys(B.ENCOUNTERS).forEach(function (k) { if (keys.has(k)) enc[k] = B.ENCOUNTERS[k]; });
    return JSON.stringify({ quests: QUESTS, encounters: enc, places: PLACES, roads: ROADS, zones: ZONES,
      placeOrder: Object.keys(PLACES), zoneOrder: Object.keys(ZONES), zoneKeys: ZONE_KEYS, intro: ZONE_INTRO });
  };
'''


def dump():
    html = (ROOT / 'preview' / 'index.html').read_text(encoding='utf-8')
    assert html.count(ANCHOR) == 1, 'boot anchor not found once in preview/index.html'
    with tempfile.TemporaryDirectory() as tmp:
        (Path(tmp) / 'index.html').write_text(html.replace(ANCHOR, HOOK + ANCHOR, 1), encoding='utf-8')

        class Quiet(http.server.SimpleHTTPRequestHandler):
            def log_message(self, *a):
                pass
        srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=tmp))
        threading.Thread(target=srv.serve_forever, daemon=True).start()
        try:
            with sync_playwright() as p:
                b = p.chromium.launch()
                pg = b.new_page(); errors = []
                pg.on('pageerror', lambda e: errors.append(str(e)))
                pg.route('https://**/*', lambda r: r.abort())
                pg.goto('http://127.0.0.1:%d/?testspeed=256' % srv.server_port, wait_until='load', timeout=120000)
                data = json.loads(pg.evaluate('()=>window.__azWorldContent()'))
                b.close()
        finally:
            srv.shutdown()
    assert not errors, errors
    # Quest order is the journal order; places, encounters and zones are maps, their key order is kept in placeOrder,
    # zoneOrder and zoneKeys (map pins and the zone list are drawn in that order).
    return data


def text(data):
    return json.dumps(data, ensure_ascii=False, indent=1, sort_keys=True) + '\n'


def main():
    data = dump()
    now = text(data)
    if '--update' in sys.argv:
        SNAPSHOT.write_text(now, encoding='utf-8')
        print('snapshot written: %d quests, %d encounters, %d places' % (len(data['quests']), len(data['encounters']), len(data['places'])))
        return
    old = SNAPSHOT.read_text(encoding='utf-8')
    if old != now:
        import difflib
        diff = list(difflib.unified_diff(old.splitlines(), now.splitlines(), 'snapshot', 'built game', n=2, lineterm=''))
        print('\n'.join(diff[:120]))
        if len(diff) > 120:
            print('… %d more diff lines' % (len(diff) - 120))
        raise SystemExit('World content differs from scripts/fixtures/world-content-snapshot.json. '
                         'A deliberate change: rerun with --update and review the diff in the PR.')
    print('World content snapshot matches: %d quests, %d encounters, %d places, %d roads, %d zones'
          % (len(data['quests']), len(data['encounters']), len(data['places']), len(data['roads']), len(data['zones'])))


if __name__ == '__main__':
    main()
