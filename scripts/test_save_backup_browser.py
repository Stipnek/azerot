"""Slice 1 step 1 (В94–В95): save backup and export in the real built game, Chromium, isolated synthetic saves only.
Checks per build (preview/index.html with the normal key; preview/combined.html, the release candidate, with the hero key):
a copy is made only when the build marker changes, identical data is not copied twice, only 3 latest copies are kept;
«Ещё»: export downloads a file, import of that file restores the same save, a broken file changes nothing,
«Вернуть» puts back a copy and keeps the replaced save as «До замены». Not covered: physical devices, Safari, real production saves."""
import functools, http.server, json, sys, threading
from pathlib import Path
from playwright.sync_api import sync_playwright

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory='preview'))
threading.Thread(target=srv.serve_forever, daemon=True).start()
BASE = 'http://127.0.0.1:%d/' % srv.server_port
COPIES = '()=>Object.keys(localStorage).filter(k=>/^azeroth-backup-\\d{4}-/.test(k)).sort().map(k=>JSON.parse(localStorage.getItem(k)))'

def hero(money):
    return {'id': 'bk-1', 'name': 'Копия', 'race': 'human', 'cls': 'warrior', 'level': 3, 'xpCurve': 2, 'hxp': {'me': 900}, 'party': ['me'], 'specs': {'me': 'arms'},
            'items': {}, 'gear': {}, 'money': money, 'q': {}, 'zone': 'elwynn', 'at': 'goldshire', 'intro': {'elwynn': 1},
            'v57migrated': True, 'v57onboarding': False, 'starterKit': 1, 'tav': {'st': 0, 'coll': {}}}

def save_text(money):
    return json.dumps({'chars': [hero(money)], 'cur': 'bk-1', 'sound': False, 'compAll': False}, ensure_ascii=False)

def run(page_name, key, entry):
    errors = []
    with sync_playwright() as p:
        b = p.chromium.launch()
        c = b.new_context(viewport={'width': 390, 'height': 844}, accept_downloads=True); pg = c.new_page()
        pg.on('pageerror', lambda e: errors.append(str(e)))
        pg.route('https://**/*', lambda r: r.abort())
        mark = 'azeroth-backup-build-' + key

        def load():
            pg.reload(wait_until='domcontentloaded') if pg.url.startswith(BASE) else pg.goto(BASE + page_name, wait_until='domcontentloaded', timeout=180000)
            pg.wait_for_function('!!window.Battle && document.readyState!=="loading"', timeout=180000); pg.wait_for_timeout(300)

        def seed(money, marker):
            pg.evaluate('(d)=>{localStorage.setItem(d.k,d.s);if(d.m===null)localStorage.removeItem(d.mk);else localStorage.setItem(d.mk,d.m);}', {'k': key, 's': save_text(money), 'mk': mark, 'm': marker})

        load()
        build = pg.evaluate('()=>JSON.parse(document.getElementById("az-build-metadata").textContent).sourceCommit')
        assert pg.evaluate('(m)=>localStorage.getItem(m)', mark) == build, 'fresh start records the build'
        assert pg.evaluate(COPIES) == [], 'no save, no copy'
        # 1. Build changed: exactly the stored save is copied, before the game touches it.
        seed(11, None); load()
        cp = pg.evaluate(COPIES)
        assert len(cp) == 1 and cp[0]['data'] == save_text(11) and cp[0]['key'] == key and cp[0]['why'] == 'update', cp
        assert pg.evaluate('(m)=>localStorage.getItem(m)', mark) == build
        # 2. Same build: no new copy. Changed marker with identical data: no duplicate.
        load(); assert len(pg.evaluate(COPIES)) == 1
        seed(11, 'old-a'); load(); assert len(pg.evaluate(COPIES)) == 1
        # 3. Four updates with different data: only the 3 latest stay.
        for i, money in enumerate((12, 13, 14)):
            seed(money, 'old-%d' % i); load()
        cp = pg.evaluate(COPIES)
        assert [json.loads(x['data'])['chars'][0]['money'] for x in cp] == [12, 13, 14], cp
        assert cp[-1]['build'] == 'old-2', cp[-1]['build']
        # 4. «Ещё»: export, change the game, import the file back.
        if entry:
            pg.locator('#pa-enter').click()
        pg.locator('#sel-enter').click(); pg.locator('#bnav [data-tab="more"]').click()
        box = pg.locator('#az-save-backup'); box.scroll_into_view_if_needed()
        assert box.is_visible() and box.locator('[id^="az-save-restore-"]').count() == 3, box.inner_text()
        with pg.expect_download() as dl:
            pg.locator('#az-save-export').click()
        path = dl.value.path(); exported = json.loads(Path(path).read_text(encoding='utf-8'))
        assert exported['format'] == 'pocket-azeroth-save' and exported['key'] == key and exported['build'] == build, exported
        before = pg.evaluate('(k)=>localStorage.getItem(k)', key)
        assert exported['data'] == before and json.loads(before)['chars'][0]['name'] == 'Копия'
        pg.evaluate('(k)=>{const s=JSON.parse(localStorage.getItem(k));s.chars[0].money=999;localStorage.setItem(k,JSON.stringify(s));}', key)
        # Broken file: nothing changes, no reload.
        bad = Path(path).with_name('bad.json'); bad.write_text('{"chars":[{"name":1}]}', encoding='utf-8')
        pg.locator('#az-save-file').set_input_files(str(bad))
        pg.wait_for_function('()=>/Ничего не изменено/.test(document.getElementById("az-save-status").textContent)', timeout=5000)
        assert json.loads(pg.evaluate('(k)=>localStorage.getItem(k)', key))['chars'][0]['money'] == 999
        pg.once('dialog', lambda d: d.accept())
        with pg.expect_navigation(wait_until='domcontentloaded', timeout=180000):
            pg.locator('#az-save-file').set_input_files(path)
        pg.wait_for_function('!!window.Battle && document.readyState!=="loading"', timeout=180000); pg.wait_for_timeout(300)
        assert pg.evaluate('(k)=>localStorage.getItem(k)', key) == before, 'import restores the exported save exactly'
        undo = pg.evaluate('(k)=>JSON.parse(localStorage.getItem("azeroth-backup-undo-"+k))', key)
        assert json.loads(undo['data'])['chars'][0]['money'] == 999, 'replaced save kept as «До замены»'
        assert len(pg.evaluate(COPIES)) == 3, 'import does not consume update copies'
        # 5. «Вернуть» the oldest update copy (money 12).
        if entry:
            pg.locator('#pa-enter').click()
        pg.locator('#sel-enter').click(); pg.locator('#bnav [data-tab="more"]').click()
        btn = pg.locator('#az-save-restore-2'); btn.scroll_into_view_if_needed()
        pg.once('dialog', lambda d: d.accept())
        with pg.expect_navigation(wait_until='domcontentloaded', timeout=180000):
            btn.click()
        pg.wait_for_function('!!window.Battle && document.readyState!=="loading"', timeout=180000); pg.wait_for_timeout(300)
        restored = json.loads(pg.evaluate('(k)=>localStorage.getItem(k)', key))  # the game normalizes the save after loading
        assert restored['chars'][0]['id'] == 'bk-1' and restored['chars'][0]['money'] == 12, restored['chars'][0]
        # 6. Cancelled confirmation changes nothing.
        if entry:
            pg.locator('#pa-enter').click()
        pg.locator('#sel-enter').click(); pg.locator('#bnav [data-tab="more"]').click()
        kept = pg.evaluate('(k)=>localStorage.getItem(k)', key)
        pg.once('dialog', lambda d: d.dismiss()); pg.locator('#az-save-restore-0').click(); pg.wait_for_timeout(500)
        assert pg.evaluate('(k)=>localStorage.getItem(k)', key) == kept
        assert not errors, errors
        c.close(); b.close()
    print('%s (%s): copy on build change, no duplicates, 3 kept, export/import round trip, broken file rejected, restore and cancel.' % (page_name, key))

try:
    targets = sys.argv[1:] or ['index.html', 'combined.html']
    for name in targets:
        if not Path('preview', name).is_file():
            raise SystemExit('Build preview/%s first' % name)
        run(name, 'azeroth-arms-hero-v1' if name == 'combined.html' else 'azeroth-ab-setup-v5', name == 'combined.html')
    print('Save backup browser test passed.')
finally:
    srv.shutdown(); srv.server_close()
