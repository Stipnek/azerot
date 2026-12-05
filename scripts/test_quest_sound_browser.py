"""Owner 2026-12-05: the WoW quest sounds — «iQuestActivate» when a quest is taken, «Quest Complete» when it is turned in
(owner's files in src/assets/audio, inlined by scripts/build_quest_sound.py). Built game (preview/index.html), synthetic save,
sound on; the real files are decoded by Chromium and started through WebAudio. With sound off nothing plays.
Test-only hook injected into the served HTML."""
import functools
import http.server
from pathlib import Path
import threading
from playwright.sync_api import sync_playwright

KEY = 'azeroth-ab-setup-v5'
html = Path('preview/index.html').read_text(encoding='utf-8')
anchor = '  if (S.chars.length) showSelect(); else openCreate();'
assert html.count(anchor) == 1, 'Test instrumentation anchor must be unique'
hook = r'''
  window.__qs = {
    pick: function () { const Z = S.hero.zone; const q = QUESTS.find(function (q, i) { return qVisible(i) && qZone(q) === Z && encOf(q.k).size === 1 && !q.daily && !q.rep && !q.gather && qState(q.k) === 0; }); return q && q.k; },
    take: function (k) { goTake(k); }, state: function (k) { return qState(k); },
    turn: function (k) { setQ(k, 2); save(); turnIn(k); }, sound: function (on) { S.sound = on; }
  };
'''
html = html.replace(anchor, hook + anchor, 1)
AUDIO = """(()=>{window.__snd=[];const A=window.AudioContext||window.webkitAudioContext;if(!A)return;
  const s=AudioBufferSourceNode.prototype.start;AudioBufferSourceNode.prototype.start=function(){if(this.buffer)window.__snd.push(Math.round(this.buffer.duration*10)/10);return s.apply(this,arguments);};})()"""
hero = {'id': 'qsound-browser', 'name': 'Слушатель', 'race': 'human', 'cls': 'warrior', 'level': 5, 'xpCurve': 2, 'hxp': {'me': 6000}, 'party': ['me'], 'specs': {'me': 'prot'},
        'tav': {'st': 0, 'coll': {}}, 'q': {'tutorial57_team': 3}, 'qprog': {}, 'zone': 'elwynn', 'at': 'goldshire', 'v57onboarding': False, 'v57migrated': True,
        'intro': {'elwynn': 1}, 'items': {}, 'gear': {}, 'money': 0}
server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(http.server.SimpleHTTPRequestHandler, directory='preview'))
threading.Thread(target=server.serve_forever, daemon=True).start()
url = 'http://127.0.0.1:' + str(server.server_port) + '/'
try:
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required'])
        ctx = b.new_context(viewport={'width': 412, 'height': 915}); ctx.add_init_script(AUDIO); ctx.add_init_script('Math.random=()=>0.99;')
        pg = ctx.new_page(); errors = []
        pg.on('pageerror', lambda e: errors.append(str(e)))
        pg.route(url, lambda r: r.fulfill(status=200, content_type='text/html; charset=utf-8', body=html))
        pg.route('https://**/*', lambda r: r.abort())
        pg.goto(url, wait_until='load', timeout=90000)
        pg.evaluate("(d)=>{localStorage.clear();localStorage.setItem(d.k,JSON.stringify({chars:[d.h],cur:d.h.id,sound:true,compAll:false,allQ:false}))}", {'k': KEY, 'h': hero})
        pg.reload(wait_until='load'); pg.locator('#sel-enter').click(timeout=30000); pg.locator('#bnav [data-tab="map"]').click()
        k = pg.evaluate('()=>window.__qs.pick()'); assert k, 'no quest to take'
        pg.evaluate('(k)=>window.__qs.take(k)', k)
        pg.wait_for_function('(k)=>window.__qs.state(k)===1', arg=k, timeout=30000)
        pg.wait_for_function('()=>window.__snd.length>=1', timeout=10000)
        assert pg.evaluate('window.__snd') == [4.0], ('accept sound: iQuestActivate, 4.0 s', pg.evaluate('window.__snd'))
        pg.evaluate('(k)=>window.__qs.turn(k)', k)
        pg.wait_for_function('()=>window.__snd.length>=2', timeout=10000)
        assert pg.evaluate('window.__snd')[1] == 8.6, ('turn-in sound: Quest Complete, 8.6 s', pg.evaluate('window.__snd'))
        # sound off: taking and turning in another quest plays nothing
        pg.evaluate('()=>window.__qs.sound(false)')
        k2 = pg.evaluate('()=>window.__qs.pick()'); assert k2
        pg.evaluate('(k)=>window.__qs.take(k)', k2); pg.wait_for_function('(k)=>window.__qs.state(k)===1', arg=k2, timeout=30000)
        pg.evaluate('(k)=>window.__qs.turn(k)', k2); pg.wait_for_timeout(800)
        assert len(pg.evaluate('window.__snd')) == 2, ('sound off still played', pg.evaluate('window.__snd'))
        assert not errors, errors
        print('ok', k, k2, pg.evaluate('window.__snd'))
        b.close()
finally:
    server.shutdown()
print('Quest sounds passed: WoW «iQuestActivate» on take, «Quest Complete» on turn-in, nothing with sound off.')
