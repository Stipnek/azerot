"""The battle moves without counting the page anew (owner 2026-12-26: «замеры размеров в бою, лишние перерисовки»). Combined build on the clock of the game (60 frames a second on any machine), phone 390x844, a room
of the Stockade with five heroes, isolated synthetic save:
- health, mana and cast bars change by transform only, never by width or left;
- a figure that stands is measured once, not at every blow: few getBoundingClientRect calls for a frame;
- numbers still come up over the figure they belong to, also after the page has been scrolled and the screen turned, and when a busy browser begins a move late;
- the skill bars of a new party are reckoned in small pieces while its window is open, not in one second-long piece at the start, and come out the same;
- one who leaves at once waits only for the bar of the own hero: those of the companions are reckoned in the fight, in small pieces, and are the same too;
- the icons of the skill bar are not made anew several times a second, nor those of the effects over the figures;
- no style rule asks the whole page at every change (body:has)."""
import json
from playwright.sync_api import sync_playwright
from browser_test_page import game_clock, hold, later, light_preview, play_for, serve, shown

KEY = 'azeroth-arms-hero-v1'


srv = serve(light_preview('combined.html'))
PARTY = ['me', 'warrior', 'priest', 'rogue', 'hunter']
HERO = {'id': 'a', 'name': 'Аэлин', 'race': 'human', 'cls': 'mage', 'level': 25, 'xpCurve': 2, 'hxp': {}, 'party': PARTY, 'specs': {'me': 'fire', 'warrior': 'prot'}, 'talentsV': 2, 'items': {'159': 12}, 'gear': {}, 'money': 900, 'q': {},
        'zone': 'westfall', 'at': 'sentinel', 'explored': {'sentinel': 1}, 'intro': {'elwynn': 1, 'westfall': 1}, 'starterKit': 1, 'starterMeals': 1, 'onboarding': False, 'tav': {'st': 1, 'coll': {}}}
SEED = """({key, hero}) => { hero.party.forEach(k => hero.hxp[k] = Battle.xpAt(hero.level)); localStorage.setItem(key, JSON.stringify({chars: [hero], cur: 'a', sound: false, compAll: true, hardcoreTold: true, allQ: true, speed: 2})); }"""
WATCH = """() => { const w = window.__w = {rects: 0, frames: 0, moved: {}, far: [], floats: 0, icons: 0, again: 0}, own = Element.prototype.getBoundingClientRect;
  Element.prototype.getBoundingClientRect = function () { w.rects++; return own.call(this); };
  document.addEventListener('transitionrun', e => { if (e.target.closest('#battle')) w.moved[e.propertyName] = (w.moved[e.propertyName] || 0) + 1; }, true);
  new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => { if (n.tagName === 'IMG' || n.querySelector && n.querySelector('img')) w.icons++; }))).observe(document.getElementById('skillbar'), {childList: true, subtree: true});
  /* a figure on the move: the number belongs to a place where it was in the last frames, on a slow machine it is already further */
  const drawn = [], places = () => { const s = own.call(document.getElementById('stage')); return [...document.querySelectorAll('.tok .tc')].map(t => { const r = own.call(t); return [r.left - s.left + r.width / 2, r.top - s.top + r.height / 2]; }); };
  const names = l => [...l].filter(n => n.nodeType === 1).map(n => (n.querySelector('img') || n).getAttribute('src') || n.textContent).join();
  new MutationObserver(ms => ms.forEach(m => { if (m.target.matches('.bfs, .bgs') && m.removedNodes.length && names(m.addedNodes) === names(m.removedNodes)) w.again++; })).observe(document.getElementById('tokens'), {childList: true, subtree: true});
  new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => { if (n.nodeType !== 1 || n.classList.contains('az-proc')) return; w.floats++; const x = parseFloat(n.style.left), y = parseFloat(n.style.top) + 6;
    const near = Math.min(...drawn.flat().concat(places()).map(c => Math.hypot(Math.max(0, Math.abs(c[0] - x) - 15), c[1] - y))); if (near > 14) w.far.push([n.textContent, Math.round(near), {at: [x, y].map(Math.round), frames: drawn.concat([places()]).map(f => f.map(c => c.map(Math.round).join()).join(' ')), moves: [...document.querySelectorAll('.tok')].map(e => e.getAnimations().map(a => a.playState + ' ' + Math.round(a.currentTime) + '/' + a.effect.getTiming().duration).join() + ' ' + e.style.translate).join('; ')}]); }))).observe(document.getElementById('fx'), {childList: true});
  const k = () => { w.frames++; drawn.push(places()); if (drawn.length > 3) drawn.shift(); requestAnimationFrame(k); }; requestAnimationFrame(k); }"""

COUNT = "()=>{window.__s=0;const step=Battle.step;Battle.step=function(st){if(st.test)__s++;return step.apply(this,arguments)}}"
LATE = "()=>{const own=Element.prototype.animate;Element.prototype.animate=function(){const a=own.apply(this,arguments);if(this.matches('.tok')){a.pause();setTimeout(()=>{if(a.playState==='paused')a.play()},400)}return a}}"
SAVED = "([key,n])=>Object.keys(JSON.parse(localStorage.getItem(key)).chars[0].skillBars).length===n"
BARS = "key=>JSON.stringify(JSON.parse(localStorage.getItem(key)).chars[0].skillBars)"

with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True).new_page(); errors = []; game_clock(pg, fps=60)
    pg.set_default_timeout(30000); pg.on('pageerror', lambda e: errors.append(str(e))); pg.route('https://**/*', lambda r: r.abort())
    pg.goto(f'http://127.0.0.1:{srv.server_port}/combined.html?ambush=0&testentry=1', wait_until='domcontentloaded', timeout=90000); pg.wait_for_function('!!window.Battle'); pg.evaluate(SEED, {'key': KEY, 'hero': HERO})
    pg.reload(wait_until='domcontentloaded'); pg.locator('#pa-enter').click(); hold(pg); pg.locator('#sel-enter').click(); shown(pg.locator('#bnav [data-tab="map"]')).click()
    pg.evaluate("()=>{const n=Battle.newRun;Battle.newRun=function(){const r=n.apply(this,arguments);r.rooms=['stock_hall'];return r}}")
    # reckoned ahead: nothing is left for the start
    pg.evaluate(COUNT); pg.locator('#dm-map-entry').click(); play_for(pg, '()=>{const n=__s,was=window.__was;window.__was=n;return n>0&&n===was}', step=700); ahead = pg.evaluate('()=>__s')
    shown(pg.locator('#dm-lobby [data-dm-start]')).click(); shown(pg.locator('#battle')); assert pg.evaluate('()=>__s') == ahead > 1000, ('nothing is left for the start', ahead, pg.evaluate('()=>__s'))
    play_for(pg, SAVED, [KEY, len(PARTY)]); bars = pg.evaluate(BARS, KEY); later(pg, 1500)
    pg.evaluate(WATCH); play_for(pg, '()=>__w.floats>=6&&__w.frames>240'); r = pg.evaluate('()=>__w')
    assert r['moved'].get('transform', 0) > 5 and not {'width', 'left', 'top', 'height'} & set(r['moved']), ('bars go by transform', r['moved'])
    assert r['rects'] / r['frames'] < 9, ('few measures for a frame', r['rects'], r['frames']); assert not r['far'], ('numbers over their figures', r['far'])
    assert r['again'] <= 2, ('the icons of the effects stay, only their seconds change', r['again'])
    wide = pg.evaluate("()=>{const l=[],go=rs=>{for(const x of rs){if(x.selectorText&&/(^|,)\\s*(html|body|:root)[^\\s>+~,]*:has\\(/.test(x.selectorText))l.push(x.selectorText);if(x.cssRules)go(x.cssRules)}};for(const s of document.styleSheets)go(s.cssRules);return l}"); assert not wide, ('body:has() makes the browser walk the whole page at every change: use a class', wide)
    assert r['icons'] <= 12, ('the icons of the skill bar stay', r['icons']); print('ok phone', {k: r[k] for k in ('rects', 'frames', 'floats', 'icons')})
    # the page under the battle has been scrolled: the numbers go with the stage
    pg.evaluate("()=>{const d=document.createElement('div');d.id='tall';d.style.height='900px';document.body.append(d);scrollTo(0,150);__w.floats=0;__w.far=[]}"); assert pg.evaluate('()=>scrollY') > 100
    play_for(pg, "()=>__w.floats>=4||!document.getElementById('result').hidden"); r = pg.evaluate('()=>__w'); assert not r['far'], ('numbers over their figures on a scrolled page', r['far']); print('ok scrolled', r['floats'])
    pg.evaluate("()=>{document.getElementById('tall').remove();scrollTo(0,0)}")
    pg.set_viewport_size({'width': 844, 'height': 390}); later(pg, 700); pg.evaluate('()=>{__w.floats=0;__w.far=[]}')
    if pg.locator('#result').is_hidden():
        play_for(pg, "()=>__w.floats>=4||!document.getElementById('result').hidden"); r = pg.evaluate('()=>__w'); assert not r['far'], ('numbers over their figures after the turn', r['far']); print('ok turned', r['floats'])
    # the same party by one who leaves at once: reckoned at the start and in the fight
    q = game_clock(b.new_context(viewport={'width': 390, 'height': 844}).new_page(), fps=60); q.route('https://**/*', lambda r: r.abort()); q.goto(pg.url, wait_until='domcontentloaded', timeout=90000); q.wait_for_function('!!window.Battle'); q.evaluate(SEED, {'key': KEY, 'hero': HERO}); q.reload(wait_until='domcontentloaded')
    q.locator('#pa-enter').click(); hold(q); q.locator('#sel-enter').click(); shown(q.locator('#bnav [data-tab="map"]')).click(); q.evaluate(COUNT); q.evaluate("()=>{const t=window.setTimeout;window.setTimeout=function(f,ms){return ms===250&&/slice/.test(f.toString()+f.name)?0:t.apply(this,arguments)}}")
    q.locator('#dm-map-entry').click(); later(q, 500); assert q.evaluate('()=>__s') == 0; shown(q.locator('#dm-lobby [data-dm-start]')).click(); shown(q.locator('#battle'))
    start = q.evaluate('()=>__s'); assert 0 < start < ahead / 2, ('only the own hero holds the start', start, ahead); play_for(q, 'n=>__s>=n', ahead); play_for(q, SAVED, [KEY, len(PARTY)])
    made = q.evaluate('()=>__s'); assert made == ahead, ('as many steps as ahead', made, ahead)
    late, early = json.loads(q.evaluate(BARS, KEY)), json.loads(bars); assert late == early, ('the same bars', {k: (late[k], early[k]) for k in early if late.get(k) != early[k]}); assert set(json.loads(bars)) == set(PARTY); q.context.close(); print('ok bars reckoned ahead', ahead)
    # a busy browser begins a move late: by the clock it is over, while the figure has not set off yet or stands at the end of its lunge
    q = game_clock(b.new_context(viewport={'width': 390, 'height': 844}).new_page(), fps=60); q.route('https://**/*', lambda r: r.abort()); q.goto(pg.url, wait_until='domcontentloaded', timeout=90000); q.wait_for_function('!!window.Battle'); q.evaluate(SEED, {'key': KEY, 'hero': HERO}); q.reload(wait_until='domcontentloaded')
    q.locator('#pa-enter').click(); hold(q); q.locator('#sel-enter').click(); shown(q.locator('#bnav [data-tab="map"]')).click(); q.locator('#dm-map-entry').click(); shown(q.locator('#dm-lobby [data-dm-start]')).click(); shown(q.locator('#battle'))
    q.evaluate(WATCH); q.evaluate(LATE); play_for(q, "()=>__w.floats>=45||!document.getElementById('result').hidden"); r = q.evaluate('()=>__w')
    assert r['floats'] >= 20 and not r['far'], ('numbers over their figures when a move begins late', r['floats'], r['far']); q.context.close(); print('ok late moves', r['floats'])
    assert not errors, errors; b.close()
print('Smooth battle: bars by transform, figures measured once, numbers over their figures, icons stay')
