// The Node Playwright of this machine for Python tests: one JSON line per call.
const pw = require('playwright'), { errors } = pw, rl = require('readline').createInterface({ input: process.stdin });
const objs = new Map(), ids = new WeakMap(); let next = 1;
const send = m => process.stdout.write(JSON.stringify(m) + '\n');
const plain = v => { const p = Object.getPrototypeOf(v); return p === Object.prototype || p === null; };
const out = v => {
  if (v === undefined || v === null) return null;
  if (Buffer.isBuffer(v)) return { $b: v.toString('base64') };
  if (typeof v === 'number') return Number.isFinite(v) ? v : { $n: String(v) };
  if (Array.isArray(v)) return v.map(out);
  if (v instanceof Error) return { $e: v.message, stack: v.stack };
  if (v instanceof Date || typeof v === 'function') return String(v);
  if (typeof v === 'object') {
    if (!plain(v)) { let id = ids.get(v); if (!id) { id = next++; ids.set(v, id); objs.set(id, v); } return { $h: id, $t: v.constructor.name.replace(/^_|\d+$/g, '') }; }
    return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, out(x)]));
  }
  return v;
};
const into = v => {
  if (Array.isArray(v)) return v.map(into);
  if (v && typeof v === 'object') {
    if ('$h' in v) return objs.get(v.$h);
    if ('$b' in v) return Buffer.from(v.$b, 'base64');
    if ('$r' in v) return new RegExp(v.$r, v.f);
    if ('$cb' in v) return (...a) => send({ cb: v.$cb, args: a.map(out) });
    if ('$fn' in v) return undefined;
    return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, into(x)]));
  }
  return v;
};
// As Python does: a string that gives a function is called.
const inPage = ({ s, a }) => { s = s.trim(); if (/^(async)?\s*function(\s|\()/.test(s)) s = '(' + s + ')'; const r = (0, eval)(s); return typeof r === 'function' ? r(a) : r; };
const onEl = (el, { s, a }) => { s = s.trim(); if (/^(async)?\s*function(\s|\()/.test(s)) s = '(' + s + ')'; const r = (0, eval)(s); return typeof r === 'function' ? r(el, a) : r; };
const EVAL = new Set(['evaluate', 'evaluateHandle', 'waitForFunction', 'evaluateAll', 'evalOnSelector', 'evalOnSelectorAll']);
rl.on('line', async line => {
  const m = JSON.parse(line);
  try {
    const o = m.o === 0 ? pw : objs.get(m.o), a = m.a.map(into); let r;
    if (m.g) { r = o[m.g]; if (typeof r === 'function') r = r.call(o); r = await r; }
    else if (m.m === '$event') r = await o.waitForEvent(...a);
    else if (m.m === '$free') { objs.delete(m.o); r = null; }
    else if (EVAL.has(m.m)) {
      const el = /All|OnSelector/.test(m.m) || /Locator|ElementHandle/.test(o.constructor.name), sel = /OnSelector/.test(m.m) ? [a.shift()] : [], arg = { s: a[0], a: a[1] === undefined ? null : a[1] };
      const name = { evalOnSelector: '$eval', evalOnSelectorAll: '$$eval' }[m.m] || m.m;
      r = await o[name](...sel, el ? onEl : inPage, arg, ...a.slice(2));
    } else r = await o[{ querySelector: '$', querySelectorAll: '$$' }[m.m] || m.m](...a);
    send({ id: m.id, r: out(r) });
  } catch (e) { send({ id: m.id, x: String(e && e.message || e), n: e instanceof errors.TimeoutError ? 'TimeoutError' : 'Error' }); }
});
rl.on('close', () => process.exit(0));
