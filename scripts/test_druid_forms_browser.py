"""Druid forms on the battle figure (owner 2026-12-23: frames first): the icon of the form replaces the class icon — Bear Form, Cat Form,
Moonkin Form; the cat opens translucent (Prowl) and strikes from behind like the rogue; leaving the form to heal shows the class icon again."""
import functools, http.server, json, threading
from pathlib import Path
from playwright.sync_api import sync_playwright

class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=str(Path(__file__).resolve().parents[1] / 'preview')))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = 'http://127.0.0.1:%d/combined.html?testspeed=4' % srv.server_port
KEY = 'azeroth-arms-hero-v1'
out = Path('test-results/druid-forms'); out.mkdir(parents=True, exist_ok=True)
coll = {'g1': {'cls': 'warrior', 'n': 'Вариан', 'sp': 'prot', 'br': 2, 'r': 2, 'k': 1, 'race': 'human', 't': 1},
        'g2': {'cls': 'priest', 'n': 'Тиранда', 'sp': 'holy', 'br': 2, 'r': 2, 'k': 1, 'race': 'nelf', 't': 2}}
def hero(spec, level, party):
    return {'id': 'df-1', 'name': 'Малфурион', 'race': 'nelf', 'cls': 'druid', 'level': level, 'xpCurve': 2, 'hxp': {}, 'party': party,
            'specs': {'me': spec, 'druid': spec, 'g1': 'prot', 'g2': 'holy'}, 'items': {}, 'gear': {}, 'money': 0, 'q': {}, 'zone': 'elwynn',
            'at': 'goldshire', 'intro': {'elwynn': 1}, 'onboarding': False, 'starterKit': 1, 'tav': {'st': 0, 'coll': coll}}
ME = '.tok.hero:has(.crown)'
# every 20 ms: the face of the figure, stealth, the place behind the enemy, the resource bars that show
WATCH = """()=>{const make=Battle.createBattle;Battle.createBattle=function(a){return make.call(this,Object.assign({seed:7},a))};/* the same fight every run */window.__df=[];window.__sl=0;window.__hit=()=>{const r=document.querySelector('.tok.hero:has(.crown)');return !!r&&!!r.dataset.behind&&(document.getElementById('fx-over').dataset.play||'').split(' ')[1]===r.dataset.id};window.__struck=0;new MutationObserver(()=>{if(__hit()&&!__struck++)window.__at=__df.length+1}).observe(document.getElementById('fx-over'),{attributes:true,attributeFilter:['data-play']});/* every action: at x16 the next one replaces it within a frame */setInterval(()=>{const r=document.querySelector('.tok.hero:has(.crown)');if(!r)return;
  if(__hit())__sl++;const i=r.querySelector('.tc .az-class-face img');
  __df.push({alt:i&&i.alt,hid:r.classList.contains('stealthed'),foe:r.dataset.behind||null,bars:[...r.querySelectorAll('.bars .mp')].filter(e=>e.getClientRects().length).map(e=>e.classList.contains('rage')?'rage':e.classList.contains('energy')?'energy':'mana').join()})},20)}"""
def fight(pg, h, mode, count):
    pg.goto(URL, wait_until='load', timeout=180000)
    pg.evaluate("(d)=>{const h=d.h;for(const k of h.party)h.hxp[k]=Battle.xpAt(h.level);h.talentsV=2;h.specTalents={[h.specs.me]:{...Battle.specTalents.rules('druid',h.specs.me).line(h.level)}};localStorage.clear();localStorage.setItem(d.k,JSON.stringify({chars:[h],cur:h.id,hardcoreTold:true,sound:false,compAll:false}))}", {'k': KEY, 'h': h})
    pg.reload(wait_until='load'); pg.locator('#pa-enter').click(); pg.locator('#sel-enter').click()
    pg.locator('#bnav [data-tab="map"]').click(); pg.locator('[data-poly]').first.click(); pg.locator('#poly-go').wait_for(timeout=20000)
    pg.locator('[data-pmode="%s"]' % mode).click()
    if count: pg.locator('[data-pcount="%d"]' % count).click()
    pg.evaluate(WATCH); pg.locator('#poly-go').click(); pg.locator(ME).wait_for(timeout=20000)
CASES = (('bear', 20, ['me', 'g1', 'g2'], 'Облик медведя', 'mana,rage'), ('direbear', 40, ['me', 'g2'], 'Облик лютого медведя', 'mana,rage'),
         ('cat', 20, ['me', 'g1', 'g2'], 'Облик кошки', 'mana,energy'), ('moonkin', 40, ['me', 'g1', 'g2'], 'Облик лунного совуха', 'mana'))
try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        for name, level, party, alt, bars in CASES:
            c = b.new_context(viewport={'width': 412, 'height': 915}, device_scale_factor=2); pg = c.new_page(); errors = []
            pg.on('pageerror', lambda e: errors.append(str(e))); pg.route('https://**/*', lambda r: r.abort())
            struck = None
            fight(pg, hero({'direbear': 'bear', 'moonkin': 'balance'}.get(name, name), level, party), 'tank', 0)
            pg.wait_for_timeout(500); pg.screenshot(path=str(out / (name + '-start.png')))
            if name == 'cat':
                pg.wait_for_function('()=>document.querySelector(".tok[data-behind]")', timeout=60000); pg.wait_for_timeout(150); pg.screenshot(path=str(out / 'cat-walk.png'))
                pg.wait_for_function('()=>__struck>0', timeout=30000, polling=30); struck = pg.evaluate('()=>__at'); pg.screenshot(path=str(out / 'cat-strike.png'))
                pg.wait_for_function('()=>!document.querySelector(".tok[data-behind]")', timeout=60000); pg.wait_for_timeout(600)
            else: pg.wait_for_timeout(4000); pg.screenshot(path=str(out / (name + '-fight.png')))
            r = pg.evaluate('()=>({df:__df,sl:__struck})'); df = r['df'][:struck]  # the cat: up to the strike — later in the fight she may leave the form to heal
            assert all(x['alt'] == alt for x in df), (name, {x['alt'] for x in df}); assert df[-1]['bars'] == bars, df[-1]
            if name == 'cat': assert df[5]['hid'] and not df[-1]['hid'] and any(x['foe'] for x in df) and r['sl'] > 0, 'Prowl, behind the enemy, slash'
            else: assert not any(x['hid'] or x['foe'] for x in df), name
            assert not errors, errors; print('ok', name); c.close()
        b.close()
finally:
    srv.shutdown()
print('Druid forms passed: the form is the face of the figure, the cat prowls and strikes from behind, the resource bars follow the form.')
