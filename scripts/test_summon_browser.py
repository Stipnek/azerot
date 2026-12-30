"""The tavern: several summons at once (owner 2026-12-29: «5 и 10, чтобы открывалось сразу»); a legend at the latest on the 50th summon, the count is shown and saved, a hero at the limit does not come again, an old save works.
The combined build, phone and desktop, isolated synthetic saves. Frames: test-results/summon."""
import json
from pathlib import Path
from playwright.sync_api import sync_playwright
from browser_test_page import game_clock, later, play_for, play_until, serve


srv = serve()
URL = 'http://127.0.0.1:%d/combined.html?testentry=1' % srv.server_port
KEY = 'azeroth-arms-hero-v1'
OUT = Path('test-results/summon'); OUT.mkdir(parents=True, exist_ok=True)
MATE = {'cls': 'priest', 'n': 'Мирелла', 'sp': 'holy', 'br': 0, 'r': 0, 'k': 1, 'race': 'human', 't': 1}
FULL = {'cls': 'warrior', 'n': 'Торбин', 'sp': 'prot', 'br': 0, 'r': 4, 'k': 5, 'race': 'human', 't': 1}


def hero(tav):
    return {'id': 'summon-1', 'name': 'Проверка', 'race': 'human', 'cls': 'warrior', 'level': 20, 'xpCurve': 2, 'hxp': {}, 'party': ['me', 'g1'], 'specs': {'me': 'arms'}, 'items': {}, 'money': 0, 'q': {},
            'zone': 'elwynn', 'at': 'ew_stormwind', 'intro': {'elwynn': 1}, 'onboarding': False, 'starterKit': 1, 'starterMeals': 1, 'tav': tav}


with sync_playwright() as p:
    b = p.chromium.launch(); errors = []
    for name, w, h in (('phone', 390, 844), ('desktop', 1366, 768)):
        c = b.new_context(viewport={'width': w, 'height': h}, reduced_motion='reduce'); pg = game_clock(c.new_page()); pg.set_default_timeout(8000)
        pg.on('pageerror', lambda e: errors.append(str(e))); pg.route('https://**/*', lambda r: r.abort()); pg.goto(URL, wait_until='load', timeout=180000)
        tav = lambda: pg.evaluate("(k)=>JSON.parse(localStorage.getItem(k)).chars[0].tav", KEY)
        line = lambda: pg.locator('#tav-coll').inner_text().replace('\xa0', ' ')

        def enter(t=None):
            if t is not None:
                pg.evaluate("(d)=>{d.h.hxp.me=Battle.xpAt(20);localStorage.clear();localStorage.setItem(d.k,JSON.stringify({chars:[d.h],hardcoreTold:true}))}", {'k': KEY, 'h': hero(t)})
            pg.goto(URL, wait_until='load'); pg.locator('#pa-enter').click(); pg.locator('#sel-enter').click(); pg.locator('#bnav').wait_for(state='visible')
            pg.locator('#az-services-toggle').click(); pg.locator('#az-services-menu .az-svc-action', has_text='Таверна').click(); pg.locator('#tavsheet').wait_for(state='visible')

        # An old save has no count: fifty summons are left. The next one never is the hero at the limit.
        enter({'st': 10000, 'coll': {'g1': MATE, 'g2': FULL}})
        assert 'наверняка — за 50 призывов' in line(), line()
        pull = pg.locator('#tav-pull')
        pg.evaluate("Math.random=()=>0")  # the first line of the first rarity: the full hero, if he could come
        pull.click(); play_for(pg, "!document.querySelector('#tav-pull').textContent.includes('Пропустить')")
        assert tav()['since'] == 1 and tav()['coll']['g2']['k'] == 5 and tav()['st'] == 9950, tav()
        assert 'наверняка — за 49 призывов' in line(), line()
        for i in range(48):
            pull.click()
        assert tav()['since'] == 49 and not any(g['br'] == 4 for g in tav()['coll'].values()), tav()
        assert 'наверняка — за 1 призыв' in line() and 'призывов' not in line(), line()
        pg.screenshot(path=str(OUT / ('before-%s.png' % name)))
        # The count survives a reload; the fiftieth summon is a legend and the count starts again.
        enter()
        assert 'наверняка — за 1 призыв' in line(), line()
        pg.evaluate("Math.random=()=>0")
        pull.click()
        got = [g for g in tav()['coll'].values() if g['br'] == 4]
        assert len(got) == 1 and tav()['since'] == 0 and tav()['st'] == 7500, tav()
        assert 'наверняка — за 50 призывов' in line(), line()
        pg.screenshot(path=str(OUT / ('legend-%s.png' % name)))
        assert pg.evaluate("document.querySelector('#tavsheet .tav-in').scrollWidth<=document.querySelector('#tavsheet .tav-in').clientWidth"), 'fits the width'
        # Five and ten at once: the same summons one after another — the sure legend inside the ten, the stars, the raised rarity and the stones back; a tap on an open card pays nothing.
        five, ten, cards = pg.locator('#tav-pull5'), pg.locator('#tav-pull10'), pg.locator('.tv-mini.done')
        enter({'st': 800, 'since': 40, 'coll': {'g1': MATE, 'g2': dict(FULL, r=0, k=5)}})
        pg.evaluate("Math.random=()=>0"); assert pull.is_enabled() and five.is_enabled() and ten.is_enabled()
        ten.click(); assert cards.count() == 10; now = tav(); got = now['coll']['g2']
        assert now['st'] == 300 and now['since'] == 0 and sum(g['br'] == 4 for g in now['coll'].values()) == 1 and (got['r'], got['k']) == (2, 4), now
        assert pg.locator('.tv-mini .tv-ribbon').all_inner_texts() == ['Редкость +1'] + ['+1 ★'] * 4 + ['Редкость +1'] + ['+1 ★'] * 3 + ['Новый'], 'every card says what came of it'
        assert 'наверняка — за 50 призывов' in line() and ten.is_disabled() and five.is_enabled(), line(); pg.screenshot(path=str(OUT / ('ten-%s.png' % name)))
        assert pg.evaluate("(()=>{const s=document.querySelector('#tavsheet .tav-in');return s.scrollWidth<=s.clientWidth&&s.scrollHeight<=s.clientHeight+1})()"), 'ten cards fit the screen'
        cards.first.click(); assert tav()['st'] == 300, 'an open card is not a summon'
        five.click(); assert cards.count() == 5 and tav()['st'] == 50 and five.is_disabled() and pull.is_enabled(); pull.click(); assert tav()['st'] == 0 and pull.is_disabled() and cards.count() == 0
        enter({'st': 1000, 'coll': {'g1': dict(MATE, r=4, k=5), **{'g%d' % (i + 10): dict(FULL, cls=c_, sp=s_, br=b_) for i, (c_, s_, b_) in enumerate(pg.evaluate("()=>Object.keys(Battle.CLASSES).flatMap(c=>Object.keys(Battle.CLASSES[c].specs).flatMap(s=>[0,1,2,3,4].map(b=>[c,s,b])))"))}}})
        pg.evaluate("Math.random=()=>0"); assert len(tav()['coll']) > 100, 'the save keeps them'; five.click(); assert tav()['st'] == 1000 - 250 + 125, 'the whole collection at the limit: half of the stones comes back'
        c.close()
    # Every rarity opens with its own Classic sound (owner 2026-12-28); a skipped card is heard at once, with the sound off nothing is.
    table = json.loads(Path('scripts/data/classic-spell-sounds.json').read_text(encoding='utf-8'))['summon']
    page = Path('preview/combined.html').read_text(encoding='utf-8'); files = json.JSONDecoder().raw_decode(page, page.index('SPELL_SOUND = ') + 14)[0]['files']
    url = {files[str(f)]: e for e, v in table.items() for f in v}
    c = b.new_context(viewport={'width': 390, 'height': 844}); pg = game_clock(c.new_page()); pg.set_default_timeout(8000); pg.on('pageerror', lambda e: errors.append(str(e))); pg.route('https://**/*', lambda r: r.abort())
    pg.add_init_script("window.__asked=[];const F=window.fetch;window.fetch=function(u){if(String(u).endsWith('.ogg'))window.__asked.push(String(u));return F.apply(this,arguments)}")

    def heard(since, dice, sound=True, skip=False):
        pg.goto(URL, wait_until='load', timeout=180000)
        pg.evaluate("(d)=>{d.h.hxp.me=Battle.xpAt(20);localStorage.clear();localStorage.setItem(d.k,JSON.stringify({chars:[d.h],hardcoreTold:true,sound:d.s}))}", {'k': KEY, 's': sound, 'h': hero({'st': 10000, 'since': since, 'coll': {'g1': MATE}})})
        pg.goto(URL, wait_until='load'); pg.locator('#pa-enter').click(); pg.locator('#sel-enter').click(); pg.locator('#bnav').wait_for(state='visible')
        pg.locator('#az-services-toggle').click(); pg.locator('#az-services-menu .az-svc-action', has_text='Таверна').click(); pg.locator('#tavsheet').wait_for(state='visible')
        pg.evaluate("(x)=>{Math.random=()=>x;window.__asked=[]}", dice); pg.locator('#tav-pull').click()
        if skip: later(pg, 200); pg.locator('#tav-pull').click()
        play_for(pg, "()=>document.querySelector('#tv-stage.done')"); later(pg, 300)
        return int(pg.locator('#tv-stage').get_attribute('data-r')), [url[u] for u in pg.evaluate('()=>window.__asked') if u in url]

    def together(since):
        """Ten at once with the motion on: one sound for all, of the best card; closed in the middle — paid and kept."""
        heard(0, 0, sound=False); pg.evaluate("(d)=>{const s=JSON.parse(localStorage.getItem(d.k));s.sound=true;s.chars[0].tav.st=1000;s.chars[0].tav.since=d.n;localStorage.setItem(d.k,JSON.stringify(s))}", {'k': KEY, 'n': since})
        pg.goto(URL, wait_until='load'); pg.locator('#pa-enter').click(); pg.locator('#sel-enter').click(); pg.locator('#bnav').wait_for(state='visible')
        pg.locator('#az-services-toggle').click(); pg.locator('#az-services-menu .az-svc-action', has_text='Таверна').click(); pg.locator('#tavsheet').wait_for(state='visible')
        pg.evaluate("()=>{Math.random=()=>0;window.__asked=[]}"); assert pg.evaluate("()=>{const e=i=>document.getElementById(i);e('tav-pull10').click();return [document.querySelectorAll('.tv-mini').length,document.querySelectorAll('.tv-mini.flip').length,e('tav-pull5').disabled]}") == [10, 0, True], 'face down at first'
        play_for(pg, "()=>document.querySelectorAll('.tv-mini.done.flip').length===10"); later(pg, 300); got = {url[u] for u in pg.evaluate('()=>window.__asked') if u in url}
        pg.evaluate("()=>{document.getElementById('tav-pull10').click();document.getElementById('tavclose').click()}")  # in one step: on a slow machine the cards open before a second click
        assert 'Призвано героев: 10' in pg.locator('#gtoast').inner_text(); play_until(pg, pg.locator('#tavsheet').is_hidden)  # the window fades
        assert pg.evaluate("(k)=>JSON.parse(localStorage.getItem(k)).chars[0].tav.st", KEY) == 0; return got

    met = {}
    for since, dice in ((0, 0), (0, .6), (0, .8), (0, .93), (0, .97), (49, 0)):
        if len(met) < 5:
            rar, got = heard(since, dice); met[rar] = got
            want = {'paper' if rar < 2 else 'queue', 'reveal%d' % rar} | ({'bell'} if rar == 4 else set())
            assert set(got) - {'star'} == want, (rar, got)
    assert set(met) == {0, 1, 2, 3, 4}, sorted(met)
    rar, got = heard(49, 0, skip=True); assert rar == 4 and 'reveal4' in got and 'bell' not in got, got
    assert heard(0, 0, sound=False)[1] == [], 'the sound is off'
    assert together(0) - {'star'} == {'paper', 'reveal0'} and together(45) - {'star'} == {'queue', 'bell', 'reveal4'}, 'one sound of the best card'
    c.close()
    assert not errors, errors
    b.close()
print('Summon in the tavern passed: five and ten at once, the count, the reload, the fiftieth summon, the hero at the limit; phone and desktop; the sounds of every rarity')
