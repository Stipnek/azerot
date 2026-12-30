"""Owner 2026-12-29: «авто гринд квеста… кнопку маленькую рядом с выполнить… выбираешь условия, при котором мы фармим этот квест, пока он не закончен».
«Авто» beside «Выполнять» opens the conditions; then the hero fights again and again until the goals are done. Between fights he waits for health,
walks to the merchant for food, runs back after death; a tap anywhere but «Пулл» ends it and says so (owner: «отменять автобой, если игрок нажимает куда угодно»).
The same for a dungeon finished once: «Авто» in its lobby, run after run (owner 2026-12-29: «авто проход инста, когда 1 раз пройден»).
Same day: the health and mana on top of the map are those of the battle while it goes. Built game (preview/index.html), synthetic saves, a test-only hook."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
from browser_test_page import page_dir, serve, settle

KEY = 'azeroth-arms-hero-v1'
PART = os.environ.get('AUTO_PART', '')  # phone, desktop, tap, food, death, dungeon: one part alone; all of them by default
OUT = Path('test-results/auto-quest'); OUT.mkdir(parents=True, exist_ok=True)
html = Path('preview/index.html').read_text(encoding='utf-8')
anchor = '  if (S.chars.length) showSelect(); else openCreate();'
assert html.count(anchor) == 1, 'Test instrumentation anchor must be unique'
hook = r'''
  window.__a = { ready: function () { return !!S.hero && !$('world').hidden; }, on: function () { return !!autoQuest; }, note: function () { return autoQuest && autoQuest.note; },
    open: function (k) { S.qsel = k; S.hub = null; S.qopen = true; renderMap(); }, mode: function (m) { window.__mode = m; },
    count: function (i) { return inventoryCount(S.hero.items, i); }, money: function () { return S.money; }, state: function (k) { return qState(k); }, prog: function (k) { return (S.hero.qprog || {})[k]; }, rules: function () { return S.autoRules; },
    run: function () { return run ? [run.state, run.idx, run.rooms.length] : null; },
    hurt: function (v) { S.hero.vitals = cleanVitals({ at: Date.now(), who: { me: { hp: v, mana: 1 } } }); }, at: function () { return S.hero.at; }, spirit: function () { return !!S.hero.spirit; },
    fight: function () { const h = st && !st.over && st.heroes.find(function (x) { return x.pkey === 'me'; }); return h ? [Math.round(Math.max(0, hpOf(h))), Math.round(h.maxHp)] : null; }, pause: function (v) { paused = v; if (v) clearTimeout(timer); else schedule(); },
    meals: function () { const o = {}; Object.keys(S.hero.items).map(Number).map(mealItem).filter(Boolean).forEach(function (i) { o[i.restores] = (o[i.restores] || 0) + inventoryCount(S.hero.items, i.id); }); return o; }, foes: function () { return st ? st.enemies.length : 0; }, fights: 0 };
  setInterval(function () { /* the fight is not what is tested: the hero always wins, or always dies */
    if (!st || st.over || st.seenByTest) return; st.seenByTest = true; window.__a.fights++;
    st.heroes.forEach(function (h) { if (window.__mode === 'die') { h.hp = 1; h.armor = h.armorValue = 0; } else if (window.__mode !== 'plain') { h.maxHp = h.hp = 1e6; } });
    if (!window.__mode) st.enemies.forEach(function (e) { e.hp = 1; });
    if (window.__mode === 'die') st.enemies.forEach(function (e) { e.hp = e.maxHp = 1e6; });
  }, 5);
'''
html = html.replace(anchor, hook + anchor, 1)


def hero(**more):
    return dict({'id': 'auto', 'name': 'Авто', 'race': 'human', 'cls': 'warrior', 'level': 12, 'xpCurve': 2, 'hxp': {'me': 60000}, 'party': ['me'], 'specs': {'me': 'arms'}, 'tav': {'st': 0, 'coll': {}},
                 'q': {'tutorial_team': 3, 'ef_candles': 1}, 'qprog': {'ef_candles': [5]}, 'zone': 'elwynn', 'at': 'goldshire', 'onboarding': False, 'intro': {'elwynn': 1}, 'items': {'4541': 5}, 'meals': [4541, 0], 'starterMeals': 1, 'gear': {}, 'money': 0} | more)


server = serve(page_dir(html))
url = 'http://127.0.0.1:' + str(server.server_port) + '/?testspeed=8'
try:
    with sync_playwright() as p:
        b = p.chromium.launch()

        def page(vp, h, at=url, **save):
            ctx = b.new_context(viewport=vp); pg = ctx.new_page(); pg.errors = []
            pg.on('pageerror', lambda e: pg.errors.append(str(e)))
            pg.route('https://**/*', lambda r: r.abort())
            pg.add_init_script('Math.random=()=>0.3;')  # no ambush on the road, the candles drop
            data = {'chars': [h], 'cur': h['id'], 'hardcoreTold': True, 'sound': False, 'compAll': False, **save}
            pg.goto(at, wait_until='load', timeout=90000); pg.evaluate('(d)=>{localStorage.clear();localStorage.setItem(d[0],JSON.stringify(d[1]))}', [KEY, data])
            pg.reload(wait_until='load'); pg.locator('#sel-enter').click(timeout=30000)
            pg.wait_for_function('()=>window.__a.ready()', timeout=30000); return pg

        def start(pg, *off):
            pg.evaluate("()=>window.__a.open('ef_candles')"); settle(pg).locator('#q-auto').click()
            for r in off: pg.locator('[data-auto-rule="%s"]' % r).uncheck()
            pg.locator('#autogo').click(); assert pg.evaluate('()=>window.__a.on()')

        def note(pg, part, t=60000): pg.wait_for_function('(p)=>(window.__a.note()||"").includes(p)', arg=part, timeout=t)

        for name, vp in (('phone', {'width': 390, 'height': 844}), ('desktop', {'width': 1600, 'height': 900})):
            if PART not in ('', name): continue
            # The button, the conditions, fight after fight until the goals are done.
            pg = page(vp, hero()); pg.evaluate("()=>window.__a.open('ef_candles')"); settle(pg)
            box = pg.evaluate("()=>['q-fight','q-auto'].map(i=>{const r=document.getElementById(i).getBoundingClientRect();return [r.width,r.height,r.top,r.left]})")
            assert box[1][0] < box[0][0] * .6 and box[1][0] >= 44 and box[1][1] >= 44 and abs(box[0][2] - box[1][2]) < 3 and box[1][3] > box[0][3], ('small, in one row, right of «Выполнять»', box)
            pg.screenshot(path=str(OUT / (name + '-quest.png'))); pg.locator('#q-auto').click(); settle(pg)
            assert pg.locator('[data-auto-rule]').evaluate_all('l=>l.map(x=>x.dataset.autoRule)') == ['hp', 'buy', 'rise', 'turn'], 'a warrior has no mana'
            assert pg.evaluate("()=>{const e=document.querySelector('#autosheet .qs-in');return e.scrollWidth<=e.clientWidth&&e.scrollHeight<=e.clientHeight+1}")
            pg.screenshot(path=str(OUT / (name + '-rules.png'))); pg.keyboard.press('Escape'); assert settle(pg).locator('#autosheet').is_hidden()
            start(pg); pg.wait_for_function('()=>window.__a.fights>1', timeout=90000)
            pg.wait_for_function("()=>!window.__a.on()", timeout=150000)
            assert pg.evaluate("()=>window.__a.state('ef_candles')") == 2, 'goals done: ready to hand in, not handed in by itself'
            pg.wait_for_function("()=>!document.getElementById('qsheet').hidden", timeout=30000); assert pg.locator('#q-turn').is_visible() and pg.locator('#autocap').count() == 0
            assert not pg.errors, pg.errors; print(name, 'fights', pg.evaluate('()=>window.__a.fights')); pg.context.close()

            # Wounded: he waits; «Остановить» ends it. The bars on top follow the battle.
            pg = page(vp, hero(items={}, meals=[0, 0])); pg.evaluate("()=>{window.__a.hurt(.3);window.__a.mode('plain')}"); start(pg)
            note(pg, 'здоровье'); pg.locator('#autocap').wait_for(); settle(pg).screenshot(path=str(OUT / (name + '-wait.png')))
            assert pg.evaluate('()=>window.__a.fights') == 0
            pg.locator('[data-autostop]').click(); assert not pg.evaluate('()=>window.__a.on()') and pg.locator('#autocap').count() == 0
            start(pg, 'hp'); pg.wait_for_function('()=>window.__a.fight()', timeout=60000); assert pg.evaluate('()=>window.__a.rules().hp') is False
            if name == 'desktop':  # on a phone the battle covers the map
                pg.wait_for_function('''()=>{const f=window.__a.fight(),t=document.querySelector('#w-head .vit-hp span');if(!f||!t||t.textContent!==f.join(' / '))return false;window.__seen=(window.__seen||new Set()).add(f[0]);return window.__seen.size>2}''', timeout=60000, polling=20)
                pg.screenshot(path=str(OUT / 'desktop-bars.png'))
            pg.locator('#quit').click(); assert not pg.evaluate('()=>window.__a.on()'), '«Выйти» ends it'
            assert not pg.errors, pg.errors; pg.context.close()

        # A tap anywhere: on the road the hero stops and no fight begins; a drag of the map is no tap; in the battle this one goes on to its end, the next does not begin.
        if PART in ('', 'tap'):
            ENDED = "()=>{const e=document.getElementById('gtoast');return !!e&&e.classList.contains('on')&&e.textContent==='Автобой окончен'}"
            pg = page({'width': 390, 'height': 844}, hero()); start(pg); pg.locator('[data-walkstop]').wait_for(timeout=20000); box = pg.locator('#mapv').bounding_box(); x, y = box['x'] + box['width'] / 2, box['y'] + box['height'] * .6
            pg.mouse.move(x, y); pg.mouse.down(); pg.mouse.move(x + 60, y, steps=4); pg.mouse.up(); assert pg.evaluate('()=>window.__a.on()'), 'a drag is no tap'
            pg.mouse.click(195, 12); assert not pg.evaluate('()=>window.__a.on()'); pg.wait_for_function(ENDED, timeout=2000); pg.wait_for_timeout(250); pg.screenshot(path=str(OUT / 'tap-road.png'))
            assert pg.locator('[data-walkstop]').count() == 0; pg.wait_for_timeout(2000); pg.wait_for_function('()=>!(' + ENDED + ')()', timeout=2500); pg.wait_for_timeout(1500); assert pg.evaluate('()=>window.__a.fights') == 0, 'no fight after the tap'
            pg.evaluate("()=>window.__a.mode('plain')"); start(pg, 'hp'); pg.wait_for_function('()=>window.__a.fight()', timeout=60000); pg.evaluate('()=>window.__a.pause(true)'); foes = pg.evaluate('()=>window.__a.foes()'); pg.locator('#pull').click(); assert pg.evaluate('()=>window.__a.foes()') == foes + 1 and pg.evaluate('()=>window.__a.on()'), 'one more enemy, the auto battle goes on'; pg.locator('[data-speed="4"]').click(); assert pg.evaluate('()=>window.__a.on()'), 'another speed, the auto battle goes on'; pg.evaluate('()=>window.__a.pause(false)'); pg.mouse.click(195, 300); assert not pg.evaluate('()=>window.__a.on()'); pg.wait_for_function(ENDED, timeout=2000); pg.wait_for_timeout(250); pg.screenshot(path=str(OUT / 'tap-battle.png'))
            assert pg.evaluate('()=>!!window.__a.fight()'), 'the battle goes on'; pg.evaluate("()=>window.__a.mode('')"); pg.wait_for_function('()=>!window.__a.fight()', timeout=120000); pg.wait_for_timeout(5000); assert pg.evaluate('()=>window.__a.fights') == 1 and pg.locator('#nextfight').count() == 1
            assert not pg.errors, pg.errors; pg.context.close()

        vp = {'width': 1600, 'height': 900}
        # Nothing to eat: to the merchant and back to the fight.
        if PART in ('', 'food'):
            pg = page(vp, hero(items={}, meals=[0, 0], money=5000)); start(pg)
            pg.wait_for_function('()=>window.__a.money()<5000', timeout=120000); pg.wait_for_function('()=>window.__a.fights>0', timeout=120000)
            got = pg.evaluate('()=>window.__a.meals()'); assert got == {'health': 20}, ('four packs of five, no water for a warrior', got)
            assert not pg.errors, pg.errors; pg.context.close()

        # Death: back to the body and on, three in a row end it. Without the condition — the first one does.
        for off, fights in (((), 3), (('rise',), 1)):
            if PART not in ('', 'death'): continue
            pg = page(vp, hero()); pg.evaluate("()=>window.__a.mode('die')"); start(pg, *(off + ('hp',)))
            pg.wait_for_function('()=>!window.__a.on()', timeout=400000); assert pg.evaluate('()=>window.__a.fights') == fights, pg.evaluate('()=>window.__a.fights')
            assert 'Авто остановлено' in pg.locator('#autostat').inner_text(); assert not pg.errors, pg.errors; pg.context.close()

        # A dungeon: no button before the first full run; then run after run with a pause on the map; a tap ends it, the death of the party too.
        if PART in ('', 'dungeon'):
            deep = dict(level=24, xpCurve=2, hxp={'me': 400000}, zone='westfall', at='sentinel', intro={'elwynn': 1, 'westfall': 1}, q={'tutorial_team': 3}, qprog={})
            def lobby(pg): pg.locator('#dm-map-entry').click(); box = settle(pg).locator('#dm-lobby[open]'); box.wait_for(); return box
            fast = url.replace('testspeed=8', 'testspeed=256')
            pg = page({'width': 390, 'height': 844}, hero(**deep), at=fast); box = lobby(pg)
            assert box.locator('[data-dm-start]').count() == 1 and box.locator('[data-dm-auto]').count() == 0, 'not finished yet'
            pg.keyboard.press('Escape'); pg.evaluate("()=>localStorage.setItem('azeroth-ab-cleared-v1','{\"deadmines\":true}')"); box = lobby(pg)
            size = box.locator('[data-dm-auto]').bounding_box(); go = box.locator('[data-dm-start]').bounding_box(); assert size['height'] >= 44 and size['width'] < go['width'] and size['x'] + size['width'] <= go['x'] and go['x'] + go['width'] <= 390, (size, go)
            pg.screenshot(path=str(OUT / 'dungeon-lobby.png')); box.locator('[data-dm-auto]').click(); settle(pg)
            assert pg.locator('[data-auto-rule]').evaluate_all('l=>l.map(x=>x.dataset.autoRule)') == ['hp', 'buy']; pg.screenshot(path=str(OUT / 'dungeon-rules.png'))
            pg.locator('#autogo').click(); pg.wait_for_function("()=>{const r=window.__a.run();return r&&r[0]==='cleared'}", timeout=150000)
            pg.wait_for_function("()=>/следующий забег/.test((document.getElementById('autostat')||{}).textContent||'')", timeout=5000); pg.screenshot(path=str(OUT / 'dungeon-cleared.png'))
            pg.wait_for_function("()=>{const r=window.__a.run();return r&&r[0]==='between'}", timeout=90000); assert pg.evaluate('()=>window.__a.on()'), 'the second run goes by itself'
            pg.locator('#runvitals').click(timeout=20000); assert not pg.evaluate('()=>window.__a.on()'), 'a tap ends it'; pg.wait_for_timeout(5000)
            assert pg.evaluate('()=>window.__a.run()')[0] == 'between' and pg.locator('#rauto').inner_text() == 'Авто', 'the run stays where it is'
            assert not pg.errors, pg.errors; pg.context.close()
            pg = page({'width': 390, 'height': 844}, hero(**deep), at=fast); pg.evaluate("()=>{localStorage.setItem('azeroth-ab-cleared-v1','{\"deadmines\":true}');window.__a.mode('die')}")
            lobby(pg).locator('[data-dm-auto]').click(); pg.locator('#autogo').click(); pg.wait_for_function('()=>window.__a.fights>0', timeout=60000)
            pg.wait_for_function('()=>!window.__a.on()', timeout=60000); assert pg.evaluate('()=>window.__a.run()')[0] == 'wipe' and pg.evaluate('()=>window.__a.fights') == 1
            assert not pg.errors, pg.errors; pg.context.close(); print('dungeon')
        b.close()
finally:
    server.shutdown()
print('auto quest: ok')
