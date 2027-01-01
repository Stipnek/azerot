"""Sounds of the moments that are no skill of the tables (script-06/175, Classic; owner 2027-01-01), in a real fight: Chromium, isolated synthetic save.
1) out of mana the own hero says so in the voice of its race and sex, in the language of the page; the box of the sound settings turns it off and the choice is kept;
2) the Shadowform is heard as the fight begins, the soulstone as the fallen hero rises, the poison and the knockdown of an enemy's blow as they take hold, so do Sloth and Sludge of Malathrom's minions;
3) the priest raises the fallen after the fight; 4) x4 is silent in the fight, and the fight goes the same way.
The page gets a probe while it is served; the game itself has none.
python3 scripts/build_combined_preview.py && python3 scripts/test_battle_moments_browser.py"""
import functools, http.server, json, threading
from pathlib import Path
from playwright.sync_api import sync_playwright
from browser_test_page import game_clock, play_for, shown

ROOT = Path(__file__).resolve().parents[1]; KEY, ANCHOR = 'azeroth-arms-hero-v1', '  function soundClear() {'
D = json.loads((ROOT / 'scripts/data/classic-battle-sounds.json').read_text(encoding='utf-8')); S = json.loads((ROOT / 'scripts/data/classic-spell-sounds.json').read_text(encoding='utf-8'))
PROBE = r"""  window.__m = { log: [], files: [], lack: [] };
  const spellPlain = spellSound; spellSound = function (key, event, sec, who) { const v = spellPlain(key, event, sec, who); window.__m.log.push([key, event, !!v]); return v; };
  const startPlain = soundStart; soundStart = function (v, list) { window.__m.files.push(list); return startPlain.apply(this, arguments); };
  const lackPlain = lackSpeech; lackSpeech = function (u) { const v = lackPlain(u); window.__m.lack.push([u.isMain, !!v]); return v; };
"""


class Page(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass

    def do_GET(self):
        if self.path.split('?')[0] != '/combined.html': return super().do_GET()
        text = (ROOT / 'preview/combined.html').read_text(encoding='utf-8'); assert text.count(ANCHOR) == 1, 'the place of the probe (script-06/175)'
        body = text.replace(ANCHOR, PROBE + ANCHOR).encode(); self.send_response(200); self.send_header('Content-Type', 'text/html; charset=utf-8'); self.send_header('Content-Length', str(len(body))); self.end_headers(); self.wfile.write(body)


srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Page, directory=str(ROOT / 'preview'))); threading.Thread(target=srv.serve_forever, daemon=True).start()
MATES = {'g_v1': ('warrior', 'prot', 'Торбин', 'dwarf'), 'g_v2': ('mage', 'frost', 'Мирелла', 'human'), 'g_v3': ('rogue', 'combat', 'Зиль', 'gnome'), 'g_v4': ('hunter', 'mm', 'Гарет', 'nelf')}
HERO = {'id': 'moment-1', 'name': 'Голос', 'race': 'nelf', 'gender': 'female', 'cls': 'priest', 'level': 25, 'xpCurve': 2, 'hxp': {}, 'party': ['me', *MATES], 'specs': {'me': 'shadow', **{k: v[1] for k, v in MATES.items()}}, 'talentsV': 2,
        'items': {'159': 12, '5194': 1}, 'gear': {'mainhand': 5194}, 'money': 900, 'q': {}, 'zone': 'westfall', 'at': 'sentinel', 'explored': {'sentinel': 1}, 'intro': {'elwynn': 1, 'westfall': 1}, 'starterKit': 1, 'starterMeals': 1, 'onboarding': False,
        'tav': {'st': 1, 'coll': {k: {'cls': c, 'n': n, 'sp': s, 'br': 0, 'r': 0, 'k': 0, 'race': r, 't': 1} for k, (c, s, n, r) in MATES.items()}}}
# an ogre that knocks down and a thief with a poisoned knife; ours live long; the rogue falls with a soulstone on it; d.end: then the hunter falls for good, the enemies after it
MAKE = """(d)=>{const make=Battle.createBattle,run=Battle.newRun;Battle.newRun=function(){const r=run.apply(this,arguments);r.rooms=['stock_hall','stock_targorr'];return r};Battle.ENCOUNTERS.stock_hall.enemies=d.foes||['lm_ogre','hb_thief'];
  Battle.createBattle=function(a){if(a.encounter==='test'||a.preview)return make.call(this,a);const st=make.call(this,Object.assign({},a,{seed:7}));window.__st=st;
    st.heroes.forEach(u=>{u.hp*=30;u.maxHp*=30});st.enemies.forEach(u=>{const k=u.maxHp>1?99:1e5;u.hp*=k;u.maxHp*=k});const me=st.heroes.find(h=>h.isMain);me.shadowform=true;me.mana=0;st.heroes.find(h=>h.cls==='rogue').soulstone={hp:900,mana:0,src:me.id};return st};
  const w=window.__w={hits:[],told:{},oom:0,rose:0,bad:0},step=Battle.step;Battle.step=function(st){if(st!==window.__st)return step.apply(this,arguments);const of=c=>st.heroes.find(h=>h.cls===c),me=st.heroes.find(h=>h.isMain);
    const fall=u=>{u.hp=1;u.dodgeBase=u.parryBase=-9;st.enemies.forEach(e=>{e.threat=e.threat||{};e.threat[u.id]=(e.threat[u.id]||0)+1e7})};
    if(d.foes)st.enemies.forEach(e=>{e.threat=e.threat||{};e.threat[me.id]=(e.threat[me.id]||0)+1e7});
    if(st.sec>6&&of('rogue').soulstone)fall(of('rogue'));if(d.end&&w.rose&&w.bad){if(of('hunter').hp>0)fall(of('hunter'));else{me.mana=me.maxMana;st.enemies.forEach(e=>{e.hp=Math.min(e.hp,1)})}}
    const e=step.apply(this,arguments);e.forEach(x=>{if(x.t==='dmg')w.hits.push([x.src,x.tgt,Math.round(x.amt)].join());if(x.t==='oom'&&x.id===me.id)w.oom++;if(x.t==='trigger')w.told[x.spell]=(w.told[x.spell]||0)+1;if(x.t==='revive')w.rose++;if(x.t==='debuff'&&st.heroes.some(h=>h.effects.some(f=>f.spell===744||f.spell===5164)))w.bad++});return e}}"""


def start(b, speed=1, lang=None, speech=True, end=False, foes=None):
    pg = game_clock(b.new_context(viewport={'width': 412, 'height': 915}).new_page()); pg.errors = []
    pg.on('pageerror', lambda e: pg.errors.append(str(e))); pg.route('https://**/*', lambda r: r.abort()); pg.goto('http://127.0.0.1:%d/combined.html?ambush=0&testentry=1' % srv.server_port, wait_until='load', timeout=180000)
    pg.evaluate("(d)=>{const h=d.h;for(const k of h.party)h.hxp[k]=Battle.xpAt(h.level);localStorage.clear();localStorage.setItem(d.k,JSON.stringify({chars:[h],cur:h.id,hardcoreTold:true,sound:true,compAll:true,allQ:true}))}", {'k': KEY, 'h': HERO})
    if not speech: assert pg.evaluate("()=>{const b=document.getElementById('az-errorSpeech'),was=b.checked;b.click();return was}"), 'on at first, as in Classic'
    pg.reload(wait_until='load'); assert pg.evaluate("()=>document.getElementById('az-errorSpeech').checked") == speech, 'the choice is kept'
    if lang: pg.evaluate('l=>{document.documentElement.lang=l}', lang)
    pg.locator('#pa-enter').click(); pg.locator('#sel-enter').click()
    pg.locator('#bnav [data-tab="map"]').click(); pg.locator('#dm-map-entry').click(); shown(pg.locator('#dm-lobby [data-dm-start]')); pg.evaluate(MAKE, {'end': end, 'foes': foes}); pg.evaluate("s=>{const b=document.querySelector('[data-speed=\"'+s+'\"]');if(b)b.click()}", speed)
    pg.locator('#dm-lobby [data-dm-start]').click(); play_for(pg, "()=>!document.getElementById('battle').hidden&&!!window.__st", seconds=120)
    return pg


READY = '()=>__w.oom&&__w.rose&&__w.bad&&__w.hits.length>=40'
try:
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required'])
        pg = start(b, end=True); play_for(pg, '()=>__m.log.some(x=>x[0]==="outside:resurrection")', 'the fallen are raised', seconds=200)
        m, w = pg.evaluate('()=>__m'), pg.evaluate('()=>__w'); heard = [tuple(x[:2]) for x in m['log'] if x[2]]
        ru, en = D['speech']['nelf-female']['ru'], D['speech']['nelf-female']['en']; assert len(ru) == len(en) == 3 and m['files'].count(ru) == sum(x[1] for x in m['lack']) >= 1 and en not in m['files'], ('the Russian line', m['lack'])
        assert all(x == [True, True] for x in m['lack'] if x[1]), 'only the own hero'; assert heard.count(('moment:shadowform', 'impact')) == 1 and heard.count(('moment:soulstone', 'cast')) == 1, heard
        proc = [x for x in m['log'] if x[0] in ('foe:744', 'foe:5164')]; assert any(x[1] == 'impact' for x in proc) and any(x[2] for x in proc), ('the poison or the knockdown', proc)
        assert ('outside:resurrection', 'impact') in heard
        assert S['moments']['soulstone']['sounds']['cast'] in m['files'] and not pg.errors, pg.errors; print('ok the moments:', sorted({x[0] for x in heard if ':' in x[0] and x[0][:4] in ('mome', 'outs', 'foe:')})); pg.context.close()
        for speed in (1, 4):  # the minions beat the own hero, as in the fight with Malathrom: what is not about him may be dropped in a noisy fight
            pg = start(b, speed, foes=['malathrom_sloth', 'malathrom_sludge']); play_for(pg, '()=>__w.told[3510]>2&&__w.told[3514]>2', seconds=200); m = pg.evaluate('()=>__m'); loud = {x[0] + ' ' + x[1] for x in m['log'] if x[2]}
            want = {'foe:3510 impact', 'foe:3514 impact'}; assert want <= loud if speed == 1 else not loud, (speed, loud, pg.evaluate('()=>__w.told')); assert not pg.errors, pg.errors; print('ok the minions of Malathrom, x%d' % speed); pg.context.close()
        runs = []
        for speed, lang, speech in ((1, 'en', True), (1, None, False), (4, None, True)):
            pg = start(b, speed, lang, speech); play_for(pg, READY, seconds=200); m = pg.evaluate('()=>__m'); runs.append(pg.evaluate('()=>__w.hits')); said = [l for l in m['files'] if l in (ru, en)]
            assert set(map(str, said)) == ({str(en)} if lang else set()), (speed, lang, speech, said); loud = {x[0] for x in m['log'] if x[2]}
            if speed == 4: assert not loud and not m['files'], ('x4 is silent', loud)
            assert not pg.errors, pg.errors; print('ok x%d, page %s, lines %s: %d said' % (speed, lang or 'ru', 'on' if speech else 'off', len(said))); pg.context.close()
        k = min(map(len, runs)); assert k >= 20 and runs[0][:k] == runs[1][:k] == runs[2][:k], 'sounds do not change the fight'
        b.close()
finally: srv.shutdown()
print('Battle moments passed.')
