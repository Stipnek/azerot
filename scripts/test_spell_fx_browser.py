"""Owner 2026-12-23 (PLAN item 7): spell effects on a canvas in the real battle of the combined build, Chromium, isolated synthetic saves.
Three parties of five (all nine classes) against packs of five Classic enemies, level 40, phone and desktop: abilities play their recipe (#fx-over data-play:
recipe, who, targets), the canvases really draw and are clean once nothing plays, the health bar drops together with the number and not before the
missile lands, Consecration stays on the ground after the paladin has stepped back, no old flying icons or rings, whoever is held keeps his sign. Reduced motion: no
effects, numbers stay. The five-a-side fight reports the cost of a frame (headless, no GPU: a number to compare, not a phone)."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from browser_test_page import game_clock, later, play_for, serve, shown

srv = serve()
URL = 'http://127.0.0.1:%d/combined.html?testentry=1' % srv.server_port; KEY = 'azeroth-arms-hero-v1'
out = Path('test-results/spell-fx'); out.mkdir(parents=True, exist_ok=True)
PARTY = {'m': [('mage', 'frost', 'Джайна', 'human')],
         'a': [('paladin', 'prot', 'Утер', 'human'), ('warrior', 'fury', 'Вариан', 'human'), ('mage', 'fire', 'Джайна', 'human'), ('priest', 'holy', 'Тиранда', 'nelf'), ('hunter', 'mm', 'Аллерия', 'nelf')],
         'c': [('warrior', 'arms', 'Вариан', 'human'), ('paladin', 'holy', 'Утер', 'human'), ('paladin', 'prot', 'Туралион', 'human'), ('priest', 'holy', 'Тиранда', 'nelf'), ('paladin', 'ret', 'Тирион', 'human')],
         'b': [('druid', 'bear', 'Малфурион', 'nelf'), ('rogue', 'combat', 'Тень', 'human'), ('warlock', 'destro', 'Нокс', 'human'), ('priest', 'shadow', 'Анна', 'human'), ('mage', 'frost', 'Кадгар', 'human')]}
WATCH = """()=>{window.__w={plays:[],cost:[],drawn:0,ground:0,early:[],late:[],bar:{},numbers:0,old:0};const w=__w,over=document.getElementById('fx-over'),under=document.getElementById('fx-under');
  new MutationObserver(()=>{const p=over.dataset.play;if(!p)return;w.plays.push(p);const [key,,to]=p.split(' ');if(!/^(fireball|frostbolt|shadowbolt|pfireball|wrath|multishot|arcshot|foe:20811|foe:9081)$/.test(key))return;to.split(',').forEach(id=>{const i=document.querySelector('#t-'+id+' .hp i'),a=w.bar[id];if(!i)return;setTimeout(()=>{w.early.push([key,a,i.style.transform])},120);setTimeout(()=>{w.late.push([key,a,i.style.transform])},900)})}).observe(over,{attributes:true,attributeFilter:['data-play']});
  new MutationObserver(ms=>ms.forEach(m=>m.addedNodes.forEach(e=>{if(!e.classList)return;if(e.classList.contains('ffct'))w.numbers++;if(e.matches('.proj,.ring,.az-sfx,.az-slash'))w.old++}))).observe(document.getElementById('fx'),{childList:true});
  const raf=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>raf(t=>{const a=performance.now();f(t);if(f.name==='fxFrame')w.cost.push(performance.now()-a)});
  const lit=c=>{const s=document.createElement('canvas');s.width=40;s.height=80;const g=s.getContext('2d',{willReadFrequently:true});g.drawImage(c,0,0,40,80);const d=g.getImageData(0,0,40,80).data;let n=0;for(let i=3;i<d.length;i+=4)if(d[i]>8)n++;return n};window.__lit=()=>[lit(under),lit(over)];
  setInterval(()=>document.querySelectorAll('.tok').forEach(t=>{const i=t.querySelector('.hp i');if(i)w.bar[t.dataset.id]=i.style.transform}),15);
  setInterval(()=>{if(lit(over)>2)w.drawn++;},200)}"""
# a real pack of five Classic enemies instead of the dummy: the polygon's start with another encounter; 20x health, so that the fight does not end before what the test waits for
PACK = """([key,count])=>{const make=Battle.createBattle,E=Battle.ENCOUNTERS[key],five=Object.assign({},E,{enemies:E.enemies.concat(E.enemies,E.enemies).slice(0,count)});Battle.ENCOUNTERS[key]=five;
  Battle.createBattle=o=>{const st=make.call(Battle,Object.assign({seed:7},o,{encounter:key,test:undefined}));st.heroes.concat(st.enemies).forEach(u=>{u.hp*=20;u.maxHp*=20});return st}}"""
def fight(pg, party, pack, level=40, count=5):
    s = PARTY[party]; coll = {'g%d' % i: {'cls': c, 'n': n, 'sp': sp, 'br': 2, 'r': 2, 'k': 1, 'race': r, 't': i} for i, (c, sp, n, r) in enumerate(s) if i}
    specs = {'me': s[0][1], s[0][0]: s[0][1], **{'g%d' % i: s[i][1] for i in range(1, len(s))}}
    hero = {'id': 'fx-1', 'name': s[0][2], 'race': s[0][3], 'cls': s[0][0], 'level': level, 'xpCurve': 2, 'hxp': {}, 'party': ['me', 'g1', 'g2', 'g3', 'g4'][:len(s)], 'specs': specs,
            'items': {}, 'gear': {}, 'money': 0, 'q': {}, 'zone': 'elwynn', 'at': 'goldshire', 'intro': {'elwynn': 1}, 'onboarding': False, 'starterKit': 1, 'tav': {'st': 0, 'coll': coll}}
    pg.goto(URL, wait_until='load', timeout=180000)
    pg.evaluate("(d)=>{const h=d.h;for(const k of h.party)h.hxp[k]=Battle.xpAt(h.level);localStorage.clear();localStorage.setItem(d.k,JSON.stringify({chars:[h],cur:h.id,hardcoreTold:true,sound:false,compAll:false}))}", {'k': KEY, 'h': hero})
    pg.reload(wait_until='load'); pg.locator('#pa-enter').click(); pg.locator('#sel-enter').click()
    pg.locator('#bnav [data-tab="map"]').click(); pg.locator('[data-poly]').first.click(); shown(pg.locator('#poly-go'))
    pg.locator('[data-pmode="tank"]').click()
    if pack: pg.evaluate(PACK, [pack, count])
    pg.evaluate(WATCH); pg.locator('#poly-go').click()
def page(b, vp, motion='no-preference'):
    pg = game_clock(b.new_context(viewport=vp, reduced_motion=motion).new_page()); pg.errors = []
    pg.on('pageerror', lambda e: pg.errors.append(str(e))); pg.route('https://**/*', lambda r: r.abort()); return pg
PHONE, DESK = {'width': 412, 'height': 915}, {'width': 1280, 'height': 800}
try:
    with sync_playwright() as p:
        b = p.chromium.launch(); kinds = set()
        for party, pack, vp, speed, secs in (('a', 'rr_morganth', PHONE, 1, 60), ('b', 'wt_grim', PHONE, 1, 60), ('a', 'dm_green', DESK, 4, 15)):
            pg = page(b, vp); fight(pg, party, pack); pg.locator('[data-speed="%d"]' % speed).click(); name = party + ('-phone' if vp is PHONE else '-desktop')
            for i in range(secs):
                later(pg, 1000)
                if i % 3 == 2: pg.screenshot(path=str(out / ('%s-%02d.png' % (name, i))))
                if not pg.locator('#result').is_hidden(): break
            w = pg.evaluate('()=>__w'); keys = {x.split(' ')[0] for x in w['plays']}; kinds |= keys; cost = sorted(w['cost'])
            assert not pg.errors, pg.errors; assert w['old'] == 0, 'old flying icons, rings or flashes'
            assert w['drawn'] > 5 and w['numbers'] > 10, ('canvas draws, numbers stay', w['drawn'], w['numbers'])
            print('ok', name, 'x%d' % speed, len(w['plays']), 'plays of', len(keys), 'recipes; frames', len(cost), 'JS per frame, ms: median %.1f, p95 %.1f, max %.1f' % (cost[len(cost) // 2], cost[int(len(cost) * .95)], cost[-1]))
            print('  ', ' '.join(sorted(keys))); pg.context.close()
        # a mage alone (with a party the others hit the target in the same moment): the health bar waits for the missile; one enemy, because against five the mage casts Blizzard and hardly any Frostbolt
        pg = page(b, PHONE); fight(pg, 'm', 'rr_morganth', count=1); pg.locator('[data-speed="1"]').click()
        play_for(pg, "()=>__w.late.filter(x=>x[0]==='frostbolt').length>=4||!document.getElementById('result').hidden"); w = pg.evaluate('()=>__w')
        early, late = ([x for x in w[k] if x[0] == 'frostbolt'] for k in ('early', 'late')); still, fell = sum(a == c for _, a, c in early), sum(a != c for _, a, c in late)
        assert len(late) >= 3 and still >= 0.75 * len(early) and fell >= 0.5 * len(late), ('the bar waits for the missile', early, late); print('ok missiles', len(early), 'bar still at 0.12 s', still, 'moved by 0.9 s', fell); pg.context.close()
        pg = page(b, PHONE); fight(pg, 'c', 'rr_morganth'); pg.locator('[data-speed="4"]').click()
        play_for(pg, "()=>/^pconsecrate/.test(document.getElementById('fx-over').dataset.play||'')"); pg.locator('[data-speed="1"]').click()
        for j in range(8): pg.screenshot(path=str(out / ('consecrate-%d.png' % j))); later(pg, 150)
        play_for(pg, "()=>__lit()[0]>20&&!document.getElementById('t-'+__w.plays.find(x=>/^pconsecrate/.test(x)).split(' ')[1]).getAnimations().length")
        # the aura of each paladin flashes on the floor as in Classic and comes again every 4 s; the page turns it, not the canvas
        aura = pg.evaluate("()=>[...document.querySelectorAll('.floor-aura')].map(x=>[x.parentElement.id,x.dataset.aura,x.clientWidth>20&&x.clientHeight>8,x.firstChild.getAnimations().map(a=>a.effect.getTiming().duration)])")
        assert aura and len({a[0] for a in aura}) == len(aura) and all(a[2] and a[3] == [4000] for a in aura), ('one aura under each paladin', aura); print('ok auras', *(a[1] for a in aura))
        assert not pg.errors, pg.errors; print('ok consecration burns on after the paladin is back'); pg.context.close()
        # the whole party held for 10 s (Smite Stomp, 6432; owner 2026-12-31: «все стоят, а как будто зависло»): the signs burn as long as the stun, not 1.6 s
        pg = page(b, PHONE); fight(pg, 'a', 'rr_morganth'); pg.locator('[data-speed="1"]').click()
        pg.evaluate("()=>{const step=Battle.step;Battle.step=st=>{if(!st.held){st.held=1;st.heroes.concat(st.enemies).forEach(u=>u.effects.push({kind:'stun',sec:60,name:'Топот',icon:'🔨'}))}return step(st)}}"); later(pg, 5000)
        dark = 0
        for j in range(20): later(pg, 250); dark += pg.evaluate('()=>__lit()[1]') <= 2
        assert dark == 0 and not pg.errors, ('stars over the held', dark, pg.errors); print('ok the held keep their sign'); pg.context.close()
        pg = page(b, PHONE, 'reduce'); fight(pg, 'c', 'rr_morganth'); pg.locator('[data-speed="4"]').click(); later(pg, 6000); w = pg.evaluate('()=>({w:__w,lit:__lit()})'); assert not pg.locator('.floor-aura').count(), 'no aura with reduced motion'
        assert w['lit'] == [0, 0] and not w['w']['cost'] and w['w']['numbers'] > 3 and not pg.errors, ('reduced motion: numbers only', w['lit'], w['w']['numbers'], pg.errors); print('ok reduced motion')
        b.close()
finally:
    srv.shutdown()
