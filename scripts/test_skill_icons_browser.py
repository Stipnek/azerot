"""Owner 2026-12-02: every skill, passive and auto-attack has a Classic WoW icon, always and for everyone.
Combined build, Chromium, isolated synthetic saves: for every class and spec at levels 10 and 30 open the skill book (all sections)
the hero tab and the pet and trap choice in «Отряд», and fail on any tile or row without an image (emoji or ✦ placeholders). Not a check of which icon is right."""
import functools, http.server, json, threading
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory='preview'))
threading.Thread(target=srv.serve_forever,daemon=True).start()
URL='http://127.0.0.1:%d/combined.html?testspeed=256'%srv.server_port  # заставка входа в мир и бои на тестовой скорости (script-06/230)
RACE={'warrior':'human','paladin':'dwarf','druid':'nelf','hunter':'dwarf','rogue':'gnome','priest':'human','mage':'gnome','warlock':'human'}
SCAN="""()=>{const out=[];for(const t of ['main','passive','race']){const b=document.querySelector('#w-book [data-book-tab="'+t+'"]');if(!b)continue;b.click();
 document.querySelectorAll('#w-book .az-book-tile').forEach(n=>{if(!n.querySelector('.az-book-ic img'))out.push(n.querySelector('b').textContent+' ['+n.dataset.bookSkill+'] '+n.querySelector('.az-book-ic').textContent.trim())});}
 document.querySelectorAll('#w-hero .sklist li, #w-hero [data-cpet] ~ * li, #w-hero li').forEach(li=>{if(!li.querySelector('img'))out.push('HERO: '+li.textContent.trim().slice(0,40))});return out;}"""
found={}
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':412,'height':915})
    pg.route('https://**/*',lambda r:r.abort())
    pg.goto(URL,wait_until='load',timeout=180000)
    specs=pg.evaluate("()=>Object.fromEntries(Object.keys(Battle.CLASSES).map(c=>[c,Object.keys(Battle.CLASSES[c].specs)]))")
    for cls,sl in specs.items():
        for sp in sl:
            for lv in (10,30):
                pg.evaluate("""(a)=>{const h={id:'ic',name:'Иконка',race:a.race,cls:a.cls,level:a.lv,xpCurve:2,hxp:{me:Battle.xpAt(a.lv)},party:['me'],specs:{me:a.sp},
                  autoSpec15:{roll:0,chosen:a.lv>=10?a.sp:null},armsTalents:{},items:{},gear:{},money:0,q:{},zone:'elwynn',at:'goldshire',intro:{elwynn:1},onboarding:false,starterKit:1,tav:{st:0,coll:{}}};
                  localStorage.clear();localStorage.setItem('azeroth-arms-hero-v1',JSON.stringify({chars:[h],cur:'ic',hardcoreTold:true,sound:false,compAll:false}));}""",{'cls':cls,'sp':sp,'lv':lv,'race':RACE[cls]})
                pg.reload(wait_until='load'); pg.locator('#pa-enter').click(); pg.locator('#sel-enter').click()
                pg.locator('#bnav [data-tab="hero"]').click(); pg.wait_for_timeout(200)
                hero=pg.evaluate("()=>[...document.querySelectorAll('#w-hero li')].filter(li=>!li.querySelector('img')).map(li=>'HERO: '+li.textContent.trim().slice(0,50))")
                pg.locator('#bnav [data-tab="party"]').click(); pg.wait_for_timeout(200)  # pet and trap choice live in «Отряд» (owner 2026-12-17)
                hero+=pg.evaluate("()=>[...document.querySelectorAll('[data-prep] li, [data-prep] [role=radio]')].filter(n=>!n.querySelector('img')).map(n=>'PREP: '+n.textContent.trim().slice(0,50))")
                pg.locator('#bnav [data-tab="book"]').click(); pg.wait_for_timeout(200)
                miss=pg.evaluate(SCAN.replace("document.querySelectorAll('#w-hero .sklist li, #w-hero [data-cpet] ~ * li, #w-hero li').forEach(li=>{if(!li.querySelector('img'))out.push('HERO: '+li.textContent.trim().slice(0,40))});",""))+hero
                for m in miss: found.setdefault(m,[]).append('%s:%s:%d'%(cls,sp,lv))
    b.close()
assert not found, 'Without an icon:\n' + '\n'.join(k + ' <- ' + ', '.join(v[:4]) for k, v in sorted(found.items()))
print('Skill icons: every book tile and hero row has an image for all classes and specs at 10 and 30.')
