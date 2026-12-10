"""Owner 2026-12-06: WoW sounds for the paladin's most used abilities — Holy Light, Seal of Righteousness, Judgement
(src/assets/audio/spell-*.ogg, inlined by scripts/build_skill_sound.py, played by skillSound in script-06/175-skill-sound.js
when a hero's skill event is shown in battle, 170-battle-playback.js). Built game, synthetic save, sound on: the real files are
decoded by Chromium and started through WebAudio; other skills and sound off play nothing. Test-only hook injected into the served HTML."""
import functools
import http.server
from pathlib import Path
import threading
from playwright.sync_api import sync_playwright

KEY = 'azeroth-ab-setup-v5'
src = Path('src/scripts/script-06/170-battle-playback.js').read_text(encoding='utf-8')
assert "if (used && used.t === 'skill' && typeof skillSound === 'function') skillSound(used.skill);" in src, 'battle playback calls skillSound'
html = Path('preview/index.html').read_text(encoding='utf-8')
anchor = '  if (S.chars.length) showSelect(); else openCreate();'
assert html.count(anchor) == 1, 'Test instrumentation anchor must be unique'
html = html.replace(anchor, '  window.__ss = { play: function (id) { skillSound(id); }, sound: function (on) { S.sound = on; }, speed: function (x) { speed = x; } };\n' + anchor, 1)
AUDIO = """(()=>{window.__snd=[];const s=AudioBufferSourceNode.prototype.start;AudioBufferSourceNode.prototype.start=function(){if(this.buffer)window.__snd.push(Math.round(this.buffer.duration*10)/10);return s.apply(this,arguments);};})()"""
hero = {'id': 'ssound-browser', 'name': 'Слушатель', 'race': 'human', 'cls': 'paladin', 'level': 12, 'xpCurve': 2, 'hxp': {'me': 20000}, 'party': ['me'], 'specs': {'me': 'ret'},
        'tav': {'st': 0, 'coll': {}}, 'q': {'tutorial57_team': 3}, 'qprog': {}, 'zone': 'elwynn', 'at': 'goldshire', 'v57onboarding': False, 'v57migrated': True,
        'intro': {'elwynn': 1}, 'items': {}, 'gear': {}, 'money': 0}
server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(http.server.SimpleHTTPRequestHandler, directory='preview'))
threading.Thread(target=server.serve_forever, daemon=True).start()
url = 'http://127.0.0.1:' + str(server.server_port) + '/'
try:
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required'])
        ctx = b.new_context(viewport={'width': 412, 'height': 915}); ctx.add_init_script(AUDIO)
        pg = ctx.new_page(); errors = []
        pg.on('pageerror', lambda e: errors.append(str(e)))
        pg.route(url, lambda r: r.fulfill(status=200, content_type='text/html; charset=utf-8', body=html))
        pg.route('https://**/*', lambda r: r.abort())
        pg.goto(url, wait_until='load', timeout=90000)
        pg.evaluate("(d)=>{localStorage.clear();localStorage.setItem(d.k,JSON.stringify({chars:[d.h],cur:d.h.id,sound:true,compAll:false,allQ:false}))}", {'k': KEY, 'h': hero})
        pg.reload(wait_until='load'); pg.locator('#sel-enter').click(timeout=30000)
        for n, (sid, dur) in enumerate([('holylight', 3.0), ('crusader', 0.9), ('judgement', 2.3)]):
            pg.evaluate('(id)=>window.__ss.play(id)', sid)
            pg.wait_for_function('(n)=>window.__snd.length>=n', arg=n + 1, timeout=10000)
            assert pg.evaluate('window.__snd')[n] == dur, (sid, pg.evaluate('window.__snd'))
            pg.wait_for_timeout(200)
        pg.evaluate("()=>window.__ss.play('hoj')"); pg.wait_for_timeout(300)
        # Owner 2026-12-09: silent at x4 and x8, sound again at x2.
        for x in (4, 8):
            pg.evaluate("(x)=>{window.__ss.speed(x);window.__ss.play('holylight');}", x); pg.wait_for_timeout(500)
        pg.evaluate("()=>{window.__ss.speed(2);window.__ss.play('crusader');}")
        pg.wait_for_function('()=>window.__snd.length>=4', timeout=10000)
        assert pg.evaluate('window.__snd')[3] == 0.9, ('x2 plays', pg.evaluate('window.__snd'))
        pg.evaluate("()=>window.__ss.speed(1)"); pg.wait_for_timeout(200)
        pg.evaluate("()=>{window.__ss.sound(false);window.__ss.play('holylight');}"); pg.wait_for_timeout(500)
        assert pg.evaluate('window.__snd') == [3.0, 0.9, 2.3, 0.9], ('three sounds + x2, nothing at x4/x8 or with sound off', pg.evaluate('window.__snd'))
        assert not errors, errors
        b.close()
finally:
    server.shutdown()
print('Skill sounds passed: Holy Light 3.0 s, Seal of Righteousness 0.9 s, Judgement 2.3 s; x2 plays; x4, x8, other skills and sound off are silent.')
