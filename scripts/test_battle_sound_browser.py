"""Weapon blows, ambience and music of Classic (PLAN item 7, owner 2026-12-23), combined build, Chromium, isolated synthetic save.
Blows: every weapon file heard belongs to a weapon somebody in the fight holds (heroes — the engine, enemies — classic-creature-weapons.json), bare hands
without one; every fighter's own swing is heard. Places: day and night ambience and the music of the zone; the training ground is Stormwind; in a fight the
music is quieter (0.7); with the effects off the ambience stops, the music goes on.
python3 scripts/build_combined_preview.py && python3 scripts/test_battle_sound_browser.py"""
import functools, hashlib, http.server, json, threading
from pathlib import Path
from playwright.sync_api import sync_playwright

class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
ROOT = Path(__file__).resolve().parents[1]
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=str(ROOT / 'preview'))); threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = 'http://127.0.0.1:%d/combined.html' % srv.server_port; KEY = 'azeroth-arms-hero-v1'
T = json.loads((ROOT / 'scripts/data/classic-battle-sounds.json').read_text()); FOES = json.loads((ROOT / 'scripts/data/classic-creature-weapons.json').read_text())['creatures']
NAME = {hashlib.sha256(f.read_bytes()).hexdigest()[:20]: int(f.stem) for d in ('weapons', 'ambience', 'music') for f in (ROOT / 'src/assets/audio' / d).iterdir()}
SHARED = {int(f.stem) for f in (ROOT / 'src/assets/audio/spells').iterdir()}  # four files are also sounds of abilities
SPY = """(()=>{const url=new WeakMap(),A=Response.prototype.arrayBuffer,D=BaseAudioContext.prototype.decodeAudioData,S=AudioBufferSourceNode.prototype.start,P=HTMLMediaElement.prototype.play;
window.__blows=[];window.__media=new Set();Response.prototype.arrayBuffer=async function(){const b=await A.call(this);url.set(b,this.url);return b};
BaseAudioContext.prototype.decodeAudioData=function(b,ok,no){const u=url.get(b);return D.call(this,b,x=>{url.set(x,u);ok&&ok(x)},no)};
AudioBufferSourceNode.prototype.start=function(){const u=url.get(this.buffer);if(u)__blows.push(u.split('/').pop().split('.')[0]);return S.apply(this,arguments)};
HTMLMediaElement.prototype.play=function(){__media.add(this);return P.call(this)};Date.prototype.getHours=()=>window.__hour||12})()"""
PLAYING = "()=>[...__media].filter(a=>!a.paused).map(a=>({f:(a.src.split('/').pop()||'').split('.')[0],loop:a.loop,v:+a.volume.toFixed(3),id:a.id}))"
PARTY = [('warrior', 'fury', 'Вариан', 'human'), ('rogue', 'assn', 'Валира', 'human'), ('hunter', 'mm', 'Рексар', 'dwarf'), ('paladin', 'ret', 'Утер', 'human'), ('priest', 'holy', 'Тиранда', 'nelf')]
PACK = """()=>{const make=Battle.createBattle;Battle.ENCOUNTERS.rr_morganth=Object.assign({},Battle.ENCOUNTERS.rr_morganth,{enemies:['blackrockSentry','al_nagaz','timberWolf'].filter(k=>Battle.ENEMIES[k])});
  Battle.createBattle=o=>{const st=make.call(Battle,Object.assign({},o,{encounter:'rr_morganth',test:undefined}));st.heroes.concat(st.enemies).forEach(u=>{u.hp*=20;u.maxHp*=20});window.__st=st;return st}}"""

def enter(b, zone='elwynn', at='goldshire', night=False, audio=None):
    pg = b.new_context(viewport={'width': 412, 'height': 915}).new_page(); pg.add_init_script(SPY); pg.errors = []; pg.on('pageerror', lambda e: pg.errors.append(str(e))); pg.route('https://**/*', lambda r: r.abort())
    coll = {'g%d' % i: {'cls': c, 'n': n, 'sp': sp, 'br': 2, 'r': 2, 'k': 1, 'race': r, 't': i} for i, (c, sp, n, r) in enumerate(PARTY) if i}
    h = {'id': 'bs-1', 'name': 'Вариан', 'race': 'human', 'cls': 'warrior', 'level': 40, 'xpCurve': 2, 'hxp': {}, 'party': ['me', 'g1', 'g2', 'g3', 'g4'], 'specs': {'me': 'fury', **{'g%d' % i: PARTY[i][1] for i in range(1, 5)}}, 'items': {}, 'gear': {},
         'money': 0, 'q': {}, 'zone': zone, 'at': at, 'intro': {'elwynn': 1, zone: 1}, 'onboarding': False, 'starterKit': 1, 'tav': {'st': 0, 'coll': coll}}
    pg.goto(URL, wait_until='load', timeout=180000)
    pg.evaluate("(d)=>{const h=d.h;for(const k of h.party)h.hxp[k]=Battle.xpAt(h.level);localStorage.clear();localStorage.setItem(d.k,JSON.stringify({chars:[h],cur:h.id,sound:true,compAll:false}));localStorage.setItem('azeroth-ab-audio-v2',JSON.stringify({forceNight:d.n}))}", {'k': KEY, 'h': h, 'n': night})
    pg.reload(wait_until='load'); pg.locator('#pa-enter').click(); pg.locator('#sel-enter').click(); pg.locator('#bnav [data-tab="map"]').click(); return pg

def place(pg, zone, time):
    """Wait for the ambience of the place; return what plays."""
    want = T['zones'][zone][time][0]; code = next(k for k, v in NAME.items() if v == want)
    pg.wait_for_function("(c)=>[...__media].some(a=>!a.paused&&a.loop&&a.src.includes(c))", arg=code, timeout=20000); pg.wait_for_timeout(1300)
    now = pg.evaluate(PLAYING); assert [NAME[x['f']] for x in now if x['loop']] == [want], (zone, now); tune = [x for x in now if not x['loop']]; assert len(tune) == 1, (zone, now)
    files = T['music'][T['zones'][zone]['music']]
    if files['files']: assert NAME[tune[0]['f']] in files['files'], (zone, tune)
    else: assert tune[0]['id'].startswith('az-a'), (zone, tune)
    return tune[0], next(x for x in now if x['loop'])

try:
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required'])
        pg = enter(b); tune, amb = place(pg, 'elwynn', 'day')
        pg.locator('[data-poly]').first.click(); pg.locator('#poly-go').wait_for(timeout=20000); pg.locator('[data-pmode="tank"]').click(); pg.evaluate(PACK); pg.locator('#poly-go').click()
        city, _ = place(pg, 'stormwind', 'day'); assert abs(city['v'] - tune['v'] * .7) < .01, ('quieter in a fight', tune, city); print('ok Elwynn by day; the training ground is Stormwind, quieter')
        pg.locator('[data-speed="2"]').click(); pg.wait_for_timeout(35000)
        units = pg.evaluate("()=>{const k=w=>w&&w.kind+(w.type==='twoHand'?'2h':'');return __st.heroes.map(h=>({main:k(h.classic.main),off:k(h.classic.off),ranged:h.classic.shoots&&h.classic.ranged&&h.classic.ranged.kind,cls:h.cls})).concat(__st.enemies.map(e=>({key:e.key})))}")
        may, must = set(), {}
        for u in units:
            hold = FOES.get(u['key'], {}) if 'key' in u else u; kinds = [k for k in (hold.get('main'), hold.get('off')) if k]; kinds = [k if k in T['weapons'] else k.replace('2h', '') for k in kinds if k != 'shield'] or ['fist']
            for k in kinds + ['fist']: may |= {f for ids in T['weapons'][k].values() for f in ids}
            if u.get('ranged'): must[u['cls']] = set(T['shots']['gun' if u['ranged'] == 'gun' else 'bow']['fire'])
            elif u.get('cls') != 'priest': must[u.get('key') or u['cls']] = {f for k in kinds for f in T['weapons'][k]['swing']}
        may |= {f for w in ('bow', 'gun') for ids in T['shots'][w].values() for f in ids} | {f for ids in T['shots']['wand'].values() for f in ids}
        def listen(): return {NAME[x] for x in pg.evaluate('()=>__blows') if x in NAME}
        heard = listen()
        for _ in range(45):  # a hunter shoots two or three times a minute and a full mix drops blows: listen on, up to 90 s more, until everybody was heard
            if all(v & heard for v in must.values()): break
            pg.wait_for_timeout(2000); heard = listen()
        assert heard and heard - SHARED <= may, ('a weapon nobody holds', heard - may, units); missing = [k for k, v in must.items() if not v & heard]; assert not missing, ('no swing heard', missing, units)
        flesh = {f for w in T['weapons'].values() for e in ('flesh', 'fleshCrit') for f in w[e]}; assert heard & flesh, 'blows land'
        print('ok', len(heard), 'weapon files heard from', [u.get('key') or (u['cls'], u['main'], u['off'], u['ranged']) for u in units])
        pg.locator('[data-speed="4"]').click(); pg.wait_for_timeout(900); n = pg.evaluate('()=>__blows.length'); pg.wait_for_timeout(4000); assert pg.evaluate('()=>__blows.length') == n, 'silent at x4'; assert len(pg.evaluate(PLAYING)) == 2, 'music and ambience go on at x4'
        pg.locator('#quit').click(); pg.wait_for_timeout(300)
        if pg.locator('#battle').is_visible(): pg.locator('#result button').last.click()
        back, _ = place(pg, 'elwynn', 'day'); assert abs(back['v'] - tune['v']) < .01, ('loud again on the map', back); print('ok x4 silent, music on; back in Elwynn')
        pg.locator('#bnav [data-tab="more"]').click(); pg.evaluate("()=>document.querySelector('#chk-snd').click()"); pg.wait_for_timeout(900); now = pg.evaluate(PLAYING)
        assert [x['loop'] for x in now] == [False], ('effects off: ambience stops, music goes on', now); assert not pg.errors, pg.errors; pg.context.close(); print('ok effects off')
        for zone, at in (('duskwood', 'dw_town'), ('wetlands_route', 'wt_inn'), ('elwynn', 'ew_stormwind')):
            pg = enter(b, zone, at, night=zone != 'elwynn'); place(pg, 'stormwind' if at == 'ew_stormwind' else zone, 'day' if at == 'ew_stormwind' else 'night'); assert not pg.errors, pg.errors; pg.context.close(); print('ok', zone, at)
        b.close()
finally:
    srv.shutdown()
print('Battle sound passed: blows by weapon, places by day and night, music under the fight.')
