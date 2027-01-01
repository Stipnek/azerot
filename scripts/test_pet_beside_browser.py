"""Owner 2026-12-30: in a battle a pet hangs on its target — stands at the side of the enemy, no token lies on another, no pet stands over the icons of the effects; when the enemy dies it goes
to the next one. No pet covers a hero, also while the warrior strikes. The imp stays by its master (Classic: it casts from afar). Synthetic save."""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright
from browser_test_page import game_clock, later, play_for, serve, shown

srv = serve()
URL = 'http://127.0.0.1:%d/combined.html?testentry=1' % srv.server_port
out = Path('test-results/pet-beside'); out.mkdir(parents=True, exist_ok=True)
coll = {'g1': {'cls': 'warrior', 'n': 'Вариан', 'sp': 'prot', 'br': 2, 'r': 2, 'k': 1, 'race': 'human', 't': 1},
        'g2': {'cls': 'hunter', 'n': 'Рексар', 'sp': 'bm', 'br': 2, 'r': 2, 'k': 1, 'race': 'dwarf', 't': 2},
        'g3': {'cls': 'warlock', 'n': 'Вилфред', 'sp': 'demo', 'br': 2, 'r': 2, 'k': 1, 'race': 'gnome', 't': 3}}
hero = {'id': 'pb-1', 'name': 'Стрелок', 'race': 'dwarf', 'cls': 'hunter', 'level': 30, 'xpCurve': 2, 'hxp': {}, 'party': ['me', 'g1', 'g2', 'g3'],
        'specs': {'me': 'mm', 'hunter': 'mm', 'g1': 'prot', 'g2': 'bm', 'g3': 'demo'}, 'items': {}, 'gear': {}, 'money': 0, 'q': {}, 'zone': 'elwynn',
        'at': 'goldshire', 'intro': {'elwynn': 1}, 'onboarding': False, 'starterKit': 1, 'tav': {'st': 0, 'coll': coll}}
# owner 2026-12-30: one tank and four hunters with pets — four pets on one enemy
pack = {'g%d' % i: {'cls': 'hunter', 'n': 'Охотник %d' % i, 'sp': 'bm', 'br': 2, 'r': 2, 'k': 1, 'race': 'dwarf', 't': i} for i in (2, 3, 4)}
four = dict(hero, party=['me', 'g1', 'g2', 'g3', 'g4'], specs={'me': 'mm', 'hunter': 'mm', 'g1': 'prot', 'g2': 'bm', 'g3': 'bm', 'g4': 'bm'}, tav={'st': 0, 'coll': dict(pack, g1=coll['g1'])})
# «А 5 хантов?» (the owner, the same day): no tank, five pets
five = dict(four, specs=dict(four['specs'], g1='bm'), tav={'st': 0, 'coll': dict(pack, g1={'cls': 'hunter', 'n': 'Охотник 1', 'sp': 'bm', 'br': 2, 'r': 2, 'k': 1, 'race': 'dwarf', 't': 1})})
# «А 4 ханта и рога?»: the rogue goes behind the enemy, the pets leave the place
rogue = dict(four, specs=dict(four['specs'], g1='combat'), tav={'st': 0, 'coll': dict(pack, g1={'cls': 'rogue', 'n': 'Валира', 'sp': 'combat', 'br': 2, 'r': 2, 'k': 1, 'race': 'human', 't': 1})})
# the circles that stand still: no lunge, no step, no dodge or shudder from a blow (src/core/weapon-blows.js: 0.5 s, then home); the overlap of every pet beside an enemy with every living token
LOOK = """()=>{const live=[...document.querySelectorAll('.tok:not(.dead):not([hidden])')].filter(e=>e.querySelector('.tc')&&e.offsetWidth),c=e=>{const b=e.querySelector('.tc').getBoundingClientRect();return[b.left+b.width/2,b.top+b.height/2,b.width/2]};
 const still=e=>![e,e.querySelector('.tc')].some(x=>x.getAnimations().some(a=>a.playState==='running'));const pets=live.filter(e=>e.dataset.beside&&still(e));
 return{n:live.filter(e=>e.dataset.beside).length,w:innerWidth,bad:pets.flatMap(p=>live.filter(e=>e!==p&&still(e)).map(e=>{const a=c(p),b=c(e);return[p.id,e.id,Math.hypot(a[0]-b[0],a[1]-b[1])-a[2]-b[2]]})).filter(x=>x[2]<-3),
 hidden:pets.flatMap(p=>live.filter(e=>__st.heroes.some(h=>'t-'+h.id===e.id)).map(e=>{const a=c(p),b=c(e);return[p.id,e.id,Math.hypot(a[0]-b[0],a[1]-b[1])-a[2]-b[2]]})).filter(x=>x[2]<-3),
 above:pets.filter(p=>{const f=document.getElementById('t-'+p.dataset.beside);return f&&still(f)&&c(p)[1]<c(f)[1]-c(f)[2]}).map(p=>p.id),
 off:pets.map(p=>c(p)).filter(a=>a[0]-a[2]<-1||a[0]+a[2]>innerWidth+1),far:pets.map(p=>{const f=document.getElementById('t-'+p.dataset.beside);if(!f||!still(f))return 0;const a=c(p),b=c(f);return Math.hypot(a[0]-b[0],a[1]-b[1])-a[2]-b[2]}).filter(x=>x>80)}}"""
try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        for name, vp, motion in (('phone-rogue', {'width': 412, 'height': 915}, 'no-preference'), ('desktop-rogue', {'width': 1280, 'height': 800}, 'no-preference'), ('phone-rogue-three', {'width': 412, 'height': 915}, 'no-preference'), ('phone-five', {'width': 412, 'height': 915}, 'no-preference'), ('desktop-five', {'width': 1280, 'height': 800}, 'no-preference'), ('phone-five-three', {'width': 412, 'height': 915}, 'no-preference'), ('phone', {'width': 412, 'height': 915}, 'no-preference'), ('phone-four', {'width': 412, 'height': 915}, 'no-preference'), ('desktop-four', {'width': 1280, 'height': 800}, 'no-preference'), ('phone-four-three', {'width': 412, 'height': 915}, 'no-preference'), ('phone-three', {'width': 412, 'height': 915}, 'no-preference'), ('desktop-three', {'width': 1280, 'height': 800}, 'no-preference'), ('desktop', {'width': 1280, 'height': 800}, 'no-preference'), ('calm', {'width': 412, 'height': 915}, 'reduce')):
            if sys.argv[1:] and name not in sys.argv[1:]: continue # some scenes by name: several runs side by side
            c = b.new_context(viewport=vp, reduced_motion=motion, device_scale_factor=2); pg = game_clock(c.new_page()); errors = []
            pg.on('pageerror', lambda e: errors.append(str(e))); pg.route('https://**/*', lambda r: r.abort())
            pg.goto(URL, wait_until='load', timeout=180000)
            pg.evaluate("(h)=>{for(const k of h.party)h.hxp[k]=Battle.xpAt(h.level);localStorage.clear();localStorage.setItem('azeroth-arms-hero-v1',JSON.stringify({chars:[h],cur:h.id,hardcoreTold:true,sound:false,compAll:false}))}", rogue if 'rogue' in name else five if 'five' in name else four if 'four' in name else hero)
            pg.reload(wait_until='load'); pg.locator('#pa-enter').click(); pg.locator('#sel-enter').click()
            pg.locator('#bnav [data-tab="map"]').click(); pg.locator('[data-poly]').first.click(); shown(pg.locator('#poly-go'))
            pg.locator('[data-pmode="%s"]' % ('dps' if 'three' in name else 'tank')).click()
            if 'three' in name: pg.locator('[data-pcount="3"]').click()
            pg.evaluate("()=>{const make=Battle.createBattle;Battle.createBattle=function(a){const st=make.call(this,Object.assign({seed:7},a));window.__st=st;return st}}")
            pg.locator('#poly-go').click(); play_for(pg, '()=>document.querySelector(".tok[data-beside]")')
            most, looks = 0, 0
            # «Танк впереди должен быть» (the owner, 2026-12-30): on a phone the tank is nearer to the enemies than everybody, on a wide screen too
            ahead = pg.evaluate("()=>{const at=h=>{const e=document.getElementById('t-'+h.id);return innerWidth<innerHeight?-parseFloat(e.style.top):parseFloat(e.style.left)},t=__st.heroes.find(h=>h.role==='tank');return !t||__st.heroes.every(h=>h===t||at(h)<at(t)-1)}")
            assert ahead, (name, 'the tank is not in front')
            for i in range(24):
                later(pg, 250); r = pg.evaluate(LOOK); most = max(most, r['n']); looks += 1
                assert not r['hidden'], (name, 'a pet covers a hero, also in the lunge', r)
                assert not r['above'], (name, 'over the effect icons', r)
                assert not r['bad'], (name, 'a pet lies on another token', r); assert not r['off'], (name, 'off the screen', r); assert not r['far'], (name, 'not at the side of its enemy', r)
                if i == 12: pg.screenshot(path=str(out / (name + '.png')))
            pets = pg.evaluate("()=>__st.pets.map(p=>[p.id,p.spec,(document.getElementById('t-'+p.id)||{dataset:{}}).dataset.beside||null])")
            assert most >= (5 if 'five' in name else 4 if 'four' in name or 'rogue' in name else 2) and all(x[2] is None for x in pets if x[1] == 'imp'), (name, most, pets)
            assert not errors, errors; print('ok', name, 'pets beside', most, pets, 'enemies', pg.evaluate('()=>__st.enemies.length')); c.close()
        b.close()
finally:
    srv.shutdown()
print('Pet beside browser test passed')
