"""How smooth the interface is on a phone (owner 2026-12-26): a walk through the game at 390x844 with the processor slowed 4 times.
For every touch: the milliseconds until the screen first answers and the share of frames longer than 34 ms in the 0.7 s after it.

python3 scripts/measure_ui_motion.py [folder with combined.html, default preview] [--out result.json] [--shots folder] [--only part of a step name]
Synthetic isolated saves. Chromium in a container without a video card: compare two builds on one machine, not with a real phone.
A finger stays on the glass for 80 ms, so a control that answers only to a click cannot answer sooner than that."""
import argparse, copy, functools, http.server, json, statistics, threading
from pathlib import Path
from playwright.sync_api import sync_playwright

KEY = 'azeroth-arms-hero-v1'
HOLD, AFTER = 80, 700
args = argparse.ArgumentParser()
args.add_argument('folder', nargs='?', default='preview'); args.add_argument('--out'); args.add_argument('--shots'); args.add_argument('--only', default=''); args.add_argument('--video'); args.add_argument('--parts', default='creation,windows,road,fight')
A = args.parse_args()


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(Path(A.folder).resolve())))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{srv.server_port}/combined.html?ambush=0'
ITEMS = {'1455': 1, '3192': 1, '2954': 1, '858': 7, '2589': 30, '159': 12, '2175': 1, '4540': 9}
HERO = {'id': 'm-1', 'lastEntered': 2, 'name': 'Аэлин', 'race': 'human', 'cls': 'warrior', 'level': 21, 'xpCurve': 2, 'hxp': {}, 'party': ['me', 'priest'], 'specs': {'me': 'arms'}, 'talentsV': 2, 'items': ITEMS,
        'gear': {'mainhand': 3192}, 'money': 128640, 'q': {}, 'zone': 'elwynn', 'at': 'ew_stormwind', 'explored': {'ew_stormwind': 1, 'goldshire': 1}, 'intro': {'elwynn': 1, 'westfall': 1, 'dunmorogh': 1},
        'starterKit': 1, 'starterMeals': 1, 'onboarding': False, 'tav': {'st': 45, 'coll': {}}}
OTHER = dict(copy.deepcopy(HERO), lastEntered=1, id='m-2', name='Мира', cls='priest', specs={'me': 'holy'}, level=12, party=['me'])

# One measured touch: when it began, the first frame with a change of the page or a running animation, the lengths of the frames after it.
PROBE = """()=>{const w=window.__m={on:false};let last=0;
  const look=e=>{const c=getComputedStyle(e);return [c.borderImageSource,c.scale,c.transform,c.opacity,c.filter,c.backgroundColor].join()};
  const shown=n=>{const e=n.nodeType===1?n:n.parentElement;if(!e||!e.isConnected||e.closest('#w-more[hidden],audio,head'))return false;const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&r.bottom>0&&r.top<innerHeight&&(!e.checkVisibility||e.checkVisibility())};
  const seen=()=>{if(w.on&&!w.changed)w.changed=true};
  new MutationObserver(ms=>{if(w.on&&!w.changed&&ms.some(m=>!(m.type==='attributes'&&(/^aria-live|data-vitals/.test(m.attributeName)||m.target===document.documentElement))&&(shown(m.target)||m.attributeName==='hidden'||m.attributeName==='open')))seen()}).observe(document.documentElement,{childList:true,subtree:true,attributes:true,characterData:true});
  document.addEventListener('scroll',seen,true);
  document.addEventListener('pointerdown',e=>{if(!w.armed)return;w.armed=false;w.on=true;w.t0=performance.now();w.changed=false;w.first=0;w.frames=[];w.long=0;w.target=e.target.closest('button,summary,select,label,[role=button]')||e.target;w.look=look(w.target);w.base=new Set(document.getAnimations());last=0},true);
  new PerformanceObserver(l=>l.getEntries().forEach(e=>{if(w.on)w.long=Math.max(w.long,e.duration)})).observe({entryTypes:['longtask']});
  const tick=t=>{if(w.on){const now=performance.now();if(last)w.frames.push(t-last);last=t;
    if(!w.first&&(w.changed||w.target.isConnected&&look(w.target)!==w.look||document.getAnimations().some(a=>!w.base.has(a))))w.first=now-w.t0}requestAnimationFrame(tick)};requestAnimationFrame(tick)}"""


class Walk:
    def __init__(self, page):
        self.pg, self.rows, self.cdp = page, [], page.context.new_cdp_session(page)

    def slow(self, rate=4):
        self.cdp.send('Emulation.setCPUThrottlingRate', {'rate': rate})

    def tap(self, name, target, wait=0, after=AFTER):
        """A finger on the element: down, 80 ms, up. target — a selector or a locator."""
        loc = target if hasattr(target, 'first') else self.pg.locator(target)
        loc = loc.first
        try:
            loc.wait_for(state='visible', timeout=2500)
            loc.scroll_into_view_if_needed(timeout=4000); self.pg.wait_for_timeout(250); box = loc.bounding_box()
        except Exception as e:
            print('  - нет на экране:', name, str(e).split('\n')[0][:90]); return False
        x, y = box['x'] + box['width'] / 2, box['y'] + box['height'] / 2
        self.pg.evaluate('()=>{__m.armed=true}')
        self.cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': x, 'y': y}]})
        self.pg.wait_for_timeout(HOLD)
        self.cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
        self.pg.wait_for_timeout(after)
        r = self.pg.evaluate('()=>{const m=__m;m.on=false;return m.t0?{first:m.first,frames:m.frames,long:m.long}:null}')
        if r and A.only in name:
            f = r['frames']; self.rows.append({'step': name, 'ms': round(r['first']) or None, 'slow': round(100 * sum(x > 34 for x in f) / max(1, len(f))), 'worst': round(max(f or [0])), 'frames': len(f), 'n34': sum(x > 34 for x in f)})
            q = self.rows[-1]; print(f"  {name}: отклик {q['ms']} мс, кадров дольше 34 мс {q['slow']}%, худший {q['worst']} мс")
        if A.shots:
            self.pg.screenshot(path=f'{A.shots}/{len(self.rows):02d}.png')
        if wait:
            self.pg.wait_for_timeout(wait)
        return True

    def watch(self, name, ms):
        """Frames while nobody touches the screen: a road, a fight."""
        f = self.pg.evaluate("""(ms)=>new Promise(d=>{const f=[];let l=0;const s=performance.now(),k=t=>{if(l)f.push(t-l);l=t;performance.now()-s<ms?requestAnimationFrame(k):d(f)};requestAnimationFrame(k)})""", ms)
        self.rows.append({'step': name, 'ms': None, 'slow': round(100 * sum(x > 34 for x in f) / max(1, len(f))), 'worst': round(max(f)), 'frames': len(f), 'n34': sum(x > 34 for x in f)})
        q = self.rows[-1]; print(f"  {name}: кадров дольше 34 мс {q['slow']}% из {len(f)}, худший {q['worst']} мс")


def page(browser, save):
    opts = {'viewport': {'width': 390, 'height': 844}, 'has_touch': True, 'is_mobile': True}
    if A.video:
        opts.update(record_video_dir=A.video, record_video_size={'width': 390, 'height': 844})
    pg = browser.new_context(**opts).new_page(); pg.set_default_timeout(20000); pg.errors = []
    pg.on('pageerror', lambda e: pg.errors.append(str(e))); pg.route('https://**/*', lambda r: r.abort())
    pg.goto(URL, wait_until='load', timeout=120000); pg.wait_for_function('!!window.Battle')
    pg.evaluate("""({key,save})=>{localStorage.clear();if(save){save.chars.forEach(h=>h.party.forEach(k=>h.hxp[k]=Battle.xpAt(h.level)));localStorage.setItem(key,JSON.stringify(save))}}""", {'key': KEY, 'save': save})
    pg.reload(wait_until='load'); pg.evaluate(PROBE)
    return pg


def creation(browser):
    pg = page(browser, None); w = Walk(pg); w.slow()
    w.tap('Вход: играть', '#pa-enter')
    w.tap('Создание: раса', '#screen-races [data-race="nelf"], #screen-races button >> nth=2'); w.tap('Создание: далее', '#cr-go'); w.tap('Создание: класс', '#cr-page button >> nth=2')
    w.tap('Создание: далее к внешности', '#cr-go'); pg.locator('#cr-name').fill('Проба'); w.tap('Создание: готово', '#cr-go')
    return w


def windows(browser):
    pg = page(browser, {'chars': [HERO, OTHER], 'cur': 'm-1', 'sound': False, 'compAll': True, 'hardcoreTold': True, 'allQ': True}); w = Walk(pg)
    pg.locator('#pa-enter').click(); w.slow()
    w.tap('Выбор героя: войти', '#sel-enter', after=1500)
    nav = lambda t: f'#bnav [data-tab="{t}"]'
    town = lambda name: pg.locator('#az-services-menu .az-svc-action', has_text=name)
    w.tap('Меню: карта', nav('map')); w.tap('Журнал: задание', '#map .qn:not(.rare)'); w.tap('Задание: закрыть', '#qclose')
    if pg.locator('.wmb').count():
        w.tap('Карта мира: открыть', '.wmb'); w.tap('Карта мира: закрыть', '#wmclose')
    w.tap('Город: открыть', '#az-services-toggle'); w.tap('Торговец: открыть', town('Торговец'))
    w.tap('Торговец: вкладка', '#az-vendor .ui-tab[aria-selected="false"], dialog[open] [role=tab][aria-selected="false"]'); w.tap('Торговец: вкладка назад', 'dialog[open] [role=tab][aria-selected="false"]')
    w.tap('Торговец: вещь', 'dialog[open] .az-mf-item, dialog[open] .az-mf-slot'); w.tap('Торговец: закрыть', 'dialog[open] :is(.az-mf-close,.ui-close,.az-cf-close)')
    w.tap('Город: открыть снова', '#az-services-toggle'); w.tap('Почта: открыть', town('Почта')); w.tap('Почта: вкладка «Отправить»', '[data-mail-tab="in"]'); w.tap('Почта: вкладка назад', '[data-mail-tab="send"]')
    w.tap('Почта: выбрать вещь', '[data-mail-item]'); w.tap('Почта: все деньги', '[data-mail-all="money"]'); w.tap('Почта: закрыть', '[data-mail-close]')
    w.tap('Герой', nav('hero')); w.tap('Сумка: открыть', pg.locator('#w-hero .ui-tab', has_text='Экипировка')); w.tap('Сумка: вещь', 'dialog[open] .az-cb-slot:has(img)')
    if pg.locator('dialog[open]').count():
        w.tap('Сумка: закрыть', 'dialog[open] :is(.az-cf-close,.ui-close)')
    w.tap('Умения', nav('book')); w.tap('Умения: вкладка', '#w-book [data-book-tab="passive"]'); w.tap('Умения: все', '#w-book [data-book-tab="all"]'); w.tap('Умения: таланты', '#w-book [data-book-tab="talents"], #w-book [data-tw-launch]')
    if pg.locator('dialog[open]').count():
        w.tap('Таланты: ветка', 'dialog[open] [data-tw-tab][aria-pressed="false"]'); w.tap('Таланты: закрыть', 'dialog[open] [data-tw-close]')
    w.tap('Умения: снова все', '#w-book [data-book-tab="all"]'); w.tap('Умения: описание', '#w-book [data-book-skill="rend"]')
    if pg.locator('dialog[open]').count():
        w.tap('Умения: закрыть', 'dialog[open] :is([data-book-close],.ui-close)')
    w.tap('Отряд', nav('party')); w.tap('Отряд: пустое место', '#slots [data-empty-slot]'); w.tap('Подбор: фильтр', 'dialog[open] .ui-tab[data-role="heal"], dialog[open] .ui-tab >> nth=1')
    if pg.locator('dialog[open]').count():
        w.tap('Подбор: закрыть', 'dialog[open] :is([data-close],.ui-close)')
    w.tap('Ещё', nav('more')); w.tap('Меню: карта снова', nav('map'))
    w.tap('Город: к аукциону', '#az-services-toggle'); w.tap('Таверна: открыть', town('Таверна')); w.tap('Таверна: закрыть', '#tavclose')
    w.tap('Город: аукцион', '#az-services-toggle'); w.tap('Аукцион: открыть', town('Аукцион'), after=1000)
    if pg.locator('#auction[open]').count():
        w.tap('Аукцион: лот', '#auction .auction-list :is(summary, button, .ui-item-row)'); w.tap('Аукцион: вкладка', '#auction [data-auction-tab][aria-selected="false"]'); w.tap('Аукцион: вкладка назад', '#auction [data-auction-tab="lots"]'); w.tap('Аукцион: закрыть', '[data-auction-close]')
    return w


def fight(browser):
    hero = dict(copy.deepcopy(HERO), cls='mage', specs={'me': 'fire', 'warrior': 'prot'}, level=25, party=['me', 'warrior', 'priest', 'rogue', 'hunter'], zone='westfall', at='sentinel')
    pg = page(browser, {'chars': [hero], 'cur': 'm-1', 'sound': False, 'compAll': True, 'hardcoreTold': True, 'allQ': True, 'speed': 2}); w = Walk(pg)
    pg.locator('#pa-enter').click(); pg.locator('#sel-enter').click(); pg.locator('#bnav [data-tab="map"]').click()
    pg.evaluate("()=>{const n=Battle.newRun;Battle.newRun=function(){const r=n.apply(this,arguments);r.rooms=['stock_hall'];return r}}")
    w.slow(); w.tap('Подземелье: окно', '#dm-map-entry'); w.tap('Подземелье: начать', '#dm-lobby [data-dm-start]', after=2000)
    w.watch('Бой x2, 8 с', 8000); w.tap('Бой: скорость', '[data-speed="1"], [data-speed="4"]'); w.tap('Бой: журнал', '#logbtn'); w.tap('Бой: журнал закрыть', '#logbtn'); w.tap('Бой: пауза', '#pause'); w.tap('Бой: дальше', '#pause')
    pg.locator('[data-speed="8"]').click(); w.watch('Бой x8, 6 с', 6000)
    try:
        pg.locator('#result').wait_for(state='visible', timeout=150000); w.watch('Итоги: появление', 1000); w.tap('Итоги: вкладка', '#result summary')
    except Exception as e:
        print('  итогов нет', str(e)[:80])
    return w


def road(browser):
    pg = page(browser, {'chars': [HERO], 'cur': 'm-1', 'sound': False, 'hardcoreTold': True}); w = Walk(pg)
    pg.locator('#pa-enter').click(); pg.locator('#sel-enter').click(); pg.locator('#bnav [data-tab="map"]').click(); w.slow()
    w.tap('Дорога: пойти', '#map .qn[data-pl]:not([data-pl="ew_stormwind"])'); w.tap('Дорога: выполнять', '#q-take, #q-go, #q-fight'); w.watch('Дорога, 4 с', 4000)
    return w


with sync_playwright() as p:
    b = p.chromium.launch(); rows, errors = [], []
    for part in [f for f in (creation, windows, road, fight) if f.__name__ in A.parts.split(',')]:
        print(part.__name__); w = part(b); rows += w.rows; errors += w.pg.errors; w.pg.context.close()
    b.close()
taps = [r for r in rows if r['ms']]
total = {'taps': len(taps), 'median_ms': round(statistics.median(r['ms'] for r in taps)), 'p90_ms': sorted(r['ms'] for r in taps)[int(len(taps) * .9)], 'under_100': sum(r['ms'] < 100 for r in taps),
         'no_answer': [r['step'] for r in rows if not r['ms'] and ',' not in r['step']], 'slow_share': round(100 * sum(r['n34'] for r in rows) / sum(r['frames'] for r in rows), 1)}
print(json.dumps(total, ensure_ascii=False)); print('errors', errors)
if A.out:
    Path(A.out).write_text(json.dumps({'total': total, 'rows': rows}, ensure_ascii=False, indent=1), encoding='utf-8')
