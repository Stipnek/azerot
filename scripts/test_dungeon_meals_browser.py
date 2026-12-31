"""Food and water between the rooms of a dungeon (owner 2026-12-30: «в подземелье воду не могу вставить»): script-06/184, 186 and 220 on the combined build, isolated synthetic saves.
The party eats and drinks from the hero's slots at the rest only (owner 2026-12-30: «кнопка отдыха бесконечная, мы её нажимаем и тратится вода»), the hero's bag pays, «Авто» rests by itself and goes on, a touch stops it, scrolls go to the tank and the healer, water goes on into the next fight; the button is «Дальше»; food can be put into a slot right there.
And two unique rings of Classic are never worn together (020). Frames: test-results/dungeon-meals."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from browser_test_page import game_clock, later, light_preview, more, play_for, serve, shown

srv = serve(light_preview('combined.html')); URL = 'http://127.0.0.1:%d/combined.html?testspeed=256' % srv.server_port
KEY = 'azeroth-arms-hero-v1'; OUT = Path('test-results/dungeon-meals'); OUT.mkdir(parents=True, exist_ok=True)
SEED = "(d)=>{const h=d.h;['me'].concat(h.party).forEach(k=>h.hxp[k]=Battle.xpAt(h.level));localStorage.clear();localStorage.setItem(d.k,JSON.stringify({chars:[h],cur:h.id,hardcoreTold:true,sound:false,compAll:true}))}"
# Every room is won at the first blow; its end leaves the party with a tenth of health and mana.
OBS = """()=>{const B=Battle,make=B.createBattle,end=B.endRoom;window.__starts=[];B.createBattle=function(o){const s=make.call(this,Object.assign({seed:7},o));if(o.party.length===5&&!o.preview&&B.ENCOUNTERS[o.encounter].room){__starts.push(o.carry&&o.carry.map(c=>({hp:c.hp/c.maxHp,mana:c.maxMana?c.mana/c.maxMana:1,drink:c.drink})));s.enemies.forEach(e=>{e.hp=1})}return s};
B.endRoom=function(run,st){const r=end.apply(this,arguments);if(run.carry)run.carry.forEach(c=>{c.hp=c.maxHp*.1;c.mana=c.maxMana*.1});return r}}"""
RING, MILK, BREAD, POTION, STAMINA, CHEESE = 1156, 1179, 4541, 858, 1180, 414
def hero(**more):
    return dict({'id': 'dm-1', 'name': 'Проверка', 'race': 'nelf', 'cls': 'druid', 'level': 18, 'xpCurve': 2, 'hxp': {}, 'party': ['me', 'warrior', 'priest', 'rogue', 'hunter'], 'specs': {'me': 'resto'}, 'items': {str(MILK): 20, str(BREAD): 20, str(CHEESE): 3, str(POTION): 2, str(RING): 2, str(STAMINA): 1},
                 'slots': [POTION, MILK, 0, 0, 0, 0], 'starterMeals': 1, 'gear': {'finger1': RING, 'finger2': RING}, 'money': 500, 'q': {}, 'zone': 'westfall', 'at': 'deadm', 'intro': {'elwynn': 1, 'westfall': 1}, 'onboarding': False, 'starterKit': 1, 'tav': {'st': 0, 'coll': {}}}, **more)

with sync_playwright() as p:
    b = p.chromium.launch(); pg = game_clock(b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2).new_page()); errors = []
    pg.on('pageerror', lambda e: errors.append(str(e))); pg.route('https://**/*', lambda r: r.abort()); pg.goto(URL, wait_until='load', timeout=180000); pg.set_default_timeout(15000)
    saved = lambda: pg.evaluate("(k)=>JSON.parse(localStorage.getItem(k)).chars[0]", KEY); shot = lambda n: (later(pg, 400), pg.screenshot(path=str(OUT / (n + '.png'))))
    pg.evaluate(SEED, {'h': hero(), 'k': KEY}); pg.reload(wait_until='load'); pg.evaluate(OBS); pg.locator('#pa-enter').click(); pg.locator('#sel-enter').click()
    # two unique rings of an old save: one is taken off and stays in the bag; the other finger does not take it
    pg.locator('#bnav [data-tab="hero"]').click(); pg.locator('#w-hero').get_by_role('button', name='Экипировка', exact=True).click(); pg.locator('.az-cb-slot:visible[aria-label*="Щедро"]').click(); tip = pg.locator('.az-cf-tip:visible')
    assert 'Уникальный' in tip.inner_text() and 'второе носить нельзя' in tip.inner_text() and tip.get_by_role('button', name='Надеть', exact=True).is_disabled(), tip.inner_text(); shot('ring')
    pg.locator('#bnav [data-tab="map"]').click(); pg.locator('#dm-map-entry').click(); lobby = pg.locator('#dm-lobby'); assert lobby.locator('[data-con-slot]').count() == 6; later(pg, 500); at = [x.bounding_box() for x in lobby.locator('[data-con-slot]').all()]; assert len({round(x['y']) for x in at}) == 1 and all(x['height'] >= 43.5 for x in at), at; shot('lobby')
    # the stock over the party follows the slots at once (owner 2026-12-31: «сразу не обновляется наверху количество»): all the food and all the water of the slots
    def slot(n, item=None): lobby.locator('[data-con-slot="%d"]' % n).click(); bag = pg.locator('#az-con-bag'); item and bag.locator('[data-con-item="%d"]' % item).click(); bag.locator('[data-con-put]').click(); later(pg, 300); return ' '.join(lobby.locator('[data-dm-stock]').inner_text().split())
    assert [slot(1), slot(2, BREAD), slot(3, CHEESE), slot(1, MILK), slot(2), slot(3)] == ['0 воды 0 еды', '0 воды 20 еды', '0 воды 23 еды', '20 воды 23 еды', '20 воды 3 еды', '20 воды 0 еды']; lobby.locator('[data-dm-start]').click()
    res = pg.locator('#result:not([hidden])'); shown(res); assert res.locator('#rnext').inner_text() == 'Дальше'
    # nobody drinks before the rest; at the rest only those with mana, nobody eats: only water is in the slots
    full = lambda: play_for(pg, '()=>document.querySelector("#rrest").textContent==="Отдохнуть"')
    has = lambda item: saved()['items'][str(item)]  # an enemy may drop milk too: compared with what there was before
    milk, bread = has(MILK), has(BREAD); later(pg, 1500); assert not pg.locator('#runvitals .vit-buff').count() and (has(MILK), has(BREAD)) == (milk, bread) and milk >= 20 and bread >= 20, saved()['items']; assert saved()['gear'] == {'finger1': RING}, saved()['gear']; shot('between')
    pg.locator('#rrest').click(); shown(pg.locator('#runvitals .vit-buff').first); shot('rest'); full(); assert has(MILK) < milk and has(BREAD) == bread, saved()['items']
    # bread and a scroll go into free slots on the spot; the next rest uses the bread
    def put(slot, item): res.locator('[data-con-slot="%d"]' % slot).click(); bag = pg.locator('#az-con-bag'); bag.locator('[data-con-item="%d"]' % item).click(); bag.locator('[data-con-put]').click(); later(pg, 300)
    put(2, BREAD); put(3, STAMINA); assert has(BREAD) == bread; res.locator('#rnext').click(); play_for(pg, '()=>__starts.length===2'); c = pg.evaluate('()=>__starts[1]'); assert max(x['mana'] for x in c) > .9, c
    shown(res.locator('#rnext')); bread = has(BREAD); assert [b['who'] for b in saved()['buffs']] == ['warrior'], saved()['buffs']; pg.locator('#rrest').click(); full(); assert has(BREAD) < bread; shot('bread')
    # «Авто»: off until the dungeon is finished once (owner 2026-12-31), then it rests and goes on by itself; a touch stops it
    assert pg.locator('#rauto').is_disabled(); pg.evaluate("()=>localStorage.setItem('azeroth-ab-cleared-v1','{\"deadmines\":true}')"); res.locator('#rnext').click(); play_for(pg, '()=>__starts.length===3'); shown(res.locator('#rnext'))
    more(pg); pg.locator('#rauto').click(); play_for(pg, '()=>__starts.length>=5'); assert min(x['mana'] for x in pg.evaluate('()=>__starts[4]')) > .7, pg.evaluate('()=>__starts[4]')
    shown(pg.locator('#rnext')); pg.locator('#rnextname').click(); assert pg.locator('#rauto').text_content() == 'Авто'; n = pg.evaluate('()=>__starts.length'); later(pg, 4000); assert pg.evaluate('()=>__starts.length') == n, 'it stands'
    shown(res); assert not errors, errors
    b.close()
srv.shutdown()
print('Dungeon meals passed: one row of slots, water and bread at the rest, «Авто», the scroll on the tank, «Дальше», one unique ring.')
