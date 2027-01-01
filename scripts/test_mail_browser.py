"""The mail between the heroes of one player (owner 2026-12-26): the window on four screens, a letter from one hero to another with reloads in between,
the badge, all letters at once, a save that fails, two tabs, a new hero with an empty purse, a deleted hero, the way to the nearest mailbox.

The combined build, the one that is published (preview/combined.html), synthetic isolated saves. Screenshots in test-results/mail-browser/.
"""
import json
from pathlib import Path
from playwright.sync_api import expect, sync_playwright
from browser_test_page import game_clock, later, light_preview, serve, settle, shown

OUT = Path('test-results/mail-browser')
KEY = 'azeroth-arms-hero-v1'
AXE, SWORD, TROUSERS, POTION = '1455', '3192', '2954', '858'


server = serve(light_preview('combined.html'))
URL = f'http://127.0.0.1:{server.server_port}/combined.html?testspeed=256'
SAVE = """({key, heroes}) => { const base = {race: 'human', cls: 'warrior', level: 21, xpCurve: 2, party: ['me'], specs: {me: 'arms'}, talentsV: 2, items: {}, gear: {}, money: 0, q: {}, zone: 'elwynn', at: 'goldshire',
  explored: {ew_stormwind: 1, goldshire: 1}, intro: {elwynn: 1, westfall: 1, dunmorogh: 1}, starterKit: 1, starterMeals: 1, onboarding: false, tav: {st: 0, coll: {}}};
  const chars = heroes.map(o => { const h = Object.assign({}, base, o); h.hxp = {me: Battle.xpAt(h.level)}; return h; });
  localStorage.setItem(key, JSON.stringify({chars, cur: chars[0].id, sound: false, compAll: false, hardcoreTold: true})); }"""
BAG = {AXE: 1, SWORD: 1, TROUSERS: 1, POTION: 7, '2175': 1, '2589': 30, '159': 12}
ARIAN = {'id': 'a', 'name': 'Ариан', 'money': 28640, 'tav': {'st': 45, 'coll': {}}, 'items': BAG, 'gear': {'mainhand': int(SWORD)}, 'lastEntered': 2}
MIRA = {'id': 'm', 'name': 'Мира', 'cls': 'priest', 'specs': {'me': 'holy'}, 'level': 12, 'money': 50, 'lastEntered': 1}
LETTERS = [{'no': 1, 'from': 'Мира', 'money': 12345, 'stones': 0, 'id': 0, 'n': 0}, {'no': 2, 'from': 'Мира', 'money': 0, 'stones': 20, 'id': int(POTION), 'n': 5}, {'no': 3, 'from': 'Бронзобородый'[:12], 'money': 999999, 'stones': 150, 'id': int(AXE), 'n': 1}]


def enter(browser, viewport, *heroes):
    pg = game_clock(browser.new_context(viewport=viewport).new_page())
    pg.set_default_timeout(20000)
    pg.errors = []
    pg.on('pageerror', lambda e: pg.errors.append(str(e)))
    pg.route('https://**/*', lambda r: r.abort())
    pg.goto(URL, wait_until='domcontentloaded', timeout=90000)
    pg.wait_for_function('!!window.Battle')
    pg.evaluate(SAVE, {'key': KEY, 'heroes': heroes})
    again(pg)
    return pg


def again(pg, who=None):
    """A closed and opened game; who — the hero to enter with."""
    pg.reload(wait_until='domcontentloaded')
    pg.locator('#pa-enter').click()
    if who:
        pg.locator(f'#sel-chars [data-char="{who}"]').click()
    pg.locator('#sel-enter').click()
    shown(pg.locator('#az-services-toggle'))


def service(pg):
    pg.locator('#az-services-toggle').click()
    return pg.locator('#az-services-menu .az-svc-action', has_text='Почта')


def open_mail(pg):
    service(pg).click()
    pg.wait_for_selector('#mail[open]')


def tab(pg, key):
    pg.locator(f'[data-mail-tab="{key}"]').click()


def field(pg, key):
    return pg.locator(f'[data-mail-field="{key}"]')


def act(pg):
    return pg.locator('[data-mail-act]')


def chars(pg):
    return {h['name']: h for h in json.loads(pg.evaluate('k => localStorage.getItem(k)', KEY))['chars']}


def fits(pg, name):
    """Everything to touch is as large as a finger needs, inside the window, and no text is cut."""
    bad = settle(pg).evaluate("""() => { const d = document.querySelector('#mail'), w = d.getBoundingClientRect(), out = [];
      if (w.left < 0 || w.right > innerWidth || w.top < 0 || w.bottom > innerHeight) out.push(['window', w.left, w.top, w.right, w.bottom]);
      if (d.querySelector('.ui-title').getBoundingClientRect().top < 0 || d.querySelector('.ui-close').getBoundingClientRect().right > innerWidth) out.push(['title or cross']);
      for (const e of d.querySelectorAll('button, select, input')) { const b = e.getBoundingClientRect(); if (!b.width || e.closest('#bnav')) continue;
        if (b.width < 44 || b.height < 43.5 || b.left < w.left - 14 || b.right > w.right + 14) out.push([e.className || e.tagName, e.textContent.slice(0, 30), b.width, b.height, b.left, b.right]); }
      for (const e of d.querySelectorAll('button, .mail-text, .mail-foot, .mail-purse, .mail-line, .mail-body, .mail-form, .mail-bag, .mail-item > b')) if (e.getBoundingClientRect().width && e.scrollWidth > e.clientWidth + 1 && !e.matches('.ui-close') && !e.closest('#bnav')) out.push(['cut', e.className, e.textContent.slice(0, 40), e.scrollWidth, e.clientWidth]);
      const pen = document.createElement('canvas').getContext('2d');
      for (const e of d.querySelectorAll('select, input')) { const c = getComputedStyle(e); pen.font = c.font; if (e.offsetWidth) for (const t of e.options ? [...e.options].map(o => o.text) : [e.value]) if (pen.measureText(t).width > e.clientWidth - parseFloat(c.paddingLeft) - parseFloat(c.paddingRight) + 1) out.push(['cut', t]); }
      if (d.querySelector('.mail-body').clientHeight < 150) out.push(['too low', d.querySelector('.mail-body').clientHeight]);
      return out; }""")
    assert not bad, (name, bad)


def screens(browser):
    for name, w, h in (('phone', 390, 844), ('small', 320, 568), ('side', 844, 390), ('pc', 1366, 768)):
        pg = enter(browser, {'width': w, 'height': h}, {**ARIAN, 'mail': LETTERS}, MIRA)
        expect(pg.locator('#az-services-toggle .cnt')).to_have_text('3')
        expect(pg.locator('#az-services-toggle')).to_have_attribute('aria-label', 'Город, писем: 3')
        button = service(pg)
        expect(button.locator('.cnt')).to_have_text('3')
        assert button.evaluate("e => { const a = e.getBoundingClientRect(), b = e.querySelector('.cnt').getBoundingClientRect(); return b.top >= a.top - 4 && b.bottom <= a.bottom; }"), 'the badge is on its own line'
        later(pg, 300)
        assert pg.evaluate("() => { const b = document.querySelector('#az-services-menu').getBoundingClientRect(); return b.top >= 0 && b.bottom <= innerHeight; }"), name
        # six outlines (owner 2026-12-26) of one size and weight, one under another, each in the middle of its line, its name to the right
        icons = pg.evaluate("""() => [...document.querySelectorAll('#az-services-menu .az-svc-action')].map(b => { const i = b.querySelector('svg'), r = i.getBoundingClientRect(), w = b.getBoundingClientRect(), d = i.querySelector('path').getBoundingClientRect(), c = getComputedStyle(i);
          return { name: b.querySelector('strong').textContent, box: [r.width, r.height, r.left, c.strokeWidth, c.fill, c.stroke === getComputedStyle(b).color].map(String).join(), drawn: Math.max(d.width, d.height) / r.width,
            middle: Math.abs(r.top + r.height / 2 - w.top - w.height / 2) <= 1, right: b.querySelector('strong').getBoundingClientRect().left > r.right, img: !!b.querySelector('img') }; })""")
        assert len(icons) == 6 and len({i['box'] for i in icons}) == 1 and icons[0]['box'].endswith('1.5px,none,true'), (name, icons)
        assert all(i['middle'] and i['right'] and not i['img'] and .65 < i['drawn'] <= .9 for i in icons), (name, icons)
        pg.screenshot(path=str(OUT / f'{name}-town.png'))
        button.click()
        expect(pg.locator('.mail-letter')).to_have_count(3)
        assert pg.locator('.mail-cell').count() == 7, 'seven cells, as the Classic mailbox'
        fits(pg, name + ' in')
        later(pg, 150)
        pg.screenshot(path=str(OUT / f'{name}-in.png'))
        tab(pg, 'send')
        names = pg.locator('.mail-thing b').all_text_contents()
        assert len(names) == 5 and not any('Кюлоты' in n for n in names), names  # neither the worn sword nor the trousers bound when picked up
        pg.locator(f'[data-mail-item="{POTION}"]').click()
        expect(field(pg, 'n')).to_have_value('5')
        pg.locator('[data-mail-all="money"]').click()
        pg.locator('[data-mail-all="stones"]').click()
        assert [field(pg, k).input_value() for k in ('gold', 'silver', 'copper', 'stones')] == ['2', '86', '10', '45']
        expect(act(pg)).to_be_enabled()
        fits(pg, name + ' send')
        later(pg, 150)
        pg.screenshot(path=str(OUT / f'{name}-send.png'))
        pg.locator('[data-mail-close]').click()
        assert not pg.errors, pg.errors
        pg.context.close()
        print('ok screen', name)


def letter(browser):
    pg = enter(browser, {'width': 390, 'height': 844}, ARIAN, MIRA)
    assert not pg.locator('#az-services-toggle .cnt').count()
    open_mail(pg)
    expect(act(pg)).to_be_disabled()  # an empty letter
    pg.locator(f'[data-mail-item="{AXE}"]').click()
    field(pg, 'silver').fill('150')
    field(pg, 'stones').fill('46')
    expect(pg.locator('.mail-say')).to_have_text('Не хватает камней')
    expect(act(pg)).to_be_disabled()
    field(pg, 'stones').fill('4x0')
    expect(field(pg, 'stones')).to_have_value('40')
    act(pg).dblclick()
    expect(pg.locator('.mail-say')).to_have_text('Отправлено')
    h = chars(pg)
    assert (h['Ариан']['money'], h['Ариан']['tav']['st'], h['Ариан']['items'].get(AXE)) == (28640 - 15000 - 30, 5, None), h['Ариан']
    assert h['Мира']['mail'] == [{'no': 1, 'from': 'Ариан', 'money': 15000, 'stones': 40, 'id': int(AXE), 'n': 1}] and h['Мира']['money'] == 50, h['Мира']
    # a potion of the same reload, then the other hero
    pg.locator(f'[data-mail-item="{POTION}"]').click()
    field(pg, 'n').fill('2')
    act(pg).click()
    expect(pg.locator('.mail-say')).to_have_text('Отправлено')
    again(pg, 'm')
    h = chars(pg)
    assert len(h['Мира']['mail']) == 2 and h['Ариан']['money'] == 28640 - 15000 - 60 and h['Ариан']['items'][POTION] == 5
    expect(pg.locator('#az-services-toggle .cnt')).to_have_text('2')
    open_mail(pg)
    pg.locator('[data-mail-take="1"]').click()
    expect(pg.locator(f'#mail [data-loot="{AXE}"]')).to_be_visible()
    expect(pg.locator('#az-services-toggle .cnt')).to_have_text('1')
    h = chars(pg)['Мира']
    assert (h['money'], h['tav']['st'], h['items'][AXE], len(h['mail'])) == (15050, 40, 1, 1), h
    again(pg, 'm')
    open_mail(pg)
    pg.locator('[data-mail-take]').click()
    expect(pg.locator('.mail-letter')).to_have_count(0)
    assert not pg.locator('#az-services-toggle .cnt').count()
    again(pg, 'm')
    h = chars(pg)
    assert (h['Мира']['money'], h['Мира']['tav']['st'], h['Мира']['items'][POTION], h['Мира'].get('mail')) == (15050, 40, 2, None), h['Мира']
    assert h['Мира']['money'] + h['Ариан']['money'] == 28640 + 50 - 60
    assert not pg.errors, pg.errors
    pg.context.close()
    # all the letters with one tap
    pg = enter(browser, {'width': 390, 'height': 844}, {**ARIAN, 'mail': LETTERS}, MIRA)
    open_mail(pg)
    act(pg).dblclick()
    expect(pg.locator('.mail-letter')).to_have_count(0)
    expect(pg.locator('#mail [data-loot]')).to_have_count(2)
    pg.screenshot(path=str(OUT / 'taken.png'))
    h = chars(pg)['Ариан']
    assert (h['money'], h['tav']['st'], h['items'][POTION], h['items'][AXE]) == (28640 + 12345 + 999999, 45 + 170, 12, 2), h
    # the piece is put on right there and is the hero's own from now on
    pg.locator('#mail [data-loot-wear]').first.click()
    assert chars(pg)['Ариан']['bound'][AXE] == 1
    tab(pg, 'send')
    expect(pg.locator(f'[data-mail-item="{AXE}"]')).to_have_attribute('aria-label', 'Топор воителя клана Черной Горы')
    assert not pg.errors, pg.errors
    pg.context.close()
    print('ok letter')


def failures(browser):
    # the save does not work: said so, no second letter, a reload gives everything back
    pg = enter(browser, {'width': 390, 'height': 844}, ARIAN, MIRA)
    open_mail(pg)
    pg.evaluate("() => { Storage.prototype.setItem = () => { throw new Error('full'); }; }")
    for _ in range(2):
        field(pg, 'gold').fill('1')
        act(pg).click()
        expect(pg.locator('.mail-say')).to_have_text('Не сохранено')
    again(pg)
    h = chars(pg)
    assert h['Ариан']['money'] == 28640 and not h['Мира'].get('mail'), h
    # two tabs: the last one to save wins as a whole, the money is in one place only
    old = game_clock(pg.context.new_page())
    old.route('https://**/*', lambda r: r.abort())
    old.goto(URL, wait_until='domcontentloaded')
    old.locator('#pa-enter').click()
    old.locator('#sel-enter').click()
    shown(old.locator('#az-services-toggle'))
    open_mail(pg)
    field(pg, 'gold').fill('1')
    act(pg).click()
    expect(pg.locator('.mail-say')).to_have_text('Отправлено')
    assert len(chars(pg)['Мира']['mail']) == 1
    open_mail(old)
    field(old, 'copper').fill('70')
    act(old).click()
    expect(old.locator('.mail-say')).to_have_text('Отправлено')
    h = chars(pg)
    assert h['Ариан']['money'] == 28640 - 100 and [m['money'] for m in h['Мира']['mail']] == [70], h
    pg.context.close()
    # a broken field
    for mail in ('x', 7, {'a': 1}, [None, {'no': 1}, {'money': -5}, {'id': 1, 'n': 1}]):
        pg = enter(browser, {'width': 390, 'height': 844}, {**ARIAN, 'mail': mail}, MIRA)
        assert chars(pg)['Ариан']['money'] == 28640 and not pg.locator('#az-services-toggle .cnt').count(), mail
        assert not pg.errors, (mail, pg.errors)
        pg.context.close()
    print('ok failures')


def heroes(browser):
    # a new hero starts with nothing, the old one keeps all
    pg = enter(browser, {'width': 390, 'height': 844}, {**ARIAN, 'res': 4})
    open_mail(pg)
    expect(pg.locator('.mail-empty')).to_have_text('Письма ходят между вашими героями.Других героев пока нет')
    expect(act(pg)).to_be_hidden()
    pg.reload(wait_until='domcontentloaded')
    pg.locator('#pa-enter').click()
    pg.locator('#sel-new').click()
    pg.locator('#cr-go').click()
    pg.locator('#cr-go').click()
    pg.locator('#cr-name').fill('Новичок')
    pg.locator('#cr-go').click()
    shown(pg.locator('#select'))
    h = chars(pg)
    assert (h['Новичок']['money'], h['Новичок']['res'], h['Новичок']['tav']['st']) == (0, 0, 0), h['Новичок']
    assert (h['Ариан']['money'], h['Ариан']['res'], h['Ариан']['tav']['st']) == (28640, 4, 45), h['Ариан']
    pg.locator('#sel-enter').click()
    pg.wait_for_selector('#world:not([hidden])')
    later(pg, 500)
    assert not pg.errors, pg.errors
    pg.context.close()
    # a deleted hero: the window says what goes over, and so it does
    pg = enter(browser, {'width': 390, 'height': 844}, {**ARIAN, 'mail': LETTERS}, MIRA)
    pg.reload(wait_until='domcontentloaded')
    pg.locator('#pa-enter').click()
    pg.locator('#sel-del').click()
    expect(pg.locator('#del-t')).to_contain_text('Золото, ресурсы, камни призыва и письма перейдут персонажу «Мира»')
    pg.locator('#del-in').fill('УДАЛИТЬ')
    pg.locator('#del-yes').click()
    h = chars(pg)
    assert list(h) == ['Мира'] and h['Мира']['money'] == 28690 and h['Мира']['tav']['st'] == 45 and h['Мира']['mail'] == LETTERS, h
    pg.context.close()
    # no mailbox here: the door names the nearest one and leads there
    pg = enter(browser, {'width': 320, 'height': 568}, {**ARIAN, 'at': 'abbey'}, MIRA)
    button = service(pg)
    expect(button).to_contain_text('Златоземье')
    pg.evaluate('() => { Math.random = () => 0.99; }')  # no ambush on this road
    button.click()
    shown(pg.locator('#mail[open]').first)
    assert chars(pg)['Ариан']['at'] == 'goldshire'
    assert not pg.errors, pg.errors
    pg.context.close()
    print('ok heroes')


# What reaches the speakers: [loudest sample after the gain of the sound, length]; a hit that fell on the way is not here.
EARS = """() => { window.__ears = []; const to = new Map(), join = AudioNode.prototype.connect, play = AudioBufferSourceNode.prototype.start;
  AudioNode.prototype.connect = function (n) { if (this instanceof AudioBufferSourceNode) to.set(this, n); return join.apply(this, arguments); };
  AudioBufferSourceNode.prototype.start = function () { const g = to.get(this), d = this.buffer.getChannelData(0); let p = 0; for (const v of d) p = Math.max(p, Math.abs(v)); window.__ears.push([p * g.gain.value, +this.buffer.duration.toFixed(2)]); return play.apply(this, arguments); };
  const get = window.fetch, wait = window.setTimeout; window.fetch = (...a) => /\\.ogg/.test(String(a[0])) ? new Promise(ok => wait(ok, 600)).then(() => get(...a)) : get(...a); }"""


def sounds(browser):
    """Letters are heard (the owner from play 2027-01-01: «забирал письма, звуков так и нету»): on the real clock, with the sound on and a slow network, the very first letter too."""
    pg = browser.new_context(viewport={'width': 390, 'height': 844}).new_page()
    pg.set_default_timeout(60000)
    pg.route('https://**/*', lambda r: r.abort())
    pg.add_init_script('(' + EARS + ')()')
    pg.goto(URL, wait_until='domcontentloaded', timeout=90000)
    pg.wait_for_function('!!window.Battle')
    pg.evaluate(SAVE.replace('sound: false', 'sound: true'), {'key': KEY, 'heroes': [{**ARIAN, 'mail': [LETTERS[0], {**LETTERS[0], 'no': 2, 'money': 0, 'id': int(POTION), 'n': 2}]}, MIRA]})
    again(pg)
    open_mail(pg)
    coin, item = 0.64, 0.7
    for no, long in ((1, coin), (2, item)):
        pg.evaluate('() => { window.__ears = []; }')
        pg.locator(f'[data-mail-take="{no}"]').click()
        pg.wait_for_function('s => window.__ears.some(e => e[1] === s && e[0] > 0.5)', arg=long, timeout=15000)
    pg.context.close()
    print('ok sounds')


OUT.mkdir(parents=True, exist_ok=True)
try:
    with sync_playwright() as p:
        browser = p.chromium.launch()
        try:
            for part in (screens, letter, failures, heroes, sounds):
                part(browser)
        finally:
            browser.close()
finally:
    server.shutdown()
print('Mail passed: four screens, letters between heroes, the badge, all at once, a failed save, two tabs, broken saves, a new and a deleted hero, the way to a mailbox.')
