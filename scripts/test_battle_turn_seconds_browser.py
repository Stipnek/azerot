"""Owner 2026-12-18: the battle goes turn by turn and a hero's turn is shown whole, in its own seconds — x1 is real time 1:1, x2/x4/x8 speed it up,
every skill is seen. Combined build, Chromium, isolated synthetic save. Polygon «Урон», a level 30 mage alone:
- one dummy, Fire: Fireball — the yellow cast bar starts at the start of the cast (the banner «Готовится» may wait up to 0.5 s while the
  damage banner of the previous action stays, owner 2026-12-19), the damage number over the dummy comes one cast time later (Battle.castSeconds of the same hero) — at x1 and, a later cast, at x4 in a quarter of the time;
- three dummies, Frost: every Blizzard tick is its own banner, one second of the channel apart at x1, and ticks that the engine gives out in a
  dummy's turn are shown as the mage's, not as the dummy's attack;
- one dummy, an Arms warrior (owner 2026-12-19): the white hits of a turn, one number in the engine, come one by one, equal shares one weapon
  speed apart (Battle.autoSwingSec), and actions of one second come one after another — the skill squares light up at least 0.6 s apart at x1.
The seconds come from the engine stamps (`at`, `end`; scripts/test_battle_timeline.cjs); here only the display time is checked."""
import functools, http.server, threading
from pathlib import Path
from playwright.sync_api import sync_playwright

class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory='preview'))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = 'http://127.0.0.1:%d/combined.html' % srv.server_port
KEY = 'azeroth-arms-hero-v1'
out = Path('test-results/turn-seconds'); out.mkdir(parents=True, exist_ok=True)
hero = {'id': 'sec-1', 'name': 'Секунда', 'race': 'human', 'cls': 'mage', 'level': 30, 'xpCurve': 2, 'hxp': {}, 'party': ['me'],
        'specs': {'me': 'fire', 'mage': 'fire'}, 'items': {}, 'gear': {}, 'money': 0, 'q': {},
        'zone': 'elwynn', 'at': 'goldshire', 'intro': {'elwynn': 1}, 'onboarding': False, 'starterKit': 1, 'tav': {'st': 0, 'coll': {}}}
# Banner changes (pre = telegraph), yellow cast bar starts (the fill goes from 0 % to 100 %) and damage numbers over the figures, with the page clock.
WATCH = """()=>{window.__bn=[];window.__fl=[];const n=document.getElementById('now');new MutationObserver(()=>{window.__bn.push({t:performance.now(),pre:n.classList.contains('pre'),text:n.textContent});}).observe(n,{childList:true,subtree:true,attributes:true,attributeFilter:['class']});
  new MutationObserver(r=>{r.forEach(m=>m.addedNodes.forEach(x=>{if(x.classList&&x.classList.contains('ffct')&&/[0-9]/.test(x.textContent))window.__fl.push({t:performance.now(),hurt:x.classList.contains('hurt'),v:(x.textContent.match(/[0-9]+/)||[null])[0]*1});}));}).observe(document.getElementById('fx'),{childList:true});
  window.__cs=[];new MutationObserver(r=>{r.forEach(m=>{const i=m.target;if(i.tagName!=='I'||!i.parentElement||!i.parentElement.classList.contains('az-spec-bar'))return;const cb=i.closest('.cb');if(cb&&!cb.classList.contains('chan')&&/width: 0%/.test(m.oldValue||''))window.__cs.push({t:performance.now(),label:i.parentElement.getAttribute('aria-label')||''});});}).observe(document.getElementById('tokens'),{subtree:true,attributes:true,attributeOldValue:true,attributeFilter:['style']});}"""
# The battle state (for the hero's weapon speed) and the moments a skill square of the hero lights up (class pre, script-06/170 telegraphOn).
SPY = """()=>{const o=Battle.step;Battle.step=function(s){window.__st=s;return o.apply(this,arguments);};window.__sq=[];
  new MutationObserver(r=>{r.forEach(m=>{const e=m.target;if(e.classList.contains('pre')&&!/\\bpre\\b/.test(m.oldValue||''))window.__sq.push(performance.now());});}).observe(document.getElementById('skillbar'),{subtree:true,attributes:true,attributeOldValue:true,attributeFilter:['class']});}"""
CAST = "()=>{const st=Battle.createBattle({party:[{cls:'mage',spec:'fire',level:30,main:true,race:'human',outfit:1}],main:'mage',level:30,encounter:'test',seed:1,test:{mode:'dps',level:30,count:1,limit:30}});return Battle.castSeconds(st.heroes[0],'fireball');}"

def casts(w, name):
    """(start, land) of every cast of `name`: the yellow bar starting with its name, then the first damage number over a dummy after it."""
    fl, res = [x for x in w['fl'] if not x['hurt']], []
    for x in w['cs']:
        if name in x['label'] and (not res or x['t'] - res[-1][0] > 200):
            land = next((y for y in fl if y['t'] > x['t']), None)
            if land:
                res.append((x['t'], land['t']))
    return res

def polygon(pg, count, spec, cls='mage'):
    """A fresh page on the Polygon «Урон» with `count` dummies, the banner watch on, the fight started at x1."""
    pg.goto(URL, wait_until='load', timeout=180000)
    hero['cls'] = cls; hero['specs'] = {'me': spec, cls: spec}
    pg.evaluate("(d)=>{const h=d.h;for(const k of h.party)h.hxp[k]=Battle.xpAt(h.level);localStorage.clear();localStorage.setItem(d.k,JSON.stringify({chars:[h],cur:h.id,sound:false,compAll:false}))}", {'k': KEY, 'h': hero})
    pg.reload(wait_until='load'); pg.locator('#pa-enter').click(); pg.locator('#sel-enter').click()
    pg.locator('#bnav [data-tab="map"]').click(); pg.locator('[data-poly]').first.click(); pg.locator('#poly-go').wait_for(timeout=20000)
    pg.locator('[data-pmode="dps"]').click(); pg.locator('[data-pcount="%d"]' % count).click()
    pg.evaluate(WATCH); pg.locator('#poly-go').click()

def until(pg, pick, tries):
    for _ in range(tries):
        got = pick(pg.evaluate('()=>({bn:__bn,fl:__fl,cs:__cs})'))
        if got:
            return got
        pg.wait_for_timeout(250)
    return None

try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        pg = b.new_context(viewport={'width': 412, 'height': 915}).new_page(); errors = []
        pg.on('pageerror', lambda e: errors.append(str(e))); pg.route('https://**/*', lambda r: r.abort())
        pg.goto(URL, wait_until='load', timeout=180000)
        cast = pg.evaluate(CAST); ball, bliz = pg.evaluate("()=>[Battle.SKILLS.fireball.name,Battle.SKILLS.blizzard.name]")
        assert cast >= 3, ('Fireball cast at 30', cast)
        # One dummy, Fire: Fireball at x1, then at x4.
        polygon(pg, 1, 'fire')
        fb = until(pg, lambda w: casts(w, ball), 160)
        assert fb, 'a Fireball was cast at x1'
        pg.screenshot(path=str(out / 'x1-fireball.png'))
        d1 = (fb[0][1] - fb[0][0]) / 1000
        assert abs(d1 - cast) < 0.5, ('x1: Fireball lands one cast time after its start', d1, cast)
        pg.locator('[data-speed="4"]').click()
        n0 = len(casts(pg.evaluate('()=>({bn:__bn,fl:__fl,cs:__cs})'), ball))
        fb4 = until(pg, lambda w: casts(w, ball)[n0 + 1:], 160)  # a cast that started after the switch
        assert fb4, 'a Fireball was cast at x4'
        d4 = (fb4[0][1] - fb4[0][0]) / 1000
        assert abs(d4 - cast / 4) < 0.25, ('x4: Fireball lands a quarter of the cast after its start', d4, cast / 4)
        # Three dummies, Frost: Blizzard ticks one by one, a second apart at x1.
        polygon(pg, 3, 'frost')
        def tick_times(w):  # one banner update gives two records (text, class): keep the first of those closer than 0.1 s
            t = []
            for x in w['bn']:
                if not x['pre'] and bliz in x['text'] and 'целям' in x['text'] and (not t or x['t'] - t[-1] > 100):
                    t.append(x['t'])
            return t if len(t) >= 5 else None
        ticks = until(pg, tick_times, 160)
        assert ticks, 'Blizzard ticks shown one by one'
        pg.screenshot(path=str(out / 'x1-blizzard.png'))
        gaps = [(b2 - a2) / 1000 for a2, b2 in zip(ticks, ticks[1:])][:4]
        assert sum(1 for g in gaps if abs(g - 1) < 0.3) >= 3, ('x1: Blizzard ticks one second apart', gaps)
        foe = pg.evaluate("(n)=>__bn.filter(x=>/Манекен/.test(x.text.split(':')[0])&&x.text.includes(n)).length", bliz)
        assert foe == 0, 'channel ticks in a dummy turn are shown as the mage, not as the dummy'
        # One dummy, Arms warrior: white hits one weapon speed apart, actions of one second one after another.
        polygon(pg, 1, 'arms', 'warrior')
        pg.evaluate(SPY)
        pg.wait_for_timeout(24000)
        w = pg.evaluate('()=>({fl:__fl,sq:__sq,sp:Battle.autoSwingSec(__st.heroes[0])})')
        nums = [x for x in w['fl'] if not x['hurt'] and x['v'] is not None]
        white = [(a2, b2) for a2, b2 in zip(nums, nums[1:]) if abs((b2['t'] - a2['t']) / 1000 - w['sp']) < 0.3 and abs(b2['v'] - a2['v']) <= 1]
        assert len(white) >= 2, ('x1: white hits of a turn one weapon speed apart', w['sp'], [(round(x['t'] / 1000, 2), x['v']) for x in nums])
        sq = [(b2 - a2) / 1000 for a2, b2 in zip(w['sq'], w['sq'][1:])]
        assert len(sq) >= 4 and min(sq) >= 0.6, ('x1: skill squares light up one after another', [round(g, 2) for g in sq])
        assert not errors, errors
        print('ok x1 Fireball %.2f s (cast %.2f), x4 %.2f s; Blizzard tick gaps %s; warrior white hits %.2f s apart x%d, squares >= %.2f s apart' % (d1, cast, d4, [round(g, 2) for g in gaps], w['sp'], len(white), min(sq)))
        b.close()
finally:
    srv.shutdown()
print('Turn seconds passed: casts land after their cast time, x4 four times faster, channel ticks one second apart, white hits one by one, actions one after another.')
