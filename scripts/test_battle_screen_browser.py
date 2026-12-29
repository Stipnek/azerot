"""The fight fits every screen (owner 2026-12-24: «на всех худо бедных телефонах», «процентно уменьшить иконки»). A Deadmines room with five heroes on
seven screens: portraits, bars and the boss frame do not cover each other, the cast bar of the hero is on the screen and covers no figure, buttons are 44 px or more; the
chosen speed is kept after a reload; the window after the fight keeps its buttons inside while the middle scrolls. Built game, synthetic save."""
import functools, http.server, threading
from pathlib import Path
from playwright.sync_api import sync_playwright

class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=str(Path(__file__).resolve().parents[1] / 'preview')))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = 'http://127.0.0.1:%d/combined.html?testentry=1' % srv.server_port
KEY = 'azeroth-arms-hero-v1'
out = Path('test-results/battle-screen'); out.mkdir(parents=True, exist_ok=True)
PARTY = ['me', 'priest', 'mage', 'rogue', 'hunter']
HERO = {'id': 'bs-1', 'name': 'Проверка', 'race': 'human', 'cls': 'warrior', 'level': 24, 'xpCurve': 2, 'hxp': {}, 'party': PARTY, 'specs': {'me': 'prot'}, 'items': {}, 'gear': {}, 'money': 0, 'q': {},
        'zone': 'westfall', 'at': 'sentinel', 'intro': {'elwynn': 1, 'westfall': 1}, 'onboarding': False, 'starterKit': 1, 'tav': {'st': 0, 'coll': {}}}
SCREENS = [(384, 740), (320, 568), (360, 560), (412, 915), (768, 1024), (740, 360), (568, 320)]
LAYOUT = """()=>{const box=e=>{const r=e.getBoundingClientRect();return {l:r.left,t:r.top,r:r.right,b:r.bottom}},bad=[],W=innerWidth,H=innerHeight,tall=H>W;
const hit=(a,b,k)=>Math.min(a.r,b.r)-Math.max(a.l,b.l)>k&&Math.min(a.b,b.b)-Math.max(a.t,b.t)>k;
const toks=[...document.querySelectorAll('#tokens .tok:not(.pet):not([data-behind])')].map(e=>({n:e.className+' '+(e.dataset.id||''),face:box(e.querySelector('.tc')),bars:box(e.querySelector('.bars'))}));
toks.forEach((a,i)=>toks.forEach((b,j)=>{if(i===j)return;if(i<j&&hit(a.face,b.face,3))bad.push(['faces',a.n,b.n]);if(tall&&hit(a.bars,b.face,3))bad.push(['bars under a face',a.n,b.n])}));
const boss=document.querySelector('#bossbar .wtf-hp'),bf=document.querySelector('.tok.boss .tc');if(!boss||!bf)bad.push('no boss');else if(hit(box(boss),box(bf),2))bad.push('the boss frame covers the boss');
const now=box(document.getElementById('cast'));if(now.l<0||now.r>W+.5||now.b>H+.5||now.t<0)bad.push(['cast bar',now]);document.querySelectorAll('#tokens .tok .tc').forEach(e=>{if(hit(box(e),now,3))bad.push(['cast bar over',e.parentElement.className])});const lb=box(document.getElementById('logbtn'));document.querySelectorAll('#skillbar .ab,.hud.tr button,.enr,.room').forEach(e=>{if(e.offsetWidth&&hit(box(e),lb,2))bad.push(['the log button over',e.className])});
document.querySelectorAll('.hud.tr button,#logbtn').forEach(b=>{const r=b.getBoundingClientRect();if(r.width&&(r.height<44||r.width<(W<350?39:43.5)||r.left<0||r.right>W+.5))bad.push(['button',b.textContent,r.width,r.height])});
document.querySelectorAll('.tok[data-behind] .tc').forEach(e=>{const r=box(e);if(r.l<0||r.r>W)bad.push(['behind the edge',r.l,r.r])});return {n:document.querySelectorAll('#tokens .tok:not(.pet)').length,bad}}"""
RESULT = """()=>{const w=document.getElementById('result').getBoundingClientRect(),bad=[],q=document.querySelector('.res-body');if(w.top<0||w.bottom>innerHeight+.5||w.left<0||w.right>innerWidth+.5)bad.push(['window',w.top,w.bottom]);
document.querySelectorAll('#result .btns button').forEach(b=>{const r=b.getBoundingClientRect();if(r.height<44||r.bottom>w.bottom||r.left<w.left||r.right>w.right||b.scrollWidth>b.clientWidth+1)bad.push([b.textContent,r.top,r.bottom,b.scrollWidth,b.clientWidth])});
q.querySelectorAll('.ui-item>summary>b,p,h3').forEach(e=>{if(e.scrollWidth>e.clientWidth+1)bad.push(['cut',e.textContent,e.scrollWidth,e.clientWidth])});const t=document.querySelector('#result>.ui-title').getBoundingClientRect();if(t.top<-.5)bad.push(['title',t.top]);return bad}"""
try:
    with sync_playwright() as p:
        b = p.chromium.launch(); errors = []
        pg = b.new_context(viewport={'width': 384, 'height': 740}).new_page()
        pg.add_init_script('{const r=Math.random;Math.random=()=>Math.max(.06,r())}')  # no road ambush (5%) on the way to the mines
        pg.on('pageerror', lambda e: errors.append(str(e))); pg.route('https://**/*', lambda r: r.abort())
        pg.goto(URL, wait_until='load', timeout=180000)
        pg.evaluate("(d)=>{const h=d.h;h.party.forEach(k=>{h.hxp[k]=Battle.xpAt(24)});localStorage.clear();localStorage.setItem(d.k,JSON.stringify({chars:[h],cur:h.id,hardcoreTold:true,sound:false,compAll:true}))}", {'k': KEY, 'h': HERO})

        def fight(url):
            pg.set_viewport_size({'width': 384, 'height': 740}); pg.goto(url, wait_until='load'); pg.locator('#pa-enter').click(); pg.locator('#sel-enter').click()
            pg.evaluate("()=>{const r=Battle.DUNGEONS.deadmines.rooms;if(r[0]==='dm_mine')r.shift()}")  # the run starts at Rhahk'Zor: the boss frame is checked too
            pg.locator('#bnav [data-tab="map"]').click(); pg.locator('#dm-map-entry').click(); pg.locator('#dm-lobby [data-dm-start]').click()

        def screens(name, js):
            for w, h in SCREENS:
                pg.set_viewport_size({'width': w, 'height': h}); pg.wait_for_timeout(250); got = pg.evaluate(js)
                pg.screenshot(path=str(out / f'{name}-{w}x{h}.png')); yield (w, h), got
        fight(URL); pg.locator('#tokens .tok').first.wait_for(timeout=20000)
        assert pg.locator('[data-speed="1"]').get_attribute('aria-pressed') == 'true', 'the first fight goes in real time'
        pg.locator('[data-speed="4"]').click(); pg.wait_for_function("()=>document.querySelectorAll('#log p').length>8", timeout=30000); pg.locator('#pause').click()
        for size, got in screens('fight', LAYOUT):
            assert got['n'] >= 7 and not got['bad'], (size, got)
        fight(URL + '&testspeed=256')
        assert pg.locator('[data-speed="4"]').get_attribute('aria-pressed') == 'true', 'the chosen speed is kept in the save'
        pg.locator('#rnext, #back').first.wait_for(timeout=120000)
        for size, bad in screens('result', RESULT):
            assert not bad, (size, bad)
        assert not errors, errors
        b.close()
finally:
    srv.shutdown()
print('Battle screen passed: nothing covers anything on', len(SCREENS), 'screens, the cast bar and the buttons are in view, the speed is kept.')
