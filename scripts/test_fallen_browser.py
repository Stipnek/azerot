"""The fallen in a real fight (src/core/weapon-blows.js, deathLook in script-06/150), Chromium, isolated synthetic save. Who falls by a weapon lies in pieces of
its own weapon, below the living, who falls by magic burns to ashes, shatters, sinks into the dark or turns into sparks; the fight does not wait; who is raised comes together into the whole circle again.
x4 and «reduced motion» keep the grey circle on its side, and the fight goes the same way with the pieces and without."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from browser_test_page import game_clock, later, play_for, serve, shown

srv = serve()
URL = 'http://127.0.0.1:%d/combined.html?ambush=0&testentry=1' % srv.server_port
KEY = 'azeroth-arms-hero-v1'
out = Path('test-results/fallen'); out.mkdir(parents=True, exist_ok=True)
hero = {'id': 'fallen-1', 'name': 'Удар', 'race': 'human', 'cls': 'warrior', 'level': 25, 'xpCurve': 2, 'hxp': {}, 'party': ['me', 'warrior', 'priest', 'rogue', 'hunter'], 'specs': {'me': 'arms', 'warrior': 'prot'},
        'talentsV': 2, 'items': {'159': 12, '5194': 1}, 'gear': {'mainhand': 5194}, 'money': 900, 'q': {}, 'zone': 'westfall', 'at': 'sentinel', 'explored': {'sentinel': 1}, 'intro': {'elwynn': 1, 'westfall': 1},
        'starterKit': 1, 'starterMeals': 1, 'onboarding': False, 'tav': {'st': 1, 'coll': {}}}
# the enemies are weak, ours live long; the rogue of ours falls in the sixth second of the fight and a soulstone raises it later
MAKE = """()=>{const make=Battle.createBattle,run=Battle.newRun;Battle.newRun=function(){const r=run.apply(this,arguments);r.rooms=['stock_hall'];return r};
  Battle.createBattle=function(a){if(a.encounter==='test'||a.preview)return make.call(this,a);const st=make.call(this,Object.assign({},a,{seed:7}));window.__st=st;
    st.heroes.forEach(u=>{u.hp*=30;u.maxHp*=30});st.enemies.forEach((u,i)=>{u.hp=Math.round(u.maxHp*(.3+.5*i))});return st};
  const w=window.__w={hits:[],fell:0,up:0,looks:{},over:[]},step=Battle.step;Battle.step=function(st){if(st!==window.__st)return step.apply(this,arguments);const r=st.heroes.find(h=>h.cls==='rogue');w.rogue=r.id;
    if(!w.fell&&st.sec>6&&r.hp>0){r.hp=1;r.dodgeBase=-9;r.parryBase=-9;st.enemies.forEach(e=>{e.threat=e.threat||{};e.threat[r.id]=1e6})}
    if(w.fell&&!w.up&&r.hp<=0&&st.sec>w.fell+4)r.soulstone={hp:r.maxHp,mana:0,src:r.id};
    const e=step.apply(this,arguments);if(w.fell&&!w.up&&e.some(x=>x.t==='revive'))w.up=st.sec;e.forEach(x=>{if(x.t==='dmg')w.hits.push([x.src,x.tgt,Math.round(x.amt),!!x.crit].join())});
    if(!w.fell&&r.hp<=0)w.fell=st.sec;return e};
  new MutationObserver(l=>l.forEach(m=>m.addedNodes.forEach(n=>{if(n.className==='remains'){const k=n.closest('.tok').id.slice(2);(w.looks[k]=w.looks[k]||[]).push(n.dataset.look)}}))).observe(document.getElementById('tokens'),{childList:true,subtree:true})}"""
SEEN = """(id)=>{const t=document.getElementById('t-'+id),c=t.querySelector('.tc'),r=c.querySelector('.remains');let ink=0;if(r){const d=r.getContext('2d').getImageData(0,0,r.width,r.height).data;for(let i=3;i<d.length;i+=4)if(d[i]>100)ink++}
  return {dead:t.classList.contains('dead'),remains:!!r,broken:c.classList.contains('broken'),ink:r?ink/(r.width*r.height):0,face:getComputedStyle(c.firstElementChild).visibility,z:getComputedStyle(t).zIndex,turn:getComputedStyle(c).transform}}"""


def start(b, speed, motion='no-preference', who=None):
    pg = game_clock(b.new_context(viewport={'width': 412, 'height': 915}, reduced_motion=motion).new_page()); pg.errors = []
    pg.on('pageerror', lambda e: pg.errors.append(str(e))); pg.route('https://**/*', lambda r: r.abort()); pg.goto(URL, wait_until='load', timeout=180000)
    pg.evaluate("(d)=>{const h=d.h;for(const k of h.party)h.hxp[k]=Battle.xpAt(h.level);localStorage.clear();localStorage.setItem(d.k,JSON.stringify({chars:[h],cur:h.id,hardcoreTold:true,sound:false,compAll:true,allQ:true}))}", {'k': KEY, 'h': dict(hero, **(who or {}))})
    pg.reload(wait_until='load'); pg.locator('#pa-enter').click(); pg.locator('#sel-enter').click()
    pg.locator('#bnav [data-tab="map"]').click(); pg.locator('#dm-map-entry').click(); shown(pg.locator('#dm-lobby [data-dm-start]')); pg.evaluate(MAKE)
    pg.locator('#dm-lobby [data-dm-start]').click(); play_for(pg, "()=>!document.getElementById('battle').hidden&&!!window.__st", seconds=120); pg.locator('[data-speed="%d"]' % speed).click()
    return pg


try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        pg = start(b, 1); play_for(pg, "()=>__w.fell&&document.getElementById('t-'+__w.rogue).classList.contains('dead')"); rogue = pg.evaluate('()=>__w.rogue'); later(pg, 700)
        lies = pg.evaluate(SEEN, rogue); pg.screenshot(path=str(out / 'fallen.png'))
        assert lies['dead'] and lies['remains'] and lies['face'] == 'hidden' and lies['z'] == '-1' and lies['turn'] == 'none' and .02 < lies['ink'] < .2, ('the fallen lies in pieces below the living', lies)
        play_for(pg, "()=>__w.up&&!document.getElementById('t-'+__w.rogue).classList.contains('dead')"); later(pg, 700); up = pg.evaluate(SEEN, rogue); pg.screenshot(path=str(out / 'raised.png'))
        assert not up['dead'] and not up['remains'] and not up['broken'] and up['face'] == 'visible' and up['turn'] == 'none', ('the raised one is whole again', up)
        play_for(pg, "()=>__st.enemies.filter(e=>e.hp<=0&&__w.looks[e.id]).length>=2"); w = pg.evaluate('()=>__w'); looks = [x for l in w['looks'].values() for x in l]
        assert any(not x.startswith('spell') for x in looks), ('a weapon leaves its own pieces', w['looks']); hits = w['hits']
        pg.locator('#pause').click(); assert not pg.errors, pg.errors; print('ok x1:', looks)
        # who is killed by magic goes the way of its school: a fire mage leaves ashes, by the blow or by the burning
        pg3 = start(b, 1, who={'cls': 'mage', 'specs': {'me': 'fire', 'warrior': 'prot'}, 'gear': {}}); play_for(pg3, "()=>Object.values(__w.looks).flat().some(x=>x.startsWith('fire'))"); later(pg3, 700)
        burnt = pg3.evaluate("()=>Object.keys(__w.looks).find(k=>__w.looks[k].some(x=>x.startsWith('fire')))"); ash = pg3.evaluate(SEEN, burnt); pg3.screenshot(path=str(out / 'ashes.png'))
        assert ash['dead'] and ash['remains'] and ash['face'] == 'hidden' and .01 < ash['ink'] < .2 and not pg3.errors, ('ashes are left of the burnt', ash, pg3.errors); print('ok magic:', pg3.evaluate('()=>__w.looks')); pg3.context.close()
        for speed, motion in ((4, 'no-preference'), (1, 'reduce')):
            pg2 = start(b, speed, motion); play_for(pg2, "()=>__w.fell&&document.getElementById('t-'+__w.rogue).classList.contains('dead')"); calm = pg2.evaluate(SEEN, rogue)
            assert not calm['remains'] and calm['turn'] != 'none' and calm['face'] == 'visible', ('the grey circle lies on its side', speed, motion, calm)
            play_for(pg2, '()=>__w.hits.length>=%d' % min(len(hits), 40)); w2 = pg2.evaluate('()=>__w.hits'); k = min(len(hits), len(w2)); assert k >= 20 and hits[:k] == w2[:k], 'the pieces do not change the fight'
            assert not w2 or not pg2.evaluate('()=>Object.keys(__w.looks).length'), 'no pieces'; assert not pg2.errors, pg2.errors; print('ok calm: x%d, %s' % (speed, motion), k, 'hits the same')
        b.close()
finally:
    srv.shutdown()
print('The fallen passed: pieces by weapon lie below the living, the raised one is whole again; x4 and reduced motion keep the grey circle.')
