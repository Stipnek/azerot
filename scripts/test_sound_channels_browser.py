"""Sound of the places (owner 2026-12-29): the channels of the Classic sound options (effects, music, ambience, sound in the background), a track goes over into the
next one or into itself without a pause, the music steps back for the wings of the gryphon. And the class quests, which stand apart in the journal and on the map.
Combined build, isolated synthetic saves, Chromium. Frames: test-results/sound-channels."""
import io, re
from pathlib import Path
from playwright.sync_api import sync_playwright
from browser_test_page import Quiet, serve, settle, until

class Parts(Quiet):
    """A part of a file on request, as the real site gives: without it the browser cannot jump inside a track."""
    def send_head(self):
        part, path = re.fullmatch(r'bytes=(\d+)-(\d*)', self.headers.get('Range', '')), Path(self.translate_path(self.path))
        if not part or not path.is_file(): return super().send_head()
        size = path.stat().st_size; a, z = int(part[1]), min(int(part[2] or size), size - 1); body = path.read_bytes()[a:z + 1]
        self.send_response(206); self.send_header('Content-Type', self.guess_type(str(path))); self.send_header('Accept-Ranges', 'bytes'); self.send_header('Content-Range', 'bytes %d-%d/%d' % (a, z, size)); self.send_header('Content-Length', str(len(body))); self.end_headers()
        return io.BytesIO(body)

srv = serve(handler=Parts)
URL = 'http://127.0.0.1:%d/combined.html?testentry=1' % srv.server_port
KEY, AUDIO = 'azeroth-arms-hero-v1', 'azeroth-ab-audio-v2'
OUT = Path('test-results/sound-channels'); OUT.mkdir(parents=True, exist_ok=True)
SPY = """(()=>{window.__all=new Set();const p=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(){__all.add(this);return p.apply(this,arguments)};
  window.__on=()=>[...__all].filter(a=>!a.paused).map(a=>({music:/mp3|mpeg/.test(a.src),src:a.src,vol:a.volume,at:a.currentTime}));
  window.__hidden=false;Object.defineProperty(document,'hidden',{get:()=>__hidden});window.__hide=v=>{__hidden=v;document.dispatchEvent(new Event('visibilitychange'))};
  window.__end=(music,left)=>{const a=[...__all].find(x=>!x.paused&&x.volume>0&&/mp3|mpeg/.test(x.src)===music);a.currentTime=a.duration-left;return a.src};})()"""
SEED = "(d)=>{d.h.hxp.me=Battle.xpAt(d.h.level);localStorage.clear();if(d.a)localStorage.setItem(d.ak,JSON.stringify(d.a));localStorage.setItem(d.k,JSON.stringify({chars:[d.h],cur:d.h.id,hardcoreTold:true,sound:d.s,compAll:false}))}"
def hero(**o):
    return {'id': 'snd-1', 'name': 'Онну', 'race': 'nelf', 'cls': 'druid', 'level': 10, 'xpCurve': 2, 'hxp': {}, 'party': ['me'], 'specs': {'me': 'balance'}, 'talentsV': 2, 'items': {}, 'gear': {}, 'money': 1000, 'bear': 0, 'q': {'tutorial_team': 3},
            'zone': 'teldrassil', 'at': 'td_dolanaar', 'intro': {'teldrassil': 1, 'elwynn': 1, 'westfall': 1}, 'onboarding': False, 'starterKit': 1, 'starterMeals': 1, 'tav': {'st': 0, 'coll': {}}, 'autoSpec15': {'version': 1, 'roll': .3, 'chosen': 'balance'}, **o}
with sync_playwright() as p:
    b = p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required']); errors = []
    def page(**kw):
        c = b.new_context(**kw); c.add_init_script(SPY); pg = c.new_page(); pg.on('pageerror', lambda e: errors.append(str(e))); pg.route('https://**/*', lambda r: r.abort()); pg.goto(URL, wait_until='load', timeout=180000); return pg
    def enter(pg, h, audio=None, sound=True):
        pg.evaluate(SEED, {'h': h, 'k': KEY, 'a': audio, 'ak': AUDIO, 's': sound}); pg.reload(wait_until='load'); pg.locator('#pa-enter').click(); pg.locator('#sel-enter').click(); pg.locator('#bnav [data-tab="map"]').wait_for(timeout=30000)
    def on(pg, music): return [a for a in pg.evaluate('()=>__on()') if a['music'] == music]
    def one(pg, music, vol=None):
        until(pg, lambda: len(on(pg, music)) == 1 and (vol is None or abs(on(pg, music)[0]['vol'] - vol) < .01), 'one %s at %s: %s' % ('track' if music else 'ambience', vol, on(pg, music))); return on(pg, music)[0]
    def tick(pg, box, value): pg.evaluate("(d)=>{const b=document.getElementById(d[0]);if(b.checked!==d[1])b.click()}", [box, value])
    pg = page(viewport={'width': 390, 'height': 844}, device_scale_factor=2)
    # the old settings: the ambience went with the effects and sounds as it did
    enter(pg, hero(), {'enabled': True, 'master': 1, 'musicEnabled': True, 'music': .3, 'sfx': .5}); one(pg, True, .3); one(pg, False, .1)
    # a track near its end: the next one starts while it is still heard; its file has been asked for before
    first = pg.evaluate('()=>__end(true,6)'); until(pg, lambda: len(on(pg, True)) == 2 or on(pg, True)[0]['src'] != first, 'the next track'); both = on(pg, True)
    assert any(a['src'] != first for a in both), both; now = one(pg, True, .3); assert now['src'] != first, 'the old one has died away'
    # the ambience goes over into itself
    src = pg.evaluate('()=>__end(false,4)'); until(pg, lambda: len(on(pg, False)) == 2, 'two at once'); assert {a['src'] for a in on(pg, False)} == {src}; one(pg, False, .1)
    # each channel by itself
    tick(pg, 'az-ambienceEnabled', False); until(pg, lambda: not on(pg, False), 'no ambience'); one(pg, True, .3); tick(pg, 'az-ambienceEnabled', True); one(pg, False, .1)
    tick(pg, 'chk-snd', False); one(pg, False, .1); tick(pg, 'chk-snd', True)
    tick(pg, 'az-musicEnabled', False); until(pg, lambda: not on(pg, True), 'no music'); one(pg, False, .1); tick(pg, 'az-musicEnabled', True); one(pg, True, .3)
    # in the background: silence, unless the player wants the sound
    pg.evaluate('()=>__hide(true)'); until(pg, lambda: not pg.evaluate('()=>__on()'), 'silent in the background'); pg.evaluate('()=>__hide(false)'); one(pg, True, .3)
    tick(pg, 'az-background', True); src = one(pg, True)['src']; pg.evaluate('()=>__hide(true)'); pg.wait_for_timeout(500); assert one(pg, True, .3)['src'] == src; one(pg, False, .1)
    pg.evaluate('()=>__end(true,6)'); until(pg, lambda: any(a['src'] != src for a in on(pg, True)), 'the next track in the background'); pg.evaluate('()=>__hide(false)')
    pg.reload(wait_until='load'); assert pg.evaluate("()=>[document.getElementById('az-background').checked,document.getElementById('az-ambience').value]") == [True, '50'], 'the choice is kept'
    pg.locator('#pa-settings-open').click(); pg.wait_for_timeout(400); pg.screenshot(path=str(OUT / 'settings.png'))
    # the wings: the music steps back in the air and comes back on the ground
    enter(pg, hero(race='human', cls='warrior', specs={'me': 'arms'}, zone='westfall', at='sentinel', level=20, flights={'sentinel': 1, 'ew_stormwind': 1})); one(pg, True, .3)
    pg.locator('#az-services-toggle').click(); pg.locator('#az-services-menu .az-svc-action', has_text='Полёты').click(); pg.locator('[data-fly="ew_stormwind"]').click(); one(pg, True, .15)
    pg.wait_for_function("()=>document.querySelector('#wmsheet').hidden", timeout=40000); until(pg, lambda: max(a['vol'] for a in on(pg, True)) > .29, 'the music is back')
    # class quests: their own part of the journal with the name of the class, orange, with its icon on the map; a warrior has none
    assert pg.locator('.cls').count() == 0
    for name, size in (('phone', (390, 844)), ('pc', (1366, 768))):
        pg = page(viewport={'width': size[0], 'height': size[1]}, device_scale_factor=2 if name == 'phone' else 1); enter(pg, hero(level=12), sound=False)
        rows = pg.locator('#jl .jq.cls'); assert rows.count() >= 1; heads = pg.locator('#jl .jgh').all_text_contents(); assert heads[0] == 'Друид', heads
        order = pg.locator('#jl .jq').evaluate_all("l=>l.map(x=>x.classList.contains('cls'))"); assert order[:rows.count()] == [True] * rows.count(), order
        assert heads[1] == 'Тельдрассил' and pg.locator('#map .qn.cls .clsb img').count() >= 1, heads
        if name == 'phone': pg.locator('#jhandle').click()
        pg.wait_for_timeout(500); pg.screenshot(path=str(OUT / ('journal-%s.png' % name)))
        if name == 'phone': pg.locator('#jhandle').click(); pg.wait_for_timeout(400); pg.screenshot(path=str(OUT / 'map-phone.png'))
        rows.first.evaluate('x=>x.click()'); pg.locator('.q-cls').wait_for(); settle(pg); pg.screenshot(path=str(OUT / ('card-%s.png' % name)))
    assert not errors, errors
    b.close()
print('PASS sound channels and class quests')
