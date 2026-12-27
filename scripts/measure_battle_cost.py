"""What the same fight, or the same walk over the map, costs the browser (owner 2026-12-26: a smooth battle).
python3 scripts/measure_battle_cost.py [folder with combined.html, default preview] [--walk | --start] [--speed 2] [--secs 8] [--rate 1] [--runs 1]
The fight is always the same one: the seed of the battle and Math.random are fixed. With --rate 1 every build draws its 60 frames a second, so TaskDuration — the work
of the page in these seconds — compares two builds within a few percent. With --rate 4 the page is overloaded and the share of long frames shows, but it jumps from run
to run: several runs by turns. --start: a party that has never fought leaves the window of the dungeon at once (rate 4): the long pieces of work, ms, up to the battle and in it. Only on a free machine; Chromium without a video card draws by the processor. The save is made up."""
import argparse, functools, http.server, json, threading
from pathlib import Path
from playwright.sync_api import sync_playwright

args = argparse.ArgumentParser()
args.add_argument('folder', nargs='?', default='preview'); args.add_argument('--walk', action='store_true'); args.add_argument('--start', action='store_true'); args.add_argument('--speed', type=int, default=2)
args.add_argument('--secs', type=float); args.add_argument('--rate', type=int, default=0); args.add_argument('--runs', type=int, default=1)
A = args.parse_args(); SECS = A.secs or (3 if A.walk or A.start else 8); A.rate = A.rate or (4 if A.start else 1)
KEYS = ('TaskDuration', 'ScriptDuration', 'RecalcStyleDuration', 'LayoutDuration', 'RecalcStyleCount', 'LayoutCount')
HERO = {'id': 'm-1', 'name': 'Аэлин', 'race': 'human', 'cls': 'mage', 'level': 25, 'xpCurve': 2, 'hxp': {}, 'party': ['me', 'warrior', 'priest', 'rogue', 'hunter'], 'specs': {'me': 'fire', 'warrior': 'prot'},
        'talentsV': 2, 'items': {'159': 12}, 'gear': {}, 'money': 900, 'q': {}, 'zone': 'westfall', 'at': 'sentinel', 'explored': {'sentinel': 1}, 'intro': {'elwynn': 1, 'westfall': 1},
        'starterKit': 1, 'starterMeals': 1, 'onboarding': False, 'tav': {'st': 1, 'coll': {}}}
SEED = """([hero,speed])=>{hero.party.forEach(k=>hero.hxp[k]=Battle.xpAt(hero.level));localStorage.clear();
  localStorage.setItem('azeroth-arms-hero-v1',JSON.stringify({chars:[hero],cur:hero.id,sound:false,compAll:true,hardcoreTold:true,allQ:true,speed}))}"""
SAME = """()=>{let x=12345;Math.random=()=>{x=(x*1103515245+12345)&0x7fffffff;return x/0x7fffffff};
  const make=Battle.createBattle;Battle.createBattle=function(o){return make.call(this,o.encounter!=='test'&&!o.preview?Object.assign({},o,{seed:777}):o)};
  const run=Battle.newRun;Battle.newRun=function(){const r=run.apply(this,arguments);r.rooms=['stock_hall'];return r}}"""
FRAMES = """(ms)=>new Promise(done=>{const f=[];let last=0;const from=performance.now(),k=t=>{if(last)f.push(t-last);last=t;performance.now()-from<ms?requestAnimationFrame(k):done(f)};requestAnimationFrame(k)})"""


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(Path(A.folder).resolve())))
threading.Thread(target=srv.serve_forever, daemon=True).start()
with sync_playwright() as p:
    b = p.chromium.launch()
    for _ in range(A.runs):
        pg = b.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True).new_page(); pg.route('https://**/*', lambda r: r.abort())
        pg.goto(f'http://127.0.0.1:{srv.server_port}/combined.html?ambush=0', wait_until='load'); pg.wait_for_function('!!window.Battle'); pg.evaluate(SEED, [HERO, A.speed]); pg.reload(wait_until='load'); pg.evaluate(SAME)
        for step in ('#pa-enter', '#sel-enter', '#bnav [data-tab="map"]', '#dm-map-entry'):
            pg.locator(step).click()
        if A.start:
            pg.context.new_cdp_session(pg).send('Emulation.setCPUThrottlingRate', {'rate': A.rate})
            pg.evaluate("()=>{window.__l=[];new PerformanceObserver(o=>o.getEntries().forEach(e=>__l.push([e.startTime,Math.round(e.duration)]))).observe({entryTypes:['longtask']});window.__go=performance.now();document.querySelector('#dm-lobby [data-dm-start]').click()}")
            pg.locator('#battle').wait_for(state='visible', timeout=60000); seen = pg.evaluate('()=>performance.now()'); pg.wait_for_timeout(SECS * 1000); go, tasks = pg.evaluate('()=>[__go,__l]')
            before, after = ([d for t, d in tasks if (t < seen) == way] for way in (True, False))
            print(json.dumps({'until the battle, ms': round(seen - go), 'longest before': sorted(before)[-3:], 'longest in it': sorted(after)[-3:], 'pieces over 100 ms in it': sum(d > 100 for d in after)}), flush=True); pg.context.close(); continue
        pg.wait_for_timeout(2500); pg.locator('#dm-lobby [data-dm-start]').click(); pg.locator('#mapv.walking' if A.walk else '#battle').wait_for(state='visible', timeout=60000)
        cdp = pg.context.new_cdp_session(pg); cdp.send('Performance.enable'); cdp.send('Emulation.setCPUThrottlingRate', {'rate': A.rate}); pg.wait_for_timeout(200 if A.walk else 1200)
        look = lambda: {m['name']: m['value'] for m in cdp.send('Performance.getMetrics')['metrics']}
        was = look(); f = pg.evaluate(FRAMES, SECS * 1000); now = look()
        print(json.dumps(dict({k: round(now[k] - was[k], 3) for k in KEYS}, frames=len(f), long34=round(100 * sum(x > 34 for x in f) / len(f), 1), worst=round(max(f)))), flush=True); pg.context.close()
    b.close()
