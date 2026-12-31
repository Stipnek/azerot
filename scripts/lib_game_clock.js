/* The clock of the page in a browser test (browser_test_page.game_clock): timers, frames, movements (CSS and element.animate), Date and performance.now
   belong to the test.
   By itself it goes with the real time, but a fight, a road and a cast stand still (as does everything after __clock.hold(true)): they move by
   __clock.later(ms) only, so nothing happens while the test is thinking, however slow the machine is. later plays that many milliseconds at once,
   every timer in its order, as fast as the machine can.
   Playwright's own clock does the same but waits 4 ms of real time after every timer: a fight took as long as without it.
   The time played ahead lives through a reload (sessionStorage), so the page never sees its clock go back. */
(() => {
  if (window.__clock) return;
  const real = { later: setTimeout.bind(window), every: setInterval.bind(window), now: performance.now.bind(performance), frame: requestAnimationFrame.bind(window), Date: Date };
  const KEY = 'test-clock-ahead', FAST = 1000 / __FPS__, LIVE = 1000 / 60;
  let ahead = 0; try { ahead = Number(sessionStorage.getItem(KEY)) || 0; } catch (_) { /* a page without storage */ }
  const start = real.Date.now() - real.now() + ahead, timers = new Map();
  let now = real.now(), last = now, ids = 1, busy = false, held = false;
  const add = (fn, at, args, every) => { const id = ids++; timers.set(id, { id, fn, at, args, every }); return id; };
  const drop = id => { timers.delete(Number(id)); };
  const wait = ms => Math.max(1, Number(ms) || 0);
  window.setTimeout = (fn, ms, ...args) => add(fn, now + wait(ms), args);
  window.setInterval = (fn, ms, ...args) => add(fn, now + wait(ms), args, wait(ms));
  window.clearTimeout = window.clearInterval = window.cancelAnimationFrame = drop;
  window.requestAnimationFrame = fn => { const f = busy ? FAST : LIVE; return add(fn, (Math.floor(now / f + 1e-6) + 1) * f, null); };
  performance.now = () => now;
  window.Date = class Date extends real.Date { constructor(...a) { if (a.length) super(...a); else super(Math.round(start + now)); } static now() { return Math.round(start + now); } };
  const STANDS = '#battle:not([hidden]), #mapv.walking, #wmsheet.walking, .hearth-cast';
  let free = false;
  const stands = () => held || !free && !!document.querySelector(STANDS);
  /* The first timer due by the moment `end`; an error in it is an error of the page, as with a real timer. */
  const fire = end => {
    let next = null;
    timers.forEach(t => { if (t.at <= end && (!next || t.at < next.at)) next = t; });
    if (!next) return false;
    now = Math.max(now, next.at);
    if (next.every) next.at = now + next.every; else timers.delete(next.id);
    try { if (typeof next.fn === 'function') next.fn(...(next.args || [now])); } catch (e) { real.later(() => { throw e; }, 0); }
    return true;
  };
  const turn = new MessageChannel(), waiting = []; turn.port1.onmessage = () => waiting.shift()();
  const breathe = () => new Promise(done => { waiting.push(done); turn.port2.postMessage(0); }); /* promises, observers and the drawing get their turn */
  /* The movements: while the test plays (or holds) the game, each one stands (its rate is 0) and is set to the time of the game, frame by frame;
     then it goes on by itself again. One that has come to its end tells the page about it with the next drawn frame. Endless ones (a pulse) are left alone. */
  const still = new Map(), rate = Object.getOwnPropertyDescriptor(Animation.prototype, 'playbackRate'), run = (a, v) => rate.set.call(a, v);
  Object.defineProperty(Animation.prototype, 'playbackRate', { configurable: true, /* the page sees and sets its own speed, not the 0 of the test */
    get() { return still.has(this) ? still.get(this) : rate.get.call(this); }, set(v) { if (still.has(this)) still.set(this, v); else run(this, v); } });
  const take = fresh => document.getAnimations().forEach(a => {
    if (still.has(a) || a.playState !== 'running' || !a.effect || !(a.playbackRate > 0) || !Number.isFinite(a.effect.getComputedTiming().endTime)) return;
    const at = fresh ? 0 : a.currentTime; still.set(a, a.playbackRate); run(a, 0); if (at !== null) a.currentTime = at;
  });
  const give = () => { still.forEach((v, a) => { if (a.playState !== 'idle') run(a, v); }); still.clear(); };
  const move = async ms => {
    let ended = false;
    still.forEach((v, a) => {
      if (a.playState === 'idle' || !a.effect || a.effect.target && !a.effect.target.isConnected) { still.delete(a); return; }
      if (a.playState !== 'running') return;
      const end = a.effect.getComputedTiming().endTime, to = Number(a.currentTime) + ms * v;
      if (to < end) { a.currentTime = to; return; }
      still.delete(a); run(a, v); a.currentTime = end; ended = true;
    });
    take(true); /* begun in this frame */
    if (ended) await new Promise(done => real.frame(() => real.later(done, 0)));
  };
  window.__clock = {
    stands,
    hold: on => { held = on; free = !on; if (on) take(); else give(); }, /* true: everything stands; false: nothing does, a fight goes with the real time */
    later: async ms => {
      while (busy) await breathe();
      busy = true; take();
      try {
        const end = now + ms;
        while (now < end) { const from = now, next = Math.min(end, now + FAST); while (fire(next)) await breathe(); now = Math.max(now, next); await move(now - from); }
        ahead += ms; try { sessionStorage.setItem(KEY, String(ahead)); } catch (_) { /* the same */ }
      }
      finally { busy = false; last = real.now(); if (!stands()) give(); }
    }
  };
  real.every(() => { const r = real.now(), end = now + r - last; last = r; if (busy) return;
    while (!stands()) { if (!fire(end)) { now = Math.max(now, end); if (still.size) give(); return; } }
    take(true); }, 8);
})();
