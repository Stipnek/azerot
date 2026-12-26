"""What the game answers to a player (playthrough 2026-12-25): the combined build, phone 390x844 and desktop 1366x768, isolated synthetic saves.
A party too large for the quest opens the choice of the party; a tap on a companion opens his card; taken quests of other zones stay at the foot of the journal;
the advice after a lost solo fight is about the hero; food and potions that ran out are replaced from the bag, and the map says when nothing is left; the skip of a
dungeon run is not offered to a player; the marks of the map stay under the open journal; the tavern names the real bonus. Frames: test-results/player-guidance."""
import functools, http.server, threading
from pathlib import Path
from playwright.sync_api import sync_playwright
from lib_journal import pick_quest

class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory='preview')); threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = 'http://127.0.0.1:%d/combined.html' % srv.server_port
KEY = 'azeroth-arms-hero-v1'
OUT = Path('test-results/player-guidance'); OUT.mkdir(parents=True, exist_ok=True)
SEED = "(d)=>{const h=d.h;h.hxp.me=Battle.xpAt(h.level);Object.keys(h.tav.coll).forEach(k=>h.hxp[k]=Battle.xpAt(h.level));if(d.who)h.vitals={at:Date.now(),who:d.who};localStorage.clear();localStorage.setItem(d.k,JSON.stringify(Object.assign({chars:[h],cur:h.id,hardcoreTold:true,sound:false,compAll:false,allQ:false},d.save)))}"
# Every real fight is lost at once: the advice is read, not the balance.
LOSE = "()=>{const o=Battle.createBattle;Battle.createBattle=function(a){const s=o.apply(this,arguments);if(a.encounter!=='test'){s.heroes.forEach(h=>{h.hp=1;h.items=[]});s.enemies.forEach(e=>{e.maxHp=e.hp=99999;e.atk=9999;e.level=Math.min(e.level,s.heroes[0].level)})}return s}}"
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
        FAST = '?testspeed=256'

        # five go to a quest for three: the party opens and says so; a tap shows the card, only its button takes the companion out
        enter(hero(party=['me', 'g1', 'g2', 'g3', 'g4'], q={'hogger': 1}, at='fedge'), speed=FAST); pick_quest(pg, 'hogger'); pg.locator('#q-fight').click()
        assert pg.locator('#pick').is_visible() and 'до 3 героев' in pg.locator('#msg').inner_text(), pg.locator('#msg').inner_text(); shot('party')
        card = pg.locator('dialog[open]')
        for k in ('g3', 'g4'):
            before = saved()['party']; pg.locator('#slots [data-sel="%s"]' % k).click(); assert saved()['party'] == before and card.is_visible(), 'a tap only looks'
            if k == 'g3': shot('card'); card.locator('.ui-close').click(); assert saved()['party'] == before; pg.locator('#slots [data-sel="%s"]' % k).click()
            card.locator('[data-leave]').click(); assert not card.count() and k not in saved()['party'], saved()['party']
        pg.locator('#pick-ok').click(); pg.locator('#q-fight').click(); pg.locator('#battle').wait_for(state='visible')

        # taken quests of other zones: at the foot of the journal with the place; the window opens and leads there
        enter(hero(q={'ef_deed': 1, 'wf_pie': 2}), speed=FAST); open_journal(); heads = pg.locator('#jl .jgh').all_inner_texts(); assert heads[-1] == 'В других зонах', heads
        rows = pg.locator('#jl > *').evaluate_all("(n)=>{const i=n.findIndex(x=>x.textContent==='В других зонах');return n.slice(i+1).map(x=>x.dataset.q+': '+x.querySelector('small').textContent)}")
        assert rows == ['ef_deed: Сдать: Ферма Хмуроброва, Западный край', 'wf_pie: Сдать: ' + rows[1].split('Сдать: ')[1]] and rows[1].endswith('Западный край'), rows
        assert pg.locator('#jl .jq small').count() == 2, 'quests of this zone stay as they were'
        pg.locator('#jl [data-q="ef_deed"]').scroll_into_view_if_needed(); shot('journal'); pg.locator('#jl [data-q="ef_deed"]').click(); assert 'Хмуроброва' in pg.locator('#jd h3').inner_text()
        pg.locator('#q-go').click(); pg.wait_for_function("(k)=>{const h=JSON.parse(localStorage.getItem(k)).chars[0];return h.zone==='westfall'&&h.q.ef_deed!==1}", arg=KEY, timeout=60000)
        enter(hero(level=8, zone='stranglethorn', at=None, q={'hogger': 1})); open_journal(); assert pg.locator('#jl [data-q]').evaluate_all('(n)=>n.map(x=>x.dataset.q)') == ['hogger'], 'a zone without quests of its own'

        # a lost solo fight: the advice fits the hero
        def lost(h, who=None):
            enter(h, who, FAST); pg.evaluate(LOSE); pick_quest(pg, 'gold_dust'); pg.locator('#q-fight').click(); pg.locator('#result').wait_for(state='visible', timeout=60000)
            tip = pg.locator('#result').inner_text(); assert 'Поражение' in tip and 'танк' not in tip and 'лекар' not in tip.lower(), tip; return tip
        q = {'gold_dust': 1}
        assert 'вышел в бой раненым' in lost(hero(q=q), {'me': {'hp': 0.2, 'mana': 1}})
        assert 'оружие сильнее' in lost(hero(q=q, items={str(AXE): 1, '2089': 1}, gear={'mainhand': 2089}))
        assert '«Стиль боя» → «Щит»' in lost(hero(q=q, items={str(AXE): 1, '2089': 1, str(SHIELD): 1})); shot('advice')
        assert 'нужно одноручное оружие' in lost(hero(q=q, items={str(AXE): 1, str(SHIELD): 1}))
        assert 'лечебное зелье' in lost(hero(q=q, items={str(AXE): 1, str(POTION): 1}))
        assert 'задания полегче' in lost(hero(q=q))

        # food and potions of the slots ran out: the bag gives the best of the same kind, the choice of the player stays in the save
        food = pg.locator('#w-head .vit-food'); out = food.locator('.vit-out')
        enter(hero(meals=[BREAD, 0], slots=[POTION, 0, 0, 0], items={str(AXE): 1, str(MUFFIN): 4, '4540': 2, str(POTION2): 2}), {'me': {'hp': 0.3, 'mana': 1}})
        food.locator('.vit-buff').wait_for(); s = saved(); assert s['items'][str(MUFFIN)] == 3 and s['items']['4540'] == 2 and s['meals'] == [BREAD, 0] and s['slots'][0] == POTION, s; assert out.count() == 0, food.inner_text()
        tab('party'); pg.locator('.az-modes button', has_text='Состав').first.click(); assert 'в сумке 2' in pg.locator('.pt-card:visible [data-con-slot="0"]').get_attribute('aria-label')
        enter(hero(meals=[BREAD, 0], slots=[POTION, 0, 0, 0])); assert [x.strip() for x in out.all_inner_texts()] == ['Еда кончилась', 'Зелье кончилось'], out.all_inner_texts(); shot('food-out')
        assert out.first.bounding_box()['x'] + out.first.bounding_box()['width'] <= w; out.first.click(); bag = pg.locator('#az-con-bag'); assert bag.is_visible(); bag.locator('[data-con-put]').click(); assert saved()['meals'] == [0, 0]
        enter(hero(meals=[0, 0], items={str(AXE): 1, str(MUFFIN): 1})); assert [x.strip() for x in out.all_inner_texts()] == ['Выбери еду']
        enter(hero(meals=[0, 0], party=['me', 'g4'])); assert out.count() == 0, 'the mage of the party feeds everybody'

        # the skip of a dungeon run is for checks only; a save that already has it can turn it off
        dungeon = dict(zone='westfall', at='moonbrook', q={'dungeon:deadmines': 1, 'db4': 3})
        enter(hero(**dungeon)); pick_quest(pg, 'dungeon:deadmines'); assert pg.locator('#q-fight').is_visible() and not pg.locator('#runopts').is_visible() and pg.locator('#qsheet #chk-test').count() == 0
        pg.locator('#qclose').click(); tab('more'); assert pg.locator('#chk-allq').is_visible() and not pg.locator('#chk-test').is_visible()
        enter(hero(**dungeon), testClear=True); pick_quest(pg, 'dungeon:deadmines'); assert pg.locator('#skipbtn').is_visible(); pg.locator('#qclose').click()
        tab('more'); pg.locator('#chk-test').uncheck(); tab('map'); pick_quest(pg, 'dungeon:deadmines'); assert not pg.locator('#runopts').is_visible()

        # the open journal lies over the gathering mark; the tavern tells the bonus of the code
        enter(hero(level=8, q={'fargo': 1}, at='fargo')); open_journal(); pg.locator('.az-gather').first.wait_for(state='attached')
        over = pg.evaluate("()=>{const j=document.querySelector('#journal').getBoundingClientRect(),g=document.querySelector('.az-gather').getBoundingClientRect(),x=g.x+g.width/2,y=g.y+g.height/2;return [x>j.left&&x<j.right&&y>j.top&&y<j.bottom,!!document.elementFromPoint(x,y)?.closest('#journal')]}")
        assert over[0] == over[1] and over[0] == (name == 'phone'), over
        assert '+1% к комплекту' in pg.locator('.tav-rule').text_content() and '1,25' not in pg.locator('.tav-rule').text_content()
        print('ok', name); c.close()
    assert not errors, errors
    b.close()
srv.shutdown()
print('Player guidance browser test passed: party, journal, advice, food and potions, dungeon skip, map marks and tavern text.')
