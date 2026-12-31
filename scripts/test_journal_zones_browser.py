"""The sections of the journal (owner 2026-12-29: «разделяли квесты в локации, групповые, квесты класса… это квест из Западных земель вроде»): a quest of another zone whose next
step is here stands under the name of its own zone, above those of this zone, as in the log of Classic; group quests have their section. Combined build, a synthetic save, phone.
Frame: test-results/journal-zones."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from browser_test_page import game_clock, later, serve

srv = serve(); URL = 'http://127.0.0.1:%d/combined.html?testentry=1' % srv.server_port
KEY = 'azeroth-arms-hero-v1'; OUT = Path('test-results/journal-zones'); OUT.mkdir(parents=True, exist_ok=True)
HERO = {'id': 'log-1', 'name': 'Онну', 'race': 'nelf', 'cls': 'druid', 'level': 16, 'xpCurve': 2, 'hxp': {}, 'party': ['me'], 'specs': {'me': 'bear'}, 'items': {}, 'gear': {}, 'money': 0, 'bear': 1, 'zone': 'redridge', 'at': 'lakeshire',
        'q': {'tutorial_team': 3, 'db1': 3, 'db2': 2}, 'intro': {'redridge': 1}, 'onboarding': False, 'starterKit': 1, 'starterMeals': 1, 'tav': {'st': 0, 'coll': {}}}
with sync_playwright() as p:
    b = p.chromium.launch(); errors = []
    pg = game_clock(b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2).new_page()); pg.on('pageerror', lambda e: errors.append(str(e))); pg.route('https://**/*', lambda r: r.abort()); pg.goto(URL, wait_until='load', timeout=180000)
    pg.evaluate("(d)=>{const h=d.h;h.hxp.me=Battle.xpAt(h.level);localStorage.clear();localStorage.setItem(d.k,JSON.stringify({chars:[h],cur:h.id,hardcoreTold:true,sound:false,compAll:false}))}", {'h': HERO, 'k': KEY})
    pg.reload(wait_until='load'); pg.locator('#pa-enter').click(); pg.locator('#sel-enter').click(); pg.locator('#bnav [data-tab="map"]').click(); pg.locator('#jhandle').click(); later(pg, 500)
    rows = pg.evaluate("()=>{let h='';return Array.from(document.querySelectorAll('#jl .jgh, #jl .jq'),e=>e.matches('.jgh')?(h=e.textContent,null):[h,e.dataset.q,e.matches('.grp')]).filter(Boolean)}")
    pg.screenshot(path=str(OUT / 'lakeshire.png')); heads = list(dict.fromkeys(r[0] for r in rows)); print(heads)
    assert [r[0] for r in rows if r[1] == 'db2'] == ['Западный край'], rows
    assert heads.index('Западный край') < heads.index('Красногорье') < heads.index('Групповые квесты'), heads
    assert all(r[1].startswith('db') or r[1].startswith('rr_messenger') for r in rows if r[0] == 'Западный край'), rows
    assert all(r[2] for r in rows if r[0] == 'Групповые квесты') and not any(r[2] for r in rows if r[0] in ('Западный край', 'Красногорье')), rows
    assert not errors, errors
    b.close()
print('PASS the sections of the journal')
