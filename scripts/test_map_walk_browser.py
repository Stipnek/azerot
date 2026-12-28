"""Map walk on a phone (owner 2026-12-11): touching the map during a walk must not skip it (the quest started before the hero
arrived); nothing skips it, «Остановиться» stops the hero where he is (owner 2026-12-27); the camera keeps the walking hero in the middle of the zoomed map until the player
drags the map; «◎» brings the camera back to the hero. Synthetic save, Chromium phone viewport, no network.

  python3 scripts/build_game.py && python3 scripts/test_map_walk_browser.py
"""
import functools
import http.server
import tempfile
import threading
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
KEY = 'azeroth-arms-hero-v1'
ANCHOR = '  if (S.chars.length) showSelect(); else openCreate();'
HOOK = "  window.__walkTest = { travel: travel, S: S, mePos: mePos, PLACES: PLACES, escort: Object.keys(ESCORT)[0], view: z => { const was = S.mapZ; S.view = z; renderMap(); return was; }, lost: ESCORT[Object.keys(ESCORT)[0]].msg.lost };\n"
OUT = ROOT / 'test-results' / 'map-walk'
OUT.mkdir(parents=True, exist_ok=True)

html = (ROOT / 'preview' / 'index.html').read_text(encoding='utf-8')
assert html.count(ANCHOR) == 1, 'boot anchor not found once'
tmp = tempfile.TemporaryDirectory()
(Path(tmp.name) / 'index.html').write_text(html.replace(ANCHOR, HOOK + ANCHOR, 1), encoding='utf-8')


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=tmp.name))
threading.Thread(target=srv.serve_forever, daemon=True).start()
CENTER = '''()=>{const a=document.getElementById('mapsc').getBoundingClientRect(),b=document.getElementById('me').getBoundingClientRect();
  const s=document.getElementById('mapsc'),ex=s.scrollLeft<=1||s.scrollLeft>=s.scrollWidth-s.clientWidth-1,ey=s.scrollTop<=1||s.scrollTop>=s.scrollHeight-s.clientHeight-1;
  return {ex:ex,ey:ey,dx:Math.round(b.left+b.width/2-(a.left+a.width/2)),dy:Math.round(b.top+b.height/2-(a.top+a.height/2)),walking:!!window.__walkTest.S.walk,
  at:window.__walkTest.S.hero.at};}'''
errors = []


def centred(c):
    """The hero is in the middle, or the camera stands at the map edge on that axis (it never scrolls past the map)."""
    return (abs(c['dx']) <= 24 or c['ex']) and (abs(c['dy']) <= 24 or c['ey'])


try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        pg = b.new_page(viewport={'width': 360, 'height': 740}, has_touch=True, is_mobile=True)
        pg.set_default_timeout(30000)
        pg.on('pageerror', lambda e: errors.append(str(e)))
        pg.route('https://**/*', lambda r: r.abort())
        pg.add_init_script('Math.random=()=>0.99;')  # no road ambush
        pg.goto('http://127.0.0.1:%d/?testspeed=256' % srv.server_port, wait_until='domcontentloaded')
        pg.evaluate('''(key)=>{const hero={id:'walk-test',name:'Путник',race:'human',cls:'warrior',level:5,xpCurve:2,hxp:{me:0},party:['me'],
          specs:{},items:{},gear:{},money:0,q:{},zone:'elwynn',at:'goldshire',intro:{elwynn:1},onboarding:false,tav:{st:0,coll:{}}};
          localStorage.setItem(key,JSON.stringify({chars:[hero],cur:hero.id,hardcoreTold:true,sound:false}));}''', KEY)
        pg.reload(wait_until='domcontentloaded')
        pg.locator('#sel-enter').click()
        pg.locator('#bnav [data-tab="map"]').click()
        expect(pg.locator('#mapv')).to_have_class(__import__('re').compile(r'\bzoomed\b'))  # phone: zoomed by default
        # 0. Phone layout (owner 2026-12-11, variant A): the map fills the space down to the navigation, the journal is a sheet
        #    over the map; collapsed it shows only the selected quest, «Журнал заданий» opens the whole list.
        box = pg.evaluate('''()=>{const m=document.getElementById('mapv').getBoundingClientRect(),n=document.getElementById('bnav').getBoundingClientRect(),
          j=document.getElementById('journal').getBoundingClientRect();return {mapH:m.height,gap:n.top-m.bottom,jIn:j.top>m.top&&j.bottom<=m.bottom+1};}''')
        assert box['mapH'] > 450 and box['gap'] < 30 and box['jIn'], ('map does not fill the phone screen or the journal is not a sheet over it', box)
        assert pg.locator('#jl .jq:visible').count() == 1
        pg.locator('#jhandle').click()
        expect(pg.locator('#journal')).to_have_class(__import__('re').compile(r'\bopen\b'))
        pg.locator('#jhandle').click()
        # The journal can be put away whole (owner 2026-12-28): a small button in the corner is left, the choice is kept, one touch brings it back.
        full = pg.evaluate("()=>document.getElementById('journal').getBoundingClientRect().width"); pg.locator('#jhide').click(); assert pg.locator('#jl .jq:visible').count() == 0
        small = pg.evaluate("()=>{const r=document.getElementById('journal').getBoundingClientRect();return [r.width,r.height]}"); assert small[0] < full * .45 and small[1] < 48, (full, small)
        assert pg.evaluate("()=>Object.values(localStorage).some(v=>v.includes('\"logAway\":true'))"); pg.screenshot(path=str(OUT / 'journal-away.png'))
        pg.locator('#jhandle').click(); assert pg.locator('#jl .jq:visible').count() == 1 and abs(pg.evaluate("()=>document.getElementById('journal').getBoundingClientRect().width") - full) < 1
        # In another zone the button «Отправиться» stands there: the journal goes away by itself, opens for a while by a touch, comes back at home (owner 2026-12-28).
        LOOK = '''()=>{const r=e=>e&&e.getClientRects().length?e.getBoundingClientRect():null,g=r(document.querySelector('.zgo')),j=r(document.getElementById('journal'));
          return {go:!!g,away:document.getElementById('journal').classList.contains('away'),over:!!g&&!!j&&g.left<j.right&&j.left<g.right&&g.top<j.bottom&&j.top<g.bottom,save:Object.values(localStorage).some(v=>v.includes('"logAway":true'))};}'''
        other = pg.evaluate("()=>window.__walkTest.view('duskwood')"); assert pg.evaluate(LOOK) == {'go': True, 'away': True, 'over': False, 'save': False}, pg.evaluate(LOOK)
        pg.screenshot(path=str(OUT / 'journal-other-zone.png')); pg.locator('#jhandle').click(); seen = pg.evaluate(LOOK); assert not seen['go'] and not seen['away'], seen
        pg.locator('#jhide').click(); assert pg.evaluate(LOOK) == {'go': True, 'away': True, 'over': False, 'save': False}
        pg.evaluate("z=>window.__walkTest.view(z)", other); back = pg.evaluate(LOOK); assert not back['go'] and not back['away'] and pg.locator('#jl .jq:visible').count() == 1, back
        # 1. A touch on the map during the walk does not skip it; the camera follows the hero.
        pg.evaluate("()=>{window.__arrived=0;window.__walkTest.travel('fargo',()=>{window.__arrived=1;});}")
        pg.wait_for_timeout(500)
        pg.locator('#mapsc').tap(position={'x': 60, 'y': 120})
        mid = pg.evaluate(CENTER)
        assert mid['walking'] and pg.evaluate('window.__arrived') == 0, ('a tap skipped the walk', mid)
        pg.wait_for_function('window.__arrived===1', timeout=8000)
        assert pg.locator('.wcap, #map .route, #map .dest').count() == 0, 'on arrival nothing of the walk is left, though nobody drew the map again (owner 2026-12-28)'
        assert pg.evaluate(CENTER)['at'] == 'fargo'
        # The hero stands on the place itself, not a map-percent offset away from it (owner 2026-12-12: on the zoomed map the old
        # offset put him ~100 px off the quest spot, and the whole walk ran beside the road instead of on it).
        on = pg.evaluate("()=>{const p=window.__walkTest.mePos(),q=window.__walkTest.PLACES.fargo;return [p.x-q.x,p.y-q.y];}")
        assert abs(on[0]) < 0.01 and abs(on[1]) < 0.01, ('the hero stands off his place', on)
        # 2. Without touching, the camera keeps the hero in the middle during the walk.
        pg.locator('.mzb [data-mz="0"]').click()
        pg.evaluate("()=>{window.__arrived=0;window.__walkTest.travel('goldshire',()=>{window.__arrived=1;});}")
        pg.wait_for_timeout(600)
        mid = pg.evaluate(CENTER)
        assert mid['walking'] and centred(mid), ('camera does not follow the hero', mid)
        pg.screenshot(path=str(OUT / 'follow.png'))
        # 3. «Остановиться»: he stands where he was, between the places; what he went for is off; a reload keeps the point; he goes on from it.
        ME = "()=>{const p=window.__walkTest.mePos(),h=window.__walkTest.S.hero;return {x:p.x,y:p.y,at:h.at};}"
        far = lambda q, k: pg.evaluate("(d)=>{const p=window.__walkTest.PLACES[d.k];return Math.hypot(p.x-d.x,p.y-d.y);}", {'x': q['x'], 'y': q['y'], 'k': k})
        assert pg.locator('.wcap button').all_inner_texts() == ['Остановиться']
        seen = pg.evaluate("()=>{const m=document.getElementById('map').getBoundingClientRect(),r=document.getElementById('me').getBoundingClientRect();document.querySelector('[data-walkstop]').click();return {x:(r.left+r.width/2-m.left)/m.width*100,y:(r.top+r.height/2-m.top)/m.height*100};}")
        stood = pg.evaluate(ME); pg.wait_for_timeout(2500); pg.screenshot(path=str(OUT / 'stopped.png'))
        assert pg.evaluate(ME) == stood and stood['at'] is None and pg.evaluate('window.__arrived') == 0 and not pg.evaluate(CENTER)['walking'] and pg.locator('.wcap').count() == 0, stood
        assert abs(stood['x'] - seen['x']) < 1 and abs(stood['y'] - seen['y']) < 1, ('he jumped when he stopped', seen, stood)
        assert 'отдыхаете' not in pg.locator('#w-head [data-xpbar]').inner_text(), 'he is not in the tavern any more'
        assert far(stood, 'fargo') > 1 and far(stood, 'goldshire') > 1, stood
        pg.reload(wait_until='domcontentloaded'); pg.locator('#sel-enter').click(); pg.locator('#bnav [data-tab="map"]').click(); again = pg.evaluate(ME)
        assert abs(again['x'] - stood['x']) < .01 and abs(again['y'] - stood['y']) < .01 and again['at'] is None, (again, stood)
        pg.evaluate("()=>{window.__arrived=0;window.__walkTest.travel('fargo',()=>{window.__arrived=1;});}"); pg.wait_for_function('window.__arrived===1', timeout=8000)
        assert pg.evaluate(CENTER)['at'] == 'fargo'
        # An escort left on the road is lost: its words are shown, the quest can be begun again.
        pg.evaluate("()=>{const w=window.__walkTest;w.S.escort={k:w.escort,npc:'x'};w.travel('goldshire',()=>{});}"); pg.wait_for_timeout(300); pg.locator('[data-walkstop]').click()
        assert pg.evaluate('window.__walkTest.S.escort') is None and pg.locator('.az-gather-note.err').inner_text() == pg.evaluate('window.__walkTest.lost')
        # 4. «◎» centres the camera on the hero after the player looked elsewhere.
        pg.evaluate("()=>{const s=document.getElementById('mapsc');s.scrollLeft=0;s.scrollTop=0;}")
        pg.locator('.mzb [data-mz="0"]').click()
        c = pg.evaluate(CENTER)
        assert centred(c), ('«◎» does not centre on the hero', c)
        assert not errors, errors
        b.close()
finally:
    srv.shutdown()
    tmp.cleanup()
print('Map walk: the phone map fills the screen with the journal as a sheet; a map touch does not skip the walk, «Остановиться» stops the hero on the road; the camera follows the hero; «◎» centres on the hero.')
