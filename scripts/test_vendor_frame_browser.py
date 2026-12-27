"""Окно торговца (MerchantFrame 1.12): тексты лежат внутри своих полей текстуры на разных экранах.

Владелец 2026-12-06: «деньги съехали вниз на рамку — проверь, чтобы такого не было». Координаты полей взяты из текстур
UI-Merchant-BotLeft/BotRight и UI-Merchant-LabelSlots (рамка 384×512): поле денег x 187–339, y 431–443; поле камней x 16–178,
y 428–444; плашка товара 108×50 от (x+42, y−2). Сохранения синтетические, внешние HTTPS-запросы заблокированы.
"""
import functools
import http.server
import json
import threading
import traceback
from pathlib import Path
from playwright.sync_api import sync_playwright
from browser_test_page import light_preview, settle

OUT = Path('test-results/vendor-frame-browser')
KEY = 'azeroth-arms-hero-v1'
server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(http.server.SimpleHTTPRequestHandler, directory=light_preview()))
threading.Thread(target=server.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{server.server_port}/index.html?testspeed=256'

# Вернуть прямоугольники видимых частей текста/картинок внутри элемента в координатах текстуры рамки (384×512).
PROBE = """(sel) => {
  const f = document.querySelector('.az-mf'), fb = f.getBoundingClientRect(), sc = fb.width / 384;
  return [...f.querySelectorAll(sel)].map(el => {
    const parts = [];
    const walk = n => { for (const c of n.childNodes) {
      if (c.nodeType === 3 && c.textContent.trim()) { const r = document.createRange(); r.selectNodeContents(c); parts.push(...r.getClientRects()); }
      else if (c.nodeType === 1 && c.tagName === 'IMG') parts.push(c.getBoundingClientRect());
      else if (c.nodeType === 1) walk(c); } };
    walk(el);
    const box = el.getBoundingClientRect();
    return { text: el.textContent.trim(), scroll: el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1,
      el: [(box.left - fb.left) / sc, (box.top - fb.top) / sc],
      parts: parts.map(r => [(r.left - fb.left) / sc, (r.top - fb.top) / sc, (r.right - fb.left) / sc, (r.bottom - fb.top) / sc]) };
  });
}"""


def inside(parts, x0, y0, x1, y1, what, tol=1.25):
    # Прямоугольник текста — строчный блок шрифта (у 11px ≈ 14px высоты), сами буквы ниже и выше него не выходят.
    assert parts, f'{what}: пусто'
    for l, t, r, b in parts:
        assert l >= x0 - tol and r <= x1 + tol and t >= y0 - tol and b <= y1 + tol, f'{what}: {round(l,1)},{round(t,1)}–{round(r,1)},{round(b,1)} вне {x0},{y0}–{x1},{y1}'


def sell_stack(page, out):
    """Владелец 2026-12-12: из стака продаётся сразу сколько нужно (по умолчанию весь стак), а не по одной штуке."""
    tip = page.locator('dialog.az-mf-dialog .az-mf-tip')
    page.locator('#vendor-tab-sale').click()
    slot = page.locator('.az-mf-item .az-mf-slot', has=page.locator('.az-mf-cnt', has_text='3')).first
    slot.click(); tip.wait_for(state='visible')
    assert tip.locator('.az-mf-qn').text_content() == '3 из 3', 'по умолчанию продаётся весь стак'
    assert 'Продать 3 шт.' in tip.locator('.az-mf-btn').text_content(), tip.locator('.az-mf-btn').text_content()
    tip.locator('.az-mf-qty button[aria-label="Меньше"]').click()
    assert tip.locator('.az-mf-qn').text_content() == '2 из 3'
    page.screenshot(path=str(out / 'sell-stack.png'))
    tip.locator('.az-mf-btn').click()
    assert page.locator('.az-mf-status').text_content().startswith('Продано:'), page.locator('.az-mf-status').text_content()
    left = page.evaluate("() => JSON.parse(localStorage.getItem('%s')).chars[0].items['1427']" % KEY)
    assert left == 1, 'продано 2 из 3, осталась 1: %s' % left


def tip_closes(page, out):
    """Владелец 2026-12-09: окошко товара закрывается после покупки и по тапу вне него (на рамке и на затемнении)."""
    tip = page.locator('dialog.az-mf-dialog .az-mf-tip')
    page.locator('#vendor-tab-food').click()
    assert page.locator('.az-mf-item .az-mf-cnt').first.is_visible(), 'еда — первой в «Провизии»'
    page.locator('#vendor-tab-equipment').click()
    slot = page.locator('.az-mf-item', has_text='Боевой топор').locator('.az-mf-slot')
    slot.click(); tip.wait_for(state='visible')
    assert tip.locator('.az-mf-btn').is_enabled(), 'покупка доступна'
    assert 'урона в секунду' in tip.text_content(), tip.text_content()
    page.screenshot(path=str(out / 'weapon-tip.png'))
    money = page.evaluate('() => document.querySelector(".az-mf-money").textContent')
    tip.locator('.az-mf-btn').click()
    assert tip.count() == 0, 'после покупки окошко товара закрыто'
    assert page.locator('.az-mf-status').text_content().startswith('Куплено:'), page.locator('.az-mf-status').text_content()
    assert page.evaluate('() => document.querySelector(".az-mf-money").textContent') != money, 'деньги списаны'
    # Тап по затемнению вокруг окна закрывает всё окно (общее правило игры для диалогов) — здесь проверяем тапы по самой рамке.
    for where in ('.az-mf-title', '.az-mf-left', '.az-mf-ptext'):
        page.locator('.az-mf-item .az-mf-slot').nth(1).click(); tip.wait_for(state='visible')
        page.locator(where).click()
        assert tip.count() == 0, f'тап вне окошка ({where}) закрывает его'
        assert page.locator('dialog.az-mf-dialog[open]').count() == 1, 'окно торговца остаётся открытым'
    page.locator('#vendor-tab-sale').click()
    # Окошко товара левой колонки стоит справа и не закрывает ячейку слева.
    page.locator('.az-mf-item .az-mf-slot').nth(0).click(); tip.wait_for(state='visible')
    page.locator('.az-mf-item .az-mf-slot').nth(0).click()
    assert tip.count() == 0, 'повторный тап по товару по-прежнему закрывает окошко'
    page.locator('.az-mf-item .az-mf-slot').nth(0).click(); tip.wait_for(state='visible')
    page.locator('.az-mf-item .az-mf-slot').nth(2).click()
    assert tip.count() == 1, 'тап по другому товару переключает окошко'
    page.screenshot(path=str(out / 'tip-switch.png'))


def run(browser, label, viewport, money, stones):
    out = OUT / label
    out.mkdir(parents=True, exist_ok=True)
    context = browser.new_context(viewport=viewport, device_scale_factor=1)
    page = context.new_page()
    page.set_default_timeout(20000)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.route('https://**/*', lambda route: route.abort())
    try:
        page.goto(URL, wait_until='domcontentloaded', timeout=90000)
        page.wait_for_function('!!window.Battle')
        page.evaluate("""({key, money, stones}) => {
            const hero={id:'vendor-frame',name:'Проверка рамки',race:'human',cls:'warrior',level:20,xpCurve:2,hxp:{me:Battle.xpAt(20)},
                party:['me'],specs:{me:'arms'},items:{'1433':1,'1427':3,'2074':1,'4840':1,'2043':1,'10399':1},gear:{chest:1433},money,q:{},zone:'elwynn',at:'goldshire',
                intro:{elwynn:1},starterKit:1,onboarding:false,tav:{st:stones,coll:{}}};
            localStorage.setItem(key,JSON.stringify({chars:[hero],cur:hero.id,hardcoreTold:true,sound:false,compAll:false}));
        }""", {'key': KEY, 'money': money, 'stones': stones})
        page.reload(wait_until='domcontentloaded')
        page.locator('#sel-enter').click()
        page.locator('#az-services-toggle').click()
        page.locator('#az-services-menu button', has_text='Торговец').first.click()
        page.wait_for_selector('dialog.az-mf-dialog[open] .az-mf-item')
        for tab in ('equipment', 'food', 'sale'):
            page.locator(f'#vendor-tab-{tab}').click()
            page.wait_for_selector(f'#vendor-tab-{tab}[aria-selected="true"]'); settle(page)
            box = page.locator('dialog.az-mf-dialog .az-mf-wrap').bounding_box()
            assert box['x'] >= -1 and box['y'] >= -1 and box['x'] + box['width'] <= viewport['width'] + 1 and box['y'] + box['height'] <= viewport['height'] + 1, (tab, box)
            money_el, = page.evaluate(PROBE, '.az-mf-money')
            inside(money_el['parts'], 187, 431, 339, 443, f'{label}/{tab} деньги «{money_el["text"]}»')
            assert not money_el['scroll'], 'деньги обрезаны'
            mid = sum((t + b) / 2 for _, t, _, b in money_el['parts']) / len(money_el['parts'])
            assert abs(mid - 437) <= 1.5, f'{label}/{tab} деньги не по центру поля: {round(mid, 1)} вместо 437'
            left, = page.evaluate(PROBE, '.az-mf-left')
            inside(left['parts'], 16, 428, 178, 444, f'{label}/{tab} камни')
            cells = page.evaluate("""() => { const f=document.querySelector('.az-mf'),fb=f.getBoundingClientRect(),sc=fb.width/384;
                return [...f.querySelectorAll('.az-mf-item')].map(i=>{const b=i.getBoundingClientRect();return [(b.left-fb.left)/sc,(b.top-fb.top)/sc];}); }""")
            names = page.evaluate(PROBE, '.az-mf-item .az-mf-name')
            prices = page.evaluate(PROBE, '.az-mf-item .az-mf-price')
            assert len(cells) == len(names) == len(prices) and cells, tab
            for (x, y), name, price in zip(cells, names, prices):
                inside(name['parts'], x + 42, y - 2, x + 150, y + 48, f'{label}/{tab} название «{name["text"]}»')
                inside(price['parts'], x + 42, y - 2, x + 150, y + 48, f'{label}/{tab} цена «{name["text"]}»')
                assert not price['scroll'], f'цена обрезана: {name["text"]}'
            for t in page.locator('.az-mf-tab').all():
                assert t.evaluate('e => e.scrollWidth <= e.clientWidth + 1'), 'текст вкладки не влезает'
            page.screenshot(path=str(out / f'{tab}.png'))
        if label in ('s23fe', 'desktop'):
            sell_stack(page, out)
            tip_closes(page, out)
        assert not errors, errors
    except Exception:
        (out / 'failure.txt').write_text(traceback.format_exc(), encoding='utf-8')
        page.screenshot(path=str(out / 'failure.png'))
        raise
    finally:
        context.close()


try:
    with sync_playwright() as p:
        browser = p.chromium.launch()
        try:
            cases = [('narrow', {'width': 320, 'height': 640}, 7, 0), ('s23fe', {'width': 412, 'height': 915}, 25000, 3),
                     ('mobile-rich', {'width': 390, 'height': 844}, 1234567, 999), ('landscape', {'width': 915, 'height': 412}, 98765, 12),
                     ('desktop', {'width': 1280, 'height': 900}, 9999999, 50)]
            for case in cases:
                run(browser, *case)
                print('ok', case[0])
        finally:
            browser.close()
finally:
    server.shutdown()
