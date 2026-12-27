/* Движение и отклик интерфейса (владелец 2026-12-26: «плавно и отзывчиво»). Вид движений — src/styles.css, глава «ОБЩИЕ ДЕТАЛИ ИНТЕРФЕЙСА»,
   «Движение»: окно открывается и закрывается само, стилями. Здесь только то, чего стили не умеют:
     press      — нажатие видно сразу, на всём, что нажимается, и короткое касание тоже;
     gone(el)   — убрать окно из страницы, когда оно доиграло закрытие;
     still(box) — содержимое закрывающегося окна меняется: пока окно гаснет, видно прежнее.
   Ни одно движение не держит нажатие: click идёт как шёл, закрытое окно закрыто сразу и касаний не ловит. */
(function (doc, win) {
  const OUT = 140, HOLD = 90, calm = win.matchMedia('(prefers-reduced-motion: reduce)');
  const TAP = 'button, summary, select, label, a[href], input[type="checkbox"], [role="button"], [role="tab"]';
  function outMs() { return calm.matches ? 0 : OUT; }
  let down = null;
  function press(ev) {
    if (ev.isPrimary === false || ev.button) return;
    let el = ev.target.closest ? ev.target.closest(TAP) : null;
    if (!el || calm.matches || el.disabled || el.getAttribute('aria-disabled') === 'true') return;
    release(true);
    /* Уменьшается примерно на 6 пикселей: у значка это заметная доля, у широкой строки — малая. */
    el.style.setProperty('--ui-press', Math.min(.98, Math.max(.88, 1 - 6 / Math.max(el.offsetWidth || 44, 1))).toFixed(3));
    el.classList.remove('ui-let'); el.classList.add('ui-press'); down = { el: el, at: win.performance.now() };
  }
  function release(now) {
    const d = down; if (!d) return; down = null;
    win.setTimeout(function () {
      d.el.classList.replace('ui-press', 'ui-let');
      win.setTimeout(function () { d.el.classList.remove('ui-let'); if (!d.el.classList.contains('ui-press')) d.el.style.removeProperty('--ui-press'); }, 160);
    }, now === true ? 0 : Math.max(0, HOLD - (win.performance.now() - d.at)));
  }
  doc.addEventListener('pointerdown', press, { capture: true, passive: true });
  doc.addEventListener('pointerup', release, { capture: true, passive: true });
  doc.addEventListener('pointercancel', function () { release(true); }, { capture: true, passive: true }); /* палец повёл список */
  doc.addEventListener('touchstart', function () {}, { passive: true }); /* без этого Safari не показывает :active */
  function gone(el) { const ms = outMs(); if (ms) win.setTimeout(function () { if (!el.open) el.remove(); }, ms); else el.remove(); }
  function still(box) {
    const ms = outMs(); if (!ms || box.closest('[hidden]')) return;
    if (box.uiBack) box.uiBack();
    const old = box.cloneNode(true); old.removeAttribute('id'); old.querySelectorAll('[id]').forEach(function (x) { x.removeAttribute('id'); }); old.inert = true; old.setAttribute('aria-hidden', 'true');
    box.after(old); box.style.display = 'none';
    const back = function () { win.clearTimeout(timer); again.disconnect(); old.remove(); box.style.display = ''; if (box.uiBack === back) box.uiBack = null; }, timer = win.setTimeout(back, ms);
    const again = new win.MutationObserver(function () { if (!box.closest('[hidden]')) back(); }); /* окно открыли снова раньше, чем оно погасло */
    box.uiBack = back;
    again.observe(box.closest('.ui-over'), { attributes: true, attributeFilter: ['hidden'] });
  }
  return { gone: gone, still: still, outMs: outMs };
})(document, window)
