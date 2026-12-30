"""Owner 2026-12-30: Pursuit of Justice and Pathfinding speed up the way on the map (Classic 4/8% and +3/6% to Aspect of the Cheetah); a talent
adapted by the owner (Improved Eyes of the Beast) is open in the talent window. Synthetic save."""
import json
from pathlib import Path
from playwright.sync_api import sync_playwright
from browser_test_page import page_dir, serve, settle

html = Path('preview/index.html').read_text(encoding='utf-8')
mark = '  function walkMul() {'
assert html.count(mark) == 1
html = html.replace(mark, '  window.__walkMul = function () { return walkMul(); };\n' + mark)
q = {k: 3 for k in ['tutorial_train', 'tutorial_hire', 'tutorial_party', 'tutorial_team']}
def hero(id, cls, race, spec, talents):
    return {'id': id, 'talentsV': 2, 'name': id, 'race': race, 'cls': cls, 'level': 30, 'hxp': {'me': 9000000}, 'party': ['me'], 'specs': {'me': spec}, 'tav': {'st': 0, 'coll': {}}, 'q': q, 'qprog': {},
            'zone': 'elwynn', 'at': 'goldshire', 'onboarding': True, 'intro': {'elwynn': 1}, 'items': {}, 'gear': {}, 'money': 0, 'xpCurve': 2, 'specTalents': {spec: talents}}
# owner 2026-12-30: «видно что бегу в кошке и значит быстрее»: Feline Swiftness 15/30% (17002, 24866)
cat = dict(hero('Кошка', 'druid', 'nelf', 'cat', {'ferocity': 5, 'feralaggr': 5, 'felineswift': 2}), level=24, hxp={'me': 'xp24'}, bear=1)
cases = [(dict(cat, id='Кошка'), 1.3), (dict(cat, id='Кошкабез', specTalents={'cat': {}}), 1.0), (dict(cat, id='Кошкарано', level=19, hxp={'me': 'xp19'}), 1.0),
         (hero('Паладин', 'paladin', 'human', 'ret', {'benediction': 5, 'impjudgement': 2, 'deflection': 3, 'pursuit': 2}), 1.08), (hero('Паладинбез', 'paladin', 'human', 'ret', {}), 1.0),
         (hero('Охотник', 'hunter', 'dwarf', 'bm', {'endurance': 5, 'imphawk': 5, 'pathfinding': 2}), 1.36), (hero('Охотникбез', 'hunter', 'dwarf', 'bm', {}), 1.3)]
srv = serve(page_dir(html))
try:
    with sync_playwright() as p:
        b = p.chromium.launch(); pg = b.new_context(viewport={'width': 390, 'height': 844}).new_page(); errors = []
        pg.on('pageerror', lambda e: errors.append(str(e)))
        pg.goto('http://127.0.0.1:%d/?testspeed=256' % srv.server_port, wait_until='load', timeout=90000)
        for h, want in cases:
            saved = {'chars': [h], 'cur': h['id'], 'hardcoreTold': True, 'compAll': False, 'allQ': False, 'sound': False}
            pg.evaluate("(v)=>{v=v.replace(/\"xp(\\d+)\"/g,(m,n)=>Battle.xpAt(+n));localStorage.clear();localStorage.setItem('azeroth-arms-hero-v1',v)}", json.dumps(saved, ensure_ascii=False))
            pg.reload(wait_until='load'); pg.locator('#sel-enter').click(timeout=30000)
            pg.locator('#bnav [data-tab="book"]').wait_for(state='visible', timeout=30000)
            got = pg.evaluate('window.__walkMul()'); assert abs(got - want) < 1e-9, (h['id'], got, want)
            if h['cls'] == 'druid': assert pg.locator('#me .me-form').count() == (want > 1), h['id']
        pg.locator('#bnav [data-tab="book"]').click(); pg.locator('#w-book [data-book-tab="talents"]').click(); pg.locator('#w-book [data-tw-launch] [data-tree-view]').click()
        pg.locator('dialog.az-talents[open]').wait_for(); settle(pg)
        pg.locator('[data-tw-node="impeyes"]').click(); text = pg.locator('.tw-info').inner_text()
        assert 'Питомец реже промахивается' in text and 'Недоступно' not in text, text
        pg.locator('[data-tw-node="pathfinding"]').click(); text = pg.locator('.tw-info').inner_text()
        assert 'Дух гепарда ускоряет путь' in text and 'Недоступно' not in text, text
        assert not errors, errors
        b.close()
finally:
    srv.shutdown()
print('Talent travel browser test passed: map speed of Pursuit of Justice and Pathfinding, the adapted talent is open')
