"""The merchant buys all junk at once and sells the last twelve things back; bags of an old save become coins; the bag compares weapon damage.

The built game (preview/index.html), synthetic isolated saves, a phone and a computer. Screenshots in test-results/vendor-buyback-browser/.
"""
import json
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
from browser_test_page import game_clock, later, light_preview, serve, settle, shown, until

OUT = Path('test-results/vendor-buyback-browser')
OUT.mkdir(parents=True, exist_ok=True)
KEY = 'azeroth-arms-hero-v1'
DATA = json.loads(Path('src/generated/quest-data.json').read_text(encoding='utf-8'))
ITEMS, BAGS = DATA['items'], DATA['bags']
JUNK = [i for i, d in ITEMS.items() if d['color'] == '#9d9d9d' and d['kind'] == 'misc' and d['price']][:14]
server = serve(light_preview())
URL = f'http://127.0.0.1:{server.server_port}/index.html?testspeed=256'
# Boxes of the window parts, in the pixels of the 1.12 frame (384×512).
BOX = """(sel) => { const f = document.querySelector('.az-mf').getBoundingClientRect(), k = f.width / 384;
  return [...document.querySelectorAll(sel)].map(e => { const r = e.getBoundingClientRect(); return [(r.left - f.left) / k, (r.top - f.top) / k, (r.right - f.left) / k, (r.bottom - f.top) / k, r.height, e.scrollWidth <= e.clientWidth + 1 && e.scrollHeight <= e.clientHeight + 1]; }); }"""


def hero(pg):
    return json.loads(pg.evaluate('(k)=>localStorage.getItem(k)', KEY))['chars'][0]


def enter(pg):
    pg.locator('#sel-enter').click()
    shown(pg.locator('#az-services-toggle'))


def vendor(pg, tab):
    if not pg.locator('dialog.az-mf-dialog[open]').count():
        pg.locator('#az-services-toggle').click()
        pg.locator('#az-services-menu button', has_text='Торговец').first.click()
    pg.locator('#vendor-tab-' + tab).click()
    pg.wait_for_selector(f'#vendor-tab-{tab}[aria-selected="true"]'); settle(pg)


def tabs_fit(pg, viewport):
    """The words of a tab stand in the middle of its drawn frame: the 1.12 texture is 32 high, its inside ends at 23.7 (at 25.7 for the open tab)."""
    for size in ({'width': 320, 'height': 640}, {'width': 390, 'height': 844}, {'width': 1366, 'height': 768}, viewport):
        pg.set_viewport_size(size)
        for tab in ('equipment', 'food', 'sale', 'buyback'):
            vendor(pg, tab)
            later(pg, 50)
            rows = pg.evaluate("""() => { const w = document.querySelector('.az-mf-wrap').getBoundingClientRect(), k = document.querySelector('.az-mf').getBoundingClientRect().width / 384;
              return [...document.querySelectorAll('.az-mf-tab')].map(e => { const t = e.getBoundingClientRect(), q = document.createRange(); q.selectNodeContents(e); const r = q.getBoundingClientRect();
                return { name: e.textContent, on: e.getAttribute('aria-selected') === 'true', top: (r.top - t.top) / k, bottom: (r.bottom - t.top) / k, left: (r.left - t.left) / k, right: (t.right - r.right) / k, high: t.height / k,
                  lines: q.getClientRects().length, inside: t.left >= w.left - .5 && t.right <= w.right + .5 && t.bottom <= w.bottom + .5 && w.left >= 0 && w.right <= innerWidth && w.bottom <= innerHeight }; }); }""")
            assert len(rows) == 4 and sum(r['on'] for r in rows) == 1, rows
            for r in rows:
                low, high = (0, 25.7) if r['on'] else (2.3, 23.7)
                middle = (r['top'] + r['bottom']) / 2
                assert r['top'] >= low and r['bottom'] <= high, ('the words touch the frame of the tab', size, r)
                assert abs(middle - (14 if r['on'] else 13)) <= 1, ('the words are not in the middle', size, r)
                assert r['left'] >= 17 and r['right'] >= 17 and r['lines'] == 1 and r['inside'] and r['high'] >= 31.9, (size, r)


def run(browser, name, viewport, phone):
    pg = game_clock(browser.new_context(viewport=viewport).new_page())
    pg.set_default_timeout(20000)
    errors = []
    pg.on('pageerror', lambda e: errors.append(str(e)))
    pg.route('https://**/*', lambda r: r.abort())
    pg.goto(URL, wait_until='domcontentloaded', timeout=90000)
    pg.wait_for_function('!!window.Battle')
    items = {'5194': 1, '1819': 1, '1433': 3, '2589': 20, '728': 1, '723': 3, '1537': 1, '804': 1, **{i: 2 for i in JUNK}}
    pg.evaluate("""({key, items}) => { const h = {id: 'buyback', name: 'Проверка', race: 'human', cls: 'warrior', level: 19, xpCurve: 2, hxp: {me: Battle.xpAt(19)}, party: ['me'], specs: {me: 'arms'},
        talentsV: 2, items, gear: {mainhand: 5194, chest: 1433}, wear: {5194: 80}, money: 1000, q: {}, zone: 'elwynn', at: 'goldshire', intro: {elwynn: 1}, starterKit: 1, starterMeals: 1, onboarding: false, tav: {st: 3, coll: {}}};
        localStorage.setItem(key, JSON.stringify({chars: [h], cur: h.id, sound: false, compAll: false, hardcoreTold: true})); }""", {'key': KEY, 'items': items})
    pg.reload(wait_until='domcontentloaded')

    # the bags of the old save: coins, told once
    enter(pg)
    expect(pg.locator('#gtoast')).to_contain_text('Сумки проданы: ')
    later(pg, 500)
    pg.screenshot(path=str(OUT / f'{name}-old-bags.png'))
    money = 1000 + BAGS['1537'] + BAGS['804']
    h = hero(pg)
    assert h['money'] == money and '1537' not in h['items'] and '804' not in h['items'] and 'bagsSold' not in h, (h['money'], h['items'], h.get('bagsSold'))
    pg.reload(wait_until='domcontentloaded')
    enter(pg)
    assert 'Сумки проданы' not in (pg.locator('#gtoast').text_content() if pg.locator('#gtoast').count() else ''), 'told once'
    assert hero(pg)['money'] == money, 'paid once'

    # the bag: a weapon against the worn one
    pg.locator('#bnav [data-tab="hero"]').click()
    if phone:
        pg.locator('#w-hero').get_by_role('button', name='Экипировка', exact=True).click()
    gear = pg.locator('dialog.az-full-gear[open]' if phone else '#w-hero .az-hero-gear')
    gear.locator('.az-cb-slot[data-item-id="1819"]').click()
    tip = gear.locator('.az-cf-tip')
    expect(tip).to_contain_text('Урон в секунду -12,9')
    text = tip.inner_text()
    assert 'Урон в секунду: ' in text and 'Атака' not in text, text
    pg.screenshot(path=str(OUT / f'{name}-compare.png'))
    if phone:
        gear.locator('.az-cf-close').click()

    # all junk at once
    vendor(pg, 'sale')
    tabs_fit(pg, viewport)
    vendor(pg, 'sale')
    button = pg.locator('.az-mf-junk')
    for size in ({'width': 320, 'height': 640}, {'width': 915, 'height': 412}, viewport):
        pg.set_viewport_size(size)
        later(pg, 100)
        box, = pg.evaluate(BOX, '.az-mf-junk')
        assert box[4] >= 43.5 and box[5] and box[0] >= 20 and box[2] <= 345 and box[1] >= 370 and box[3] <= 429, ('the button between the pages and the money', size, box)
        assert all(b[5] for b in pg.evaluate(BOX, '.az-mf-tab')), 'the tabs hold their words'
        assert pg.evaluate(BOX, '.az-mf-tab')[-1][2] <= 352, 'the tabs stay under the frame'
    pg.screenshot(path=str(OUT / f'{name}-sale.png'))
    # several things marked by hand and sold at once (owner 2026-12-28); «Отмена» sells nothing
    many, go, slots = pg.locator('[data-many]'), pg.locator('.az-mf-many'), pg.locator('.az-mf-slot')
    many.click(); expect(go).to_be_disabled(); slots.nth(0).click(); slots.nth(1).click(); expect(go).to_contain_text('Продать выбранное за'); until(pg, lambda: pg.locator('.az-mf-slot[aria-pressed="true"]').count() == 2 and not pg.locator('.az-mf-tip').count()); settle(pg)  # the pressed button is smaller for a moment
    assert all(b[5] and b[4] >= 43.5 for b in pg.evaluate(BOX, '.az-mf-sale .btn')), pg.evaluate(BOX, '.az-mf-sale .btn'); pg.screenshot(path=str(OUT / f'{name}-many.png')); many.click(); assert hero(pg)['money'] == money
    button.click()
    expect(pg.locator('.az-mf-status')).to_contain_text('Хлам продан')
    assert pg.evaluate(BOX, '.az-mf-status')[0][5], 'the message fits'
    sold = {'1819': 1, '1433': 2, '2589': 20, '728': 1, **{i: 2 for i in JUNK}}  # the grey pick, the linen and the recipe too; the worn vest and the livers of a quest not done stay
    paid = sum(n * ITEMS[i]['price'] for i, n in sold.items())
    h = hero(pg)
    assert h['money'] == money + paid and h['items'] == {'5194': 1, '1433': 1, '723': 3}, (h['money'], money + paid, h['items'])
    assert not button.count(), 'no junk, no button'
    pg.screenshot(path=str(OUT / f'{name}-sold.png'))

    # twelve cells on one page, each thing for its own price
    vendor(pg, 'buyback')
    cells = pg.locator('.az-mf-item')
    expect(cells).to_have_count(12)
    assert max(b[3] for b in pg.evaluate(BOX, '.az-mf-slot')) <= 429, 'the last row stands above the money'
    pg.screenshot(path=str(OUT / f'{name}-buyback.png'))
    cells.nth(0).locator('.az-mf-slot').click()
    first = max(sold, key=lambda i: sold[i] * ITEMS[i]['price'])  # the cheap things go first: the dearest is the last one sold
    tip = pg.locator('.az-mf-tip')
    expect(tip).to_contain_text(ITEMS[first]['name'])
    expect(tip.locator('.az-mf-btn')).to_contain_text('Выкупить за')
    pg.screenshot(path=str(OUT / f'{name}-buyback-tip.png'))
    tip.locator('.az-mf-btn').click()
    expect(pg.locator('.az-mf-status')).to_contain_text('Выкуплено: ')
    expect(cells).to_have_count(11)
    h = hero(pg)
    assert h['items'][first] == sold[first] and h['money'] == money + paid - sold[first] * ITEMS[first]['price'], h

    vendor(pg, 'sale'); many.click(); n = slots.count(); assert n >= 2, n
    for i in range(n): slots.nth(i).click()
    before = hero(pg); go.click(); expect(pg.locator('.az-mf-status')).to_contain_text('Продано вещей: '); h = hero(pg)
    assert set(h['items'].items()) == {('5194', 1), ('1433', 1)} and h['money'] == before['money'] + sum((c - h['items'].get(i, 0)) * ITEMS[i]['price'] for i, c in before['items'].items() if c > h['items'].get(i, 0)), h

    # as in Classic, leaving the game clears it
    pg.reload(wait_until='domcontentloaded')
    enter(pg)
    vendor(pg, 'buyback')
    expect(cells).to_have_count(0)
    expect(pg.locator('.az-mf-empty')).to_contain_text('Пусто')

    # the anvil of 1.12: the broken weapon, its price, everything repaired at once (owner 2026-12-30)
    before, anvil = hero(pg), pg.locator('.az-mf-repair')
    assert before['wear'] == {'5194': 80} and before['money'] >= 900, before
    top, status, first_cell = (pg.evaluate(BOX, s)[0] for s in ('.az-mf-repair', '.az-mf-status', '.az-mf-slot, .az-mf-empty'))
    assert top[0] >= status[2] and top[2] <= 342 and top[3] <= 76 and top[1] >= 34, ('the anvil stands beside the message, above the cells', top, status, first_cell)
    anvil.click()
    expect(cells).to_have_count(1)
    assert 'сломано' in slots.nth(0).get_attribute('aria-label') and 'red' in slots.nth(0).get_attribute('class').split()
    slots.nth(0).click()
    expect(tip).to_contain_text('Прочность: 0 / 80')
    expect(tip.locator('.az-mf-btn')).to_contain_text('Починить за')
    settle(pg)
    pg.screenshot(path=str(OUT / f'{name}-repair.png'))
    slots.nth(0).click()
    all_things = pg.locator('[data-repair-all]')
    expect(all_things).to_contain_text('Починить все вещи за')
    assert all(b[5] and b[4] >= 43.5 for b in pg.evaluate(BOX, '[data-repair-all]')), pg.evaluate(BOX, '[data-repair-all]')
    all_things.click()
    expect(pg.locator('.az-mf-empty')).to_contain_text('Все вещи целы')
    after = hero(pg)
    assert after['money'] == before['money'] - 900 and not after.get('wear'), (before['money'], after['money'], after.get('wear'))
    assert not errors, errors
    pg.context.close()
    print('ok', name)


try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        for case in (('phone', {'width': 390, 'height': 844}, True), ('pc', {'width': 1366, 'height': 768}, False)):
            run(b, *case)
        b.close()
finally:
    server.shutdown()
print('Merchant buyback browser check passed: bags of an old save, weapon comparison, all junk at once, twelve cells of buyback, repair.')
