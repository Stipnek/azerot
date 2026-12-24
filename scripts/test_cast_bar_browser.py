"""Owner 2026-12-13 (cards Г and Х18 а): the cast bar under a hero in the combined build, Chromium, isolated synthetic save.
Polygon «Урон» at level 30 (Arcane mage, Balance druid, Shadow priest, Arms warrior): a spell with a cast time shows the bar under its
hero — yellow, filling; a channel (Arcane Missiles, Mind Flay) shows it green, draining as the ticks land, with the ability name and the
seconds left, and it stays while other units take their turns. The bar is the spec-switch bar (.az-spec-bar, styles.css), with the
ability icon. Presentation only — channel ticks are in scripts/test_turn_budget.cjs."""
import functools, http.server, threading
from pathlib import Path
from playwright.sync_api import sync_playwright

class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory='preview'))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = 'http://127.0.0.1:%d/combined.html?testspeed=256' % srv.server_port  # battle at test speed (script-06/230)
KEY = 'azeroth-arms-hero-v1'
out = Path('test-results/cast-bar'); out.mkdir(parents=True, exist_ok=True)
coll = {'g1': {'cls': 'druid', 'n': 'Малфурион', 'sp': 'balance', 'br': 2, 'r': 2, 'k': 1, 'race': 'nightelf', 't': 1},
        'g2': {'cls': 'priest', 'n': 'Тень', 'sp': 'shadow', 'br': 2, 'r': 2, 'k': 1, 'race': 'human', 't': 2},
        'g3': {'cls': 'warrior', 'n': 'Вариан', 'sp': 'arms', 'br': 2, 'r': 2, 'k': 1, 'race': 'human', 't': 3}}
hero = {'id': 'cast-1', 'name': 'Каст', 'race': 'human', 'cls': 'mage', 'level': 30, 'xpCurve': 2, 'hxp': {}, 'party': ['me', 'g1', 'g2', 'g3'],
        'specs': {'me': 'arcane', 'mage': 'arcane', 'g1': 'balance', 'g2': 'shadow', 'g3': 'arms'}, 'items': {}, 'gear': {}, 'money': 0, 'q': {},
        'zone': 'elwynn', 'at': 'goldshire', 'intro': {'elwynn': 1}, 'onboarding': False, 'starterKit': 1, 'tav': {'st': 0, 'coll': coll}}
WATCH = """()=>{window.__cb=[];setInterval(()=>{document.querySelectorAll('.tok .cb').forEach(c=>{if(c.hidden)return;const b=c.querySelector('.az-spec-bar');
  window.__cb.push({id:c.closest('.tok').dataset.id,chan:c.classList.contains('chan'),w:parseFloat(b.querySelector('i').style.width),label:b.getAttribute('aria-label'),
  fill:getComputedStyle(b.querySelector('i')).backgroundColor,icon:!!c.querySelector('.cb-ic img, .cb-ic')&&c.querySelector('.cb-ic').innerHTML.length>0,
  foe:/foe/.test(document.getElementById('now').className),below:c.getBoundingClientRect().top>=c.closest('.tok').querySelector('.tc').getBoundingClientRect().bottom-1});});},20);}"""
try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        for name, vp in (('phone', {'width': 412, 'height': 915}), ('desktop', {'width': 1280, 'height': 800})):
            pg = b.new_context(viewport=vp).new_page(); errors = []
            pg.on('pageerror', lambda e: errors.append(str(e))); pg.route('https://**/*', lambda r: r.abort())
            pg.goto(URL, wait_until='load', timeout=180000)
            pg.evaluate("(d)=>{const h=d.h;for(const k of h.party)h.hxp[k]=Battle.xpAt(h.level);localStorage.clear();localStorage.setItem(d.k,JSON.stringify({chars:[h],cur:h.id,hardcoreTold:true,sound:false,compAll:false}))}", {'k': KEY, 'h': hero})
            pg.reload(wait_until='load'); pg.locator('#pa-enter').click(); pg.locator('#sel-enter').click()
            pg.locator('#bnav [data-tab="map"]').click(); pg.locator('[data-poly]').first.click(); pg.locator('#poly-go').wait_for(timeout=20000)
            pg.locator('[data-pmode="dps"]').click(); pg.evaluate(WATCH); pg.locator('#poly-go').click()
            shot = [False]
            def seen():
                cb = pg.evaluate('()=>__cb')
                y = [c for c in cb if not c['chan'] and c['w'] > 0]
                g = [c for c in cb if c['chan']]
                if g and not shot[0]:
                    pg.screenshot(path=str(out / (name + '-channel.png'))); shot[0] = True
                return cb, y, g
            for _ in range(400):
                cb, y, g = seen()
                if y and any(c['foe'] or c['id'] != g[0]['id'] for c in g[1:]) and len({c['w'] for c in g}) > 1:
                    break
                pg.wait_for_timeout(250)
            assert y, 'a yellow cast bar was shown'
            assert all(c['fill'] == 'rgb(255, 180, 0)' for c in y), ('cast fill colour', {c['fill'] for c in y})
            assert g, 'a green channel bar was shown'
            assert all(c['fill'] == 'rgb(0, 180, 0)' for c in g), ('channel fill colour', {c['fill'] for c in g})
            names = pg.evaluate("()=>[Battle.SKILLS.missiles.name,Battle.SKILLS.mindflay.name]")
            assert any(any(n in c['label'] for n in names) and ' с' in c['label'] for c in g), ('channel label: name and seconds', {c['label'] for c in g})
            assert len({c['w'] for c in g}) > 1, 'the channel bar drains'
            assert all(c['icon'] and c['below'] for c in cb), 'icon shown, bar under the figure'
            assert not errors, errors
            pg.screenshot(path=str(out / (name + '.png')))
            print('ok', name, len(y), 'cast samples,', len(g), 'channel samples:', sorted({c['label'] for c in g})[:4])
        b.close()
finally:
    srv.shutdown()
print('Cast bar passed: yellow cast fills, green channel drains with name and seconds, under the hero.')
