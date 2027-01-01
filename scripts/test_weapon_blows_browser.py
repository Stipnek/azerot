"""Weapon blows, block, dodge and parry in a real fight (src/core/weapon-blows.js, script-06/150), Chromium, isolated synthetic save.
Five of ours against five: every kind of scene is seen and the circles really move and come home; a blow is drawn by its weapon; the main hero strikes a crit
with the weapon of light, the others never do. x4 has no scenes, «reduced motion» has no effects at all, and the fight itself goes the same way with them and without."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from browser_test_page import game_clock, later, play_for, serve, shown

srv = serve()
URL = 'http://127.0.0.1:%d/combined.html?ambush=0&testentry=1' % srv.server_port
KEY = 'azeroth-arms-hero-v1'
out = Path('test-results/weapon-blows'); out.mkdir(parents=True, exist_ok=True)
hero = {'id': 'blow-1', 'name': 'Удар', 'race': 'human', 'cls': 'warrior', 'level': 25, 'xpCurve': 2, 'hxp': {}, 'party': ['me', 'warrior', 'priest', 'rogue', 'hunter'], 'specs': {'me': 'arms', 'warrior': 'prot'},
        'talentsV': 2, 'items': {'159': 12, '5194': 1}, 'gear': {'mainhand': 5194}, 'money': 900, 'q': {}, 'zone': 'westfall', 'at': 'sentinel', 'explored': {'sentinel': 1}, 'intro': {'elwynn': 1, 'westfall': 1},
        'starterKit': 1, 'starterMeals': 1, 'onboarding': False, 'tav': {'st': 1, 'coll': {}}}
# long-lived fighters; more crits of ours and a chance to dodge, parry and block for everybody, so that every scene comes in a few seconds
MAKE = """()=>{const make=Battle.createBattle;const run=Battle.newRun;Battle.newRun=function(){const r=run.apply(this,arguments);r.rooms=['stock_hall'];return r};
  Battle.createBattle=function(a){if(a.encounter==='test'||a.preview)return make.call(this,a);/* the counts of the character window */const st=make.call(this,Object.assign({},a,{seed:7}));window.__st=st;
  st.heroes.concat(st.enemies).forEach(u=>{u.hp*=30;u.maxHp*=30});st.heroes.forEach(u=>{if(u.isMain)u.crit+=.3;u.dodgeBase=(u.dodgeBase||0)+.2;u.parryBase=(u.parryBase||0)+.2});return st};
  const w=window.__w={seen:[],moved:0,hits:[]},step=Battle.step;Battle.step=function(st){const e=step.apply(this,arguments);if(st===window.__st)e.forEach(x=>{if(x.t==='dmg')w.hits.push([x.src,x.tgt,Math.round(x.amt),!!x.crit,!!x.parry].join())});return e};
  const o=document.getElementById('fx-over');new MutationObserver(()=>{const [type,arm,src,tgt,own]=o.dataset.blow.split(' ');w.seen.push({type,arm,src,tgt,own,me:!!__st.heroes.find(h=>h.id===src&&h.isMain)});
    const c=document.querySelector('#t-'+tgt+' .tc');if(c&&c.getAnimations().some(a=>a.effect.getKeyframes().some(k=>k.translate&&k.translate!=='0px')))w.moved++}).observe(o,{attributes:true,attributeFilter:['data-blow']})}"""


def start(b, speed, motion='no-preference'):
    pg = game_clock(b.new_context(viewport={'width': 412, 'height': 915}, reduced_motion=motion).new_page()); pg.errors = []
    pg.on('pageerror', lambda e: pg.errors.append(str(e))); pg.route('https://**/*', lambda r: r.abort()); pg.goto(URL, wait_until='load', timeout=180000)
    pg.evaluate("(d)=>{const h=d.h;for(const k of h.party)h.hxp[k]=Battle.xpAt(h.level);localStorage.clear();localStorage.setItem(d.k,JSON.stringify({chars:[h],cur:h.id,hardcoreTold:true,sound:false,compAll:true,allQ:true}))}", {'k': KEY, 'h': hero})
    pg.reload(wait_until='load'); pg.locator('#pa-enter').click(); pg.locator('#sel-enter').click()
    pg.locator('#bnav [data-tab="map"]').click(); pg.locator('#dm-map-entry').click(); shown(pg.locator('#dm-lobby [data-dm-start]')); pg.evaluate(MAKE)
    pg.locator('#dm-lobby [data-dm-start]').click(); play_for(pg, "()=>!document.getElementById('battle').hidden&&!!window.__st", seconds=120); pg.locator('[data-speed="%d"]' % speed).click()
    return pg


try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        pg = start(b, 1)
        play_for(pg, "()=>['blow','light','block','dodge','parry'].every(t=>__w.seen.some(s=>s.type===t))")
        pg.screenshot(path=str(out / 'fight.png')); w = pg.evaluate('()=>__w'); hits = w['hits']
        blows = [s for s in w['seen'] if s['type'] in ('blow', 'light')]
        assert all(s['me'] and s['own'] == 'own' for s in w['seen'] if s['type'] == 'light'), 'the weapon of light is only for the main hero'
        assert not [s for s in w['seen'] if s['type'] in ('block', 'parry', 'dodge') and s['arm'] == 'undefined'], w['seen']
        assert len({s['arm'] for s in blows}) >= 3, ('weapons differ', {s['arm'] for s in blows})
        assert w['moved'] >= len(w['seen']) * .8, ('the circles move', w['moved'], len(w['seen']))
        pg.locator('#pause').click(); later(pg, 1500)
        assert pg.evaluate("()=>[...document.querySelectorAll('.tok:not(.dead) .tc')].every(c=>{const s=getComputedStyle(c);return !c.getAnimations().length&&['none','0px'].includes(s.translate)&&['none','0deg'].includes(s.rotate)})"), 'everybody is home after the scenes'
        assert not pg.errors, pg.errors; print('ok x1:', len(w['seen']), 'scenes,', sorted({s['arm'] for s in blows}))
        for speed, motion in ((4, 'no-preference'), (1, 'reduce')):
            pg2 = start(b, speed, motion); play_for(pg2, '(n)=>__w.hits.length>=Math.min(n,40)'.replace('(n)', '()').replace('n,40', '%d,40' % len(hits))); w2 = pg2.evaluate('()=>__w')
            assert not w2['seen'], ('no scenes at', speed, motion, w2['seen'][:3]); k = min(len(hits), len(w2['hits'])); assert k >= 20 and hits[:k] == w2['hits'][:k], 'the scenes do not change the fight'
            assert not pg2.errors, pg2.errors; print('ok no scenes: x%d, %s' % (speed, motion), k, 'hits the same')
        b.close()
finally:
    srv.shutdown()
print('Weapon blows passed: blow, crit of light, block, dodge and parry are seen and come home; x4 and reduced motion have none.')
