"""The forecast of a thing knows the form and the crit (owner 2026-12-29: «играю в звере… надо иметь ввиду спек»): agility alone raises the damage of a bear by its crit;
«Если надеть» names the form the specialization fights in — the cat fights as a bear before level 20, balance in none. Combined build, isolated synthetic saves, phone.
Frames: test-results/gear-form."""
import re
from pathlib import Path
from playwright.sync_api import sync_playwright
from browser_test_page import game_clock, later, serve

srv = serve(); URL = 'http://127.0.0.1:%d/combined.html?testentry=1' % srv.server_port
KEY = 'azeroth-arms-hero-v1'; OUT = Path('test-results/gear-form'); OUT.mkdir(parents=True, exist_ok=True)
REAPER = 3578  # «Штаны жнеца»: 2 agility, 3 spirit
def hero(spec, level):
    return {'id': 'form-1', 'name': 'Онну', 'race': 'nelf', 'cls': 'druid', 'level': level, 'xpCurve': 2, 'hxp': {}, 'party': ['me'], 'specs': {'me': spec}, 'items': {str(REAPER): 1}, 'gear': {}, 'money': 0, 'q': {}, 'zone': 'elwynn', 'at': 'goldshire',
            'bear': 1, 'intro': {'elwynn': 1}, 'onboarding': False, 'starterKit': 1, 'starterMeals': 1, 'tav': {'st': 0, 'coll': {}}}
def row(text, label):
    m = re.search(re.escape(label) + r': ([\d,]+) → ([\d,]+)', text); assert m, (label, text); return [float(x.replace(',', '.')) for x in m.groups()]
with sync_playwright() as p:
    b = p.chromium.launch(); errors = []
    for spec, level, form in (('bear', 15, 'облик медведя'), ('cat', 15, 'облик медведя'), ('cat', 20, 'облик кошки'), ('balance', 15, None)):
        c = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2); pg = game_clock(c.new_page()); pg.on('pageerror', lambda e: errors.append(str(e))); pg.route('https://**/*', lambda r: r.abort()); pg.goto(URL, wait_until='load', timeout=180000)
        pg.evaluate("(d)=>{const h=d.h;h.hxp.me=Battle.xpAt(h.level);localStorage.clear();localStorage.setItem(d.k,JSON.stringify({chars:[h],cur:h.id,hardcoreTold:true,sound:false,compAll:false}))}", {'h': hero(spec, level), 'k': KEY})
        pg.reload(wait_until='load'); pg.locator('#pa-enter').click(); pg.locator('#sel-enter').click(); pg.locator('#bnav [data-tab="hero"]').click(); pg.locator('#w-hero').get_by_role('button', name='Экипировка', exact=True).click()
        gear = pg.locator('dialog.az-full-gear[open]'); gear.locator('.az-cb-slot[data-item-id="%d"]' % REAPER).click(); text = gear.locator('.az-cf-tip').inner_text(); later(pg, 200); pg.screenshot(path=str(OUT / ('%s-%d.png' % (spec, level))))
        if form:
            assert 'Если надеть (%s):' % form in text, text
            for label in ('Урон в секунду', 'Броня, %', 'Крит, %', 'Уклонение, %'): old, new = row(text, label); assert new > old, (spec, level, label, text)
        else: assert row(text, 'Броня, %') and 'Если надеть:' in text and 'облик' not in text and 'Урон в секунду' not in text, text
        c.close()
    # the gloves of his picture: «≈» on the icon and why in the tip
    c = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2); pg = game_clock(c.new_page()); pg.on('pageerror', lambda e: errors.append(str(e))); pg.route('https://**/*', lambda r: r.abort()); pg.goto(URL, wait_until='load', timeout=180000)
    pg.evaluate("(d)=>{const h=d.h;h.hxp.me=Battle.xpAt(h.level);localStorage.clear();localStorage.setItem(d.k,JSON.stringify({chars:[h],cur:h.id,hardcoreTold:true,sound:false,compAll:false}))}", {'h': hero('bear', 16) | {'items': {'2036': 1, '2976': 1}, 'gear': {'hands': 2036}}, 'k': KEY})
    pg.reload(wait_until='load'); pg.locator('#pa-enter').click(); pg.locator('#sel-enter').click(); pg.locator('#bnav [data-tab="hero"]').click(); pg.locator('#w-hero').get_by_role('button', name='Экипировка', exact=True).click()
    gear = pg.locator('dialog.az-full-gear[open]'); slot = gear.locator('.az-cb-slot[data-item-id="2976"]'); assert slot.locator('.ui-cmp.even').inner_text() == '≈'; slot.click(); text = gear.locator('.az-cf-tip').inner_text(); assert '≈ Примерно равны: больше живучести, меньше урона' in text, text
    later(pg, 200); pg.screenshot(path=str(OUT / 'even.png')); c.close()
    assert not errors, errors
    b.close()
print('PASS the forecast of a thing: the form of the specialization, crit in the damage')
