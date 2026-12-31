"""The auction (plan 2.6, LOOT-02, owner 2026-12-26): the window on four screens, a bid, being outbid, a buyout, the hero's own sale, a reload in the
middle, the clock of a closed game, a broken save, the filters, the speed.

The combined build, the one that is published (preview/combined.html), synthetic isolated saves; the time of the page is set and moved by the test (Date.now). Screenshots in test-results/auction-browser/.
"""
import json
from pathlib import Path
from playwright.sync_api import expect, sync_playwright
from browser_test_page import game_clock, later, light_preview, serve, settle, shown

OUT = Path('test-results/auction-browser')
KEY = 'azeroth-arms-hero-v1'
SLOW_MS = 1000  # the longest a tap may take on a processor four times slower
YARD_MS = 420  # the known work (YARD) on a free machine, four times slower too; on a busy one the limit grows with it
HOUR = 3600000


server = serve(light_preview('combined.html'))
URL = f'http://127.0.0.1:{server.server_port}/combined.html?testspeed=256'
# always the same moment, a minute after a tick of the auction: the rivals of a save with a seed do the same in every run
CLOCK = "(() => { Date.now = () => 1800000060000 + Math.round(performance.now()) + (+localStorage.testShift || 0); })()"
SAVE = """({key, o}) => { const h = Object.assign({id: 'bidder', name: 'Проверка', race: 'human', cls: 'warrior', level: 21, xpCurve: 2, party: ['me'], specs: {me: 'arms'}, talentsV: 2, items: {}, gear: {}, money: 28640, q: {},
  zone: 'elwynn', at: 'ew_stormwind', explored: {ew_stormwind: 1, goldshire: 1}, intro: {elwynn: 1, westfall: 1, dunmorogh: 1}, starterKit: 1, starterMeals: 1, onboarding: false, tav: {st: 3, coll: {}}}, o); h.hxp = {me: Battle.xpAt(h.level)};
  localStorage.setItem(key, JSON.stringify({chars: [h], cur: h.id, sound: false, compAll: false, hardcoreTold: true})); }"""
# lots by hand: a cheap axe nobody bids on for long, one that is nearly over; end — ticks of five minutes from now
LOTS = """(rows) => { const tick = Math.floor(Date.now() / Battle.auction.STEP); return {seed: 5, tick, no: 50, sales: [], log: [], lots: rows.map(r => Object.assign({n: 1, bid: 0, who: 0}, r, {end: tick + r.end}))}; }"""


def enter(browser, viewport, lots=None, real_time=False, **o):
    pg = browser.new_context(viewport=viewport).new_page()
    if not real_time:  # the speed of the machine itself is measured on the real clock
        game_clock(pg)
    pg.set_default_timeout(20000)
    pg.errors = []
    pg.on('pageerror', lambda e: pg.errors.append(str(e)))
    pg.route('https://**/*', lambda r: r.abort())
    pg.add_init_script(CLOCK)
    # the check every half a minute, called by hand
    pg.add_init_script("(() => { const set = window.setInterval; window.setInterval = (f, ms, ...a) => { if (ms === 30000 && String(f).includes('auctionSettle')) window.__auctionTimer = f; return set(f, ms, ...a); }; })()")
    pg.goto(URL, wait_until='domcontentloaded', timeout=90000)
    pg.wait_for_function('!!window.Battle')
    if lots:
        o['auction'] = pg.evaluate(LOTS, lots)
    pg.evaluate(SAVE, {'key': KEY, 'o': o})
    again(pg)
    return pg


def post(pg):
    """What lies in the letters of the auction: the money, the items, the letters themselves."""
    box = [l for l in hero(pg).get('mail') or [] if l.get('kind')]
    assert all(l['from'] == 'Аукцион' and l['lot'] for l in box), box
    return sum(l['money'] for l in box), {str(l['id']): sum(x['n'] for x in box if x['id'] == l['id']) for l in box if l['n']}, box


def take_all(pg):
    """The mailbox of the city: every letter is taken."""
    pg.locator('#az-services-toggle').click()
    pg.locator('#az-services-menu .az-svc-action', has_text='Почта').click()
    shown(pg.locator('#mail[open]'))
    pg.locator('[data-mail-act="in"]').click() if len(hero(pg)['mail']) > 1 else pg.locator('[data-mail-take]').click()
    pg.locator('[data-mail-close]').click()


def again(pg, shift=0):
    """A closed and opened game, shift ms later (or earlier)."""
    pg.evaluate('ms => { localStorage.testShift = (+localStorage.testShift || 0) + ms; }', shift)
    pg.reload(wait_until='domcontentloaded')
    pg.locator('#pa-enter').click()
    pg.locator('#sel-enter').click()
    shown(pg.locator('#az-services-toggle'))


def service(pg):
    pg.locator('#az-services-toggle').click()
    return pg.locator('#az-services-menu .az-svc-action', has_text='Аукцион')


def ready(pg):
    """The arrows of the list are counted between frames, after the window is drawn."""
    pg.wait_for_selector('#auction .auction-list[aria-busy="false"]')


def open_auction(pg):
    service(pg).click()
    pg.wait_for_selector('#auction[open] .auction-row, #auction[open] .auction-empty')
    ready(pg)


def tab(pg, key):
    pg.locator(f'[data-auction-tab="{key}"]').click()


def hero(pg):
    return json.loads(pg.evaluate('k => localStorage.getItem(k)', KEY))['chars'][0]


def flt(pg, key):
    return pg.locator(f'[data-auction-filter="{key}"]')


def fits(pg, name):
    """Everything to touch is as large as a finger needs, inside the window, and no text is cut."""
    pg.add_style_tag(content='.auction-row { content-visibility: visible !important; }')  # rows out of sight are not laid out until scrolled to: measure all of them
    bad = settle(pg).evaluate("""() => { const d = document.querySelector('#auction'), w = d.getBoundingClientRect(), list = d.querySelector('.auction-list'), out = [];
      if (w.left < 0 || w.right > innerWidth || w.top < 0 || w.bottom > innerHeight) out.push(['window', w.left, w.top, w.right, w.bottom]);
      if (d.querySelector('.ui-title').getBoundingClientRect().top < 0 || d.querySelector('.ui-close').getBoundingClientRect().right > innerWidth) out.push(['title or cross']);
      for (const e of d.querySelectorAll('button, select, .auction-filter label')) { const b = e.getBoundingClientRect(); if (!b.width || e.closest('#bnav')) continue;
        if (b.width < 44 || b.height < 43.5 || b.left < w.left - 14 || b.right > w.right + 14) out.push([e.className || e.tagName, e.textContent.slice(0, 30), b.width, b.height, b.left, b.right]); }
      for (const e of d.querySelectorAll('button, .auction-name, .auction-price, .auction-foot, .auction-filter label, .auction-info')) if (e.getBoundingClientRect().width && e.scrollWidth > e.clientWidth + 1 && !e.matches('.ui-close') && !e.closest('#bnav')) out.push(['cut', e.className, e.textContent.slice(0, 40), e.scrollWidth, e.clientWidth]);
      for (const r of d.querySelectorAll('.auction-row')) { const n = r.querySelector('.auction-name').getBoundingClientRect(), p = r.querySelector('.auction-price').getBoundingClientRect(), b = r.getBoundingClientRect(); if (n.top < b.top + 3 || n.bottom > b.bottom - 3) out.push(['name out of the row', r.textContent]); if (n.right > p.left + 1 || n.width < 60) out.push(['name under the price', r.textContent]); }
      const pen = document.createElement('canvas').getContext('2d');
      for (const e of d.querySelectorAll('select')) { const c = getComputedStyle(e); pen.font = c.font; if (e.offsetWidth) for (const o of e.options) if (pen.measureText(o.text).width > e.clientWidth - parseFloat(c.paddingLeft) - parseFloat(c.paddingRight) + 1) out.push(['cut', o.text]); }
      if (list.clientHeight < 150) out.push(['the list is too low', list.clientHeight]);
      return out; }""")
    assert not bad, (name, bad)


def screens(browser):
    bag = {'1455': 1, '3192': 1, '2175': 1, '858': 7}
    for name, w, h in (('phone', 390, 844), ('small', 320, 568), ('side', 844, 390), ('pc', 1366, 768)):
        pg = enter(browser, {'width': w, 'height': h}, items=bag, gear={'mainhand': 3192})
        open_auction(pg)
        rows = pg.locator('.auction-row')
        assert 148 <= rows.count() <= 156, rows.count()
        assert pg.evaluate("() => [...document.querySelectorAll('.auction-row')].every(r => !r.querySelector('.auction-lvl.r') || r.querySelector('.ui-slot').classList.contains('red'))"), 'what the hero cannot use is red'
        fits(pg, name)
        later(pg, 150)
        pg.screenshot(path=str(OUT / f'{name}-lots.png'))
        rows.nth(1).click()
        expect(pg.locator('.auction-info')).to_have_count(1)
        assert pg.locator('.auction-info').evaluate("e => { const b = e.getBoundingClientRect(), l = e.parentElement.getBoundingClientRect(); return b.top >= l.top - 1 || b.height > l.height; }"), name
        fits(pg, name + ' lot')
        later(pg, 150)
        pg.screenshot(path=str(OUT / f'{name}-lot.png'))
        prices = pg.evaluate("() => [...document.querySelectorAll('.auction-row')].map(r => r.getAttribute('aria-label'))")
        assert all('ставка' in p and 'выкуп' in p for p in prices), prices
        tab(pg, 'sell')
        names = pg.locator('.auction-row .auction-name b').all_text_contents()
        assert 'Топор воителя клана Черной Горы' in names and len(names) == 3, names  # the worn sword is not offered
        pg.locator('.auction-row').first.click()
        fits(pg, name + ' sell')
        later(pg, 150)
        pg.screenshot(path=str(OUT / f'{name}-sell.png'))
        pg.locator('[data-auction-close]').click()
        assert not settle(pg).locator('#auction').is_visible()
        assert not pg.errors, pg.errors
        pg.context.close()
        print('ok screen', name)


AXE = {'no': 1, 'id': 1455, 'first': 8800, 'buy': 14700, 'end': 30}


def trade(browser):
    pg = enter(browser, {'width': 390, 'height': 844}, lots=[AXE, {'no': 2, 'id': 1482, 'first': 9000, 'buy': 15000, 'end': 100, 'bid': 9000, 'who': 1}], items={'2175': 1, '858': 7})
    open_auction(pg)
    row = lambda no: pg.locator(f'[data-auction-row="lot:{no}"]')
    row(1).click()
    pg.locator('[data-auction-act="bid"]').click()
    expect(row(1)).to_contain_text('Ваша ставка')
    expect(pg.locator('[data-auction-act="bid"]')).to_be_disabled()
    expect(pg.locator('[data-auction-tab="bids"]')).to_have_text('Ставки · 1')
    h = hero(pg)
    assert h['money'] == 28640 - 8800 and h['auction']['lots'][0]['who'] == 2, h['money']
    # a reload right after the bid: the same bid, the same money
    again(pg)
    h = hero(pg)
    assert h['money'] == 28640 - 8800 and sum(l['who'] == 2 for l in h['auction']['lots']) == 1
    # a bid over a rival's: five per cent more
    open_auction(pg)
    row(2).click()
    assert pg.locator('[data-auction-act="bid"]').get_attribute('data-sum') == '9450'
    # a buyout: the item at once, the own bid is a part of the price; the piece is put on right there
    row(1).click()
    assert pg.locator('[data-auction-act="buy"]').get_attribute('data-sum') == str(14700 - 8800)
    pg.locator('[data-auction-act="buy"]').click()
    expect(pg.locator('.auction-say')).to_have_text('Куплено')
    h = hero(pg)
    assert h['money'] == 28640 - 14700 and h['items']['1455'] == 1 and not any(l['id'] == 1455 for l in h['auction']['lots']), h
    pg.screenshot(path=str(OUT / 'bought.png'))
    pg.locator('#auction [data-loot-wear]').click()
    expect(pg.locator('#auction [data-loot="1455"]')).to_contain_text('Надето')
    assert hero(pg)['gear']['mainhand'] == 1455
    # worn once — the hero's own for good, in the bag and after a reload too
    assert hero(pg)['bound']['1455'] == 1
    pg.locator('[data-auction-close]').click()
    pg.evaluate("k => { const d = JSON.parse(localStorage.getItem(k)); d.chars[0].gear = {}; localStorage.setItem(k, JSON.stringify(d)); }", KEY)
    again(pg)
    assert hero(pg)['items']['1455'] == 1 and not hero(pg)['gear'].get('mainhand'), hero(pg)['gear']
    open_auction(pg)
    # a stack goes by fives; the bag loses the item at once, the purse the deposit
    tab(pg, 'sell')
    assert pg.locator('[data-auction-row="bag:1455"]').count() == 0
    pg.locator('[data-auction-row="bag:858"]').click()
    pay = int(pg.locator('[data-auction-act="sell"]').get_attribute('data-sum'))
    expect(pg.locator('.auction-info')).to_contain_text('Залог')
    purse = hero(pg)['money']
    pg.locator('[data-auction-ask="2"]').click()
    assert int(pg.locator('[data-auction-act="sell"]').get_attribute('data-sum')) > pay
    pg.locator('[data-auction-ask="0"]').click()
    assert int(pg.locator('[data-auction-act="sell"]').get_attribute('data-sum')) < pay
    pg.locator('[data-auction-ask="1"]').click()
    expect(pg.locator('[data-auction-ask="1"]')).to_have_attribute('aria-pressed', 'true')
    pg.locator('[data-auction-act="sell"]').click()
    expect(pg.locator('[data-auction-tab="sell"]')).to_have_text('Продать · 1')
    h = hero(pg)
    assert h['items']['858'] == 2 and h['auction']['sales'][0]['n'] == 5 and h['auction']['sales'][0]['pay'] == pay, h['auction']['sales']
    dep = h['auction']['sales'][0]['dep']
    assert dep > 0 and h['money'] == purse - dep, (dep, purse, h['money'])
    again(pg)
    assert hero(pg)['items']['858'] == 2 and len(hero(pg)['auction']['sales']) == 1
    # taken back
    open_auction(pg)
    tab(pg, 'sell')
    pg.locator('[data-auction-row^="sale:"]').click()
    pg.locator('[data-auction-act="withdraw"]').click()
    h = hero(pg)
    assert h['items']['858'] == 7 and not h['auction']['sales']
    # the closed game: a day later the sale is over, bought or given back, and the hero hears of it at the door
    pg.locator('[data-auction-row="bag:858"]').click()
    pg.locator('[data-auction-act="sell"]').click()
    money = hero(pg)['money']
    again(pg, 24 * HOUR)
    expect(pg.locator('#gtoast')).to_contain_text('родано')
    later(pg, 500)
    pg.screenshot(path=str(OUT / 'news.png'))
    h = hero(pg)
    sold = h['auction']['log'][0]['kind'] == 'sold'
    sums, things, box = post(pg)  # in the mail, not in the purse and the bag
    assert not h['auction']['sales'] and (h['items']['858'], h['money']) == (2, money) and len(box) == 1 and (sums, things) == ((pay + dep, {}) if sold else (0, {'858': 5})), h
    # the same moment again: no second letter
    again(pg)
    assert post(pg)[2] == box
    take_all(pg)
    h = hero(pg)
    assert not h.get('mail') and (h['items']['858'], h['money']) == ((2, money + pay + dep) if sold else (7, money)), h
    # the clock turned back: no gifts, the auction goes on
    again(pg, -72 * HOUR)
    assert (hero(pg)['items']['858'], hero(pg)['money'], hero(pg).get('mail')) == (h['items']['858'], h['money'], None)
    open_auction(pg)
    flt(pg, 'wear').uncheck()
    assert 148 <= pg.locator('.auction-row').count() <= 156
    assert not pg.errors, pg.errors
    pg.context.close()
    print('ok trade')


def outbid(browser):
    # rivals outbid some of the eight bids in an hour; every bid lost comes back whole
    pg = enter(browser, {'width': 390, 'height': 844}, lots=[dict(AXE, no=n, end=140) for n in range(1, 9)], money=200000)
    open_auction(pg)
    for n in range(1, 9):
        pg.locator(f'[data-auction-row="lot:{n}"]').click()
        pg.locator('[data-auction-act="bid"]').click()
    assert hero(pg)['money'] == 200000 - 8 * 8800
    again(pg, 1 * HOUR)
    expect(pg.locator('#gtoast')).to_contain_text('Перебили')
    later(pg, 500)
    pg.screenshot(path=str(OUT / 'outbid.png'))
    h = hero(pg)
    mine = [l for l in h['auction']['lots'] if l['who'] == 2]
    assert 0 < len(mine) < 8 and h['money'] == 200000 - 8 * 8800, (len(mine), h['money'])
    sums, things, box = post(pg)  # a letter for every lost bid, with the whole bid in it
    assert len(box) == 8 - len(mine) and all((l['kind'], l['money'], l['lot'], l['n']) == ('outbid', 8800, 1455, 0) for l in box), box
    expect(pg.locator('#gtoast')).to_contain_text('Письма на почте' if len(box) > 1 else 'Письмо на почте')
    expect(pg.locator('#az-services-toggle .cnt')).to_have_text(str(len(box)))
    open_auction(pg)
    tab(pg, 'bids')
    expect(pg.locator('.auction-list')).to_contain_text('Перебили')
    pg.screenshot(path=str(OUT / 'bids.png'))
    again(pg, 4 * HOUR)
    sums, things, box = post(pg)
    won = things.get('1455', 0)
    assert won <= len(mine) and len(box) == 8 and sums == 8800 * (8 - won) and hero(pg)['money'] == 200000 - 8 * 8800, (won, sums)
    pg.locator('#az-services-toggle').click()
    pg.locator('#az-services-menu .az-svc-action', has_text='Почта').click()
    expect(pg.locator('.mail-letter', has_text='Ваша ставка перебита')).to_have_count(8 - won)
    expect(pg.locator('.mail-letter', has_text='Вы выиграли торги')).to_have_count(won)
    later(pg, 300)
    pg.screenshot(path=str(OUT / 'letters.png'))
    pg.locator('[data-mail-close]').click()
    take_all(pg)
    h = hero(pg)
    assert h['items'].get('1455', 0) == won and h['money'] == 200000 - 8800 * won and not h.get('mail'), (won, h['money'])
    # the price on the button is the price paid: a rival came while the window stood open
    open_auction(pg)
    pg.locator('.auction-row').first.click()
    act = pg.locator('[data-auction-act="buy"]')
    money, count = hero(pg)['money'], sum(hero(pg)['items'].values())
    pg.evaluate("() => { localStorage.testShift = +localStorage.testShift + 13 * 3600000; }")
    act.click()
    h = hero(pg)
    assert h['money'] == money and sum(h['items'].values()) == count, 'a lot that is gone is not paid for'
    expect(pg.locator('.auction-say')).to_have_text('Лот ушёл')
    assert not pg.errors, pg.errors
    pg.context.close()
    print('ok outbid: left', len(mine), 'of 8, won', won)


def filters(browser):
    pg = enter(browser, {'width': 1366, 'height': 768}, items={'3192': 1}, gear={'mainhand': 3192})
    open_auction(pg)
    labels = lambda: pg.evaluate("() => [...document.querySelectorAll('.auction-row')].map(r => ({ label: r.getAttribute('aria-label'), up: !!r.querySelector('.ui-cmp.up'), early: !!r.querySelector('.auction-lvl.r') }))")
    assert not flt(pg, 'wear').is_checked()
    flt(pg, 'wear').check()
    ready(pg)
    can = labels()
    assert can and not any(r['early'] for r in can), can
    flt(pg, 'better').check()
    ready(pg)
    assert labels() == [r for r in can if r['up']]
    flt(pg, 'better').uncheck()
    flt(pg, 'wear').uncheck()
    every = labels()
    assert len(every) > len(can) and any(r['early'] for r in every)
    parts = {}
    for kind in ('weapon', 'armor', 'use'):
        flt(pg, 'kind').select_option(kind)
        parts[kind] = len(labels())
    assert sum(parts.values()) == len(every), (parts, len(every))
    flt(pg, 'kind').select_option('')
    price = "() => [...document.querySelectorAll('.auction-row')].map(r => +r.dataset.auctionRow.split(':')[1])"
    cheap = pg.evaluate(price)
    buys = {l['no']: l['buy'] for l in hero(pg)['auction']['lots']}
    assert [buys[n] for n in cheap] == sorted(buys.values())
    flt(pg, 'sort').select_option('dear')
    assert [buys[n] for n in pg.evaluate(price)] == sorted(buys.values(), reverse=True)
    assert not pg.errors, pg.errors
    pg.context.close()
    # out of the capitals the door names the nearest one and leads there by the usual road; the window opens at the gates
    pg = enter(browser, {'width': 320, 'height': 568}, at='goldshire')
    button = service(pg)
    expect(button).to_be_enabled()
    expect(button).to_contain_text('Штормград')
    assert button.evaluate('e => e.scrollWidth <= e.clientWidth + 1')
    pg.screenshot(path=str(OUT / 'town.png'))
    assert 'auction' not in hero(pg), 'an old save gets the auction when the hero comes to it'
    pg.evaluate('() => { Math.random = () => 0.99; }')  # no ambush on this road
    button.click()
    shown(pg.locator('#auction[open] .auction-row').first)
    assert hero(pg)['at'] == 'ew_stormwind', hero(pg)['at']
    assert not pg.errors, pg.errors
    pg.context.close()
    # another window is open: the sales wait for it to close, then the letters and the news come together
    sales = [{'no': 100 + k, 'id': 1455, 'n': 1, 'pay': 500, 'dep': 10, 'ask': 0, 'end': 0} for k in range(12)]
    pg = enter(browser, {'width': 390, 'height': 844}, lots=[AXE])
    pg.evaluate("([key, sales]) => { const d = JSON.parse(localStorage.getItem(key)), a = d.chars[0].auction; a.sales = sales.map(s => Object.assign(s, { end: a.tick + 96 })); localStorage.setItem(key, JSON.stringify(d)); }", [KEY, sales])
    again(pg)
    money, old = hero(pg)['money'], hero(pg)['auction']['tick']
    pg.locator('#az-services-toggle').click()
    pg.evaluate("ms => { const now = Date.now; Date.now = () => now() + ms; }", 3 * HOUR)
    pg.evaluate('() => window.__auctionTimer()')
    assert (hero(pg)['money'], hero(pg)['auction']['tick']) == (money, old), 'nothing moves under an open window'
    pg.evaluate("() => document.getElementById('az-services-menu').close()")
    pg.evaluate('() => window.__auctionTimer()')
    expect(pg.locator('#gtoast')).to_contain_text('Ещё 9')
    news = hero(pg)
    sums, things, box = post(pg)
    sold = sums // 510
    assert news['auction']['tick'] > old and news['money'] == money and sums == sold * 510 and sold + things.get('1455', 0) == 12 == len(box), (money, news['money'], box)
    assert sold > 3, sold
    expect(pg.locator('#gtoast')).to_contain_text('Продано на')
    later(pg, 600)
    pg.screenshot(path=str(OUT / 'many.png'))
    assert not pg.errors, pg.errors
    pg.context.close()
    pg = enter(browser, {'width': 390, 'height': 844}, at='dun_ironforge', zone='dunmorogh')
    open_auction(pg)
    expect(pg.locator('#auction')).to_have_attribute('aria-label', 'Аукцион: Аукционер Щитос')
    pg.context.close()
    print('ok filters', parts)


def broken(browser):
    for auction in ('x', 7, [], {'seed': 1}, {'seed': 1, 'tick': 1e300}, {'seed': 3, 'tick': 5, 'lots': [None, {'no': 1}, {'no': 'x', 'id': 1455, 'n': 1}], 'sales': {'a': 1}, 'log': 'z'}):
        pg = enter(browser, {'width': 390, 'height': 844}, auction=auction, items={'1455': 1})
        h = hero(pg)
        assert h['money'] == 28640 and h['items'] == {'1455': 1}, (auction, h['money'], h['items'])
        open_auction(pg)
        flt(pg, 'wear').uncheck()
        assert 148 <= pg.locator('.auction-row').count() <= 156, auction
        assert not pg.errors, (auction, pg.errors)
        pg.context.close()
    # nothing can be saved: the window says so and takes no second action
    pg = enter(browser, {'width': 390, 'height': 844}, lots=[AXE], items={'2175': 1})
    open_auction(pg)
    pg.evaluate("() => { const set = Storage.prototype.setItem; window.__heal = () => { Storage.prototype.setItem = set; }; Storage.prototype.setItem = () => { throw new Error('full'); }; }")
    pg.locator('[data-auction-row="lot:1"]').click()
    pg.locator('[data-auction-act="bid"]').click()
    expect(pg.locator('.auction-say')).to_have_text('Не сохранено')
    pg.locator('[data-auction-act="buy"]').click()
    expect(pg.locator('[data-auction-row="lot:1"]')).to_contain_text('Ваша ставка')
    again(pg)
    assert hero(pg)['money'] == 28640 and hero(pg)['auction']['lots'][0]['who'] != 2, 'an unsaved bid is gone with its money back'
    pg.context.close()
    print('ok broken saves')


# The same known work on the same page: rows of text made, measured and drawn. A machine that is busy or old is slow at both.
YARD = """async () => { const start = performance.now();
  for (let turn = 0; turn < 3; turn++) { const box = document.createElement('div'); box.style.cssText = 'position:fixed;inset:0;overflow:auto';
    for (let i = 0; i < 1500; i++) { const row = document.createElement('p'), b = document.createElement('b'); b.textContent = 'Лот ' + i; row.append(b, ' ' + (i * 7919) % 1000); box.append(row); }
    document.body.append(box); box.getBoundingClientRect(); box.scrollHeight; await new Promise(r => requestAnimationFrame(() => setTimeout(r))); box.remove(); }
  return Math.round(performance.now() - start); }"""


def taps(browser, cls, spec, level):
    pg = enter(browser, {'width': 390, 'height': 844}, cls=cls, specs={'me': spec}, race='dwarf' if cls == 'hunter' else 'human', level=level, real_time=True)
    cdp = pg.context.new_cdp_session(pg)
    button = service(pg)
    cdp.send('Emulation.setCPUThrottlingRate', {'rate': 4})
    times = {'yard': pg.evaluate(YARD)}
    for step, node in (('open', button), ('wear', flt(pg, 'wear')), ('better', flt(pg, 'better'))):
        ready(pg) if step != 'open' else None
        times[step] = node.evaluate("async e => { const start = performance.now(); e.click(); await new Promise(r => requestAnimationFrame(() => setTimeout(r))); return Math.round(performance.now() - start); }")
    assert not pg.errors, pg.errors
    pg.context.close()
    print('speed ×4', cls, level, times)
    return times


def speed(browser):
    for one in (('warrior', 'arms', 45), ('hunter', 'bm', 45), ('mage', 'frost', 20)):
        for _ in range(3):  # a busy machine may spoil one measurement, a slow game spoils them all
            times = taps(browser, *one)
            limit = SLOW_MS * max(1, times.pop('yard') / YARD_MS)
            if max(times.values()) <= limit:
                break
        assert max(times.values()) <= limit, (one, times, limit)


OUT.mkdir(parents=True, exist_ok=True)
try:
    with sync_playwright() as p:
        browser = p.chromium.launch()
        try:
            for part in (screens, trade, outbid, filters, broken, speed):
                part(browser)
        finally:
            browser.close()
finally:
    server.shutdown()
print('Auction passed: four screens, a bid, a buyout, being outbid, the own sale, reloads, the clock, broken saves, filters, the capitals, the speed.')
