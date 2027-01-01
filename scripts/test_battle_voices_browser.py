"""The voices of the fighters (script-06/175, CreatureSoundData of Classic) in a real fight: Chromium, isolated synthetic save.
1) a fight opens with the cry of an enemy; whoever falls cries out in the same moment as the scene of death begins (deathLook, 150), and no more after it;
2) no mess: only the own hero and its target cry at every blow and shout at their own, the others at a critical hit and at death, quieter; the same cry never sounds
   twice at once, three voices are the most, an important one takes the place of an unimportant one;
3) x4 and x8 are silent; the fight itself goes the same way with voices and without.
The page gets a probe while it is served; the game itself has none.
python3 scripts/build_combined_preview.py && python3 scripts/test_battle_voices_browser.py"""
import functools, http.server, json, threading
from pathlib import Path
from playwright.sync_api import sync_playwright
from browser_test_page import game_clock, later, play_for, shown

ROOT = Path(__file__).resolve().parents[1]; KEY = 'azeroth-arms-hero-v1'; ANCHOR = '  function soundClear() {'
D = json.loads((ROOT / 'scripts/data/classic-battle-sounds.json').read_text(encoding='utf-8'))
PROBE = r"""  window.__v = { log: [], of: function (id) { return voiceOf(B.byId(st, id)); }, sex: heroSex,
    me: function () { return meHero().id; }, aim: function (id) { aimId = id; }, clear: soundClear, soft: soundSoft,
    live: function () { return voicesLive.filter(function (v) { return !v.off; }).map(function (v) { return [v.unit, v.event, v.soft]; }); },
    say: function (id, event, crit) { const v = voice(B.byId(st, id), event, crit); return v ? (v.soft ? 'soft' : 'loud') : null; } };
  const voicePlain = voice; voice = function (u, event, crit, lead) { const v = voicePlain(u, event, crit, lead); window.__v.log.push({ unit: u.id, event: event, crit: !!crit, made: !!v, soft: !!v && v.soft, own: u === meHero() || u.id === aimId, t: performance.now() }); return v; };
"""


class Page(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass

    def do_GET(self):
        if self.path.split('?')[0] != '/combined.html': return super().do_GET()
        text = (ROOT / 'preview/combined.html').read_text(encoding='utf-8'); assert text.count(ANCHOR) == 1, 'the place of the probe (script-06/175)'
        body = text.replace(ANCHOR, PROBE + ANCHOR).encode(); self.send_response(200); self.send_header('Content-Type', 'text/html; charset=utf-8'); self.send_header('Content-Length', str(len(body))); self.end_headers(); self.wfile.write(body)


srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Page, directory=str(ROOT / 'preview'))); threading.Thread(target=srv.serve_forever, daemon=True).start()
MATES = {'g_v1': ('warrior', 'prot', 'Торбин', 'dwarf'), 'g_v2': ('priest', 'holy', 'Мирелла', 'human'), 'g_v3': ('rogue', 'combat', 'Зиль', 'gnome'), 'g_v4': ('hunter', 'mm', 'Гарет', 'nelf')}
HERO = {'id': 'voice-1', 'name': 'Голос', 'race': 'human', 'gender': 'female', 'cls': 'warrior', 'level': 25, 'xpCurve': 2, 'hxp': {}, 'party': ['me', *MATES], 'specs': {'me': 'arms', **{k: v[1] for k, v in MATES.items()}}, 'talentsV': 2,
        'items': {'159': 12, '5194': 1}, 'gear': {'mainhand': 5194}, 'money': 900, 'q': {}, 'zone': 'westfall', 'at': 'sentinel', 'explored': {'sentinel': 1}, 'intro': {'elwynn': 1, 'westfall': 1}, 'starterKit': 1, 'starterMeals': 1, 'onboarding': False,
        'tav': {'st': 1, 'coll': {k: {'cls': c, 'n': n, 'sp': s, 'br': 0, 'r': 0, 'k': 0, 'race': r, 't': 1} for k, (c, s, n, r) in MATES.items()}}}
# ours live long, the enemies are weak one after another; the rogue of ours falls in the sixth second
MAKE = """()=>{const make=Battle.createBattle,run=Battle.newRun;Battle.newRun=function(){const r=run.apply(this,arguments);r.rooms=['stock_hall'];return r};
  Battle.createBattle=function(a){if(a.encounter==='test'||a.preview)return make.call(this,a);const st=make.call(this,Object.assign({},a,{seed:7}));window.__st=st;
    st.heroes.forEach(u=>{u.hp*=30;u.maxHp*=30});st.enemies.forEach((u,i)=>{u.hp=Math.round(u.maxHp*(.3+.5*i))});return st};
  const w=window.__w={hits:[],fell:{},dead:{}},step=Battle.step;Battle.step=function(st){if(st!==window.__st)return step.apply(this,arguments);const r=st.heroes.find(h=>h.cls==='rogue');w.rogue=r.id;
    if(st.sec>6&&r.hp>0){r.hp=1;r.dodgeBase=-9;r.parryBase=-9;st.enemies.forEach(e=>{e.threat=e.threat||{};e.threat[r.id]=1e6})}
    const e=step.apply(this,arguments);e.forEach(x=>{if(x.t==='dmg')w.hits.push([x.src,x.tgt,Math.round(x.amt),!!x.crit].join())});return e};
  new MutationObserver(l=>l.forEach(m=>m.addedNodes.forEach(n=>{if(n.className==='remains'){const k=n.closest('.tok').id.slice(2);if(!w.fell[k])w.fell[k]=performance.now()}}))).observe(document.getElementById('tokens'),{childList:true,subtree:true})}"""


def start(b, speed, sound=True):
    pg = game_clock(b.new_context(viewport={'width': 412, 'height': 915}).new_page()); pg.errors = []
    pg.on('pageerror', lambda e: pg.errors.append(str(e))); pg.route('https://**/*', lambda r: r.abort()); pg.goto('http://127.0.0.1:%d/combined.html?ambush=0&testentry=1' % srv.server_port, wait_until='load', timeout=180000)
    pg.evaluate("(d)=>{const h=d.h;for(const k of h.party)h.hxp[k]=Battle.xpAt(h.level);localStorage.clear();localStorage.setItem(d.k,JSON.stringify({chars:[h],cur:h.id,hardcoreTold:true,sound:d.s,compAll:true,allQ:true}))}", {'k': KEY, 'h': HERO, 's': sound})
    pg.reload(wait_until='load'); pg.locator('#pa-enter').click(); pg.locator('#sel-enter').click()
    pg.locator('#bnav [data-tab="map"]').click(); pg.locator('#dm-map-entry').click(); shown(pg.locator('#dm-lobby [data-dm-start]')); pg.evaluate(MAKE); pg.evaluate("s=>{const b=document.querySelector('[data-speed=\"'+s+'\"]');if(b)b.click()}", speed)
    pg.locator('#dm-lobby [data-dm-start]').click(); play_for(pg, "()=>!document.getElementById('battle').hidden&&!!window.__st", seconds=120)
    return pg


try:
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required'])
        pg = start(b, 1); play_for(pg, '()=>__w.fell[__w.rogue]&&__st.enemies.filter(e=>__w.fell[e.id]).length>=2'); later(pg, 300)
        who = pg.evaluate('()=>Object.fromEntries([...__st.heroes,...__st.enemies].map(u=>[u.id,__v.of(u.id)]))'); heroes = [who[h] for h in pg.evaluate('()=>__st.heroes.map(h=>h.id)')]
        assert sorted(heroes) == sorted(D['who']['hero:' + k] for k in ('human-female', 'dwarf-male', 'human-female', 'gnome-male', 'nelf-male')), ('race and sex', heroes)
        log, fell, enemies = pg.evaluate('()=>__v.log'), pg.evaluate('()=>__w.fell'), pg.evaluate('()=>__st.enemies.map(e=>e.id)'); made = [x for x in log if x['made']]
        assert made[0]['event'] == 'aggro' and made[0]['unit'] in enemies and not made[0]['soft'], ('an enemy opens the fight', made[:2]); assert sum(x['event'] == 'aggro' for x in made) <= 2, 'not the whole crowd'
        for unit, t in fell.items():
            cries = [x for x in log if x['unit'] == unit]; deaths = [x for x in cries if x['event'] == 'death']
            assert len(deaths) == 1 and abs(deaths[0]['t'] - t) < 50, ('the cry and the scene of death are one moment', unit, t, deaths); assert cries[-1]['event'] == 'death', ('the dead are silent', cries[-3:])
        for x in made:
            if x['event'] in ('hurt', 'attack') and not x['own']: assert x['event'] == 'hurt' and x['crit'] and x['soft'], ('the others only at a critical hit, and quietly', x)
        kinds = {x['event'] for x in made}; assert kinds >= {'aggro', 'hurt', 'attack', 'death'}, kinds; hits = pg.evaluate('()=>__w.hits'); print('ok a fight:', {k: sum(x['event'] == k for x in made) for k in sorted(kinds)}, 'cries,', len(fell), 'fell')
        # the rules one by one, the fight stands
        pg.locator('#pause').click(); live = [e for e in enemies if e not in fell]; me = pg.evaluate('()=>__v.me()'); mates = [h for h in pg.evaluate('()=>__st.heroes.filter(h=>h.hp>0).map(h=>h.id)') if h != me]
        pick = lambda kind: next(h for h in mates if who[h] == D['who']['hero:' + kind]); say = lambda *a: pg.evaluate('a=>__v.say(...a)', list(a)); clear = lambda: pg.evaluate('()=>__v.clear()'); dwarf, elf, sister = pick('dwarf-male'), pick('nelf-male'), pick('human-female')
        pg.evaluate('id=>__v.aim(id)', live[0]); clear(); assert say(me, 'hurt') == 'loud' and say(live[0], 'hurt') == 'loud', 'the hero and its target are loud'; assert say(me, 'hurt') is None, 'not at every blow in a row'
        clear(); assert say(dwarf, 'hurt') is None and say(dwarf, 'attack') is None and say(dwarf, 'hurt', True) == 'soft', 'the others'
        clear(); assert say(sister, 'hurt', True) == 'soft' and say(me, 'hurt', True) == 'loud' and [x[0] for x in pg.evaluate('()=>__v.live()')] == [me], ('one cry of a kind, the own one', pg.evaluate('()=>__v.live()'))
        clear(); assert say(me, 'hurt', True) == 'loud' and say(sister, 'hurt', True) is None, 'the same cry does not sound twice'
        clear(); assert say(dwarf, 'hurt', True) and say(elf, 'hurt', True) and say(me, 'attack') and len(pg.evaluate('()=>__v.live()')) == 3
        assert say(live[0], 'death') == 'loud'; now = pg.evaluate('()=>__v.live()'); assert len(now) == 3 and [live[0], 'death', False] in now and [me, 'attack', False] not in now, ('death takes the place of a shout', now)
        clear(); say(me, 'hurt'); assert say(me, 'death') == 'loud' and [x[1] for x in pg.evaluate('()=>__v.live()')] == ['death'], 'the cry of death ends the cry of pain'
        assert pg.evaluate('a=>[__v.soft(a[0]),__v.soft(a[1]),__v.soft([a[2],a[0]]),__v.soft([a[2],a[2]]),__v.soft("hearth"),__v.soft()]', [me, live[0], dwarf]) == [False, False, False, True, False, False], 'whose skills and blows are quiet'
        assert not pg.errors, pg.errors; print('ok the rules against a mess')
        for speed, sound in ((4, True), (8, True), (1, False)):
            pg2 = start(b, speed, sound); play_for(pg2, '()=>__w.hits.length>=40'); assert pg2.evaluate("()=>document.querySelector('[data-speed][aria-pressed=true]').dataset.speed") == str(speed)
            asked = pg2.evaluate('()=>__v.log'); assert asked and not any(x['made'] for x in asked), ('silent', speed, sound)
            h2 = pg2.evaluate('()=>__w.hits'); k = min(len(hits), len(h2)); assert k >= 20 and hits[:k] == h2[:k], 'voices do not change the fight'; assert not pg2.errors, pg2.errors; print('ok x%d, sound %s: no voices, %d hits the same' % (speed, 'on' if sound else 'off', k)); pg2.context.close()
        b.close()
finally: srv.shutdown()
print('Battle voices passed.')
