"""Did a change of the styles change the look? A program compares, not an eye (owner 2026-12-29: «я как человек могу не заметить отличия»).

    cp -r preview OLD                      # the build before the change (index.html and combined.html are enough)
    ... change src/styles*.css, build again ...
    python3 scripts/compare_styles.py OLD test_motion_browser test_pc_windows_browser ...

The browser tests of the game already open its screens, press and photograph them. At every photograph and before every press this program puts the old styles and then the new ones
into the very same page and compares every computed value of every element that a changed rule can touch, with ::before and ::after, at rest and as if
everything were hovered, pressed and focused. The page is the same, so chance, time and animations cannot differ. Elements whose own values are equal
look the same: a child can only inherit what was compared. On every screen the program first throws in a shift of half a point
and stops if it does not see it. Prints the differences and the changed selectors that no screen showed.
Not covered: Safari and Firefox, screens no test opens. A test may fail here by itself: its timing is disturbed; only the differences count.
"""
import json, os, re, runpy, subprocess, sys, tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / 'scripts'))
STYLE = re.compile(r'<style[^>]*>(.*?)</style>', re.S)

COMPARE = r"""({pairs, selectors, done}) => {
  const map = new Map(pairs), hold = [...document.querySelectorAll('style')].filter(s => map.has(s.textContent)).map(s => ({s, now: s.textContent, was: map.get(s.textContent)}));
  if (!hold.length) return {hold: 0, seen: [], diff: [], elements: 0, key: ''};
  const states = {hover: 'zz-hover', active: 'zz-active', 'focus-visible': 'zz-focus', 'focus-within': 'zz-focus', focus: 'zz-focus'};
  const forced = css => css.replace(/:(hover|active|focus-visible|focus-within|focus)(?![\w-])/g, (m, k) => ':is(' + m + ',:where(.' + states[k] + ' *))');
  const bare = s => s.replace(/::?(before|after|backdrop|marker|placeholder|selection|-webkit-[\w-]+|-moz-[\w-]+)/g, '').replace(/:(hover|active|focus-visible|focus-within|focus)(?![\w-])/g, '') || '*';
  const seen = [], els = new Set();
  for (const s of selectors) { let l = []; try { l = document.querySelectorAll(bare(s).replace(/([>+~ ]\s*)$/, '$1*')); } catch (e) { seen.push('?' + s); continue; } if (l.length) seen.push(s); l.forEach(e => els.add(e)); }
  const chain = e => { let s = ''; for (; e && e.tagName; e = e.parentElement) s += e.tagName + '#' + e.id + '.' + (e.getAttribute('class') || '') + '|' + (e.getAttribute('style') || '') + [...e.attributes].filter(a => /^(data-|aria-|hidden|open|disabled)/.test(a.name)).map(a => a.name + a.value).join() + '>'; return s; };
  let key = innerWidth + 'x' + innerHeight + matchMedia('(pointer: coarse)').matches + matchMedia('(prefers-reduced-motion: reduce)').matches; { const all = [...els].map(chain).join('\n'); let h1 = 7, h2 = 11; for (let i = 0; i < all.length; i++) { h1 = Math.imul(h1 ^ all.charCodeAt(i), 2654435761); h2 = Math.imul(h2 ^ all.charCodeAt(i), 1597334677); } key += ':' + els.size + ':' + (h1 >>> 0) + ':' + (h2 >>> 0); }
  if (done.includes(key)) return {hold: hold.length, seen, diff: [], elements: els.size, key};
  const list = [...els], calm = document.createElement('style'), root = document.documentElement, diff = [];
  const read = only => list.map(e => ['', '::before', '::after'].map(p => { const c = getComputedStyle(e, p); if (p && c.content === 'none') return 'none'; const o = []; for (let i = 0; i < c.length; i++) if (only ? /^(transition|animation)/.test(c[i]) : !/^(transition|animation)/.test(c[i])) o.push(c[i] + ':' + c.getPropertyValue(c[i])); return o; }));
  const put = k => hold.forEach(h => { h.s.textContent = forced(h[k]); });
  calm.textContent = '*,*::before,*::after{transition:none!important;animation:none!important}';
  const say = (a, b, state) => a.forEach((x, i) => x.forEach((v, j) => { if (String(v) === String(b[i][j])) return; const e = list[i], d = Array.isArray(v) && Array.isArray(b[i][j]) ? v.filter((q, n) => q !== b[i][j][n]).slice(0, 4).map((q) => q + ' -> ' + b[i][j].find(z => z.split(':')[0] === q.split(':')[0])) : [String(v).slice(0, 60) + ' -> ' + String(b[i][j]).slice(0, 60)];
    diff.push([state, e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (typeof e.className === 'string' && e.className ? '.' + e.className.trim().split(/\s+/).join('.') : '') + ['', '::before', '::after'][j], d]); }));
  const active = document.activeElement, scroll = list.map(e => [e, e.scrollTop, e.scrollLeft]);
  document.head.append(calm);
  for (const c of ['', 'zz-hover', 'zz-active', 'zz-focus']) { if (c) root.classList.add(c); put('was'); const a = read(false); put('now'); const b = read(false); say(a, b, c || 'rest'); if (c) root.classList.remove(c); }
  /* is the program blind? a shift of half a point thrown in must be seen */
  const probe = document.createElement('style'); probe.textContent = '*{outline-offset:3.5px!important;scroll-margin-top:.5px!important}'; const plain = read(false).map(x => String(x[0])); document.head.append(probe); const blind = list.length && read(false).every((x, i) => String(x[0]) === plain[i]); probe.remove();
  put('was'); const a = read(true); put('now'); say(a, read(true), 'motion');
  hold.forEach(h => { h.s.textContent = h.now; }); calm.remove();
  scroll.forEach(([e, y, x]) => { if (e.scrollTop !== y) e.scrollTop = y; if (e.scrollLeft !== x) e.scrollLeft = x; });
  return {hold: hold.length, seen, diff: diff.slice(0, 40), elements: list.length, key, blind: !!blind};
}"""


def pairs(old, new):
    """The styles of the new page and what stood there before, as they are in the build and in the light copy the tests serve."""
    from externalize_assets import EXT, externalize
    out = {}
    for name in ('index.html', 'combined.html'):
        texts = [(folder / name).read_text(encoding='utf-8') for folder in (old, new)]
        lists = [STYLE.findall(t) for t in texts]
        assert len(lists[0]) == len(lists[1]), 'the number of <style> blocks changed: ' + name
        for a, b in zip(*lists):
            if a == b:
                continue
            out[b] = a
            with tempfile.TemporaryDirectory() as tmp:
                light = [externalize(('<style>%s</style>' % x).encode(), Path(tmp), tuple(EXT))[0].decode() for x in (a, b)]
            out[STYLE.findall(light[1])[0]] = STYLE.findall(light[0])[0]
    return [list(x) for x in out.items()]


def one(old, test, report):
    from playwright.sync_api import Locator, Page
    done = set()  # the same elements with the same classes and state in the same window are compared once
    new, data = ROOT / 'preview', {'photos': 0, 'compared': 0, 'seen': set(), 'diff': []}
    arg = {'pairs': pairs(old, new), 'selectors': json.loads(subprocess.check_output(['node', str(ROOT / 'scripts/lib_css_rules.cjs'), '--changed', str(old / 'combined.html'), str(new / 'combined.html')]))}

    def wrap(cls, name):
        own = getattr(cls, name)

        def wrapped(self, *a, **k):
            page = self if cls is Page else self.page
            data['photos'] += 1
            r = page.evaluate(COMPARE, {**arg, 'done': sorted(done)})
            done.add(r['key'])
            assert not r.get('blind'), 'the comparison does not see a shift'
            data['compared'] += bool(r['hold'] and r['elements']); data['seen'].update(r['seen']); data['diff'] += [[page.viewport_size, *d] for d in r['diff']]
            return own(self, *a, **k)
        setattr(cls, name, wrapped)
    for cls, name in ((Page, 'screenshot'), (Locator, 'screenshot'), (Locator, 'click'), (Locator, 'tap')):
        wrap(cls, name)
    sys.argv, code = [test], 0
    try:
        runpy.run_path(str(ROOT / 'scripts' / (test + '.py')), run_name='__main__')
    except SystemExit as e:
        code = e.code or 0
    except BaseException as e:  # the screens seen so far are worth keeping
        code = '%s: %s' % (type(e).__name__, str(e)[:160])
    data['seen'], data['test'] = sorted(data['seen']), code
    data['selectors'] = arg['selectors']
    Path(report).write_text(json.dumps(data, ensure_ascii=False), encoding='utf-8')


def main():
    old, tests = Path(sys.argv[1]).resolve(), sys.argv[2:]
    seen, selectors, bad = set(), set(), 0
    for test in tests:
        with tempfile.TemporaryDirectory() as tmp:
            report = Path(tmp) / 'r.json'
            subprocess.run([sys.executable, __file__, '--one', str(old), test, str(report)], cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            if not report.exists():
                print(test, 'NO REPORT'); bad += 1; continue
            r = json.loads(report.read_text(encoding='utf-8'))
        seen |= set(r['seen']); selectors |= set(r['selectors']); bad += bool(r['diff'])
        print(test, 'screens', r['photos'], 'compared', r['compared'], 'differences', len(r['diff']), '' if not r['test'] else '(test: %s)' % r['test'], flush=True)
        for d in r['diff'][:12]:
            print('   ', json.dumps(d, ensure_ascii=False)[:400])
    if os.environ.get('SEEN'):
        Path(os.environ['SEEN']).write_text(json.dumps({'seen': sorted(seen), 'selectors': sorted(selectors)}, ensure_ascii=False), encoding='utf-8')
    print('changed selectors %d, seen on some screen %d' % (len(selectors), len(selectors & seen)))
    sys.exit(1 if bad else 0)


if __name__ == '__main__':
    one(Path(sys.argv[2]), sys.argv[3], sys.argv[4]) if sys.argv[1] == '--one' else main()
