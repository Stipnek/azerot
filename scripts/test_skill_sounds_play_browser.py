"""Every ability is heard (owner 2026-12-24): combined build, Chromium, isolated synthetic save, no fight to wait for.
A paused battle shows one turn per ability of scripts/data/classic-spell-sounds.json, heroes and creatures, through the game's own functions
(animateStep, script-06/150; soundHold and spellSound, 175); timers run at once. Heard = the files the game asks for.
1) every ability asks for its own files and only for them, with a hit and with no effects (one that has only a channel sound — on its ticks), and each
   of its moments sounds: cast, release, hit, ground, channel of a hero (aura and flight are spare: 175 plays them when there is nothing better);
2) every file of the built game decodes and is not silence; 3) one ability goes all the way to the speakers.
The page gets a probe while it is served; the game itself has none.
python3 scripts/build_combined_preview.py && python3 scripts/test_skill_sounds_play_browser.py"""
import functools, http.server, json, threading
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]; KEY = 'azeroth-arms-hero-v1'
D = json.loads((ROOT / 'scripts/data/classic-spell-sounds.json').read_text(encoding='utf-8'))
FOES = json.loads((ROOT / 'scripts/data/classic-creature-weapons.json').read_text(encoding='utf-8'))['creatures']
ANCHOR = '  function soundClear() {'
PROBE = r"""  window.__soundProbe = {
    ready: function () { if (!st || !toks[st.heroes[0].id]) return false; paused = true; clearTimeout(timer); speed = 1; return soundOn(); },
    files: function () { return SPELL_SOUND.files; },
    dying: function () { return BATTLE_SOUND.voices[voiceOf(st.heroes[0])].death.map(function (f) { return String(soundFile(f)); }); },
    cries: function () { return [].concat.apply([], Object.values(BATTLE_SOUND.voices).map(function (v) { return [].concat.apply([], Object.values(v)); })).map(function (f) { return String(soundFile(f)); }); }, /* who is hit cries out: test_battle_voices_browser.py */
    shots: function () { const o = {}; ['bow', 'gun'].forEach(function (k) { o[k] = BATTLE_SOUND.shots[k].fire.map(function (f) { return String(soundFile(f)); }); }); return o; },
    turn: function (id, foe, how, who) {
      const a = foe ? Object.assign(st.enemies[0], who ? { key: who } : {}) : st.heroes[0], b = foe ? st.heroes[0] : st.enemies[0], asked = [], later = [], F = window.fetch, T = window.setTimeout; let stage = 'precast';
      const key = foe ? 'cs' + id : id;
      const fresh = function () { soundVoices = []; Object.keys(soundBufs).forEach(function (k) { delete soundBufs[k]; }); };
      window.fetch = function (u) { asked.push([stage, String(u)]); return new Promise(function () {}); };
      window.setTimeout = function (fn, ms) { if (ms <= 3000) later.push([ms || 0, fn]); return 0; };
      try {
        Object.keys(soundHeld).forEach(function (k) { delete soundHeld[k]; }); fresh(); soundHold(a.id, soundFoeKey(key), 'precast', 1000); fresh(); stage = 'turn'; fxTurn = [];
        const hit = { t: 'dmg', src: a.id, tgt: b.id, amt: 1, absorbed: 0 }, evs = [{ t: 'act', id: a.id }];
        if (how === 'tick') evs.push(Object.assign({ chan: id }, hit)); else { evs.push(foe ? { t: 'eskill', src: a.id, id: key } : { t: 'skill', src: a.id, skill: id }); if (how === 'hit') evs.push(hit); }
        animateStep(evs); for (let n = 0; later.length && n < 200; n++) { later.sort(function (x, y) { return x[0] - y[0]; }); soundVoices = []; later.shift()[1](); }
      } finally { window.fetch = F; window.setTimeout = T; fresh(); Object.keys(soundHeld).forEach(function (k) { delete soundHeld[k]; }); }
      return asked;
    },
    real: function (id) { soundVoices = []; animateStep([{ t: 'act', id: st.heroes[0].id }, { t: 'skill', src: st.heroes[0].id, skill: id }]); }
  };
"""

class Page(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def do_GET(self):
        if self.path.split('?')[0] != '/combined.html': return super().do_GET()
        text = (ROOT / 'preview/combined.html').read_text(encoding='utf-8'); assert text.count(ANCHOR) == 1, 'the place of the probe (script-06/175)'
        body = text.replace(ANCHOR, PROBE + ANCHOR).encode(); self.send_response(200); self.send_header('Content-Type', 'text/html; charset=utf-8'); self.send_header('Content-Length', str(len(body))); self.end_headers(); self.wfile.write(body)
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Page, directory=str(ROOT / 'preview'))); threading.Thread(target=srv.serve_forever, daemon=True).start()
HERO = {'id': 'sp-1', 'name': 'Джайна', 'race': 'human', 'cls': 'mage', 'level': 40, 'xpCurve': 2, 'hxp': {}, 'party': ['me'], 'specs': {'me': 'fire'}, 'items': {}, 'gear': {}, 'money': 0, 'q': {}, 'zone': 'elwynn', 'at': 'goldshire',
        'intro': {'elwynn': 1}, 'onboarding': False, 'starterKit': 1, 'tav': {'st': 0, 'coll': {}}}
TURNS = "l=>l.map(([id,foe])=>(foe?['hit','none']:['hit','none','tick']).map(how=>__soundProbe.turn(id,foe,how)))"
DECODE = """async()=>{const F=__soundProbe.files(),c=new OfflineAudioContext(1,44100,44100),bad=[],l=Object.entries(F);await Promise.all([0,1,2,3,4,5,6,7].map(async()=>{for(let x;x=l.pop();){try{
  const r=await fetch(x[1]);if(!r.ok)throw r.status;const a=await c.decodeAudioData(await r.arrayBuffer());let p=0;for(let i=0;i<a.numberOfChannels;i++)for(const v of a.getChannelData(i))if(Math.abs(v)>p)p=Math.abs(v);
  if(a.duration<.05||p<.02)bad.push([x[0],a.duration,p])}catch(e){bad.push([x[0],String(e)])}}}));return bad}"""
try:
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required']); pg = b.new_context(viewport={'width': 412, 'height': 915}).new_page(); errors = []; pg.on('pageerror', lambda e: errors.append(str(e))); pg.route('https://**/*', lambda r: r.abort())
        pg.goto('http://127.0.0.1:%d/combined.html?testspeed=256' % srv.server_port, wait_until='load', timeout=180000)
        pg.evaluate("d=>{const h=d.h;h.hxp.me=Battle.xpAt(h.level);localStorage.clear();localStorage.setItem(d.k,JSON.stringify({chars:[h],cur:h.id,hardcoreTold:true,sound:true,compAll:false}))}", {'k': KEY, 'h': HERO})
        pg.reload(wait_until='load'); pg.locator('#pa-enter').click(); pg.locator('#sel-enter').click(); pg.locator('#bnav [data-tab="map"]').click(); pg.locator('[data-poly]').first.click(); pg.locator('#poly-go').click(timeout=20000)
        pg.wait_for_function('()=>__soundProbe.ready()', timeout=20000)
        rows = [(k, False, v['sounds']) for k, v in D['skills'].items()] + [(k, True, v) for k, v in D['creatures'].items()]
        url = pg.evaluate('()=>__soundProbe.files()'); cries = set(pg.evaluate('()=>__soundProbe.cries()')); bad = []  # two numbers may be one file: compare the addresses
        for (key, foe, sounds), turns in zip(rows, pg.evaluate(TURNS, [[k, f] for k, f, _ in rows])):
            name = ('creature spell ' if foe else '') + key; files = {e: {url[str(f)] for f in v} for e, v in sounds.items()}; own = set().union(*files.values()); got = [{f for _, f in t} for t in turns]; heard = set().union(*got)
            if heard - own - cries: bad.append((name, 'not its sound', sorted(heard - own - cries)))
            for how, t in zip(('with a hit', 'with no effects'), got if set(sounds) != {'channel'} else got[2:]):
                if not t & own: bad.append((name, 'silent ' + how))
            if 'precast' in files and not files['precast'] & {f for stage, f in turns[0] if stage == 'precast'}: bad.append((name, 'silent while casting'))
            bad += [(name, 'never heard: ' + e) for e in ('cast', 'impact', 'area') + (() if foe else ('channel',)) if e in files and not files[e] & heard]
        feign = {f for _, f in pg.evaluate("()=>__soundProbe.turn('feign',false,'none')")}; assert feign and feign <= set(pg.evaluate('()=>__soundProbe.dying()')), ('Feign Death is the death cry of the one who feigns (owner 2027-01-02)', feign)
        assert not bad, (len(bad), bad[:30]); print('ok', len(D['skills']), 'abilities and', len(D['creatures']), 'creature spells are heard; silent in Classic:', ', '.join(D['silent']))
        bow = pg.evaluate('()=>__soundProbe.shots()'); shooters = {n: v['ranged'] for n, v in FOES.items() if v.get('ranged')}  # Shoot and Throw have no sound of their own: the weapon is heard
        for who, kind in shooters.items():
            got = {f for _, f in pg.evaluate("w=>__soundProbe.turn(w[1],true,'hit',w[0])", [who, 10277 if kind == 'thrown' else 6660])}; assert got & set(bow['gun' if kind == 'gun' else 'bow']), (who, kind, got)
        print('ok', len(shooters), 'enemies shoot and throw aloud')
        broken = pg.evaluate(DECODE); assert not broken, broken; print('ok', len(url), 'files decode and are not silence')
        pg.evaluate("()=>{window.__played=0;const s=AudioBufferSourceNode.prototype.start;AudioBufferSourceNode.prototype.start=function(){__played++;return s.apply(this,arguments)};__soundProbe.real('fireball')}")
        pg.wait_for_function('()=>__played>0', timeout=10000); assert not errors, errors; print('ok Fireball reaches the speakers'); b.close()
finally: srv.shutdown()
print('Ability sounds passed.')
