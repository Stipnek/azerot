"""The druid keeps the form the player chose (owner 2027-01-01: «если игрок выбрал кошку, только кошка»), the combined build, a phone and a computer, isolated synthetic saves:
1) the cat loses alone: under the advice a button changes the form to the bear at once, it is saved; Balance gets «Драться медведем»; the bear and a druid without the Bear Form quest get no button;
2) on the way the caption says how much faster the hero goes, and the walk is that much shorter: Feline Swiftness +30%, Travel Form +40%, nothing without them;
3) «Отряд»: Balance has three buttons (spells or the owl, the bear, the cat), Restoration two, the second tap takes its choice off; levels and the quest lock them; the choice is saved and reaches the battle.
python3 scripts/build_combined_preview.py && python3 scripts/test_druid_choice_browser.py"""
from pathlib import Path
from playwright.sync_api import sync_playwright
from browser_test_page import game_clock, later, open_tab, play_until, serve, settle, shown
from lib_journal import pick_quest

srv = serve(); URL, KEY = 'http://127.0.0.1:%d/combined.html?ambush=0' % srv.server_port, 'azeroth-arms-hero-v1'
QUEST, FAR = 'gold_dust', {'at': 'fedge', 'q': {'gold_dust': 2}}  # far from the one who takes it
OUT = Path('test-results/druid-choice'); OUT.mkdir(parents=True, exist_ok=True)
SPY = "(()=>{window.__walks=[];const a=Element.prototype.animate;Element.prototype.animate=function(k,o){if(this.id==='me')__walks.push(o.duration);return a.call(this,k,o)}})()"
WEAK = "()=>{const make=Battle.createBattle;Battle.createBattle=function(a){const s=make.apply(this,arguments);if(a.encounter!=='test')s.heroes.forEach(h=>{h.hp=1;h.dodgeBase=h.parryBase=-9;h.mana=0}),s.enemies.forEach(e=>{e.hp*=99;e.maxHp*=99});return s}}"
OWL = {'impwrath': 5, 'impmoonfire': 5, 'natreach': 2, 'improots': 3, 'vengeance': 5, 'natgrace': 1, 'moonglow': 3, 'impstarfire': 1, 'moonfury': 5, 'moonkin': 1}
SWIFT = {'ferocity': 5, 'feralaggr': 5, 'felineswift': 2}


def hero(spec, level=24, talents=None, **more):
    return dict({'id': 'dc-1', 'name': 'Онну', 'race': 'nelf', 'cls': 'druid', 'level': level, 'xpCurve': 2, 'hxp': {}, 'party': ['me'], 'specs': {'me': spec}, 'talentsV': 2, 'specTalents': {spec: talents or {}}, 'bear': 1, 'items': {}, 'gear': {}, 'money': 0,
                 'q': {'gold_dust': 1}, 'zone': 'elwynn', 'at': 'goldshire', 'intro': {'elwynn': 1, 'westfall': 1}, 'onboarding': False, 'starterKit': 1, 'starterMeals': 1, 'tav': {'st': 0, 'coll': {}}}, **more)


try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        for name, w, h in (('phone', 390, 844), ('desktop', 1366, 768)):
            pg = game_clock(b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2).new_page()); errors = []; pg.set_default_timeout(20000)
            pg.on('pageerror', lambda e: errors.append(str(e))); pg.route('https://**/*', lambda r: r.abort()); pg.add_init_script(SPY)

            def enter(hr, test=''):
                pg.goto(URL + test, wait_until='load', timeout=180000); pg.evaluate("(d)=>{d.h.hxp.me=Battle.xpAt(d.h.level);localStorage.clear();localStorage.setItem(d.k,JSON.stringify({chars:[d.h],cur:d.h.id,hardcoreTold:true,sound:false,allQ:true}))}", {'k': KEY, 'h': hr})
                pg.reload(wait_until='load'); pg.locator('#pa-enter').click(); pg.locator('#sel-enter').click(); pg.locator('#bnav [data-tab="map"]').click(); settle(pg)
            spec = lambda: pg.evaluate("(k)=>JSON.parse(localStorage.getItem(k)).chars[0].specs.me", KEY)

            prep = lambda: pg.evaluate("(k)=>(JSON.parse(localStorage.getItem(k)).chars[0].prep||{}).me", KEY)

            def lose(hr):
                enter(hr, '&testspeed=256'); pg.evaluate(WEAK); pick_quest(pg, QUEST); pg.locator('#q-fight').click()
                play_until(pg, pg.locator('#result').is_visible, 'the end of the fight', step=500); later(pg, 300); assert 'Поражение' in pg.locator('#result').inner_text(); return pg.locator('#teamfix')
            fix = lose(hero('cat')); assert fix.inner_text() == 'Сменить облик на медведя' and 'Медведь крепче' in pg.locator('#result').inner_text(); box = fix.bounding_box(); assert box['height'] >= 44 and box['x'] >= 0 and box['x'] + box['width'] <= w, box
            pg.screenshot(path=str(OUT / ('lost-%s.png' % name))); fix.click(); assert 'Облик: медведь' in pg.locator('#result').inner_text() and spec() == 'bear' and not fix.count()
            fix = lose(hero('balance')); assert fix.inner_text() == 'Драться медведем'; fix.click(); assert 'Облик: медведь' in pg.locator('#result').inner_text() and prep() == {'form': 'bear'} and spec() == 'balance' and not fix.count()
            for other in (hero('bear'), hero('balance', prep={'me': {'form': 'bear'}}), hero('cat', bear=0), hero('balance', bear=0)): assert lose(other).count() == 0, other['specs']

            cards = pg.locator('.pt-card:visible [data-cprep="form"]'); pick = lambda v: pg.locator('.pt-card:visible [data-cprep="form"][data-v="%s"]' % v)
            on = lambda: pg.evaluate("()=>[...document.querySelectorAll('[data-cprep=\"form\"]')].filter(x=>x.offsetParent&&x.getAttribute('aria-checked')==='true').map(x=>x.dataset.v)")
            def party(hr):
                enter(hr); open_tab(pg, 'party'); pg.locator('.az-modes button', has_text='Состав').first.click(); later(pg, 200); return cards.all_inner_texts()
            assert [x.strip() for x in party(hero('balance'))] == ['Заклинания', 'Медведь', 'Кошка'] and on() == ['own'], cards.all_inner_texts()
            for v in ('cat', 'bear', 'own', 'cat'): pick(v).click(); assert on() == [v]
            assert prep() == {'form': 'cat'}; pick('cat').scroll_into_view_if_needed(); pg.screenshot(path=str(OUT / ('form-balance-%s.png' % name)))
            pg.evaluate("()=>{const o=Battle.createBattle;Battle.createBattle=function(a){const s=o.apply(this,arguments);if(a.encounter!=='test')window.__me=[s.heroes[0].beast,s.heroes[0].form];return s}}")
            pg.locator('#bnav [data-tab="map"]').click(); pick_quest(pg, QUEST); pg.locator('#q-fight').click(); play_until(pg, lambda: pg.evaluate('()=>!!window.__me'), 'the fight', step=200); assert pg.evaluate('()=>window.__me') == ['cat', 'catform']
            assert party(hero('balance', 42, OWL))[0].strip() == 'Совух'; pg.screenshot(path=str(OUT / ('form-owl-%s.png' % name)))
            assert [x.strip() for x in party(hero('resto'))] == ['Медведь', 'Кошка'] and on() == []; pick('bear').click(); assert on() == ['bear']; pick('bear').scroll_into_view_if_needed(); pg.screenshot(path=str(OUT / ('form-resto-%s.png' % name))); pick('bear').click(); assert on() == []
            party(hero('balance', 16)); assert not pick('bear').is_disabled() and pick('cat').is_disabled() and 'с 20 ур.' in pick('cat').inner_text()
            party(hero('balance', bear=0)); assert pick('bear').is_disabled() and 'задание' in pick('bear').inner_text()
            assert party(hero('cat')) == [], 'the feral druid has his own buttons'

            ways = {}
            for key, hr, text in (('plain', hero('cat', **FAR), ''), ('cat', hero('cat', talents=SWIFT, **FAR), 'Облик кошки: скорость +30%'), ('travel', hero('cat', 30, SWIFT, **FAR), 'Походный облик: скорость +40%')):
                enter(hr); pick_quest(pg, QUEST); pg.locator('#q-turn').click(); shown(pg.locator('#me.mw')); later(pg, 200); pace = pg.locator('#mapui .wcap .wpace'); assert (pace.inner_text() if pace.count() else '') == text, (key, text)
                ways[key] = pg.evaluate('()=>__walks[0]'); cap, stop = pg.locator('#mapui .wcap').bounding_box(), pg.locator('[data-walkstop]').bounding_box(); pg.screenshot(path=str(OUT / ('way-%s-%s.png' % (key, name))))
                assert cap['x'] >= 0 and cap['x'] + cap['width'] <= w and stop['x'] + stop['width'] <= cap['x'] + cap['width'] + 1, (cap, stop)
            assert abs(ways['plain'] / ways['cat'] - 1.3) < .01 and abs(ways['plain'] / ways['travel'] - 1.4) < .01, ways
            assert not errors, errors; print('ok', name, {k: round(v) for k, v in ways.items()}); pg.context.close()
        b.close()
finally:
    srv.shutdown()
