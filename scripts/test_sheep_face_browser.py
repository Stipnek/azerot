"""A figure turned into a sheep (owner 2026-12-30: «когда маг овцует врага, карточка переворачивается, как у друида, в овцу и иконка овцы вместо врага»), script-06/155.
Combined build, phone, isolated synthetic save, a mage and a tank against two gnolls: the mage's own Polymorph turns the face of the enemy into a sheep and flips it, the card of
the enemy shows a sheep too, a blow breaks it and the face comes back; the same for a hero a creature has turned. Frames: test-results/sheep-face."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from browser_test_page import game_clock, play_for, serve, settle, shown
from lib_journal import pick_quest

srv = serve(); URL = 'http://127.0.0.1:%d/combined.html?testentry=1&testspeed=1&testwalk=8' % srv.server_port; KEY = 'azeroth-arms-hero-v1'
OUT = Path('test-results/sheep-face'); OUT.mkdir(parents=True, exist_ok=True)
SEED = "(d)=>{const h=d.h;h.hxp.me=Battle.xpAt(h.level);Object.keys(h.tav.coll).forEach(k=>h.hxp[k]=Battle.xpAt(h.level));localStorage.clear();localStorage.setItem(d.k,JSON.stringify({chars:[h],cur:h.id,hardcoreTold:true,sound:false,compAll:false,allQ:false}))}"
# Two enemies who live long. __turns: every flip of a face with the name of the picture that came («» is the face of an enemy).
HOOK = """()=>{const make=Battle.createBattle;Battle.createBattle=function(a){const s=make.call(this,Object.assign({},a,{seed:7}));if(a.preview||a.encounter==='test')return s;window.__st=s;s.enemies.splice(2);s.enemies.forEach(e=>{e.maxHp=e.hp=99999;e.atk=1;e.eskills=[]});return s};
 window.__turns=[];const play=Element.prototype.animate;Element.prototype.animate=function(k){if(k[0]&&k[0].transform==='scaleX(0)')__turns.push([this.closest('.tok').dataset.id,(this.querySelector('img')||{}).alt]);return play.apply(this,arguments)};
 window.__face=id=>document.querySelector('#t-'+id+' .tc :is(.az-crw,.az-class-face) img').alt;window.__sheep=()=>__st.enemies.find(e=>e.effects.some(f=>f.poly))}"""
HERO = {'id': 'sheep-1', 'name': 'Проверка', 'race': 'human', 'cls': 'mage', 'level': 20, 'xpCurve': 2, 'hxp': {}, 'party': ['me', 'g2'], 'specs': {'me': 'fire'}, 'items': {}, 'gear': {}, 'money': 0, 'q': {'hogger': 1}, 'zone': 'elwynn', 'at': 'fedge',
        'intro': {'elwynn': 1}, 'onboarding': False, 'starterKit': 1, 'starterMeals': 1, 'tav': {'st': 0, 'coll': {'g2': {'cls': 'warrior', 'n': 'Торбин', 'sp': 'prot', 'br': 0, 'r': 0, 'k': 1, 'race': 'human', 't': 1}}}}

with sync_playwright() as p:
    b = p.chromium.launch(); errors = []; pg = game_clock(b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2).new_page())
    pg.on('pageerror', lambda e: errors.append(str(e))); pg.route('https://**/*', lambda r: r.abort()); pg.goto(URL, wait_until='load', timeout=180000)
    pg.evaluate(SEED, {'h': HERO, 'k': KEY}); pg.goto(URL, wait_until='load'); pg.locator('#pa-enter').click(); pg.locator('#sel-enter').click(); pg.locator('#bnav').wait_for(state='visible'); pg.evaluate(HOOK)
    pick_quest(pg, 'hogger'); pg.locator('#q-fight').click()
    play_for(pg, "()=>window.__st&&__sheep()&&__face(__sheep().id)==='Овца'"); foe = pg.evaluate('()=>__sheep().id'); other = pg.evaluate('(id)=>__st.enemies.find(e=>e.id!==id).id', foe)
    assert pg.evaluate('()=>__turns') == [[foe, 'Овца']] and pg.evaluate('(id)=>__face(id)', other) == '', pg.evaluate('()=>__turns')
    pg.locator('#t-%s .tc' % foe).click(); shown(pg.locator('#card')); settle(pg); assert pg.locator('#card .az-card-emo img').get_attribute('alt') == 'Овца' and 'овца: не действует, пока не ударят' in pg.locator('#card').inner_text(); pg.screenshot(path=str(OUT / 'card.png')); pg.locator('#cardx').click()
    pg.locator('#pause').click(); settle(pg); pg.screenshot(path=str(OUT / 'sheep.png')); pg.locator('#pause').click()
    # the spell ends: the face of the enemy comes back with the same turn; and the mage may turn him again
    pg.evaluate('(id)=>{const e=__st.enemies.find(x=>x.id===id);e.effects=e.effects.filter(f=>!f.poly)}', foe); play_for(pg, "(id)=>__turns.some(t=>t[0]===id&&t[1]==='')", foe)
    # a hero turned by a creature, then himself again
    pg.evaluate("()=>{const h=__st.heroes[1];h.effects.push({kind:'stun',brk:true,pacify:true,sec:6,src:__st.enemies[0].id,name:'Превращение',icon:'x'})}"); tank = pg.evaluate('()=>__st.heroes[1].id')
    play_for(pg, "(id)=>__face(id)==='Овца'", tank); pg.locator('#pause').click(); settle(pg); pg.screenshot(path=str(OUT / 'hero.png')); pg.locator('#pause').click()
    play_for(pg, "(id)=>__face(id)!=='Овца'", tank); assert [t[1] for t in pg.evaluate('()=>__turns') if t[0] == tank] == ['Овца', 'Воин'], pg.evaluate('()=>__turns')
    assert not errors, errors
    b.close(); print('PASS: a sheep instead of the face, there and back')
srv.shutdown()
