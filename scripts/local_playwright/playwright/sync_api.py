"""playwright.sync_api for the tests on a machine that has only the Node Playwright: the same names, every call goes to bridge.cjs.
PYTHONPATH=scripts/local_playwright python3 scripts/test_x_browser.py; PW_SLOW=4 before it: a processor four times slower. The checks on GitHub use the real library."""
import base64, json, os, re, subprocess, threading, time, queue
from pathlib import Path

SLOW = float(os.environ.get('PW_SLOW', '0'))  # a slow machine: processor so many times slower in every page


class Error(Exception):
    @property
    def message(self): return str(self)


class TimeoutError(Error): pass


def camel(s): p = s.strip('_').split('_'); return p[0] + ''.join({'cdp': 'CDP', 'url': 'URL', 'html': 'HTML'}.get(x, x.capitalize()) for x in p[1:])


# Properties of the Python API that take no brackets.
PROPS = {'url', 'first', 'last', 'context', 'mouse', 'keyboard', 'touchscreen', 'clock', 'request', 'response', 'chromium', 'devices', 'tracing', 'pages', 'frames', 'main_frame', 'headers', 'method', 'post_data', 'status', 'ok', 'args',
         'viewport_size', 'browser', 'type', 'text', 'video', 'page', 'location', 'suggested_filename', 'post_data_json', 'contexts', 'resource_type', 'failure', 'status_text', 'message', 'default_value', 'error', 'version'}
CALLS = {('Response', 'text'), ('APIResponse', 'text'), ('Response', 'json'), ('Keyboard', 'type'), ('Locator', 'type'), ('ElementHandle', 'type'), ('Page', 'type')}
MODES = {'evaluate', 'evaluate_handle', 'evaluate_all', 'eval_on_selector', 'eval_on_selector_all'}


class Bridge:
    def __init__(self):
        self.p = subprocess.Popen(['node', str(Path(__file__).with_name('bridge.cjs'))], stdin=subprocess.PIPE, stdout=subprocess.PIPE, text=True, encoding='utf-8', bufsize=1)
        self.n, self.done, self.cbs, self.cb_ids = 0, {}, {}, 0

    def out(self, v):
        if isinstance(v, Obj): return {'$h': v._id}
        if isinstance(v, re.Pattern): return {'$r': v.pattern, 'f': 'i' if v.flags & re.I else ''}
        if isinstance(v, bytes): return {'$b': base64.b64encode(v).decode()}
        if isinstance(v, os.PathLike): return os.fspath(v)
        if isinstance(v, dict): return {str(k): self.out(x) for k, x in v.items()}
        if isinstance(v, (list, tuple, set)): return [self.out(x) for x in v]
        if callable(v): self.cb_ids += 1; self.cbs[self.cb_ids] = v; return {'$cb': self.cb_ids}
        return v

    def into(self, v):
        if isinstance(v, list): return [self.into(x) for x in v]
        if isinstance(v, dict):
            if '$h' in v: return (Locator if v['$t'] == 'Locator' else Obj)(self, v['$h'], v['$t'])
            if '$b' in v: return base64.b64decode(v['$b'])
            if '$n' in v: return float(v['$n'].replace('Infinity', 'inf'))
            if '$e' in v: e = Error(v['$e']); e.stack = v.get('stack'); return e
            return {k: self.into(x) for k, x in v.items()}
        return v

    def send(self, o, m, a, get=False):
        self.n += 1; self.p.stdin.write(json.dumps({'id': self.n, 'o': o, 'g' if get else 'm': m, 'a': [self.out(x) for x in a]}, ensure_ascii=False) + '\n'); self.p.stdin.flush(); return self.n

    def wait(self, n):
        while n not in self.done:
            line = self.p.stdout.readline()
            if not line: raise Error('the bridge has gone')
            r = json.loads(line)
            if 'cb' in r:
                f, args = self.cbs[r['cb']], [self.into(x) for x in r['args']]
                k = getattr(getattr(f, '__code__', None), 'co_argcount', len(args)); f(*(args[:k] if hasattr(f, '__code__') and not (f.__code__.co_flags & 4) and not hasattr(f, '__self__') else args[:1]))
            else: self.done[r['id']] = r
        r = self.done.pop(n)
        if 'x' in r: raise (TimeoutError if r['n'] == 'TimeoutError' else Error)(r['x'])
        return self.into(r.get('r'))

    def call(self, *a, **k): return self.wait(self.send(*a, **k))


class Waiting:
    """with page.expect_…() as info: …; info.value"""
    def __init__(self, b, n): self.b, self.n = b, n
    def __enter__(self): return self
    def __exit__(self, kind, *_):
        if kind is None: self.value = self.b.wait(self.n)


def opts(k): return {camel(x): v for x, v in k.items() if v is not None}


class Obj:
    def __init__(self, b, i, t): self.__dict__.update(_b=b, _id=i, _t=t)
    def __eq__(self, o): return isinstance(o, Obj) and o._id == self._id
    def __hash__(self): return self._id
    def __repr__(self): return '<%s %d>' % (self._t, self._id)
    def __enter__(self): return self
    def __exit__(self, *_): self.close()

    def __getattr__(self, name):
        if name.startswith('__'): raise AttributeError(name)
        if name in PROPS and (self._t, name) not in CALLS and not (self._t in ('Page', 'BrowserContext') and name == 'type'):
            return self._b.call(self._id, camel(name), [], get=True)
        return lambda *a, **k: self._do(name, a, k)

    def _do(self, name, a, k):
        a, js = list(a), camel(name)
        if name in ('on', 'once', 'remove_listener'): return self._b.call(self._id, js, a)
        if name in MODES or name == 'wait_for_function':
            n = 2 if name.startswith('eval_on') else 1; arg = k.pop('arg', a[n] if len(a) > n else None); a = a[:n] + [arg]
            if name == 'wait_for_function' or name in ('evaluate', 'evaluate_handle') and self._t == 'Locator': a.append(opts(k))
            return self._b.call(self._id, js, a)
        if name.startswith('expect_'):
            ev = name[7:]
            if ev == 'navigation': return Waiting(self._b, self._b.send(self._id, 'waitForNavigation', [opts(k)]))
            if ev in ('response', 'request'): return Waiting(self._b, self._b.send(self._id, 'waitFor' + ev.capitalize(), a + [opts(k)]))
            return Waiting(self._b, self._b.send(self._id, '$event', [ev] + [opts(k)]))
        if name == 'add_init_script': a = [{'path': os.fspath(k['path'])} if 'path' in k else a[0] if a else k['script']]; k = {}
        if name == 'set_viewport_size' and k: a, k = [k], {}
        if name == 'send' and 'params' in k: a.append(k.pop('params'))
        if self._t == 'Clock' and name in ('set_fixed_time', 'set_system_time', 'pause_at') and isinstance(a[0], (int, float)): a[0] = round(a[0] * 1000)  # seconds in Python, milliseconds in Node
        if name == 'connect_over_cdp': raise Error('not here')
        if k:
            a.append(opts(k))
        r = self._b.call(self._id, js, a)
        if SLOW and name == 'new_page': self._slow(r)
        return r

    def _slow(self, page):
        c = page.context.new_cdp_session(page); c.send('Emulation.setCPUThrottlingRate', {'rate': SLOW})


class Play:
    def __init__(self): self._b = Bridge()
    @property
    def chromium(self): return self._b.call(0, 'chromium', [], get=True)
    @property
    def devices(self):
        d = self._b.call(0, 'devices', [], get=True); s = lambda n: re.sub('[A-Z]', lambda m: '_' + m.group().lower(), n)
        return {k: {s(x): y for x, y in v.items() if x != 'defaultBrowserType'} for k, v in d.items()}
    def stop(self): self._b.p.stdin.close(); self._b.p.wait(20)


class sync_playwright:
    def __enter__(self): self.p = Play(); return self.p
    def start(self): return self.__enter__()
    def __exit__(self, *_):
        try: self.p.stop()
        except Exception: self.p._b.p.kill()


class Expect:
    """The assertions the tests use, asked again until true or the time is out."""
    def __init__(self, loc, no=False): self.l, self.no = loc, no
    def __getattr__(self, name):
        no = name.startswith('not_'); what = name[4:] if no else name
        def run(*a, timeout=None, **k):
            timeout = timeout or LIMIT[0]; end = time.monotonic() + timeout / 1000; flat = lambda s: ' '.join((s or '').split()); one = lambda s, w, whole: bool(w.search(s)) if isinstance(w, re.Pattern) else (flat(s) == flat(w) if whole else flat(w) in flat(s)); got = None
            def ok():
                nonlocal got; l = self.l
                if what == 'to_have_count': got = l.count(); return got == a[0]
                if what == 'to_be_visible': got = l.is_visible(); return got
                if what == 'to_be_hidden': got = l.is_visible(); return not got
                if what in ('to_have_text', 'to_contain_text'):
                    whole = what == 'to_have_text'
                    if isinstance(a[0], (list, tuple)): got = l.all_text_contents(); return len(got) == len(a[0]) and all(one(g, w, whole) for g, w in zip(got, a[0]))
                    if not l.count(): return no
                    got = l.text_content(); return one(got, a[0], whole)
                if what == 'to_have_attribute': got = l.get_attribute(a[0]) if l.count() else None; return got is not None and (bool(a[1].search(got)) if isinstance(a[1], re.Pattern) else got == a[1])
                if what == 'to_have_class': got = l.get_attribute('class') or ''; return bool(a[0].search(got)) if isinstance(a[0], re.Pattern) else got == a[0]
                if what == 'to_have_value': got = l.input_value(); return got == a[0]
                if what in ('to_be_enabled', 'to_be_disabled', 'to_be_checked'): got = getattr(l, {'to_be_enabled': 'is_enabled', 'to_be_disabled': 'is_disabled', 'to_be_checked': 'is_checked'}[what])(); return got
                if what == 'to_be_in_viewport': got = l.evaluate('e=>new Promise(r=>new IntersectionObserver((x,o)=>{o.disconnect();r(x[0].isIntersecting)}).observe(e))'); return got
                if what == 'to_be_focused': got = l.evaluate('e=>document.activeElement===e'); return got
                if what == 'to_have_url': got = l.url; return bool(a[0].search(got)) if isinstance(a[0], re.Pattern) else got == a[0]
                if what == 'to_have_css': got = l.evaluate('(e,n)=>getComputedStyle(e).getPropertyValue(n)', a[0]); return got == a[1]
                raise NotImplementedError(what)
            while ok() == no:
                assert time.monotonic() < end, '%s %s, got %r' % (name, a, got); time.sleep(.05)
        return run


LIMIT = [5000]
def expect(l, message=None): return Expect(l)
def set_options(timeout=None): LIMIT[0] = timeout or 5000
expect.set_options = set_options


class Locator(Obj):
    def click(self, *a, **k): return self._do('click', a, k)
    def wait_for(self, *a, **k): return self._do('wait_for', a, k)


Page = Browser = BrowserContext = Route = Request = Obj
