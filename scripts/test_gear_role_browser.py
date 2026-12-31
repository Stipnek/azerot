"""«Подбирать вещи для» in «Ещё» (owner 2026-12-29): the choice is kept in the save of the hero, the merchant says for whom his arrows are. Built game, synthetic isolated save, a phone.
Screenshots in test-results/gear-role-browser/.
"""
from pathlib import Path
from playwright.sync_api import expect, sync_playwright
from browser_test_page import game_clock, later, light_preview, serve

OUT = Path('test-results/gear-role-browser')
KEY = 'azeroth-arms-hero-v1'
server = serve(light_preview())
URL = f'http://127.0.0.1:{server.server_port}/index.html?testspeed=256'
SAVE = """({key, level}) => { const h = {id: 'role', name: 'Проверка', race: 'nelf', cls: 'druid', level, xpCurve: 2, party: ['me'], specs: {me: 'bear'}, bear: 1, talentsV: 2, items: {1156: 1, 2976: 1, 2036: 1}, gear: {hands: 2036}, money: 10000, q: {},
  zone: 'redridge', at: 'lakeshire', intro: {elwynn: 1, westfall: 1, redridge: 1}, starterKit: 1, starterMeals: 1, onboarding: false, tav: {st: 3, coll: {}}}; h.hxp = {me: Battle.xpAt(level)};
  localStorage.setItem(key, JSON.stringify({chars: [h], cur: h.id, sound: false, compAll: false, hardcoreTold: true})); }"""


def enter(pg):
    pg.reload(wait_until='domcontentloaded')
    pg.locator('#sel-enter').click()


OUT.mkdir(parents=True, exist_ok=True)
with sync_playwright() as p:
    browser = p.chromium.launch()
    pg = game_clock(browser.new_context(viewport={'width': 384, 'height': 832}, device_scale_factor=2).new_page())
    pg.set_default_timeout(20000)
    errors = []
    pg.on('pageerror', lambda e: errors.append(str(e)))
    pg.route('https://**/*', lambda r: r.abort())
    pg.goto(URL, wait_until='domcontentloaded', timeout=90000)
    pg.wait_for_function('!!window.Battle')
    pg.evaluate(SAVE, {'key': KEY, 'level': 18})
    enter(pg)
    box = pg.locator('#gear-role')
    pg.locator('#bnav [data-tab="more"]').click()
    assert [t.strip() for t in box.locator('[role=radio] span').all_inner_texts()] == ['Танк', 'Боец вблизи', 'Боец издали', 'Лекарь']
    expect(box.locator('[data-v="tank"]')).to_have_attribute('aria-checked', 'true')  # the present role, nothing is chosen yet
    box.locator('[data-v="heal"]').click()
    expect(box.locator('[data-v="heal"]')).to_have_attribute('aria-checked', 'true')
    expect(box.locator('[data-v="heal"]')).to_be_focused()
    assert pg.evaluate('document.documentElement.scrollWidth <= innerWidth')
    box.scroll_into_view_if_needed()
    pg.screenshot(path=OUT / 'more.png')
    enter(pg)  # the choice is in the save
    pg.locator('#bnav [data-tab="more"]').click()
    expect(box.locator('[data-v="heal"]')).to_have_attribute('aria-checked', 'true')
    pg.locator('#bnav [data-tab="map"]').click()

    def vendor():
        pg.locator('#az-services-toggle').click()
        pg.locator('#az-services-menu button', has_text='Торговец').first.click()
        pg.locator('#vendor-tab-sale').click()
        return pg.locator('.az-mf-status')
    expect(vendor()).to_have_text('Стрелки: Лекарь')
    pg.locator('.az-mf-item', has_text='кольцо').locator('.az-mf-slot').click()
    expect(pg.locator('.az-mf-tip')).to_contain_text('Лучше надетого · Лекарь')
    pg.screenshot(path=OUT / 'vendor.png')
    pg.locator('.az-mf-close').click()
    pg.locator('#bnav [data-tab="more"]').click()
    box.locator('[data-v="tank"]').click()
    expect(box.locator('[aria-checked="true"]')).to_have_text('Танк')
    assert pg.evaluate("key => JSON.parse(localStorage.getItem(key)).chars[0].prep.me.gear", KEY) == 'now', 'the present role follows the specialization'
    pg.locator('#bnav [data-tab="map"]').click()
    expect(vendor()).to_have_text('')
    pg.evaluate(SAVE, {'key': KEY, 'level': 9})
    pg.goto(URL, wait_until='domcontentloaded')
    pg.evaluate(SAVE, {'key': KEY, 'level': 9})
    enter(pg)
    pg.locator('#bnav [data-tab="more"]').click()
    expect(box).to_be_hidden()
    assert not errors, errors
    browser.close()
server.shutdown()
print('Gear role in the browser: the choice, the save, the line of the merchant.')
