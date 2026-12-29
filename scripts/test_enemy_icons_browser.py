"""Owner 2026-12-05: every enemy shows a WoW icon instead of an emoji («это ещё что за трешак?» — the murloc frog); icons from WoW up to
Cataclysm, but no severed heads (inv_misc_head_*: those are for «bring me the head» quest items). Training dummies keep their emoji.
Owner 2026-12-09: pets show their WoW summon icon, the bosses' «Ярость» (enrage) effect — ability_racial_bloodrage (option №1),
Morganth — the human male portrait achievement_character_human_male.
Built game (preview/index.html), test-only hook; the icon is a vendored data: URI (no load from Wowhead)."""
import base64
import functools
import http.server
import re
import threading
from pathlib import Path
from playwright.sync_api import sync_playwright
from browser_test_page import page_dir  # instrumented page served from disk, not through page.route (12 s a load)

html = Path('preview/index.html').read_text(encoding='utf-8')
anchor = '  if (S.chars.length) showSelect(); else openCreate();'
assert html.count(anchor) == 1, 'Test instrumentation anchor must be unique'
hook = r'''
  window.__pets = function () { return Object.keys(B.PETS).map(function (k) { return { k: k, html: unitBadge({ side: 'hero', pet: true, spec: k, icon: B.PETS[k].icon }) }; }); };
  window.__enrage = function () { return cardEffIcon({ kind: 'enrage', name: 'Ярость', icon: '😡' }); };
  window.__icons = function () { return Object.keys(B.ENEMIES).map(function (k) { const e = B.ENEMIES[k]; return { k: k, dummy: !!e.dummy || B.enemyKind.isDummy(e), html: unitBadge({ side: 'enemy', key: k, icon: e.icon }) }; }); };
'''
html = html.replace(anchor, hook + anchor, 1)
src = Path('src/scripts/script-06/100-icons-registry.js').read_text(encoding='utf-8')
table = src[src.index('const ENEMY_WOW_ICON = {'):]
table = table[:table.index('};')]
assert 'inv_misc_head_' not in table, 'no severed heads as enemy icons (owner 2026-12-05)'
server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(http.server.SimpleHTTPRequestHandler, directory=page_dir(html, pictures_inline=True)))
threading.Thread(target=server.serve_forever, daemon=True).start()
url = 'http://127.0.0.1:' + str(server.server_port) + '/?testspeed=256'
try:
    with sync_playwright() as p:
        b = p.chromium.launch(); pg = b.new_page(); errors = []
        pg.on('pageerror', lambda e: errors.append(str(e)))
        pg.route('https://**/*', lambda r: r.abort())
        pg.goto(url, wait_until='load', timeout=90000)
        rows = pg.evaluate('()=>window.__icons()')
        bad = [r['k'] for r in rows if not r['dummy'] and not re.search(r'<img src="data:image/webp;base64,', r['html'])]
        assert not bad, ('enemies without a WoW icon', bad)
        data = lambda n: 'data:image/webp;base64,' + base64.b64encode(Path('src/assets/icons/sharp/' + n + '.webp').read_bytes()).decode()
        assert data('achievement_character_human_male') in next(r['html'] for r in rows if r['k'] == 'morganth'), 'Morganth: human male portrait'
        pets = {r['k']: r['html'] for r in pg.evaluate('()=>window.__pets()')}
        want = {'imp': 'spell_shadow_summonimp', 'voidwalker': 'spell_shadow_summonvoidwalker', 'succubus': 'spell_shadow_summonsuccubus',
                'felhunter': 'spell_shadow_summonfelhunter', 'wolf': 'ability_hunter_pet_wolf',
                'turtle': 'ability_hunter_pet_turtle', 'cat': 'ability_hunter_pet_cat', 'owl': 'ability_hunter_pet_owl'}
        assert set(pets) == set(want), pets.keys()
        for k, n in want.items():
            assert data(n) in pets[k], ('pet icon', k)
        assert 'data:image/webp;base64,' + base64.b64encode(Path('src/assets/icons/sharp/ability_racial_bloodrage.webp').read_bytes()).decode() in pg.evaluate('()=>window.__enrage()'), 'enrage effect icon'
        eng = Path('src/scripts/script-05/160-enemy-ai.js').read_text(encoding='utf-8')
        assert eng.count("kind: 'enrage', name: 'Ярость'") == 1, 'only the old alpha AI pushes the enrage effect (Hogger is a Classic enemy)'
        assert not errors, errors
        b.close()
finally:
    server.shutdown()
print('Enemy icons passed: %d enemies with a vendored WoW icon, no severed heads, dummies keep their emoji; pets: summon icons, enrage: Bloodrage, Morganth: human male.' % len([r for r in rows if not r['dummy']]))
