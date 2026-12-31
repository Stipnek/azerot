/* The clock of the page in a browser test (browser_test_page.game_clock): timers, frames, movements (CSS and element.animate), Date and performance.now
   belong to the test.
   By itself it goes with the real time, until __clock.hold(true); __clock.later(ms) plays that many milliseconds at once, every timer in its order, as fast as the machine can.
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
  const still = new Map();
  const take = fresh => document.getAnimations().forEach(a => {
    if (still.has(a) || a.playState !== 'running' || !a.effect || !(a.playbackRate > 0) || !Number.isFinite(a.effect.getComputedTiming().endTime)) return;
    still.set(a, a.playbackRate); const at = fresh ? 0 : a.currentTime; a.playbackRate = 0; if (at !== null) a.currentTime = at;
  });
  const give = () => { still.forEach((rate, a) => { if (a.playState !== 'idle' && !a.playbackRate) a.playbackRate = rate; }); still.clear(); };
  const move = async ms => {
    let ended = false;
    still.forEach((rate, a) => {
      if (a.playState === 'idle' || !a.effect || a.effect.target && !a.effect.target.isConnected) { still.delete(a); return; }
      if (a.playState !== 'running') return;
      if (a.playbackRate) { still.set(a, rate = a.playbackRate); a.playbackRate = 0; } /* the game has changed its speed */
      const end = a.effect.getComputedTiming().endTime, to = Number(a.currentTime) + ms * rate;
      if (to < end) { a.currentTime = to; return; }
      still.delete(a); a.playbackRate = rate; a.currentTime = end; ended = true;
    });
    take(true); /* begun in this frame */
    if (ended) await new Promise(done => real.frame(() => real.later(done, 0)));
  };
  window.__clock = {
    hold: on => { held = on; if (on) take(); else give(); }, /* held, the game moves by later() only */
    later: async ms => {
      while (busy) await breathe();
      busy = true; take();
      try {
        const end = now + ms;
        while (now < end) { const from = now, next = Math.min(end, now + FAST); while (fire(next)) await breathe(); now = Math.max(now, next); await move(now - from); }
        ahead += ms; try { sessionStorage.setItem(KEY, String(ahead)); } catch (_) { /* the same */ }
      }
      finally { busy = false; last = real.now(); if (!held) give(); }
    }
  };
  real.every(() => { const r = real.now(), end = now + r - last; last = r; if (busy || held) return; while (fire(end)); now = Math.max(now, end); }, 8);
})();
