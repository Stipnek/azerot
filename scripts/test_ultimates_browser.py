"""Ultimates of the named legendary companions on the screen (owner 2026-12-30, rules: scripts/test_ultimates.cjs). Combined build, phone and
desktop, isolated synthetic save, a room of the Stockade with Uther and Hemet: the three beasts step out with their own names and pictures and stay
apart, one fallen companion stays down; the book of the legend shows the ultimate, of a common hero does not.
A dungeon takes one legend (test_dungeon_lobby.py); here several stand together as in a raid, to see them all.
Then Jaina, Tyrande and Gul'dan on a phone: the infernal lands among the enemies, the storm and the stars go under a bar.
The last one runs on the real clock with the sound on: the whole party falls, light gathers on the bodies, pillars of light, everybody stands up with a half; Redemption is heard."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from browser_test_page import game_clock, later, play_for, serve, shown

srv = serve()
URL = 'http://127.0.0.1:%d/combined.html?ambush=0&testentry=1' % srv.server_port
OUT = Path('test-results/ultimates'); OUT.mkdir(parents=True, exist_ok=True)
mate = lambda cls, sp, name, br: {'cls': cls, 'sp': sp, 'n': name, 'br': br, 'r': 4, 'k': 1, 'race': 'human', 't': 1}
HERO = {'id': 'ult-1', 'name': 'Аэлин', 'race': 'human', 'cls': 'mage', 'level': 25, 'xpCurve': 2, 'hxp': {}, 'items': {}, 'gear': {}, 'money': 0, 'q': {}, 'zone': 'westfall', 'at': 'sentinel',
        'intro': {'elwynn': 1, 'westfall': 1}, 'onboarding': False, 'starterKit': 1, 'party': ['me', 'g3', 'g1', 'rogue', 'g2'], 'specs': {'me': 'fire'},
        'tav': {'st': 0, 'coll': {'g1': mate('paladin', 'holy', 'Утер Светоносный', 4), 'g2': mate('hunter', 'mm', 'Хеминг Эрнестуэй', 4), 'g3': mate('warrior', 'prot', 'Торбин', 0)}}}
SEED = "(h)=>{h.party.forEach(k=>{h.hxp[k]=Battle.xpAt(h.level)});localStorage.clear();localStorage.setItem('azeroth-arms-hero-v1',JSON.stringify({chars:[h],cur:h.id,hardcoreTold:true,sound:false,compAll:true,allQ:true,speed:1}))}"
# one room and always the same fight (with chance, in 2 of 400 the enemies died before the rogue fell and there was nobody to raise); after five seconds the enemies turn on the rogue, who has one health left (Uther may not save him with Blessing of Protection: the scene needs a fallen one), and nobody else is in danger
WATCH = """()=>{Battle.legendLimit=()=>4;const n=Battle.newRun;Battle.newRun=function(){const r=n.apply(this,arguments);r.rooms=['stock_hall'];return r};const c=Battle.createBattle;Battle.createBattle=function(o){return c.call(this,o.preview?o:Object.assign({},o,{seed:7919}))};const w=window.__u={ev:[],st:null},o=Battle.step;
  Battle.step=function(s){if(s.test)return o.apply(this,arguments);w.st=s;const r=s.heroes.find(h=>h.cls==='rogue');s.heroes.find(h=>h.cls==='paladin').cd.bprot=99;
    if(s.sec>5&&!w.hit&&r.hp>0){r.hp=1;r.dodgeBase=0;s.enemies.forEach(e=>{e.threat=e.threat||{};e.threat[r.id]=1e6})}if(r.hp<=0)w.hit=1;
    const e=o.apply(this,arguments);e.forEach(x=>w.ev.push(x));return e}}"""
BEASTS = """()=>__u.st.pets.filter(p=>p.called).map(p=>{const t=document.getElementById('t-'+p.id),c=t&&t.querySelector('.tc'),r=c&&c.getBoundingClientRect();
  return {name:p.name,seen:!!r&&r.width>10&&r.left>=0&&r.right<=innerWidth,pic:!!c&&!!c.querySelector('img')&&c.querySelector('img').src,label:c&&c.getAttribute('aria-label')}})"""

# What reaches the speakers: [loudest sample after the gain, length of the file]
EARS = """() => { window.__ears = []; const to = new Map(), join = AudioNode.prototype.connect, play = AudioBufferSourceNode.prototype.start;
  AudioNode.prototype.connect = function (n) { if (this instanceof AudioBufferSourceNode) to.set(this, n); return join.apply(this, arguments); };
  AudioBufferSourceNode.prototype.start = function () { const g = to.get(this); let p = 0; for (const v of this.buffer.getChannelData(0)) p = Math.max(p, Math.abs(v)); window.__ears.push([p * (g && g.gain ? g.gain.value : 1), this.buffer.duration]); return play.apply(this, arguments); }; }"""

with sync_playwright() as p:
    b = p.chromium.launch()
    for name, w, h in (('phone', 390, 844), ('desktop', 1280, 800)):
        c = b.new_context(viewport={'width': w, 'height': h}); pg = game_clock(c.new_page()); errors = []; pg.set_default_timeout(30000)
        pg.on('pageerror', lambda e: errors.append(str(e))); pg.route('https://**/*', lambda r: r.abort()); pg.goto(URL, wait_until='load', timeout=180000)
        pg.evaluate(SEED, HERO); pg.reload(wait_until='load'); pg.locator('#pa-enter').click(); pg.locator('#sel-enter').click()
        pg.locator('#bnav [data-tab="party"]').click()
        for k, ult in (('g1', 'ultraise'), ('g2', 'ulthunt'), ('g3', None)):
            pg.locator('#slots [data-sel="%s"]' % k).click(); pg.locator('#pt-card [data-book="%s"]' % k).click(); tiles = pg.locator('#az-book-dlg [data-book-skill^="ult"]')
            assert tiles.evaluate_all('(n)=>n.map(x=>x.dataset.bookSkill)') == ([ult] if ult else []), k
            if ult:
                assert 'раз в 5 боёв' in tiles.inner_text() and tiles.locator('img').count(); tiles.click(); card = pg.locator('#az-skill-card'); shown(card)
                assert 'Когда применяет' in card.inner_text(); pg.screenshot(path=str(OUT / ('%s-%s.png' % (name, ult)))); card.locator('[data-book-close]').click()
            pg.locator('#az-book-dlg [data-book-close]').click()
        pg.locator('#bnav [data-tab="map"]').click(); pg.evaluate(WATCH); pg.locator('#dm-map-entry').click(); pg.locator('#dm-lobby [data-dm-start]').click()
        play_for(pg, "()=>window.__u.st&&__u.st.pets.filter(p=>p.called&&document.getElementById('t-'+p.id)).length===3"); later(pg, 600)
        beasts = pg.evaluate(BEASTS); pg.screenshot(path=str(OUT / (name + '-beasts.png')))
        assert all(x['seen'] and x['label'] == x['name'] for x in beasts) and len({x['pic'] for x in beasts}) == 3, beasts
        play_for(pg, "()=>__u.hit&&__u.st.heroes.some(h=>h.cls==='rogue'&&document.getElementById('t-'+h.id).classList.contains('dead'))"); later(pg, 3000)
        assert pg.evaluate("()=>__u.st.heroes.some(h=>h.hp<=0)&&!__u.ev.some(e=>e.t==='revive')"), 'one fallen stays down'
        assert not errors, errors; print('ok', name); c.close()
    c = b.new_context(viewport={'width': 390, 'height': 844}); pg = game_clock(c.new_page()); errors = []; pg.set_default_timeout(30000)
    pg.on('pageerror', lambda e: errors.append(str(e))); pg.route('https://**/*', lambda r: r.abort()); pg.goto(URL, wait_until='load', timeout=180000)
    pg.evaluate(SEED, dict(HERO, party=['me', 'g3', 'g1', 'g2', 'g4'], tav={'st': 0, 'coll': {'g1': mate('mage', 'frost', 'Джайна Праудмур', 4), 'g2': mate('warlock', 'destro', "Гул'дан", 4), 'g3': mate('warrior', 'prot', 'Торбин', 0), 'g4': mate('priest', 'holy', 'Тиранда Шелест Ветра', 4)}}))
    pg.reload(wait_until='load'); pg.locator('#pa-enter').click(); pg.locator('#sel-enter').click(); pg.locator('#bnav [data-tab="map"]').click()
    pg.evaluate("""()=>{Battle.legendLimit=()=>4;const n=Battle.newRun;Battle.newRun=function(){const r=n.apply(this,arguments);r.rooms=['stock_hall'];return r};const o=Battle.step,w=window.__u={st:null,bars:{}};Battle.step=function(s){if(!s.test)w.st=s;return o.apply(this,arguments)};
      setInterval(()=>document.querySelectorAll('.tok .cb.ult').forEach(c=>{if(!c.hidden)w.bars[c.textContent.replace(/[\\d,.]+ с$/,'').trim()]=1}),50)}""")
    pg.locator('#dm-map-entry').click(); pg.locator('#dm-lobby [data-dm-start]').click()
    play_for(pg, "()=>window.__u.st&&__u.st.pets.some(p=>p.called&&document.getElementById('t-'+p.id))"); later(pg, 600)
    fell = pg.evaluate(BEASTS); assert len(fell) == 1 and fell[0]['seen'] and fell[0]['pic'] and fell[0]['label'] == 'Инфернал', fell
    play_for(pg, "()=>['Инфернал','Звездопад','Ледяная буря'].every(n=>Object.keys(__u.bars).some(k=>k.includes(n)))"); pg.screenshot(path=str(OUT / 'phone-storm.png'))
    assert not errors, errors; print('ok storm, stars, infernal'); c.close()
    c = b.new_context(viewport={'width': 390, 'height': 844}); pg = game_clock(c.new_page()); errors = []; pg.set_default_timeout(30000)
    pg.on('pageerror', lambda e: errors.append(str(e))); pg.route('https://**/*', lambda r: r.abort()); pg.goto(URL, wait_until='load', timeout=180000)
    pg.evaluate(SEED, dict(HERO, party=['me', 'g1', 'priest', 'g2', 'g3'], tav={'st': 0, 'coll': {'g1': mate('warrior', 'prot', 'Магни Бронзобород', 4), 'g2': mate('rogue', 'subt', 'Матиас Шоу', 4), 'g3': mate('druid', 'balance', 'Фандрал Олений Шлем', 4)}}))
    pg.reload(wait_until='load'); pg.locator('#pa-enter').click(); pg.locator('#sel-enter').click(); pg.locator('#bnav [data-tab="map"]').click()
    pg.evaluate("""()=>{Battle.legendLimit=()=>4;const n=Battle.newRun;Battle.newRun=function(){const r=n.apply(this,arguments);r.rooms=['stock_hall'];return r};const o=Battle.step,w=window.__u={st:null,ev:[]};Battle.step=function(s){if(s.test)return o.apply(this,arguments);
      if(!w.st){s.enemies.forEach(e=>{e.hp=e.maxHp=1e5});s.heroes.find(h=>h.cls==='priest').shadowform=true}w.st=s;const m=s.heroes.find(h=>h.cls==='warrior');s.heroes.concat(s.pets).forEach(h=>{if(h.hp>0&&!h.gone)h.hp=h===m&&s.sec>5&&!w.hurt?(w.hurt=1,Math.round(h.maxHp*.6)):Math.max(h.hp,Math.round(h.maxHp*.65))});const r=o.apply(this,arguments);r.forEach(e=>w.ev.push(e));return r}}""")
    pg.locator('#dm-map-entry').click(); pg.locator('#dm-lobby [data-dm-start]').click()
    play_for(pg, "()=>window.__u.st&&__u.st.pets.filter(p=>p.called&&document.getElementById('t-'+p.id)).length===3"); later(pg, 600)
    grove = pg.evaluate(BEASTS); assert len(grove) == 3 and all(x['seen'] and x['pic'] and x['label'] == 'Древень' for x in grove), grove
    GROWN = "()=>{const u=__u.st.heroes.find(h=>h.cls==='warrior'),e=document.getElementById('t-'+u.id);return [u.effects.some(f=>f.kind==='avatar'),e.classList.contains('grown'),getComputedStyle(e.querySelector('.tc')).scale]}"
    play_for(pg, "()=>{const u=__u.st.heroes.find(h=>h.cls==='warrior');return document.getElementById('t-'+u.id).classList.contains('grown')}"); later(pg, 600)
    grown = pg.evaluate(GROWN); assert grown[1:] == [True, '1.25'], grown;
    look = pg.evaluate("()=>__u.st.heroes.filter(h=>h.hp>0).map(h=>{const e=document.getElementById('t-'+h.id),c=e.querySelector('.tc');return [h.cls,[...e.querySelectorAll('.floor-aura.cloak')].filter(x=>x.dataset.aura==='shadowform'&&x.firstChild.naturalWidth&&x.firstChild.getAnimations().length).length===1,getComputedStyle(c.querySelector('.az-class-face'),'::after').content!=='none']})")
    assert sorted(x for x in look if x[1] or x[2]) == [['priest', True, True], ['warrior', False, True]], ('Shadowform and Avatar are seen on the faces of their owners only', look); pg.screenshot(path=str(OUT / 'phone-avatar.png'))
    pg.evaluate("()=>document.getElementById('t-'+__u.st.heroes.find(h=>h.cls==='warrior').id).querySelector('.tc').click()"); rows = pg.locator('#card .az-card-eff li').filter(has_text='Аватара'); shown(pg.locator('#card'))
    assert rows.count() == 1 and all(x in rows.inner_text() for x in ('физический урон +', 'броня', 'меньше урона')), ('Avatar is one line with all it gives', rows.all_inner_texts()); later(pg, 400); pg.screenshot(path=str(OUT / 'phone-avatar-card.png')); pg.locator('#cardx').click()
    play_for(pg, "()=>__u.ev.some(e=>e.t==='skill'&&e.skill==='ultshade')")
    play_for(pg, "()=>{const u=__u.st.heroes.find(h=>h.cls==='warrior');return !document.getElementById('t-'+u.id).classList.contains('grown')}")
    assert not errors, errors; print('ok avatar, shadow blow, treants'); c.close()
    # the whole party fell (owner 2027-01-01): all lie, the light, all stand up and the fight goes on
    c = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2); pg = c.new_page(); errors = []; pg.set_default_timeout(60000)
    pg.on('pageerror', lambda e: errors.append(str(e))); pg.route('https://**/*', lambda r: r.abort()); pg.add_init_script('(' + EARS + ')()'); pg.goto(URL, wait_until='load', timeout=180000)
    pg.evaluate(SEED.replace('sound:false', 'sound:true'), dict(HERO, party=['me', 'g3', 'g1', 'rogue'])); pg.reload(wait_until='load'); pg.locator('#pa-enter').click(); pg.locator('#sel-enter').click(); pg.locator('#bnav [data-tab="map"]').click()
    pg.evaluate("""()=>{const o=Battle.step,w=window.__u={st:null,ev:[],lay:0,at:{}};Battle.step=function(s){if(s.test)return o.apply(this,arguments);if(!w.st)s.enemies.forEach(e=>{e.hp=e.maxHp=1e5});w.st=s;
      if(s.sec>1&&!w.ev.some(e=>e.t==='rising'))s.heroes.forEach(h=>{h.hp=Math.min(h.hp,1);h.dodgeBase=0;h.effects=h.effects.filter(f=>f.kind!=='shield')});const r=o.apply(this,arguments);r.forEach(e=>w.ev.push(e));return r};
      w.bars=()=>w.st.heroes.map(h=>new DOMMatrix(getComputedStyle(document.querySelector('#t-'+h.id+' .hp i')).transform).a);
      w.down=()=>w.st.heroes.filter(h=>document.getElementById('t-'+h.id).classList.contains('dead')).length;
      const fx=document.getElementById('fx-over');new MutationObserver(l=>l.map(r=>r.oldValue).concat(fx.dataset.play).forEach(v=>{const k=(v||'').split(' ')[0];if(/^ult(gather|raise)$/.test(k)&&!w.at[k])w.at[k]=performance.now()})).observe(fx,{attributes:true,attributeOldValue:true,attributeFilter:['data-play']})}""")
    pg.locator('#dm-map-entry').click(); pg.locator('#dm-lobby [data-dm-start]').click()
    since = lambda k, ms: pg.wait_for_function("([k,ms])=>__u.at[k]&&performance.now()-__u.at[k]>ms", arg=[k, ms])
    since('ultgather', 900); pg.screenshot(path=str(OUT / 'phone-wipe.png')); since('ultraise', 200); pg.screenshot(path=str(OUT / 'phone-rising.png'))
    since('ultraise', 1300); bars = pg.evaluate('()=>__u.bars()'); pg.screenshot(path=str(OUT / 'phone-risen.png')); assert pg.evaluate("()=>document.querySelectorAll('.tc.broken,.remains').length") == 0, 'everybody came together'; assert pg.evaluate('()=>__u.down()') == 0 and max(bars) < 0.75, bars  # half of the health, as in the fight
    assert pg.evaluate("()=>{const r=__u.ev.filter(e=>e.t==='revive');return r.filter(e=>e.at===r[r.length-1].at).length}") == 4 and not errors, errors
    assert pg.evaluate("()=>[5,0.87,3.89].every(s=>__ears.some(e=>Math.abs(e[1]-s)<0.02&&e[0]>0.1))"), ('Redemption: begins, is done, lands', pg.evaluate('()=>__ears'))
    ears = pg.evaluate('()=>__ears'); assert not any(abs(e[1] - 3.0) < 0.005 and min(abs(e[0] - 0.445), abs(e[0] - 0.2)) < 0.01 for e in ears), ('no sound of a soulstone (3 s, its loud or soft volume): Uther raises them', ears)
    print('ok the whole party stands up'); c.close()
    b.close()
srv.shutdown()
