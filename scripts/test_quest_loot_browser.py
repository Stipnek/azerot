"""LOOT-01 (owner 2026-12-10): Classic quest rewards in the built game (preview/index.html), synthetic isolated save.

Hogger as a mage: the hand-in shows all three Classic choices (no class filter) with Wowhead icons; the leather tunic and the
mail leggings are marked red; the turn-in button waits for a choice; the chosen item goes to the bag. Morbent Fel: a choice plus
the fixed Torch of Holy Flame, both granted. The gear window: a cloak (slot «Спина» not in the game yet) cannot be put on and says
why; the two-hand staff can be put on and frees the off hand. Screenshots in test-results/quest-loot-browser/."""
import functools
import http.server
import json
import threading
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
from lib_journal import pick_quest
from browser_test_page import page_dir  # instrumented page served from disk, not through page.route (12 s a load)

KEY = 'azeroth-arms-hero-v1'
OUT = Path('test-results/quest-loot-browser')
OUT.mkdir(parents=True, exist_ok=True)
html = Path('preview/index.html').read_text(encoding='utf-8')
anchor = '  if (S.chars.length) showSelect(); else openCreate();'
assert html.count(anchor) == 1, 'Test instrumentation anchor must be unique'
hook = r'''
  window.__lootReady = function (k) {
    const done = function (key) { const q = QUEST_DATA.quests[key]; if (!q) return; q.need.forEach(function (n) { if (qState(n) !== 3) { setQ(n, 3); done(n); } }); };
    done(k); setQ(k, 2);
    const q = QUESTS[qIdx(k)]; S.hero.qprog = S.hero.qprog || {}; S.hero.qprog[k] = (q.goals || []).map(function (g) { return g.count; });
    save(); renderMap(); return { visible: qVisible(qIdx(k)), done: questGoalsDone(q) };
  };
  window.__lootMove = function (zone, at) { S.hero.zone = zone; S.hero.at = at; save(); };
  window.__lootAdd = function (id) { S.hero.items[id] = 1; save(); };
  /* No random road ambush here (5% per walk, travel in script-06/280): an ambush battle on the way to the quest giver delayed the hand-in
     past the 30 s wait (CI equipment-ui, PR #102). The walk itself is kept. */
  travel = function (pl, done) { const tz = PLACES[pl].z; if (heroZone() !== tz) { crossZone(ZONES[tz].entry, function () { travel(pl, done); }); return; } S.view = tz; walkTo(pl, function () { done(); }, 0); };
'''
html = html.replace(anchor, hook + anchor, 1)
hero = {'id': 'loot-browser', 'name': 'Проверка наград', 'race': 'human', 'cls': 'mage', 'level': 20, 'xpCurve': 2, 'hxp': {'me': 0}, 'party': ['me'],
        'specs': {'me': 'fire'}, 'tav': {'st': 0, 'coll': {}}, 'q': {'tutorial_team': 3}, 'qprog': {}, 'zone': 'elwynn', 'at': 'goldshire',
        'onboarding': False, 'intro': {'elwynn': 1, 'duskwood': 1}, 'items': {'2562': 1}, 'gear': {'offhand': 2562}, 'money': 0}
server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(http.server.SimpleHTTPRequestHandler, directory=page_dir(html, pictures_inline=True)))
threading.Thread(target=server.serve_forever, daemon=True).start()
url = 'http://127.0.0.1:' + str(server.server_port) + '/?testspeed=256'  # заставка входа в мир и бои на тестовой скорости (script-06/230)


def saved(pg):
    return json.loads(pg.evaluate('(k)=>localStorage.getItem(k)', KEY))['chars'][0]


try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        for name, vp in (('phone', {'width': 412, 'height': 915}), ('desktop', {'width': 1280, 'height': 800})):
            ctx = b.new_context(viewport=vp)
            pg = ctx.new_page()
            pg.set_default_timeout(30000)
            errors = []
            pg.on('pageerror', lambda e: errors.append(str(e)))
            pg.route('https://**/*', lambda r: r.abort())
            pg.goto(url, wait_until='load', timeout=90000)
            h = dict(hero, hxp={'me': pg.evaluate('()=>Battle.xpAt(20)')})
            pg.evaluate("(d)=>{localStorage.clear();localStorage.setItem(d.k,JSON.stringify({chars:[d.h],cur:d.h.id,hardcoreTold:true,sound:false,compAll:false,allQ:false}))}", {'k': KEY, 'h': h})
            pg.reload(wait_until='load', timeout=90000)
            pg.locator('#sel-enter').click(timeout=30000)
            pg.locator('#bnav [data-tab="map"]').click()
            r = pg.evaluate("()=>window.__lootReady('hogger')")
            assert r == {'visible': True, 'done': True}, r
            pg.locator('#bnav [data-tab="map"]').click()
            pick_quest(pg, 'hogger')
            pg.locator('#qsheet:not([hidden])').wait_for()
            box = pg.locator('.az-quest-loot-box')
            expect(box).to_contain_text('Выбери одну награду')
            rows = box.locator('.az-quest-loot')
            expect(rows).to_have_count(3)
            assert rows.evaluate_all('(n)=>n.map(x=>x.dataset.itemId)') == ['6085', '6084', '6215']
            assert rows.evaluate_all('(n)=>n.map(x=>x.classList.contains("az-quest-loot-red"))') == [True, True, False]
            assert all(rows.evaluate_all('(n)=>n.map(x=>{const i=x.querySelector("img.az-item-icon");return !!i&&i.src.startsWith("data:image/webp")&&i.naturalWidth>0;})')), 'vendored item icons'
            expect(rows.nth(0)).to_contain_text('Не для вашего класса')
            expect(rows.nth(2)).to_contain_text('Двуручное · Посох')
            expect(rows.nth(2)).to_contain_text('Урон в секунду +')  # against the starter staff in hand (playthrough 2026-12-25, bug 2)
            turn = pg.locator('#q-turn')
            expect(turn).to_be_disabled()
            pg.screenshot(path=str(OUT / (name + '-hogger-choice.png')), full_page=True)
            rows.nth(0).locator('input[type=radio]').check()
            expect(turn).to_be_enabled()
            turn.click()
            fit = pg.wait_for_function("()=>{const e=document.querySelector('.az-loot-receipt');if(!e)return null;const r=e.getBoundingClientRect(),p=e.parentElement.getBoundingClientRect(),n=e.querySelector('.ui-name b').getBoundingClientRect();return {ok:n.width>120&&n.height<40&&r.left>=p.left&&r.right<=p.right+.5,r:[r.left,r.right,p.left,p.right,n.width,n.height]}}").json_value()
            assert fit['ok'], ('карточка полученной вещи не шире своего окна', fit)
            pg.wait_for_function("(k)=>JSON.parse(localStorage.getItem(k)).chars[0].q.hogger===3", arg=KEY)
            assert saved(pg)['items'].get('6085') == 1, saved(pg)['items']
            # Morbent Fel: choice plus a fixed torch
            pg.evaluate("()=>window.__lootMove('duskwood','dw_town')")
            pg.reload(wait_until='load', timeout=90000)
            pg.locator('#sel-enter').click(timeout=30000)
            pg.locator('#bnav [data-tab="map"]').click()
            r = pg.evaluate("()=>window.__lootReady('cl_sven15')")
            assert r['done'], r
            pg.locator('#bnav [data-tab="map"]').click()
            pick_quest(pg, 'cl_sven15')
            pg.locator('#qsheet:not([hidden])').wait_for()
            expect(pg.locator('.az-quest-loot-box')).to_contain_text('Ты также получишь')
            expect(pg.locator('.az-quest-loot-box')).to_contain_text('Факел Божественного пламени')
            pg.locator('.az-quest-loot[data-item-id="2953"] input[type=radio]').check()
            pg.locator('#q-turn').click()
            pg.wait_for_function("(k)=>JSON.parse(localStorage.getItem(k)).chars[0].q.cl_sven15===3", arg=KEY)
            items = saved(pg)['items']
            assert items.get('2953') == 1 and items.get('7344') == 1 and '2954' not in items, items
            # gear window (SLOT-01): the cloak goes to the back slot; a two-hand staff (added to the bag) frees the off hand
            pg.evaluate("()=>window.__lootAdd(6215)")
            pg.locator('#bnav [data-tab="hero"]').click()
            if name == 'phone':
                pg.locator('#w-hero').get_by_role('button', name='Экипировка', exact=True).click()
            dialog = pg.locator('dialog.az-full-gear[open]' if name == 'phone' else '#w-hero .az-hero-gear')  # a computer shows it on «Герой» itself
            expect(dialog).to_be_visible()
            tip = dialog.locator('.az-cf-tip')
            dialog.locator('.az-cb-slot[aria-label^="Плащ начальника караула"]').click()
            expect(dialog.locator('.az-cf-slot.fit')).to_have_count(1)
            expect(dialog.locator('.az-cf-slot.fit')).to_have_attribute('data-slot', 'back')
            action = tip.locator('.az-equip-action')
            expect(action).to_be_enabled()
            assert dialog.locator('.az-cb-slot img.az-item-icon').count() >= 3
            action.click()
            pg.wait_for_function("(k)=>JSON.parse(localStorage.getItem(k)).chars[0].gear.back===2953", arg=KEY)
            expect(dialog.locator('.az-cf-slot[data-slot="back"]')).to_have_attribute('data-item-id', '2953')
            expect(tip).to_contain_text('Плащ начальника караула')
            pg.screenshot(path=str(OUT / (name + '-gear-cloak.png')), full_page=False)
            dialog.locator('.az-cf-level').click()
            dialog.locator('.az-cb-slot[aria-label^="Сбалансированный боевой посох"]').click()
            assert 'рон оружия' not in tip.inner_text(), 'урон надетого оружия в бою работает (Э2а)'
            expect(action).to_be_enabled()
            action.click()
            pg.wait_for_function("(k)=>JSON.parse(localStorage.getItem(k)).chars[0].gear.mainhand===6215", arg=KEY)
            assert 'offhand' not in saved(pg)['gear'] and saved(pg)['gear'].get('back') == 2953, saved(pg)['gear']
            assert not errors, errors
            print('ok', name)
            ctx.close()
        b.close()
finally:
    server.shutdown()
print('Quest loot browser check passed: Classic choices with icons and red marks, fixed rewards, the back slot (SLOT-01), two-hand rule.')
