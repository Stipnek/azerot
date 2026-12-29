"""Class features between dungeon rooms on the screen (owner 2026-12-08, 2026-12-23): the lobby counts the mage's water, the screen after
a room says who raised whom and that the priest healed the party, and the next fight starts with the raised hero. The fights are cut
short (enemies at 1 health) and the losses are set by hand, only the screens are checked; the rules: test_dungeon_aid.cjs."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from browser_test_page import serve

srv = serve()
URL = 'http://127.0.0.1:%d/combined.html?testspeed=256' % srv.server_port
KEY = 'azeroth-arms-hero-v1'
out = Path('test-results/dungeon-aid'); out.mkdir(parents=True, exist_ok=True)
def hero(party, **o):
    return dict({'id': 'da-1', 'name': 'Проверка', 'race': 'human', 'cls': 'warrior', 'level': 24, 'xpCurve': 2, 'hxp': {}, 'party': ['me'] + party, 'specs': {'me': 'prot'}, 'items': {}, 'gear': {},
            'money': 0, 'q': {}, 'zone': 'westfall', 'at': 'sentinel', 'intro': {'elwynn': 1, 'westfall': 1}, 'onboarding': False, 'starterKit': 1, 'starterMeals': 1, 'tav': {'st': 0, 'coll': {}}}, **o)
# __starts: health at the start of each fight of the party of four (the screens also make one-hero battles to read numbers).
# Enemies of every room, those that a fleeing guard brings too, die at the first blow; `lost` — indexes of the heroes who end the room dead.
SHORT = """(lost)=>{const B=Battle,make=B.createBattle,end=B.endRoom;window.__starts=[];
B.createBattle=function(o){const st=make(o);if(o.party.length===4&&o.encounter!=='test')window.__starts.push(st.heroes.map(h=>Math.round(h.hp)));return st};
const step=B.step;B.step=function(st){if(st.heroes.length>1)st.enemies.forEach(e=>{if(e.hp>1)e.hp=1});return step.apply(this,arguments)};
B.endRoom=function(run,st){st.heroes.forEach((h,i)=>{h.hp=lost.includes(i)?0:Math.max(1,Math.round(h.maxHp*0.2))});const r=end(run,st);window.__aid=(run.aid||[]).map(a=>[a.act,a.spell||'',a.by===undefined?-1:a.by,a.target===undefined?-1:a.target]);return r}}"""
try:
    with sync_playwright() as p:
        b = p.chromium.launch(); errors = []
        # owner 2026-12-29, Deadmines: «открыл журнал боя, статистику — все перемешалось и не могу даже закрыть… выводить отдельно поверх своим и закрывать тапом вне окна»
        def details(pg):
            BOX = "()=>{const r=document.querySelector('#result').getBoundingClientRect();return [r.top,r.height]}"; before = pg.evaluate(BOX); sheet, body = pg.locator('#fightsheet'), pg.locator('#fightsheet-body')
            for what, close in (('log', 'outside'), ('stats', 'cross'), ('log', 'escape')):
                pg.locator('[data-fight-more="%s"]' % what).click(); r = pg.locator('#fightsheet .qs-in').bounding_box(); assert r['height'] > 915 * .8 and r['width'] > 412 * .9 and r['y'] > 8, r
                if what == 'log': assert body.evaluate("e=>{e.firstChild.innerHTML+=e.firstChild.innerHTML.repeat(9);e.scrollTop=1e6;return e.scrollTop}") > 100
                else: pg.locator('#fightsheet [data-bdtab="taken"]').click(); assert pg.locator('#fightsheet [data-bdtab="taken"]').get_attribute('aria-pressed') == 'true'; pg.locator('#fightsheet [data-bdtab="dmg"]').click(); pg.locator('#fightsheet .mrow').first.click()
                assert pg.evaluate(BOX) == before, 'the results under it do not move'; x = pg.locator('#fightsheetclose').bounding_box(); assert x['x'] >= 0 and x['y'] >= 0 and x['x'] + x['width'] <= 412, x
                pg.wait_for_timeout(200); pg.screenshot(path=str(out / ('between-%s.png' % what)))
                if close == 'outside': pg.mouse.click(206, 12)
                elif close == 'cross': pg.locator('#fightsheetclose').click()
                else: pg.keyboard.press('Escape')
                sheet.wait_for(state='hidden', timeout=2000); assert pg.locator('#rnext').is_visible(), close
        def room(party, lost, shot, before=None, **o):
            pg = b.new_context(viewport={'width': 412, 'height': 915}, device_scale_factor=2).new_page()
            pg.on('pageerror', lambda e: errors.append(str(e))); pg.route('https://**/*', lambda r: r.abort())
            pg.goto(URL, wait_until='load', timeout=180000)
            pg.evaluate("(d)=>{const h=d.h;h.party.forEach(k=>{h.hxp[k]=Battle.xpAt(24)});localStorage.clear();localStorage.setItem(d.k,JSON.stringify({chars:[h],cur:h.id,hardcoreTold:true,sound:false,compAll:true}))}", {'k': KEY, 'h': hero(party, **o)})
            pg.reload(wait_until='load'); pg.locator('#pa-enter').click(); pg.locator('#sel-enter').click(); pg.locator('#bnav [data-tab="map"]').wait_for(timeout=20000)
            if before: before(pg)
            pg.locator('#bnav [data-tab="map"]').click(); pg.evaluate(SHORT, lost)
            pg.locator('#dm-map-entry').click(); lobby = pg.locator('#dm-lobby[open]'); lobby.wait_for()
            meta = ' '.join(lobby.locator('.az-dm-meta').text_content().split()); pg.screenshot(path=str(out / (shot + '-lobby.png')))
            lobby.locator('nav button', has_text='Правила').click(); assert 'Живые: не ниже 40% здоровья, 80% маны' in lobby.inner_text() and 'Павшие: 50%' in lobby.inner_text(); pg.screenshot(path=str(out / (shot + '-rules.png')))
            pg.evaluate('()=>{Math.random=()=>0.99}'); lobby.locator('[data-dm-start]').click()
            pg.locator('#rnext').wait_for(timeout=120000); pg.locator('#rnext').scroll_into_view_if_needed(); pg.wait_for_timeout(300); pg.screenshot(path=str(out / (shot + '-between.png')))
            aid = pg.evaluate('()=>window.__aid'); assert 'лечит' not in pg.locator('#result').inner_text()  # who helped is not told: only the numbers
            if shot == 'priest': details(pg)
            print('ok', shot, '|', meta, '|', aid); return pg, meta, aid
        pg, meta, aid = room(['priest', 'mage', 'rogue'], [2, 3], 'priest')
        assert '2 полных отдыха' in meta and 'С водой мага' in meta, meta
        assert aid == [['raise', 'Воскрешение', 1, 2], ['raise', 'Воскрешение', 1, 3], ['heal', '', 1, -1]], aid
        assert '(2)' in pg.locator('#rrest').inner_text()
        pg.locator('#rnext').click(); pg.wait_for_function('()=>window.__starts.length===2', timeout=30000)
        assert all(x > 0 for x in pg.evaluate('()=>window.__starts[1]')), 'everybody fights the next room'
        pg, meta, aid = room(['paladin'], [0], 'paladin')
        assert '1 полный отдых' in meta and [a[:2] for a in aid] == [['raise', 'Искупление'], ['heal', '']], aid
        pg, meta, aid = room(['rogue'], [1], 'nobody', items={'4541': 9}, meals=[4541, 0], vitals={'at': 9e12, 'who': {'me': {'hp': 0.1, 'mana': 1}}})
        assert aid[-1] == ['return', '', -1, 1] and '2 полных отдыха' in meta, (aid, meta) # old bread in the bag is a second rest too
        eaten = "()=>JSON.parse(localStorage.getItem('%s')).chars[0].items['4541']" % KEY; left = pg.evaluate(eaten); pg.wait_for_timeout(2500); assert pg.evaluate(eaten) == left, 'between the rooms the slots after a battle wait'
        # no mage: bread and water from the merchant are the second rest, eaten only when it is taken
        SAVED = "()=>{const h=JSON.parse(localStorage.getItem('%s')).chars[0];return [h.items,h.money]}" % KEY
        def shop(pg):
            pg.locator('#az-services-toggle').click(); pg.locator('#az-services-menu button', has_text='Торговец').first.click()
            pg.locator('#vendor-tab-food').click()
            for n in ('Дворфийский мягкий сыр', 'Дынный сок'):
                pg.locator('.az-mf-item', has_text=n).locator('.az-mf-slot').click(); pg.screenshot(path=str(out / 'vendor.png'))
                go = pg.locator('.az-mf-tip .az-mf-btn'); assert 'Купить 5 шт.' in go.inner_text(), go.inner_text(); go.click()
            pg.screenshot(path=str(out / 'vendor-bought.png')); assert pg.evaluate(SAVED) == [{'422': 5, '1205': 5}, 0], pg.evaluate(SAVED); pg.locator('.az-mf-close').click()
        pg, meta, aid = room(['rogue', 'warlock'], [1], 'bag', shop, money=1000)
        assert '2 полных отдыха' in meta and 'С едой из сумки' in meta, meta
        rest = pg.locator('#rrest'); rest.click(); assert pg.evaluate(SAVED)[0]['422'] == 5 and 'с едой из сумки' in rest.inner_text(), rest.inner_text()
        pg.screenshot(path=str(out / 'bag-rest.png')); rest.click(); left = pg.evaluate(SAVED)[0]; assert (left['422'], left['1205']) == (2, 4) and rest.is_disabled(), left
        # food of the levels before: the same second rest, but it gives its own number only
        pg, meta, aid = room(['rogue', 'warlock'], [1], 'old', items={'4541': 3, '1179': 1})
        assert '2 полных отдыха' in meta and 'Последний неполный' in meta, meta
        pg.locator('#rrest').click(); rest = pg.locator('#rrest'); assert 'со старой едой' in rest.inner_text(), rest.inner_text(); rest.click(); left = pg.evaluate(SAVED)[0]; assert '4541' not in left and '1179' not in left, left
        assert not errors, errors
        b.close()
finally:
    srv.shutdown()
print('Dungeon aid browser test passed.')
