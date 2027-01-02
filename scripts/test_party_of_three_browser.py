"""A quest for three with a party of five, the advice after a lost group fight, what the consumables gave and the notice with two buttons.
The combined build, phone 390x844 and desktop 1366x768, isolated synthetic saves. Frames: test-results/party-of-three."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from lib_journal import pick_quest
from browser_test_page import game_clock, play_until, serve, settle, shown, still

srv = serve()
URL = 'http://127.0.0.1:%d/combined.html?testentry=1' % srv.server_port
KEY = 'azeroth-arms-hero-v1'
OUT = Path('test-results/party-of-three'); OUT.mkdir(parents=True, exist_ok=True)
SEED = "(d)=>{const h=d.h;h.hxp.me=Battle.xpAt(h.level);Object.keys(h.tav.coll).forEach(k=>h.hxp[k]=Battle.xpAt(d.low.includes(k)?h.level-4:h.level));if(d.who)h.vitals={at:Date.now(),who:d.who};localStorage.clear();localStorage.setItem(d.k,JSON.stringify({chars:[h],cur:h.id,hardcoreTold:true,sound:false,compAll:false,allQ:false}))}"
# Every real fight goes the way the check needs: who fought is kept in window.__fights; the numbers of the fight are not the point here.
HOOK = """(d)=>{window.__fights=window.__fights||[];window.__how=d;if(window.__hooked)return;window.__hooked=true;const o=Battle.createBattle;Battle.createBattle=function(a){const s=o.call(this,Object.assign({},a,{seed:7}));/* the same foes and the same fight every run */if(a.encounter==='test')return s;const w=window.__how;
 window.__fights.push(a.party.map(p=>p.key));window.__last=s;
 if(w.win)s.enemies.forEach(e=>{e.hp=1;e.atk=0});
 else{s.heroes.forEach(h=>{h.healPow=0;h.hp=w.items?Math.round(h.maxHp*.3):!w.first?1:h.pkey===w.first?1:h.maxHp;if(h.pkey===w.first)h.effects.push({kind:'dot',flat:999,mult:1,sec:30,dur:30,src:s.enemies[0].id,name:'Яд',school:'nature'});if(!w.items)h.items=[];if(w.dry&&h.role==='heal')Object.defineProperty(h,'mana',{get:()=>0,set(){},enumerable:true});else if(h.maxMana)h.maxMana=h.mana=99999});
  s.enemies.forEach(e=>{e.maxHp=e.hp=9999999;e.atk=w.items?20:w.first?80/s.enemies.length:99999;e.level=w.level||s.heroes[0].level})}
 return s}}"""
mate = lambda cls, sp, name: {'cls': cls, 'n': name, 'sp': sp, 'br': 0, 'r': 0, 'k': 1, 'race': 'human', 't': 1}
PRIEST, TANK, PALADIN, MAGE, ROGUE, TANK2 = 'g1', 'g2', 'g3', 'g4', 'g5', 'g6'
MATES = {PRIEST: mate('priest', 'holy', 'Мирелла'), TANK: mate('warrior', 'prot', 'Торбин'), PALADIN: mate('paladin', 'holy', 'Альрик'), MAGE: mate('mage', 'fire', 'Ианта'), ROGUE: mate('rogue', 'combat', 'Валира'), TANK2: mate('warrior', 'prot', 'Бранн')}
AXE, POTION, SCROLL = 5194, 858, 955
only = lambda *k: {'st': 0, 'coll': {x: MATES[x] for x in k}}

def hero(**more):
    return dict({'id': 'three-1', 'name': 'Проверка', 'race': 'human', 'cls': 'warrior', 'level': 20, 'xpCurve': 2, 'hxp': {}, 'party': ['me', MAGE, PRIEST, ROGUE, TANK], 'specs': {'me': 'arms'}, 'items': {str(AXE): 1}, 'gear': {'mainhand': AXE},
                 'money': 0, 'q': {'hogger': 1}, 'zone': 'elwynn', 'at': 'fedge', 'intro': {'elwynn': 1, 'westfall': 1}, 'onboarding': False, 'starterKit': 1, 'starterMeals': 1, 'tav': only(PRIEST, TANK, PALADIN, MAGE, ROGUE)}, **more)

with sync_playwright() as p:
    b = p.chromium.launch(); errors = []
    for name, w, h in (('phone', 390, 844), ('desktop', 1366, 768)):
        c = b.new_context(viewport={'width': w, 'height': h}); pg = game_clock(c.new_page()); pg.set_default_timeout(8000)
        pg.on('pageerror', lambda e: errors.append(str(e))); pg.route('https://**/*', lambda r: r.abort()); pg.goto(URL, wait_until='load', timeout=180000)
        saved = lambda: pg.evaluate("(k)=>JSON.parse(localStorage.getItem(k)).chars[0]", KEY)
        shot = lambda n: pg.screenshot(path=str(OUT / ('%s-%s.png' % (n, name))))
        fights = lambda: pg.evaluate('window.__fights')
        who = lambda: pg.locator('#q-who').inner_text().replace('\xa0', ' ')
        def come(speed='&testspeed=256&testwalk=8'):
            pg.goto(URL + speed, wait_until='load'); pg.locator('#pa-enter').click(); pg.locator('#sel-enter').click(); pg.locator('#bnav').wait_for(state='visible')
        def enter(hr, who=None, low=(), **k):
            pg.evaluate(SEED, {'h': hr, 'k': KEY, 'who': who, 'low': list(low)}); come(**k)
        def fight(how, quest='hogger'):
            pg.evaluate(HOOK, how); who() if settle(pg).locator('#q-who').is_visible() else pick_quest(pg, quest); pg.locator('#q-fight').click(); done()
        def done():
            play_until(pg, pg.locator('#result').is_visible, 'the end of the fight', step=500); return pg.locator('#result').inner_text().replace('\xa0', ' ')
        def quest(k='hogger'):
            if not settle(pg).locator('#q-who').is_visible(): pick_quest(pg, k)
            return who().strip()
        def back():
            pg.locator('#back').click(); shown(pg.locator('#w-map'))
            play_until(pg, lambda: not pg.locator('#mapui .wcap').count(), 'the way to the body') # a lost fight: the spirit runs to the body (script-06/187)
        def again(): # the same quest from the body
            back(); quest(); pg.locator('#q-fight').click()
        def shut():
            if settle(pg).locator('#qclose').is_visible(): pg.locator('#qclose').click()
        def tab(t):
            shut(); pg.locator('#bnav [data-tab="%s"]' % t).click()

        # five go to a quest for three: the hero, the tank and the healer fight at once, the whole party stays in the save
        five = ['me', MAGE, PRIEST, ROGUE, TANK]; three = ['me', PRIEST, TANK]
        enter(hero()); assert quest() == 'Пойдут: Проверка, Мирелла — лекарь, Торбин — танк', who(); settle(pg); shot('quest')
        shut(); fight({'win': 1}); assert fights() == [three], fights(); assert saved()['party'] == five
        assert 'лекар' not in pg.locator('#result .hint').all_inner_texts().__str__() and pg.locator('#teamfix').count() == 0, 'no advice after a victory'
        if pg.locator('#nextfight').count(): pg.locator('#nextfight').click(); done(); assert fights() == [three, three], fights()
        back(); tab('party'); assert pg.locator('#slots [data-leave]').count() == 4, 'the whole party is back'
        # a page closed in the middle of a fight and in the middle of the choice keeps the party
        enter(hero(), speed='&testspeed=4'); pg.evaluate(HOOK, {'first': 'none'}); pick_quest(pg, 'hogger'); pg.locator('#q-fight').click(); shown(pg.locator('#battle')); come(); assert saved()['party'] == five
        s = saved(); assert not {MAGE, ROGUE} & set(s.get('vitals', {}).get('who', {})), 'those who stayed are not hurt'
        pick_quest(pg, 'hogger'); pg.locator('#q-party').click(); assert pg.locator('#slots [data-leave]').count() == 2 and 'до 3 героев' in pg.locator('#pick-t').inner_text(); shot('choice')
        # «Сменить состав»: the choice of the player is stronger, for this quest only, and the party stays; «Назад» gives up the change
        pg.locator('#slots [data-leave="%s"]' % PRIEST).click(); pg.locator('#slots [data-empty-slot="2"]').click()
        cards = pg.evaluate("()=>[...document.querySelectorAll('.compbag-pick [data-candidate]')].map(b=>[b.dataset.candidate,+b.querySelector('.compbag-level').textContent,!!b.querySelector('.compbag-back')])"); rest = [c[1] for c in cards[1:]]
        assert cards[0][0] == PRIEST and [c[2] for c in cards] == [True] + [False] * len(rest) and rest == sorted(rest, reverse=True), ('who just left is first and says so, the others by level', cards)
        pg.locator('.compbag-pick [data-candidate="%s"]' % PALADIN).click(); assert saved()['party'] == five, saved()['party']
        pg.locator('#pick-no').click(); assert 'Мирелла' in quest(); pg.locator('#q-party').click()
        pg.locator('#slots [data-leave="%s"]' % PRIEST).click(); pg.locator('#slots [data-empty-slot="2"]').click(); pg.locator('.compbag-pick [data-candidate="%s"]' % PALADIN).click(); pg.locator('#pick-ok').click()
        assert 'Альрик' in quest() and 'Мирелла' not in who(), who(); shut(); fight({}); mine = ['me', TANK, PALADIN]; assert fights() == [mine], fights()
        assert saved()['party'] == five and PALADIN in saved()['vitals']['who'], 'the one taken for the quest is hurt like the others'
        again(); play_until(pg, lambda: len(fights()) == 2, 'the second fight'); done(); assert fights() == [mine, mine]; back(); assert 'Альрик' in quest(); pg.locator('#qclose').click()
        tab('party'); pg.locator('#slots [data-leave="%s"]' % ROGUE).click(); tab('map'); assert 'Мирелла' in quest(), 'the party changed: the game chooses again'
        # the hero is a tank: a healer and a fighter; a healer: a tank and a fighter; a party that fits goes whole
        enter(hero(specs={'me': 'prot'}, party=['me', PALADIN, MAGE, TANK])); assert 'Торбин' not in quest() and 'Альрик — лекарь' in who() and 'Ианта' in who(), who()
        enter(hero(cls='priest', specs={'me': 'holy'}, party=['me', PRIEST, MAGE, TANK], items={}, gear={})); assert 'Мирелла' not in quest() and 'Торбин — танк' in who() and 'Ианта' in who(), who()
        enter(hero(party=['me', MAGE])); assert 'Проверка, Ианта' in quest(), who()

        # one reason of a lost group fight and, where it can be mended, one button
        def lost(hr, how, who=None, low=()):
            enter(hr, who, low); fight(how); t = done(); assert 'Поражение' in t; return ' '.join(t.split())
        t = lost(hero(party=['me', MAGE, TANK, ROGUE], tav=only(MAGE, TANK, ROGUE, PRIEST)), {}); assert 'Не было лекаря' in t, t; b1 = pg.locator('#teamfix'); assert 'Взять: Мирелла' in b1.inner_text() and 'Торбин' not in b1.inner_text(), b1.inner_text(); b1.scroll_into_view_if_needed(); shot('advice')
        assert b1.bounding_box()['height'] >= 44; b1.click(); assert 'На это задание пойдут' in done() and saved()['party'] == ['me', MAGE, TANK, ROGUE]; again(); play_until(pg, lambda: len(fights()) == 2, 'the second fight'); assert PRIEST in fights()[1] and TANK in fights()[1] and len(fights()[1]) == 3, fights()
        t = lost(hero(party=['me', MAGE, TANK], tav=only(MAGE, TANK)), {}); assert 'Не было лекаря' in t and pg.locator('#teamfix').count() == 0
        t = lost(hero(party=['me', PRIEST, MAGE]), {}); assert 'Не было танка' in t and 'Взять: Торбин' in t, t
        t = lost(hero(party=['me', PRIEST, TANK]), {'first': PRIEST}); assert 'Первым погиб лекарь' in t, t
        t = lost(hero(party=['me', PRIEST, TANK], tav=only(PRIEST, TANK, TANK2)), {'first': TANK}, low=(TANK,)); assert 'Первым погиб танк' in t and 'танк 20 ур. Вместо: Торбин' in t, t
        t = lost(hero(party=['me', PRIEST, TANK]), {'first': 'me', 'level': 25}); assert 'Враги выше на 5 ур.' in t, t
        t = lost(hero(party=['me', PRIEST, TANK]), {'dry': 1}); assert 'У лекаря кончилась мана' in t, t
        t = lost(hero(party=['me', PRIEST, TANK]), {}, {k: {'hp': .2, 'mana': 0} for k in ('me', PRIEST, TANK)}); assert 'Отряд был ранен' in t, t  # no mana: with it the priest healed the party on the map before a slow machine came to the fight

        # a dungeon for five: the button puts the companion into the party itself; its window still takes a companion out
        enter(hero(party=['me', MAGE, TANK], tav=only(MAGE, TANK, PRIEST), zone='westfall', at='moonbrook', q={'db4': 3})); pg.evaluate(HOOK, {}); pg.locator('[data-dungeon-entry="deadmines"]').click()
        pg.locator('#dm-lobby [data-dm-slot="1"]').click(); assert pg.locator('.compbag-pick [data-remove]').is_visible(); pg.locator('.compbag-pick [data-close]').click()
        pg.locator('#dm-lobby [data-dm-start]').click(); t = done(); assert 'Не было лекаря' in t and 'Вместо' not in t, t
        pg.locator('#teamfix').click(); assert 'Теперь в отряде' in done() and saved()['party'] == ['me', MAGE, TANK, PRIEST]; back(); pg.locator('#rnext').click(); play_until(pg, lambda: len(fights()) == 2, 'the second fight'); assert fights()[1] == ['me', MAGE, TANK, PRIEST], fights()

        # what the consumables gave, in one line
        enter(hero(slots=[SCROLL, POTION, 0, 0], items={str(AXE): 1, str(SCROLL): 1, str(POTION): 3}, party=['me'], q={'gold_dust': 1}, at='goldshire')); fight({'items': 1}, 'gold_dust'); line = pg.locator('.res-given').inner_text(); assert 'Расходники: ' in line and '+4 к интеллекту' in line and 'здоровья' in line, line
        pg.locator('.res-given').scroll_into_view_if_needed(); shot('consumables'); print(name, line)

        # the notice with two buttons: one row
        for vw in ((360, 390) if name == 'phone' else (w,)):
            pg.set_viewport_size({'width': vw, 'height': h}); enter(hero(party=['me'], meals=[0, 0], items={str(AXE): 1, '4542': 1, str(POTION): 1}), {'me': {'hp': 0.2, 'mana': 1}}); t = pg.locator('#gtoast.on.acts'); shown(t); still(t)
            # rounded: while the notice slides in, a button of 44 px measures 43.999996
            r = [x.bounding_box() for x in t.locator('button').all()]; assert len(r) == 2 and abs(r[0]['y'] - r[1]['y']) < 2 and min(round(x['height'], 2) for x in r) >= 44 and t.bounding_box()['x'] >= 0 and t.bounding_box()['height'] < 125, (vw, r, t.bounding_box(), t.inner_text())
        shot('notice'); print('ok', name); c.close()
    assert not errors, errors
    b.close()
srv.shutdown()
print('Party of three browser test passed: who goes, the choice, the save, advice, consumables and the notice.')
