"""Class features on the map (owner 2026-12-08): the mage's teleport to Stormwind or Ironforge from 20 — «Телепорт» opens the cities, a tap is read for 10 seconds as the stone (owner 2026-12-29), from any zone, no road and no ambush; the
druid's Travel Form from 30 — the walk is 1.4 times faster and the hero's mark shows the form; both, and the resurrections, are in the skill book.
Combined build, Chromium, isolated synthetic save.  python3 scripts/build_combined_preview.py && python3 scripts/test_outside_skills_browser.py"""
from pathlib import Path
from browser_test_page import open_tab, serve
from playwright.sync_api import sync_playwright

srv = serve()
URL = 'http://127.0.0.1:%d/combined.html?testspeed=256' % srv.server_port; KEY = 'azeroth-arms-hero-v1'
out = Path('test-results/outside-skills'); out.mkdir(parents=True, exist_ok=True)
SAVED = "()=>{const d=JSON.parse(localStorage.getItem('%s'));return d.chars.find(c=>c.id===d.cur)}" % KEY
# every walk's length in ms, as the page asks the browser to animate it
SPY = "(()=>{window.__walks=[];const a=Element.prototype.animate;Element.prototype.animate=function(k,o){if(this.id==='me'||this.id==='wm-me')__walks.push(o.duration);return a.call(this,k,o)}})()"

def enter(b, cls, spec, level, zone='hillsbrad', at='hb_southshore', race='human'):
    pg = b.new_context(viewport={'width': 412, 'height': 915}, device_scale_factor=2).new_page(); pg.errors = []
    pg.on('pageerror', lambda e: pg.errors.append(str(e))); pg.route('https://**/*', lambda r: r.abort()); pg.add_init_script(SPY)
    h = {'id': 'os-1', 'name': 'Путник', 'race': race, 'cls': cls, 'level': level, 'xpCurve': 2, 'hxp': {}, 'party': ['me'], 'specs': {'me': spec}, 'items': {}, 'gear': {}, 'money': 0, 'q': {},
         'zone': zone, 'at': at, 'intro': {'elwynn': 1, 'dunmorogh': 1, 'hillsbrad': 1, 'westfall': 1}, 'onboarding': False, 'starterKit': 1, 'tav': {'st': 0, 'coll': {}}}
    pg.goto(URL, wait_until='load', timeout=180000)
    pg.evaluate("(d)=>{const h=d.h;h.hxp.me=Battle.xpAt(h.level);localStorage.clear();localStorage.setItem(d.k,JSON.stringify({chars:[h],cur:h.id,hardcoreTold:true,sound:false,ambTest:d.amb}))}", {'k': KEY, 'h': h, 'amb': cls == 'mage'})
    pg.reload(wait_until='load'); pg.evaluate('()=>{Math.random=()=>0.99}'); pg.locator('#pa-enter').click(); pg.locator('#sel-enter').click(); pg.locator('#bnav [data-tab="map"]').click(); return pg

def book(pg, name):
    open_tab(pg, 'book'); t = pg.locator('.az-book-tile', has_text=name); assert t.count() == 1, (name, t.count()); t.scroll_into_view_if_needed(); return t

def ride(pg):
    """The first leg to Elwynn from the world map: its length and the mark on the way."""
    pg.locator('[data-wm]').click(); pg.locator('[data-wmz="elwynn"]').click(); pg.locator('[data-zgo]').click(); pg.locator('#me.mw').wait_for()
    return pg.evaluate("()=>({ms:__walks[0],form:!!document.querySelector('#me .me-form')&&getComputedStyle(document.querySelector('#me .me-form')).display!=='none'})")

try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        pg = enter(b, 'mage', 'fire', 24); btn, city, stone = pg.locator('[data-teleport-list]'), pg.locator('[data-teleport]'), pg.locator('[data-hearth]'); btn.wait_for(); assert city.count() == 0; pg.wait_for_timeout(300); pg.screenshot(path=str(out / 'mage-before.png'))
        box = btn.bounding_box(); assert box['height'] >= 40 and box['x'] + box['width'] <= 412, box
        btn.click(); assert [t.strip() for t in city.all_inner_texts()] == ['Штормград', 'Стальгорн'] and stone.count() == 0; pg.screenshot(path=str(out / 'mage-cities.png'))
        boxes = [x.bounding_box() for x in [btn] + city.all()]; assert all(x['height'] >= 40 and x['x'] + x['width'] <= 412 for x in boxes) and all(a['y'] + a['height'] <= c['y'] for a, c in zip(boxes, boxes[1:])), boxes
        btn.click(); assert city.count() == 0 and stone.count() == 1, 'a second tap closes'; btn.click(); pg.locator('.mzb [data-mz="1"]').click(); assert city.count() == 0 and stone.count() == 1, 'a tap elsewhere closes'
        btn.click(); city.first.click(); cast = pg.locator('.hearth-cast'); assert 'Телепортация: Штормград' in cast.inner_text(); assert pg.evaluate(SAVED)['at'] != 'ew_stormwind', 'not at once'; pg.wait_for_timeout(250); pg.screenshot(path=str(out / 'mage-cast.png'))
        pg.locator('[data-hearth-stop]').click(); assert cast.count() == 0; btn.click(); city.first.click(); cast.wait_for(); cast.wait_for(state='detached', timeout=15000); h = pg.evaluate(SAVED); assert not (h.get('hearth') or {}).get('used'), 'the stone is not spent'; assert (h['zone'], h['at']) == ('elwynn', 'ew_stormwind'), (h['zone'], h['at'])
        assert pg.evaluate('()=>__walks.length') == 0 and pg.locator('.ambx').count() == 0, 'no road, no ambush'
        assert btn.count() == 0 and city.all_inner_texts() == ['Стальгорн'], 'in Stormwind only the other city is left'; pg.wait_for_timeout(400)
        seen = pg.evaluate("()=>{const a=document.querySelector('#me').getBoundingClientRect(),m=document.querySelector('#mapv').getBoundingClientRect();return a.left>=m.left&&a.right<=m.right&&a.top>=m.top&&a.bottom<=m.bottom}"); assert seen, 'the camera shows the hero'
        pg.screenshot(path=str(out / 'mage-after.png'))
        city.click(); cast.wait_for(); cast.wait_for(state='detached', timeout=15000); h = pg.evaluate(SAVED); assert (h['zone'], h['at']) == ('dunmorogh', 'dun_ironforge') and city.all_inner_texts() == ['Штормград'], (h['zone'], h['at'])
        assert '120 маны' in (lambda c: (c.click(), pg.locator('#az-skill-card').inner_text())[1])(book(pg, 'Телепортация: Стальгорн')); pg.keyboard.press('Escape')
        t = book(pg, 'Телепортация: Штормград'); t.click(); assert '120 маны' in pg.locator('#az-skill-card').inner_text(); pg.wait_for_timeout(200); pg.screenshot(path=str(out / 'mage-book.png')); assert not pg.errors, pg.errors; pg.context.close(); print('ok teleport')
        pg = enter(b, 'mage', 'fire', 19); assert pg.locator('[data-teleport], [data-teleport-list]').count() == 0; assert 'az-book-locked' in book(pg, 'Телепортация: Штормград').get_attribute('class'); assert not pg.errors, pg.errors; pg.context.close(); print('ok mage 19 has none')
        ms = {}
        for level in (29, 30):
            pg = enter(b, 'druid', 'balance', level, race='nelf'); assert pg.locator('[data-teleport]').count() == 0; r = ride(pg); ms[level] = r['ms']; assert r['form'] == (level >= 30), (level, r)
            if level == 30: pg.wait_for_timeout(700); pg.screenshot(path=str(out / 'druid-walk.png'))
            assert not pg.errors, pg.errors; pg.context.close()
        assert abs(ms[29] / ms[30] - 1.4) < .001, ms; print('ok travel form', ms)
        for cls, spec, name, hp in (('priest', 'holy', 'Воскрешение', '160 здоровья'), ('paladin', 'holy', 'Искупление', '150 здоровья')):
            pg = enter(b, cls, spec, 24); book(pg, name).click(); assert hp in pg.locator('#az-skill-card').inner_text(), pg.locator('#az-skill-card').inner_text(); assert not pg.errors, pg.errors; pg.context.close()
        print('ok resurrections in the book'); b.close()
finally:
    srv.shutdown()
print('Outside skills passed: teleport, travel form, book cards.')
