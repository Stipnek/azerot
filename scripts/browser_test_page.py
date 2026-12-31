"""Serve a built page to a browser test from disk, with its pictures and sounds beside it.

preview/index.html holds every picture and sound inline (about 100 MB): Chromium read all of it on every load, most of
a test's time. page_dir(html) writes the page the test wants (often with test hooks added) into a temporary folder the way the released page is
made (scripts/externalize_assets.py): the same markup and code, the files in assets/. Everything else of preview/ is linked next to it, so the
test's own HTTP server serves it all.
"""
import atexit, functools, http.server, os, shutil, tempfile, threading, time
from pathlib import Path

from externalize_assets import EXT, externalize

PREVIEW = Path(__file__).resolve().parent.parent / 'preview'


def page_dir(html, name='index.html', pictures_inline=False):
    """pictures_inline: for a test that checks that a picture is embedded in the page; only the sounds go to files."""
    tmp = Path(tempfile.mkdtemp(prefix='azerot-page-'))
    atexit.register(shutil.rmtree, tmp, True)
    light, _ = externalize(html.encode('utf-8'), tmp, [m for m in EXT if m.startswith('audio/')] if pictures_inline else tuple(EXT))
    (tmp / name).write_bytes(light)
    for folder in (PREVIEW, PREVIEW / 'assets'):
        for entry in folder.iterdir() if folder.is_dir() else ():
            link = tmp / entry.relative_to(PREVIEW)
            if not link.exists():
                os.symlink(entry, link)
    return str(tmp)


def light_preview(name='index.html'):
    """The folder preview/ with a light copy of one of its pages."""
    return page_dir((PREVIEW / name).read_text(encoding='utf-8'), name)


# Windows open and close in 0.14-0.18 s and a pressed button is a little smaller (src/styles.css «Движение»): a test that measures places or asks
# whether a window is gone waits for the end of the movement first.
SETTLED = """()=>!document.querySelector('.ui-press,.ui-let')&&!document.getAnimations().some(a=>a.playState==='running'&&(/^ui-/.test(a.animationName||'')||/^(display|overlay|opacity|translate|scale)$/.test(a.transitionProperty||'')))"""


def settle(page):
    if page.evaluate('()=>!!window.__clock'):
        play_for(page, SETTLED, step=50)
    else:
        page.wait_for_function(SETTLED, timeout=5000)
    return page


def still(element):
    """Wait for the end of the movement of one element and of all inside it (a notice that slides in), before it is measured or photographed."""
    if element.evaluate('()=>!!window.__clock'):
        play_until(element.page, lambda: element.evaluate("(e)=>!e.getAnimations({subtree:true}).some(a=>a.playState==='running'&&a.effect.getComputedTiming().endTime<1e5)"), 'it stands still', step=50)
    else:
        element.evaluate("(e)=>Promise.all(e.getAnimations({subtree:true}).filter(a=>a.effect.getComputedTiming().endTime<1e5).map(a=>a.finished.catch(()=>0))).then(()=>0)")
    return element


def open_tab(page, name):
    """Bring a tab to the screen: a press on the one already open would close it (owner 2026-12-28)."""
    tab = page.locator('#bnav [data-tab="%s"]' % name)
    if tab.get_attribute('aria-current') != 'page':
        tab.click()


class Quiet(http.server.SimpleHTTPRequestHandler):
    """Files of a folder without a line in the log for each; a page closed before its files have come is no error."""

    def log_message(self, *args):
        pass

    def copyfile(self, source, outputfile):
        try:
            super().copyfile(source, outputfile)
        except (BrokenPipeError, ConnectionResetError):
            pass


def serve(folder=PREVIEW, handler=Quiet):
    """A server of the folder on a free port, running until the test ends; .server_port is the port."""
    server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(handler, directory=str(folder)))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    return server


# The game's own clock (lib_game_clock.js). After game_clock(page) — before the page is opened — the timers, frames, movements and dates of the page belong
# to the test: later(page, ms) plays so many milliseconds of the game at once. Ten seconds of a cast take a moment, and are ten seconds on a slow machine too.
# A fight, a road and a cast stand still until the test plays them; the rest goes on by itself. Real time stays with pictures, sound and the work of the machine.
CHANCE = """{let a=0,n=0;const fresh=()=>{a=%d+7919*n++};fresh();['click','keydown'].forEach(k=>addEventListener(k,fresh,true));
Math.random=()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}"""


def patience(page, pages=[]):
    """A press and wait_for on a page with the clock of the game play the game until the thing is there, as a player waits for the end of a road."""
    from playwright.sync_api import Locator
    if not pages:
        press, wait = Locator.click, Locator.wait_for

        def click(self, **k):
            if self.page in pages and not k.get('force') and self.count() < 2:  # more than one: the library itself tells about it
                play_while(self.page, lambda: not (self.is_visible() and self.is_enabled()))
            return press(self, **k)

        def wait_for(self, **k):
            if self.page in pages and k.get('state') != 'attached' and self.count() < 2:
                play_while(self.page, self.is_visible if k.get('state') == 'hidden' else lambda: k.get('state') != 'detached' and not self.is_visible() or k.get('state') == 'detached' and self.count())
            return wait(self, **k)
        Locator.click, Locator.wait_for = click, wait_for
    pages.append(page)


def play_while(page, waiting, seconds=120, step=100):
    for _ in range(int(seconds * 1000 / step)):
        if not waiting():
            return
        later(page, step)


def game_clock(page, seed=7, fps=20):
    """seed: the same «random» numbers after every load and every press, so a fight goes the same way every time; TEST_SEED=n tries another luck. None leaves the chance.
    fps: frames drawn in a second played by later(); 60 only for a test of the smoothness itself."""
    page.add_init_script((Path(__file__).with_name('lib_game_clock.js')).read_text(encoding='utf-8').replace('__FPS__', str(fps)))
    patience(page)
    if seed is not None:
        page.add_init_script(CHANCE % int(os.environ.get('TEST_SEED') or seed))
    return page


def asked(page, js, arg=None):
    """The page may load itself anew just now (a save from another device): what was asked of the old one is gone with it."""
    from playwright.sync_api import Error
    try:
        page.evaluate(js, arg)
    except Error as e:
        if 'navigation' not in str(e):
            raise


def later(page, ms):
    asked(page, '(ms)=>window.__clock?__clock.later(ms):new Promise(r=>setTimeout(r,ms))', ms)  # a page without the clock of the game: in real time
    return page


def hold(page, on=True):
    """The whole game stands still until the test plays it, not only a fight, a road and a cast. on=False: they go by themselves too. Till the next load of the page."""
    page.evaluate('(on)=>__clock.hold(on)', on)
    return page


def play_until(page, check, what='', seconds=120, step=250):
    """Play the game on until check() is true; seconds are of the game, so the answer does not depend on the machine. Gives the milliseconds played."""
    for ms in range(0, int(seconds * 1000), step):
        if check():
            return ms
        later(page, step)
    until(page, check, what or 'did not come in %s s of the game' % seconds, 15)  # a picture or a file may still be on its way on a slow machine
    return int(seconds * 1000)


def play_for(page, js, arg=None, what='', seconds=120, step=250):
    """play_until for a question to the page itself."""
    return play_until(page, lambda: page.evaluate(js, arg), what or 'did not come: ' + js[:160], seconds, step)


PICTURES = """async all=>{const own=all.flatMap(e=>[e,...e.querySelectorAll('img')]).filter(i=>i.tagName==='IMG'&&i.loading!=='lazy'&&i.getClientRects().length);
  await new Promise(ok=>{const c=new MessageChannel();c.port1.onmessage=ok;c.port2.postMessage(0)});return own.every(i=>i.complete)}"""  # one turn of the page, for the load events to be heard


def more(pg):
    """Open what the results keep behind «Ещё» (a lost fight shows it at once)."""
    if pg.locator('#resmore').count() and pg.locator('#resmorebox').is_hidden(): pg.locator('#resmore').click()


def shown(locator, seconds=120):
    """Play the game on until this is on the screen: a window at the end of a road, the results of a fight. Its pictures are there too:
    until then an icon shows a stand-in («·»), which a slow machine would read as text. A picture that never comes (3 real seconds) is for the test to judge."""
    play_until(locator.page, locator.is_visible, 'not on the screen: %s' % locator, seconds)
    end = time.monotonic() + 3
    while time.monotonic() < end and not locator.evaluate_all(PICTURES):
        locator.page.wait_for_timeout(20)
    return locator


def until(page, check, what='', seconds=10):
    """Wait for what must come (check() is true) instead of sleeping for as long as it usually takes; what must NOT come still needs a real pause."""
    end = time.monotonic() + seconds
    while not check():
        assert time.monotonic() < end, what or 'did not come in %s s' % seconds
        page.wait_for_timeout(50)
        asked(page, '()=>window.__clock&&__clock.stands()&&__clock.later(50)')  # a fight or a road goes on meanwhile, as fast as in life
