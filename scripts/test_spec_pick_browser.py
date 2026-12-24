"""Slice 1 step 3b PR 1 (owner 2026-12-03): specialization and talents from level 10, as in Classic; the combined build,
Chromium, isolated synthetic saves, phone and desktop.
A) A level-9 warrior one experience point short of 10 turns in a finished quest: «Новый уровень 10», then (instead of
   «Новое умение») a centred «Специализация» window with every spec of the class and its WoW icon; a tap picks the spec,
   it is saved and the window does not come back after a reload.
B) Rollout on live saves: an old level-12 hero without a spec (the random spec used to come at 15) and with a build under
   the old rules sees the window on entering the world; its talents are reset and 3 points are free (1 per level from 10).
C) An old level-20 hero keeps its spec, gets no window, its old build is reset and 11 points are free."""
import functools, http.server, threading
from pathlib import Path
from playwright.sync_api import sync_playwright
from lib_journal import pick_quest

class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory='preview'))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = 'http://127.0.0.1:%d/combined.html?testspeed=256' % srv.server_port  # заставка входа в мир и бои на тестовой скорости (script-06/230)
KEY = 'azeroth-arms-hero-v1'
out = Path('test-results/spec-pick'); out.mkdir(parents=True, exist_ok=True)
BASE = {'name': 'Бранн', 'race': 'dwarf', 'cls': 'warrior', 'xpCurve': 2, 'party': ['me'], 'items': {}, 'gear': {}, 'money': 0,
        'q': {'threat': 3, 'wolves': 2}, 'zone': 'elwynn', 'at': 'abbey', 'intro': {'elwynn': 1}, 'onboarding': False,
        'starterKit': 1, 'tav': {'st': 0, 'coll': {}}}
SAVE = """(d)=>{const h=d.h;h.hxp={me:d.short?Battle.xpAt(d.lv+1)-1:Battle.xpAt(d.lv)};h.level=d.lv;
  localStorage.clear();localStorage.setItem(d.k,JSON.stringify({chars:[h],cur:h.id,sound:false,compAll:false,allQ:true}))}"""
MODE = "(k)=>{const s=JSON.parse(localStorage.getItem(k));return [s.hardcore,s.hardcoreTold]}"
HERO = "(k)=>JSON.parse(localStorage.getItem(k)).chars[0]"

def enter(pg):
    pg.reload(wait_until='load'); pg.locator('#pa-enter').click(); pg.locator('#sel-enter').click()
    pg.locator('#bnav [data-tab="hero"]').wait_for(state='visible', timeout=30000)

def talents_free(pg):
    pg.locator('#bnav [data-tab="book"]').click(); pg.locator('#w-book [data-book-tab="talents"]').click()
    pg.locator('#w-book [data-tw-launch] [data-tree-view]').click()
    dlg = pg.locator('dialog.az-talents'); dlg.wait_for(state='visible', timeout=5000); pg.wait_for_timeout(300)
    return dlg

try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        for name, vp, dpr in (('phone', {'width': 412, 'height': 915}, 2), ('desktop', {'width': 1280, 'height': 800}, 1)):
            c = b.new_context(viewport=vp, device_scale_factor=dpr); c.add_init_script('Math.random=()=>0.99;'); pg = c.new_page(); errors = []  # no random road ambush on the turn-in walk (5% per walk, travel in script-06/280), as in test_quest_mechanics_browser.py
            pg.on('pageerror', lambda e: errors.append(str(e))); pg.route('https://**/*', lambda r: r.abort())
            pg.goto(URL, wait_until='load', timeout=180000)
            # A) level 9 -> 10 through a quest
            h = dict(BASE, id='sp-a', specs={'me': 'arms', 'warrior': 'arms'}, autoSpec15={'version': 1, 'roll': 0.3, 'chosen': None}, talentsV=2)
            pg.evaluate(SAVE, {'k': KEY, 'h': h, 'lv': 9, 'short': True}); enter(pg)
            pg.wait_for_timeout(800)
            assert not pg.locator('#az-specpick:visible').count(), 'no window before 10'
            pg.locator('#bnav [data-tab="book"]').click(); pg.wait_for_timeout(300)
            assert pg.locator('#w-book [data-spec-later]').inner_text().strip() == 'Специализация — на 10 уровне' and pg.locator('#w-book [data-spec-pick]').count() == 0, 'before 10 the book header says when the spec opens'
            pg.screenshot(path=str(out / (name + '-A-book-9.png')))
            pg.locator('#bnav [data-tab="map"]').click(); pick_quest(pg, 'wolves')
            pg.locator('#q-turn').wait_for(state='visible', timeout=20000); pg.locator('.az-quest-loot-box input[type=radio]').first.check() if pg.locator('.az-quest-loot-box input[type=radio]').count() else None; pg.locator('#q-turn').click()  # LOOT-01: Classic reward choice
            pg.locator('#lvup.on').wait_for(state='visible', timeout=120000)
            assert pg.locator('#lvup .lv-n').inner_text().strip() == '10'
            win = pg.locator('#az-specpick .az-ns-in'); win.wait_for(state='visible', timeout=6000); pg.wait_for_timeout(450)
            assert not pg.locator('#lvup.on').count(), 'spec window comes after the level notice'
            assert pg.locator('#az-newskill:visible').count() == 0, 'at 10 the spec window replaces «Новое умение»'
            cards = pg.evaluate("()=>[...document.querySelectorAll('#az-specpick [data-spec-first]')].map(b=>[b.dataset.specFirst,!!b.querySelector('img.az-spec-icon')])")
            assert sorted(k for k, _ in cards) == ['arms', 'fury', 'prot'] and all(i for _, i in cards), cards
            pg.screenshot(path=str(out / (name + '-A-spec-window.png')))
            pg.locator('#az-specpick [data-spec-first="fury"]').click()
            win.wait_for(state='hidden', timeout=3000)
            # owner 2026-12-24: after 10 the player is told once about «Хардкор» (1–3 enemies instead of 1–2)
            tip = pg.locator('#az-hardcore .az-ns-in'); tip.wait_for(state='visible', timeout=3000); pg.wait_for_timeout(450)
            assert '1–2' in tip.inner_text() and '1–3' in tip.inner_text() and pg.evaluate(MODE, KEY) == [False, False]
            bx = tip.bounding_box(); assert bx['x'] >= 0 and bx['x'] + bx['width'] <= vp['width'] and bx['y'] >= 0 and bx['y'] + bx['height'] <= vp['height'], bx
            assert pg.evaluate("()=>[...document.querySelectorAll('#az-hardcore button')].map(b=>getComputedStyle(b).color)") == ['rgb(255, 209, 0)'] * 2, 'the gold of the shared button (src/styles.css, --ui-gold)'
            pg.screenshot(path=str(out / (name + '-A-hardcore-hint.png')))
            tip.locator('[data-hardcore="1"]').click(); tip.wait_for(state='hidden', timeout=3000)
            assert pg.evaluate(MODE, KEY) == [True, True], 'switched on and not shown again'
            hero = pg.evaluate(HERO, KEY)
            assert hero['autoSpec15']['chosen'] == 'fury' and hero['specs']['me'] == 'fury' and hero['hxp']['me'] >= pg.evaluate('Battle.xpAt(10)'), hero
            pg.locator('#bnav [data-tab="book"]').click(); pg.wait_for_timeout(300)  # owner 2026-12-04: the selector is in the «Умения» header
            assert pg.locator('#w-book [data-spec-switch="book"] [data-spec-pick="fury"][aria-checked="true"]').count() == 1
            assert pg.locator('#w-book [data-spec-later]').count() == 0
            pg.locator('#bnav [data-tab="hero"]').click(); pg.wait_for_timeout(300)
            assert pg.locator('#w-hero [data-spec-switch], #w-hero [data-spec-pick]').count() == 0, 'no spec block in «Герой»'
            pg.screenshot(path=str(out / (name + '-A-hero.png')), full_page=True)
            dlg = talents_free(pg)
            assert 'Свободно очков: 1' in dlg.inner_text(), dlg.inner_text()[:300]
            pg.screenshot(path=str(out / (name + '-A-talents.png')))
            pg.keyboard.press('Escape'); pg.wait_for_timeout(300)
            enter(pg); pg.wait_for_timeout(900)
            assert not pg.locator('#az-specpick:visible').count(), 'the window does not come back'
            assert not pg.locator('#az-hardcore:visible').count() and pg.evaluate(MODE, KEY) == [True, True], 'the hint does not come back, the choice is kept'
            # B) old hero 12 without a spec, old build
            h = dict(BASE, id='sp-b', specs={'me': 'arms', 'warrior': 'arms'}, autoSpec15={'version': 1, 'roll': 0.9, 'chosen': None}, armsTalents={'imprend': 3, 'tactical': 3})
            pg.evaluate(SAVE, {'k': KEY, 'h': h, 'lv': 12, 'short': False}); enter(pg)
            win.wait_for(state='visible', timeout=6000)
            hero = pg.evaluate(HERO, KEY)
            assert hero['talentsV'] == 2 and hero['armsTalents'] == {} and hero['autoSpec15']['chosen'] is None, hero
            pg.screenshot(path=str(out / (name + '-B-old-hero-window.png')))
            pg.locator('#az-specpick [data-spec-first="prot"]').click(); win.wait_for(state='hidden', timeout=3000)
            assert pg.evaluate(HERO, KEY)['specs']['me'] == 'prot'
            tip.wait_for(state='visible', timeout=3000); tip.locator('[data-hardcore="0"]').click(); tip.wait_for(state='hidden', timeout=3000)
            assert pg.evaluate(MODE, KEY) == [False, True], 'left at 1–2'
            dlg = talents_free(pg)
            assert 'Свободно очков: 3' in dlg.inner_text(), dlg.inner_text()[:300]
            pg.keyboard.press('Escape'); pg.wait_for_timeout(300)
            # C) old hero 20 with a spec, old build
            h = dict(BASE, id='sp-c', specs={'me': 'fury', 'warrior': 'fury'}, autoSpec15={'version': 1, 'roll': 0.5, 'chosen': 'fury'}, specTalents={'fury': {'cruelty': 3, 'unbridled': 3}})
            pg.evaluate(SAVE, {'k': KEY, 'h': h, 'lv': 20, 'short': False}); enter(pg); pg.wait_for_timeout(900)
            assert not pg.locator('#az-specpick:visible').count(), 'a hero with a spec gets no window'
            tip.wait_for(state='visible', timeout=3000); tip.locator('[data-hardcore="0"]').click(); tip.wait_for(state='hidden', timeout=3000)  # an old hero above 10 is told on entering the world
            hero = pg.evaluate(HERO, KEY)
            assert hero['specs']['me'] == 'fury' and hero['specTalents'] == {} and hero['talentsV'] == 2, hero
            dlg = talents_free(pg)
            assert 'Свободно очков: 11' in dlg.inner_text(), dlg.inner_text()[:300]
            pg.screenshot(path=str(out / (name + '-C-talents-reset.png')))
            assert not errors, errors
            print('ok', name)
            c.close()
        b.close()
finally:
    srv.shutdown()
