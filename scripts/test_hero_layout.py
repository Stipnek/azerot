"""Chromium regression for the exact combined build; no production saves/network art."""
import functools, hashlib, http.server, json, subprocess, threading, traceback
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

OUT=Path('test-results/hero-layout')
KEY='azeroth-arms-hero-v1'
NORMAL='azeroth-ab-setup-v5'
MARKER='{"chars":[],"marker":"KEEP_NORMAL_HERO_UI"}'
VIEWS={'narrow':(320,640),'phone':(390,844),'wide':(1280,800)}
PROFILES=[('warrior','arms',15),('warrior','arms',30),('mage','fire',15)]

def run(browser,url,label,size,profile,identity):
 cls,spec,level=profile
 out=OUT/f'{label}-{cls}-{level}';out.mkdir(parents=True,exist_ok=True)
 ctx=browser.new_context(viewport=dict(zip(('width','height'),size)),has_touch=label!='wide')
 ctx.tracing.start(screenshots=True,snapshots=True,sources=True)
 page=ctx.new_page();page.set_default_timeout(15000)
 errors=[];result=dict(identity=identity,viewport=size,profile=profile,status='failed')
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.route('https://**/*',lambda r:r.abort())
 page.route('**/favicon.ico',lambda r:r.fulfill(status=204,body=''))
 snapshot=lambda:page.evaluate('ks=>ks.map(k=>localStorage.getItem(k))',[KEY,NORMAL])
 try:
  page.goto(url,wait_until='domcontentloaded',timeout=90000)
  page.wait_for_function('!!(window.Battle&&Battle.armsIntegrated)')
  page.evaluate("""({key,normal,marker,cls,spec,level})=>{
   const h={id:'hero-ui',name:'UI регрессия',cls,race:'human',level,xpCurve:2,hxp:{me:Battle.xpAt(level)},
    specs:{me:spec,[cls]:spec},party:['me'],armsTalents:{},items:{},gear:{},money:0,q:{},
    zone:'elwynn',at:'goldshire',intro:{elwynn:1},onboarding:false,tav:{st:0,coll:{}}};
   localStorage.setItem(normal,marker);localStorage.setItem(key,JSON.stringify({chars:[h],cur:h.id,hardcoreTold:true,sound:false,compAll:false}));
  }""",dict(key=KEY,normal=NORMAL,marker=MARKER,cls=cls,spec=spec,level=level))
  page.reload(wait_until='domcontentloaded')
  expect(page.locator('#pa-entry')).to_have_attribute('data-state','ready')
  page.locator('#pa-enter').click();page.locator('#sel-enter').click()
  page.locator('#bnav [data-tab="hero"]').click()
  overview=page.locator('#w-hero > .az-hero-content:not(.az-hero-gear):visible')
  expect(overview).to_have_count(1);saved=snapshot()
  # Slice 1 step 3 (D3, В41): skills are in the «Умения» tab, not in «Герой».
  expect(overview.locator('details.sk')).to_have_count(0)
  order=overview.evaluate("""e=>[...e.children].map(n=>n.querySelector('.hstats')?'stats':n.querySelector('details.sk')?'skills':n.querySelector('.sect')?.textContent==='Специализация'?'spec':'other')""")
  # Owner 2026-12-04: no spec block in «Герой» (it made the tab shift on phones); the selector is in the «Умения» header, above the tabs.
  assert order[0]=='stats' and 'spec' not in order,order
  expect(page.locator('#w-hero [data-spec-switch], #w-hero [data-spec-pick]')).to_have_count(0)
  page.locator('#bnav [data-tab="book"]').click()
  book=page.locator('#w-book:visible');expect(book).to_have_count(1)
  expect(book.locator('[data-spec-switch="book"] [data-spec-pick]')).to_have_count(len(page.evaluate('c=>Object.keys(Battle.CLASSES[c].specs)',cls)))
  assert book.evaluate("e=>{const s=e.querySelector('[data-spec-switch=book]'),t=e.querySelector('.az-book-tabs');return !!(s&&t&&s.compareDocumentPosition(t)&Node.DOCUMENT_POSITION_FOLLOWING)}"),'selector above the book tabs'
  # Sector 2 (D7): the skill book. Sections; every skill tile opens a card with «У нас» and, for a skill the hero chooses to use, «Когда применяет».
  tabs=book.locator('[data-book-tab]').evaluate_all('ns=>ns.map(n=>n.dataset.bookTab)')
  # Owner 2026-12-02: «Таланты» only when the talent window can be opened (warrior 15+ here; mage has no tree yet).
  # Owner 2026-12-05: «Все» first (active, then passive, then racial), «Основные» → «Активные», no «По ситуации» (WoW had no such section).
  assert tabs==['all','main','passive','race']+(['talents'] if Path('src/talents/%s.json'%cls).exists() else []),tabs  # классы с деревьями талантов 1.12 (src/talents)
  assert book.locator('[data-book-tab="main"]').inner_text().startswith('Активные')
  expect(book.locator('[data-book-tab="all"]')).to_have_attribute('aria-pressed','true')
  all_ids=book.locator('[data-book-skill]').evaluate_all('ns=>ns.map(n=>n.dataset.bookSkill)')
  locked=set(book.locator('.az-book-locked[data-book-skill]').evaluate_all('ns=>ns.map(n=>n.dataset.bookSkill)'))
  assert 'ситуац' not in book.inner_text().lower()
  ids=[]
  for tab in ['main','passive','race']:
   book.locator(f'[data-book-tab="{tab}"]').click()
   expect(book.locator(f'[data-book-tab="{tab}"]')).to_have_attribute('aria-pressed','true')
   ids+=book.locator('[data-book-skill]').evaluate_all('ns=>ns.map(n=>n.dataset.bookSkill)')
  # owner 2026-12-27: learned skills first (active, then passive, then racial), the locked ones after them
  learned=[i for i in ids if i not in locked]
  assert all_ids[:len(learned)]==learned and sorted(all_ids)==sorted(ids),('«Все» = learned: active, passive, racial; then locked',all_ids,ids)
  pc=size[0]>=1000 and size[1]>=600  # a computer: the text of a skill beside the list, the equipment on «Герой»
  card=page.locator('.az-book-side' if pc else '#az-skill-card')
  for sid in [i for i in ids if not i.startswith('p') and i not in ('auto','race-passive')][:3]+['auto']:
   for tab in ['main','passive','race']:
    book.locator(f'[data-book-tab="{tab}"]').click()
    if book.locator(f'[data-book-skill="{sid}"]').count():break
   book.locator(f'[data-book-skill="{sid}"]').click();expect(card).to_be_visible()
   text=card.inner_text();assert 'У нас' in text and ('Когда применяет' in text)==(sid!='auto'),text  # the auto-attack goes by itself: no «когда» (owner 2026-12-26)
   assert all(x.strip() not in ('','—') for x in card.locator('h3 + p').all_inner_texts()),('an empty section',sid)
   if cls=='warrior' and sid!='auto':assert 'В WoW Classic' in text,('warrior Classic note',sid)
   if not pc:card.get_by_role('button',name='Закрыть',exact=True).click();expect(card).to_be_hidden()
  if cls=='warrior':
   book.locator('[data-book-tab="talents"][data-tw-launch]').click();expect(page.locator('dialog.az-talents')).to_be_visible();page.locator('dialog.az-talents [data-tw-close]').first.click()  # one tap opens the window (owner 2026-12-31)
   book.locator('[data-book-tab="main"]').click()
  assert page.locator('#w-book').evaluate('e=>e.scrollWidth<=e.clientWidth'),'Horizontal clipping in the book'
  expect(overview.locator('[data-arms-panel]')).to_have_count(0)
  expect(overview.locator('.hstats').locator('..').locator(':scope > p.hint')).to_have_count(0)
  assert page.locator('#w-hero').evaluate('e=>e.scrollWidth<=e.clientWidth'),'Horizontal clipping'
  actual=[]
  for tab in ['main','passive']:
   book.locator(f'[data-book-tab="{tab}"]').click()
   actual+=book.locator('[data-book-skill]').evaluate_all("ns=>ns.filter(n=>!/^(auto|p\\d+)$/.test(n.dataset.bookSkill)).map(n=>({id:n.dataset.bookSkill,available:String(!n.classList.contains('az-book-locked'))}))")
  book.locator('[data-book-tab="main"]').click()
  expected=page.evaluate("""({cls,spec,level})=>(cls==='warrior'?Battle.armsIntegrated.slots(level,{},true):Battle.abilityProgression.slots(cls,spec,level).slice().sort((x,y)=>(x.unlockLevel||0)-(y.unlockLevel||0)).concat((t=>t?t.slots(level,t.line(level)):[])(Battle.specTalents.rules(cls,spec)))).map(s=>({id:s.id,available:String(s.available)})).concat(Battle.skillBook.outside(cls,level).map(d=>({id:d.id,available:String(level>=d.level)})))""",dict(cls=cls,spec=spec,level=level))
  key=lambda x:x['id'];assert sorted(actual,key=key)==sorted(expected,key=key),(actual,expected)
  page.locator('#bnav [data-tab="hero"]').click();expect(overview).to_have_count(1)
  trigger=overview.get_by_role('button',name='Подробно',exact=True)
  helpd=page.locator('#w-hero dialog[aria-label="Подробно о характеристиках"]')
  trigger.scroll_into_view_if_needed()
  geometry=lambda:overview.locator('.hstats').evaluate('e=>{const r=e.getBoundingClientRect();return [r.x,r.y,r.width,r.height,scrollX,scrollY]}')
  before=geometry()
  for escape in [False,True]:
   trigger.click();expect(helpd).to_be_visible()
   assert helpd.evaluate('d=>d.open&&d.matches(":modal")')
   assert helpd.locator('p.hint').count()>0
   close=helpd.get_by_role('button',name='Закрыть',exact=True)
   expect(close).to_be_focused()
   if escape:page.keyboard.press('Escape')
   else:close.click()
   expect(helpd).to_be_hidden();expect(trigger).to_be_focused()
   after=geometry();assert all(abs(a-b)<=1 for a,b in zip(before,after)),(before,after)
   assert snapshot()==saved,'Read-only help wrote saves'
  expect(overview.get_by_role('button',name='Дополнительные сведения',exact=True)).to_have_count(0)  # sector 2: removed (owner list А)
  expect(overview.locator('[data-tw-launch]')).to_have_count(0)  # owner 2026-12-02: talents live in «Умения» and «Отряд», not «Герой»
  if pc:expect(page.locator('#w-hero .az-hero-gear .az-cf-wrap')).to_be_visible()
  else:
   page.locator('#w-hero').get_by_role('button',name='Экипировка',exact=True).click()
   gear=page.locator('dialog.az-full-gear[open]');expect(gear).to_be_visible()
   gear.get_by_role('button',name='Назад к герою',exact=True).click();expect(gear).to_have_count(0)
  expect(overview.locator('.hstats')).to_be_visible()
  assert snapshot()==saved and snapshot()[1]==MARKER,'UI wrote isolated or normal saves'
  assert not errors,errors
  result['status']='passed'
 except Exception:
  result['failure']=traceback.format_exc()
 finally:
  result['pageErrors']=errors
  result['scope']='Combined Chromium UI; isolated seeded saves; HTTPS blocked. Not combat, migration, live-artwork, Safari or real-device acceptance.'
  (out/'result.json').write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding='utf-8')
  try:page.screenshot(path=str(out/'final.png'),full_page=True)
  finally:
   try:ctx.tracing.stop(path=str(out/'trace.zip'))
   finally:ctx.close()
 return result

def main():
 OUT.mkdir(parents=True,exist_ok=True)
 raw=Path('preview/combined.html').read_bytes()
 manifest=json.loads(Path('preview/combined-build.json').read_text(encoding='utf-8'))
 sha=subprocess.check_output(['git','rev-parse','HEAD'],text=True).strip()
 digest=hashlib.sha256(raw).hexdigest()
 assert manifest['sourceCommit']==sha and manifest['sha256']['combined.html']==digest,'Build identity mismatch'
 identity=dict(sourceCommit=sha,combinedSha256=digest)
 server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(http.server.SimpleHTTPRequestHandler,directory='preview'))
 threading.Thread(target=server.serve_forever,daemon=True).start();results=[]
 try:
  with sync_playwright() as p:
   browser=p.chromium.launch()
   try:
    for label,size in VIEWS.items():
     for profile in PROFILES:results.append(run(browser,f'http://127.0.0.1:{server.server_port}/combined.html?testspeed=256',label,size,profile,identity))
   finally:browser.close()
 finally:server.shutdown();server.server_close()
 (OUT/'summary.json').write_text(json.dumps(results,ensure_ascii=False,indent=2),encoding='utf-8')
 for r in results:
  if r['status']!='passed':print('FAILED',r['profile'],r['viewport'],r.get('failure','')[-1500:],flush=True)
 assert len(results)==9 and all(r['status']=='passed' for r in results),'Hero UI regressions failed; inspect diagnostics'

if __name__=='__main__':main()
