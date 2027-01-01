"""The way to the other continent (owner 2026-12-28: everything as in Classic): the world map has a tab for each continent and opens on the hero's; a ship sails from
Menethil to Auberdine and another from there to Rut'theran, and back; the portal of Darnassus takes no time; a new night elf begins in Shadowglen, an old one stays where he is."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from browser_test_page import game_clock, later, play_for, serve

srv = serve()
URL = 'http://127.0.0.1:%d/combined.html?ambush=0&testspeed=256' % srv.server_port
KEY = 'azeroth-arms-hero-v1'
out = Path('test-results/sea-and-portal'); out.mkdir(parents=True, exist_ok=True)
def hero(zone, at, **o):
    return {'id': 'sea-1', 'name': 'Странник', 'race': 'nelf', 'cls': 'warrior', 'level': 24, 'xpCurve': 2, 'hxp': {}, 'party': ['me'], 'specs': {'me': 'arms'}, 'items': {}, 'gear': {}, 'money': 0, 'q': {}, 'zone': zone, 'at': at,
            'intro': {'elwynn': 1, 'wetlands_route': 1, 'teldrassil': 1, 'darkshore': 1}, 'onboarding': False, 'starterKit': 1, 'tav': {'st': 0, 'coll': {}}, **o}
SAVED = "()=>{const d=JSON.parse(localStorage.getItem('%s'));const c=d.chars.find(c=>c.id===d.cur);return [c.zone,c.at]}" % KEY
STATE = """()=>{const cap=document.querySelector('#wm-cap, #mapui .wcap'),sea=document.querySelector('#wmsheet.walking #wm-map'),e=sea?document.querySelector('#wm-me'):document.querySelector('#me');if(!cap||!e)return null;
 const p=e.parentElement.getBoundingClientRect(),r=e.getBoundingClientRect();return {on:sea?sea.dataset.land:document.querySelector('#map').dataset.zone,cap:cap.textContent,ship:!!document.querySelector('#wm-me .me-flight'),x:(r.left+r.width/2-p.left)/p.width*100,y:(r.top+r.height/2-p.top)/p.height*100}}"""
def enter(b, h, errors):
    pg = game_clock(b.new_context(viewport={'width': 412, 'height': 915}, device_scale_factor=2).new_page()); pg.on('pageerror', lambda e: errors.append(str(e))); pg.route('https://**/*', lambda r: r.abort())
    pg.goto(URL, wait_until='load', timeout=180000)
    pg.evaluate("(d)=>{const h=d.h;h.hxp.me=Battle.xpAt(h.level);localStorage.clear();localStorage.setItem(d.k,JSON.stringify({chars:[h],cur:h.id,hardcoreTold:true,sound:false,compAll:false}))}", {'k': KEY, 'h': h})
    pg.reload(wait_until='load'); pg.locator('#pa-enter').click(); pg.locator('#sel-enter').click(); pg.locator('#bnav [data-tab="map"]').click(); return pg
def sail(pg, land, zone, name):
    pg.locator('[data-wm]').first.click(); pg.locator('[data-wmland="%s"]' % land).click(); pg.evaluate("(z)=>{document.querySelector('[data-wmz=\"'+z+'\"]').click();document.querySelector('[data-zgo]')?.click();}", zone)
    seen = []; idle = 0
    for _ in range(900):
        s = pg.evaluate(STATE); idle = 0 if s else idle + 1
        if idle > 12 and seen: return seen
        if s:
            if not seen or seen[-1][0] != s['on']:
                seen.append((s['on'], [])); later(pg, 700); pg.screenshot(path=str(out / ('%s-%d-%s.png' % (name, len(seen), s['on']))))
            seen[-1][1].append(s)
        later(pg, 60)
    raise AssertionError('the trip did not end: ' + str([z for z, _ in seen]))
try:
    with sync_playwright() as p:
        b = p.chromium.launch(); errors = []
        pg = enter(b, hero('wetlands_route', 'wt_inn'), errors)
        # the tabs: the map opens on the hero's continent, the other one shows its own zones and not him
        pg.locator('[data-wm]').first.click(); look = "()=>[document.querySelector('#wm-map').dataset.land,document.querySelector('[data-wmland][aria-selected=true]').textContent,!!document.querySelector('#wm-me'),document.querySelectorAll('[data-wmz]').length]"
        assert pg.evaluate(look) == ['eastern-kingdoms', 'Восточные королевства', True, 15], pg.evaluate(look)
        assert pg.locator('#wm-lands [data-wmland]').all_inner_texts() == ['Калимдор', 'Восточные королевства'], 'the west on the left, as on the map of Azeroth'
        full = pg.evaluate("()=>Array.from(document.querySelectorAll('.wmx b, .wmz'),e=>(e.getAttribute('aria-label')||e.textContent).split(',')[0])"); assert len(full) == len(set(full)), 'a land is named once'
        over = pg.evaluate("""()=>{const v=[...document.querySelectorAll('.wmz-n, .wmz .mk')].map(e=>[e.closest('.wmz').dataset.wmz,e.getBoundingClientRect()]),o=[];
          v.forEach((a,i)=>v.slice(i+1).forEach(b=>{if(a[0]!==b[0]&&Math.min(a[1].right,b[1].right)-Math.max(a[1].left,b[1].left)>2&&Math.min(a[1].bottom,b[1].bottom)-Math.max(a[1].top,b[1].top)>2)o.push(a[0]+'/'+b[0])}));return o}""")
        assert not over, ('names of the lands lie on each other', over)
        pg.locator('[data-wmland="kalimdor"]').click(); assert pg.evaluate(look) == ['kalimdor', 'Калимдор', False, 3], pg.evaluate(look); later(pg, 300); pg.screenshot(path=str(out / 'kalimdor.png')); pg.locator('#wmclose').click()
        names = pg.evaluate("()=>Array.from(document.querySelectorAll('.wmx b, .wmz'),e=>(e.getAttribute('aria-label')||e.textContent).split(',')[0])"); assert len(names) == len(set(names)), 'a land is named once'
        # Menethil - Auberdine, to the town itself
        seen = sail(pg, 'kalimdor', 'darkshore', 'auberdine'); assert [z for z, _ in seen] == ['eastern-kingdoms', 'kalimdor'], [z for z, _ in seen]; assert pg.evaluate(SAVED) == ['darkshore', 'ds_auberdine'], pg.evaluate(SAVED)
        seen = sail(pg, 'eastern-kingdoms', 'wetlands_route', 'menethil'); assert [z for z, _ in seen] == ['kalimdor', 'eastern-kingdoms'], [z for z, _ in seen]
        # Menethil - Auberdine - Rut'theran - the portal - Dolanaar: by ship, then by air
        seen = sail(pg, 'kalimdor', 'teldrassil', 'there'); assert [z for z, _ in seen] == ['eastern-kingdoms', 'kalimdor', 'teldrassil'], [z for z, _ in seen]
        assert pg.evaluate(SAVED) == ['teldrassil', 'td_dolanaar'], pg.evaluate(SAVED); caps = [s for _, pts in seen[:2] for s in pts]; assert all(s['ship'] and 'Повернуть' not in s['cap'] for s in caps) and all('Корабль' in s['cap'] for s in seen[0][1]) and any('Летим' in s['cap'] for s in seen[1][1]), {s['cap'] for s in caps}  # a night elf knows the flight Auberdine - Rut'theran (owner 2026-12-30: he flies)
        steps = [((q['x'] - r['x']) ** 2 + (q['y'] - r['y']) ** 2) ** .5 for r, q in zip(seen[2][1], seen[2][1][1:])]; assert sum(d > 20 for d in steps) <= 1, 'only the portal is a jump: ' + str(sorted(steps)[-3:])
        assert all(s['y'] < 80 for s in seen[2][1][3:]), "the hero does not walk from Rut'theran over the crown"
        # and back
        seen = sail(pg, 'eastern-kingdoms', 'wetlands_route', 'back'); assert [z for z, _ in seen] == ['teldrassil', 'kalimdor', 'eastern-kingdoms'], [z for z, _ in seen]; assert pg.evaluate(SAVED) == ['wetlands_route', 'wt_inn'], pg.evaluate(SAVED)
        # an old night elf stays in Elwynn
        pg = enter(b, hero('elwynn', 'goldshire', level=6), errors); assert pg.evaluate(SAVED) == ['elwynn', 'goldshire']
        # a mage of level 30 goes to Darnassus at once
        pg = enter(b, hero('elwynn', 'goldshire', race='human', cls='mage', level=30, specs={'me': 'fire'}), errors); pg.locator('[data-teleport-list]').click(); pg.locator('[data-teleport="td_darnassus"]').click(); play_for(pg, '()=>(%s)()[1]==="td_darnassus"' % SAVED)
        assert pg.evaluate(SAVED)[0] == 'teldrassil'; later(pg, 1500); pg.screenshot(path=str(out / 'darnassus.png'))
        assert not errors, errors; b.close()
    print('Sea and portal passed: two continent tabs, the ship there and back, the portal without a walk, the old elf in his place, the teleport to Darnassus.')
finally:
    srv.shutdown()
