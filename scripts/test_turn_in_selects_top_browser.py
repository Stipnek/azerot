"""Owner 2026-12-05: after a quest is turned in, the journal selects its top quest (lowest level solo quest that can be
taken; group quests are listed below), not the first visible quest in QUESTS order (that could be a group/heroic one).
Built game (preview/index.html), synthetic save, test-only hook injected into the served HTML."""
import functools
import http.server
from pathlib import Path
import threading
from playwright.sync_api import sync_playwright
from browser_test_page import page_dir  # instrumented page served from disk, not through page.route (12 s a load)

KEY = 'azeroth-arms-hero-v1'
html = Path('preview/index.html').read_text(encoding='utf-8')
anchor = '  if (S.chars.length) showSelect(); else openCreate();'
assert html.count(anchor) == 1, 'Test instrumentation anchor must be unique'
hook = r'''
  window.__turnTest = function () {
    const Z = S.hero.zone;
    const solo = QUESTS.filter(function (q, i) { return qVisible(i) && qZone(q) === Z && encOf(q.k).size === 1 && !q.rep && qState(q.k) === 0; })
      .sort(function (a, b) { return encOf(a.k).level - encOf(b.k).level || qIdx(a.k) - qIdx(b.k); });
    if (solo.length < 1) throw Error('need two solo quests in ' + Z);
    const k = solo[0].k; setQ(k, 2); save(); const opts = questGearOptions(S.hero, k); if (opts.length > 1 && !selectQuestGear(S.hero, k, opts[0].id)) throw Error('cannot pick reward ' + k); turnIn(k); if (qState(k) !== 3) throw Error('not turned in ' + k);
    const old = QUESTS.filter(function (q, i) { return qVisible(i); })[0];
    return { turned: k, sel: S.qsel, oldSel: old && old.k };
  };
  window.__turnInfo = function () { const b = document.querySelector('#jl .jq'); return { sel: S.qsel, top: b && b.dataset.q, topGrp: b ? encOf(b.dataset.q).size > 1 : null, pressed: (document.querySelector('#jl .jq[aria-pressed="true"]') || {dataset: {}}).dataset.q, grp: QUESTS.filter(function (q) { return encOf(q.k).size > 1; }).map(function (q) { return q.k; }) }; };
'''
html = html.replace(anchor, hook + anchor, 1)
hero = {'id': 'turnin-browser', 'name': 'Сдающий', 'race': 'human', 'cls': 'warrior', 'level': 12, 'xpCurve': 2, 'hxp': {'me': 30000}, 'party': ['me'], 'specs': {'me': 'prot'},
        'tav': {'st': 0, 'coll': {}}, 'q': {'tutorial_team': 3}, 'qprog': {}, 'zone': 'elwynn', 'at': 'goldshire', 'onboarding': False,
        'intro': {'elwynn': 1}, 'items': {}, 'gear': {}, 'money': 0}
server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(http.server.SimpleHTTPRequestHandler, directory=page_dir(html)))
threading.Thread(target=server.serve_forever, daemon=True).start()
url = 'http://127.0.0.1:' + str(server.server_port) + '/?testspeed=256'  # заставка входа в мир и бои на тестовой скорости (script-06/230)
try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        for name, vp in (('phone', {'width': 412, 'height': 915}), ('desktop', {'width': 1280, 'height': 800})):
            ctx = b.new_context(viewport=vp); pg = ctx.new_page(); errors = []
            pg.on('pageerror', lambda e: errors.append(str(e)))
            pg.route('https://**/*', lambda r: r.abort())
            pg.add_init_script('Math.random=()=>0.99;')
            pg.goto(url, wait_until='load', timeout=90000)
            pg.evaluate("(d)=>{localStorage.clear();localStorage.setItem(d.k,JSON.stringify({chars:[d.h],cur:d.h.id,hardcoreTold:true,sound:false,compAll:false,allQ:false}))}", {'k': KEY, 'h': hero})
            pg.reload(wait_until='load'); pg.locator('#sel-enter').click(timeout=30000)
            pg.locator('#bnav [data-tab="map"]').click()
            diff = []
            for step in range(6):  # turn in the easiest solo quests one by one; each time the journal's top is selected
                r = pg.evaluate('()=>window.__turnTest()')
                pg.locator('#bnav [data-tab="map"]').click()
                i = pg.evaluate('()=>window.__turnInfo()')
                assert i['sel'] == i['top'] == i['pressed'], (step, r, i)
                assert i['topGrp'] is False, ('top quest is a group quest', step, i)
                if r['oldSel'] != i['sel']: diff.append((r['turned'], r['oldSel'], i['sel']))
            print('ok', name, 'old rule differed:', diff)
            assert not errors, errors
            ctx.close()
        b.close()
finally:
    server.shutdown()
print('Turn-in selection passed: after turning a quest in, the journal selects its top (easiest solo) quest.')
