"""Owner 2026-12-05 (screenshot of «Умения»): the skill book tab did not scroll — #w-book had no own scroll like #w-hero — and
the last row stayed under the bottom menu; tiles must be even (one height). Combined build, synthetic save (dwarf priest 2)."""
import functools, http.server, threading
from playwright.sync_api import sync_playwright, expect
KEY='azeroth-arms-hero-v1'; NORMAL='azeroth-ab-setup-v5'
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(http.server.SimpleHTTPRequestHandler,directory='preview'))
threading.Thread(target=srv.serve_forever,daemon=True).start()
url='http://127.0.0.1:%d/combined.html?testspeed=256'%srv.server_port
with sync_playwright() as p:
    b=p.chromium.launch()
    for vp in [(360,780),(412,915),(1280,800)]:
        ctx=b.new_context(viewport={'width':vp[0],'height':vp[1]},has_touch=vp[0]<700); page=ctx.new_page(); page.set_default_timeout(20000); err=[]
        page.on('pageerror',lambda e:err.append(str(e)))
        page.route('https://**/*',lambda r:r.abort())
        page.goto(url,wait_until='domcontentloaded',timeout=90000); page.wait_for_function('!!(window.Battle&&Battle.armsIntegrated)')
        page.evaluate("""({key,normal})=>{const level=2,cls='priest';const h={id:'bk',name:'Кулл',cls,race:'dwarf',level,xpCurve:2,hxp:{me:Battle.xpAt(level)},specs:{},party:['me'],armsTalents:{},items:{},gear:{},money:271,q:{},zone:'elwynn',at:'goldshire',intro:{elwynn:1},onboarding:false,tav:{st:21,coll:{}}};
          localStorage.setItem(normal,'{"chars":[]}');localStorage.setItem(key,JSON.stringify({chars:[h],cur:h.id,hardcoreTold:true,sound:false,compAll:false}));}""",dict(key=KEY,normal=NORMAL))
        page.reload(wait_until='domcontentloaded'); expect(page.locator('#pa-entry')).to_have_attribute('data-state','ready')
        page.locator('#pa-enter').click(); page.locator('#sel-enter').click(); page.locator('#bnav [data-tab="book"]').click()
        expect(page.locator('#w-book .az-book-tile').first).to_be_visible()
        r=page.evaluate("""()=>{const wb=document.getElementById('w-book');[wb,wb.querySelector('.az-skill-book')].forEach(e=>{e.scrollTop=1e6}); /* a computer scrolls the list beside the text */const tiles=[...wb.querySelectorAll('.az-book-tile')];
          const last=tiles[tiles.length-1].getBoundingClientRect(),nav=document.getElementById('bnav').getBoundingClientRect();
          return {n:tiles.length,bottom:last.bottom,nav:nav.top,navShown:!document.getElementById('bnav').hidden,heights:[...new Set(tiles.map(t=>Math.round(t.getBoundingClientRect().height)))],
            icons:[...new Set(tiles.map(t=>{const i=t.querySelector('.az-book-ic').getBoundingClientRect();return Math.round(i.width)+'x'+Math.round(i.height)}))]}}""")
        assert r['n']>=15, r
        assert not r['navShown'] or r['bottom']<=r['nav']+1, ('the last tile scrolls above the bottom menu', vp, r)
        assert len(r['heights'])==1, ('all tiles one height', vp, r)
        assert r['icons']==['40x40'], ('all icons one size', vp, r)
        assert not err, err
        print('ok', vp, r)
        ctx.close()
    b.close()
srv.shutdown()
print('Book scroll passed: «Умения» scrolls to the last row above the menu; tiles and icons are even.')
