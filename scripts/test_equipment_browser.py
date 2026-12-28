import functools
import http.server
import json
import os
import threading
import traceback
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
from browser_test_page import light_preview

OUT = Path('test-results/equipment-browser')
KEY = 'azeroth-arms-hero-v1'
ITEMS = {'1433': 2, '1427': 1, '2954': 1}
server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(http.server.SimpleHTTPRequestHandler, directory=light_preview()))
threading.Thread(target=server.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{server.server_port}/index.html?testspeed=256'  # заставка входа в мир и бои на тестовой скорости (script-06/230)


def run(browser, label, viewport):
    """SLOT-01 (owner 2026-12-11, «как в WoW»): CharacterFrame 1.12 with the ContainerFrame bag; tooltip with the action buttons."""
    out = OUT / label
    out.mkdir(parents=True, exist_ok=True)
    context = browser.new_context(viewport=viewport)
    page = context.new_page()
    context.tracing.start(screenshots=True, snapshots=True, sources=True)
    page.set_default_timeout(20000)
    expect.set_options(timeout=20000)
    errors = []
    status = 'failed'
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.route('https://**/*', lambda route: route.abort())
    page.route('**/favicon.ico', lambda route: route.fulfill(status=204, body=''))
    pc = viewport['width'] >= 1000 and viewport['height'] >= 600  # a computer shows the equipment on «Герой» itself, no window
    dialog = page.locator('#w-hero .az-hero-gear' if pc else 'dialog.az-full-gear[open]')
    bag = dialog.locator('.az-cb-slot')
    tip = dialog.locator('.az-cf-tip')

    def slot(key):
        return dialog.locator(f'.az-cf-slot[data-slot="{key}"]')

    def saved():
        value = page.evaluate('(key) => JSON.parse(localStorage.getItem(key))', KEY)
        return next(hero for hero in value['chars'] if hero['id'] == 'equipment-browser')

    def enter_and_open():
        page.locator('#sel-enter').click()
        page.locator('#bnav [data-tab="hero"]').click()
        show()

    def show():
        if not pc:
            page.locator('#w-hero').get_by_role('button', name='Экипировка', exact=True).click()
        expect(dialog).to_be_visible()

    def leave():
        if pc:
            page.locator('#bnav [data-tab="book"]').click()
            expect(dialog).to_be_hidden()
            page.locator('#bnav [data-tab="hero"]').click()
        else:
            dialog.get_by_role('button', name='Назад к герою', exact=True).click()
            expect(dialog).to_have_count(0)

    def frame_ok():
        expect(dialog.locator('.az-cf-slot:not(.off)')).to_have_count(17)
        expect(dialog.locator('.az-cf-slot.off')).to_have_count(0)  # shirt and tabard frames removed (owner 2026-12-11, D16)
        expect(dialog.locator('.az-cf-slot')).to_have_count(17)
        expect(bag).to_have_count(3)
        expect(slot('chest')).to_have_attribute('data-item-id', '1433')
        expect(tip).to_have_count(0)

    def geometry():
        page.evaluate('() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))')
        assert dialog.evaluate('(e) => e.scrollWidth <= e.clientWidth + 1'), 'no horizontal scroll'
        for button in dialog.locator('.az-cf-slot:not(.off), .az-cb-slot').all():
            button.scroll_into_view_if_needed()
            expect(button).to_be_in_viewport(ratio=0.99)  # scaled frame: sub-pixel edges
            box = button.bounding_box()
            assert box['width'] >= 18 and box['height'] >= 18, box
        cf = dialog.locator('.az-cf-wrap').bounding_box()
        assert cf['x'] >= -1 and cf['x'] + cf['width'] <= viewport['width'] + 1, cf
        assert dialog.evaluate('(e) => e.scrollHeight <= e.clientHeight + 1'), 'only the bag scrolls'
        assert dialog.evaluate('(e) => { const s = e.querySelector(".az-cb-scroll"), g = s.querySelector(".az-cb-grid"); return s.scrollHeight <= Math.max(s.clientHeight, g.offsetHeight) + 1; }'), 'the bag scrolls past its cells'
        expect(dialog.locator('.az-cb-count')).to_have_text('3 / 80')
        expect(dialog.locator('.az-cf-stats > div')).to_have_count(2)
        expect(dialog.locator('.az-cf-name')).to_have_count(0)  # owner 2026-12-24: icons at the slots, the rest in the tooltip

    try:
        page.goto(URL, wait_until='domcontentloaded', timeout=90000)
        page.wait_for_function('!!window.Battle')
        page.evaluate("""({key, items}) => {
            const hero={id:'equipment-browser',name:'Проверка сумки',race:'human',cls:'warrior',level:20,
                xpCurve:2,hxp:{me:Battle.xpAt(20)},party:['me'],specs:{me:'prot'},items,gear:{chest:1433},
                money:123,q:{},zone:'elwynn',at:'goldshire',intro:{elwynn:1},starterKit:1,starterMeals:1,onboarding:false,tav:{st:0,coll:{}}};
            localStorage.setItem(key,JSON.stringify({chars:[hero],cur:hero.id,hardcoreTold:true,sound:false,compAll:false}));
        }""", {'key': KEY, 'items': ITEMS})
        page.reload(wait_until='domcontentloaded')
        enter_and_open()
        frame_ok()
        baseline = saved()
        # PLAY-05: one return control (the frame close button), no «Закрыть»
        expect(dialog.get_by_role('button', name='Закрыть', exact=True)).to_have_count(0)
        expect(dialog.get_by_role('button', name='Назад к герою', exact=True)).to_have_count(0 if pc else 1)
        expect(dialog.locator('.az-cf-level')).to_contain_text('Уровень 20')
        geometry()
        page.screenshot(path=str(out / 'all-items.png'), full_page=False)
        # the quality is seen without opening the thing (owner 2026-12-28): a frame of the colour of its name, none on grey and white ones
        colors = {str(i['id']): i['color'].lower() for i in json.loads(Path('src/generated/quest-data.json').read_text(encoding='utf-8'))['items'].values()}
        seen = page.evaluate('''() => [...document.querySelectorAll('.az-cf-slot[data-item-id] img, .az-cb-slot[data-item-id] img')].filter(e => e.getClientRects().length).map(e => [e.closest('[data-item-id]').dataset.itemId, !!e.parentElement.querySelector('.ui-q'), (e.parentElement.querySelector('.ui-q') || {style: {getPropertyValue: () => ''}}).style.getPropertyValue('--q')])''')
        assert seen and all((q, c) == ((True, colors[i]) if colors[i] not in ('#ffffff', '#9d9d9d') else (False, '')) for i, q, c in seen), seen
        # an empty slot: its name and what fits from the bag
        slot('head').click()
        expect(tip).to_contain_text('Голова')
        expect(tip).to_contain_text('В сумке нет подходящих вещей')
        # a bag item: tooltip, the fitting slot glows, «Надеть» equips, «Снять» takes it off
        bag.filter(has=page.locator('xpath=self::*[@data-gear-slot="feet"]')).click()
        expect(slot('feet')).to_have_class(__import__('re').compile(r'\bfit\b'))
        expect(slot('legs')).not_to_have_class(__import__('re').compile(r'\bfit\b'))
        action = tip.locator('.az-equip-action')
        expect(action).to_have_count(1)
        expect(action).to_have_text('Надеть')
        page.screenshot(path=str(out / 'feet-tip.png'), full_page=False)
        action.click()
        page.wait_for_function('(key) => JSON.parse(localStorage.getItem(key)).chars[0].gear.feet === 1427', arg=KEY)
        expect(action).to_have_text('Снять')
        expect(slot('feet')).to_have_attribute('data-item-id', '1427')
        action.click()
        page.wait_for_function('(key) => !JSON.parse(localStorage.getItem(key)).chars[0].gear.feet', arg=KEY)
        # tapping outside closes the tooltip
        dialog.locator('.az-cf-level').click()
        expect(tip).to_have_count(0)
        # the look: a hero made before the choice of the gender turns over all ten; the choice is kept and changes nothing else
        figure = dialog.locator('.az-cf-model img')
        expect(dialog.locator('.az-look-n')).to_have_text('1 / 10')
        first = figure.get_attribute('src')
        dialog.get_by_role('button', name='Предыдущая внешность').click()
        expect(dialog.locator('.az-look-n')).to_have_text('10 / 10')
        assert saved()['look'] == 'female-5' and 'gender' not in saved() and figure.get_attribute('src') != first
        assert figure.evaluate('(e) => e.decode().then(() => e.naturalHeight)') > 200
        after = saved()
        assert after['items'] == baseline['items'] == ITEMS
        assert after.get('money', 0) == baseline.get('money', 0)
        assert after['gear'] == baseline['gear']
        leave()
        show()
        frame_ok()
        geometry()
        leave()
        page.reload(wait_until='domcontentloaded')
        enter_and_open()
        frame_ok()
        assert saved()['items'] == ITEMS
        assert saved()['gear'] == baseline['gear'] and saved()['look'] == 'female-5'
        assert not errors, errors
        status = 'passed'
    except Exception:
        (out / 'failure.txt').write_text(traceback.format_exc(), encoding='utf-8')
        raise
    finally:
        (out / 'result.json').write_text(json.dumps({'status': status, 'sourceCommit': os.environ.get('GITHUB_SHA'),
            'viewport': viewport, 'pageErrors': errors,
            'scope': 'Ordinary hero equipment UI in Chromium with seeded test saves and remote HTTPS blocked. Not reward-toast, dungeon-equipment, combined Arms/entry, production-save, real-device or live acceptance.'}, ensure_ascii=False, indent=2), encoding='utf-8')
        try:
            page.screenshot(path=str(out / 'final.png'), full_page=False)
        finally:
            try:
                context.tracing.stop(path=str(out / 'trace.zip'))
            finally:
                context.close()


def run_slots(browser):
    """SLOT-01: two rings, a third ring asks which to replace (buttons or a glowing slot); a level-20 warrior puts a one-hand weapon into the free off hand."""
    out = OUT / 'slots'
    out.mkdir(parents=True, exist_ok=True)
    context = browser.new_context(viewport={'width': 390, 'height': 844})
    page = context.new_page()
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.route('https://**/*', lambda route: route.abort())
    dialog = page.locator('dialog.az-full-gear[open]')
    tip = dialog.locator('.az-cf-tip')

    def gear():
        return page.evaluate('(key) => JSON.parse(localStorage.getItem(key)).chars[0].gear', KEY)

    def pick(name):
        dialog.locator(f'.az-cb-slot[aria-label^="{name}"]').click()

    try:
        page.goto(URL, wait_until='domcontentloaded', timeout=90000)
        page.wait_for_function('!!window.Battle')
        page.evaluate("""(key) => {
            const hero={id:'equipment-slots',name:'Проверка слотов',race:'human',cls:'warrior',level:20,
                xpCurve:2,hxp:{me:Battle.xpAt(20)},party:['me'],specs:{me:'arms'},items:{1319:1,2043:1,2917:1,2074:1,4840:1},gear:{mainhand:2074},
                money:0,q:{},zone:'elwynn',at:'goldshire',intro:{elwynn:1},starterKit:1,starterMeals:1,onboarding:false,tav:{st:0,coll:{}}};
            localStorage.setItem(key,JSON.stringify({chars:[hero],cur:hero.id,hardcoreTold:true,sound:false,compAll:false}));
        }""", KEY)
        page.reload(wait_until='domcontentloaded')
        page.locator('#sel-enter').click()
        page.locator('#bnav [data-tab="hero"]').click()
        page.locator('#w-hero').get_by_role('button', name='Экипировка', exact=True).click()
        expect(dialog).to_be_visible()
        expect(dialog.locator('.az-cf-slot[data-slot="mainhand"]')).to_have_attribute('data-item-id', '2074')
        for name, key, iid in [('Кольцо Железной воли', 'finger1', 1319), ('Кольцо Неприкаянных духов', 'finger2', 2043)]:
            pick(name)
            tip.get_by_role('button', name='Надеть', exact=True).click()
            page.wait_for_function('([key, slot, id]) => JSON.parse(localStorage.getItem(key)).chars[0].gear[slot] === id', arg=[KEY, key, iid])
            dialog.locator('.az-cf-level').click()
        pick('Кольцо Спокойствия')
        choices = tip.locator('.az-equip-action[data-gear-key]')
        expect(choices).to_have_count(2)
        expect(choices.nth(1)).to_contain_text('Кольцо Неприкаянных духов')
        expect(dialog.locator('.az-cf-slot.fit')).to_have_count(2)
        page.screenshot(path=str(out / 'ring-choice.png'), full_page=False)
        # as dragging in WoW: tap the glowing second finger slot
        dialog.locator('.az-cf-slot.fit[data-slot="finger2"]').click()
        page.wait_for_function('(key) => JSON.parse(localStorage.getItem(key)).chars[0].gear.finger2 === 2917', arg=KEY)
        assert gear()['finger1'] == 1319
        dialog.locator('.az-cf-level').click()
        pick('Длинный штык')
        tip.get_by_role('button', name='Надеть', exact=True).click()
        page.wait_for_function('(key) => JSON.parse(localStorage.getItem(key)).chars[0].gear.offhand === 4840', arg=KEY)
        assert gear()['mainhand'] == 2074
        dialog.locator('.az-cf-level').click()
        expect(dialog.locator('.az-cf-slot[data-slot="finger2"]')).to_have_attribute('aria-label', 'Палец 2: Кольцо Спокойствия')
        dialog.evaluate('(e) => { e.scrollTop = 0; }')
        page.screenshot(path=str(out / 'doll.png'), full_page=False)
        page.reload(wait_until='domcontentloaded')
        page.wait_for_function('!!window.Battle')
        assert gear() == {'mainhand': 2074, 'offhand': 4840, 'finger1': 1319, 'finger2': 2917}, gear()
        assert not errors, errors
    except Exception:
        (out / 'failure.txt').write_text(traceback.format_exc(), encoding='utf-8')
        page.screenshot(path=str(out / 'failure.png'), full_page=False)
        raise
    finally:
        context.close()


try:
    with sync_playwright() as p:
        browser = p.chromium.launch()
        try:
            for label, viewport in [('narrow', {'width': 270, 'height': 600}), ('mobile', {'width': 390, 'height': 844}), ('landscape', {'width': 750, 'height': 342}), ('desktop', {'width': 1280, 'height': 900})]:
                run(browser, label, viewport)
            run_slots(browser)
        finally:
            browser.close()
finally:
    server.shutdown()
    server.server_close()
