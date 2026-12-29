"""Live battle (owner 2026-12-25): everybody acts at once on one clock, x1 is one battle second a real second, x2-x8 speed it up.
Combined build, Chromium, isolated synthetic saves, quest fight «wf_militia2» (a Defias Pillager casts Fireball of the VMaNGOS spell list).
The engine seconds (`at`, `end`) are checked by scripts/test_battle_timeline.cjs; here only the screen against them:
- a level 15 fire mage at x1 (phone) and at x4 (wide screen): the cast bar lasts its engine seconds and is full when the spell lands (a cast cut by the
  enemy or by the end of the fight does not count); every number of direct damage is over the figures at its second (plus the missile flight);
  somebody else acts while the hero casts; nobody acts after dying; the battle lasts as long as its engine seconds;
- the enemy cast bar stands over its figure, the hero's is the strip #cast over the skill bar (owner 2026-12-25);
- a mage running from a frozen enemy: the «Отход» bar for the seconds of the run, no action of the hero, the enemy falls behind smoothly;
- «Пауза» stops the bar and the numbers, and the fight goes on from the same place."""
import functools, http.server, statistics, threading
from pathlib import Path
from playwright.sync_api import sync_playwright
from lib_journal import pick_quest

class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory='preview'))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = 'http://127.0.0.1:%d/combined.html?ambush=0&testentry=1' % srv.server_port  # real speed is what this test measures
KEY = 'azeroth-arms-hero-v1'
out = Path('test-results/live-battle'); out.mkdir(parents=True, exist_ok=True)
HERO = {'id': 'live-1', 'name': 'Секунда', 'race': 'human', 'cls': 'mage', 'level': 15, 'xpCurve': 2, 'hxp': {}, 'party': ['me'],
        'specs': {'me': 'fire', 'mage': 'fire'}, 'items': {}, 'gear': {}, 'money': 0, 'q': {},
        'zone': 'westfall', 'at': 'beach', 'intro': {'elwynn': 1, 'westfall': 1}, 'onboarding': False, 'starterKit': 1, 'tav': {'st': 0, 'coll': {}}}
# Engine events of the fight on screen, the cast bars (start, end, how full, over the figure or not), numbers and actions with the page clock.
WATCH = """()=>{const w=window.__w={ev:[],bars:[],nums:[],plays:[],late:[],st:null,steps:0},o=Battle.step;
  Battle.step=function(s){const r=o.apply(this,arguments);if(!s.test&&!s.over|| s===w.st){w.st=s;w.steps++;r.forEach(e=>w.ev.push(Object.assign({cur:s.current},e)));}return r;};
  new MutationObserver(r=>r.forEach(m=>m.addedNodes.forEach(x=>{if(x.classList&&x.classList.contains('ffct')&&/[0-9]/.test(x.textContent)&&!x.classList.contains('tick'))w.nums.push({t:performance.now(),v:+x.textContent.match(/[0-9]+/)[0]})}))).observe(document.getElementById('fx'),{childList:true});
  new MutationObserver(()=>{const p=document.getElementById('fx-over').dataset.play;if(!p)return;const id=p.split(' ')[1],t=document.getElementById('t-'+id);w.plays.push({t:performance.now(),id});if(t&&t.classList.contains('dead'))w.late.push(p);}).observe(document.getElementById('fx-over'),{attributes:true,attributeFilter:['data-play']});
  const open={};w.gaps=[];let seen=performance.now();requestAnimationFrame(function frame(){const now=performance.now();if(now-seen>34)w.gaps.push([seen,now]);seen=now;requestAnimationFrame(frame);});setInterval(()=>document.querySelectorAll('.tok').forEach(t=>{const id=t.dataset.id,c=id==='h0'?document.getElementById('cast'):t.querySelector('.cb');if(!c)return;const on=!c.hidden,b=open[id],i=c.querySelector('.az-spec-bar i'),full=100*parseFloat((/scaleX.(.+?).$/.exec(i.style.transform)||[0,0])[1])||0,label=c.querySelector('.az-spec-bar b span')?.textContent||'';
    if(b&&(!on||b.label!==label||!b.chan&&full<b.full-60)){b.end=performance.now();w.bars.push(b);delete open[id];}
    if(on&&!open[id]){const a=c.getBoundingClientRect(),f=t.querySelector('.tc').getBoundingClientRect();open[id]={id,label,chan:c.classList.contains('chan'),t:performance.now(),above:a.bottom<=f.top+1,full};}
    if(open[id])open[id].full=full;}),8);}"""


def fight(b, vp, speed):
    pg = b.new_context(viewport=vp).new_page(); errors = []
    pg.on('pageerror', lambda e: errors.append(str(e))); pg.route('https://**/*', lambda r: r.abort())
    pg.goto(URL.rsplit('/', 1)[0] + '/seed-save', wait_until='load')  # the save is put on a small page of the same server, so the game loads once
    pg.evaluate("(d)=>{localStorage.clear();localStorage.setItem(d.k,JSON.stringify(d.s))}", {'k': KEY, 's': {'chars': [dict(HERO, hxp={'me': XP})], 'cur': 'live-1', 'hardcoreTold': True, 'sound': False, 'compAll': False, 'allQ': True, 'speed': speed}})
    pg.goto(URL, wait_until='load', timeout=180000)
    pg.locator('#pa-enter').click(); pg.locator('#sel-enter').click()
    pg.locator('#bnav [data-tab="map"]').click(); pick_quest(pg, 'wf_militia2')
    pg.locator('#q-take, #q-fight').first.wait_for(state='visible', timeout=20000)
    if pg.locator('#q-take').is_visible():
        pg.locator('#q-take').click()
    pg.evaluate(WATCH); pg.locator('#q-fight').click(); pg.locator('[data-speed="%d"]' % speed).wait_for(state='visible', timeout=60000)
    assert pg.locator('[data-speed="%d"]' % speed).get_attribute('aria-pressed') == 'true', 'the saved speed'
    return pg, errors


def check(w, speed, tag):
    ev, turn = w['ev'], w['turn']
    hero = [b for b in w['bars'] if b['id'] == 'h0' and not b['chan'] and b['label'] != 'Отход']
    casts = [e for e in ev if e['t'] == 'cast' and e['id'] == 'h0']; cuts = [e['at'] for e in ev if e['t'] == 'castEnd' and e['id'] == 'h0']
    lands = [e for e in ev if e['t'] == 'skill' and e['src'] == 'h0' and e.get('held')]
    pairs = []  # (cast, its landing, its bar), in order; a cast without a landing was cut or left
    for k, c in enumerate(casts):
        till = casts[k + 1]['at'] if k + 1 < len(casts) else 1e9
        land = next((x for x in lands if c['at'] < x['at'] <= till + 1e-6 and x['skill'] == c['skill']), None)
        if land and k < len(hero):
            pairs.append((c, land, hero[k]))
    assert len(pairs) >= 3, (tag, 'casts with their bars', len(casts), len(hero), cuts)
    zero = statistics.median(b['t'] / 1000 - c['at'] / speed for c, _, b in pairs)  # the page second of the battle second 0
    first = min(b['t'] / 1000 - c['at'] / speed for c, _, b in pairs)  # the same without lateness: the clock of the battle never runs ahead of the page, a busy page only shows things later
    for c, land, bar in pairs:
        want, got = (land['at'] - c['at']) / speed, (bar['end'] - bar['t']) / 1000
        # frames the machine did not draw (gaps over two frames): the bar may last longer by that time and stop short of full by it; a page that drew them all has 0.2 s and 90%
        stall = sum(max(0, min(z, bar['end'] + 50) - max(a, bar['t'] - 50)) for a, z in w['gaps']) / 1000
        # a page that stood at the second of the cast draws the bar late, so it is seen for less: forgiven is only the long frame this second fell in and the next one, which draws the bar
        due = (first + c['at'] / speed) * 1000; stood = [z for a, z in w['gaps'] if a <= due < z or a - 34 <= due <= a]; shown = max(stood, default=due)
        shown = max([z for a, z in w['gaps'] if abs(a - shown) < 1], default=shown) if stood else due; late = max(0, min(shown, bar['t']) - due) / 1000
        assert -0.2 - late < got - want < 0.2 + stall, (tag, 'the bar lasts the cast', c['skill'], round(got, 2), round(want, 2), 'the page stood', round(stall, 2))
        assert bar['full'] >= 90 - 100 * stall / want, (tag, 'the bar is full when the spell lands', c['skill'], bar['full'], 'the page stood', round(stall, 2))
    # numbers of direct damage at their seconds
    hits = [e for e in ev if e['t'] == 'dmg' and not e.get('dot') and (e.get('amt') or 0) >= 1]; lost = []
    for e in hits:
        t = zero + e['at'] / speed; stood = sum(z - a for a, z in w['gaps'] if zero < z / 1000 < t + 1.1) / 1000
        if not any(first - zero - 0.15 < n['t'] / 1000 - t < 1.1 + stood and abs(n['v'] - e['amt']) <= 1 for n in w['nums']):
            lost.append((e['src'], e['tgt'], e['amt'], e.get('absorbed'), e.get('fx') or e.get('skill'), e['at'], [(round((n['t'] / 1000 - zero) * speed, 2), n['v']) for n in w['nums'] if abs(n['v'] - e['amt']) <= 1]))
    assert hits and len(lost) <= 0.1 * len(hits), (tag, 'numbers at their second', len(hits), lost)
    # somebody else acts while the hero casts
    both = sum(1 for p in w['plays'] if p['id'] != 'h0' and any(b['t'] + 50 < p['t'] < b['end'] - 50 for _, _, b in pairs))
    assert both >= 1, (tag, 'an enemy acts during the hero cast', both)
    assert not w['late'], (tag, 'nobody acts after dying', w['late'])
    last = max(e['at'] for e in ev if e['t'] in ('dmg', 'death', 'skill'))
    span, want = w['done'] / 1000 - zero, last / speed
    assert -0.3 < span - want < 2.5, (tag, 'the fight lasts its engine seconds', round(span, 1), round(want, 1))  # + the last flight and the result
    foe = [b for b in w['bars'] if b['id'][0] == 'e']
    assert foe and all(b['above'] for b in foe), (tag, 'enemy cast bars over the figures', foe[:3])
    return '%s: %d casts, %d of %d numbers, %d enemy actions during casts, %.1f s on screen for %.1f s' % (tag, len(pairs), len(hits) - len(lost), len(hits), both, span, last)


XP = 0
try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        pg = b.new_page(); pg.route('https://**/*', lambda r: r.abort()); pg.goto(URL, wait_until='load', timeout=180000)
        XP = pg.evaluate('()=>Battle.xpAt(15)'); assert pg.evaluate('()=>Battle.TURN_SEC') == 0.5; pg.close()
        for speed, vp in ((1, {'width': 412, 'height': 915}), (4, {'width': 1280, 'height': 800})):
            why = None
            for _try in range(3):  # a fight that is over before three whole casts is fought again
                pg, errors = fight(b, vp, speed)
                pg.locator('#result').wait_for(state='visible', timeout=120000)
                done = pg.evaluate('()=>performance.now()'); pg.wait_for_timeout(1200)  # the number of the last blow is still flying
                w = pg.evaluate("()=>({ev:__w.ev,bars:__w.bars,nums:__w.nums,plays:__w.plays,late:__w.late,gaps:__w.gaps,turn:Battle.TURN_SEC})"); w['done'] = done
                assert not errors, errors
                pg.screenshot(path=str(out / ('x%d-result.png' % speed)))
                try:
                    print('ok', check(w, speed, 'x%d' % speed)); why = None
                except AssertionError as e:
                    why = e
                    if 'casts with their bars' not in str(e):
                        raise
                pg.context.close()
                if not why:
                    break
            assert not why, why
        # Pause in the middle of a cast
        pg, errors = fight(b, {'width': 412, 'height': 915}, 1)
        BAR = "()=>{const c=document.getElementById('cast');return c&&!c.hidden?100*parseFloat((/scaleX.(.+?).$/.exec(c.querySelector('.az-spec-bar i').style.transform)||[0,0])[1])||0:null}"
        pg.wait_for_function("()=>{const c=document.getElementById('cast'),v=c&&!c.hidden?100*parseFloat((/scaleX.(.+?).$/.exec(c.querySelector('.az-spec-bar i').style.transform)||[0,0])[1]):0;if(v>20&&v<60){document.getElementById('pause').click();return true}return false}", timeout=60000, polling=16)
        pg.wait_for_timeout(1000)  # what was already flying lands
        a = pg.evaluate("()=>({n:__w.nums.length,s:__w.steps})"); v = pg.evaluate(BAR); pg.screenshot(path=str(out / 'paused.png')); pg.wait_for_timeout(1500)
        c = pg.evaluate("()=>({n:__w.nums.length,s:__w.steps})")
        assert v and pg.evaluate(BAR) == v and a == c, ('the pause stops the bar, the numbers and the engine', v, pg.evaluate(BAR), a, c)
        pg.locator('#pause').click(); pg.wait_for_function('(s)=>__w.steps>s', arg=c['s'], timeout=5000)
        assert not errors, errors
        print('ok pause holds the bar at %.0f%%' % v); pg.context.close()
        # The mage freezes the enemies with Frost Nova and runs (script-05/160); a long fight, so that they reach him
        # The engine runs ahead of the screen: it ends the run and clears leftBy while the bar and the figures still move, so the ones left behind are remembered.
        for _try in range(4):  # a fight whose engine gave no retreat is fought again; a retreat that is not shown still fails below
            pg, errors = fight(b, {'width': 412, 'height': 915}, 1)
            pg.wait_for_function('()=>__w.st'); pg.evaluate("()=>{const s=__w.st;s.enemies.forEach(e=>{e.maxHp*=6;e.hp*=6});s.heroes.forEach(h=>{h.maxHp*=5;h.hp*=5});window.__r=[];const left=new Set();setInterval(()=>{const c=document.getElementById('cast'),on=c&&!c.hidden&&c.textContent.includes('Отход');s.enemies.forEach(e=>{if(e.leftBy==='h0')left.add(e)});if(on||__r.length&&__r[__r.length-1].on)__r.push({on,t:performance.now(),d:[...left].map(e=>{const a=document.getElementById('t-'+e.id),v=getComputedStyle(a).translate.split(' ').map(parseFloat);return[e.id,Math.hypot(v[0]||0,v[1]||0)]})})},50)}")
            pg.locator('[data-speed="2"]').click()
            pg.wait_for_function("()=>__r.length&&!__r[__r.length-1].on||!document.getElementById('result').hidden", timeout=90000)
            if pg.evaluate("()=>__r.length>0||__w.ev.some(e=>e.t==='eskill'&&e.id==='retreat')"):
                break
            assert not errors, errors
            pg.context.close()
        else:
            raise AssertionError('no retreat in four fights')
        pg.wait_for_function('()=>__r.length&&!__r[__r.length-1].on', timeout=60000); pg.wait_for_timeout(300)
        w = pg.evaluate("()=>({r:__r,ev:__w.ev})"); run = next(e for e in w['ev'] if e['t'] == 'eskill' and e['id'] == 'retreat' and e.get('secs'))
        rows = w['r'][:next(i for i, x in enumerate(w['r']) if not x['on'])]; shown = (rows[-1]['t'] - rows[0]['t']) / 1000 * 2
        assert 0.4 <= shown <= run['secs'] + 0.6, ('the bar lasts the run', shown, run['secs'])
        acts = [e for e in w['ev'] if run['at'] + 0.01 < e['at'] < run['at'] + shown - 0.6 and (e['t'] in ('skill', 'auto') and e.get('src') == 'h0' or e['t'] == 'cast' and e['id'] == 'h0')]
        assert not acts, ('the hero does not act while he runs', acts)
        foe = next(i for i, _ in rows[len(rows) // 2]['d']); way = [d for x in rows for i, d in x['d'] if i == foe]
        assert way[0] - way[-1] > 5 and all(q <= p + 1.5 for p, q in zip(way, way[1:])), ('the enemy falls behind smoothly', way)
        assert not errors, errors
        print('ok retreat: %.1f s of running, the enemy falls behind by %.0f px' % (shown, way[0] - way[-1]))
        b.close()
finally:
    srv.shutdown()
print('Live battle passed: one clock for everybody, x1 is real time, full cast bars, numbers at their second, nobody acts after dying, the pause stops it all.')
