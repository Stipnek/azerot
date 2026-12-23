  /* Разбойник за спиной врага (владелец 2026-12-23: «показать анимацией, что разбойник зашёл врагу за спину и бьёт оттуда»).
     Расчёт помечает умение и белые удары со спины полем back (id врага, script-05/224). Перед таким ударом фигурка полупрозрачной
     обходит врага сбоку и встаёт за ним: на телефоне — над врагом (герои внизу), на широком экране — справа от него. Выпад (150) идёт
     уже оттуда. Удар в лицо по врагу или конец хода возвращают её на место. Сдвиг — отдельное свойство translate, как «Сближение»
     (approachStep), выпад — transform. «Уменьшить движение» — без перехода. */
  const BACK_MS = 420;
  function backMove(t, to, side, ms) {
    const px = function (p) { return Math.round(p[0]) + 'px ' + Math.round(p[1]) + 'px'; }, from = t.backAt || [0, 0];
    t.backAt = to; if (t.backAnim) t.backAnim.cancel();
    t.el.style.translate = to ? px(to) : '';
    if (reduced || !t.el.animate || ms < 40) return;
    const end = to || [0, 0], mid = [(from[0] + end[0]) / 2 + side[0], (from[1] + end[1]) / 2 + side[1]];
    t.backAnim = t.el.animate([{ translate: px(from), opacity: 1 }, { translate: px(mid), opacity: 0.35, offset: 0.5 }, { translate: px(end), opacity: 1 }], { duration: ms, easing: 'ease-in-out' });
  }
  function goBehind(id, foeId, ms) {
    const t = toks[id], f = toks[foeId]; if (!t || !f || t.backOf === foeId) return;
    const b = f.el.getBoundingClientRect(), fc = f.tc.getBoundingClientRect(), stage = stageRect(), box = t.el.offsetParent.getBoundingClientRect(), high = t.el.offsetHeight;
    const x = box.left + t.el.offsetLeft, y = box.top + t.el.offsetTop; /* место фигурки по вёрстке: идущий выпад и сдвиг не мешают */
    let to, side;
    if (PORTRAIT_MQ.matches) {
      const order = $('order').getBoundingClientRect(), boss = $('bossbar').getBoundingClientRect(), top = Math.max(order.bottom || 0, boss.height ? boss.bottom : 0, stage.top) + 6;
      const over = b.top - 6 - high >= top; /* над врагом нет места (дальний ряд) — за плечом */
      to = over ? [fc.left + fc.width / 2 - x, b.top - 6 - y] : [(fc.left + fc.width / 2 < stage.left + stage.width / 2 ? -1 : 1) * fc.width * 0.95 + fc.left + fc.width / 2 - x, Math.max(top + high, fc.top + fc.height * 0.45) - y];
      side = [(fc.left + fc.width / 2 < stage.left + stage.width / 2 ? 1 : -1) * fc.width * 1.1, 0];
    } else { to = [fc.right + fc.width * 0.55 - x, b.bottom - y]; side = [0, -fc.height * 0.9]; }
    t.backOf = foeId; t.backSide = side; t.el.dataset.behind = foeId;
    backMove(t, to, side, ms);
  }
  function backHome(id, ms) {
    const t = toks[id]; if (!t || !t.backOf) return;
    t.backOf = null; delete t.el.dataset.behind;
    backMove(t, null, t.backSide, ms);
  }
  /* Перед действием хода (telegraphOn, 170): удар со спины — зайти за врага, удар в лицо — вернуться. Действие на себя места не меняет. */
  function backStep(actor, evs, ms) {
    if (actor.cls !== 'rogue' || actor.side !== 'hero') return;
    const mark = evs.find(function (e) { return e.back && e.src === actor.id; });
    if (mark) goBehind(actor.id, mark.back, Math.min(ms, BACK_MS));
    else if (evs.some(function (e) { return e.t === 'dmg' && e.src === actor.id && !e.dot; })) backHome(actor.id, Math.min(ms, BACK_MS));
  }
  /* Росчерк удара со спины поверх врага: две дуги, у крита — крупнее. */
  function backSlash(foeId, crit) {
    const t = toks[foeId]; if (!t || reduced) return;
    const c = center(t.tc), w = t.tc.offsetWidth * (crit ? 1.45 : 1.1), s = document.createElement('span');
    s.className = 'az-slash'; s.style.cssText = 'left:' + c.x + 'px;top:' + c.y + 'px;width:' + w + 'px;height:' + w + 'px';
    s.innerHTML = '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M14 20Q58 34 86 82Q46 52 14 20z"/><path d="M86 20Q42 34 14 82Q54 52 86 20z"/></svg>';
    $('fx').prepend(s); /* под числами */ setTimeout(function () { s.remove(); }, 380);
  }
  /* Незаметность: фигурка полупрозрачна, пока разбойника не видно; в ходе, который идёт по секундам, её снимает первый удар. */
  function stealthLook(u) { const t = toks[u.id]; if (t && u.cls === 'rogue' && !hpView) t.el.classList.toggle('stealthed', hpOf(u) > 0 && u.effects.some(function (f) { return f.kind === 'hidden'; })); }
  function stealthStep(actor, evs) {
    const t = toks[actor.id]; if (!t || actor.cls !== 'rogue') return;
    if (evs.some(function (e) { return e.t === 'skill' && e.skill === 'vanish' && e.src === actor.id; })) { t.el.classList.add('stealthed'); ring(actor.id, '#8f7bd6'); }
    else if (evs.some(function (e) { return e.t === 'dmg' && e.src === actor.id && !e.dot; })) t.el.classList.remove('stealthed');
  }
