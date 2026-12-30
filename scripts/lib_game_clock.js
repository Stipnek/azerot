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
  /* The movements go on by the same time; one that has come to its end tells the page about it with the next drawn frame. Endless ones (a pulse) are left alone. */
  const move = async ms => {
    let ended = false;
    document.getAnimations().forEach(a => {
      if (a.playState !== 'running' || a.currentTime === null || !a.effect) return;
      const end = a.effect.getComputedTiming().endTime, to = Number(a.currentTime) + ms * a.playbackRate;
      if (!Number.isFinite(end) || a.playbackRate <= 0) return;
      a.currentTime = Math.min(end, to); if (to >= end) ended = true;
    });
    if (ended) await new Promise(done => real.frame(() => real.later(done, 0)));
  };
  window.__clock = {
    hold: on => { held = on; }, /* held, the game moves by later() only */
    later: async ms => {
      while (busy) await breathe();
      busy = true;
      try {
        const end = now + ms;
        while (now < end) { const from = now, next = Math.min(end, now + FAST); while (fire(next)) await breathe(); now = Math.max(now, next); await move(now - from); }
        ahead += ms; try { sessionStorage.setItem(KEY, String(ahead)); } catch (_) { /* the same */ }
      }
      finally { busy = false; last = real.now(); }
    }
  };
  real.every(() => { const r = real.now(), end = now + r - last; last = r; if (busy || held) return; while (fire(end)); now = Math.max(now, end); }, 8);
})();
