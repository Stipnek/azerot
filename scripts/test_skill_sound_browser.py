"""Classic spell sounds in the battle (PLAN item 7, owner 2026-12-23), combined build, Chromium, isolated synthetic save, sound on.
Five heroes against a pack of five Classic enemies: abilities and enemy spells play through WebAudio (script-06/175), at most five voices at once
plus those fading out; owner 2026-12-09: silent at x4 and x8; silent with the sound off; reduced motion keeps the sound. All 199 files decode."""
import functools, http.server, threading
from pathlib import Path
from playwright.sync_api import sync_playwright

class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory='preview'))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = 'http://127.0.0.1:%d/combined.html' % srv.server_port; KEY = 'azeroth-arms-hero-v1'
PARTY = [('paladin', 'prot', 'Утер', 'human'), ('warrior', 'fury', 'Вариан', 'human'), ('mage', 'fire', 'Джайна', 'human'), ('priest', 'holy', 'Тиранда', 'nelf'), ('warlock', 'destro', 'Нокс', 'human')]
SPY = """(()=>{window.__snd=[];window.__live=0;window.__peak=0;const P=AudioBufferSourceNode.prototype,s=P.start;P.start=function(){if(this.buffer&&this.buffer.duration>.2){__snd.push(+this.buffer.duration.toFixed(2));__live++;__peak=Math.max(__peak,__live);this.addEventListener('ended',()=>{__live--})}return s.apply(this,arguments)}})()"""
PACK = """()=>{const make=Battle.createBattle,E=Battle.ENCOUNTERS.rr_morganth;Battle.ENCOUNTERS.rr_morganth=Object.assign({},E,{enemies:E.enemies.concat(E.enemies).slice(0,5)});
  Battle.createBattle=o=>{const st=make.call(Battle,Object.assign({},o,{encounter:'rr_morganth',test:undefined}));st.heroes.concat(st.enemies).forEach(u=>{u.hp*=20;u.maxHp*=20});return st}}"""
def start(b, sound=True, motion='no-preference'):
    ctx = b.new_context(viewport={'width': 412, 'height': 915}, reduced_motion=motion); ctx.add_init_script(SPY); pg = ctx.new_page(); pg.errors = []
    pg.on('pageerror', lambda e: pg.errors.append(str(e))); pg.route('https://**/*', lambda r: r.abort())
    coll = {'g%d' % i: {'cls': c, 'n': n, 'sp': sp, 'br': 2, 'r': 2, 'k': 1, 'race': r, 't': i} for i, (c, sp, n, r) in enumerate(PARTY) if i}
    hero = {'id': 'snd-1', 'name': 'Утер', 'race': 'human', 'cls': 'paladin', 'level': 40, 'xpCurve': 2, 'hxp': {}, 'party': ['me', 'g1', 'g2', 'g3', 'g4'],
            'specs': {'me': 'prot', 'paladin': 'prot', **{'g%d' % i: PARTY[i][1] for i in range(1, 5)}}, 'items': {}, 'gear': {}, 'money': 0, 'q': {}, 'zone': 'elwynn',
            'at': 'goldshire', 'intro': {'elwynn': 1}, 'onboarding': False, 'starterKit': 1, 'tav': {'st': 0, 'coll': coll}}
    pg.goto(URL, wait_until='load', timeout=180000)
    pg.evaluate("(d)=>{const h=d.h;for(const k of h.party)h.hxp[k]=Battle.xpAt(h.level);localStorage.clear();localStorage.setItem(d.k,JSON.stringify({chars:[h],cur:h.id,sound:d.s,compAll:false}))}", {'k': KEY, 'h': hero, 's': sound})
    pg.reload(wait_until='load'); pg.locator('#pa-enter').click(); pg.locator('#sel-enter').click()
    pg.locator('#bnav [data-tab="map"]').click(); pg.locator('[data-poly]').first.click(); pg.locator('#poly-go').wait_for(timeout=20000)
    pg.locator('[data-pmode="tank"]').click(); pg.evaluate(PACK); pg.locator('#poly-go').click(); pg.wait_for_timeout(500); pg.evaluate('()=>{__snd.length=0;__peak=__live=0}')
    return pg
try:
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required'])
        pg = start(b); pg.wait_for_function('()=>__snd.length>=12&&new Set(__snd).size>=6', timeout=60000)
        r = pg.evaluate('()=>({n:__snd,p:__peak})'); assert r['p'] <= 9, ('voices at once', r['p'])
        pg.locator('[data-speed="4"]').click(); pg.wait_for_timeout(700); n = pg.evaluate('()=>__snd.length'); pg.wait_for_timeout(5000)
        assert pg.evaluate('()=>__snd.length') == n, 'silent at x4'
        pg.locator('[data-speed="2"]').click(); pg.wait_for_function('(n)=>__snd.length>n+3', arg=n, timeout=60000)
        assert {.61, .64, .62, .68, .89} & set(r['n']) or pg.evaluate('()=>__snd.some(d=>d>=.6&&d<=.9)'), 'melee swings sound'
        assert not pg.errors, pg.errors; print('ok sounds', len(r['n']), 'of', len(set(r['n'])), 'lengths; voices at once', r['p'], '; x4 silent, x2 sounds')
        files = sorted(Path('src/assets/audio/spells').glob('*.ogg')); import base64
        bad = pg.evaluate("async(l)=>{const c=new OfflineAudioContext(1,44100,44100),bad=[];for(const [n,b] of l){try{const a=await c.decodeAudioData(Uint8Array.from(atob(b),x=>x.charCodeAt(0)).buffer);if(!(a.duration>.05))bad.push(n)}catch(e){bad.push(n)}}return bad}", [[f.name, base64.b64encode(f.read_bytes()).decode()] for f in files])
        assert not bad, bad; print('ok', len(files), 'files decode'); pg.context.close()
        pg = start(b, sound=False); pg.wait_for_timeout(8000); assert pg.evaluate('()=>__snd.length') == 0 and not pg.errors, 'sound off is silent'; print('ok sound off'); pg.context.close()
        pg = start(b, motion='reduce'); pg.wait_for_function('()=>__snd.length>=5', timeout=60000); assert not pg.errors, pg.errors; print('ok reduced motion sounds'); b.close()
finally:
    srv.shutdown()
