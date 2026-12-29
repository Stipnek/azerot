import functools
import http.server
import json
import os
import subprocess
import sys
import threading
import traceback
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
from browser_test_page import light_preview

ROOT = Path('test-results/neutral-training-browser')
KEY = 'azeroth-arms-hero-v1'
NORMAL_KEY = 'azeroth-ab-setup-v5'
NORMAL = '{"chars":[],"sound":false,"marker":"KEEP_NORMAL_NEUTRAL_TEST"}'
CLASSES = ['warrior','paladin','druid','priest','mage','hunter','rogue','warlock']
OBSERVER = """(() => {
 let value;
 Object.defineProperty(window,'Battle',{configurable:true,get(){return value;},set(api){
  value=api;if(!api || typeof api.createBattle!=='function')return;
  const original=api.createBattle;
  api.createBattle=function(opts){const state=original.apply(this,arguments);
   if(opts.test)window.__neutralLiveBattle=state;else window.__neutralPreview=state;
   return state;
  };
 }});
})();"""
server = http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(http.server.SimpleHTTPRequestHandler,directory=light_preview('index.html')))
threading.Thread(target=server.serve_forever,daemon=True).start()
BASE = f'http://127.0.0.1:{server.server_port}'


def stage(page,text):
    page._neutral_step=text
    print(json.dumps({'event':'step',**page._neutral_case,'step':text},ensure_ascii=False),flush=True)


def saved(page,key=KEY):
    return page.evaluate('(key)=>JSON.parse(localStorage.getItem(key))',key)


def create(page,cls):
    page.wait_for_selector('#create:visible, #select:visible')
    if not page.locator('#create').is_visible():
        page.locator('#sel-new').click()
    race = 'nelf' if cls in ('druid','hunter') else 'human'
    page.locator(f'#screen-races [data-race="{race}"]').click()
    page.locator('#cr-go').click()
    button=page.locator(f'[data-crcls="{cls}"]')
    expect(button).to_have_attribute('aria-disabled','false')
    button.click()
    page.locator('#cr-go').click()
    page.locator('#cr-name').fill('Учебник')
    page.locator('#cr-go').click()
    expect(page.locator('#select')).to_be_visible()


def enter(page,hero_id,pick=None,shot=None):
    page.locator(f'#sel-chars [data-char="{hero_id}"]').click()
    page.locator('#sel-enter').click()
    if pick:
        # Step 3b (owner 2026-12-03): at 10 the player picks the specialization in a window (no random spec any more).
        card=page.locator(f'#az-specpick [data-spec-first="{pick}"]')
        expect(card).to_be_visible()
        if shot: page.screenshot(path=shot)
        card.click()
        expect(page.locator('#az-specpick')).to_be_hidden()
    page.locator('#bnav [data-tab="hero"]').click()
    expect(page.locator('#w-hero .hname')).to_have_text('Учебник')


def level_fixture(page,level):
    page.evaluate("""({key,level})=>{
     const data=JSON.parse(localStorage.getItem(key)),h=data.chars[0];
     h.level=level;h.hxp={...h.hxp,me:Battle.xpAt(level)};h.party=['me'];h.zone='elwynn';h.at='goldshire';h.intro={...h.intro,elwynn:1}; // the polygon stands in Elwynn, elves begin in Shadowglen
     h.onboarding=false;data.cur=h.id;
     localStorage.setItem(key,JSON.stringify(data));
    }""",{'key':KEY,'level':level})
    page.reload(wait_until='domcontentloaded')


def live_battle(page,cls,folder):
    stage(page,'battle: open map')
    page.locator('#bnav [data-tab="map"]').click()
    stage(page,'battle: open polygon')
    page.locator('[data-poly]').click()
    stage(page,'battle: start polygon')
    # At x256 the whole fight is over in less than a second, sooner than a slow machine gets from here to the pause button (CI 2026-12-25,
    # warrior): the page itself presses the fight's own pause as soon as the bar shows the hero after the first action.
    page.evaluate("""()=>{const bar=document.getElementById('skillbar'),p=document.getElementById('pause');
     new MutationObserver((_,o)=>{const s=window.__neutralLiveBattle,h=s&&s.heroes.find(h=>h.isMain);
      if(!h||!(s.actions>0)||s.over||!bar.querySelector('[data-sk="'+h.skills[0]+'"]'))return;
      o.disconnect();if(p.textContent!=='Продолжить')p.click();}).observe(bar,{childList:true,subtree:true,attributes:true});}""")
    page.locator('#poly-go').click()
    stage(page,'battle: wait for observed native state')
    page.wait_for_function('!!window.__neutralLiveBattle')
    # The skill bar is drawn from the start of the fight (review fix Б2) and an open card pauses the fight,
    # so wait for the first action before opening cards; earlier the bar itself appeared only on the hero's turn.
    page.wait_for_function('window.__neutralLiveBattle.actions>0')
    stage(page,'battle: verify actor and skills')
    actor=page.evaluate("""()=>{const s=window.__neutralLiveBattle,h=s.heroes.find(h=>h.isMain);
     return {id:h.id,skills:h.skills,pids:h.pids,neutral:h.neutralTraining,role:h.role};}""")
    assert actor['neutral'] and actor['role']=='training' and actor['pids']==[],actor
    expected=page.evaluate("(cls)=>{const s=window.__neutralLiveBattle,h=s.heroes.find(h=>h.isMain);return Battle.neutralTraining.active(cls,h.level);}",cls)  # PLAY-11: Classic trainer levels per class
    assert actor['skills']==expected and len(expected)>=2,(actor,expected)
    first=actor['skills'][0]
    stage(page,'battle: open skill tooltip '+first)
    # The fight stands still (see above) with the hero's skills on the bar. force: the tile of the coming skill pulses without end (.ab.pre),
    # so it never stands still; the press is still a real one and the card below must be this skill's.
    page.wait_for_function("""(id)=>document.getElementById('pause').textContent==='Продолжить'&&!!document.querySelector('#skillbar [data-sk="'+id+'"]')""",arg=first)
    page.locator(f'#skillbar [data-sk="{first}"]').click(force=True)
    expect(page.locator('#card')).to_be_visible()
    expect(page.locator('#card h3')).to_contain_text(page.evaluate('(id)=>Battle.SKILLS[id].name',first))
    expect(page.locator('#card')).not_to_contain_text('undefined')
    if cls=='warrior':
        expect(page.locator('#card')).to_contain_text('Требует 15 ярости')
    stage(page,'battle: verify passive icons')
    titles=page.locator('#skillbar .pass[data-sk^="passive:"]').evaluate_all('(els)=>els.map(e=>e.title)')
    racial=page.evaluate('()=>window.__neutralLiveBattle.heroes.find(h=>h.isMain).racePassive?.name')
    assert all(title==racial for title in titles),titles
    stage(page,'battle: close skill tooltip and open actor card')
    page.locator('#cardx').click()
    page.locator('#t-'+actor['id']).click()
    expect(page.locator('#card .sb')).to_contain_text('без специализации')
    # Slice 1 step 3 sector 5 (В37): the hero card has no skill list; «Умения» opens the hero's book over the card
    page.locator('#card [data-book="me"]').click()
    expect(page.locator('#az-book-dlg')).to_be_visible()
    book=page.evaluate("""()=>{const d=document.getElementById('az-book-dlg'),out=[];for(const t of ['main','passive','race']){const b=d.querySelector('[data-book-tab="'+t+'"]');if(!b)continue;b.click();
     d.querySelectorAll('.az-book-tile b').forEach(n=>out.push(n.textContent));}return out;}""")
    for name in page.evaluate('(ids)=>ids.map(id=>Battle.SKILLS[id].name)',actor['skills']):
        assert name in book,(name,book)
    page.locator('#az-book-dlg [data-book-close]').click()
    stage(page,'battle: verify actions and capture screenshot')
    page.wait_for_function('window.__neutralLiveBattle.actions>0')
    page.screenshot(path=str(folder/'live-training-card.png'),full_page=True)


def run_case(browser,label,options,cls):
    folder=ROOT/label/cls
    folder.mkdir(parents=True,exist_ok=True)
    context=browser.new_context(**options)
    context.add_init_script(OBSERVER)
    trace=os.environ.get('NEUTRAL_TRACE')=='1'  # full Playwright traces are slow; enable for debugging only
    if trace:
        context.tracing.start(screenshots=True,snapshots=True,sources=False)
    page=context.new_page()
    page._neutral_case={'viewport':label,'class':cls,'ownLevel':None}
    page.set_default_timeout(20000)
    errors,checks=[],[]
    page.on('pageerror',lambda error:errors.append(str(error)))
    page.route('https://**/*',lambda route:route.abort())
    page.route('**/favicon.ico',lambda route:route.fulfill(status=204,body=''))
    status='failed'
    try:
        stage(page,'load preview and initialize test saves')
        page.goto(BASE+'/index.html?testspeed=256',wait_until='domcontentloaded')
        page.wait_for_function('!!window.Battle?.neutralTraining')
        page.evaluate('({key,normalKey,normal})=>{localStorage.setItem(normalKey,normal);localStorage.setItem(key,JSON.stringify({chars:[],hardcoreTold:true,sound:false,compAll:false,allSpecs:false}));}',{'key':KEY,'normalKey':NORMAL_KEY,'normal':NORMAL})
        page.reload(wait_until='domcontentloaded')
        stage(page,'create character through UI')
        create(page,cls)
        initial=saved(page)['chars'][0]
        assert initial['cls']==cls and initial['autoSpec15']['version']==1
        roll=initial['autoSpec15']['roll']
        assert 0<=roll<1 and initial['autoSpec15']['chosen'] is None
        hero_id=initial['id']
        # Desktop covers the whole training path (start, live battle at 9 = last training level, spec window at 10 and its reload);
        # mobile checks layout at the first and last training level and at 10. Slot logic for every level is in test_neutral_training*.cjs.
        pick=page.evaluate('(cls)=>{const k=Object.keys(Battle.CLASSES[cls].specs);return k[k.length-1];}',cls); picked=False
        for level in ([1,9,10,10] if label=='desktop' else [1,9,10]):
            page._neutral_case['ownLevel']=level
            stage(page,'set test XP and reload')
            level_fixture(page,level)
            stage(page,'enter world and open hero screen')
            enter(page,hero_id,pick if level>=10 and not picked else None,str(folder/'spec-pick.png'))
            if level>=10:
                if picked:
                    page.wait_for_timeout(700); expect(page.locator('#az-specpick:visible')).to_have_count(0)
                picked=True
            stage(page,'verify saved identity XP money items and gear')
            hero=saved(page)['chars'][0]
            assert hero['id']==hero_id and hero['autoSpec15']['roll']==roll
            assert hero['hxp']['me']==page.evaluate('(level)=>Battle.xpAt(level)',level)
            for field in ['money','items','gear']:
                assert hero.get(field,{ } if field!='money' else 0)==initial.get(field,{ } if field!='money' else 0),(field,hero,initial)
            stage(page,'verify visible skill book')
            before_skills=page.evaluate('(key)=>localStorage.getItem(key)',KEY)
            # Slice 1 step 3 (D3, D7): skills live in the «Умения» tab as a skill book, not in «Герой».
            expect(page.locator('#w-hero details.sk, #w-hero [data-neutral-training]')).to_have_count(0)
            page.locator('#bnav [data-tab="book"]').click()
            book=page.locator('#w-book:visible [data-book-of="me"]')
            expect(book).to_have_count(1)
            stage(page,'verify training slots or level-10 specialization')
            def tiles():
                out={}
                for tab in ['main','passive']:
                    book.locator(f'[data-book-tab="{tab}"]').click()
                    for t in book.locator('[data-book-skill]').evaluate_all("ns=>ns.map(n=>({id:n.dataset.bookSkill,locked:n.classList.contains('az-book-locked'),text:n.textContent}))"):
                        out[t['id']]=t
                book.locator('[data-book-tab="main"]').click()
                return out
            if level<10:
                assert hero['autoSpec15']['chosen'] is None
                expect(book).to_contain_text('без специализации')
                slots=page.evaluate('({cls,level})=>Battle.neutralTraining.slots(cls,level).concat(Battle.skillBook.outside(cls,level).map(d=>({id:d.id,name:d.name,unlockLevel:d.level,available:level>=d.level})))',{'cls':cls,'level':level})
                got=tiles()
                assert sorted(k for k in got if k!='auto' and not (k[:1]=='p' and k[1:].isdigit()))==sorted(s['id'] for s in slots),(sorted(got),slots)  # CLASS-01: warrior and priest have the whole Classic trainer list; p<N> are whole-fight effect tiles (step 4: priest ids start with p too)
                for slot in slots:
                    t=got[slot['id']]
                    assert t['locked']==(not slot['available']) and slot['name'] in t['text'],(slot,t)
                    if not slot['available']:
                        assert ('с '+str(slot['unlockLevel'])+' ур.') in t['text'],(slot,t)
                assert book.evaluate('(e)=>e.scrollWidth<=e.clientWidth+1'),'Horizontal book overflow'
                expect(page.locator('#w-hero [data-arms-panel]')).to_have_count(0)
            else:
                expect(book).not_to_contain_text('без специализации')
                assert hero['autoSpec15']['chosen']==pick and hero['specs']['me']==pick,hero
            if level in [1,9,10]:
                page.screenshot(path=str(folder/f'level-{level}.png'),full_page=True)
            stage(page,'verify skill book inspection did not write saves')
            assert page.evaluate('(key)=>localStorage.getItem(key)',KEY)==before_skills
            if level==9:
                live_battle(page,cls,folder)
            stage(page,'verify ordinary save isolation')
            assert page.evaluate('(key)=>localStorage.getItem(key)',NORMAL_KEY)==NORMAL
            checks.append({'ownLevel':level,'chosen':hero['autoSpec15']['chosen']})
        assert not errors,errors
        status='passed'
    except Exception:
        detail=traceback.format_exc()
        print(json.dumps({'event':'case_failed',**page._neutral_case,'step':getattr(page,'_neutral_step','unknown'),'pageErrors':errors},ensure_ascii=False),flush=True)
        print(detail,flush=True)
        (folder/'failure.txt').write_text(detail,encoding='utf-8')
        raise
    finally:
        (folder/'result.json').write_text(json.dumps({'status':status,'sourceCommit':os.environ.get('SOURCE_COMMIT'),'viewport':label,'class':cls,'checks':checks,'failedStep':getattr(page,'_neutral_step',None) if status!='passed' else None,'pageErrors':errors,'scope':'Chromium desktop/mobile emulation. Actual creation, entry, visible main-screen skills, native polygon fight and tooltips. XP injected into test saves, onboarding skipped, remote assets blocked. No earned-XP grind, physical mobile/Safari, old-save migration or ordinary-mode browser acceptance.'},ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
        try:
            if status!='passed':
                page.screenshot(path=str(folder/'failure.png'),full_page=True)
        finally:
            if trace:
                context.tracing.stop(path=str(folder/'trace.zip'))
            context.close()
    print(json.dumps({'viewport':label,'class':cls,'status':status,'checks':checks},ensure_ascii=False),flush=True)


def both_viewports():
    """Without NEUTRAL_VIEWPORT: desktop and mobile at once, each its own process, browser and server."""
    ROOT.mkdir(parents=True,exist_ok=True)
    logs={v:ROOT/f'output-{v}.txt' for v in ('desktop','mobile')}  # files, not pipes: a pipe nobody reads yet fills up and the test dies on print
    procs={}
    for v,log in logs.items():
        with log.open('w',encoding='utf-8') as out: procs[v]=subprocess.Popen([sys.executable,__file__],env={**os.environ,'NEUTRAL_VIEWPORT':v},stdout=out,stderr=subprocess.STDOUT)
    failed=False
    for v,proc in procs.items():
        failed=proc.wait()!=0 or failed
        print(logs[v].read_text(encoding='utf-8'),end='',flush=True)
    sys.exit(1 if failed else 0)


failures=[]
VIEWPORT=os.environ.get('NEUTRAL_VIEWPORT','')  # CI shard: 'desktop' or 'mobile'; empty = both (default)
if VIEWPORT not in ('','desktop','mobile'): raise SystemExit('NEUTRAL_VIEWPORT must be desktop or mobile')
if not VIEWPORT and Path(sys.argv[0]).name==Path(__file__).name:  # not from test_neutral_training_combined.py, which rewrites this file
    server.shutdown(); both_viewports()
CASES=len(CLASSES)*(1 if VIEWPORT else 2)
try:
    with sync_playwright() as p:
        browser=p.chromium.launch()
        try:
            for label,options in [('desktop',{'viewport':{'width':1280,'height':900}}),('mobile',dict(p.devices['iPhone 13']))]:
                if VIEWPORT and label!=VIEWPORT: continue
                for cls in CLASSES:
                    try:
                        run_case(browser,label,options,cls)
                    except Exception:
                        failure={'viewport':label,'class':cls,'error':traceback.format_exc()}
                        failures.append(failure)
                        print(json.dumps({'event':'case_exception',**failure},ensure_ascii=False),flush=True)
        finally:
            browser.close()
finally:
    server.shutdown()
ROOT.mkdir(parents=True,exist_ok=True)
(ROOT/f'summary-{VIEWPORT or "both"}.json').write_text(json.dumps({'sourceCommit':os.environ.get('SOURCE_COMMIT'),'cases':CASES,'failures':failures},ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
if failures:
    raise SystemExit(f'{len(failures)} of {CASES} browser cases failed; see artifacts')
