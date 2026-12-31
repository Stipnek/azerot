"""Owner 2026-12-30: the rogue's Sprint is a button on the map — 15 s of running (+50/60/70% by the Classic rank), ready again in 5 minutes; it is also there
on the way and speeds the walking hero up at once. Other classes and a rogue below 10 have no button. Synthetic save."""
import json
from pathlib import Path
from playwright.sync_api import sync_playwright
from browser_test_page import game_clock, page_dir, play_for, serve, settle, shown

html = Path('preview/index.html').read_text(encoding='utf-8')
mark = '  function sprintTap() {'
assert html.count(mark) == 1
html = html.replace(mark, "  window.__sp = { rate: function () { return S.walk && S.walk.an ? S.walk.an.playbackRate : null; }, used: function () { return S.hero.sprint; }, back: function (ms) { S.hero.sprint -= ms; sprintPace(); }, go: function (k) { walkTo(k, function () {}); } };\n" + mark)
q = {k: 3 for k in ['tutorial_train', 'tutorial_hire', 'tutorial_party', 'tutorial_team']}
def hero(cls, race, spec, level):
    return {'id': cls + str(level), 'talentsV': 2, 'name': 'Тень', 'race': race, 'cls': cls, 'level': level, 'hxp': {'me': 0}, 'party': ['me'], 'specs': {'me': spec}, 'tav': {'st': 0, 'coll': {}}, 'q': q, 'qprog': {},
            'zone': 'elwynn', 'at': 'goldshire', 'onboarding': True, 'intro': {'elwynn': 1}, 'items': {}, 'gear': {}, 'money': 0, 'xpCurve': 2, 'specTalents': {spec: {}}}
srv = serve(page_dir(html)); out = Path('test-results/map-sprint'); out.mkdir(parents=True, exist_ok=True)
try:
    with sync_playwright() as p:
        b = p.chromium.launch(); pg = game_clock(b.new_context(viewport={'width': 412, 'height': 915}, device_scale_factor=2).new_page()); errors = []
        pg.on('pageerror', lambda e: errors.append(str(e)))
        pg.goto('http://127.0.0.1:%d/' % srv.server_port, wait_until='load', timeout=90000)
        def enter(h):
            pg.evaluate("(h)=>{h.hxp.me=Battle.xpAt(h.level);localStorage.clear();localStorage.setItem('azeroth-arms-hero-v1',JSON.stringify({chars:[h],cur:h.id,hardcoreTold:true,compAll:false,allQ:false,sound:false}))}", h)
            pg.reload(wait_until='load'); pg.locator('#sel-enter').click(timeout=30000); pg.locator('#bnav [data-tab="map"]').click(); shown(pg.locator('.map-side')); settle(pg)
        for h in (hero('rogue', 'human', 'combat', 9), hero('mage', 'human', 'frost', 30)):
            enter(h); assert pg.locator('[data-sprint]').count() == 0, h['id']
        enter(hero('rogue', 'human', 'combat', 34)); btn = pg.locator('[data-sprint]'); assert btn.inner_text().strip() == 'Спринт'
        pg.evaluate("(k)=>__sp.go(k)", 'fargo')
        play_for(pg, '()=>__sp.rate()===1'); assert btn.is_visible() and not pg.locator('[data-hearth]').is_visible(), 'on the way: only Sprint'
        btn.click(); assert abs(pg.evaluate('__sp.rate()') - 1.6) < 1e-9, 'rank 2 (34): +60% at once'
        assert btn.get_attribute('aria-pressed') == 'true' and 'бежит' in btn.inner_text(); pg.screenshot(path=str(out / 'way.png'))
        pg.evaluate('()=>__sp.back(15000)'); assert pg.evaluate('__sp.rate()') in (1, None), 'after 15 s: the usual step'
        assert '5 мин' in btn.inner_text(), btn.inner_text(); used = pg.evaluate('__sp.used()'); btn.click(); assert pg.evaluate('__sp.used()') == used, 'not ready: nothing spent'
        play_for(pg, '()=>!document.querySelector(".map.walking")'); pg.screenshot(path=str(out / 'map.png'))
        saved = json.loads(pg.evaluate("localStorage.getItem('azeroth-arms-hero-v1')"))['chars'][0]['sprint']; assert saved > 0
        pg.reload(wait_until='load'); pg.locator('#sel-enter').click(timeout=30000); pg.locator('#bnav [data-tab="map"]').click(); shown(btn); assert 'мин' in btn.inner_text(), 'the cooldown is in the save'
        pg.evaluate('()=>__sp.back(300000)'); assert btn.inner_text().strip() == 'Спринт', 'ready after 5 min'
        assert not errors, errors
        b.close()
finally:
    srv.shutdown()
print('Map sprint browser test passed: the button, +60% on the way, 15 s, 5 min, the save')
