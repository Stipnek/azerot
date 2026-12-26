"""Slice 1 step 3 sector 5 (В37–В38): hero card in battle, combined build, Chromium, isolated synthetic save.
Polygon «Танк» fight at level 20 (Protection warrior, Holy priest, Fire mage, Affliction warlock with the imp), phone and desktop:
tapping a hero opens the card — class badge, name, «Класс · Спек · N ур.», HP and resource bars that match the unit, active effects
with WoW icons (no emoji), and «Умения». The card pauses the fight; «Умения» opens that hero's skill book over the card (no «Таланты» tab
in battle) and the fight stays paused until the card is closed, then it goes on. A companion's card opens the companion's book;
the pet's card has no «Умения»; an enemy gets the same card with its target and no book. Presentation only — combat rules are in the Node tests."""
import functools, http.server, threading
from pathlib import Path
from playwright.sync_api import sync_playwright

class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory='preview'))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = 'http://127.0.0.1:%d/combined.html?testspeed=4' % srv.server_port
KEY = 'azeroth-arms-hero-v1'
out = Path('test-results/hero-card'); out.mkdir(parents=True, exist_ok=True)
coll = {'g1': {'cls': 'priest', 'n': 'Тиранда', 'sp': 'holy', 'br': 2, 'r': 2, 'k': 1, 'race': 'nightelf', 't': 1},
        'g2': {'cls': 'mage', 'n': 'Джайна', 'sp': 'fire', 'br': 2, 'r': 2, 'k': 1, 'race': 'human', 't': 2},
        'g3': {'cls': 'warlock', 'n': 'Нокс', 'sp': 'affliction', 'br': 2, 'r': 2, 'k': 1, 'race': 'human', 't': 3}}
hero = {'id': 'card-1', 'name': 'Бранн', 'race': 'dwarf', 'cls': 'warrior', 'level': 20, 'xpCurve': 2, 'hxp': {}, 'party': ['me', 'g1', 'g2', 'g3'],
        'specs': {'me': 'prot', 'warrior': 'prot', 'g1': 'holy', 'g2': 'fire', 'g3': 'affliction'}, 'items': {}, 'gear': {}, 'money': 0, 'q': {},
        'zone': 'elwynn', 'at': 'goldshire', 'intro': {'elwynn': 1}, 'onboarding': False, 'starterKit': 1, 'tav': {'st': 0, 'coll': coll}}
LOG = "()=>document.getElementById('log').textContent"
CARD = """()=>{const c=document.getElementById('card');if(c.hidden)return null;const bar=s=>{const b=c.querySelector('.az-card-bar.'+s);return b?[+b.getAttribute('aria-valuenow'),+b.getAttribute('aria-valuemax')]:null};
  return {hero:c.classList.contains('az-hero-card'),name:(c.querySelector('h3')||{}).textContent,sub:(c.querySelector('.sb')||{}).textContent,badge:!!c.querySelector('.az-card-h .az-badge'),
  hp:bar('hp'),rage:bar('rage'),mana:bar('mana'),eff:[...c.querySelectorAll('.az-card-eff li')].map(li=>({n:li.querySelector('b').textContent,img:!!li.querySelector('.az-card-ei img'),emo:!!li.querySelector('.az-card-emo')})),
  book:(c.querySelector('[data-book]')||{dataset:{}}).dataset.book||null,pause:document.getElementById('pause').textContent}}"""


def still(pg, ms=1600):
    pg.wait_for_timeout(700)  # a turn already being animated when the card opened finishes first (as with the older card)
    a = pg.evaluate(LOG); pg.wait_for_timeout(ms); return a == pg.evaluate(LOG)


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
            # 20x health: the party fell within seconds of the page, and an enemy with nobody left to hit has no target on its card
            pg.evaluate("()=>{const f=Battle.createBattle;Battle.createBattle=function(a){const s=f.call(this,Object.assign({seed:7},a));s.heroes.forEach(u=>{u.hp*=20;u.maxHp*=20});return s}}")
            pg.locator('[data-pmode="tank"]').click(); pg.locator('#poly-go').click(); pg.locator('[data-speed="4"]').click()
            # badges are over the main hero and his target only (owner 2026-12-25); three of them: a spell effect as well as the stance and the shout
            pg.wait_for_function("()=>document.querySelectorAll('#tokens .tok.hero').length>=5&&document.querySelector('#t-h0 .bfs').children.length>=3", timeout=60000)
            # owner 2026-12-05: effect badges over the figures are WoW icons, as on the card
            bf = pg.evaluate("()=>[...document.querySelectorAll('#tokens .tok.hero .bfs .bf')].filter(x=>!/^\\+/.test(x.textContent)).map(x=>!!x.querySelector('.az-skill-icon img'))")
            assert bf and all(bf), ('effect badge without a WoW icon', bf)
            pg.locator('#tokens .tok.hero:not(.pet) .tc[aria-label="Бранн"]').click()
            c = pg.evaluate(CARD)
            assert c and c['hero'] and c['badge'] and c['name'].startswith('Бранн') and c['sub'] == 'Воин · Защита · 20 ур.', c
            assert c['hp'] and c['hp'][1] > 0 and 0 <= c['hp'][0] <= c['hp'][1] and c['rage'] and c['rage'][1] == 100 and c['mana'] is None, c
            names = [e['n'] for e in c['eff']]
            assert 'Оборонительная стойка' in names and 'Боевой крик' in names, names
            assert all(e['img'] and not e['emo'] for e in c['eff']), ('effect without a WoW icon', c['eff'])
            assert c['book'] == 'me' and c['pause'] == 'Продолжить', c
            assert still(pg), 'the fight goes on under the card'
            pg.screenshot(path=str(out / (name + '-card.png')))
            pg.locator('#card [data-book]').click()
            dlg = pg.locator('#az-book-dlg'); dlg.wait_for(state='visible')
            assert pg.evaluate("()=>document.querySelector('#az-book-dlg [data-book-of]').dataset.bookOf") == 'me'
            assert pg.locator('#az-book-dlg [data-book-tab="talents"]').count() == 0, 'talent tab in battle'
            assert pg.locator('#az-book-dlg .az-book-tile').count() > 5
            assert still(pg), 'the fight goes on under the book'
            pg.screenshot(path=str(out / (name + '-book.png')))
            pg.locator('#az-book-dlg [data-book-close]').click()
            assert not pg.evaluate("()=>document.getElementById('az-book-dlg').open") and pg.evaluate(CARD) is not None
            assert still(pg, 900), 'closing the book resumed the fight with the card still open'
            pg.locator('#cardx').click()
            pg.wait_for_function("(a)=>document.getElementById('log').textContent!==a", arg=pg.evaluate(LOG), timeout=15000)
            assert pg.evaluate("()=>document.getElementById('pause').textContent") == 'Пауза'
            # a companion's card opens the companion's book
            pg.locator('#tokens .tok.hero:not(.pet)[style*="--c-priest"] .tc').click()
            c = pg.evaluate(CARD)
            assert c['sub'] == 'Жрец · Свет · 20 ур.' and c['mana'] and c['rage'] is None and c['book'] == 'g1', c
            assert all(e['img'] for e in c['eff']), c['eff']
            pg.locator('#card [data-book]').click(); dlg.wait_for(state='visible')
            assert pg.evaluate("()=>document.querySelector('#az-book-dlg [data-book-of]').dataset.bookOf") == 'g1'
            pg.locator('#az-book-dlg [data-book-close]').click(); pg.locator('#cardx').click()
            # the pet's card: no book
            pg.evaluate("()=>document.querySelector('#tokens .tok.pet .tc').click()")  # on desktop the imp sits under the battle log (known, work map «Потом»)
            c = pg.evaluate(CARD)
            assert c['hero'] and c['book'] is None and c['sub'].startswith('Питомец'), c
            # owner 2026-12-05: a tap outside the card closes it and resumes the fight; a tap on another figure swaps the card
            sb = pg.locator('#scene').bounding_box(); pg.mouse.click(sb['x'] + 6, sb['y'] + 6)
            assert pg.evaluate(CARD) is None and pg.evaluate("()=>document.getElementById('pause').textContent") == 'Пауза', 'tap outside did not close the card'
            pg.locator('#tokens .tok.hero:not(.pet) .tc[aria-label="Бранн"]').click(); assert pg.evaluate(CARD)['name'].startswith('Бранн')
            # owner 2026-12-03: the enemy gets the same card — level, HP bar (∞ for the polygon dummy), effects with WoW icons, target, no book
            # the enemy may have no effect at this moment (2026-12-05: flaky). An open card holds the fight, so swapping cards never adds one:
            # without an effect, close the card, let the next turn play, then reopen it
            for _ in range(40):
                pg.evaluate("()=>document.querySelector('#tokens .tok.foe .tc').click()")  # the open hero card may cover the enemy on the phone; the card swaps, not closes
                c = pg.evaluate(CARD)
                if c and c['eff']: break
                log = pg.evaluate(LOG); pg.locator('#cardx').click()
                pg.wait_for_function("(a)=>document.getElementById('log').textContent!==a", arg=log, timeout=15000)
            assert c['hero'] and c['book'] is None and c['sub'].startswith('20 ур.') and c['rage'] is None, c
            assert pg.evaluate("()=>document.querySelector('#card .az-card-bar.hp span').textContent") == '∞'
            assert pg.evaluate("()=>/^Цель: /.test(document.querySelector('#card .az-card-tgt').textContent)")
            assert c['eff'] and all(e['img'] and not e['emo'] for e in c['eff']), ('enemy effect without a WoW icon', c['eff'])
            assert still(pg), 'the fight goes on under the enemy card'
            pg.locator('#cardx').click()
            assert not errors, errors
            print('ok', name, names)
        b.close()
finally:
    srv.shutdown()
print('Hero card passed: WoW effect badges over figures, tap outside closes, badge, class · spec · level, HP/resource bars, WoW effect icons, book over the card, pause held until the card closes.')
