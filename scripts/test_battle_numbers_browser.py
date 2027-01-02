"""Slice 1 step 3 sector 4 (В34–В36): floating numbers and spell effects in the combined build, Chromium, isolated synthetic save.
Polygon «Танк» fight at level 20 (Protection warrior, Holy priest, Fire mage, Affliction warlock): numbers over the target are white for damage,
yellow for crits, green for heals (over full health too) and red for damage taken by own heroes; every action plays its canvas effect (src/core/spell-fx.js)
(physical for auto-attacks, fire, shadow, holy…); parries never float «щит 0»; the stage does not jump on a pet's turn (bar height and padding stay fixed). Presentation only — combat rules are in the Node tests."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from browser_test_page import game_clock, play_for, serve, shown

srv = serve()
URL = 'http://127.0.0.1:%d/combined.html?testspeed=16' % srv.server_port  # battle at test speed (script-06/230)
KEY = 'azeroth-arms-hero-v1'
out = Path('test-results/battle-numbers'); out.mkdir(parents=True, exist_ok=True)
coll = {'g1': {'cls': 'priest', 'n': 'Тиранда', 'sp': 'holy', 'br': 2, 'r': 2, 'k': 1, 'race': 'nightelf', 't': 1},
        'g2': {'cls': 'mage', 'n': 'Джайна', 'sp': 'fire', 'br': 2, 'r': 2, 'k': 1, 'race': 'human', 't': 2},
        'g3': {'cls': 'warlock', 'n': 'Нокс', 'sp': 'affliction', 'br': 2, 'r': 2, 'k': 1, 'race': 'human', 't': 3}}
hero = {'id': 'num-1', 'name': 'Числа', 'race': 'dwarf', 'cls': 'warrior', 'level': 20, 'xpCurve': 2, 'hxp': {}, 'party': ['me', 'g1', 'g2', 'g3'],
        'specs': {'me': 'prot', 'warrior': 'prot', 'g1': 'holy', 'g2': 'fire', 'g3': 'affliction'}, 'items': {}, 'gear': {}, 'money': 0, 'q': {},
        'zone': 'elwynn', 'at': 'goldshire', 'intro': {'elwynn': 1}, 'onboarding': False, 'starterKit': 1, 'tav': {'st': 0, 'coll': coll}}
WATCH = """()=>{window.__fx={n:[],s:[],pad:new Set(),bar:new Set(),pet:0};setInterval(()=>{const b=document.getElementById('skillbar');if(!b||!b.offsetHeight)return;
  window.__fx.pad.add(b.parentElement.style.getPropertyValue('--pad'));window.__fx.bar.add(b.offsetHeight);if(/Бес/.test((b.querySelector('.wico')||{}).title||''))window.__fx.pet++;},25);new MutationObserver(ms=>ms.forEach(m=>m.addedNodes.forEach(e=>{if(!e.classList)return;
  if(e.classList.contains('ffct')&&!e.classList.contains('az-proc'))window.__fx.n.push({c:e.className,t:e.textContent,col:getComputedStyle(e).color});}))).observe(document.getElementById('fx'),{childList:true});
  const o=document.getElementById('fx-over');new MutationObserver(()=>window.__fx.s.push((o.dataset.play||'').split(' ')[0])).observe(o,{attributes:true,attributeFilter:['data-play']});}"""
try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        for name, vp in (('phone', {'width': 412, 'height': 915}), ('desktop', {'width': 1280, 'height': 800})):
            pg = game_clock(b.new_context(viewport=vp).new_page()); errors = []
            pg.on('pageerror', lambda e: errors.append(str(e))); pg.route('https://**/*', lambda r: r.abort())
            pg.goto(URL, wait_until='load', timeout=180000)
            pg.evaluate("(d)=>{const h=d.h;for(const k of h.party)h.hxp[k]=Battle.xpAt(h.level);localStorage.clear();localStorage.setItem(d.k,JSON.stringify({chars:[h],cur:h.id,hardcoreTold:true,sound:false,compAll:false}))}", {'k': KEY, 'h': hero})
            pg.reload(wait_until='load'); pg.locator('#pa-enter').click(); pg.locator('#sel-enter').click()
            pg.locator('#bnav [data-tab="map"]').click(); pg.locator('[data-poly]').first.click(); shown(pg.locator('#poly-go'))
            pg.locator('[data-pmode="tank"]').click(); pg.evaluate(WATCH)
            # 20x health: the fight does not end before a crit is seen; +25% crit of the main hero: only his numbers are on the screen (owner 2026-12-25)
            pg.evaluate('()=>{const make=Battle.createBattle;Battle.createBattle=function(a){const st=make.call(this,Object.assign({seed:7},a));st.heroes.forEach(u=>{u.hp*=20;u.maxHp*=20;if(u.isMain)u.crit+=.25});return st}}')
            pg.locator('#poly-go').click()
            pg.locator('[data-speed="2"]').click()
            play_for(pg, """()=>{const f=window.__fx,k=new Set(f.s);
              return f.n.some(n=>/ crit/.test(n.c)&&!/heal|hurt/.test(n.c))&&f.n.some(n=>/heal/.test(n.c))&&f.n.some(n=>/hurt/.test(n.c))&&
                k.has('swing')&&k.size>=6}""")
            # owner 2027-01-02: «хил кидает обновление… цифр нету»: a hero with full health sees the healing too, the whole number, as in Classic
            pg.evaluate("()=>{const o=Battle.step;window.__over=0;Battle.step=function(s){const u=s.heroes.find(h=>h.isMain);if(u&&u.hp>0&&u.effects.some(f=>f.kind==='hot'))u.hp=u.maxHp;const r=o.apply(this,arguments);r.forEach(e=>{if(u&&e.t==='heal'&&e.hot&&e.tgt===u.id&&!e.amt&&e.over>0&&!__over++)__fx.seen=__fx.n.length});return r}}")
            play_for(pg, "()=>__over>8&&__fx.n.slice(__fx.seen).some(n=>/heal/.test(n.c)&&/tick/.test(n.c)&&!/mate/.test(n.c))")
            fx = pg.evaluate('()=>({n:__fx.n,s:__fx.s,pad:[...__fx.pad],bar:[...__fx.bar],pet:__fx.pet})')
            assert fx['pet'] == 0, 'the bar stays with the main hero while the imp acts (live battle)'
            # owner 2026-12-02 (sector 4 video): the screen jumped on the imp's turn — the stage padding and the bar height never change mid-fight
            assert len(fx['pad']) == 1 and len(fx['bar']) == 1, ('battle layout jumps', fx['pad'], fx['bar']); pg.screenshot(path=str(out / (name + '.png')))
            for n in fx['n']:
                c = n['c'].split()
                # Э4б: оглушения подряд убывают (MaNGOS DRTYPE_ALL); не легло — «Иммунитет» белым, как слова WoW. Цвета 1.12 (владелец 2026-12-23): умение жёлтое, крит — цвета удара, только крупнее
                want = 'rgb(255, 32, 32)' if 'hurt' in c else 'rgb(32, 255, 32)' if 'heal' in c else 'rgb(255, 255, 0)' if 'skill' in c else 'rgb(255, 255, 255)'
                assert n['col'] == want, ('number colour', n, want)
                assert n['t'] != 'щит 0', ('parry floats «щит 0»', n)
            # owner 2026-12-04: a line of the fight never repeats the long skill description (it lives in the book); Charge used to show it
            l2 = pg.evaluate("()=>[...document.querySelectorAll('#log p')].slice(8).map(p=>p.textContent)"); texts = pg.evaluate('()=>Object.values(Battle.SKILLS).map(s=>s.text).filter(t=>t&&t.length>30)')
            assert l2, 'log lines seen'
            assert not [t for t in l2 if any(x in t for x in texts)], ('skill description in the log', [t for t in l2 if any(x in t for x in texts)][:2])
            assert not errors, errors
            print('ok', name, len(fx['n']), 'numbers,', len(fx['s']), 'effects:', sorted(set(fx['s'])))
        b.close()
finally:
    srv.shutdown()
print('Battle numbers passed: white hits, yellow skills, bigger crits, green heal, red damage taken, effects play.')
