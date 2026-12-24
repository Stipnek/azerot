"""Test heroes (owner 2026-12-04, after step 3b): «Ещё» has buttons «Воин 10/20/30 (тест)» that add a separate character «Тест N» —
human Arms warrior at that level with the companion talent line, starter kit and a priest/mage/warlock party at the same level. Other characters
are untouched; pressing again replaces the same test hero; the hero survives a reload and can enter the world. Combined build, isolated synthetic save."""
import functools, http.server, json, threading
from pathlib import Path
from playwright.sync_api import sync_playwright

class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory='preview'))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = 'http://127.0.0.1:%d/combined.html?testspeed=256' % srv.server_port
KEY = 'azeroth-arms-hero-v1'
out = Path('test-results/test-heroes'); out.mkdir(parents=True, exist_ok=True)
hero = {'id': 'own-1', 'name': 'Свой', 'race': 'dwarf', 'cls': 'priest', 'level': 5, 'xpCurve': 2, 'hxp': {}, 'party': ['me'], 'talentsV': 2,
        'specs': {}, 'items': {}, 'gear': {}, 'money': 77, 'q': {}, 'zone': 'elwynn', 'at': 'goldshire', 'intro': {'elwynn': 1},
        'onboarding': False, 'starterKit': 1, 'tav': {'st': 0, 'coll': {}}}
STATE = "()=>{const s=JSON.parse(localStorage.getItem('%s'));return s.chars.map(c=>({name:c.name,cls:c.cls,level:c.level,me:c.specs&&c.specs.me,party:c.party,arms:c.armsTalents,money:c.money,cur:s.cur===c.id}))}" % KEY
try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        for name, vp in (('phone', {'width': 412, 'height': 915}), ('desktop', {'width': 1280, 'height': 800})):
            pg = b.new_context(viewport=vp, device_scale_factor=1).new_page(); errors = []
            pg.on('pageerror', lambda e: errors.append(str(e))); pg.route('https://**/*', lambda r: r.abort())
            pg.goto(URL, wait_until='load', timeout=180000)
            pg.evaluate("(d)=>{const h=d.h;h.hxp.me=Battle.xpAt(h.level);localStorage.clear();localStorage.setItem(d.k,JSON.stringify({chars:[h],cur:h.id,hardcoreTold:true,sound:false}))}", {'k': KEY, 'h': hero})
            pg.reload(wait_until='load'); pg.locator('#pa-enter').click(); pg.locator('#sel-enter').click()
            pg.locator('#bnav [data-tab="more"]').click()
            btns = pg.locator('#az-test-heroes [data-test-hero]')
            assert btns.count() == 3 and btns.all_inner_texts() == ['Воин 10 (тест)', 'Воин 20 (тест)', 'Воин 30 (тест)'], btns.all_inner_texts()
            btns.nth(2).scroll_into_view_if_needed(); pg.screenshot(path=str(out / (name + '-more.png')))
            pg.locator('[data-test-hero="20"]').click(); pg.locator('#select').wait_for(state='visible', timeout=20000)
            st = pg.evaluate(STATE)
            assert [c['name'] for c in st] == ['Свой', 'Тест 20'], st
            own, t = st
            assert own['level'] == 5 and own['money'] == 77 and own['cls'] == 'priest', own
            assert t['cur'] and t['cls'] == 'warrior' and t['level'] == 20 and t['me'] == 'arms' and t['party'] == ['me', 'g1', 'g2', 'g3'], t
            line = pg.evaluate('()=>JSON.parse(JSON.stringify(Battle.armsIntegrated.line(20)))')
            assert t['arms'] == line, (t['arms'], line)
            pg.screenshot(path=str(out / (name + '-select.png')))
            # replace on the second press (confirm), reload keeps it, the hero enters the world at 20
            pg.on('dialog', lambda d: d.accept())
            pg.reload(wait_until='load'); pg.locator('#pa-enter').click(); pg.locator('#sel-enter').click()
            pg.locator('#bnav [data-tab="more"]').click(); pg.locator('[data-test-hero="20"]').click(); pg.locator('#select').wait_for(state='visible', timeout=20000)
            st2 = pg.evaluate(STATE)
            assert [c['name'] for c in st2] == ['Свой', 'Тест 20'], st2
            pg.locator('#sel-enter').click(); pg.locator('#bnav [data-tab="party"]').click(); pg.wait_for_timeout(500)
            head = pg.evaluate("()=>document.body.innerText")
            pg.screenshot(path=str(out / (name + '-party.png'))); miss = [x for x in ("Тест 20", "Ур. 20", "Оружие", "Ориэль", "Агния", "Нокс") if x not in head]; assert not miss, (name, miss)
            pg.screenshot(path=str(out / (name + '-party.png')))
            assert not errors, errors
            print('ok', name)
        b.close()
finally:
    srv.shutdown()
print('Test heroes passed: three buttons, separate «Тест N» character, replace on repeat, own characters untouched.')
