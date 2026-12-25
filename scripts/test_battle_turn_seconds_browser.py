"""Owner 2026-12-18: the battle goes turn by turn and a hero's turn is shown whole, in its own seconds — x1 is the pace of Classic (owner 2026-12-25: as many times faster than the clock as there are fighters taking turns; one hero at dummies — 1:1), x2/x4/x8 speed it up,
every skill is seen. Combined build, Chromium, isolated synthetic save. Polygon «Урон», a level 30 mage alone:
- one dummy, Fire: Fireball — the yellow cast bar starts at the start of the cast (the banner «Готовится» may wait up to 0.5 s while the
  damage banner of the previous action stays, owner 2026-12-19), the damage number over the dummy comes one cast time later (Battle.castSeconds of the same hero) — at x1 and, a later cast, at x4 in a quarter of the time;
- three dummies, Frost: every Blizzard tick is its own banner, one second of the channel apart at x1, and no tick is
  shown as the dummy's attack;
- one dummy, an Arms warrior (owner 2026-12-19): the white hits of a turn, one number in the engine, come one by one, equal shares one weapon
  speed apart (Battle.autoSwingSec), and actions of one second come one after another — the skill squares light up at least 0.6 s apart at x1;
- a quest fight «manhunt» (Defias Bandits; every enemy of the quest path and the dungeon is a Classic one since 2026-12-22, script-05/165),
  a level 9 Protection warrior: an enemy turn lasts its 2 s (× secRate), every swing is its own engine event, shown at its own second
  (e.at), the skill square only before the first swing of the turn — at x1 and x4;
- a quest fight «wf_sander4» (a Defias Pillager, Fireball of the VMaNGOS spell list, cast 3 s), a level 15 Retribution paladin (no interrupts: a warrior's Shield Bash locks the Pillager's fire): the cast bar
  of the enemy stands over its figure (script-06/130 castFillFoe), starts at the start of the cast and the damage number over the hero comes
  at the engine second of its landing (the engine event: eskill with `end`) — at x1 and x4; a cast that missed (a word, no number) is skipped, a fight
  without a hit cast (the Pillager killed or fled first) is fought again, up to 3 times.
The seconds come from the engine stamps (`at`, `end`; scripts/test_battle_timeline.cjs); here only the display time is checked."""
import functools, http.server, threading
from pathlib import Path
from playwright.sync_api import sync_playwright
from lib_journal import pick_quest

class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory='preview'))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = 'http://127.0.0.1:%d/combined.html?ambush=0' % srv.server_port  # real speed is what this test measures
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
# Every engine turn with the page clock at the moment the display gets it (the display starts the turn right away, the next one after its
# end and the pause between turns), and the red numbers over the party (damage taken), for the enemy turns.
FOE = """()=>{const o=Battle.step;window.__tr=[];Battle.step=function(s){const pace=Math.max(1,s.heroes.concat(s.pets||[],s.enemies).filter(u=>u.hp>0&&!u.totem&&!u.dummy).length);const r=o.apply(this,arguments),u=Battle.byId(s,s.current);window.__fs=s;
  const t0=(r.find(e=>e.t==='turn')||{at:0}).at;
  window.__tr.push({t:performance.now(),pace:pace,id:s.current,side:u?u.side:'',pet:!!(u&&u.pet),rate:u?u.secRate:1,sw:u&&u.swing?u.swing:null,
    hits:r.filter(e=>e.t==='dmg'&&e.src===s.current&&!e.dot&&!e.chan).map(e=>({tgt:e.tgt,amt:e.amt,s:e.at-t0,fx:e.fx||''})),sk:r.some(e=>e.t==='eskill'&&e.src===s.current),cc:r.some(e=>e.t==='eskill'&&(e.id==='stun'||e.id==='root'))});return r;};
  window.__hu=[];new MutationObserver(r=>{r.forEach(m=>m.addedNodes.forEach(x=>{if(x.classList&&x.classList.contains('ffct')&&x.classList.contains('hurt'))window.__hu.push({t:performance.now(),v:(x.textContent.match(/[0-9]+/)||[null])[0]*1});}));}).observe(document.getElementById('fx'),{childList:true});}"""
classic_hero = {'id': 'foe-2', 'name': 'Страж', 'race': 'human', 'cls': 'warrior', 'level': 9, 'xpCurve': 2, 'hxp': {}, 'party': ['me'],
                'specs': {'me': 'prot', 'warrior': 'prot'}, 'items': {}, 'gear': {}, 'money': 0, 'q': {'manhunt': 1},
                'zone': 'elwynn', 'at': 'goldshire', 'intro': {'elwynn': 1}, 'onboarding': False, 'starterKit': 1, 'tav': {'st': 0, 'coll': {}}}
caster_hero = {'id': 'foe-3', 'name': 'Щит', 'race': 'human', 'cls': 'paladin', 'level': 15, 'xpCurve': 2, 'hxp': {}, 'party': ['me'],
               'specs': {'me': 'ret', 'paladin': 'ret'}, 'items': {}, 'gear': {}, 'money': 0, 'q': {},
               'zone': 'westfall', 'at': 'beach', 'intro': {'elwynn': 1, 'westfall': 1}, 'onboarding': False, 'starterKit': 1, 'tav': {'st': 0, 'coll': {}}}
# Enemy casts: the engine event (eskill with `end`, script-05/165) with the page clock, and the moments a cast bar over an enemy starts
# (its fill goes from 0 %), with the bar and figure boxes (the bar stands over the figure).
FOE_CAST = """()=>{const o=Battle.step;window.__ec=[];Battle.step=function(s){const pace=Math.max(1,s.heroes.concat(s.pets||[],s.enemies).filter(u=>u.hp>0&&!u.totem&&!u.dummy).length);const r=o.apply(this,arguments);const t0=(r.find(e=>e.t==='turn')||{at:0}).at;r.forEach(e=>{if(e.t==='eskill'&&e.end!==undefined)window.__ec.push({t:performance.now(),pace:pace,src:e.src,from:e.at-t0,to:e.end-t0,name:e.name,hit:0});if(e.t==='dmg'&&e.amt>0){const c=__ec.filter(x=>x.src===e.src&&x.name===e.fx).pop();if(c&&!c.hit){c.hit=e.amt;c.ht=performance.now();c.hs=e.at-t0;c.hp=pace;}}});return r;};
  window.__fc=[];new MutationObserver(r=>{r.forEach(m=>{const i=m.target;if(i.tagName!=='I'||!i.parentElement||!i.parentElement.classList.contains('az-spec-bar'))return;const cb=i.closest('.cb'),tok=cb&&cb.closest('.tok.foe');
    if(tok&&/width: 0%/.test(m.oldValue||'')){const a=cb.getBoundingClientRect(),b=tok.querySelector('.tc').getBoundingClientRect();window.__fc.push({t:performance.now(),label:i.parentElement.getAttribute('aria-label')||'',cbBottom:a.bottom,tcTop:b.top,shown:!cb.hidden});}});}).observe(document.getElementById('tokens'),{subtree:true,attributes:true,attributeOldValue:true,attributeFilter:['style']});}"""

GAP_S = lambda speed: max(0.3, 0.15 * min(speed, 8)) / speed  # pause between actions on screen (170 actionGap, owner 2026-12-19); between turns only what is left of it since the last action
TURN = 2  # Battle.TURN_SEC, checked below

def foe_turns(w, button):
    """Enemy turns shown whole: (turn length on screen, expected, hits [(s from the turn start, value)], expected second of every
    hit on screen, expected count)  for every enemy turn with one target, the first swing landed (the misses after it are not waited for), no skill and no stun, root or
    fear; `button` is the speed button; the display goes as many times faster as there are fighters taking turns (230 battlePace), so a battle lasts as long as in Classic. Every swing is its own event at its engine second (e.at, script-05/165)."""
    res, tr = [], w['tr']
    for a, b in zip(tr, tr[1:]):
        if a['side'] != 'enemy' or not a['sw'] or a['cc'] or a['sw']['from'] > 0:
            continue
        speed = button * a['pace']
        hu = [(x['t'], x['v']) for x in w['hu'] if a['t'] <= x['t'] < b['t']]
        if a['sk'] or len({x['tgt'] for x in a['hits']}) != 1:
            continue
        exp = [x['s'] / speed for x in a['hits'] if x['amt']]  # a miss, dodge or parry shows a word, not a number
        if not exp or not a['hits'][0]['amt']:
            continue
        res.append(((b['t'] - a['t']) / 1000, TURN * a['rate'] / speed, [((t - a['t']) / 1000, v) for t, v in hu], exp, len(exp), speed))
    return res

# How full the hero's cast bar is when it goes away; a cast cut by the enemy, and an end with the hero or the fight, do not count.
BAR = """()=>{window.__ends=[];let w=0,cut=0;const o=Battle.step;Battle.step=function(s){const r=o.apply(this,arguments);if(s===window.__fs&&(s.over||r.some(e=>e.t==='castEnd')||(!s.heroes[0].casting&&!r.some(e=>e.t==='skill'&&e.held))))cut=performance.now();return r;};
  setInterval(()=>{const c=document.querySelector('.tok.hero .cb');if(!c)return;if(c.hidden){if(w&&performance.now()-cut>1500)__ends.push(Math.round(w));w=0;return;}
    const i=c.querySelector('.az-spec-bar i');w=i.getBoundingClientRect().width/Math.max(1,i.parentElement.getBoundingClientRect().width)*100;},16);}"""
CAST = "()=>{const st=Battle.createBattle({party:[{cls:'mage',spec:'fire',level:30,main:true,race:'human',outfit:1}],main:'mage',level:30,encounter:'test',seed:1,test:{mode:'dps',level:30,count:1,limit:30}});return Battle.castSeconds(st.heroes[0],'fireball');}"

def casts(w, name, secs):
    """(start, land) of every cast of `name`: the yellow bar starting with its name, then the first damage number over a dummy in the second half of the
    cast or later (`secs` on screen): the number of the previous spell and small burning ticks (under 30) come while the next one is already being cast."""
    fl, res = [x for x in w['fl'] if not x['hurt']], []
    for x in w['cs']:
        if name in x['label'] and (not res or x['t'] - res[-1][0] > 200):
            land = next((y for y in fl if y['t'] > x['t'] + secs * 500 and (y['v'] or 0) >= 30), None)
            if land:
                res.append((x['t'], land['t']))
    return res

def seeded(pg, save):
    """Open the game with a synthetic save: the save is put on a small page of the same server (a 404 page), so the 42 MB game loads once."""
    pg.goto(URL.rsplit('/', 1)[0] + '/seed-save', wait_until='load')
    pg.evaluate("(d)=>{localStorage.clear();localStorage.setItem(d.k,JSON.stringify(d.s))}", {'k': KEY, 's': save})
    pg.goto(URL, wait_until='load', timeout=180000)

def polygon(pg, count, spec, cls='mage'):
    """A fresh page on the Polygon «Урон» with `count` dummies, the banner watch on, the fight started at x1."""
    hero['cls'] = cls; hero['specs'] = {'me': spec, cls: spec}
    seeded(pg, {'chars': [dict(hero, hxp={'me': XP_AT[str(hero['level'])]})], 'cur': hero['id'], 'hardcoreTold': True, 'sound': False, 'compAll': False})
    pg.locator('#pa-enter').click(); pg.locator('#sel-enter').click()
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

XP_AT = {}
try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        pg = b.new_context(viewport={'width': 412, 'height': 915}).new_page(); errors = []
        pg.on('pageerror', lambda e: errors.append(str(e))); pg.route('https://**/*', lambda r: r.abort())
        pg.goto(URL, wait_until='load', timeout=180000)
        cast = pg.evaluate(CAST); ball, bliz = pg.evaluate("()=>[Battle.SKILLS.fireball.name,Battle.SKILLS.blizzard.name]")
        XP_AT = pg.evaluate("()=>{const r={};for(let l=1;l<=60;l++)r[l]=Battle.xpAt(l);return r}")
        assert pg.evaluate('()=>Battle.TURN_SEC') == TURN
        assert cast >= 3, ('Fireball cast at 30', cast)
        # One dummy, Fire: Fireball at x1, then at x4.
        polygon(pg, 1, 'fire')
        fb = until(pg, lambda w: casts(w, ball, cast), 160)
        assert fb, 'a Fireball was cast at x1'
        pg.screenshot(path=str(out / 'x1-fireball.png'))
        d1 = (fb[0][1] - fb[0][0]) / 1000
        assert abs(d1 - cast) < 0.5, ('x1: Fireball lands one cast time after its start', d1, cast)
        pg.locator('[data-speed="4"]').click()
        n0 = len(casts(pg.evaluate('()=>({bn:__bn,fl:__fl,cs:__cs})'), ball, cast / 4))
        fb4 = until(pg, lambda w: casts(w, ball, cast / 4)[n0 + 1:], 160)  # a cast that started after the switch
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
        for _ in range(48):  # up to 24 s: until two white pairs and five squares are on screen
            pg.wait_for_timeout(500)
            w = pg.evaluate('()=>({fl:__fl,sq:__sq,sp:window.__st?Battle.autoSwingSec(__st.heroes[0]):0})')
            nums = [x for x in w['fl'] if not x['hurt'] and (x['v'] or 0) > 15]  # Rend ticks (8) come between the blows
            white = [(a2, b2) for a2, b2 in zip(nums, nums[1:]) if abs((b2['t'] - a2['t']) / 1000 - w['sp']) < 0.3 and abs(b2['v'] - a2['v']) <= 1]
            if len(white) >= 2 and len(w['sq']) >= 5:
                break
        assert len(white) >= 2, ('x1: white hits of a turn one weapon speed apart', w['sp'], [(round(x['t'] / 1000, 2), x['v']) for x in nums])
        sq = [(b2 - a2) / 1000 for a2, b2 in zip(w['sq'], w['sq'][1:])]
        assert len(sq) >= 4 and min(sq) >= 0.6, ('x1: skill squares light up one after another', [round(g, 2) for g in sq])
        # Quest fight: enemy turns in their own seconds, every hit at its engine second, at x1 and at x4.
        def quest_fight(hero, quest):
            seeded(pg, {'chars': [dict(hero, hxp={'me': XP_AT[str(hero['level'])]})], 'cur': hero['id'], 'hardcoreTold': True, 'sound': False, 'compAll': False, 'allQ': True})
            pg.evaluate(FOE); pg.locator('#pa-enter').click(); pg.locator('#sel-enter').click()
            pg.locator('#bnav [data-tab="map"]').click(); pick_quest(pg, quest)
            pg.locator('#q-take, #q-fight').first.wait_for(state='visible', timeout=20000)
            if pg.locator('#q-take').is_visible():
                pg.locator('#q-take').click()
            pg.locator('#q-fight').click(); pg.locator('[data-speed="1"]').wait_for(state='visible', timeout=60000)
        foes = {}
        for speed in (1, 4):
            # Defias Bandits of «manhunt», Elwynn — x4 in the same fight while two bandits are up, else a fresh one (the bandits often die within one x1 window);
            # a fight that ended without a clean turn (a skill in every turn, a missed first swing) is fought again, up to 3 times
            got = None
            for _try in range(3):
                if speed == 1 or _try or not pg.evaluate('()=>!!window.__fs&&!__fs.over&&__fs.enemies.filter(e=>e.hp>0).length>=2'):
                    quest_fight(classic_hero, 'manhunt')
                pg.locator('[data-speed="%d"]' % speed).click()
                t_from = pg.evaluate('()=>performance.now()')
                for _ in range(240):
                    fw = pg.evaluate('(t)=>({tr:__tr.filter(x=>x.t>=t),hu:__hu.filter(x=>x.t>=t),over:!!(window.__fs&&__fs.over)})', t_from)
                    got = [x for x in foe_turns(fw, speed) if x[4] >= 1][:1]
                    if got or (fw['over'] and fw['tr']):  # before the first turn __fs may still be another, finished battle state
                        break
                    pg.wait_for_timeout(250)
                if got:
                    break
            assert got, ('x%d: an enemy turn with its hits' % speed, fw)
            span, want, hu, exp, n, pace = got[0]
            tag = 'x%d' % speed
            assert pace >= 2 * speed, (tag + ': a hero and an enemy — at least twice as fast as the clock', pace)
            if speed == 1:
                pg.screenshot(path=str(out / 'x1-enemy-turn.png'))
            assert -0.05 < span - want < GAP_S(pace) + 0.25 / max(1, speed / 2), (tag + ': an enemy turn lasts its 2 s', round(span, 2), round(want, 2))
            assert len(hu) == n, (tag + ': every hit of the turn shown', n, hu)
            # every hit lands at its engine second; the first one, after the skill square (and the enemy skill, if any)
            at = [round(t, 2) for t, _ in hu]
            first = (2 * max(90, 380 / pace) + max(300, 150 * min(pace, 8)) / pace) / 1000  # skill square, enemy skill, pause, hit square (170); the number floats up to ~0.2 s later (150 animateStep)
            assert at[0] < max(exp[0], 0) + first + 0.3, (tag + ': the first hit at its second', at, first, exp)
            assert all(abs(t - exp[k]) < 0.25 for k, t in enumerate(at) if k), (tag + ': every hit at its second', [round(x, 2) for x in exp], at)
            foes[tag] = (round(span, 2), round(want, 2), n, at, [round(x, 2) for x in exp])
        # Enemy cast: the Pillager's Fireball bar over it, the damage over the hero one cast time later, at x1 and x4.
        # A bar is paired with its cast (the last engine cast before the bar starts); only a cast that hit gives a number (a miss shows a
        # word); no hit cast in the window or the result screen up (the Pillager killed or fled first) — a fresh fight, up to 3.
        foe_cast = {}; fresh = True
        for speed in (1, 4):
            got = None
            for _try in range(3):
                if fresh:
                    quest_fight(caster_hero, 'wf_militia2'); pg.evaluate(FOE_CAST)
                pg.locator('[data-speed="%d"]' % speed).click()
                t_from = pg.evaluate('()=>performance.now()')
                for _ in range(240):
                    wc = pg.evaluate('(t)=>({fc:__fc.filter(x=>x.t>=t),hu:__hu.filter(x=>x.t>=t),ec:__ec,over:(()=>{const x=document.getElementById("result");return !!x&&x.offsetParent!==null;})()})', t_from)
                    for c in wc['fc']:
                        ec = [x for x in wc['ec'] if x['t'] <= c['t'] + 50]
                        land = next((h for h in wc['hu'] if h['t'] > c['t'] and abs((h['v'] or 0) - ec[-1]['hit']) <= 1), None) if ec and ec[-1]['hit'] else None
                        if ec and ec[-1]['hit'] and land:
                            got = (c, (land['t'] - c['t']) / 1000, (ec[-1]['ht'] - c['t']) / 1000 + ec[-1]['hs'] / (ec[-1]['hp'] * speed), ec[-1]['hp'] * speed); break
                    if got or wc['over']:
                        break
                    pg.wait_for_timeout(250)
                fresh = not got or wc['over']
                if got:
                    break
            assert got, ('x%d: an enemy cast bar and its damage' % speed, wc)
            c, d, want, pace = got  # a cast longer than the 2 s turn ends in a later turn of the enemy: at its second of the turn where the engine lands it
            if speed == 1:
                pg.screenshot(path=str(out / 'x1-enemy-cast.png'))
            assert c['shown'] and c['cbBottom'] <= c['tcTop'] + 1, ('x%d: the enemy cast bar stands over its figure' % speed, c)
            fly = min(760, 600 / pace * 0.72) / 1000  # the missile flies after the cast ends, then the number (150 animateStep: D)
            assert want - 0.15 < d < want + fly + 0.3, ('x%d: the enemy cast lands one cast time after its bar starts (and the missile flight)' % speed, round(d, 2), round(want, 2), round(fly, 2), c['label'])
            foe_cast['x%d' % speed] = (c['label'], round(d, 2), round(want, 2))
        # A hero's cast over the turns of the others (owner 2026-12-25: the bar must not break off half way): when the spell lands, the bar is full.
        quest_fight(dict(caster_hero, id='bar-1', cls='mage', specs={'me': 'fire', 'mage': 'fire'}), 'wf_militia2')
        pg.evaluate(BAR); pg.locator('[data-speed="1"]').click()
        for _ in range(120):
            pg.wait_for_timeout(250); bars = pg.evaluate('()=>__ends')
            if len(bars) >= 4:
                break
        assert len(bars) >= 2 and all(x >= 90 for x in bars), ('the cast bar is full when the spell lands', bars)
        print('ok the hero cast bar is full at the landing, %', bars)
        assert not errors, errors
        print('ok enemy cast bar %s (label, on screen s, expected s)' % foe_cast)
        print('ok enemy turns %s (on screen: turn s, expected s, hits, hit s from the turn start, expected hit s)' % foes)
        print('ok x1 Fireball %.2f s (cast %.2f), x4 %.2f s; Blizzard tick gaps %s; warrior white hits %.2f s apart x%d, squares >= %.2f s apart' % (d1, cast, d4, [round(g, 2) for g in gaps], w['sp'], len(white), min(sq)))
        b.close()
finally:
    srv.shutdown()
print('Turn seconds passed: casts land after their cast time, x4 four times faster, channel ticks one second apart, white hits one by one, actions one after another, enemy turns in their 2 s with every hit at its second.')
