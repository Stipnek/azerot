"""Owner 2026-12-05 (pull): a solo kill quest starts with 1–3 enemies (since 2026-12-24 only in «Хардкор», which this save has on; the default 1–2 is in
test_hardcore_mode_browser.py); «Пулл» adds one enemy of the quest type while fewer than 5
are alive and kills are still needed beyond the enemies on the field; every kill counts for the quest at once; the enrage timer
starts over on a pull.
Owner 2026-12-05 later: «кнопка пула должна работать всегда» — lit while fewer than 5 are alive even when the quest already has
enough; labelled «Пулл» and a little bigger than the other cells.
Owner 2026-12-09: group quests start with 5 enemies and keep «Пулл» — one more while fewer than 5 are alive and quest targets are
still needed (no extra copies: a boss is never pulled twice). Elite ones start with the list of the zone file (B.questFoes; owner 2026-12-26: 3). Built game (preview/index.html), synthetic save, test-only hook."""
import functools
import os
import http.server
from pathlib import Path
import threading
ROUND_TURNS = 12  # the enrage of a battle is written in rounds of 6 s, a turn is 0.5 s
from playwright.sync_api import sync_playwright
from browser_test_page import page_dir, settle  # instrumented page served from disk, not through page.route (12 s a load)

KEY = 'azeroth-arms-hero-v1'
html = Path('preview/index.html').read_text(encoding='utf-8')
anchor = '  if (S.chars.length) showSelect(); else openCreate();'
assert html.count(anchor) == 1, 'Test instrumentation anchor must be unique'
hook = r'''
  /* Review 2026-12-14 (Б3): the fight is held before its first turn. Pausing after «Пулл» showed up came too late — a turn already computed
     kept playing and could kill an enemy (or the hero) before the checks; the bar and «Пулл» are there from the start since Б2. */
  window.__pullStart = function (k) { S.amb = null; S.enc = k; setQ(k, 1); save(); startBattle(); paused = true; clearTimeout(timer); return true; };
  window.__pullInfo = function () { const b = document.getElementById('pull'); return { alive: st.enemies.filter(function (e) { return e.hp > 0; }).length, n: st.enemies.length, pulled: st.enemies.filter(function (e) { return e.pulled; }).length,
    hidden: !b, disabled: !b || b.classList.contains('unusable'), cells: document.querySelectorAll('#skillbar .abrow .ab').length, last: (document.querySelector('#skillbar .abrow .ab:last-child') || {}).id || '', prog: ((S.hero.qprog || {})[st.questK || 'x'] || [0])[0] || 0, enrIn: B.enrageIn(st), actions: st.actions, over: st.over, result: st.result, q: qState(S.enc),
    slots: st.enemies.filter(function (e) { return e.hp > 0; }).map(function (e, i) { return e.slot != null ? e.slot : st.enemies.indexOf(e); }) }; };
  window.__pullActions = function (n) { st.actions = n; };
  /* STAT-01 Э2–Э3: a level-20 warrior in the level-1 starter kit loses to six Classic kobolds; this test checks pull, not balance (the dummy idea) */
  window.__pullTough = function () { st.heroes.forEach(function (h) { h.maxHp = h.hp = 1e7; }); };
  window.__pullPrep = function () { $('result').hidden = true; toPrep(); };
  window.__soloNoGoals = function () { return QUESTS.filter(function (q) { const e = B.ENCOUNTERS[q.k]; return e && e.size === 1 && e.type === 'solo' && q.k !== 'test' && !(e.enemies || []).some(function (id) { return B.enemyKind.isDummy(B.ENEMIES[id]); }) && !(q.goals && q.goals.length); }).map(function (q) { return q.k; }); };
  window.__soloGoals = function () { return QUESTS.filter(function (q) { const e = B.ENCOUNTERS[q.k]; return e && e.size === 1 && e.type === 'solo' && q.goals && q.goals.length; }).length; };
  window.__pullReady = function () { return !!S.hero; };
  window.__pullKill = function () { const e = st.enemies.find(function (x) { return x.hp > 0; }); e.hp = 0; renderPull(); return e.key; };
  window.__pullTitle = function () { const b = document.getElementById('pull'); return b ? b.title : ''; };
  window.__pullFoeTurn = function () { st.current = st.enemies[0].id; renderSkillBar(); const b = document.getElementById('pull'); let o = 1, n = b; while (n) { o *= +getComputedStyle(n).opacity; n = n.parentElement; } const c = document.querySelector('#skillbar .abrow .ab:not(.pullc)'); let oc = 1; n = c; while (n) { oc *= +getComputedStyle(n).opacity; n = n.parentElement; } return { pull: o, other: oc }; };
  window.__pullPause = function (v) { paused = v; if (!v) schedule(); };
  window.__pullEnough = function (v) { const q = QUESTS[qIdx(st.questK)]; S.hero.qprog = S.hero.qprog || {}; if (v) S.hero.qprog[st.questK] = q.goals.map(function (g) { return g.count; }); else delete S.hero.qprog[st.questK]; renderPull(); };
'''
html = html.replace(anchor, hook + anchor, 1)
hero = {'id': 'pull-browser', 'name': 'Пуллер', 'race': 'human', 'cls': 'warrior', 'level': 20, 'xpCurve': 2, 'hxp': {'me': 300000}, 'party': ['me'], 'specs': {'me': 'prot'},
        'tav': {'st': 0, 'coll': {}}, 'q': {'tutorial_team': 3}, 'qprog': {}, 'zone': 'elwynn', 'at': 'goldshire', 'onboarding': False,
        'intro': {'elwynn': 1}, 'items': {}, 'gear': {}, 'money': 0}
server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(http.server.SimpleHTTPRequestHandler, directory=page_dir(html)))
threading.Thread(target=server.serve_forever, daemon=True).start()
url = 'http://127.0.0.1:' + str(server.server_port) + '/?testspeed=8'  # battle at test speed (script-06/230): slow enough to press «Пулл» between two kills
try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        for name, vp in (('phone', {'width': 412, 'height': 915}), ('desktop', {'width': 1280, 'height': 800})):
            ctx = b.new_context(viewport=vp); pg = ctx.new_page(); errors = []
            pg.on('pageerror', lambda e: errors.append(str(e)))
            pg.route('https://**/*', lambda r: r.abort())
            pg.add_init_script('Math.random=()=>0.99;')  # the start roll gives 3 enemies
            pg.goto(url, wait_until='load', timeout=90000)
            pg.evaluate("(d)=>{localStorage.clear();localStorage.setItem(d.k,JSON.stringify({chars:[d.h],cur:d.h.id,hardcore:true,hardcoreTold:true,sound:false,compAll:false,allQ:false}))}", {'k': KEY, 'h': hero})
            pg.reload(wait_until='load'); pg.locator('#sel-enter').click(timeout=30000)
            pg.wait_for_function('()=>window.__pullReady()', timeout=30000)
            assert pg.evaluate('()=>window.__soloNoGoals()') == [], ('owner 2026-12-05 (option a): every solo quest counts kills', pg.evaluate('()=>window.__soloNoGoals()'))
            ng = pg.evaluate('()=>window.__soloGoals()'); print('solo quests with a kill counter:', ng); assert ng >= 40, ng
            pg.evaluate("()=>window.__pullStart('ef_candles')")
            pg.wait_for_function("()=>!document.getElementById('battle').hidden")
            pg.wait_for_selector('#skillbar #pull', timeout=60000)  # the 9th cell, on the right end of the skill bar
            pg.evaluate('()=>window.__pullPause(true)')
            i = pg.evaluate('()=>window.__pullInfo()')
            assert i['last'] == 'pull' and i['cells'] == 9, ('pull is the 9th cell at the right end', i)
            assert i['n'] == 3 and not i['hidden'] and not i['disabled'], ('3 to start, pull lit', i)
            pg.evaluate('()=>window.__pullEnough(true)')
            assert not pg.evaluate('()=>window.__pullInfo().disabled'), 'pull works always: lit even when the quest has enough'
            pg.evaluate('()=>window.__pullEnough(false)')
            sz = pg.evaluate('''()=>{const p=document.getElementById('pull').getBoundingClientRect(),o=document.querySelector('#skillbar .abrow .ab:not(.pullc):not(.sit)').getBoundingClientRect();return {p:p.width,o:o.width,lb:(document.querySelector('#pull .pull-lb')||{}).textContent}}''')
            assert sz['lb'] == 'Пулл' and sz['p'] > sz['o'] * 1.1, ('labelled and a little bigger', sz)
            if name == 'phone': pg.wait_for_timeout(700); pg.screenshot(path='test-results/quest-pull/pull-phone-on.png')
            # owner 2026-12-05: «кнопка пула всё ещё серая когда ход врага — не должно быть так»; in the live battle nothing on the bar dims
            settle(pg); ft = pg.evaluate('()=>window.__pullFoeTurn()')
            assert ft['pull'] > 0.99 and ft['other'] > 0.99, ('an enemy acts: the pull and the skills stay bright', ft)
            if name == 'phone' and os.environ.get('SHOT_DIR'): pg.screenshot(path=os.environ['SHOT_DIR'] + '/pull-foe-turn.png')
            pg.evaluate('()=>window.__pullActions(40)')
            pg.locator('#pull').click()
            i = pg.evaluate('()=>window.__pullInfo()')
            assert i['n'] == 4 and i['pulled'] == 1 and i['enrIn'] == 150 * ROUND_TURNS, ('pulled one, enrage starts over', i)
            pg.locator('#pull').click()
            i = pg.evaluate('()=>window.__pullInfo()')
            assert i['alive'] == 5 and i['disabled'], ('5 alive: pull off', i)
            assert sorted(i['slots']) == [0, 1, 2, 3, 4], ('each enemy has its own place', i)
            pg.wait_for_timeout(700)
            if name == 'phone': pg.screenshot(path='test-results/quest-pull/pull-phone.png')
            else: pg.screenshot(path='test-results/quest-pull/pull-desktop.png')
            pg.locator('[data-speed="8"]').click()
            pg.evaluate('()=>{Math.random=()=>0.5;}')  # from here every kobold drops its candle (Classic: 66%)
            pg.evaluate('()=>window.__pullTough()')
            pg.evaluate('()=>window.__pullPause(false)')
            pg.wait_for_function('()=>{const i=window.__pullInfo();return i.prog>0||i.over}', timeout=120000)
            i = pg.evaluate('()=>window.__pullInfo()')
            assert i['prog'] >= 1 and (not i['over'] or i['prog'] >= 1), ('a kill counts during the fight', i)
            pg.wait_for_function('()=>{const i=window.__pullInfo();return !i.disabled||i.over}', timeout=120000)
            i = pg.evaluate('()=>window.__pullInfo()')
            if not i['over']:
                assert i['alive'] < 5 and not i['disabled'], ('a death relights pull: 8 needed − kills > alive', i)
                pg.locator('#pull').click()
                j = pg.evaluate('()=>window.__pullInfo()')
                assert j['n'] == i['n'] + 1 and len(set(j['slots'])) == len(j['slots']), ('pulled onto a free place', j)
            pg.wait_for_function('()=>window.__pullInfo().over', timeout=180000)
            pg.wait_for_selector('#result:not([hidden])', timeout=60000)
            i = pg.evaluate('()=>window.__pullInfo()')
            print('ok', name, i['result'], 'kills', i['prog'], 'quest state', i['q'])
            assert i['result'] == 'win' and i['prog'] == 6, ('3 + 2 + 1 pulls = 6 kobolds', i)
            assert i['q'] == 1, 'quest needs 8, still open'
            assert i['hidden'], 'pull hidden after the fight'
            # an elite group quest starts with the enemies of its list, three here (owner 2026-12-26; five elites are too much for three heroes), the player pulls the rest
            for k in ('wt_ironwar', 'al_warmongers'):
                pg.evaluate("()=>window.__pullPrep()")
                pg.evaluate("(k)=>window.__pullStart(k)", k)
                pg.wait_for_function("()=>!document.getElementById('battle').hidden")
                pg.wait_for_selector('#skillbar #pull', timeout=60000)
                i = pg.evaluate('()=>window.__pullInfo()')
                assert i['n'] == 3 and not i['disabled'], ('elite group: 3 to start, pull lit', k, i)
                pg.locator('#pull').click(); i = pg.evaluate('()=>window.__pullInfo()')
                assert i['n'] == 4 and i['pulled'] == 1, ('elite group: pulled one', k, i)
            # owner 2026-12-09: group quest — 5 enemies to start, pull adds one while targets are still needed
            pg.evaluate("()=>window.__pullPrep()")
            pg.evaluate("()=>window.__pullStart('cl_watch1')")
            pg.wait_for_function("()=>!document.getElementById('battle').hidden")
            pg.wait_for_selector('#skillbar #pull', timeout=60000)
            pg.evaluate('()=>window.__pullPause(true)')
            i = pg.evaluate('()=>window.__pullInfo()')
            assert i['n'] == 5 and i['alive'] == 5 and i['disabled'], ('group: 5 to start, pull off while 5 are alive', i)
            pg.evaluate('()=>window.__pullKill()')
            i = pg.evaluate('()=>window.__pullInfo()')
            assert i['alive'] == 4 and not i['disabled'], ('a death relights pull: targets still needed', i)
            pg.locator('#pull').click()
            i = pg.evaluate('()=>window.__pullInfo()')
            assert i['n'] == 6 and i['alive'] == 5 and i['pulled'] == 1 and i['disabled'], ('pulled one more', i)
            pg.evaluate('()=>window.__pullEnough(true)'); pg.evaluate('()=>window.__pullKill()')
            i = pg.evaluate('()=>window.__pullInfo()')
            assert i['alive'] == 4 and i['disabled'], ('group: nothing left to need — no extra copies', i)
            assert pg.evaluate('()=>window.__pullTitle()') == 'Пулл: все нужные враги уже в бою', pg.evaluate('()=>window.__pullTitle()')
            assert not errors, errors
            ctx.close()
        b.close()
finally:
    server.shutdown()
print('Quest pull passed: 1–3 to start, pull up to 5 alive while kills are needed, kills count at once, enrage resets; group quests: 5 to start, pull only for needed targets.')
