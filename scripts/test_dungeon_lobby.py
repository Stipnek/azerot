import json
from playwright.sync_api import sync_playwright
from browser_test_page import light_preview, serve

hero={'id':'lobby-test','name':'Проверка','race':'human','cls':'warrior','level':20,'hxp':{'me':20000,'gpriest':20000,'gmage':20000},'party':['me'],'specs':{'me':'prot','gpriest':'holy','gmage':'frost'},'items':{},'gear':{},'money':0,'q':{},'zone':'westfall','at':'sentinel','intro':{'westfall':1,'elwynn':1},'onboarding':False,'tav':{'st':0,'coll':{'gpriest':{'cls':'priest','sp':'holy','br':1,'r':1,'k':1,'n':'Priest','race':'human'},'gmage':{'cls':'mage','sp':'frost','br':1,'r':1,'k':1,'n':'Mage','race':'human'}}}}
key='azeroth-arms-hero-v1'
saved={'chars':[hero],'cur':'lobby-test','hardcoreTold':True,'compAll':False,'sound':False}
server = serve(light_preview())
try:
    with sync_playwright() as p:
        browser=p.chromium.launch()
        try:
            context=browser.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
            page=context.new_page()
            errors=[]
            page.on('pageerror',lambda e:errors.append(str(e)))
            page.add_init_script('localStorage.setItem('+json.dumps(key)+','+json.dumps(json.dumps(saved,ensure_ascii=False))+');')
            page.goto('http://127.0.0.1:%d/?testspeed=256' % server.server_port,wait_until='load',timeout=90000)
            page.locator('#sel-enter').click(timeout=30000)
            page.locator('#dm-map-entry').wait_for(state='visible',timeout=30000)
            assert page.locator('#free-deadmines-entry').count()==0
            box=page.locator('#dm-map-entry').bounding_box()  # the round dungeon icon of the WoW map: easy to press, 1:1
            assert box['width']>=44 and abs(box['width']-box['height'])<0.5, box
            covered=page.evaluate("()=>{const r=document.getElementById('dm-map-entry').getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;return [...document.querySelectorAll('#map .town')].filter(t=>{const b=t.getBoundingClientRect();return b.left<x+15&&b.right>x-15&&b.top<y+15&&b.bottom>y-15}).map(t=>t.textContent)}")
            assert not covered, covered  # the icon (32 px, soft edge) lies on no name of a place
            page.locator('#dm-map-entry').click()
            lobby=page.locator('#dm-lobby[open]')
            lobby.wait_for()
            assert page.locator('#battle').is_hidden()
            assert '10 основных боёв' in lobby.inner_text()
            assert lobby.locator('[data-dm-bosses] li').count()==12
            assert lobby.locator('[data-dm-loot] details').count()==8
            assert lobby.locator('[data-dm-loot] p').count()==63  # LOOT-03: every item of the Classic tables by room (6+10+6+8+7+8+6+12)
            text=lobby.locator('[data-dm-loot]').text_content()
            assert "Молот Рак'Зора" in text and 'Шанс 95%' in text, text[:300]
            assert lobby.locator('[data-dm-loot] img.az-item-icon').count()==63
            lobby.locator('[data-dm-add]').click()
            picker=page.locator('.compbag-pick[open]')
            picker.locator('[data-candidate="gpriest"]').click()
            page.wait_for_function('key=>JSON.parse(localStorage.getItem(key)).chars[0].party.join()==="me,gpriest"',arg=key)
            lobby.locator('[data-dm-slot="1"]').click()
            picker.locator('[data-candidate="gmage"]').click()
            page.wait_for_function('key=>JSON.parse(localStorage.getItem(key)).chars[0].party.join()==="me,gmage"',arg=key)
            assert page.locator('#battle').is_hidden()
            assert '2 полных отдыха' in ' '.join(lobby.locator('.az-dm-meta').text_content().split()) and 'С водой мага' in lobby.locator('.az-dm-meta').text_content()  # class features: +1 rest
            lobby.locator('header button').click()
            assert page.locator('#battle').is_hidden()
            page.locator('#dm-map-entry').click()
            page.evaluate('Math.random=()=>0.99')
            lobby.locator('[data-dm-start]').click()
            page.locator('#battle').wait_for(state='visible',timeout=30000)
            assert 'Шахта' in page.locator('#room').inner_text()
            assert not errors,errors
            print('Dungeon lobby Chromium test passed: persistent map entry without quests, no service start, boss/loot data, add/replace/save party, close without battle, explicit start.')
            context.close()
        finally:
            browser.close()
finally:
    server.shutdown()
    server.server_close()
