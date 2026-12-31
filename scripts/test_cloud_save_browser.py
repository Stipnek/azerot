"""The cloud save in the player's own secret Gist (owner 2026-12-27), two devices on the built game (preview/combined.html). GitHub is a fake in this file: no real key, no network.
Checks: no key, no request; the first device makes a SECRET Gist; the second one takes it; a change goes there and back by itself; both changed: the question, nothing is lost;
a public Gist is refused; a wrong key and no network change nothing; the key is in no save, copy or request body. Not covered: the real GitHub, Safari, physical phones."""
import json
from pathlib import Path
from playwright.sync_api import Error, sync_playwright
from browser_test_page import game_clock, later, serve, settle, until

srv = serve()
URL = 'http://127.0.0.1:%d/combined.html?testentry=1' % srv.server_port
KEY, STATE, TOKEN, FILE = 'azeroth-arms-hero-v1', 'azeroth-cloud-save', 'test-key-' + 'x' * 30, 'azerot-save.json'
OUT = Path('test-results/cloud-save'); OUT.mkdir(parents=True, exist_ok=True)

def save_text(money, name='Копия'):
    return json.dumps({'chars': [{'id': 'bk-1', 'name': name, 'race': 'human', 'cls': 'warrior', 'level': 3, 'xpCurve': 2, 'hxp': {'me': 900}, 'party': ['me'], 'specs': {'me': 'arms'}, 'items': {}, 'gear': {}, 'money': money, 'q': {},
        'zone': 'elwynn', 'at': 'goldshire', 'intro': {'elwynn': 1}, 'onboarding': False, 'starterKit': 1, 'tav': {'st': 0, 'coll': {}}}], 'cur': 'bk-1', 'hardcoreTold': True, 'sound': False, 'compAll': False}, ensure_ascii=False)

class GitHub:
    def __init__(self): self.gists, self.rev, self.log, self.down, self.bodies = {}, 0, [], False, []
    def money(self): return json.loads(json.loads(self.gists['g1']['files'][FILE]['content'])['data'])['chars'][0]['money']
    def put(self, i, body):
        g = self.gists.setdefault(i, {'id': i, 'public': body.get('public', True), 'files': {}}); self.rev += 1
        g['files'].update({k: dict(v, truncated=False) for k, v in body['files'].items()}); g['history'] = [{'version': 'r%d' % self.rev}]; g['updated_at'] = '2026-12-27T10:00:00Z'; return g
    def __call__(self, route):
        q = route.request; cors = {'access-control-allow-origin': '*', 'access-control-allow-headers': '*, authorization, content-type', 'access-control-allow-methods': 'GET, POST, PATCH'}
        if q.method == 'OPTIONS': return route.fulfill(status=204, headers=cors)
        self.log.append(q.method)
        if self.down: return route.abort()
        def out(o, status=200): route.fulfill(status=status, headers=cors, content_type='application/json', body=json.dumps(o))
        if q.headers.get('authorization') != 'Bearer ' + TOKEN: return out({}, 401)
        i = q.url.split('?')[0].split('/gists')[1].strip('/')
        if q.method == 'GET': return out([{k: v for k, v in g.items()} for g in self.gists.values()]) if not i else out(self.gists[i]) if i in self.gists else out({}, 404)
        self.bodies.append(q.post_data); body = json.loads(q.post_data)
        out(self.put(i or 'g1', body), 200 if i else 201)

class Device:
    def __init__(self, browser, hub, size, name):
        self.c = browser.new_context(viewport=size); self.pg = game_clock(self.c.new_page()); self.errors, self.name = [], name
        self.pg.set_default_timeout(15000); self.pg.on('pageerror', lambda e: self.errors.append(str(e))); self.pg.route('https://**/*', lambda r: r.abort()); self.pg.route('https://api.github.com/**', hub); self.load()
    def ready(self): self.pg.wait_for_function('!!window.Battle && document.readyState==="complete" && !!document.getElementById("az-cloud")', timeout=60000); self.answered()
    def answered(self): # the game has its answer from the cloud; a page that is loading again has none yet
        def told():
            try: return self.pg.evaluate("()=>{const s=document.getElementById('az-cloud-status');return !!s&&!s.textContent.startsWith('Сверяем')}")
            except Error: return False
        until(self.pg, told, 'the cloud has answered', 30)
    def has(self, money): # what another device sent is here: the page loaded itself again with it
        def same():
            try: return self.pg.evaluate("()=>performance.getEntriesByType('navigation')[0].type") == 'reload' and self.money() == money  # not the old page, which is about to go
            except (Error, TypeError): return False
        until(self.pg, same, 'the money of the other device: %d' % money, 30); self.ready(); assert self.money() == money, self.money()
    def load(self): self.pg.goto(URL, wait_until='domcontentloaded', timeout=60000); self.ready()
    def seed(self, text): self.pg.evaluate('([k,t])=>{addEventListener("pagehide",()=>localStorage.setItem(k,t))}', [KEY, text]); self.pg.reload(wait_until='domcontentloaded'); self.ready()
    def get(self, k): return self.pg.evaluate('k=>localStorage.getItem(k)', k)
    def state(self): return json.loads(self.get(STATE) or 'null')
    def money(self): return json.loads(self.get(KEY))['chars'][0]['money']
    def more(self):
        self.pg.locator('#pa-enter').click()
        self.pg.locator('#sel-enter').click(); self.pg.locator('#bnav [data-tab="more"]').click(); self.pg.locator('#az-cloud').scroll_into_view_if_needed(); later(self.pg, 300)
    def connect(self, token=TOKEN): self.pg.evaluate("t=>{document.getElementById('az-cloud-key').value=t;document.getElementById('az-cloud-on').click()}", token); self.answered()
    def play(self, money): # the game's own save would bring the old number back, so the hero of the page is changed by a reload
        self.pg.evaluate("([k,m])=>{const s=JSON.parse(localStorage.getItem(k));s.chars[0].money=m;const t=JSON.stringify(s);addEventListener('pagehide',()=>localStorage.setItem(k,t))}", [KEY, money]); self.pg.reload(wait_until='domcontentloaded'); self.ready()
    def sync(self): self.pg.evaluate("()=>document.getElementById('az-cloud-sync').click()"); self.answered()
    def status(self): return self.pg.evaluate("()=>document.getElementById('az-cloud-status').textContent")

try:
    with sync_playwright() as p:
        b = p.chromium.launch(); hub = GitHub()
        pc, phone = Device(b, hub, {'width': 1920, 'height': 950}, 'pc'), Device(b, hub, {'width': 390, 'height': 844}, 'phone')
        pc.seed(save_text(11)); assert hub.log == [], 'no key, no request'
        # A wrong key: refused, not kept.
        pc.connect('wrong-key-' + 'x' * 30); assert 'не принял ключ' in pc.status() and pc.state() is None, (pc.status(), pc.state())
        # The first device makes a secret Gist.
        pc.connect(); assert hub.gists['g1']['public'] is False and hub.money() == 11, hub.gists
        assert pc.pg.locator('#az-cloud-key').count() == 0 and 'В облаке' in pc.status(), pc.status()
        # An empty device takes it without a question, from «Настройки» of the first screen: no hero has to be made first.
        assert phone.pg.locator('#pa-enter').is_visible() and phone.pg.evaluate('k=>!JSON.parse(localStorage.getItem(k)||"{}").chars?.length', KEY)
        phone.pg.locator('#pa-settings-open').click(); phone.pg.locator('#pa-settings #az-cloud-key').scroll_into_view_if_needed(); later(phone.pg, 300); phone.pg.screenshot(path=str(OUT / 'entry-phone.png'))
        assert phone.pg.evaluate("()=>{const d=document.getElementById('pa-settings');return d.scrollWidth<=d.clientWidth}") and phone.pg.locator('#pa-settings #az-save-import').is_visible()
        phone.pg.locator('#pa-settings-close').click(); until(phone.pg, lambda: phone.pg.evaluate("()=>!!document.querySelector('#w-more #az-save-backup')&&!!document.querySelector('#w-more #az-settings')"), 'back in «Ещё»')
        phone.pg.locator('#pa-settings-open').click(); phone.pg.locator('#az-cloud-key').fill(TOKEN)
        with phone.pg.expect_navigation(wait_until='domcontentloaded'): phone.pg.locator('#az-cloud-on').click()
        phone.ready(); assert phone.money() == 11
        pc.pg.locator('#pa-settings-open').click(); pc.pg.locator('#pa-settings #az-cloud').scroll_into_view_if_needed(); later(pc.pg, 300); pc.pg.screenshot(path=str(OUT / 'entry-pc.png'))
        # Played on the phone, then the computer is opened: it has the phone's progress; no question.
        phone.play(22); phone.sync(); assert hub.money() == 22, hub.money()
        pc.load(); pc.has(22); assert pc.pg.locator('#az-cloud-ask').count() == 0
        n = hub.rev; pc.load(); pc.load(); assert hub.rev - n <= 1, 'opening the game does not send again and again'
        # A tab that was left open: back to it, it takes the newer save.
        phone.load(); phone.play(33); phone.sync(); assert hub.money() == 33
        with pc.pg.expect_navigation(wait_until='domcontentloaded'): pc.pg.evaluate("()=>document.dispatchEvent(new Event('visibilitychange'))")
        pc.ready(); assert pc.money() == 33
        # Both played: the question; until the answer nothing is written, whatever is kept the other one stays a copy.
        hub.down = True; pc.play(44); assert 'Нет связи' in pc.status() and pc.money() == 44; phone_rev = hub.rev
        hub.down = False; phone.play(55); phone.sync(); assert hub.money() == 55 and hub.rev > phone_rev
        pc.sync(); ask = pc.pg.locator('#az-cloud-ask'); assert ask.is_visible() and hub.money() == 55 and pc.money() == 44
        pc.pg.screenshot(path=str(OUT / 'ask-pc.png'))
        ask.locator('#az-cloud-keep').click(); until(pc.pg, lambda: hub.money() == 44 and pc.money() == 44 and ask.count() == 0)
        copies = pc.pg.evaluate("()=>Object.keys(localStorage).filter(k=>/^azeroth-backup-\\d{4}-/.test(k)).map(k=>JSON.parse(localStorage.getItem(k)))")
        assert [json.loads(c['data'])['chars'][0]['money'] for c in copies if c['why'] == 'cloud'] == [55], copies
        hub.down = True; phone.play(66); hub.down = False; phone.load()
        ask = phone.pg.locator('#az-cloud-ask'); until(phone.pg, ask.is_visible, 'the question'); settle(phone.pg); phone.pg.screenshot(path=str(OUT / 'ask-phone.png'))
        assert ask.evaluate('d=>d.scrollWidth<=d.clientWidth && d.getBoundingClientRect().right<=innerWidth')
        with phone.pg.expect_navigation(wait_until='domcontentloaded'): ask.locator('#az-cloud-take').click()
        phone.ready(); assert phone.money() == 44 and json.loads(json.loads(phone.get('azeroth-backup-undo-' + KEY))['data'])['chars'][0]['money'] == 66
        # The key is only in its own record.
        for d in (pc, phone):
            where = d.pg.evaluate('t=>Object.keys(localStorage).filter(k=>localStorage.getItem(k).includes(t))', TOKEN); assert where == [STATE], where
        assert not any(TOKEN in x for x in hub.bodies)
        # Off: the key is gone, the save stays; a public Gist is not used.
        # The gear after the first screen: the same settings on the choice and the creation of a hero, no gear in the world.
        gear = phone.pg.locator('#settings-open'); assert not gear.is_visible(); phone.pg.locator('#pa-enter').click()
        for screen in ('select', 'create'):
            if screen == 'create': phone.pg.locator('#sel-new').click()
            gear.click(); assert phone.pg.locator('#pa-settings #az-master').is_visible() and phone.pg.locator('#pa-settings #az-cloud-sync').is_visible(), screen
            phone.pg.keyboard.press('Escape'); until(phone.pg, lambda: not phone.pg.locator('#pa-settings').is_visible() and phone.pg.locator('#' + screen).is_visible())
        phone.load(); phone.more(); assert not gear.is_visible(); phone.pg.screenshot(path=str(OUT / 'on-phone.png')); phone.pg.once('dialog', lambda d: d.accept()); phone.pg.locator('#az-cloud-off').click()
        assert phone.state() is None and phone.money() == 44; phone.pg.screenshot(path=str(OUT / 'off-phone.png'))
        assert phone.pg.evaluate("()=>document.getElementById('w-more').scrollWidth<=innerWidth")
        hub.gists['g1']['public'] = True; pc.sync(); assert 'открыт для всех' in pc.status(), pc.status()
        assert not pc.errors + phone.errors, pc.errors + phone.errors
        b.close()
    print('Cloud save passed: a secret Gist, both ways between two devices, the question when both changed, wrong key, no network.')
finally:
    srv.shutdown(); srv.server_close()
