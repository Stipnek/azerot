"""Slice 1 step 3 sector 8 (В43–В44): hero stats as the Classic character sheet, combined build, Chromium, isolated synthetic save,
phone and desktop. A level-12 warrior with worn Night Watch legs and a paladin companion in the party: sections
Основные / Атака / Защита / Сопротивления (owner 2026-12-05) / Ресурс; the base is the hero alone without items and party effects; values above it are green with
(+N), below red; the «От экипировки» line is gone; with nothing worn and no party every value is plain.
Owner 2026-12-09: on a phone the sheet fits the hero pane (two columns, no inner scroll), «Подробно» explains every stat."""
import functools, http.server, threading
from pathlib import Path
from playwright.sync_api import sync_playwright

class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory='preview'))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = 'http://127.0.0.1:%d/combined.html?testspeed=256' % srv.server_port
KEY = 'azeroth-arms-hero-v1'
out = Path('test-results/hero-stats'); out.mkdir(parents=True, exist_ok=True)
coll = {'g1': {'cls': 'paladin', 'n': 'Утер', 'sp': 'prot', 'br': 2, 'r': 2, 'k': 1, 'race': 'human', 't': 1}}
def hero(gear, party):
    return {'id': 'st-1', 'name': 'Бранн', 'race': 'dwarf', 'cls': 'warrior', 'level': 12, 'xpCurve': 2, 'hxp': {}, 'party': party,
            'specs': {'me': 'arms', 'warrior': 'arms', 'g1': 'prot'}, 'items': {'2954': 1} if gear else {}, 'gear': {'legs': 2954} if gear else {},
            'money': 0, 'q': {}, 'zone': 'elwynn', 'at': 'goldshire', 'intro': {'elwynn': 1}, 'onboarding': False, 'starterKit': 1, 'tav': {'st': 0, 'coll': coll}}
SHEET = """()=>{const s=document.querySelector('#w-hero .az-stsheet');return {txt:document.getElementById('w-hero').innerText,
  secs:[...s.querySelectorAll('.az-st-sec h4')].map(h=>h.textContent),
  rows:[...s.querySelectorAll('.az-st-row')].map(r=>({l:r.querySelector('.az-st-l').textContent,v:r.querySelector('.az-st-v').textContent,c:r.querySelector('.az-st-v').className,d:(r.querySelector('.az-st-d')||{}).textContent||''}))}}"""
try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        for name, vp, dpr in (('phone', {'width': 412, 'height': 915}, 2), ('s23fe', {'width': 384, 'height': 832}, 1), ('desktop', {'width': 1280, 'height': 800}, 1)):
            for case, gear, party in (('buffed', True, ['me', 'g1']), ('plain', False, ['me'])):
                c = b.new_context(viewport=vp, device_scale_factor=dpr); pg = c.new_page(); errors = []
                pg.on('pageerror', lambda e: errors.append(str(e))); pg.route('https://**/*', lambda r: r.abort())
                pg.goto(URL, wait_until='load', timeout=180000)
                pg.evaluate("(d)=>{const h=d.h;for(const k of ['me','g1'])h.hxp[k]=Battle.xpAt(12);localStorage.clear();localStorage.setItem(d.k,JSON.stringify({chars:[h],cur:h.id,hardcoreTold:true,sound:false,compAll:false}))}", {'k': KEY, 'h': hero(gear, party)})
                pg.reload(wait_until='load'); pg.locator('#pa-enter').click(); pg.locator('#sel-enter').click()
                pg.locator('#bnav [data-tab="hero"]').click(); pg.locator('#w-hero .az-stsheet').wait_for(state='visible', timeout=20000)
                s = pg.evaluate(SHEET)
                assert 'От экипировки' not in s['txt'], 'no «От экипировки» line'
                assert s['secs'] == ['Основные', 'Атака', 'Защита', 'Сопротивления', 'Ресурс'], s['secs']
                labels = [r['l'] for r in s['rows']]
                for l in ('Сила', 'Ловкость', 'Интеллект', 'Сила атаки', 'Крит', 'Здоровье', 'Броня', 'Ярость'):
                    assert l in labels, (l, labels)
                assert 'Мана' not in labels and 'Энергия' not in labels, labels
                for r in s['rows']:
                    up, down = ' up' in r['c'], ' down' in r['c']
                    assert (r['d'].startswith('(+') if up else r['d'].startswith('(−') if down else r['d'] == ''), r
                ups = [r['l'] for r in s['rows'] if ' up' in r['c']]
                if case == 'plain':
                    assert not ups and not any(r['d'] for r in s['rows']), s['rows']
                else:
                    assert 'Броня' in ups, ('worn legs raise armour', s['rows'])
                # owner 2026-12-09: the sheet «ездит» — the hero pane scrolled by a few dozen px on a phone. It must fit: no inner scroll.
                fit = pg.evaluate("()=>{const c=[...document.querySelectorAll('#w-hero .az-hero-content')].find(e=>!e.hidden);return [c.scrollHeight,c.clientHeight]}")
                assert fit[0] <= fit[1], ('hero pane scrolls', name, case, fit)
                if name != 'desktop':
                    cols = pg.evaluate("()=>getComputedStyle(document.querySelector('#w-hero .az-stsheet')).gridTemplateColumns.split(' ').length")
                    assert cols == 2, cols
                # every stat is explained in «Подробно»
                pg.locator('#w-hero button', has_text='Подробно').click()
                helptxt = pg.locator('dialog[open]').inner_text()
                for l in ('Сила, Ловкость', 'Ловкость', 'Интеллект', 'Сила атаки', 'Крит', 'Скорость', 'Здоровье', 'Броня', 'Парирование', 'Сопротивления', 'Ярость'):
                    assert l + ' —' in helptxt or l + '.' in helptxt, (l, helptxt)
                assert 'Сила лечения' not in helptxt, 'healer-only line'
                pg.locator('dialog[open] button', has_text='Закрыть').click()
                pg.locator('#w-hero .az-stsheet').scroll_into_view_if_needed(); pg.wait_for_timeout(200)
                pg.screenshot(path=str(out / ('%s-%s.png' % (name, case))))
                pg.locator('#w-hero .az-stsheet').screenshot(path=str(out / ('%s-%s-sheet.png' % (name, case))))
                assert not errors, errors
                print('ok', name, case, ups)
                c.close()
        b.close()
finally:
    srv.shutdown()
