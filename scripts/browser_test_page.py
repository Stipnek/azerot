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
    page.wait_for_function(SETTLED, timeout=5000)
    return page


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


def until(page, check, what='', seconds=10):
    """Wait for what must come (check() is true) instead of sleeping for as long as it usually takes; what must NOT come still needs a real pause."""
    end = time.monotonic() + seconds
    while not check():
        assert time.monotonic() < end, what or 'did not come in %s s' % seconds
        page.wait_for_timeout(50)
