"""What the game answers to a player (playthrough 2026-12-25): the combined build, phone 390x844 and desktop 1366x768, isolated synthetic saves.
In «Отряд» a tap on a companion shows his card and the cross takes him out; taken quests of other zones stay at the foot of the journal;
the advice after a lost solo fight is about the hero; food and potions that ran out are replaced from the bag, and a short notice adds them when health is low; the skip of a
dungeon run is not offered to a player; the marks of the map stay under the open journal; the card of a companion names the bonus of his stars. Frames: test-results/player-guidance."""
import re
from pathlib import Path
from playwright.sync_api import sync_playwright
from browser_test_page import serve, until
from lib_journal import pick_quest

srv = serve()
URL = 'http://127.0.0.1:%d/combined.html?testentry=1' % srv.server_port
KEY = 'azeroth-arms-hero-v1'
OUT = Path('test-results/player-guidance'); OUT.mkdir(parents=True, exist_ok=True)
SEED = "(d)=>{const h=d.h;h.hxp.me=Battle.xpAt(h.level);Object.keys(h.tav.coll).forEach(k=>h.hxp[k]=Battle.xpAt(h.level));if(d.who)h.vitals={at:Date.now(),who:d.who};localStorage.clear();localStorage.setItem(d.k,JSON.stringify(Object.assign({chars:[h],cur:h.id,hardcoreTold:true,sound:false,compAll:false,allQ:false},d.save)))}"
# Every real fight is lost at once: the advice is read, not the balance.
LOSE = "()=>{const o=Battle.createBattle;Battle.createBattle=function(a){const s=o.call(this,Object.assign({seed:7},a));if(a.encounter!=='test'){s.heroes.forEach(h=>{h.hp=1;h.items=[]});s.enemies.forEach(e=>{e.maxHp=e.hp=99999;e.atk=9999;e.level=Math.min(e.level,s.heroes[0].level)})}return s}}"
mate = lambda cls, sp, name: {'cls': cls, 'n': name, 'sp': sp, 'br': 0, 'r': 0, 'k': 1, 'race': 'human', 't': 1}
MATES = {'g1': mate('priest', 'holy', 'Элен'), 'g2': mate('warrior', 'prot', 'Торбин'), 'g3': mate('paladin', 'holy', 'Утер'), 'g4': mate('mage', 'fire', 'Джайна')}
AXE, SWORD, SHIELD, BREAD, MUFFIN, POTION, POTION2 = 5194, 5191, 1547, 4541, 4542, 118, 858

def hero(**more):
    return dict({'id': 'guide-1', 'name': 'Проверка', 'race': 'human', 'cls': 'warrior', 'level': 20, 'xpCurve': 2, 'hxp': {}, 'party': ['me'], 'specs': {'me': 'arms'}, 'items': {str(AXE): 1}, 'gear': {'mainhand': AXE},
                 'money': 0, 'q': {}, 'zone': 'elwynn', 'at': 'goldshire', 'intro': {'elwynn': 1, 'westfall': 1, 'stranglethorn': 1}, 'onboarding': False, 'starterKit': 1, 'starterMeals': 1, 'tav': {'st': 0, 'coll': MATES}}, **more)

with sync_playwright() as p:
    b = p.chromium.launch(); errors = []
    for name, w, h in (('phone', 390, 844), ('desktop', 1366, 768)):
        c = b.new_context(viewport={'width': w, 'height': h}); pg = c.new_page(); pg.set_default_timeout(20000)
        pg.on('pageerror', lambda e: errors.append(str(e))); pg.route('https://**/*', lambda r: r.abort()); pg.goto(URL, wait_until='load', timeout=180000)
        saved = lambda: pg.evaluate("(k)=>JSON.parse(localStorage.getItem(k)).chars[0]", KEY)
        shot = lambda n: pg.screenshot(path=str(OUT / ('%s-%s.png' % (n, name))))
        def enter(h, who=None, speed='', **save):
            pg.evaluate(SEED, {'h': h, 'k': KEY, 'who': who, 'save': save}); pg.goto(URL + speed, wait_until='load')
            pg.locator('#pa-enter').click(); pg.locator('#sel-enter').click(); pg.locator('#bnav').wait_for(state='visible')
        def open_journal():
            if pg.locator('#jhandle').is_visible() and not pg.locator('#journal.open').count(): pg.locator('#jhandle').click()
        tab = lambda t: pg.locator('#bnav [data-tab="%s"]' % t).click()
        FAST = '&testspeed=256'

        # five in the party: a tap shows the card on the same page, the cross takes the companion out at once
        enter(hero(party=['me', 'g1', 'g2', 'g3', 'g4'], q={'hogger': 1}, at='fedge'), speed=FAST); tab('party'); shot('party')
        five = saved()['party']; slot = lambda k: pg.locator('#slots [data-sel="%s"]' % k); cross = lambda k: pg.locator('#slots [data-leave="%s"]' % k)
        for k in ('g3', 'g4'):
            slot(k).click(); assert saved()['party'] == five and not pg.locator('dialog[open]').count(), 'a tap only looks'
            assert slot(k).evaluate("(e)=>e.classList.contains('sel')&&document.activeElement===e") and pg.locator('#pt-card [data-replace="%s"]' % k).is_visible()
        shot('card'); assert cross('me').count() == 0
        if name == 'phone': assert 5 <= pg.evaluate("()=>document.querySelector('#pt-card').getBoundingClientRect().top-document.querySelector('#slots').getBoundingClientRect().bottom") <= 8, 'a small gap between the party and the card'
        for vw, vh in ((320, 568), (w, h)):
            pg.set_viewport_size({'width': vw, 'height': vh}); pg.wait_for_timeout(200)
            fit = pg.evaluate("""()=>[...document.querySelectorAll('.slot-cell')].map(c=>{const r=e=>e.getBoundingClientRect(),b=r(c),x=c.querySelector('[data-leave]'),q=x&&r(x),p=r(c.querySelector('.si'));
                return [b.left>=0&&b.right<=innerWidth,!q||q.width>=32&&q.height>=32,!q||[...c.querySelectorAll('.sn,.sl')].every(t=>r(t).top>=q.bottom),document.elementFromPoint(p.left+p.width/2-4,p.top+p.height/2).closest('.slot')===c.querySelector('.slot')]})""")
            assert len(fit) == 5 and all(all(x) for x in fit), (vw, fit)
        cross('g3').click(); cross('g4').focus(); assert 'Убрать из отряда' in cross('g4').get_attribute('aria-label'); pg.keyboard.press('Enter'); assert saved()['party'] == ['me', 'g1', 'g2']
        # the one who left last stands first in the list of «+», then the one before; «Заменить» opens the same list
        listed = lambda: pg.locator('.compbag-pick [data-candidate]').evaluate_all('(n)=>n.map(x=>x.dataset.candidate)')
        slot('g2').click(); pg.locator('[data-replace="g2"]').click(); assert pg.locator('.compbag-pick[open]').is_visible() and pg.locator('.compbag-pick [data-remove]').count() == 0, 'the cross removes, the old button is gone'; assert listed()[:2] == ['g4', 'g3']; pg.locator('.compbag-pick [data-candidate="g3"]').click(); assert saved()['party'] == ['me', 'g1', 'g3']
        cross('g3').click(); pg.locator('#slots [data-empty-slot="2"]').click(); assert listed()[0] == 'g3', listed(); pg.locator('.compbag-pick [data-candidate="g3"]').click(); assert saved()['party'] == ['me', 'g1', 'g3']
        tab('map'); pick_quest(pg, 'hogger'); pg.locator('#q-fight').click(); pg.locator('#battle').wait_for(state='visible')

        # taken quests of other zones: at the foot of the journal with the place; the window opens and leads there
        enter(hero(q={'ef_deed': 1, 'wf_pie': 2}), speed=FAST); open_journal(); heads = pg.locator('#jl .jgh').all_inner_texts(); assert heads[-1] == 'В других зонах', heads
        rows = pg.locator('#jl > *').evaluate_all("(n)=>{const i=n.findIndex(x=>x.textContent==='В других зонах');return n.slice(i+1).map(x=>x.dataset.q+': '+x.querySelector('small').textContent)}")
        assert rows == ['ef_deed: Сдать: Владение Янсена, Западный край', 'wf_pie: Сдать: ' + rows[1].split('Сдать: ')[1]] and rows[1].endswith('Западный край'), rows
        assert pg.locator('#jl .jq small').count() == 2, 'quests of this zone stay as they were'
        pg.locator('#jl [data-q="ef_deed"]').scroll_into_view_if_needed(); shot('journal'); pg.locator('#jl [data-q="ef_deed"]').click(); assert 'Хмуроброва' in pg.locator('#jd h3').inner_text()
        pg.locator('#q-go').click(); pg.wait_for_function("(k)=>{const h=JSON.parse(localStorage.getItem(k)).chars[0];return h.zone==='westfall'&&h.q.ef_deed!==1}", arg=KEY, timeout=60000)
        enter(hero(level=8, zone='stranglethorn', at=None, q={'hogger': 1})); open_journal(); assert pg.locator('#jl [data-q]').evaluate_all('(n)=>n.map(x=>x.dataset.q)') == ['hogger'], 'a zone without quests of its own'

        # a lost solo fight: the advice fits the hero
        def lost(h, who=None):
            enter(h, who, FAST); pg.evaluate(LOSE); pick_quest(pg, 'gold_dust'); pg.locator('#q-fight').click(); pg.locator('#result').wait_for(state='visible', timeout=60000)
            tip = pg.locator('#result').inner_text(); assert 'Поражение' in tip and 'танк' not in tip and 'лекар' not in tip.lower(), tip; return tip
        q = {'gold_dust': 1}
        assert re.search(r'Ты был ранен: здоровья [2-6]\d%', lost(hero(q=q), {'me': {'hp': 0.2, 'mana': 1}})), 'he heals a little on the way'
        assert 'оружие сильнее' in lost(hero(q=q, items={str(AXE): 1, '2089': 1}, gear={'mainhand': 2089}))
        assert 'В сумке есть щит' in lost(hero(q=q, items={str(AXE): 1, '2089': 1, str(SHIELD): 1})); shot('advice')
        assert 'нужно одноручное оружие' in lost(hero(q=q, items={str(AXE): 1, str(SHIELD): 1}))
        assert 'лечебное зелье' in lost(hero(q=q, items={str(AXE): 1, str(POTION): 1}))
        t = lost(hero(q=q)); assert 'задания' not in t and all('прочности' in x for x in pg.locator('#result .res-body > .hint').all_inner_texts()), 'nothing to say, nothing said but the wear of a death'

        # an old save: food and drink come first in the one row; food and potions of the slots ran out: the best of the same kind from the bag takes the slot for good (owner 2026-12-30)
        food = pg.locator('#w-head .vit-food'); toast = pg.locator('#gtoast.on.acts'); acts = lambda: toast.locator('button').all_inner_texts(); bag = pg.locator('#az-con-bag')
        enter(hero(meals=[BREAD, 0], slots=[POTION, 0, 0, 0], items={str(AXE): 1, str(MUFFIN): 4, '4540': 2, str(POTION2): 2}), {'me': {'hp': 0.2, 'mana': 1}})
        food.locator('.vit-buff').wait_for(); s = saved(); assert s['items'][str(MUFFIN)] == 3 and s['items']['4540'] == 2 and s['slots'] == [MUFFIN, 0, POTION2, 0, 0, 0] and 'meals' not in s, s
        pg.wait_for_timeout(1500); assert toast.count() == 0, 'food and a potion work'
        tab('party'); pg.locator('.az-modes button', has_text='Состав').first.click(); assert 'в сумке 2' in pg.locator('.pt-card:visible [data-con-slot="2"]').get_attribute('aria-label')
        # nothing in the slots: no lasting button on the map; below 35% of health a short notice adds food and a potion, once for a fall
        enter(hero(meals=[0, 0], items={str(AXE): 1, str(MUFFIN): 1, str(POTION): 1})); pg.wait_for_timeout(1500); assert not pg.locator('#w-head button').count() and toast.count() == 0, 'full health'
        enter(hero(meals=[0, 0], items={str(AXE): 1, str(MUFFIN): 1, str(POTION): 1}), {'me': {'hp': 0.2, 'mana': 1}}); toast.wait_for(); assert acts() == ['Добавить еду', 'Добавить зелье'], acts(); pg.wait_for_timeout(500); shot('low-health')
        r = toast.bounding_box(); assert r['x'] >= 0 and r['x'] + r['width'] <= w and all(x.bounding_box()['height'] >= 44 for x in toast.locator('button').all())
        toast.locator('button').last.click(); assert bag.is_visible() and toast.count() == 0; bag.locator('[data-con-item="%d"]' % POTION).click(); bag.locator('[data-con-put]').click(); assert saved()['slots'][0] == POTION
        hidden = pg.locator('#gtoast'); assert hidden.evaluate("(e)=>e.inert&&getComputedStyle(e).pointerEvents==='none'"); pg.wait_for_timeout(1500); assert toast.count() == 0, 'once for a fall'
        enter(hero(meals=[BREAD, 0]), {'me': {'hp': 0.2, 'mana': 1}}); toast.wait_for(); assert acts() == ['К торговцу за едой']; until(pg, lambda: toast.count() == 0, 'it leaves by itself', 15)
        enter(hero(meals=[BREAD, 0]), {'me': {'hp': 0.2, 'mana': 1}}); toast.locator('button').click(); assert pg.locator('dialog.az-mf-dialog').is_visible()
        enter(hero(meals=[0, 0], party=['me', 'g4']), {'me': {'hp': 0.2, 'mana': 1}}); pg.wait_for_timeout(1500); assert toast.count() == 0, 'the mage of the party feeds everybody'
        enter(hero(meals=[BREAD, 0], q={'gold_dust': 1}), {'me': {'hp': 0.2, 'mana': 1}}, FAST); toast.wait_for(); pick_quest(pg, 'gold_dust'); pg.locator('#q-fight').click(); pg.locator('#battle').wait_for(state='visible'); assert toast.count() == 0, 'not over a fight'

        # the skip of a dungeon run is switched in «Ещё» → «Тест» only, never in the window of the quest, opened «Ещё» before or not
        dungeon = dict(zone='westfall', at='moonbrook', q={'dungeon:deadmines': 1, 'db4': 3})
        enter(hero(**dungeon)); pick_quest(pg, 'dungeon:deadmines'); assert pg.locator('#q-fight').is_visible() and not pg.locator('#runopts').is_visible() and pg.locator('#qsheet #chk-test').count() == 0
        pg.locator('#qclose').click(); tab('more'); assert pg.locator('#chk-allq').is_visible() and pg.locator('#tav-give').is_visible() and not pg.locator('[data-test-hero]').count() and pg.locator('#chk-test').is_visible() and not pg.locator('#chk-test').is_checked()
        assert 'Автопробег подземелий (тест)' in pg.locator('label:has(#chk-test)').inner_text()
        pg.locator('#chk-test').check(); tab('map'); pick_quest(pg, 'dungeon:deadmines'); assert pg.locator('#skipbtn').is_visible() and pg.locator('#qsheet #chk-test').count() == 0; pg.locator('#qclose').click()
        enter(hero(**dungeon), testClear=True); pick_quest(pg, 'dungeon:deadmines'); assert pg.locator('#skipbtn').is_visible() and pg.locator('#qsheet #chk-test').count() == 0; pg.locator('#qclose').click()
        tab('more'); pg.locator('#chk-test').uncheck(); tab('map'); pick_quest(pg, 'dungeon:deadmines'); assert not pg.locator('#runopts').is_visible()

        # a test hero made before the buttons were taken out stays and opens
        enter(hero(id='old-test', name='Тест 20')); assert saved()['name'] == 'Тест 20' and 'Тест 20' in pg.locator('#w-head').inner_text()

        # the open journal lies over the gathering mark; the card of a companion tells the bonus of the code
        enter(hero(level=8, q={'fargo': 1}, at='fargo')); open_journal(); pg.locator('.az-gather').first.wait_for(state='attached')
        over = pg.evaluate("()=>{const j=document.querySelector('#journal').getBoundingClientRect(),g=document.querySelector('.az-gather').getBoundingClientRect(),x=g.x+g.width/2,y=g.y+g.height/2;return [x>j.left&&x<j.right&&y>j.top&&y<j.bottom,!!document.elementFromPoint(x,y)?.closest('#journal')]}")
        assert over[0] == over[1] and over[0] == (name == 'phone'), over
        enter(hero(party=['me', 'g2'], tav={'st': 0, 'coll': dict(MATES, g2=dict(MATES['g2'], k=2))})); tab('party'); pg.locator('#slots [data-sel="g2"]').click(); assert 'Снаряжение +2%' in pg.locator('.pt-card:visible').inner_text(), 'the second star'
        print('ok', name); c.close()
    assert not errors, errors
    b.close()
srv.shutdown()
print('Player guidance browser test passed: party, journal, advice, food and potions, dungeon skip, map marks and the bonus of stars.')
