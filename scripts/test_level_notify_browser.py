"""Slice 1 step 3 sector 7 (owner 2026-12-03): «Новый уровень» and «Новое умение» notices in the combined build, Chromium,
isolated synthetic save, phone and desktop. A level-5 warrior one experience point short of level 6 turns in a finished quest:
«Новый уровень 6» shows and the owner's WoW «Level Up» sound decodes and plays (through WebAudio, sound on); after the
level notice a centred «Новое умение» lists Thunder Clap with its WoW icon; «Умения» opens the skill book, where the new
tile glows until its card is opened. STAT-01 ranks (owner 2026-12-12): a level-5 mage reaching 6 sees «Огненный шар — ранг 2»
in the same notice, and the book card of Fireball says «ранг 2». STAT-01 Э4: a level-7 warrior reaching 8 sees «Удар героя — ранг 2»
(Classic trainer rank of Heroic Strike at 8)."""
import functools, http.server, threading
from pathlib import Path
from playwright.sync_api import sync_playwright
from browser_test_page import settle
from lib_journal import pick_quest

class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory='preview'))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = 'http://127.0.0.1:%d/combined.html?testspeed=256' % srv.server_port
KEY = 'azeroth-arms-hero-v1'
out = Path('test-results/level-notify'); out.mkdir(parents=True, exist_ok=True)
hero = {'id': 'lvl-1', 'name': 'Бранн', 'race': 'dwarf', 'cls': 'warrior', 'level': 5, 'xpCurve': 2, 'hxp': {}, 'party': ['me'],
        'specs': {'me': 'arms', 'warrior': 'arms'}, 'items': {}, 'gear': {}, 'money': 0, 'q': {'threat': 3, 'wolves': 2},
        'zone': 'elwynn', 'at': 'abbey', 'intro': {'elwynn': 1}, 'onboarding': False, 'starterKit': 1, 'tav': {'st': 0, 'coll': {}}}
AUDIO = """(()=>{window.__snd={ok:0,played:0};const A=window.AudioContext||window.webkitAudioContext;if(!A)return;
  const d=A.prototype.decodeAudioData;A.prototype.decodeAudioData=function(buf,ok,fail){return d.call(this,buf,function(b){if(b&&b.duration>4&&b.duration<5)window.__snd.ok++;ok&&ok(b);},fail);};
  const s=AudioBufferSourceNode.prototype.start;AudioBufferSourceNode.prototype.start=function(){if(this.buffer&&this.buffer.duration>4&&this.buffer.duration<5)window.__snd.played++;return s.apply(this,arguments);};})()"""
try:
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required'])
        for name, vp, dpr in (('phone', {'width': 412, 'height': 915}, 2), ('desktop', {'width': 1280, 'height': 800}, 1)):
            opts = {'viewport': vp, 'device_scale_factor': dpr}
            c = b.new_context(**opts); c.add_init_script(AUDIO); c.add_init_script('Math.random=()=>0.99;'); pg = c.new_page(); errors = []  # no random road ambush on the turn-in walk (5% per walk, travel in script-06/280), as in test_quest_mechanics_browser.py
            pg.on('pageerror', lambda e: errors.append(str(e))); pg.route('https://**/*', lambda r: r.abort())
            pg.goto(URL, wait_until='load', timeout=180000)
            pg.evaluate("(d)=>{const h=d.h;h.hxp.me=Battle.xpAt(6)-1;localStorage.clear();localStorage.setItem(d.k,JSON.stringify({chars:[h],cur:h.id,sound:true,compAll:false,allQ:true}))}", {'k': KEY, 'h': hero})
            pg.reload(wait_until='load'); pg.locator('#pa-enter').click(); pg.locator('#sel-enter').click()
            pg.locator('#bnav [data-tab="book"]').click()
            assert pg.locator('#w-book [data-book-skill="thunder"].az-book-locked').count() == 1, 'Thunder Clap is locked at 5'
            pg.locator('#bnav [data-tab="map"]').click(); pick_quest(pg, 'wolves')
            pg.locator('#q-turn').wait_for(state='visible', timeout=20000); pg.locator('.az-quest-loot-box input[type=radio]').first.check() if pg.locator('.az-quest-loot-box input[type=radio]').count() else None; pg.locator('#q-turn').click()  # LOOT-01: Classic reward choice
            try:
                pg.locator('#lvup.on').wait_for(state='visible', timeout=120000)
            except Exception:
                pg.screenshot(path=str(out / (name + '-fail.png'))); raise; pg.wait_for_timeout(600)
            assert pg.locator('#lvup .lv-n').inner_text().strip() == '6'
            pg.screenshot(path=str(out / (name + '-1-level.png')))
            ns = pg.locator('#az-newskill .az-ns-in'); ns.wait_for(state='visible', timeout=6000); pg.wait_for_timeout(450)
            assert not pg.locator('#lvup.on').count(), 'skill notice comes after the level notice'
            items = pg.evaluate("()=>[...document.querySelectorAll('#az-newskill .az-ns-list li')].map(li=>[li.innerText.trim(),!!li.querySelector('.az-ns-ic img')])")
            assert items == [['Удар грома', True]], items
            snd = pg.evaluate('window.__snd'); assert snd['ok'] >= 1 and snd['played'] >= 1, ('Level Up sound decoded and played', snd)
            pg.screenshot(path=str(out / (name + '-2-new-skill.png')))
            pg.locator('[data-ns-book]').click()
            pg.locator('#az-book-dlg[open]').wait_for(state='visible', timeout=5000)
            assert settle(pg).locator('#az-newskill').is_hidden()
            tile = pg.locator('#az-book-dlg [data-book-skill="thunder"]')
            assert 'az-book-new' in tile.get_attribute('class') and 'az-book-locked' not in tile.get_attribute('class')
            assert pg.locator('#az-book-dlg .az-book-new').count() == 1, 'only the new skill glows'
            pg.wait_for_timeout(300); pg.screenshot(path=str(out / (name + '-3-book.png')))
            tile.click(); pg.locator('#az-skill-card[open]').wait_for(state='visible', timeout=5000)
            assert 'az-book-new' not in tile.get_attribute('class'), 'glow goes once the card is opened'
            assert not errors, errors
            print('ok', name, snd)
            c.close()
        mage = dict(hero, id='lvl-2', name='Тиара', race='human', cls='mage', specs={'me': 'fire', 'mage': 'fire'})
        c = b.new_context(viewport={'width': 1280, 'height': 800}); c.add_init_script('Math.random=()=>0.99;'); pg = c.new_page(); errors = []
        pg.on('pageerror', lambda e: errors.append(str(e))); pg.route('https://**/*', lambda r: r.abort())
        pg.goto(URL, wait_until='load', timeout=180000)
        pg.evaluate("(d)=>{const h=d.h;h.hxp.me=Battle.xpAt(6)-1;localStorage.clear();localStorage.setItem(d.k,JSON.stringify({chars:[h],cur:h.id,sound:false,compAll:false,allQ:true}))}", {'k': KEY, 'h': mage})
        pg.reload(wait_until='load'); pg.locator('#pa-enter').click(); pg.locator('#sel-enter').click()
        pick_quest(pg, 'wolves'); pg.locator('#q-turn').wait_for(state='visible', timeout=20000)
        pg.locator('.az-quest-loot-box input[type=radio]').first.check() if pg.locator('.az-quest-loot-box input[type=radio]').count() else None; pg.locator('#q-turn').click()
        pg.locator('#lvup.on').wait_for(state='visible', timeout=120000)
        pg.locator('#az-newskill .az-ns-in').wait_for(state='visible', timeout=6000)
        items = pg.evaluate("()=>[...document.querySelectorAll('#az-newskill .az-ns-list li')].map(li=>li.innerText.trim())")
        assert 'Огненный шар — ранг 2' in items, items
        pg.screenshot(path=str(out / 'mage-rank.png'))
        pg.locator('[data-ns-book]').click(); pg.locator('#az-book-dlg[open]').wait_for(state='visible', timeout=5000)
        pg.locator('#az-book-dlg [data-book-skill="fireball"]').click(); pg.locator('#az-skill-card[open]').wait_for(state='visible', timeout=5000)
        assert 'ранг 2' in pg.locator('#az-skill-card[open] .az-book-card-h').inner_text(), 'Fireball card shows its rank'
        assert not errors, errors
        print('ok mage rank', items)
        c.close()
        c = b.new_context(viewport={'width': 1280, 'height': 800}); c.add_init_script('Math.random=()=>0.99;'); pg = c.new_page(); errors = []
        pg.on('pageerror', lambda e: errors.append(str(e))); pg.route('https://**/*', lambda r: r.abort())
        pg.goto(URL, wait_until='load', timeout=180000)
        pg.evaluate("(d)=>{const h=d.h;h.hxp.me=Battle.xpAt(8)-1;localStorage.clear();localStorage.setItem(d.k,JSON.stringify({chars:[h],cur:h.id,sound:false,compAll:false,allQ:true}))}", {'k': KEY, 'h': dict(hero, id='lvl-3', level=7)})
        pg.reload(wait_until='load'); pg.locator('#pa-enter').click(); pg.locator('#sel-enter').click()
        pick_quest(pg, 'wolves'); pg.locator('#q-turn').wait_for(state='visible', timeout=20000)
        pg.locator('.az-quest-loot-box input[type=radio]').first.check() if pg.locator('.az-quest-loot-box input[type=radio]').count() else None; pg.locator('#q-turn').click()
        pg.locator('#lvup.on').wait_for(state='visible', timeout=120000)
        pg.locator('#az-newskill .az-ns-in').wait_for(state='visible', timeout=6000)
        items = pg.evaluate("()=>[...document.querySelectorAll('#az-newskill .az-ns-list li')].map(li=>li.innerText.trim())")
        assert 'Удар героя — ранг 2' in items, items
        pg.screenshot(path=str(out / 'warrior-rank.png'))
        assert not errors, errors
        print('ok warrior rank', items)
        c.close()
        b.close()
finally:
    srv.shutdown()
