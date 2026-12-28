"""Classic quest mechanics (owner 2026-12-10: «хочу чтобы нормально эти квесты делались»): Nek'rosh's Gambit (465) burns
guarded catapults (the first click on a catapult always fights its guard, a lost fight keeps the guard), Missing In Action (219)
escorts Corporal Keeshan to Lakeshire through two waves of pursuers (a lost wave loses Keeshan, the quest stays taken).
Built preview/index.html, synthetic save, test-only hooks injected into the served HTML (not into sources). Fights are ended
through toPrep() with a forced result, so no combat balance is tested."""
import functools
import http.server
import json
from pathlib import Path
import threading
from playwright.sync_api import sync_playwright
from browser_test_page import page_dir  # instrumented page served from disk, not through page.route (12 s a load)

OUT = Path('test-results/quest-mechanics')
OUT.mkdir(parents=True, exist_ok=True)
KEY = 'azeroth-arms-hero-v1'
html = Path('preview/index.html').read_text(encoding='utf-8')
anchor = '  if (S.chars.length) showSelect(); else openCreate();'
assert html.count(anchor) == 1, 'Test instrumentation anchor must be unique'
hook = r'''
  window.__qg = {
    prepare: function(k, state, zone, at, xp) {
      if (xp) { S.hero.hxp.me=xp; syncLevel(); }
      const q=QUESTS.find(x=>x.k===k);
      if (!q) throw Error(k+' missing from built game');
      if (QUESTS.filter(x=>x.k===k).length!==1) throw Error(k+' must be registered once');
      (q.need||[]).forEach(n=>{S.hero.q[n]=3;});
      S.hero.q[k]=state; S.hero.items={}; S.hero.qprog={};
      S.hero.zone=zone; S.hero.at=at; S.hero.pos=spot(at); S.qsel=k; S.qopen=false; S.view=null; S.mapZ=null;
      if(save()!==true) throw Error('Fixture save failed');
      renderMap();
    },
    amb: function(){const e=B.ENCOUNTERS.ambush;return e?{enemies:e.enemies.slice(),name:e.name,size:e.size,elite:!!e.elite,level:e.level,heroes:st?st.heroes.length:0}:null;},
    totem: function(spell){const e=st.enemies.find(x=>x.hp>0&&x.key==='ar_shaman');B.enemySkills.apply(st,e,B.enemySkills.DATA.spells[spell],e,spell);syncFoes();updateTokens();const u=st.enemies.find(x=>x.totem&&x.hp>0);window.__qg.totemId=u.id;const el=document.getElementById('t-'+u.id),i=el.querySelector('img');return {img:i?i.src:'',hp:u.hp,left:el.style.left,faces:st.enemies.filter(x=>x!==u).map(x=>(document.querySelector('#t-'+x.id+' img')||{}).src),others:st.enemies.filter(x=>x!==u&&x.hp>0).map(x=>document.getElementById('t-'+x.id).style.left)};},
    note: function(){const n=document.querySelector('#map .az-gather-note');return n?n.textContent:'';},
    cleared: function(k){return elwynnGatherState(k).cleared;},
    info: function(k){const C=GATHER[k]?elwynnGatherCfg(k):null,g=C?elwynnGatherState(k):{};return {state:qState(k),have:C?elwynnGatherHave(k):0,count:C&&C.count,nodes:C?elwynnGatherNodes(k):[],pending:g.pending,at:S.hero.at,walking:!!S.walk,busy:!!S.gatherBusy,battle:!$('battle').hidden,item:C&&C.item,text:B.ENCOUNTERS[k].text,places:C?C.nodes.map(n=>n.at):[],bag:worldQuestItems().map(i=>i.id)};},
    saved: function(k){const o=JSON.parse(localStorage.getItem('azeroth-arms-hero-v1'));const h=o.chars.find(c=>c.id===o.cur);return {q:h.q[k]||0,items:h.items||{}};},
    go: function(k){goDo(k);}, turn: function(k){goTurn(k);},
    click: function(i,k){elwynnGatherClick(i,k);},
    roll: function(v){window.__AZ_GATHER_ROLL=v;},
    kills: function(k){const q=QUESTS[qIdx(k)];S.hero.qprog[k]=q.goals.map(g=>g.count);save();renderMap();return questKillsDone(q)&&!questGoalsDone(q);},
    fight: function(){return st&&!$('battle').hidden?{amb:!!S.amb,questK:st.questK||null}:null;},
    midTurn: function(){const e=st.enemies.find(x=>x.hp>0),v={};paused=true;clearTimeout(timer);st.heroes.concat(st.pets,st.enemies).forEach(u=>{v[u.id]=u.hp;});v[e.id]=Math.floor(e.maxHp/2);hpView=v;updateTokens();openCard(e.id);const b=document.querySelector('#card .az-card-bar.hp'),r={shown:v[e.id],card:+b.getAttribute('aria-valuenow'),computed:e.hp,over:100*/scaleX\(([\d.]+)/.exec(toks[e.id].hp.style.transform)[1],bar:parseFloat(b.querySelector('i').style.width)};closeCard();hpView=null;return r;},
    leave: function(){st.over=true;st.result='lose';toPrep();},
    endBattle: function(win){if(!st)throw Error('no battle');st.over=true;st.result=win?'win':'lose';toPrep();},
    xp: function(){return S.hero.hxp.me;},
    why: function(k){const i=qIdx(k);return {open:qOpen(i),free:elwynnGatherFree(),lvl:S.level,st:qState(k),at:S.hero.at,need:QUESTS[i].need,min:QUESTS[i].minLevel,t:QUESTS[i].t};}
  };
'''
html = html.replace(anchor, hook + anchor, 1)
COLL = {'gtestpriest':{'cls':'priest','sp':'holy','br':0,'r':0,'k':1,'n':'Лекарь','race':'human'},'gtestrogue':{'cls':'rogue','sp':'combat','br':0,'r':0,'k':1,'n':'Разбойник','race':'human'}}  # companions for the group guards
hero = {'id':'qm-browser','name':'Проводник','race':'human','cls':'warrior','level':25,'xpCurve':2,'hxp':{'me':330000,'gtestpriest':330000,'gtestrogue':330000},'party':['me','gtestpriest','gtestrogue'],'specs':{'me':'prot','gtestpriest':'holy','gtestrogue':'combat'},'tav':{'st':0,'coll':COLL},'q':{'tutorial_team':3},'qprog':{},'zone':'elwynn','at':'goldshire','onboarding':False,'intro':{'elwynn':1,'westfall':1,'redridge':1,'wetlands':1},'items':{},'gear':{},'money':0}
saved = {'chars':[hero],'cur':hero['id'],'hardcoreTold':True,'compAll':False,'allQ':False,'sound':False}
server = http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(http.server.SimpleHTTPRequestHandler,directory=page_dir(html)))
threading.Thread(target=server.serve_forever,daemon=True).start()
url = 'http://127.0.0.1:' + str(server.server_port) + '/?testspeed=256'  # заставка входа в мир и бои на тестовой скорости (script-06/230)
checks = []
def T(page, expr):
    return page.evaluate('()=>{const t=window.__qg;'+expr+'}')
def enter(page):
    page.locator('#sel-enter').click(timeout=30000)
    page.locator('#bnav [data-tab="map"]').wait_for(state='visible', timeout=30000)
def settle(page, k):
    page.wait_for_function('(k)=>{const i=window.__qg.info(k);return !i.walking&&!i.busy;}', arg=k, timeout=20000)
def battle(page, k):
    page.wait_for_function('(k)=>window.__qg.info(k).battle', arg=k, timeout=20000)
try:
    with sync_playwright() as p:
        browser = p.chromium.launch()
        try:
            context = browser.new_context(viewport={'width':1280,'height':900})
            page = context.new_page(); errors = []
            page.on('pageerror', lambda e: errors.append(str(e)))
            page.add_init_script('Math.random=()=>0.99;')  # no road ambush
            page.goto(url, wait_until='load', timeout=90000)
            page.evaluate('(d)=>localStorage.setItem(d.key,d.value)', {'key':KEY,'value':json.dumps(saved,ensure_ascii=False)})
            page.reload(wait_until='load'); enter(page)
            # Nek'rosh's Gambit: guarded catapults
            k = 'wt_gambit'; J = json.dumps(k)
            I = lambda: T(page, 'return t.info(%s);' % J)
            T(page, 't.prepare(%s,0,"wetlands_route","wt_dig",330000);' % J)
            T(page, 't.go(%s);' % J); settle(page, k); assert I()['state'] == 1, T(page, 'return t.why(%s);' % J)
            T(page, 't.go(%s);' % J); settle(page, k)
            i1 = I(); assert i1['count'] == 3 and len(i1['nodes']) == 3 and i1['at'] == 'wt_nekrosh', i1
            assert page.locator('#map [data-az-gk="wt_gambit"]').count() == 3
            page.locator('#map').screenshot(path=str(OUT / 'gambit-nodes.png'))
            n0, n1 = i1['nodes'][0], i1['nodes'][1]
            T(page, 't.click(%d,%s);' % (n0, J)); battle(page, k)
            a = T(page, 'return t.amb();'); assert a['enemies'] == ['wt_dmcenturion', 'wt_dmcenturion'] and a['name'] == 'Охрана катапульты', a
            assert I()['pending'] == n0 and I()['have'] == 0
            T(page, 't.endBattle(false);')
            assert I()['pending'] == n0 and T(page, 'return t.cleared(%s);' % J) == 0, 'a lost fight keeps the guard'
            T(page, 't.click(%d,%s);' % (n1, J)); assert 'охрану' in T(page, 'return t.note();')
            T(page, 't.click(%d,%s);' % (n0, J)); battle(page, k); T(page, 't.endBattle(true);')
            assert I()['pending'] == -1 and T(page, 'return t.cleared(%s);' % J) == 1 << n0 and I()['have'] == 0
            T(page, 't.click(%d,%s);' % (n0, J)); assert I()['busy'] and not I()['battle'], 'a cleared catapult burns without a fight'
            settle(page, k); assert I()['have'] == 1
            for _ in range(2):
                n = I()['nodes'][0]
                T(page, 't.click(%d,%s);' % (n, J)); battle(page, k); T(page, 't.endBattle(true);')
                T(page, 't.click(%d,%s);' % (n, J)); settle(page, k)
            assert I()['have'] == 3 and I()['state'] == 2, I()
            T(page, 't.turn(%s);' % J); page.wait_for_function('(k)=>window.__qg.info(k).state===3', arg=k, timeout=20000)
            assert I()['at'] == 'wt_dig'
            checks.append({'quest': k, 'passed': ['3 guarded catapults', 'first click fights two Dragonmaw centurions', 'lost fight keeps the guard and blocks other nodes', 'cleared catapult burns without a fight', 'hand-in at Captain Stoutfist (wt_dig)']})
            # Missing In Action: escort with two waves
            k = 'rr_keeshan'; J = json.dumps(k)
            T(page, 't.prepare(%s,1,"redridge","orcs",330000);' % J)
            T(page, 't.go(%s);' % J); battle(page, k)
            assert T(page, 'return t.amb();')['enemies'] == ['blackrockTracker', 'blackrockTracker']
            T(page, 't.endBattle(false);')
            assert I()['state'] == 1 and 'Кишан потерян' in T(page, 'return t.note();'), 'a lost wave loses Keeshan, quest stays taken'
            T(page, 't.go(%s);' % J); battle(page, k); T(page, 't.endBattle(true);')
            battle(page, k)
            assert T(page, 'return t.amb();')['enemies'] == ['blackrockTracker', 'rr_bchampion'], 'second wave on the road'
            assert I()['at'] is None, 'second wave stops the walk midway'
            T(page, 't.endBattle(true);')
            # LOOT-01: Missing In Action has a Classic reward choice: arrival completes the escort and opens the card with the choice
            page.wait_for_function('(k)=>window.__qg.info(k).state===2&&!window.__qg.info(k).walking', arg=k, timeout=20000)
            radios = page.locator('#qsheet:not([hidden]) .az-quest-loot-box input[type=radio]')
            radios.first.wait_for(timeout=20000)
            if page.locator('#pop:not([hidden])').count():  # first arrival in Redridge shows the zone intro over the card
                page.locator('#pop-x').click()
            assert radios.count() == 3, radios.count()
            radios.first.check(); page.locator('#q-turn').click()
            page.wait_for_function('(k)=>window.__qg.info(k).state===3', arg=k, timeout=20000)
            assert I()['at'] == 'lakeshire'
            checks.append({'quest': k, 'passed': ['wave 1 at the camp', 'lost wave keeps the quest taken', 'wave 2 midway to Lakeshire', 'arrival completes, the reward choice opens, hand-in at Lakeshire']})
            # Attack on the Tower: chests guarded by elites, fought by the whole party; the shaman's totem is a target on the field
            k = 'ar_attack'; J = json.dumps(k)
            T(page, 't.prepare(%s,1,"arathi","ar_tower",1200000);' % J)
            page.wait_for_timeout(300)
            if page.locator('#pop:not([hidden])').count():
                page.locator('#pop-x').click()
            assert len(I()['nodes']) == 3, I()
            for left in (2, 1, 0):
                n = I()['nodes'][0]
                T(page, 't.click(%d,%s);' % (n, J)); battle(page, k)
                a = T(page, 'return t.amb();')
                assert (a['enemies'], a['size'], a['elite'], a['level'], a['heroes']) == (['ar_lord', 'ar_shaman'], 3, True, 39, 3), a
                if left == 2:
                    page.locator('#pause').click()
                    m = T(page, 'return t.totem(6364);'); assert m['hp'] == 5 and m['img'] and m['img'] not in m['faces'], ('the totem shows its own spell icon', m)
                    assert m['left'] not in m['others'], ('the totem has its own place', m)
                    page.wait_for_timeout(700)  # the appearing animation is 450 ms
                    assert page.evaluate("()=>{const e=document.querySelector('#t-'+window.__qg.totemId);return !!e&&getComputedStyle(e).opacity==='1'&&e.getBoundingClientRect().width>30;}"), 'the totem is seen'
                    page.screenshot(path=str(OUT / 'totem.png'))
                T(page, 't.endBattle(true);'); T(page, 't.click(%d,%s);' % (n, J)); settle(page, k)
                assert I()['have'] == 3 - left, I()
            assert I()['state'] == 2, I()
            checks.append({'quest': k, 'passed': ['3 chests, each guarded by two elite ogres', 'the whole party of three fights', 'a totem stands on the field as a target']})
            # Ogre Thieves: the crate stands by the mound, two ogres guard it (Classic object 119; owner 2026-12-28)
            k = 'cl_emb10'; J = json.dumps(k)
            T(page, 't.prepare(%s,1,"duskwood","dw_ogres",1200000);' % J); page.wait_for_timeout(300)
            page.evaluate("()=>{const p=document.querySelector('#pop:not([hidden]) #pop-x');if(p)p.click();}")
            n = I()['nodes'][0]; assert len(I()['nodes']) == 1, I(); page.locator('#map').screenshot(path=str(OUT / 'crate.png'))
            T(page, 't.click(%d,%s);' % (n, J)); battle(page, k); assert T(page, 'return t.amb();')['enemies'] == ['splinterFistWarrior', 'splinterFistWarrior']
            T(page, 't.endBattle(false);'); assert I()['have'] == 0 and I()['state'] == 1
            T(page, 't.click(%d,%s);' % (n, J)); battle(page, k); T(page, 't.endBattle(true);'); T(page, 't.click(%d,%s);' % (n, J)); settle(page, k)
            assert I()['have'] == 1 and I()['state'] == 2, I()
            checks.append({'quest': k, 'passed': ['the crate of the mound, guarded by two ogres', 'a lost fight keeps the crate there']})
            # Preserving Knowledge: tomes of the mages and the book of the bookcase (Classic object 1760) in one group quest
            k = 'al_tomes'; J = json.dumps(k)
            T(page, 't.prepare(%s,1,"alterac","al_ruins",1500000);' % J); page.wait_for_timeout(300)
            page.evaluate("()=>{const p=document.querySelector('#pop:not([hidden]) #pop-x');if(p)p.click();}")
            n = I()['nodes'][0]; T(page, 't.click(%d,%s);' % (n, J)); battle(page, k); a = T(page, 'return t.amb();')
            assert (a['enemies'], a['size'], a['elite'], a['heroes']) == (['al_warmonger'], 3, True, 3), a
            T(page, 't.endBattle(true);'); T(page, 't.click(%d,%s);' % (n, J)); settle(page, k); assert I()['have'] == 1 and I()['state'] == 1, 'the book alone does not finish the quest'
            T(page, 't.go(%s);' % J); battle(page, k); assert T(page, 'return t.fight();') == {'amb': False, 'questK': k}, 'the tomes come from the mages'
            T(page, 't.leave();')
            checks.append({'quest': k, 'passed': ['the bookcase guarded by an elite ogre, the party fights', 'the book and the tomes in one quest']})
            # Death From Below: three waves of naga come to one place, the captain stays; a lost wave starts again
            k = 'ar_below'; J = json.dumps(k); W = ['ar_raider', 'ar_raider', 'ar_sorceress']
            T(page, 't.prepare(%s,1,"arathi","ar_cove",1200000);' % J)
            T(page, 't.go(%s);' % J); battle(page, k); assert T(page, 'return t.amb();')['enemies'] == W
            T(page, 't.endBattle(false);'); assert I()['state'] == 1 and 'погиб' in T(page, 'return t.note();')
            T(page, 't.go(%s);' % J)
            for wave in (W, W[:2], W):
                battle(page, k); assert T(page, 'return t.amb();')['enemies'] == wave and I()['at'] == 'ar_cove'
                T(page, 't.endBattle(true);')
            page.wait_for_function('(k)=>window.__qg.info(k).state>=2', arg=k, timeout=20000)
            checks.append({'quest': k, 'passed': ['three waves at one place', 'a lost wave keeps the quest taken', 'done after the last wave']})
            # The Bloodsail Buccaneers: kills and papers in one quest; the button goes to the fight first, then to the papers
            k = 'st_buccaneers4'; J = json.dumps(k)
            page.evaluate("()=>{const p=document.querySelector('#pop:not([hidden]) #pop-x');if(p)p.click();}")
            T(page, 't.prepare(%s,1,"stranglethorn","st_wildshore",1500000);' % J)
            page.wait_for_timeout(300)
            page.evaluate("()=>{const p=document.querySelector('#pop:not([hidden]) #pop-x');if(p)p.click();}")
            assert len(I()['nodes']) == 2, I()
            T(page, 't.go(%s);' % J); battle(page, k)
            assert T(page, 'return t.fight();') == {'amb': False, 'questK': k}, 'the quest fight'
            m = T(page, 'return t.midTurn();')  # owner 2026-12-24: the card showed the health of the end of the computed turn, not the one over the figure
            assert m['card'] == m['shown'] != m['computed'] and abs(m['over'] - m['bar']) < 0.1, m
            T(page, 't.leave();')
            n = I()['nodes'][0]; T(page, 't.click(%d,%s);' % (n, J)); settle(page, k); assert I()['have'] == 1 and I()['state'] == 1
            assert T(page, 'return t.kills(%s);' % J), 'the kills alone do not finish the quest'
            T(page, 't.go(%s);' % J); settle(page, k); assert T(page, 'return t.fight();') is None and I()['state'] == 1, 'no fight is left, the button leads to the papers'
            n = I()['nodes'][0]; T(page, 't.click(%d,%s);' % (n, J)); settle(page, k)
            assert I()['have'] == 2 and I()['state'] == 2, I()
            checks.append({'quest': k, 'passed': ['kills and papers in one quest', 'done only when both are']})
            # Stranglethorn Fever: a group quest, the whole party fights the waves; Mokk's heart goes to another place
            k = 'st_fever2'; J = json.dumps(k)
            T(page, 't.prepare(%s,1,"stranglethorn","st_unbagwa",1500000);' % J); T(page, 't.go(%s);' % J)
            for n, last in ((3, 'st_ape'), (5, 'st_konda'), (5, 'st_mokk')):
                battle(page, k); a = T(page, 'return t.amb();')
                assert (len(a['enemies']), a['enemies'][-1], a['size'], a['heroes']) == (n, last, 3, 3), a
                T(page, 't.endBattle(true);')
            page.wait_for_function('(k)=>window.__qg.info(k).state===2', arg=k, timeout=20000)
            assert I()['at'] == 'st_unbagwa', 'the hand-in is in Booty Bay'
            checks.append({'quest': k, 'passed': ['waves of a group quest: 3, 5 and 5 enemies against the party']})
            assert not errors, errors
            context.close()
        finally:
            browser.close()
finally:
    server.shutdown(); server.server_close()
    (OUT / 'results.json').write_text(json.dumps({'checks': checks, 'scope': 'Built preview/index.html in Chromium with a synthetic save and injected test hooks; road ambush disabled via Math.random; fights ended through toPrep() with a forced result.'}, ensure_ascii=False, indent=2), encoding='utf-8')
print('Quest mechanics browser test passed:', json.dumps(checks, ensure_ascii=False))
