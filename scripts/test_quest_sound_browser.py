"""Owner 2026-12-05: the WoW quest sounds — «iQuestActivate» when a quest is taken, «Quest Complete» when it is turned in
(owner's files in src/assets/audio, inlined by scripts/build_quest_sound.py). Built game (preview/index.html), synthetic save,
sound on; the real files are decoded by Chromium and started through WebAudio. With sound off nothing plays.
Test-only hook injected into the served HTML."""
import functools
import http.server
from pathlib import Path
import threading
from playwright.sync_api import sync_playwright
from browser_test_page import page_dir  # instrumented page served from disk, not through page.route (12 s a load)

KEY = 'azeroth-arms-hero-v1'
html = Path('preview/index.html').read_text(encoding='utf-8')
anchor = '  if (S.chars.length) showSelect(); else openCreate();'
assert html.count(anchor) == 1, 'Test instrumentation anchor must be unique'
hook = r'''
  window.__qs = {
    pick: function () { const Z = S.hero.zone; const q = QUESTS.find(function (q, i) { return qVisible(i) && qZone(q) === Z && encOf(q.k).size === 1 && !q.rep && !q.gather && qState(q.k) === 0; }); return q && q.k; },
    take: function (k) { goTake(k); }, state: function (k) { return qState(k); },
    turn: function (k) { setQ(k, 2); save(); turnIn(k); }, sound: function (on) { S.sound = on; },
    nearLevel: function () { const L = B.levelOf(S.hero.hxp.me || 0); let lo = S.hero.hxp.me || 0, hi = lo + 1; while (B.levelOf(hi) === L) hi *= 2; while (hi - lo > 1) { const m = Math.floor((lo + hi) / 2); if (B.levelOf(m) > L) hi = m; else lo = m; } S.hero.hxp.me = lo; save(); return L; }, level: function () { return B.levelOf(S.hero.hxp.me || 0); }
  };
'''
html = html.replace(anchor, hook + anchor, 1)
# __sndAt: the moment the sound is heard, by the page clock; the wait left when it is started depends on how long its file was decoded
AUDIO = """(()=>{window.__snd=[];window.__sndAt=[];const A=window.AudioContext||window.webkitAudioContext;if(!A)return;
  const s=AudioBufferSourceNode.prototype.start;AudioBufferSourceNode.prototype.start=function(){if(this.buffer){window.__snd.push(Math.round(this.buffer.duration*10)/10);window.__sndAt.push(performance.now()/1000+Math.max(0,(arguments[0]||0)-this.context.currentTime));}return s.apply(this,arguments);};})()"""
hero = {'id': 'qsound-browser', 'name': 'Слушатель', 'race': 'human', 'cls': 'warrior', 'level': 5, 'xpCurve': 2, 'hxp': {'me': 6000}, 'party': ['me'], 'specs': {'me': 'prot'},
        'tav': {'st': 0, 'coll': {}}, 'q': {'tutorial_team': 3}, 'qprog': {}, 'zone': 'elwynn', 'at': 'goldshire', 'onboarding': False,
        'intro': {'elwynn': 1}, 'items': {}, 'gear': {}, 'money': 0}
server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(http.server.SimpleHTTPRequestHandler, directory=page_dir(html)))
threading.Thread(target=server.serve_forever, daemon=True).start()
url = 'http://127.0.0.1:' + str(server.server_port) + '/?testspeed=256'
try:
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required'])
        ctx = b.new_context(viewport={'width': 412, 'height': 915}); ctx.add_init_script(AUDIO); ctx.add_init_script('Math.random=()=>0.99;')
        pg = ctx.new_page(); errors = []
        pg.on('pageerror', lambda e: errors.append(str(e)))
        pg.route('https://**/*', lambda r: r.abort())
        pg.goto(url, wait_until='load', timeout=90000)
        pg.evaluate("(d)=>{localStorage.clear();localStorage.setItem(d.k,JSON.stringify({chars:[d.h],cur:d.h.id,hardcoreTold:true,sound:true,compAll:false,allQ:false}))}", {'k': KEY, 'h': hero})
        pg.reload(wait_until='load'); pg.locator('#sel-enter').click(timeout=30000); pg.locator('#bnav [data-tab="map"]').click()
        k = pg.evaluate('()=>window.__qs.pick()'); assert k, 'no quest to take'
        pg.evaluate('(k)=>window.__qs.take(k)', k)
        pg.wait_for_function('(k)=>window.__qs.state(k)===1', arg=k, timeout=30000)
        pg.wait_for_function('()=>window.__snd.length>=1', timeout=10000)
        assert pg.evaluate('window.__snd') == [4.0], ('accept sound: iQuestActivate, 4.0 s', pg.evaluate('window.__snd'))
        pg.evaluate('(k)=>window.__qs.turn(k)', k)
        pg.wait_for_function('()=>window.__snd.length>=2', timeout=10000)
        assert pg.evaluate('window.__snd')[1] == 8.6, ('turn-in sound: Quest Complete, 8.6 s', pg.evaluate('window.__snd'))
        # owner 2026-12-05: «сдаёшь квест — звук сдачи, получаешь уровень — музыка уровня»: the level-up sound follows the audible part of the
        # turn-in sound (5.5 s), not on top of it
        k3 = pg.evaluate('()=>window.__qs.pick()'); assert k3
        pg.evaluate('(k)=>window.__qs.take(k)', k3); pg.wait_for_function('(k)=>window.__qs.state(k)===1', arg=k3, timeout=30000)
        n0 = len(pg.evaluate('window.__snd')); L0 = pg.evaluate('()=>window.__qs.nearLevel()')
        pg.evaluate('(k)=>window.__qs.turn(k)', k3)
        pg.wait_for_function('(n)=>window.__snd.length>=n+2', arg=n0, timeout=10000)
        assert pg.evaluate('()=>window.__qs.level()') == L0 + 1, 'the turn-in gave a level'
        snd, at = pg.evaluate('window.__snd')[n0:], pg.evaluate('window.__sndAt')[n0:]
        assert snd == [8.6, 4.4] and 5.0 <= at[1] - at[0] <= 5.6, ('quest sound first, level-up after it', snd, at[1] - at[0])
        # sound off: taking and turning in another quest plays nothing
        pg.evaluate('()=>window.__qs.sound(false)')
        k2 = pg.evaluate('()=>window.__qs.pick()'); assert k2
        pg.evaluate('(k)=>window.__qs.take(k)', k2); pg.wait_for_function('(k)=>window.__qs.state(k)===1', arg=k2, timeout=30000)
        pg.evaluate('(k)=>window.__qs.turn(k)', k2); pg.wait_for_timeout(800)
        assert len(pg.evaluate('window.__snd')) == n0 + 2, ('sound off still played', pg.evaluate('window.__snd'))
        assert not errors, errors
        print('ok', k, k2, pg.evaluate('window.__snd'), 'level-up after %.2f s' % (at[1] - at[0]))
        b.close()
finally:
    server.shutdown()
print('Quest sounds passed: WoW «iQuestActivate» on take, «Quest Complete» on turn-in, nothing with sound off.')
