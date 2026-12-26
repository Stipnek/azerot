"""Rooms of a dungeon on the screen, for the browser tests of the dungeons: the built game with a synthetic save, one room after another from a shortened
route; every room shows its own client picture (phone or PC) at 45% brightness. Used by test_stockade_browser.py and test_deadmines_browser.py."""
KEY = 'azeroth-arms-hero-v1'
VIEWS = {'phone': {'width': 412, 'height': 915}, 'pc': {'width': 1440, 'height': 810}}
SCENE = """()=>{const p=document.querySelector('.scene-room'),i=p.querySelector('img');return i.complete&&i.naturalWidth?{w:i.naturalWidth,h:i.naturalHeight,filter:getComputedStyle(i).filter+getComputedStyle(p).filter,src:i.currentSrc.length+i.currentSrc.slice(-80)}:null}"""


def enter(pg, hero):
    """The save of `hero` with the party at its level, then the world map tab."""
    pg.evaluate("(d)=>{const h=d.h;h.party.forEach(k=>{h.hxp[k]=Battle.xpAt(h.level)});localStorage.clear();localStorage.setItem(d.k,JSON.stringify({chars:[h],cur:h.id,hardcoreTold:true,sound:false,compAll:true}))}", {'k': KEY, 'h': hero})
    pg.reload(wait_until='load'); pg.locator('#pa-enter').click(); pg.locator('#sel-enter').click(); pg.locator('#bnav [data-tab="map"]').wait_for(timeout=30000)


def check_rooms(playwright, url, kind, hero, rooms, out, look, borrowed=0):
    """look(pg, lobby) checks the lobby once, before the first room; `borrowed` rooms show the picture of another one."""
    b = playwright.chromium.launch(); errors, seen = [], set()
    pg = b.new_context(viewport=VIEWS[kind]).new_page(); pg.on('pageerror', lambda e: errors.append(str(e))); pg.route('https://**/*', lambda r: r.abort())
    pg.goto(url, wait_until='load', timeout=180000)
    for room in rooms:
        enter(pg, hero)
        pg.evaluate("(k)=>{const n=Battle.newRun;Battle.newRun=function(){const r=n.apply(this,arguments);r.rooms=[k];return r}}", room)
        pg.locator('#bnav [data-tab="map"]').click(); pg.locator('#dm-map-entry').click(); lobby = pg.locator('#dm-lobby[open]'); lobby.wait_for()
        if room == rooms[0]:
            look(pg, lobby); pg.screenshot(path=str(out / (kind + '-lobby.png')))
        lobby.locator('[data-dm-start]').click(); pg.locator('.scene-room img').first.wait_for(timeout=30000)
        s = pg.wait_for_function(SCENE, timeout=30000).json_value()
        assert (s['h'] > s['w']) == (kind == 'phone'), (room, s['w'], s['h']); assert 'brightness(0.45)' in s['filter'], (room, s['filter']); seen.add(s['src'])
        pg.wait_for_timeout(300); pg.screenshot(path=str(out / (kind + '-' + room + '.png')))
    assert len(seen) == len(rooms) - borrowed, 'every other room has its own picture'; assert not errors, errors
    b.close(); return kind
