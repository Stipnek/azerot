"""Hero creation and the choice of a hero (owner 2026-12-24). Real built game (preview/index.html), Chromium, isolated synthetic saves.
Checks in five phone sizes, portrait and landscape: every button of the three steps is on the screen, at least 44 px and not covered by
another one, no word is cut; the Horde is grey and only says that it is in development; the gender and the look are kept in the save and stand
on the hero screen; a hero made before the choice keeps the gallery of the class. Not covered: Safari, physical devices."""
from playwright.sync_api import sync_playwright
from browser_test_page import light_preview, serve, settle, until

KEY = 'azeroth-arms-hero-v1'
SIZES = [(320, 568), (384, 740), (430, 932), (740, 360), (568, 320)]
srv = serve(light_preview())
URL = 'http://127.0.0.1:%d/index.html?testspeed=256' % srv.server_port
LOOK = '''()=>{const bad=[],seen=e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&getComputedStyle(e).visibility!=='hidden'};
  for(const e of document.querySelectorAll('#create button,#create input,#select button,#fsb,#settings-open')){if(!seen(e))continue;
    e.scrollIntoView({block:'nearest'});const r=e.getBoundingClientRect(),name=(e.innerText||e.getAttribute('aria-label')||e.id).trim().replace(/\\s+/g,' ');
    if(r.left<-1||r.right>innerWidth+1||r.top<-1||r.bottom>innerHeight+1)bad.push('off the screen: '+name);
    if(Math.min(r.width,r.height)<43.5&&e.tagName==='BUTTON')bad.push('small: '+name+' '+Math.round(r.width)+'x'+Math.round(r.height));
    if(e.scrollWidth>e.clientWidth+1)bad.push('cut: '+name);
    const top=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);if(!top||!e.contains(top)&&!top.contains(e))bad.push('covered: '+name);}
  return bad}'''


def hero(pg):
    return pg.evaluate('(k)=>JSON.parse(localStorage.getItem(k)).chars[0]', KEY)


try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        for w, h in SIZES:
            c = b.new_context(viewport={'width': w, 'height': h}, is_mobile=True, has_touch=True)
            pg = c.new_page(); errors = []
            pg.on('pageerror', lambda e: errors.append(str(e)))

            def look(where):
                pg.wait_for_timeout(250)
                assert not (bad := pg.evaluate(LOOK)), (w, h, where, bad)
            pg.goto(URL, wait_until='domcontentloaded'); pg.wait_for_function('!!window.Battle', timeout=120000)
            pg.evaluate("()=>{document.getElementById('settings-open').hidden=false}"); pg.locator('#create').wait_for(); look('race')
            # the Horde: a grey card, a tap only opens the message
            horde = pg.locator('[data-faction=horde]'); assert horde.get_attribute('aria-disabled') == 'true'
            horde.tap(force=True); box = pg.locator('#cr-horde'); box.wait_for()
            assert 'Орда пока недоступна' in box.inner_text(); box.locator('button').tap(); assert not settle(pg).locator('#cr-horde').is_visible()
            # the window about a people: the page under it does not scroll until it is closed
            still = lambda: pg.evaluate("()=>document.body.classList.contains('skillinfo-open')&&getComputedStyle(document.body).overflowY==='hidden'")
            pg.locator('#cr-page [data-skillinfo-kind=race]').tap(); pg.locator('#skillinfo-dialog').wait_for(); assert still(); pg.locator('[data-skillinfo-close]').tap(); until(pg, lambda: not still(), 'the page scrolls again')
            pg.locator('#cr-go').tap(); look('class')
            assert not pg.locator('#cr-factions').is_visible()
            pg.locator('[data-crcls=mage]').tap(); pg.locator('#cr-go').tap(); look('look and name')
            assert pg.locator('#cr-stage .faction-slide').count() == 0
            # the gender keeps the number of the look; the arrows go round
            first = pg.locator('#cr-stage .az-look img').get_attribute('src')
            pg.locator('.az-look-btn.next').tap(); pg.locator('[data-gender=female]').tap()
            assert pg.locator('[data-gender=female]').get_attribute('aria-pressed') == 'true' and '2 / 5' in pg.locator('.az-look-n').text_content()
            pg.locator('.az-look-btn.prev').tap(); pg.locator('.az-look-btn.prev').tap()
            assert '5 / 5' in pg.locator('.az-look-n').text_content() and pg.locator('#cr-stage .az-look img').get_attribute('src') != first
            figure = pg.locator('#cr-stage .az-look img').get_attribute('src')
            pg.locator('#cr-name').fill('Новичок'); pg.locator('#cr-go').tap(); pg.locator('#select').wait_for()
            made = hero(pg); assert (made['cls'], made['gender'], made['look']) == ('mage', 'female', 'female-5'), made
            look('heroes'); assert pg.locator('#sel-stage .az-look img').get_attribute('src') == figure and pg.locator('#sel-stage .charsel-slide').count() == 0
            pg.reload(wait_until='domcontentloaded'); pg.wait_for_function('!!window.Battle', timeout=120000); pg.locator('#select').wait_for()
            assert (hero(pg)['gender'], hero(pg)['look']) == ('female', 'female-5')
            pg.wait_for_function('(s)=>document.querySelector("#sel-stage .az-look img")?.getAttribute("src")===s', arg=figure)
            if w == 384:  # a hero of an old save has no look: the gallery stays
                pg.evaluate('(k)=>{const s=JSON.parse(localStorage.getItem(k));delete s.chars[0].gender;s.chars[0].look={};localStorage.setItem(k,JSON.stringify(s))}', KEY)
                pg.reload(wait_until='domcontentloaded'); pg.locator('#sel-stage .charsel-slide[data-cinema-active=true]').wait_for(timeout=60000)
                assert pg.locator('#sel-stage .az-look').count() == 0
            assert not errors, errors
            print(w, h, 'ok', flush=True); c.close()
        b.close()
    print('Hero creation browser test passed: %d sizes, the Horde message, the gender and the look in the save and on the hero screen.' % len(SIZES))
finally:
    srv.shutdown(); srv.server_close()
