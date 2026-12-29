"""Which declarations of the styles always lose to another rule? Read-only: it only looks (owner 2026-12-29: «аккуратно»).

    python3 scripts/measure_style_layers.py OUT_DIR test_a test_b ...      # writes OUT_DIR/<test>.json; tests may run side by side
    python3 scripts/measure_style_layers.py --rules RULES.json             # the rules of the sources in the browser's own words
    node scripts/lib_css_layers.cjs OUT_DIR RULES.json '#create|#select' [--list] [--fix]   # joins them, lists what lost on every screen, removes it

The browser tests open the screens. Before every photograph and every press the program works out the cascade of the page: for every element, ::before and ::after
and every property, which declaration wins and which are beaten. A rule for a pressed, hovered or focused element is taken as beaten only by a rule without such a condition,
and never counts as the one that beats. Styles written on the element itself never count as the ones that beat: the code may take them away.
"""
import json, runpy, subprocess, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / 'scripts'))

CASCADE = r"""(done) => {
  const cut = (s, sep) => { const out = []; let d = 0, q = '', a = 0; for (let i = 0; i < s.length; i++) { const c = s[i]; if (q) { if (c === '\\') i++; else if (c === q) q = ''; } else if (c === '"' || c === "'") q = c; else if ('(['.includes(c)) d++; else if (')]'.includes(c)) d--; else if (!d && c === sep) { out.push(s.slice(a, i)); a = i + 1; } } out.push(s.slice(a)); return out.map(x => x.trim()); };
  const weight = s => { let a = 0, b = 0, c = 0; s = s.replace(/"[^"]*"|'[^']*'/g, '""');
    for (let m; (m = /:(is|not|has|where|matches)\(/.exec(s));) { let i = m.index + m[0].length, d = 1, j = i; for (; d; j++) d += s[j] === '(' ? 1 : s[j] === ')' ? -1 : 0;
      if (m[1] !== 'where') { const w = cut(s.slice(i, j - 1), ',').map(weight).sort((x, y) => y - x)[0]; a += Math.floor(w / 1e6); b += Math.floor(w / 1e3) % 1e3; c += w % 1e3; } s = s.slice(0, m.index) + s.slice(j); }
    s = s.replace(/\[[^\]]*\]/g, () => (b++, '')).replace(/::[\w-]+(\([^)]*\))?/g, () => (c++, '')).replace(/:[\w-]+(\([^)]*\))?/g, () => (b++, '')).replace(/#[\w-]+/g, () => (a++, '')).replace(/\.[\w-]+/g, () => (b++, ''));
    c += (s.match(/[a-zA-Z][\w-]*/g) || []).length; return a * 1e6 + b * 1e3 + c; };
  const STATE = /:(hover|active|focus-visible|focus-within|focus)(?![\w-])/g;
  const sheets = [...document.styleSheets].map(s => { try { return s.cssRules.length + (s.ownerNode ? s.ownerNode.textContent.length : 0); } catch (e) { return 0; } }).join();
  let L = window.__styleLayers;
  if (!L || L.sheets !== sheets) { L = window.__styleLayers = {sheets, rules: []}; const met = new Map();
    const walk = (list, context, off) => { for (const r of list) {
      if (r instanceof CSSMediaRule) walk(r.cssRules, context.concat('@media ' + r.conditionText), off); else if (r instanceof CSSSupportsRule) { if (CSS.supports(r.conditionText)) walk(r.cssRules, context, off); }
      else if (r instanceof CSSStyleRule) { const base = context.join(' & ') + '|' + r.selectorText + '|' + [...r.style].join(), n = met.get(base) || 0; met.set(base, n + 1);
        const props = [...r.style].map(p => [p, r.style.getPropertyPriority(p) === 'important']);
        L.rules.push({key: base + '|' + n, media: context.map(x => x.slice(7)), off, props, sel: cut(r.selectorText, ',').map(s => { const m = /::?(before|after)$/.exec(s), other = !m && /::/.test(s), state = STATE.test(s); STATE.lastIndex = 0;
          let loose = (m ? s.slice(0, m.index) : s).replace(STATE, ''); loose = loose.replace(/:(not|is|where|has)\(\s*\)/g, '').replace(/(^|[\s>+~])(?=$|[\s>+~])/g, '$1').trim() || '*'; if (/[>+~]$/.test(loose)) loose += ' *'; loose = loose.replace(/([>+~])\s*(?=[>+~])/g, '$1 * '); return {loose, pe: m ? m[1] : '', other, state, w: weight(s)}; })}); }
      else if (r.cssRules && !(r instanceof CSSKeyframesRule)) walk(r.cssRules, context, true); } };
    for (const s of document.styleSheets) { try { walk(s.cssRules, [], false); } catch (e) {} } }
  let h = 7, h2 = 11, n = 0; const eat = t => { for (let i = 0; i < t.length; i++) { h = Math.imul(h ^ t.charCodeAt(i), 2654435761); h2 = Math.imul(h2 ^ t.charCodeAt(i), 1597334677); } };
  for (const e of document.querySelectorAll('*')) { n++; eat(e.tagName + e.id + (e.getAttribute('class') || '')); for (const a of e.attributes) if (/^(data-|aria-|hidden|open|disabled|checked)/.test(a.name)) eat(a.name + a.value); }
  const state = [innerWidth, innerHeight, n, h >>> 0, h2 >>> 0, sheets.length].join(); if (done.includes(state)) return {state};
  const els = new Map(), miss = [];
  L.rules.forEach((r, order) => { if (r.off || !r.media.every(m => matchMedia(m).matches)) return;
    for (const s of r.sel) { if (s.other) continue; let list; try { list = document.querySelectorAll(s.loose); } catch (e) { miss.push(s.loose); continue; }
      for (const e of list) { let slot = els.get(e); if (!slot) els.set(e, slot = {}); const m = slot[s.pe] || (slot[s.pe] = new Map()), was = m.get(order); (was || m.set(order, []).get(order)).push(s); } } });
  const won = new Map(), lost = new Map();
  for (const slot of els.values()) for (const m of Object.values(slot)) { const best = new Map(), all = [];
    for (const [order, list] of m) { const always = Math.max(-1, ...list.filter(s => !s.state).map(s => s.w)), top = Math.max(...list.map(s => s.w));
      for (const [p, imp] of L.rules[order].props) { all.push([order, p, imp, top]); if (always >= 0) { const b = best.get(p); if (!b || imp > b[1] || imp === b[1] && (always > b[2] || always === b[2] && order > b[0])) best.set(p, [order, imp, always]); } } }
    for (const [order, p, imp, w] of all) { const b = best.get(p), beaten = b && b[0] !== order && (b[1] > imp || b[1] === imp && (b[2] > w || b[2] === w && b[0] > order)), k = order + ' ' + p; if (beaten) { let s = lost.get(k); if (!s) lost.set(k, s = new Set()); s.add(b[0]); } else won.set(k, 1); } }
  const out = {}; for (const k of won.keys()) { const [o, p] = k.split(' '); (out[o] = out[o] || {w: [], l: {}}).w.push(p); } for (const [k, s] of lost) { if (won.has(k)) continue; const [o, p] = k.split(' '); (out[o] = out[o] || {w: [], l: {}}).l[p] = [...s].map(x => L.rules[x].key); }
  return {state, miss, rules: Object.entries(out).map(([o, v]) => [L.rules[o].key, v.w, v.l])};
}"""


RULES = r"""(files)=>{const st=document.createElement('style');document.head.append(st);const alone=(n,v)=>{st.textContent='zz{'+n+':'+v+'}';const r=st.sheet.cssRules[0];return r?[...r.style]:[];};
 const norm=s=>{st.textContent=s+'{}';return st.sheet.cssRules[0]?st.sheet.cssRules[0].selectorText:null;}, med=c=>c.split(' & ').filter(Boolean).filter(x=>/^@media/.test(x)).map(x=>{st.textContent=x+'{zz{}}';return '@media '+st.sheet.cssRules[0].conditionText;}).join(' & ');
 const o=files.map(F=>F.map(r=>{const d=r.d.map(x=>alone(x[0],x[1]+(x[2]?'!important':'')));st.textContent=r.s+'{'+r.d.map(x=>x[0]+':'+x[1]+(x[2]?'!important':'')).join(';')+'}';const q=st.sheet.cssRules[0];return {f:r.f,i:r.i,own:d,key:q?med(r.c)+'|'+q.selectorText+'|'+[...q.style].join():null};}));st.remove();return o;}"""


def rules(out):
    from playwright.sync_api import sync_playwright
    read = "const l=require('./scripts/lib_css_rules.cjs'),fs=require('fs');console.log(JSON.stringify(l.files().map(f=>l.parse(fs.readFileSync(f,'utf8'),f).map((r,i)=>({f:require('path').basename(f),i,c:r.context,s:r.selector,d:r.declarations.map(d=>[d.name,d.value.replace(/__AZEROT[A-Za-z_0-9]*__/g,'x'),d.important])})))))"
    source = json.loads(subprocess.check_output(['node', '-e', read], cwd=ROOT))
    with sync_playwright() as p:
        b = p.chromium.launch(); page = b.new_page(); page.set_content('<p>'); got = page.evaluate(RULES, source); b.close()
    Path(out).write_text(json.dumps([r for f in got for r in f]), encoding='utf-8')
    print(sum(map(len, got)), 'rules, not understood by the browser:', sum(r['key'] is None for f in got for r in f))


def one(out, test):
    import time
    from playwright.sync_api import Locator, Page
    done, data = set(), {'screens': 0, 'measured': 0, 'ms': 0, 'won': {}, 'lost': {}, 'miss': []}

    def look(page):
        data['screens'] += 1
        t = time.time(); r = page.evaluate(CASCADE, sorted(done)); data['ms'] += int((time.time() - t) * 1000)
        if r['state'] in done:
            return
        done.add(r['state']); data['measured'] += 1; data['miss'] = sorted(set(data['miss']) | set(r['miss']))
        for key, won, lost in r['rules']:
            data['won'].setdefault(key, set()).update(won)
            for p, by in lost.items():
                data['lost'].setdefault(key, {}).setdefault(p, set()).update(by)

    def wrap(cls, name):
        own = getattr(cls, name)

        def wrapped(self, *a, **k):
            look(self if cls is Page else self.page)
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
    data['won'] = {k: sorted(v) for k, v in data['won'].items()}
    data['lost'] = {k: {p: sorted(s) for p, s in v.items()} for k, v in data['lost'].items()}
    data['test'] = code
    (Path(out) / (test + '.json')).write_text(json.dumps(data, ensure_ascii=False), encoding='utf-8')
    print(test, 'screens', data['screens'], 'measured', data['measured'], 'ms each', data['ms'] // max(1, data['screens']), '' if not code else '(test: %s)' % code)


if __name__ == '__main__':
    if sys.argv[1] == '--rules':
        rules(sys.argv[2]); sys.exit()
    Path(sys.argv[1]).mkdir(parents=True, exist_ok=True)
    if len(sys.argv) == 3:
        one(sys.argv[1], sys.argv[2])
    else:
        for t in sys.argv[2:]:
            subprocess.run([sys.executable, __file__, sys.argv[1], t], cwd=ROOT)
