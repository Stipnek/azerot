"""Serve an instrumented copy of a built page to a browser test from disk.

Tests that inject test hooks into preview/index.html or preview/arms-hero.html (41 MB with every picture inlined) used to hand the
page to Chromium through Playwright's page.route(...).fulfill(body=html): about 12 s per page load, most of a test's time.
page_dir(html) writes the page as index.html into a temporary folder next to links to everything else in preview/, so the test's
own HTTP server serves it like any file (under a second).
"""
import atexit, os, shutil, tempfile
from pathlib import Path

PREVIEW = Path(__file__).resolve().parent.parent / 'preview'


def page_dir(html):
    tmp = tempfile.mkdtemp(prefix='azerot-page-')
    atexit.register(shutil.rmtree, tmp, True)
    for entry in PREVIEW.iterdir():
        if entry.name != 'index.html':
            os.symlink(entry, Path(tmp) / entry.name)
    (Path(tmp) / 'index.html').write_text(html, encoding='utf-8')
    return tmp
