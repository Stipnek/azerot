"""Quest machine gather quests (owner 2026-12-10: «квесты на сбор вернуть, иконки как у айтема»): Milly's Harvest,
Poor Old Blanchy and Wetlands' Uncovering the Past use the shared map gathering of the wood pilot, configured in the zone files. Built preview/index.html,
synthetic saves, test-only hooks injected into the served HTML (not into sources). Fights are ended through toPrep()
with a forced result, so no combat balance is tested. The full wood scenario stays in test_elwynn_gather_browser.py."""
import functools
import http.server
import json
from pathlib import Path
import threading
from playwright.sync_api import sync_playwright
from browser_test_page import page_dir  # instrumented page served from disk, not through page.route (12 s a load)

OUT = Path('test-results/quest-gather')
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
      S.hero.zone=zone; S.hero.at=at; S.hero.pos=spot(at); S.qsel=k; S.qopen=false;
      if(save()!==true) throw Error('Fixture save failed');
      renderMap();
    },
    info: function(k){const C=elwynnGatherCfg(k),g=elwynnGatherState(k);return {state:qState(k),have:elwynnGatherHave(k),count:C.count,nodes:elwynnGatherNodes(k),pending:g.pending,at:S.hero.at,walking:!!S.walk,busy:!!S.gatherBusy,battle:!$('battle').hidden,item:C.item,text:B.ENCOUNTERS[k].text,places:C.nodes.map(n=>n.at),bag:worldQuestItems().map(i=>i.id)};},
    saved: function(k){const o=JSON.parse(localStorage.getItem('azeroth-arms-hero-v1'));const h=o.chars.find(c=>c.id===o.cur);return {q:h.q[k]||0,items:h.items||{}};},
    go: function(k){goDo(k);}, turn: function(k){goTurn(k);},
    click: function(i,k){elwynnGatherClick(i,k);},
    roll: function(v){window.__AZ_GATHER_ROLL=v;},
    endBattle: function(win){if(!st)throw Error('no battle');st.over=true;st.result=win?'win':'lose';toPrep();},
    xp: function(){return S.hero.hxp.me;},
    why: function(k){const i=qIdx(k);return {open:qOpen(i),free:elwynnGatherFree(),lvl:S.level,st:qState(k),at:S.hero.at,need:QUESTS[i].need,min:QUESTS[i].minLevel,t:QUESTS[i].t};}
  };
'''
html = html.replace(anchor, hook + anchor, 1)
hero = {'id':'qg-browser','name':'Сборщик','race':'human','cls':'warrior','level':14,'xpCurve':2,'hxp':{'me':60000},'party':['me'],'specs':{'me':'prot'},'tav':{'st':0,'coll':{}},'q':{'tutorial_team':3},'qprog':{},'zone':'elwynn','at':'goldshire','onboarding':False,'intro':{'elwynn':1,'westfall':1},'items':{},'gear':{},'money':0}
saved = {'chars':[hero],'cur':hero['id'],'hardcoreTold':True,'compAll':False,'allQ':False,'sound':False}
server = http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(http.server.SimpleHTTPRequestHandler,directory=page_dir(html, pictures_inline=True)))
threading.Thread(target=server.serve_forever,daemon=True).start()
url = 'http://127.0.0.1:' + str(server.server_port) + '/?testspeed=256&ambush=1'  # заставка входа в мир и бои на тестовой скорости (script-06/230)
CASES = [('ef_milly2', 'elwynn', 'abbey', 'винограда', 0, 8), ('wf_blanchy', 'westfall', 'sentinel', 'овса', 0, 8),
         ('wt_past', 'wetlands_route', 'wt_dig', 'обломк', 330000, 4)]  # Wetlands 299: level 25+
checks = []
def T(page, expr):
    return page.evaluate('()=>{const t=window.__qg;'+expr+'}')
def enter(page):
    page.locator('#sel-enter').click(timeout=30000)
    page.locator('#bnav [data-tab="map"]').wait_for(state='visible', timeout=30000)
def settle(page, k):
    page.wait_for_function('(k)=>{const i=window.__qg.info(k);return !i.walking&&!i.busy;}', arg=k, timeout=20000)
try:
    with sync_playwright() as p:
        browser = p.chromium.launch()
        try:
            context = browser.new_context(viewport={'width':1280,'height':900})
            page = context.new_page(); errors = []
            page.on('pageerror', lambda e: errors.append(str(e)))
            page.add_init_script('Math.random=()=>0.99;')  # no road ambush; gather rolls set explicitly
            page.goto(url, wait_until='load', timeout=90000)
            page.evaluate('(d)=>localStorage.setItem(d.key,d.value)', {'key':KEY,'value':json.dumps(saved,ensure_ascii=False)})
            page.reload(wait_until='load'); enter(page)
            for k, zone, at, word, xp, need in CASES:
                I = lambda: T(page, 'return t.info(%s);' % json.dumps(k))
                T(page, 't.prepare(%s,0,%s,%s,%d);' % (json.dumps(k), json.dumps(zone), json.dumps(at), xp))
                i0 = I(); assert i0['nodes'] == [] and i0['count'] == need and str(need) in i0['text'] and word in i0['text'], i0
                assert i0['item'] in i0['bag'], ('quest item known to the save cleaner', i0)
                T(page, 't.go(%s);' % json.dumps(k)); settle(page, k)
                assert I()['state'] == 1, T(page, 'return t.why(%s);' % json.dumps(k))
                if I()['at'] not in I()['places']: T(page, 't.go(%s);' % json.dumps(k)); settle(page, k)  # on the spot the button already gathers
                i1 = I(); assert len(i1['nodes']) == need and i1['at'] in i1['places'], i1
                btn = page.locator('#map [data-az-gk="%s"]' % k)
                assert btn.count() == need, btn.count()
                assert 'data:image/jpeg;base64,' in (btn.first.get_attribute('style') or ''), 'item icon is embedded'
                page.locator('#map').screenshot(path=str(OUT / (k + '-nodes.png')))
                # attack on the first node: no item, fight, win frees the node
                n = next(x for x in i1['nodes'] if i1['places'][x] == i1['at'])
                T(page, 't.roll(0); t.click(%d,%s);' % (n, json.dumps(k)))
                page.wait_for_function('(k)=>window.__qg.info(k).battle', arg=k, timeout=20000)
                assert I()['have'] == 0 and I()['pending'] == n
                T(page, 't.endBattle(true); t.roll(0.99);')
                assert I()['pending'] == -1 and I()['have'] == 0
                # gather all, travelling between places when the node is elsewhere
                for _ in range(3 * need):
                    if I()['have'] >= need:
                        break
                    T(page, 't.click(%d,%s);' % (I()['nodes'][0], json.dumps(k))); settle(page, k)
                i2 = I(); assert i2['have'] == need and i2['state'] == 2 and i2['nodes'] == [], i2
                page.reload(wait_until='load'); enter(page)
                assert I()['have'] == need and I()['state'] == 2, ('items survive the save cleaner on reload', I())
                xp0 = T(page, 'return t.xp();')
                T(page, 't.turn(%s);' % json.dumps(k)); settle(page, k)
                page.wait_for_function('(k)=>window.__qg.info(k).state===3', arg=k, timeout=20000)
                assert I()['have'] == 0 and T(page, 'return t.xp();') > xp0
                assert T(page, 'return t.saved(%s);' % json.dumps(k))['items'].get(i0['item']) is None
                checks.append({'quest': k, 'passed': ['%d items, known to save cleaner' % need, 'accept then travel then markers', 'item icon embedded', 'attack interrupts without item, win frees node', 'all gathered across places', 'items survive reload', 'hand-in takes items, gives XP']})
            assert not errors, errors
            context.close()
        finally:
            browser.close()
finally:
    server.shutdown(); server.server_close()
    (OUT / 'results.json').write_text(json.dumps({'checks': checks, 'scope': 'Built preview/index.html in Chromium with a synthetic save and injected test hooks; road ambush disabled via Math.random; fights ended through toPrep() with a forced result.'}, ensure_ascii=False, indent=2), encoding='utf-8')
print('Quest gather browser test passed:', json.dumps(checks, ensure_ascii=False))
