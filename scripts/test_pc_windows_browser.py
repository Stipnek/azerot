"""Owner 2026-12-28 («окошки имба! то что надо»): on a computer the map stays on the screen, a tab is a window over it, an ordinary fight is a small window that opens to the
whole screen; both move by the title; the second press of a tab closes it (a phone too); a dungeon takes the whole screen; during a fight the map only shows. A phone keeps its screens."""
import json
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright
from browser_test_page import game_clock, later, more, play_until, serve, shown, until
from lib_journal import pick_quest

srv = serve()
URL = 'http://127.0.0.1:%d/combined.html?testspeed=4' % srv.server_port
KEY, OUT = 'azeroth-arms-hero-v1', Path('test-results/pc-windows'); OUT.mkdir(parents=True, exist_ok=True)
SEED = "(d)=>{const h=d.h;h.hxp.me=Battle.xpAt(h.level);localStorage.clear();localStorage.setItem(d.k,JSON.stringify({chars:[h],cur:h.id,hardcoreTold:true,sound:false,compAll:true,allQ:true}))}"
HERO = {'id': 'pw-1', 'name': 'Проверка', 'race': 'human', 'cls': 'mage', 'level': 30, 'xpCurve': 2, 'hxp': {}, 'party': ['me'], 'specs': {'me': 'fire'}, 'items': {'118': 2}, 'gear': {}, 'money': 0,
        'q': {'ef_candles': 1}, 'zone': 'elwynn', 'at': 'fargo', 'intro': {'elwynn': 1}, 'onboarding': False, 'starterKit': 1, 'starterMeals': 1, 'tav': {'st': 0, 'coll': {}}}
BOX = "s=>{const r=document.querySelector(s).getBoundingClientRect();return [r.left,r.top,r.right,r.bottom].map(Math.round)}"

with sync_playwright() as p:
    b = p.chromium.launch(); errors = []
    def start(w, h):
        pg = game_clock(b.new_context(viewport={'width': w, 'height': h}).new_page()); pg.on('pageerror', lambda e: errors.append(str(e))); pg.route('https://**/*', lambda r: r.abort()); pg.set_default_timeout(15000)
        pg.goto(URL, wait_until='load', timeout=90000); pg.evaluate(SEED, {'k': KEY, 'h': HERO}); return enter(pg)
    def enter(pg):
        pg.reload(wait_until='load'); pg.locator('#pa-enter').click(); pg.locator('#sel-enter').click(); shown(pg.locator('#w-map')); return pg
    def drag(pg, title, dx, dy):
        r = pg.evaluate(BOX, title); x, y = (r[0] + r[2]) / 2, (r[1] + r[3]) / 2; pg.mouse.move(x, y); pg.mouse.down(); pg.mouse.move(x + dx, y + dy, steps=4); pg.mouse.up()
    def fight(pg):
        pick_quest(pg, 'ef_candles'); pg.locator('#q-fight').click(); shown(pg.locator('#battle'))
    SCREENS = ((1000, 600), (1600, 900), (2560, 1300)); only = [int(x) for x in sys.argv[1:]]  # «1000» — one monitor alone
    for w, h in [x for x in SCREENS if not only or x[0] in only]:
        pg = start(w, h); tab = lambda t: pg.locator(f'#bnav [data-tab="{t}"]'); win = pg.locator('#tabwin')
        for t, body in (('hero', '#w-hero'), ('book', '#w-book'), ('party', '#prep'), ('more', '#w-more')):
            tab(t).click(); assert win.is_visible() and pg.locator('#mapv').is_visible() and pg.locator('#tabwin ' + body).is_visible(), (w, t)
            r, f = pg.evaluate(BOX, '#tabwin'), pg.evaluate(BOX, '#tabwin ' + body); assert r[0] >= 0 and r[1] >= 20 and r[2] <= w and r[3] <= pg.evaluate(BOX, '#bnav')[1] + 2, (w, t, r)
            assert f[0] >= r[0] and f[1] >= r[1] and f[2] <= r[2] + 1 and f[3] <= r[3] + 1, (w, t, 'the page leaves its window', r, f)
            pg.screenshot(path=str(OUT / f'{t}-{w}.png')); tab(t).click(); assert win.is_hidden() and tab('map').get_attribute('aria-current') == 'page', (w, t, 'the second press closes')
        tab('hero').click(); was = pg.evaluate(BOX, '#tabwin'); drag(pg, '#tabwin-t', -60, 15); now = pg.evaluate(BOX, '#tabwin'); assert abs(now[0] - max(0, was[0] - 60)) < 2 and now != was, (was, now)
        drag(pg, '#tabwin-t', -5000, -5000); now = pg.evaluate(BOX, '#tabwin'); assert now[0] == 0 and now[1] == 30, now; tab('book').click(); tab('hero').click(); assert pg.evaluate(BOX, '#tabwin') == now, 'the place is remembered'
        pg.keyboard.press('Escape'); assert win.is_hidden(); pg.keyboard.press('KeyP'); assert win.is_visible(); pg.keyboard.press('KeyP'); assert win.is_hidden()
        # the quest window fades where it stood (owner 2026-12-29: «на мили секунду окно перемещается в центр экрана»)
        pick_quest(pg, 'ef_candles'); later(pg, 300); path = pg.evaluate("()=>new Promise(done=>{const e=document.querySelector('#qsheet .qs-in'),all=[],t=performance.now(),look=()=>{const r=e.getBoundingClientRect();if(r.width)all.push(Math.round(r.left));performance.now()-t<260?requestAnimationFrame(look):done(all)};look();document.querySelector('#qclose').click();look()})")
        assert len(path) > 3 and max(path) - min(path) <= 1, (w, 'the quest window jumps while it closes', path); play_until(pg, pg.locator('#qsheet').is_hidden, step=50)
        # the fight: small, over the map; the map can be looked at, nothing on it can be started
        fight(pg); r = pg.evaluate(BOX, '#battle'); assert pg.locator('#mapv').is_visible() and (r[2] - r[0]) < w * .72 and r[0] >= 0 and r[3] <= h, (w, r); play_until(pg, pg.locator('#qsheet').is_hidden)
        out = pg.evaluate("()=>{const s=document.querySelector('#stage').getBoundingClientRect();return ['.hud.tr','#skillbar','#logbtn','#fgoals','#bossbar'].filter(q=>{const r=document.querySelector(q).getBoundingClientRect();return r.width&&(r.left<s.left-1||r.right>s.right+1||r.top<s.top-1||r.bottom>s.bottom+1)})}"); assert not out, (w, 'out of the fight window', out)
        cover = pg.evaluate("()=>{const q=['.hud.tl','.hud.tr','#logbtn','#skillbar'].map(s=>document.querySelector(s).getBoundingClientRect()),bad=[];q.forEach((a,i)=>q.slice(i+1).forEach((c,j)=>{if(a.left<c.right-1&&c.left<a.right-1&&a.top<c.bottom-1&&c.top<a.bottom-1)bad.push([i,i+1+j])}));return bad}"); assert not cover, (w, 'cover each other', cover)
        before = pg.evaluate("()=>document.querySelector('#map').getBoundingClientRect().width"); pg.evaluate("()=>{document.querySelector('[data-mz=\"1\"]').click();document.querySelector('#jl .jq').click()}"); assert pg.evaluate("()=>document.querySelector('#map').getBoundingClientRect().width") > before and pg.locator('#qsheet').is_hidden()
        pg.keyboard.press('KeyC'); assert win.is_hidden(), 'no hero window in a fight'
        drag(pg, '#fightbar', -80, -40); assert pg.evaluate(BOX, '#battle')[0] == max(0, r[0] - 80); pg.screenshot(path=str(OUT / f'fight-{w}.png'))
        pg.locator('#fight-size').click(); s = pg.evaluate(BOX, '#stage'); assert pg.locator('#world').is_hidden() and pg.locator('#bnav').is_hidden() and (s[2] - s[0] > w - 3 or s[3] - s[1] > h - 3), (w, s)
        m = pg.evaluate("()=>{const e=document.querySelector('.scene-map');if(!e)return null;const r=e.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom]}"); assert not m or m[0] <= s[0] + 1 and m[1] <= s[1] + 1 and m[2] >= s[2] - 1 and m[3] >= s[3] - 1, ('the ground does not fill the stage', m, s)
        assert pg.evaluate("k=>JSON.parse(localStorage.getItem(k)).fightFull", KEY) is True; pg.locator('#fight-size').click(); assert pg.locator('#mapv').is_visible()
        pg.locator('#battle [data-speed="8"]').click(); shown(pg.locator('#result')); later(pg, 400); more(pg); later(pg, 100)
        a, c = pg.evaluate(BOX, '#result'), pg.evaluate(BOX, '#stage'); assert a[1] >= c[1] - 30 and a[3] <= c[3] + 1, (w, 'the result leaves the window', a, c); f = pg.evaluate("()=>{const e=document.querySelector('.res-body'),t=[...document.querySelectorAll('.res-more button')].map(x=>Math.round(x.getBoundingClientRect().top));return [e.scrollHeight-e.clientHeight,t[0]-t[1]]}"); assert f[0] <= 1 and f[1] == 0, (w, 'a short result does not scroll, its two buttons stand in one row', f); pg.screenshot(path=str(OUT / f'result-{w}.png'))
        # much loot: only it scrolls; the journal is a window of its own; the window and its buttons stand (owner 2026-12-29: «должна ездить добыча… никак не все окно»)
        pg.evaluate("()=>{const m=document.querySelector('.res-body>.vit-after,.res-body>.vit')||document.querySelector('.res-body').lastElementChild,row='<div class=\"ui-item\" style=\"min-height:48px\">Вещь</div>';document.querySelector('.res-body .az-loot-receipt')?.remove();m.insertAdjacentHTML('beforebegin','<section class=\"az-loot-receipt\"><h3>Добыча</h3><div class=\"ui-items\">'+row.repeat(9)+'</div></section>')}")
        MOVES = "()=>['.res-body','.ui-items'].map(q=>{const e=document.querySelector('#result '+q);return e.scrollHeight-e.clientHeight>1})"
        assert pg.evaluate(MOVES) == [False, True], (w, pg.evaluate(MOVES)); pg.screenshot(path=str(OUT / f'result-loot-{w}.png'))
        pg.locator('[data-fight-more="log"]').click(); later(pg, 200); pg.screenshot(path=str(OUT / f'result-log-{w}.png')); assert pg.evaluate(MOVES) == [False, True]; pg.mouse.click(5, 450); play_until(pg, pg.locator('#fightsheet').is_hidden); assert pg.locator('#result').is_visible(), 'a tap outside closes only the journal'
        pg.locator('#result button', has_text='карт').first.click(); assert pg.locator('#battle').is_hidden() and not pg.evaluate("()=>document.documentElement.hasAttribute('data-fight-win')||document.querySelector('#bnav').inert"); tab('hero').click(); assert win.is_visible()
        pg.set_viewport_size({'width': 700, 'height': 900}); until(pg, lambda: win.is_hidden() and pg.locator('#w-hero').is_visible() and pg.locator('#w-map').is_hidden(), 'a narrow window gets the phone layout'); pg.context.close()
    # the window of the hero grows with the bag (owner 2026-12-30): on a big monitor the whole bag is seen, on a small one the window stays on the screen
    gear = [i['id'] for i in json.loads(Path('src/generated/quest-data.json').read_text(encoding='utf-8'))['items'].values() if i.get('kind') == 'gear' and (i.get('requiredLevel') or 0) <= 20][:40]
    for w, h in ((2560, 1300), (1366, 768)):
        tall = []
        for n in (8, 40):
            pg = start(w, h); pg.evaluate(SEED, {'k': KEY, 'h': dict(HERO, items={str(i): 1 for i in gear[:n]})}); enter(pg); pg.locator('#bnav [data-tab="hero"]').click(); pg.locator('.az-cb-slot').nth(n - 1).wait_for(state='attached')
            r = pg.evaluate(BOX, '#tabwin'); assert r[1] >= 20 and r[3] <= pg.evaluate(BOX, '#bnav')[1] + 2, (w, n, r); tall.append(r[3] - r[1]); seen = pg.evaluate("()=>{const e=document.querySelector('.az-cb-scroll');return e.clientHeight+1>=e.scrollHeight}")
            assert seen or w < 2000, (w, n, 'the bag is cut'); pg.screenshot(path=str(OUT / f'bag-{w}-{n}.png')); pg.context.close()
        assert tall[1] >= tall[0] and (w < 2000 or tall[1] > tall[0] + 40), (w, tall)
    pg = start(412, 915); pg.locator('#bnav [data-tab="hero"]').click(); assert pg.locator('#tabwin').is_hidden() and pg.locator('#w-map').is_hidden(); pg.locator('#bnav [data-tab="hero"]').click(); assert pg.locator('#w-map').is_visible(), 'a phone: the second press goes back to the map'
    fight(pg); assert pg.locator('#world').is_hidden() and pg.locator('#fight-size').is_hidden() and pg.evaluate(BOX, '#stage')[2] == 412
    pg = start(1600, 900); pg.locator('#bnav [data-tab="more"]').click(); pg.locator('#tosel').click(); shown(pg.locator('#select')); assert pg.locator('#w-more').is_hidden(), '«К выбору персонажа» works from the window too'; pg.context.close()
    assert not errors, errors; b.close()
print('PC windows passed: tabs and fights are windows over the map on three monitors, a phone keeps its screens.')
