"""Slice 1 step 3 sector 6 (В96): battle summary in the combined build, Chromium, isolated synthetic save, phone and desktop.
Quest fight «Разыскивается: Дробитель» (elite level 7) with a level-6 party of three (warrior, priest, mage): the result screen lists the deaths
in order (fallen hero's badge, the enemy ability with its icon, damage and turn; the first one highlighted), then the tabs Урон / Лечение /
Получено with WoW icons. Each tab lists heroes by that total; the totals equal the engine's h.stats; tapping a row lists its skills
(or, for damage taken, the enemy abilities) with the number of uses and amounts that add up to the row; every skill icon is a WoW image.
The quest is already taken and the party stands at the fight point (no travel: a random ambush on the way made the test flaky).
Combat rules are in scripts/test_battle_summary.cjs. SUMMARY_VIDEO=1 also records a short video of the end of the fight."""
import functools, http.server, os, re, threading
from pathlib import Path
from playwright.sync_api import sync_playwright
from lib_journal import pick_quest

class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory='preview'))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = 'http://127.0.0.1:%d/combined.html?testentry=1' % srv.server_port
KEY = 'azeroth-arms-hero-v1'
out = Path('test-results/battle-summary'); out.mkdir(parents=True, exist_ok=True)
coll = {'g1': {'cls': 'priest', 'n': 'Тиранда', 'sp': 'holy', 'br': 2, 'r': 2, 'k': 1, 'race': 'nightelf', 't': 1},
        'g2': {'cls': 'mage', 'n': 'Джайна', 'sp': 'fire', 'br': 2, 'r': 2, 'k': 1, 'race': 'human', 't': 2}}
hero = {'id': 'sum-1', 'name': 'Бранн', 'race': 'dwarf', 'cls': 'warrior', 'level': 6, 'xpCurve': 2, 'hxp': {}, 'party': ['me', 'g1', 'g2'],
        'specs': {'me': 'prot', 'warrior': 'prot', 'g1': 'holy', 'g2': 'fire'}, 'items': {}, 'gear': {}, 'money': 0, 'q': {'hogger': 1},
        'zone': 'elwynn', 'at': 'fedge', 'intro': {'elwynn': 1}, 'onboarding': False, 'starterKit': 1, 'tav': {'st': 0, 'coll': coll}}
# 6 s turns (owner 2026-12-13) and no free healer heal: a level-6 party may kill Hogger before anyone needs a heal, leaving the heal tab
# empty, and a priest who opens the fight draws Hogger and dies to one Crush — the test's Hogger has 3x health and the tank acts first
OBS = "()=>{const o=Battle.createBattle;Battle.createBattle=function(){const s=o.call(this,Object.assign({seed:7},arguments[0]));if(arguments[0].preview||arguments[0].encounter==='test')return s;s.enemies.forEach(e=>{e.hp=e.maxHp=e.maxHp*3;});s.heroes[0].tm=999;window.__sumSt=s;return s;};}"
TAB = """()=>{const r=document.getElementById('result'),st=window.__sumSt,u=id=>st.heroes.concat(st.pets||[]).find(x=>x.id===id);
  const k=r.querySelector('.az-sum-tab[aria-pressed="true"]').dataset.bdtab;
  return {k,tabs:[...r.querySelectorAll('.az-sum-tab')].map(t=>[t.dataset.bdtab,!!t.querySelector('img')]),
    rows:[...r.querySelectorAll('.az-sum-meter .mrow')].map(m=>{const bd=m.nextElementSibling;return {id:m.dataset.bd,v:+m.querySelector('.mtxt>span:last-child').textContent,
      stat:Math.round(u(m.dataset.bd).stats[k]||0),badge:!!m.querySelector('.az-badge, img'),
      parts:[...bd.querySelectorAll('.brow')].map(b=>({ic:!!b.querySelector('.az-sum-ic img, .az-sum-ic .az-card-emo'),v:+((b.querySelector('i')||{}).textContent||'0').split(' ')[0],n:(b.querySelector('em')||{}).textContent||''})),
      uses:[...bd.querySelectorAll('.az-sum-use')].map(x=>!!x.querySelector('img'))}})}}"""
DEATHS = """()=>{const st=window.__sumSt;return {dead:st.heroes.filter(h=>h.hp<=0&&!h.dummy).length,sec:st.sec,result:st.result,
  rows:[...document.querySelectorAll('#result .az-sum-deaths li')].map(li=>({first:li.classList.contains('first'),badge:!!li.querySelector('.az-sum-dead .az-badge'),
  ic:!!li.querySelector('.az-sum-ic img, .az-sum-ic .az-card-emo'),txt:li.innerText}))}}"""
video = bool(os.environ.get('SUMMARY_VIDEO'))
if not video:
    URL += '&testspeed=256'  # battle at test speed (script-06/230); the video keeps the real x2
try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        for name, vp, dpr in (('phone', {'width': 412, 'height': 915}, 2), ('desktop', {'width': 1280, 'height': 800}, 1)):
            opts = {'viewport': vp, 'device_scale_factor': dpr}
            if video and name == 'phone':
                opts.update(record_video_dir=str(out / 'video'), record_video_size=vp)
            c = b.new_context(**opts); pg = c.new_page(); errors = []
            pg.on('pageerror', lambda e: errors.append(str(e))); pg.route('https://**/*', lambda r: r.abort())
            pg.goto(URL, wait_until='load', timeout=180000)
            pg.evaluate("(d)=>{const h=d.h;for(const k of h.party)h.hxp[k]=Battle.xpAt(h.level);localStorage.clear();localStorage.setItem(d.k,JSON.stringify({chars:[h],cur:h.id,hardcoreTold:true,sound:false,compAll:false,allQ:true}))}", {'k': KEY, 'h': hero})
            pg.reload(wait_until='load'); pg.evaluate(OBS); pg.locator('#pa-enter').click(); pg.locator('#sel-enter').click()
            pg.locator('#bnav [data-tab="map"]').click(); pick_quest(pg, 'hogger')
            pg.locator('#q-take, #q-fight').first.wait_for(state='visible', timeout=20000)
            if pg.locator('#q-take').is_visible():
                pg.locator('#q-take').click()
            pg.locator('#q-fight').click()
            pg.locator('[data-speed="8"]').wait_for(state='visible', timeout=60000)
            pg.locator('[data-speed="%s"]' % ('2' if video and name == 'phone' else '8')).click()
            pg.locator('#back').wait_for(state='visible', timeout=180000); pg.wait_for_timeout(400)
            d = pg.evaluate(DEATHS)
            assert len(d['rows']) == d['dead'], ('every fallen hero is listed', d)
            for i, r in enumerate(d['rows']):
                assert r['first'] == (i == 0) and r['badge'] and r['ic'], ('death row', r)
                at = re.search(r'(?:(\d+) мин ?)?(?:(\d+) с)?$', r['txt'].strip()); secs = int(at.group(1) or 0) * 60 + int(at.group(2) or 0); assert 0 < secs <= d['sec'] + 6, (r, d['sec'])
            pg.screenshot(path=str(out / (name + '-summary.png')))
            sizes = pg.evaluate("()=>[...document.querySelectorAll('#result .btns>button, #result summary.btn')].map(b=>{const r=b.getBoundingClientRect();return [Math.round(r.height),getComputedStyle(b).fontSize,Math.round(r.width)]})")
            assert len({(h, f) for h, f, _ in sizes}) == 1, ('the buttons of the results are of one size', sizes)
            assert name != 'phone' or len({w for _, _, w in sizes if w > 200}) == 1, ('and of one width', sizes)
            shown = pg.locator('.res-sum:has(#az-sum)').evaluate('d=>d.open'); assert shown == (d['result'] != 'win' and name == 'phone'), 'the bars are open after a defeat, one tap away after a victory and in the small window'
            if not shown:
                pg.locator('.res-sum:has(#az-sum) > summary').click()
            for k in ('dmg', 'heal', 'taken'):
                pg.locator('[data-bdtab="%s"]' % k).click()
                t = pg.evaluate(TAB)
                assert t['k'] == k and [x[0] for x in t['tabs']] == ['dmg', 'heal', 'taken'] and all(x[1] for x in t['tabs']), t['tabs']
                total = pg.evaluate("(k)=>{const st=window.__sumSt;return st.heroes.concat(st.pets||[]).reduce((a,x)=>a+Math.round(x.stats[k]||0),0)}", k)
                assert t['rows'] or not total, ('no rows on tab', k, total)  # a fight nobody needed healing in has an empty heal tab
                if not t['rows']:
                    continue
                assert [r['v'] for r in t['rows']] == sorted([r['v'] for r in t['rows']], reverse=True), 'sorted by total'
                for r in t['rows']:
                    assert r['v'] == r['stat'] and r['badge'], ('row total equals h.stats', k, r)
                    assert r['parts'] and all(x['ic'] for x in r['parts']), ('breakdown with icons', k, r)
                    assert abs(sum(x['v'] for x in r['parts']) - r['v']) <= len(r['parts']), ('breakdown adds up', k, r)
                    assert all(r['uses']), ('use chips are WoW icons', r)
                pg.locator('.az-sum-meter .mrow').first.click()
                assert pg.locator('.az-sum-meter .bd').first.is_visible()
                pg.screenshot(path=str(out / ('%s-%s.png' % (name, k))))
            assert not errors, errors
            print('ok', name, d['result'], len(d['rows']), 'deaths')
            c.close()
        b.close()
finally:
    srv.shutdown()
print('Battle summary passed: deaths with cause and turn, tabs with WoW icons, totals equal stats, breakdowns add up.')
