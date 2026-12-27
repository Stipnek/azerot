/* Движение и отклик интерфейса (владелец 2026-12-26: «плавно и отзывчиво»). Вид движений — src/styles.css, глава «ОБЩИЕ ДЕТАЛИ ИНТЕРФЕЙСА»,
   «Движение»: окно открывается и закрывается само, стилями. Здесь только то, чего стили не умеют:
     press      — нажатие видно сразу, на всём, что нажимается, и короткое касание тоже;
     gone(el)   — убрать окно из страницы, когда оно доиграло закрытие;
     still(box) — содержимое закрывающегося окна меняется: пока окно гаснет, видно прежнее;
     patch(box, html, rows) — показать новую разметку вместо innerHTML: меняется только то, что изменилось, поэтому картинки не мигают, прокрутка,
       фокус и нажатая кнопка на месте. Новая строка (rows — селектор строк) проявляется, остальные съезжают; деньги и полосы доходят до нового числа.
       В самой странице новое — сразу. Слушатели на внутренних элементах остаются прежними: содержимому patch нужен один слушатель на окне или onclick;
     turn(el)   — содержимое вкладки сменилось: новое проявляется.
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
  const EASE = 'cubic-bezier(.2, .8, .2, 1)', HANDLERS = ['onclick', 'onchange', 'oninput'];
  function play(el, from, ms) { if (!calm.matches && el.animate) el.animate([from, {}], { duration: ms, easing: EASE }); }
  function turn(el) { if (el) play(el, { opacity: 0 }, OUT); }
  /* По чему узнать тот же элемент: id или первый data-атрибут, у обёртки — свой или её первого ребёнка. */
  function keyOf(node) {
    if (node.nodeType !== 1) return '';
    for (let el = node, deep = 0; el && deep < 2; el = el.firstElementChild, deep++) {
      if (el.id) return el.tagName + '#' + el.id;
      for (const a of el.attributes) if (a.name.slice(0, 5) === 'data-') return node.tagName + '/' + a.name + '=' + a.value;
    }
    return '';
  }
  function attrs(old, now) {
    const pic = function (el) { const i = el.tagName === 'IMG' ? el : el.querySelector(':scope > img'); return i && i.getAttribute('src'); }, asWas = pic(old) === pic(now);
    /* Нажатие и «картинка пришла» или «не пришла» (100) живут на элементе, в разметке их нет. */
    const held = [...old.classList].filter(function (c) { return !now.classList.contains(c) && (/^ui-(press|let)$/.test(c) || asWas && /^az-(skill-(loaded|unavailable)|icon-failed)$/.test(c)); }), size = old.style.getPropertyValue('--ui-press'), bar = old.style.width;
    for (const a of [...old.attributes]) if (!now.hasAttribute(a.name) && !(a.name === 'hidden' && asWas && old.tagName === 'IMG')) old.removeAttribute(a.name);
    for (const a of now.attributes) if (old.getAttribute(a.name) !== a.value) old.setAttribute(a.name, a.value);
    if (held.length) { old.classList.add(...held); if (size) old.style.setProperty('--ui-press', size); }
    if (bar && bar !== old.style.width) grow(old, bar);
    for (const h of HANDLERS) if (old[h] !== now[h]) old[h] = now[h];
    if (old.tagName === 'INPUT') { if (old.type === 'checkbox') old.checked = now.checked; else if (old.value !== now.value) old.value = now.value; }
  }
  /* Полоса .ui-bar: ширина новая сразу, а видно, как она доходит от прежней. */
  function grow(bar, was) {
    const to = parseFloat(bar.style.width), from = parseFloat(was);
    if (!(to > 0) || !(from >= 0) || !bar.parentElement.classList.contains('ui-bar')) return;
    play(bar, { scale: from / to + ' 1' }, 300);
  }
  function text(old, now) {
    if (old.data === now.data) return;
    const up = parseFloat(now.data) > parseFloat(old.data), box = old.parentElement; old.data = now.data;
    if (box && box.matches('.cg, .cs, .cm')) play(box, { opacity: .2, translate: '0 ' + (up ? 5 : -5) + 'px' }, 220);
  }
  function same(old, now) { return old.nodeType === now.nodeType && old.nodeName === now.nodeName && keyOf(old) === keyOf(now); }
  function node(old, now) {
    if (old.nodeType !== 1) { text(old, now); return; }
    attrs(old, now);
    if (old._html !== undefined) return; /* содержимое ведёт vitalsRefresh (186) */
    kids(old, now);
    if (old.tagName === 'SELECT' && old.value !== now.value) old.value = now.value;
  }
  /* Элемент без ключа: ближайший впереди с тем же тегом и первым классом, а если такого нет — стоящий на его месте. */
  function like(cur, n, byKey) {
    for (let x = cur, i = 0; x && i < 4 && !byKey.has(keyOf(x)); x = x.nextSibling, i++) if (same(x, n) && (x.nodeType !== 1 || x.classList[0] === n.classList[0])) return x;
    return cur && same(cur, n) ? cur : null;
  }
  function kids(box, now) {
    const next = [...now.childNodes], keys = next.map(keyOf), left = new Set(keys), byKey = new Map();
    for (const c of box.childNodes) { const k = keyOf(c); if (k && !byKey.has(k)) byKey.set(k, c); }
    let cur = box.firstChild;
    next.forEach(function (n, i) {
      const k = keys[i];
      while (cur && keyOf(cur) && !left.has(keyOf(cur))) { const dead = cur; cur = cur.nextSibling; dead.remove(); } /* такой строки больше нет */
      let old = k ? byKey.get(k) : like(cur, n, byKey);
      if (old && !same(old, n)) old = null;
      if (!old) { box.insertBefore(n, cur); return; }
      byKey.delete(k);
      let gap = cur; while (gap && gap !== old && !byKey.has(keyOf(gap))) gap = gap.nextSibling;
      while (gap === old && cur !== old) { const dead = cur; cur = cur.nextSibling; dead.remove(); } /* между ними только уходящее: сам элемент не переставлять, иначе он потеряет фокус */
      if (old === cur) cur = cur.nextSibling; else box.insertBefore(old, cur);
      node(old, n);
    });
    while (cur) { const dead = cur; cur = cur.nextSibling; dead.remove(); }
  }
  function patch(box, html, rows) {
    let now = html;
    if (typeof html === 'string') { now = doc.createElement('template'); now.innerHTML = html; now = now.content; }
    const list = rows && box.firstChild && !calm.matches ? [...box.querySelectorAll(rows)] : null, tops = list && new Map(list.map(function (r) { return [r, r.offsetTop]; }));
    kids(box, now);
    if (!list) return;
    const all = [...box.querySelectorAll(rows)]; if (all.length === list.length && all.every(function (r, i) { return r === list[i]; })) return;
    const moves = all.map(function (r) { return tops.has(r) ? tops.get(r) - r.offsetTop : null; });
    if (moves.every(function (m) { return m === null; })) return; /* список целиком другой — это уже другая вкладка, её ведёт turn */
    all.forEach(function (r, i) { if (moves[i] === null) play(r, { opacity: 0 }, 180); else if (moves[i] && Math.abs(moves[i]) < 600) play(r, { translate: '0 ' + moves[i] + 'px' }, 180); });
  }
  return { gone: gone, still: still, outMs: outMs, patch: patch, turn: turn };
})(document, window)
