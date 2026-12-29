"""«Надеть» at the loot (owner 2026-12-26: «когда уведомление с лутом, нажимаешь на него и сразу к этой шмотке, чтобы надеть, или прям из уведомления надеть»), the combined build, phone 390x844 and
desktop 1366x768, isolated synthetic saves. The notice of a turned in quest: three items at most, a touch opens the card, the button wears it, the notice goes by itself and catches nothing when hidden.
Between the rooms of a dungeon: the worse of two hands is changed, health and mana are carried as after a change from the bag. The results of an ordinary fight.
The choice of the slot: test_loot_wear.cjs. Frames: test-results/loot-wear."""
import functools, http.server, threading
from pathlib import Path
from playwright.sync_api import sync_playwright
from lib_journal import pick_quest

class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=str(Path(__file__).resolve().parents[1] / 'preview'))); threading.Thread(target=srv.serve_forever, daemon=True).start()
URL, KEY = 'http://127.0.0.1:%d/combined.html?ambush=0&testspeed=256' % srv.server_port, 'azeroth-arms-hero-v1'
OUT = Path('test-results/loot-wear'); OUT.mkdir(parents=True, exist_ok=True)
SEED = "(d)=>{const h=d.h;h.party.forEach(k=>{h.hxp[k]=Battle.xpAt(h.level)});localStorage.clear();localStorage.setItem(d.k,JSON.stringify({chars:[h],cur:h.id,hardcoreTold:true,sound:false,compAll:true,allQ:false}))}"
THIEF, REAVER, KNIFE, MITTS, GLOVES, HAMMER, VEST, SHIELD = 5192, 5196, 2225, 1479, 5195, 5187, 3151, 6078
# Every fight is won at once; the state of each one is kept to compare the health the next room starts with.
WIN = "()=>{window.fights=[];const o=Battle.createBattle;Battle.createBattle=function(a){const s=o.apply(this,arguments);if(a.encounter!=='test'){const m=s.heroes.find(h=>h.isMain);window.fights.push({carry:a.carry&&a.carry[0]&&{hp:a.carry[0].hp,mana:a.carry[0].mana},hp:m.hp,maxHp:m.maxHp,weapons:a.party[0].weapons});s.enemies.forEach(e=>{e.hp=1})}return s};Battle.rollEnemyLoot=()=>[]}"
ROOMS = "(items)=>{const n=Battle.newRun;Battle.newRun=function(){const r=n.apply(this,arguments);r.rooms=['dm_sneed','dm_smite','vancleef'];return r};const e=Battle.endRoom;Battle.endRoom=function(){const d=e.apply(this,arguments);if(d)d.items=items;return d}}"
DROPS = "()=>{let n=0;Battle.rollEnemyLoot=()=>n++?[]:[[%d,1,0],[2589,2,0]]}" % VEST

def hero(**more):
    return dict({'id': 'wear-1', 'name': 'Проверка', 'race': 'human', 'cls': 'warrior', 'level': 20, 'xpCurve': 2, 'hxp': {}, 'party': ['me'], 'specs': {'me': 'arms'}, 'items': {str(THIEF): 1}, 'gear': {'mainhand': THIEF},
                 'money': 0, 'q': {}, 'zone': 'westfall', 'at': 'saldean', 'intro': {'elwynn': 1, 'westfall': 1}, 'onboarding': False, 'starterKit': 1, 'starterMeals': 1, 'tav': {'st': 0, 'coll': {}}}, **more)

with sync_playwright() as p:
    b = p.chromium.launch(); errors = []
    for name, w, h in (('phone', 390, 844), ('desktop', 1366, 768)):
        c = b.new_context(viewport={'width': w, 'height': h}); pg = c.new_page(); pg.set_default_timeout(30000)
        pg.on('pageerror', lambda e: errors.append(str(e))); pg.route('https://**/*', lambda r: r.abort()); pg.goto(URL, wait_until='load', timeout=180000)
        saved = lambda: pg.evaluate("(k)=>JSON.parse(localStorage.getItem(k)).chars[0]", KEY)
        shot = lambda n: pg.screenshot(path=str(OUT / ('%s-%s.png' % (n, name))))
        def enter(who):
            pg.evaluate(SEED, {'h': who, 'k': KEY}); pg.reload(wait_until='load'); pg.locator('#pa-enter').click(); pg.locator('#sel-enter').click(); pg.locator('#bnav [data-tab="map"]').click()
        def fits(rows, inside):  # inside the window, the touch 44 px at least
            box = inside.bounding_box(); assert box['x'] >= 0 and box['x'] + box['width'] <= w and box['y'] + box['height'] <= h, box
            for x in rows.locator('button').all():
                r = x.bounding_box(); assert r['height'] >= 44 and r['width'] >= 44 and r['x'] >= box['x'] and r['x'] + r['width'] <= box['x'] + box['width'] + .5, (r, box)
        row = lambda root, i: root.locator('[data-loot="%d"]' % i)
        wear = lambda root, i: row(root, i).locator('[data-loot-wear]')
        gear = pg.locator('dialog.az-full-gear[open]'); tip = gear.locator('.az-cf-tip'); cross = gear.locator('.az-cf-close')

        # the notice of a turned in quest: four rewards, the two to wear come first
        toast = pg.locator('#gtoast.on')
        def turn_in():
            enter(hero(q={'wf_stew1': 3, 'wf_stew2': 2}, qprog={'wf_stew2': [3, 3, 3, 3]})); pick_quest(pg, 'wf_stew2'); pg.locator('#q-turn').click(); toast.wait_for(); pg.wait_for_timeout(450)
        turn_in(); rows = toast.locator('[data-loot]'); assert rows.count() == 3 and 'Ещё 1' in toast.inner_text(), toast.inner_text()
        assert sorted(rows.evaluate_all('n=>n.slice(0,2).map(x=>+x.dataset.loot)')) == [MITTS, KNIFE] and toast.locator('[data-loot-wear]').count() == 2; fits(toast, toast); shot('notice')
        wear(toast, MITTS).click(); assert 'Надето' in row(toast, MITTS).inner_text() and not wear(toast, MITTS).count(); assert saved()['gear'] == {'mainhand': THIEF, 'hands': MITTS}, saved()['gear']; shot('notice-worn')
        wear(toast, KNIFE).click(); assert saved()['gear']['offhand'] == KNIFE, 'the empty hand'
        pg.wait_for_timeout(3600); assert not toast.count(); hidden = pg.locator('#gtoast')
        assert hidden.evaluate("e=>e.inert&&getComputedStyle(e).pointerEvents==='none'") and not pg.evaluate("([x,y])=>!!document.elementFromPoint(x,y).closest('#gtoast')", [w / 2, 60]), 'a hidden notice catches nothing'
        turn_in(); pg.wait_for_timeout(4500); assert toast.count() == 1, 'about six seconds'; pg.wait_for_timeout(2500); assert not toast.count() and 'hands' not in saved()['gear'], 'it goes by itself and wears nothing'
        turn_in(); toast.locator('h3').click(); assert not toast.count(), 'a touch beside the items puts it away'
        turn_in(); row(toast, KNIFE).locator('[data-loot-open]').click(); tip.wait_for(); assert 'Острый кухонный нож' in tip.inner_text() and not toast.count(); pg.wait_for_timeout(300); shot('notice-card')
        assert tip.locator('button', has_text='Надеть').count() == 1; cross.click(); assert not gear.count() and pg.locator('#w-map').is_visible(), 'back on the map'

        # the arrow (owner 2026-12-26): green up for a better thing, red down for a worse one — in the notice, in the bag, at the merchant; nothing on the cloth
        marks = lambda root, css: root.locator(css).evaluate_all("n=>n.map(x=>{const m=x.querySelector('.ui-cmp');return m?m.className.replace('ui-cmp ','')+getComputedStyle(m).color:''})")
        UP, DOWN = 'uprgb(30, 255, 0)', 'downrgb(255, 90, 74)'
        enter(hero(q={'wf_stew1': 3, 'wf_stew2': 2}, qprog={'wf_stew2': [3, 3, 3, 3]}, items={str(REAVER): 1, str(THIEF): 1, str(GLOVES): 1, str(MITTS): 1}, gear={'mainhand': REAVER, 'offhand': THIEF, 'hands': GLOVES}))
        pick_quest(pg, 'wf_stew2'); pg.locator('#q-turn').click(); toast.wait_for(); pg.wait_for_timeout(450); shot('arrows-notice')
        assert DOWN in marks(toast, '[data-loot]'), marks(toast, '[data-loot]')
        toast.locator('[data-loot-open]').first.click(); tip.wait_for(); pg.wait_for_timeout(300); shot('arrows-bag')
        cell = gear.locator('.az-cb-slot[data-item-id="%d"]' % MITTS); assert marks(gear, '.az-cb-slot[data-item-id="%d"]' % MITTS) == [DOWN] and 'хуже надетого' in cell.get_attribute('aria-label'), marks(gear, '.az-cb-slot'); cross.click()

        # between the rooms: the worse of two hands; the same health from the button and from the bag
        res = pg.locator('#result:not([hidden])'); start = []
        for how in ('button', 'bag'):
            enter(hero(party=['me', 'priest', 'mage', 'rogue', 'hunter'], specs={'me': 'prot'}, at='deadm', items={str(THIEF): 1, str(KNIFE): 1}, gear={'mainhand': THIEF, 'offhand': KNIFE}))
            pg.evaluate(WIN); pg.evaluate(ROOMS, [[REAVER, 1, 0], [GLOVES, 1, 0], [HAMMER, 1, 0]]); pg.locator('#dm-map-entry').click(); pg.locator('[data-dm-start]').click(); pg.locator('#rnext').wait_for(timeout=90000)
            assert not wear(res, HAMMER).count(), 'a two-hander would take off both weapons'
            if how == 'button':
                wear(res, REAVER).scroll_into_view_if_needed(); fits(res.locator('.ui-items'), res); shot('room'); wear(res, REAVER).click(); assert 'Надето' in row(res, REAVER).inner_text(); shot('room-worn')
                row(res, GLOVES).locator('[data-loot-open]').click(); tip.wait_for(); assert 'Перчатки в золотую крапинку' in tip.inner_text() and 'Не удалось' not in gear.inner_text(); shot('room-card')
                tip.locator('button', has_text='Надеть').click(); cross.click()
                row(res, GLOVES).filter(has_text='Надето').wait_for()  # the list is redrawn by the dialog's `close` event, which comes after the click
                assert 'Надето' in row(res, GLOVES).inner_text() and not res.locator('[data-loot-wear]').count(), 'the list follows the bag'
            else:
                pg.locator('#rgear').click(); gear.locator('.az-cb-slot[data-item-id="%d"]' % REAVER).click(); tip.locator('[data-gear-key="offhand"]').click()
                gear.locator('.az-cb-slot[data-item-id="%d"]' % GLOVES).click(); tip.locator('button', has_text='Надеть').click(); cross.click()
            assert saved()['gear'] == {'mainhand': THIEF, 'offhand': REAVER, 'hands': GLOVES}, saved()['gear']
            pg.locator('#rnext').click(); pg.wait_for_function('()=>window.fights.length>1'); f = pg.evaluate('()=>window.fights[1]'); assert f['hp'] <= f['carry']['hp'] and f['weapons']['off']['weaponType'] == 'axe', f; start.append(f['maxHp'])
        assert start[0] == start[1], start

        # an ordinary fight: the results, the card over them and back
        enter(hero(q={'hogger': 1}, zone='elwynn', at='fedge')); pg.evaluate(WIN); pg.evaluate(DROPS); pick_quest(pg, 'hogger'); pg.locator('#q-fight').click(); pg.locator('#back').wait_for(timeout=90000)
        wear(res, VEST).scroll_into_view_if_needed(); shot('fight'); row(res, 2589).locator('[data-loot-open]').click(); tip.wait_for(); assert 'Льняной материал' in tip.inner_text(); pg.wait_for_timeout(300); shot('window'); box = gear.bounding_box(); assert box['width'] == w if name == 'phone' else box['width'] < w - 100 and abs(box['x'] * 2 + box['width'] - w) < 2 and gear.evaluate("e=>getComputedStyle(e).borderImageSource!=='none'"), ('a window in the middle on a computer (owner 2026-12-28)', box); cross.click(); assert res.is_visible()
        wear(res, VEST).focus(); pg.evaluate("()=>{const d=document.createElement('dialog');document.body.append(d);d.dispatchEvent(new Event('close'));d.remove()}"); assert pg.evaluate("()=>document.activeElement.hasAttribute('data-loot-wear')"), 'a redraw keeps the keyboard place'
        wear(res, VEST).focus(); pg.keyboard.press('Enter'); assert saved()['gear']['chest'] == VEST and 'Надето' in row(res, VEST).inner_text() and pg.evaluate("()=>document.activeElement.hasAttribute('data-loot-open')")
        pg.evaluate("()=>{Storage.prototype.setItem=()=>{throw new Error('full')}}"); row(res, VEST).locator('[data-loot-open]').click(); tip.locator('button', has_text='Снять').click(); cross.click(); wear(res, VEST).click()
        assert 'не сохранено' in row(res, VEST).inner_text(), row(res, VEST).inner_text(); print('ok', name); c.close()
    assert not errors, errors; b.close()
srv.shutdown(); print('Loot in the notice and in the results passed: the card, «Надеть», the worse of two hands, health between the rooms, a failed save.')
