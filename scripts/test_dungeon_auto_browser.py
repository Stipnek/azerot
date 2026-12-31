"""«Авто» at the entrance of a dungeon finished once (owner 2026-12-30: «авто один раз… проходят все комнаты, там хилятся, кушают… завершают и всё, не по кругу»):
script-06/220 on the combined build, synthetic saves. The enemies fall at the first blow and the party ends every room wounded, only the way of the run is checked:
the button, every room, food between them, the results and no second run; a tap stops it, a run by hand does not go by itself. Frames: test-results/dungeon-auto."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from browser_test_page import game_clock, later, light_preview, play_for, serve, shown

srv = serve(light_preview('combined.html'))
URL = 'http://127.0.0.1:%d/combined.html?testspeed=256' % srv.server_port
KEY, DONE = 'azeroth-arms-hero-v1', "()=>localStorage.setItem('azeroth-ab-cleared-v1','{\"deadmines\":true}')"
OUT = Path('test-results/dungeon-auto'); OUT.mkdir(parents=True, exist_ok=True)
HERO = {'id': 'auto-1', 'name': 'Проверка', 'race': 'human', 'cls': 'warrior', 'level': 24, 'xpCurve': 2, 'hxp': {}, 'party': ['me', 'rogue'], 'specs': {'me': 'prot'}, 'items': {'4541': 200}, 'meals': [4541, 0], 'gear': {}, 'money': 0,
        'q': {}, 'zone': 'westfall', 'at': 'deadm', 'intro': {'elwynn': 1, 'westfall': 1}, 'onboarding': False, 'starterKit': 1, 'starterMeals': 1, 'tav': {'st': 0, 'coll': {}}}
SEED = "(d)=>{const h=d.h;h.party.forEach(k=>h.hxp[k]=Battle.xpAt(24));localStorage.clear();localStorage.setItem(d.k,JSON.stringify({chars:[h],cur:h.id,hardcoreTold:true,sound:false,compAll:true}))}"
# __starts: the least share of health in the party at the start of every room; __state: how the run stands after the room.
OBS = """()=>{const B=Battle,make=B.createBattle,step=B.step,end=B.endRoom;window.__starts=[];Math.random=()=>.99;
B.createBattle=function(o){const s=make.call(this,o);if(o.party.length===2&&o.encounter!=='test'){window.__starts.push(Math.min(...s.heroes.map(h=>h.hp/h.maxHp)));s.mine=true}return s};
B.step=function(s){if(s.mine)s.enemies.forEach(e=>{if(e.hp>1)e.hp=1});return step.apply(this,arguments)};
B.endRoom=function(run,s){s.heroes.forEach(h=>{h.hp=Math.round(h.maxHp*.6)});const r=end.apply(this,arguments);window.__state=run.state;return r}}"""
ROOMS = 10
try:
    with sync_playwright() as p:
        b = p.chromium.launch()

        def lobby(view, done):
            pg = game_clock(b.new_context(viewport=view, device_scale_factor=2).new_page()); pg.errors = []
            pg.on('pageerror', lambda e: pg.errors.append(str(e))); pg.route('https://**/*', lambda r: r.abort()); pg.goto(URL, wait_until='load', timeout=180000); pg.set_default_timeout(20000)
            pg.evaluate(SEED, {'h': HERO, 'k': KEY})
            if done: pg.evaluate(DONE)
            pg.reload(wait_until='load'); pg.locator('#pa-enter').click(); pg.locator('#sel-enter').click(); pg.locator('#bnav [data-tab="map"]').click(); pg.evaluate(OBS)
            pg.locator('#dm-map-entry').click(); shown(pg.locator('#dm-lobby[open]')); return pg, pg.locator('#dm-lobby [data-dm-auto]'), pg.locator('#dm-lobby [data-dm-start]')

        phone, pc = {'width': 390, 'height': 844}, {'width': 1366, 'height': 768}
        pg, auto, start = lobby(phone, False); assert auto.count() == 0, 'not finished yet: no «Авто»'
        start.click(); shown(pg.locator('#rnext')); later(pg, 4000)
        assert pg.evaluate('()=>window.__starts.length') == 1 and pg.locator('#rauto').text_content() == 'Авто', 'a run by hand waits for the player'
        assert pg.locator('#rauto').is_disabled(), 'not finished yet: «Авто» between the rooms is off (owner 2026-12-31)'; pg.evaluate("()=>document.getElementById('rauto').click()"); later(pg, 4000); assert pg.evaluate('()=>window.__starts.length') == 1; pg.screenshot(path=str(OUT / 'phone-off.png')); assert not pg.errors, pg.errors; pg.context.close()

        for name, view in (('phone', phone), ('pc', pc)):
            pg, auto, start = lobby(view, True); later(pg, 500); a, s = auto.bounding_box(), start.bounding_box()
            assert a['width'] < s['width'] and a['x'] + a['width'] <= s['x'] and s['x'] + s['width'] <= view['width'] and (name == 'pc' or a['height'] >= 44), (a, s)
            pg.screenshot(path=str(OUT / (name + '-lobby.png'))); auto.click()
            play_for(pg, "()=>window.__state==='cleared'"); shown(pg.locator('#again')); starts = pg.evaluate('()=>window.__starts')
            assert len(starts) == ROOMS and min(starts) > .95, ('every room, rested before each', starts)
            assert 'Подземелье пройдено' in pg.locator('#result').inner_text(); pg.screenshot(path=str(OUT / (name + '-end.png')))
            later(pg, 5000); assert pg.evaluate('()=>window.__starts.length') == ROOMS and pg.locator('#again').is_visible(), 'one run, not a second one'
            assert not pg.errors, pg.errors; print(name, 'rooms', len(starts)); pg.context.close()

        pg, auto, start = lobby(phone, True); auto.click(); pg.locator('#runvitals').click(timeout=60000); later(pg, 4000); assert pg.locator('#rauto').is_enabled()
        assert pg.evaluate('()=>window.__starts.length') == 1 and pg.locator('#rauto').text_content() == 'Авто', 'a tap stops it'
        assert not pg.errors, pg.errors; b.close()
finally:
    srv.shutdown()
print('dungeon auto: ok')
