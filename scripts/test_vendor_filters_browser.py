"""The merchant's window (owner 2026-12-26): gear and provisions on their own tabs, the filters of the gear, the level and the «better than worn» mark
in the list, the name of the innkeeper by the zone.

The built game (preview/index.html), synthetic isolated saves, a phone and a computer. Opening the gear and every filter are timed with the processor
slowed down four times. Screenshots in test-results/vendor-filters-browser/.
"""
import functools
import http.server
import json
import re
import threading
from pathlib import Path
from playwright.sync_api import expect, sync_playwright
from browser_test_page import light_preview

OUT = Path('test-results/vendor-filters-browser')
KEY = 'azeroth-arms-hero-v1'
SLOW_MS = 1000  # the longest a tap may take on a processor four times slower


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=light_preview()))
threading.Thread(target=server.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{server.server_port}/index.html?testspeed=256'
ROWS = """() => [...document.querySelectorAll('.az-mf-item')].map(e => { const b = e.querySelector('.az-mf-slot'), l = e.querySelector('.az-mf-lvl'); return { name: e.querySelector('.az-mf-name').textContent, label: b.getAttribute('aria-label'),
  level: l ? +l.textContent.replace('ур. ', '') : 1, better: !!e.querySelector('.ui-cmp.up'), red: b.classList.contains('red') }; })"""
SAVE = """({key, o}) => { const h = Object.assign({id: 'filters', name: 'Проверка', race: 'human', cls: 'warrior', level: 19, xpCurve: 2, party: ['me'], specs: {me: 'arms'}, talentsV: 2, items: {}, gear: {}, money: 1000000, q: {},
  zone: 'elwynn', at: 'goldshire', intro: {elwynn: 1, westfall: 1, duskwood: 1, arathi: 1}, starterKit: 1, starterMeals: 1, onboarding: false, tav: {st: 3, coll: {}}}, o); h.hxp = {me: Battle.xpAt(h.level)};
  localStorage.setItem(key, JSON.stringify({chars: [h], cur: h.id, sound: false, compAll: false, hardcoreTold: true})); }"""
TIMED = """async (step) => { const start = performance.now();
  if (step === 'open') [...document.querySelectorAll('#az-services-menu button')].find(b => b.textContent.includes('Торговец')).click(); else document.querySelector('[data-vendor-filter="' + step + '"]').click();
  const code = performance.now() - start; await new Promise(r => requestAnimationFrame(() => setTimeout(r))); return [Math.round(code), Math.round(performance.now() - start)]; }"""


def enter(browser, viewport, **o):
    pg = browser.new_context(viewport=viewport).new_page()
    pg.set_default_timeout(20000)
    pg.errors = []
    pg.on('pageerror', lambda e: pg.errors.append(str(e)))
    pg.route('https://**/*', lambda r: r.abort())
    pg.goto(URL, wait_until='domcontentloaded', timeout=90000)
    pg.wait_for_function('!!window.Battle')
    pg.evaluate(SAVE, {'key': KEY, 'o': o})
    pg.reload(wait_until='domcontentloaded')
    pg.locator('#sel-enter').click()
    pg.locator('#az-services-toggle').click()
    return pg


def open_vendor(pg):
    pg.locator('#az-services-menu button', has_text='Торговец').first.click()
    pg.wait_for_selector('dialog.az-mf-dialog[open] .az-mf-tab')


def tab(pg, key):
    pg.locator('#vendor-tab-' + key).click()
    pg.wait_for_selector(f'#vendor-tab-{key}[aria-selected="true"]')


def pages(pg):
    """All rows of the tab, page after page."""
    rows = pg.evaluate(ROWS)
    while pg.locator('.az-mf-pbtn.next').is_enabled():
        pg.locator('.az-mf-pbtn.next').click()
        rows += pg.evaluate(ROWS)
    return rows


def flt(pg, key):
    return pg.locator(f'[data-vendor-filter="{key}"]')


def filters_fit(pg, size):
    """The filters are as large as a finger needs and stand between the pages and the money."""
    boxes = pg.evaluate("""() => { const f = document.querySelector('.az-mf').getBoundingClientRect(), k = f.width / 384; return [...document.querySelectorAll('.az-mf-filter > *')].map(e => { const b = e.getBoundingClientRect();
      return { left: (b.left - f.left) / k, right: (b.right - f.left) / k, top: (b.top - f.top) / k, bottom: (b.bottom - f.top) / k, width: b.width, high: b.height, cut: e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1 }; }); }""")
    assert len(boxes) == 3, boxes
    for a in boxes:
        assert a['left'] >= 20 and a['right'] <= 340 and a['top'] >= 372 and a['bottom'] <= 430 and a['width'] >= 44 and a['high'] >= 43.5 and not a['cut'], (size, a)
    assert all(a['right'] <= b['left'] for a, b in zip(boxes, boxes[1:])), (size, boxes)
    marks = pg.evaluate("""() => [...document.querySelectorAll('.az-mf-slot')].flatMap(s => { const b = s.getBoundingClientRect(); return [...s.querySelectorAll('.az-mf-lvl,.ui-cmp')].map(e => { const r = e.getBoundingClientRect(); return r.left >= b.left - .5 && r.right <= b.right + .5 && r.top >= b.top - .5 && r.bottom <= b.bottom + .5; }); })""")
    assert marks and all(marks), (size, 'the marks stay on the icon')


def gear(browser, name, viewport):
    pg = enter(browser, viewport, gear={'mainhand': 5194, 'chest': 1433}, items={'5194': 1, '1433': 1, '1819': 1, '804': 1})
    open_vendor(pg)
    expect(pg.locator('.az-mf-tab')).to_have_text(['Снаряжение', 'Провизия', 'Продажа', 'Выкуп'])
    assert not flt(pg, 'wear').is_checked() and not flt(pg, 'better').is_checked() and flt(pg, 'slot').input_value() == ''
    assert all(r['red'] == (r['level'] > 19) for r in pages(pg)), 'the whole shop at once, what is too early is red'
    pg.locator('.az-mf-filter label').first.click()
    pg.screenshot(path=str(OUT / f'{name}-gear.png'))
    for size in ({'width': 320, 'height': 640}, {'width': 412, 'height': 915}, {'width': 915, 'height': 412}, {'width': 1366, 'height': 768}, viewport):
        pg.set_viewport_size(size)
        pg.wait_for_timeout(400)  # the window takes its new scale; 50 ms was too short for a slow runner
        filters_fit(pg, size)
    first = pages(pg)
    assert first and all(r['level'] <= 19 and not r['red'] for r in first), 'only what the hero can wear'
    marks = [r['better'] for r in first]
    assert True in marks and False in marks and marks == sorted(marks, reverse=True), 'what is better than the worn comes first'
    assert all(('лучше надетого' in r['label']) == r['better'] and (r['level'] == 1 or f'требуется уровень {r["level"]}' in r['label']) for r in first), first
    assert not any('Камни призыва' in r['name'] or 'сыр' in r['name'] for r in first), 'no provisions among the gear'
    # better than worn: exactly the marked ones, back on the first page
    flt(pg, 'better').click()
    expect(pg.locator('.az-mf-ptext')).to_contain_text('Страница 1 ')
    assert pages(pg) == [r for r in first if r['better']]
    # a slot: two taps, the page starts over
    flt(pg, 'better').click()
    assert pages(pg) == first
    names = flt(pg, 'slot').locator('option').all_text_contents()
    assert names[0] == 'Все ячейки' and 'Грудь' in names and 'Правая рука' in names and 'Шея' not in names, names
    flt(pg, 'slot').select_option('chest')
    chest = pages(pg)
    assert chest and all(r in first for r in chest) and len(chest) < len(first), chest
    pg.locator('.az-mf-slot').first.click()
    expect(pg.locator('.az-mf-tip')).to_contain_text('Грудь')
    # one tap on a filter works with a tooltip open, and shows what the hero grows to
    pg.locator('.az-mf-filter label').first.click()
    expect(pg.locator('.az-mf-tip')).to_have_count(0)
    assert not flt(pg, 'wear').is_checked()
    more = pages(pg)
    assert [r for r in more if r['level'] <= 19] == chest and any(r['red'] and r['level'] > 19 for r in more), more
    flt(pg, 'better').click()
    assert all(r['better'] and not r['red'] for r in pages(pg)), 'what is too early is never better'
    # a purchase leaves the filters as they are
    flt(pg, 'better').click()
    flt(pg, 'wear').click()
    flt(pg, 'slot').select_option('legs')
    mark = pg.locator('.az-mf-item', has=pg.locator('.ui-cmp.up')).first
    mark.locator('.az-mf-slot').click()
    expect(pg.locator('.az-mf-tip')).to_contain_text('Лучше надетого')
    expect(pg.locator('.az-mf-tip')).to_contain_text(re.compile(r'Сейчас ячейка пуста:.*Броня \+\d'))
    pg.locator('.az-mf-tip .az-mf-btn').click()
    expect(pg.locator('.az-mf-status')).to_contain_text('Куплено: '); assert 'охран' not in pg.locator('.az-mf-status').inner_text(), 'nothing about saving when all is well (owner 2026-12-28)'
    assert flt(pg, 'slot').input_value() == 'legs' and flt(pg, 'wear').is_checked()
    # the hero's own things carry the same marks
    tab(pg, 'sale')
    assert any(r['better'] for r in pg.evaluate(ROWS)), 'the piece just bought is better than an empty slot'
    pg.screenshot(path=str(OUT / f'{name}-sale.png'))
    # an unsaved purchase: the warning and the retry stand in place of the filters
    tab(pg, 'equipment')
    pg.evaluate("() => { const set = Storage.prototype.setItem; window.__heal = () => { Storage.prototype.setItem = set; }; Storage.prototype.setItem = () => { throw new Error('full'); }; }")
    pg.locator('.az-mf-slot').first.click()
    pg.locator('.az-mf-tip .az-mf-btn').click()
    expect(pg.locator('.az-mf-hint')).to_contain_text('Есть несохранённая операция')
    assert pg.locator('.az-mf-filter').count() == 0
    pg.evaluate('() => window.__heal()')
    pg.locator('.az-mf-retry').click()
    expect(pg.locator('.az-mf-status')).to_contain_text('Прогресс сохранён')
    assert pg.locator('.az-mf-filter').count() == 1
    assert not pg.errors, pg.errors
    pg.context.close()


def provisions(browser, name, viewport):
    for zone, at, smith, seller in (('elwynn', 'goldshire', 'Корина Сталль', 'Трактирщик Фарли'), ('duskwood', 'dw_town', 'Гавин Гнутодрев', 'Трактирщица Трилана'), ('westfall', 'sentinel', 'Интендант Льюис', 'Трактирщица Хизер'), ('arathi', 'ar_refuge', 'Джаннос Неуступ', 'Нардж Ломтерез')):
        pg = enter(browser, viewport, zone=zone, at=at)
        open_vendor(pg)
        expect(pg.locator('.az-mf-title')).to_have_text(smith)
        tab(pg, 'food')
        expect(pg.locator('.az-mf-title')).to_have_text(seller)
        assert pg.locator('dialog.az-mf-dialog').get_attribute('aria-label') == seller
        assert pg.locator('.az-mf-title').evaluate('e => e.scrollWidth <= e.clientWidth + 1'), 'the name fits'
        rows = pg.evaluate(ROWS)
        assert [r['name'] for r in rows[-3:]] == ['Камень призыва', 'Камни призыва ×10', 'Камни призыва ×50'] and len(rows) == 7, rows
        assert rows[0]['level'] == 15 and not any(r['better'] or r['red'] for r in rows), rows
        assert pg.locator('.az-mf-filter').count() == 0, 'the filters are for gear'
        pg.screenshot(path=str(OUT / f'{name}-food-{zone}.png'))
        assert not pg.errors, pg.errors
        pg.context.close()
    # hurt and nothing to eat: the merchant opens on the provisions
    for items, first in (({}, 'food'), ({'422': 2}, 'equipment')):
        pg = enter(browser, viewport, items=items, vitals={'at': 9e12, 'who': {'me': {'hp': 0.2, 'mana': 1}}})
        open_vendor(pg)
        assert pg.locator(f'#vendor-tab-{first}').get_attribute('aria-selected') == 'true', (items, first)
        pg.context.close()


def speed(browser):
    for cls, spec, level in (('warrior', 'arms', 45), ('hunter', 'bm', 45), ('mage', 'frost', 45), ('paladin', 'ret', 60)):
        pg = enter(browser, {'width': 390, 'height': 844}, cls=cls, race='dwarf' if cls == 'hunter' else 'human', specs={'me': spec}, level=level)
        cdp = pg.context.new_cdp_session(pg)
        cdp.send('Emulation.setCPUThrottlingRate', {'rate': 4})
        times = {step: pg.evaluate(TIMED, step) for step in ('open', 'better', 'wear')}
        cdp.send('Emulation.setCPUThrottlingRate', {'rate': 1})
        print('speed ×4', cls, level, {k: f'{v[0]} ms, painted {v[1]} ms' for k, v in times.items()}, 'things:', len(pages(pg)))
        assert max(v[1] for v in times.values()) <= SLOW_MS, (cls, times)
        assert not pg.errors, pg.errors
        pg.context.close()


OUT.mkdir(parents=True, exist_ok=True)
try:
    with sync_playwright() as p:
        browser = p.chromium.launch()
        try:
            for case in (('phone', {'width': 390, 'height': 844}), ('desktop', {'width': 1366, 'height': 768})):
                gear(browser, *case)
                provisions(browser, *case)
                print('ok', case[0])
            speed(browser)
        finally:
            browser.close()
finally:
    server.shutdown()
print('Vendor filters passed: gear and provisions apart, wearable at once and better first, three filters, marks, the innkeeper by the zone, the speed.')
