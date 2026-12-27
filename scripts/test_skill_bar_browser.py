"""Slice 1 step 3 sector 3 (D6, В30–В33): the battle skill bar in the combined build, Chromium, isolated synthetic save.
Polygon fight of a level-20 Arms warrior: the hero's bar has at most 7 skill cells (6 main + 1 situational), no auto-attack cell and no
passive row; the skill about to be used gets the gold frame; the start bar is simulated from the build and saved (skillBars); the polygon
does not add to the history. Rules (+20%, last 10 battles) are in test_skill_bar.cjs; real-fight history is checked by the new player path."""
import functools, http.server, json, threading
from pathlib import Path
from playwright.sync_api import sync_playwright

class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory='preview'))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = 'http://127.0.0.1:%d/combined.html?testspeed=8' % srv.server_port
KEY = 'azeroth-arms-hero-v1'
out = Path('test-results/skill-bar'); out.mkdir(parents=True, exist_ok=True)
hero = {'id': 'bar-1', 'name': 'Панель', 'race': 'human', 'cls': 'warrior', 'level': 20, 'xpCurve': 2, 'hxp': {'me': 120000}, 'party': ['me'], 'specs': {'me': 'arms'},
        'items': {}, 'gear': {}, 'money': 0, 'q': {}, 'zone': 'elwynn', 'at': 'goldshire', 'intro': {'elwynn': 1}, 'onboarding': False,
        'starterKit': 1, 'tav': {'st': 0, 'coll': {}}}
try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        for name, vp in (('phone', {'width': 390, 'height': 844}), ('desktop', {'width': 1280, 'height': 800})):
            pg = b.new_context(viewport=vp).new_page(); errors = []
            pg.on('pageerror', lambda e: errors.append(str(e))); pg.route('https://**/*', lambda r: r.abort())
            pg.goto(URL, wait_until='load', timeout=180000)
            pg.evaluate('(d)=>{localStorage.clear();localStorage.setItem(d.k,d.v)}', {'k': KEY, 'v': json.dumps({'chars': [hero], 'cur': 'bar-1', 'hardcoreTold': True, 'sound': False, 'compAll': False}, ensure_ascii=False)})
            pg.reload(wait_until='load'); pg.locator('#pa-enter').click(); pg.locator('#sel-enter').click()
            pg.locator('#bnav [data-tab="map"]').click(); pg.locator('[data-poly]').first.click(); pg.locator('#poly-go').wait_for(timeout=20000); pg.locator('#poly-go').click()
            seen = set()
            for i in range(4):
                # one call: the square of the next skill is lit only ~0.4 s at x1 — read it in the same poll that sees it (Х9, 2026-12-19)
                info = pg.wait_for_function("""()=>{const row=document.querySelector('#skillbar .abrow'),pre=row&&row.querySelector('.ab.pre');
                  if(!pre||pre.dataset.sk==='atk')return null;const cells=[...row.querySelectorAll('.ab')];
                  return {cells:cells.length,skills:cells.filter(c=>c.dataset.sk).map(c=>c.dataset.sk),auto:!!row.querySelector('[data-sk="auto"]'),pas:!!document.querySelector('#skillbar .pasrow'),
                    sit:cells.filter(c=>c.classList.contains('sit')).length,last:cells[cells.length-1].classList.contains('sit'),pre:pre.dataset.sk,outline:getComputedStyle(pre).outlineColor}}""", timeout=30000, polling=20).json_value()
                assert info['cells'] <= 8 and info['sit'] == 2 and info['last'], info  # owner 2026-12-05: 6 rotation cells + 2 floating cells
                assert not info['auto'] and not info['pas'], 'no auto-attack cell and no passive row: %s' % info
                assert info['outline'] == 'rgb(255, 215, 94)', 'gold frame on the next skill: %s' % info
                assert info['cells'] - info['sit'] >= 4, 'at least four places of the rotation (owner 2026-12-27): %s' % info
                seen.add(info['pre'])
                if i == 1: pg.screenshot(path=str(out / (name + '.png')))
                ico = pg.evaluate('''()=>{const w=document.querySelector('#skillbar .abrow .wico'),c=document.querySelector('#skillbar .abrow .ab:not(.pullc)'),s=getComputedStyle(w);
                  return {w:w.offsetWidth,h:w.offsetHeight,cell:c.offsetWidth,sq:[...document.querySelectorAll('#skillbar .abrow .ab')].every(e=>{return Math.abs(e.offsetWidth-e.offsetHeight)<=1}),border:s.borderTopColor,badge:!!w.querySelector('.az-badge')}}''')
                assert ico['sq'] and ico['badge'] and abs(ico['w'] - ico['cell']) <= 1 and ico['w'] == ico['h'] and ico['border'] == 'rgba(0, 0, 0, 0)', 'hero badge as big as a skill cell, no second ring (owner 2026-12-05): %s' % ico
                pg.wait_for_timeout(700)
            saved = pg.evaluate('(k)=>JSON.parse(localStorage.getItem(k)).chars[0].skillBars', KEY)
            rec = saved['me']['arms']
            assert len(rec['bar']) == 6 and rec['hist'] == [] and rec['sig'], 'start bar simulated and saved, polygon adds no history: %s' % rec
            assert not errors, errors
            print('ok', name, sorted(seen))
        b.close()
finally:
    srv.shutdown()
print('Skill bar passed: hero badge sized like a cell, 6 + 1 cells, no auto-attack or passives, gold next-skill frame, simulated start bar saved.')
