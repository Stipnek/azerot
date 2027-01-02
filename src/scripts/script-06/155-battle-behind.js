  /* Облик друида виден на фигурке: вместо значка класса — иконка облика WoW Classic, цвет класса и значок спека остаются. Смена — вспышка и
     короткое «проворачивание»; в ходе, который идёт по секундам, — в момент умения (formStep), иначе — по состоянию боя (formLook). */
  const FORM_ICONS = { bearform: 'ability_racial_bearform', direbear: 'ability_racial_bearform', catform: 'ability_druid_catform', moonkin: 'spell_nature_forceofnature' };
  const FORM_MS = 380;
  function formFace(form) { return form && FORM_ICONS[form] ? { icon: FORM_ICONS[form], name: B.SKILLS[form].name } : null; }
  function formSet(u, form, anim) {
    const t = toks[u.id]; if (!t || u.cls !== 'druid' || u.side !== 'hero' || t.form === form) return;
    const first = t.form === undefined; t.form = form; if (first && (u.form || null) === form) return; /* фигурка уже нарисована с этим обликом */
    if (!t.sheep) faceTurn(t, classBadge(u.cls, u.spec, formFace(form)), anim);
  }
  /* Лицо фигурки меняется и «проворачивается». */
  function faceTurn(t, html, anim) {
    const at = '.az-badge, .az-crw, .game-ic', b = t.tc.querySelector(at); if (b) b.outerHTML = html;
    if (!anim || reduced || !t.tc.animate) return;
    const n = t.tc.querySelector(at); if (n && n.animate) n.animate([{ transform: 'scaleX(0)', filter: 'brightness(2.2)' }, { transform: 'scaleX(1)', filter: 'brightness(1)' }], { duration: FORM_MS, easing: 'ease-out' });
  }
  /* Превращённый в овцу — и враг, которого превратил маг, и свой, которого превратил враг: вместо лица иконка овцы, кончилось — лицо
     обратно, оба раза как облик друида (владелец 2026-12-30: «карточка переворачивается… и иконка овцы вместо врага»). */
  const SHEEP = { icon: 'spell_nature_polymorph', name: 'Овца' };
  function isSheep(u) { return hpOf(u) > 0 && efsOf(u).some(function (f) { return f.kind === 'stun' && (f.poly || f.pacify); }); }
  function unitFace(u) { const c = u.side === 'hero' && !u.pet && B.CLASSES[u.cls]; return !isSheep(u) ? unitBadge(u) : c ? classBadge(u.cls, u.spec, SHEEP) : '<span class="az-crw"><img src="' + esc(azItemIconSrc(SHEEP.icon)) + '" alt="' + SHEEP.name + '" draggable="false"></span>'; }
  function sheepLook(u) { const t = toks[u.id], on = isSheep(u); if (!t || !!t.sheep === on) return; t.sheep = on; faceTurn(t, unitFace(u), true); }
  function formLook(u) { if (!hpView) formSet(u, u.form || null, true); }
  function formStep(actor, evs) { evs.forEach(function (e) { if (e.src === actor.id && e.t === 'skill' && FORM_ICONS[e.skill]) formSet(actor, e.skill, true); else if (e.formOff && e.tgt === actor.id) { formSet(actor, null, true); fxSelf(actor.id, 'bearform'); } }); }
  /* Разбойник и кошка за спиной врага (владелец 2026-12-23: «показать анимацией, что разбойник зашёл врагу за спину и бьёт оттуда»).
     Расчёт помечает умение и белые удары со спины полем back (id врага, script-05/222). Перед таким ударом фигурка полупрозрачной
     обходит врага сбоку и встаёт за ним: на телефоне — над врагом (герои внизу), на широком экране — справа от него, а если там живой враг — над целью. Выпад (150) идёт
     уже оттуда. Удар в лицо по врагу или BACK_IDLE секунд без удара со спины возвращают её на место. Сдвиг — отдельное свойство translate, как «Сближение»
     (approachStep), выпад — transform. «Уменьшить движение» — без перехода. */
  const BACK_MS = 420, BACK_IDLE = 4;
  function backMove(t, to, side, ms) {
    const px = function (p) { return Math.round(p[0]) + 'px ' + Math.round(p[1]) + 'px'; }, from = t.backAt || [0, 0];
    t.backAt = to; if (t.backAnim) t.backAnim.cancel();
    goes(t, reduced ? 0 : ms); t.el.style.translate = to ? px(to) : '';
    if (reduced || !t.el.animate || ms < 40) return;
    const end = to || [0, 0], mid = [(from[0] + end[0]) / 2 + side[0], (from[1] + end[1]) / 2 + side[1]];
    t.backAnim = t.el.animate([{ translate: px(from), opacity: 1 }, { translate: px(mid), opacity: 0.35, offset: 0.5 }, { translate: px(end), opacity: 1 }], { duration: ms, easing: 'ease-in-out' });
  }
  /* Где враг стоит, без идущего выпада или шага «Сближения» (150): иначе место за спиной считалось бы от точки на полпути. */
  function restRect(f, node, box) {
    const now = f.el.getBoundingClientRect(), r = node.getBoundingClientRect(), step = f.el.dataset.approach ? f.el.dataset.approach.split(',').map(Number) : [0, 0];
    return new DOMRect(r.left - (now.left + now.width / 2 - box.left - f.el.offsetLeft - step[0]), r.top - (now.bottom - box.top - f.el.offsetTop - step[1]), r.width, r.height);
  }
  /* Питомец в бою висит на цели (владелец 2026-12-30: «с боков грызут», «не делать кружочки один в одном»): встаёт сбоку от врага, где его кружок никого
     не задевает, и стоит там, пока враг жив, а потом переходит к следующему. Бес держится на расстоянии (Classic) — остаётся у хозяина. */
  function hangs(u) { return !!u.pet && u.side === 'hero' && u.spec !== 'imp'; }
  /* Кружок фигурки на своём месте: по вёрстке и сдвигу, без идущего выпада. */
  function seatOf(t) {
    const e = t.el.getBoundingClientRect(), c = t.tc.getBoundingClientRect(), b = t.backAt || [0, 0];
    return { x: t.el.offsetLeft + b[0], y: t.el.offsetTop + b[1] - (e.bottom - c.top - c.height / 2), r: c.width / 2 };
  }
  function sideSeat(id, foeId) {
    const t = toks[id], f = seatOf(toks[foeId]), own = t.backAt; t.backAt = null; const p = seatOf(t); t.backAt = own;
    /* Герой не закрыт (владелец 2026-12-30: «воина не видно»): путь выпада бойца к этому врагу (lunge, 150) и место разбойника за его спиной — не для питомцев. */
    const melee = st.heroes.filter(function (h) { return hpOf(h) > 0 && toks[h.id] && isMelee(h); });
    const lanes = melee.map(function (h) { const q = seatOf(toks[h.id]), b = toks[h.id].backAt || [0, 0], x = q.x - b[0], y = q.y - b[1]; const k = strikeShare(Math.hypot(f.x - x, f.y - y), f.r + q.r); return { x: x, y: y, dx: (f.x - x) * k, dy: (f.y - y) * k, r: q.r }; });
    const behind = melee.filter(sneaks).map(function (h) { const o = toks[h.id], q = seatOf(o), b = o.backAt || [0, 0], to = backSeat(o, toks[foeId], foeId).to; return { x: q.x - b[0] + to[0], y: q.y - b[1] + to[1], r: q.r }; });
    const laneFree = function (x, y) { return lanes.every(function (l) { const k = Math.max(0, Math.min(1, ((x - l.x) * l.dx + (y - l.y) * l.dy) / (l.dx * l.dx + l.dy * l.dy || 1))); return Math.hypot(x - l.x - k * l.dx, y - l.y - k * l.dy) >= l.r + p.r; }); };
    /* Полосы и значки героя над его кружком тоже не закрыты: высота от центра кружка до верха значков. */
    const heads = st.heroes.filter(function (h) { return hpOf(h) > 0 && toks[h.id]; }).map(function (h) { const o = toks[h.id], q = seatOf(o), b = o.el.querySelector('.bfs'), c = o.tc.getBoundingClientRect(), top = Math.min(o.el.getBoundingClientRect().top, b && b.childElementCount ? b.getBoundingClientRect().top : Infinity); return { x: q.x, y: q.y, r: q.r, up: c.top + c.height / 2 - top }; });
    const headFree = function (x, y) { return heads.every(function (q) { return Math.abs(x - q.x) >= q.r + p.r || y >= q.y || y + p.r <= q.y - q.up; }); };
    const near = p.x < f.x ? -1 : 1, wide = t.el.offsetParent.clientWidth, away = f.r + p.r + 5;
    const rest = st.enemies.concat(st.heroes, st.pets).filter(function (u) { return u.id !== id && u.id !== foeId && !u.ghost && hpOf(u) > 0 && toks[u.id]; }).map(function (u) { return seatOf(toks[u.id]); });
    /* Места по порядку: бока, снизу-сбоку, прямо снизу, у плеча, снизу поодаль — до пяти питомцев на одном враге (владелец 2026-12-30: «1 танк и 4 ханта
       с петами», «а 5 хантов?», «4 ханта и рога»). Над значками эффектов не стоят («не красиво»). Свободного нет — питомец остаётся у хозяина и бьёт оттуда. */
    const at = function (deg) { const a = deg * Math.PI / 180; return [away * Math.cos(a), away * Math.sin(a)]; };
    for (const m of [at(-8), at(45), at(90), [f.r * 1.15, away], at(-25), [f.r * 2, away], [f.r * 1.3, away + p.r * 2]]) for (const k of [near, -near]) {
      const x = f.x + k * m[0], y = f.y + m[1];
      if (x - p.r >= 0 && x + p.r <= wide && laneFree(x, y) && headFree(x, y) && rest.concat(behind).every(function (q) { return Math.hypot(q.x - x, q.y - y) >= q.r + p.r; })) return [x - p.x, y - p.y];
    }
    return null;
  }
  function backSeat(t, f, foeId) {
    const stage = stageNow(), box = t.el.offsetParent.getBoundingClientRect(), high = t.el.offsetHeight, b = restRect(f, f.el, box), fc = restRect(f, f.tc, box);
    const x = box.left + t.el.offsetLeft, y = box.top + t.el.offsetTop; /* место фигурки по вёрстке: идущий выпад и сдвиг не мешают */
    let to, side;
    const crowd = !PORTRAIT_MQ.matches && st.enemies.some(function (e) { const o = toks[e.id]; if (e.id === foeId || e.ghost || hpOf(e) <= 0 || !o) return false; const d = o.el.offsetLeft - f.el.offsetLeft; return d > 0 && d < fc.width * 1.9; });
    if (PORTRAIT_MQ.matches || crowd) {
      const boss = $('bossbar').getBoundingClientRect(), top = Math.max(boss.height ? boss.bottom : 0, stage.top) + 6;
      const over = b.top - 6 - high >= top; /* над врагом нет места (дальний ряд) — за плечом */
      to = over ? [fc.left + fc.width / 2 - x, b.top - 6 - y] : [(fc.left + fc.width / 2 < stage.left + stage.width / 2 ? -1 : 1) * fc.width * 0.95 + fc.left + fc.width / 2 - x, Math.max(top + high, fc.top + fc.height * 0.45) - y];
      const half = t.el.offsetWidth * .42; to[0] = Math.max(stage.left + half, Math.min(stage.right - half, to[0] + x)) - x; /* у крайнего врага не уезжает за край экрана */
      side = [(fc.left + fc.width / 2 < stage.left + stage.width / 2 ? 1 : -1) * fc.width * 1.1, 0];
    } else { to = [fc.right + fc.width * 0.55 - x, b.bottom - y]; side = [0, -fc.height * 0.9]; }
    return { to: to, side: side };
  }
  function goBehind(id, foeId, ms) {
    const t = toks[id], f = toks[foeId]; if (!t || !f || t.backOf === foeId) return;
    if ((B.byId(st, id) || {}).pet) { const to = sideSeat(id, foeId); if (!to) { backHome(id, ms); return; } t.backOf = foeId; t.backSide = [0, 0]; t.el.dataset.beside = foeId; backMove(t, to, t.backSide, ms); return; }
    const seat = backSeat(t, f, foeId), to = seat.to, side = seat.side;
    t.backOf = foeId; t.backSide = side; t.el.dataset.behind = foeId;
    backMove(t, to, side, ms);
  }
  function backHome(id, ms) {
    const t = toks[id]; if (!t || !t.backOf) return;
    t.backOf = null; t.backIdle = 0; delete t.el.dataset.behind; delete t.el.dataset.beside;
    backMove(t, null, t.backSide, ms);
  }
  /* Конец хода: за спиной остаётся, пока бьёт оттуда; цель погибла, бой кончился
     или BACK_IDLE секунд без удара со спины — возвращается. */
  function backAfter(actor, evs) {
    const t = toks[actor.id]; if (!t || !t.backOf) return;
    const foe = B.byId(st, t.backOf); t.backIdle = hangs(actor) || evs.some(function (e) { return e.back && e.src === actor.id; }) ? 0 : (t.backIdle || 0) + 1;
    if (st.over || !foe || foe.hp <= 0 || t.backIdle * B.TURN_SEC >= BACK_IDLE) backHome(actor.id, BACK_MS / speed);
  }
  /* Перед действием хода (telegraphOn, 170): удар со спины — зайти за врага, удар в лицо — вернуться. Действие на себя места не меняет. */
  function sneaks(u) { return u.side === 'hero' && (u.cls === 'rogue' || u.beast === 'cat'); }
  function backStep(actor, evs, ms) {
    if (hangs(actor)) { const e = evs.find(function (x) { return x.t === 'dmg' && x.src === actor.id && !x.dot && !x.refl; }), foe = e && B.byId(st, e.tgt); if (foe && foe.side === 'enemy' && hpOf(foe) > 0) goBehind(actor.id, foe.id, Math.min(ms, BACK_MS)); return; }
    if (!sneaks(actor)) return;
    const mark = evs.find(function (e) { return e.back && e.src === actor.id; });
    if (mark) goBehind(actor.id, mark.back, Math.min(ms, BACK_MS));
    else if (evs.some(function (e) { return e.t === 'dmg' && e.src === actor.id && !e.dot; })) backHome(actor.id, Math.min(ms, BACK_MS));
  }
  /* Незаметность: фигурка полупрозрачна, пока разбойника или кошку не видно; в ходе, который идёт по секундам, её снимает первый удар. */
  function stealthLook(u) { const t = toks[u.id]; if (t && sneaks(u) && !hpView) t.el.classList.toggle('stealthed', hpOf(u) > 0 && u.effects.some(function (f) { return f.kind === 'hidden'; })); }
  /* Ускользание разбойника и Уход в тень жреца: портрет полупрозрачный, пока действует; полоски видны как всегда (владелец 2027-01-02). */
  function fadeLook(u, t, efs) { const on = efs.some(function (f) { return f.kind === 'faded' || f.kind === 'dodge' && f.name === B.SKILLS.evasion.name; }); if (t.faded !== on) { t.faded = on; t.el.classList.toggle('faded', on); } }
  /* Подготовка и Умысел действуют мгновенно и эффекта не вешают: их значок секунду стоит первым над героем, чтобы было видно, что он это сделал (владелец 2027-01-02). */
  const TRICKS = ['preparation', 'premeditation'], TRICK_MS = 1000;
  function trickStep(actor, evs) {
    const t = toks[actor.id], e = evs.find(function (e) { return e.t === 'skill' && e.src === actor.id && TRICKS.indexOf(e.skill) !== -1; }); if (!t || !e) return;
    const s = B.SKILLS[e.skill], mine = t.trick = { skill: e.skill, name: s.name, icon: s.icon, turns: 999, permanent: true }; updateTokens();
    fxLater(TRICK_MS / speed, function () { if (t.trick === mine) { t.trick = null; updateTokens(); } });
  }
  function stealthStep(actor, evs) {
    const t = toks[actor.id]; if (!t || !sneaks(actor)) return;
    if (evs.some(function (e) { return e.t === 'skill' && e.skill === 'vanish' && e.src === actor.id; })) t.el.classList.add('stealthed');
    else if (evs.some(function (e) { return e.t === 'dmg' && e.src === actor.id && !e.dot; })) t.el.classList.remove('stealthed');
  }
