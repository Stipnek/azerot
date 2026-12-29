"""Owner 2026-12-28: what a quest gathers from enemies lies in the bag until the turn-in (questBag, 020), and the goals of the quest are counted in the
battle itself (#fgoals: showFightGoals, 030), the second an enemy falls. Kobold Candles (60) in the combined build, phone and PC, isolated synthetic saves."""
import functools, http.server, threading
from pathlib import Path
from playwright.sync_api import sync_playwright
from lib_journal import pick_quest

class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory='preview')); threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = 'http://127.0.0.1:%d/combined.html?testspeed=256' % srv.server_port
KEY, OUT = 'azeroth-arms-hero-v1', Path('test-results/quest-items'); OUT.mkdir(parents=True, exist_ok=True)

def hero(state, have):
    return {'id': 'qi-1', 'name': 'Проверка', 'race': 'human', 'cls': 'mage', 'level': 20, 'xpCurve': 2, 'hxp': {}, 'party': ['me'], 'specs': {'me': 'fire'}, 'items': {'118': 2}, 'gear': {}, 'money': 0,
            'q': {'ef_candles': state}, 'qprog': {'ef_candles': [have]}, 'zone': 'elwynn', 'at': 'fargo', 'intro': {'elwynn': 1}, 'onboarding': False, 'starterKit': 1, 'starterMeals': 1, 'tav': {'st': 0, 'coll': {}}}

with sync_playwright() as p:
    b = p.chromium.launch()
    for kind, w, h in (('phone', 412, 915), ('pc', 1600, 900)):
        pg = b.new_context(viewport={'width': w, 'height': h}).new_page(); errors = []; pg.on('pageerror', lambda e: errors.append(str(e))); pg.route('https://**/*', lambda r: r.abort())
        pg.goto(URL.replace('256', '4'), wait_until='load', timeout=90000); pg.set_default_timeout(15000)
        XP = pg.evaluate('()=>Battle.xpAt(20)')
        def enter(state, have):
            pg.goto(URL.split('/combined')[0] + '/none'); pg.evaluate("(d)=>{const h=d.h;localStorage.clear();localStorage.setItem(d.k,JSON.stringify({chars:[h],cur:h.id,hardcoreTold:true,sound:false,compAll:false,allQ:true}))}", {'k': KEY, 'h': dict(hero(state, have), hxp={'me': XP})}); pg.goto(URL.replace('256', '4'), wait_until='load');  # seeded on an empty page: the page with a running battle cannot save over it
            pg.evaluate('()=>{Math.random=()=>0.3}')  # below the chance of the candle: every kobold drops one
            pg.locator('#pa-enter').click(); pg.locator('#sel-enter').click()
        def bag():
            pg.locator('#bnav [data-tab="hero"]').click(); gear = pg.locator('#w-hero').get_by_role('button', name='Экипировка', exact=True)
            if gear.is_visible(): gear.click()
            pg.locator('.az-cb-slot:visible').first.wait_for(); return pg.locator('.az-cb-slot[data-item-id="quest:ef_candles:goal0"]:visible')  # on a phone the bag is a window of its own
        enter(1, 6); cell = bag(); cell.wait_for(); assert cell.locator('img').count() == 1 and cell.locator('.az-cb-cnt').inner_text() == '6' and 'предмет задания' in cell.get_attribute('aria-label')
        cell.click(); tip = pg.locator('.az-cf-tip:visible').inner_text(); assert 'Большая свеча' in tip and 'Предмет задания' in tip and 'Свечи кобольдов' in tip, tip
        pg.screenshot(path=str(OUT / f'bag-{kind}.png'))
        if pg.locator('.az-cf-close:visible').count(): pg.locator('.az-cf-close:visible').click()
        pg.locator('#bnav [data-tab="map"]').click(); pick_quest(pg, 'ef_candles'); pg.locator('#q-fight').click(); goals = pg.locator('#fgoals'); goals.wait_for()
        assert goals.inner_text().strip() == 'Большая свеча: 6 / 8', goals.inner_text()
        pg.wait_for_function("()=>document.querySelector('#fgoals .got')&&document.querySelector('#fgoals').textContent.includes('7 / 8')", timeout=60000)
        assert pg.locator('#result').is_hidden() or pg.evaluate("()=>document.querySelectorAll('#tokens .tc').length>0"); pg.screenshot(path=str(OUT / f'battle-{kind}.png'))
        r = pg.evaluate("()=>{const r=e=>document.querySelector(e).getBoundingClientRect(),a=r('#fgoals');return ['#bossbar','.hud.tr','#logbtn','#enr'].filter(e=>{const c=r(e);return c.width&&c.height&&a.left<c.right-1&&c.left<a.right-1&&a.top<c.bottom-1&&c.top<a.bottom-1})}")
        assert not r, ('the goals cover', r)
        # destroying, as in Classic, with a question (owner 2026-12-28): the goal is counted from nothing, a finished quest is open again; several cells at once
        saved = lambda: pg.evaluate("(k)=>JSON.parse(localStorage.getItem(k)).chars[0]", KEY)
        enter(2, 8); cell = bag(); cell.click(); tip = pg.locator('.az-cf-tip:visible'); tip.locator('[data-drop]').click(); assert 'собрать заново' in tip.inner_text(); pg.screenshot(path=str(OUT / f'destroy-{kind}.png'))
        tip.get_by_role('button', name='Оставить').click(); assert saved()['qprog']['ef_candles'] == [8]
        tip.locator('[data-drop]').click(); tip.locator('[data-drop-yes]').click(); assert cell.count() == 0; h = saved(); assert h['q']['ef_candles'] == 1 and h['qprog']['ef_candles'] == [0] and h['items'] == {'118': 2}, h
        enter(2, 8); cell = bag(); cell.click(); tip.locator('[data-pick]').click(); assert 'Выбрано: 1' in tip.inner_text(); food = pg.locator('.az-cb-slot[data-item-id="118"]:visible'); food.click(); assert 'Выбрано: 2' in tip.inner_text()
        pg.screenshot(path=str(OUT / f'pick-{kind}.png')); tip.locator('[data-drop-yes]').click(); assert 'ячеек: 2' in tip.inner_text(); tip.locator('[data-drop-yes]').click(); h = saved(); assert not h['items'] and h['q']['ef_candles'] == 1, h
        enter(3, 8); assert bag().count() == 0, 'handed in'
        assert not errors, errors; print('ok', kind)
    b.close()
print('Quest items passed: the bag holds what the quest gathers, the battle counts it at once.')
