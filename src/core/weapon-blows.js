/* Удары оружием, блок, уворот и парирование (владелец 2026-12-31 и 2027-01-01, утверждённый показ docs/demos/battle-blows): как это выглядит и что
   с какой вероятностью выпадает. Только показ: исход уже решил расчёт боя. Чистые функции времени, своего цикла кадров нет: рисует их движок
   эффектов (spell-fx.js, fx.play), фигурки двигает экран боя (script-06/150).
     weapon(u, звук)  — чем бьёт: sword axe mace hammer staff dagger spear arrow gun fist claw bite
     warm(оружие)     — что нарисовать заранее, до первого удара
     roll(имя, luck)  — вариант из KIT; luck — число 0…1
     scene({ type, w, v, dir, side, crit, lit, simple, from, r, seed }) → { life, lead, draw(g, t, u), foe, actor }
       t — секунды от попадания (до него — отрицательные), u — где цель; foe и actor — кадры движения круга цели и бьющего: [[t, dx, dy, поворот, sx, sy, блеск]] */
(function () {
function createWeaponBlows() {
  const TAU = Math.PI * 2, DOWN = Math.PI / 2;
  const clamp = k => Math.max(0, Math.min(1, k)), lerp = (a, b, k) => a + (b - a) * k, out = k => 1 - Math.pow(1 - clamp(k), 3), hump = k => Math.sin(Math.PI * clamp(k));
  const rnd = i => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
  const rgba = (c, a) => 'rgba(' + parseInt(c.slice(1, 3), 16) + ',' + parseInt(c.slice(3, 5), 16) + ',' + parseInt(c.slice(5, 7), 16) + ',' + a + ')';

  /* Что выпадает, %: А тонкий удар, Б весомый; уворот А назад, Б в сторону, В пригнулся; парирование А клинки скрестились, Б отвёл в сторону, В только искры. */
  const KIT = { blow: { А: 70, Б: 30 }, dodge: { Б: 40, А: 35, В: 25 }, parry: { А: 50, Б: 30, В: 20 } };
  function roll(name, luck) { const set = KIT[name], keys = Object.keys(set); let q = luck * 100; for (const k of keys) if ((q -= set[k]) < 0) return k; return keys[0]; }

  const KIND = { sword: 'cut', axe: 'cut', mace: 'blunt', hammer: 'blunt', staff: 'blunt', dagger: 'stab', spear: 'stab', arrow: 'stab', gun: 'stab', claw: 'claw', bite: 'bite', fist: 'fist' };
  const HELD = { sword: 'sword', sword2h: 'sword', axe: 'axe', axe2h: 'axe', mace: 'mace', mace2h: 'hammer', polearm: 'spear', staff: 'staff', dagger: 'dagger', bow: 'arrow', gun: 'gun' };
  /* Голой лапой: семейства питомцев Classic с умением «Коготь» (кошки, медведи, ящеры, совы, падальщики, крабы) — когти, остальные звери — зубы.
     Семейство врага видно по его значку. Оборотни (волк на двух ногах), фурболги и гарпии тоже рвут когтями. */
  const CLAWED = /🐆|🐯|🦁|🐻|🦖|🦉|🦅|🦀|🦜|🪽/u, PET = { cat: 'claw', owl: 'claw', wolf: 'bite', turtle: 'bite', felhunter: 'bite' };
  function weapon(u, sound) {
    const held = HELD[String(sound || '').split(':')[1]]; if (held) return held;
    if (u.pet) return PET[u.spec] || 'fist';
    if (u.side !== 'enemy') return u.classic && u.classic.form ? 'claw' : 'fist';
    const beast = u.creature === 'beast' || u.creature === 'dragonkin';
    return CLAWED.test(u.icon || '') || !beast && u.icon === '🐺' ? 'claw' : beast ? 'bite' : 'fist';
  }

  /* ---------- простые рисунки; g — холст, Z — размер, цель в (0,0), её радиус — 32 ---------- */
  let g = null, Z = 1;
  const texs = {};
  function tex(key, size, paint) { if (!texs[key]) { const c = texs[key] = document.createElement('canvas'); c.width = c.height = size; paint(c.getContext('2d')); } return texs[key]; }
  const spot = (c, mid, a) => tex(c + mid, 64, k => { const q = k.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, rgba(c, a)); q.addColorStop(.35, rgba(c, mid)); q.addColorStop(1, rgba(c, 0)); k.fillStyle = q; k.fillRect(0, 0, 64, 64); });
  const al = a => { g.globalAlpha = clamp(a); }, light = on => { g.globalCompositeOperation = on ? 'lighter' : 'source-over'; };
  function glow(x, y, r, c, a) { al(a); g.drawImage(spot(c, .4, 1), x - r, y - r, r * 2, r * 2); }
  function oval(x, y, r, c, a, w, flat) { al(a); g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.ellipse(x, y, r, r * flat, 0, 0, TAU); g.stroke(); }
  /* серп: бежит по дуге, за ним тает хвост */
  function arc(x, y, R, ang, k, w, c) {
    if (k <= 0 || k >= 1) return; const head = out(k * 2), tail = Math.pow(clamp((k - .25) / .75), 1.3), N = 14; g.save(); g.translate(x, y); g.rotate(ang);
    for (const [ww, cc, a, add] of [[w * 1.5, '#3a2c18', .45, 0], [w, c, .75, 1], [w * .45, '#ffffff', 1, 1]]) { light(add); al(a * (1 - k * k)); g.fillStyle = cc; g.beginPath();
      for (let s = 0; s < 2; s++) for (let i = 0; i <= N; i++) { const v = s ? 1 - i / N : i / N, b = -1.25 + 2.5 * lerp(tail, head, v), q = R - (s ? ww * Math.sin(Math.PI * Math.pow(v, .7)) : 0); g.lineTo(Math.cos(b) * q - R * .72, Math.sin(b) * q); } g.fill(); }
    light(0); g.restore();
  }
  function sparks(x, y, k, n, c, sp, seed, dir, spread) {
    if (k <= 0 || k >= 1) return; g.save(); light(1); g.lineCap = 'round'; g.strokeStyle = c; g.lineWidth = 2.4 * (1 - k) + .5; al(1 - k * k); g.beginPath();
    for (let i = 0; i < n; i++) { const a = dir === undefined ? rnd(i + seed) * TAU : dir + (rnd(i + seed) - .5) * (spread || 1.5), v = sp * Z * (.4 + rnd(i + seed + 50)), d = out(k) * v, e = Math.max(0, d - 13 * (1 - k)), f = k * k * 24; g.moveTo(x + Math.cos(a) * e, y + Math.sin(a) * e + f); g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d + f); } g.stroke(); g.restore();
  }
  function dust(x, y, k, n, R, seed) { if (k <= 0 || k >= 1) return; const t = spot('#a48b60', .35, .75); al((1 - k) * .9); for (let i = 0; i < n; i++) { const d = out(k) * R * (.35 + .75 * rnd(i + seed)) * (i % 2 ? 1 : -1), r = (7 + 9 * rnd(i + seed + 20)) * (.6 + k) * Z; g.drawImage(t, x + d - r, y - k * 16 * rnd(i + seed + 9) - r, r * 2, r * 2); } }
  function wave(x, y, k, R, w) { if (k <= 0 || k >= 1) return; const r = lerp(8, R, out(k)); oval(x, y, r, '#3a2a14', (1 - k) * .6, w * 1.9 * (1 - k * .6), .4); light(1); oval(x, y, r, '#f1d9a4', 1 - k, w * (1 - k * .6), .4); light(0); }
  /* укол: светлая игла проходит насквозь */
  function needle(x, y, dir, k, L, w) {
    if (k <= 0 || k >= 1) return; const a = lerp(-L * .55, L * .7, out(k * 1.8)), b = lerp(-L * .55, L * .7, clamp((k - .3) / .7)); g.save(); g.translate(x, y); g.rotate(dir);
    for (const [ww, c, add] of [[w * 2, '#2a1c0c', 0], [w, '#ffe9bd', 1], [w * .45, '#ffffff', 1]]) { light(add); al((add ? 1 : .5) * (1 - k * k)); g.fillStyle = c; g.beginPath(); g.moveTo(b, 0); g.lineTo(lerp(b, a, .75), -ww); g.lineTo(a + 5, 0); g.lineTo(lerp(b, a, .75), ww); g.fill(); } light(0); g.restore();
  }
  function star(x, y, k, R) { if (k <= 0 || k >= 1) return; g.save(); light(1); glow(x, y, R * 1.1, '#ffe2a0', (1 - k) * .8); g.translate(x, y); g.rotate(.3); g.fillStyle = '#fff'; al(1 - k); g.beginPath(); for (let i = 0; i < 16; i++) { const q = i % 2 ? R * .16 : R * (i % 4 ? .5 : .95) * (.6 + .4 * out(k * 3)); g.lineTo(Math.cos(i * TAU / 16) * q, Math.sin(i * TAU / 16) * q); } g.fill(); g.restore(); }
  function rips(ang, k, L) { for (let i = 0; i < 3; i++) { const q = k * 1.1 - i * .05, o = (i - 1) * 13; if (q > 0 && q < 1) { g.save(); g.translate(Math.cos(ang) * o, Math.sin(ang) * o); g.rotate(ang); arc(0, 0, L, .12, q, 8, '#ff8a5a'); g.restore(); } } }

  /* ---------- оружие силуэтом: рукоять в (0,0), вверх по −y ---------- */
  const WOOD = '#7a5228', GOLD = '#d2a544';
  function shape(k, pts, fill) { k.beginPath(); pts.forEach(p => k.lineTo(p[0], p[1])); k.closePath(); k.fillStyle = fill; k.fill(); k.strokeStyle = '#15100a'; k.lineWidth = 1.4; k.stroke(); }
  const steel = (k, a, b) => { const q = k.createLinearGradient(a, 0, b, 0); q.addColorStop(0, '#8d99a6'); q.addColorStop(.48, '#f4f8fb'); q.addColorStop(.52, '#b9c4ce'); q.addColorStop(1, '#67727e'); return q; };
  const ARM = {
    sword(k) { shape(k, [[-2, 0], [-2, 10], [2, 10], [2, 0]], WOOD); shape(k, [[-3.6, -3], [-3, -44], [0, -52], [3, -44], [3.6, -3]], steel(k, -4, 4)); shape(k, [[-10, -4], [10, -4], [10, 0], [-10, 0]], GOLD); },
    dagger(k) { shape(k, [[-2, 0], [-2, 9], [2, 9], [2, 0]], WOOD); shape(k, [[-3.4, -2], [-2.8, -20], [0, -30], [2.8, -20], [3.4, -2]], steel(k, -4, 4)); shape(k, [[-7, -3], [7, -3], [7, 0], [-7, 0]], GOLD); },
    axe(k) { shape(k, [[-1.8, 12], [-1.8, -44], [1.8, -44], [1.8, 12]], WOOD); shape(k, [[1, -44], [12, -50], [18, -36], [12, -20], [1, -28]], steel(k, 0, 18)); },
    mace(k) { shape(k, [[-2, 12], [-2, -30], [2, -30], [2, 12]], WOOD); shape(k, [[-4, -28], [-12, -33], [-9, -39], [-12, -45], [-4, -50], [0, -56], [4, -50], [12, -45], [9, -39], [12, -33], [4, -28]], steel(k, -12, 12)); shape(k, [[-5, -27], [5, -27], [5, -31], [-5, -31]], GOLD); },
    hammer(k) { shape(k, [[-2, 14], [-2, -38], [2, -38], [2, 14]], WOOD); shape(k, [[-17, -34], [-19, -45], [-17, -56], [17, -56], [19, -45], [17, -34]], steel(k, -19, 19)); shape(k, [[-5, -32], [-5, -58], [5, -58], [5, -32]], GOLD); },
    staff(k) { shape(k, [[-2, 22], [-2, -44], [2, -44], [2, 22]], WOOD); shape(k, [[-2, -40], [-9, -48], [-7, -58], [-5, -48], [5, -48], [7, -58], [9, -48], [2, -40]], GOLD); k.beginPath(); k.arc(0, -52, 5, 0, TAU); k.fillStyle = '#7fd0ff'; k.fill(); k.stroke(); },
    spear(k) { shape(k, [[-1.5, 34], [-1.5, -38], [1.5, -38], [1.5, 34]], WOOD); shape(k, [[-5, -36], [0, -54], [5, -36]], steel(k, -5, 5)); },
    arrow(k) { shape(k, [[-1, 26], [-1, -16], [1, -16], [1, 26]], WOOD); shape(k, [[-4, -14], [0, -24], [4, -14]], steel(k, -4, 4)); shape(k, [[-1, 15], [-5, 20], [-5, 30], [-1, 25], [1, 25], [5, 30], [5, 20], [1, 15]], '#e8e2d0'); },
    bow(k) { k.lineCap = 'round'; for (const [c, w] of [['#15100a', 7], [WOOD, 4.5]]) { k.strokeStyle = c; k.lineWidth = w; k.beginPath(); k.moveTo(-34, 6); k.quadraticCurveTo(-22, -12, 0, -14); k.quadraticCurveTo(22, -12, 34, 6); k.stroke(); } k.strokeStyle = '#e8e2d0'; k.lineWidth = 1.3; k.beginPath(); k.moveTo(-34, 6); k.lineTo(0, 16); k.lineTo(34, 6); k.stroke(); shape(k, [[-4, -17], [4, -17], [4, -10], [-4, -10]], GOLD); },
    gun(k) { shape(k, [[-2.6, -4], [-2.6, -46], [2.6, -46], [2.6, -4]], steel(k, -3, 3)); shape(k, [[-4, 2], [-4, -24], [4, -24], [4, 2], [7, 12], [8, 30], [-3, 30], [-4, 12]], WOOD); shape(k, [[-4, -20], [4, -20], [4, -23], [-4, -23]], GOLD); shape(k, [[4, 0], [9, 4], [4, 7]], GOLD); }
  };
  const plain = w => tex('arm ' + w, 320, k => { k.translate(160, 160); k.scale(2, 2); ARM[w](k); });
  /* оружие из света для крита своего героя: тот же силуэт золотым, со свечением */
  const lit = w => tex('lit ' + w, 320, k => {
    const c = document.createElement('canvas'); c.width = c.height = 320; const b = c.getContext('2d'); b.translate(160, 160); b.scale(2, 2); ARM[w](b); b.globalCompositeOperation = 'source-atop';
    const q = b.createLinearGradient(0, -56, 0, 30); q.addColorStop(0, 'rgba(255,255,255,.72)'); q.addColorStop(.5, 'rgba(255,232,150,.66)'); q.addColorStop(1, 'rgba(255,176,40,.72)'); b.fillStyle = q; b.fillRect(-80, -80, 160, 160);
    k.shadowColor = '#ffb52e'; for (const r of [40, 23, 8]) { k.shadowBlur = r; k.drawImage(c, 0, 0); }
  });
  function arm(t, x, y, rot, a, s) { if (a <= 0) return; g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s); al(a); g.drawImage(t, -80, -80, 160, 160); g.restore(); }

  /* ---------- крит своего героя: оружие замахивается с хвостом из света, бьёт и тает; лук и ружьё светятся у стрелка (from) ---------- */
  function critLight(o, t) {
    const w = o.w, dir = o.dir, cx = Math.cos(dir), cy = Math.sin(dir), S = 1.35 * Z, flip = w === 'axe' ? -1 : 1, kind = KIND[w], k = t / .45, far = w === 'arrow' || w === 'gun';
    if (far) {
      const v = clamp((t + o.lead) / .08) * clamp((.2 - t) / .2), gx = o.from[0] + cx * 34, gy = o.from[1] + cy * 34, kick = w === 'gun' ? hump((t + .14) / .16) * 8 : 0; arm(lit(w === 'gun' ? 'gun' : 'bow'), gx - cx * kick, gy - cy * kick, dir + DOWN, v, S);
      if (w === 'gun') star(gx + cx * 56 * Z, gy + cy * 56 * Z, (t + .14) / .2, 26 * Z); else if (t < 0) { const q = clamp(1 + t / o.lead); arm(lit('arrow'), lerp(gx, 0, q), lerp(gy, 0, q), dir + DOWN, 1, 1.2); }
    } else if (kind === 'claw' || kind === 'bite' || kind === 'fist') {
      if (t > 0 && k < 1) { light(1); glow(0, 0, 60 * Z, '#ffc436', .5 * (1 - clamp(k))); light(0); }
      if (kind === 'claw') for (const [q, d] of [[-15, 0], [0, .05], [15, .1]]) arc(q, q * .5, 46 * Z, -.9, k * 1.1 - d, 15, '#ffd25a'); else if (kind === 'bite') teeth(k, 1.35);
    } else {
      const v = clamp((t + .2) / .06) * clamp((.36 - t) / .2), p = q => Math.pow(clamp((q + .2) / .24), 1.6), hold = 46 * Z, l = lit(w);
      if (v > 0) for (const [d, a] of [[.075, .16], [.05, .26], [.025, .4], [0, 1]]) { const q = p(t - d), f = hold - (kind === 'stab' ? lerp(-40, 16, q) : 0); arm(l, -cx * f, -cy * f, dir + DOWN + (kind === 'stab' ? 0 : lerp(-1.9, .35, q) * flip), v * a, S); }
    }
    if (t <= 0 || k >= 1) return; light(1); glow(0, 0, 52 * Z, '#ffc436', .28 * (1 - k)); light(0); star(cx * 10, cy * 10, k * 1.6, 20 * Z); sparks(0, 0, k, 18, '#ffe07a', 74, 14 + o.seed);
    if (kind === 'blunt') { wave(0, 30, k, 62 * Z, 7); dust(0, 30, k, 10, 50 * Z, 3 + o.seed); } if (kind === 'cut') arc(0, 0, 54 * Z, dir - .5 * flip, k, 17 * Z, '#ffd25a');
  }
  function teeth(k, c) {
    if (k <= 0 || k >= 1) return; const r = 32 * Z * c, o = out(k * 3) * (1 - out((k - .55) * 2)); g.save(); al(1 - k * k); g.fillStyle = '#fff6e4'; g.strokeStyle = '#3a1410'; g.lineWidth = 1; g.beginPath();
    for (const s of [-1, 1]) for (let i = -2; i <= 2; i++) { const px = i * r * .3, e = s * r * (1 - .1 * i * i) * (1.05 - .75 * o); g.moveTo(px - 4, e); g.lineTo(px + 4, e); g.lineTo(px, e - s * r * .34); g.closePath(); } g.fill(); g.stroke(); g.restore();
  }

  /* ---------- удар: dir — куда летит удар ---------- */
  function blow(o, t) {
    const w = o.w, dir = o.dir, kind = KIND[w], c = o.crit ? 1.35 : 1, k = t / (o.crit ? .42 : .3), r = 32 * Z, tilt = dir - .62 * (w === 'axe' ? -1 : 1), loud = o.v === 'Б' ? 1 : 0, foot = 30, s = o.seed; if (k <= 0 || k >= 1) return;
    if (kind === 'cut') { arc(0, 0, r * (1.5 + .25 * loud) * c, tilt, k, r * (.3 + .2 * loud) * c, w === 'axe' ? '#ffd9a0' : '#fff0cf'); sparks(0, 0, k, (loud ? 10 : 4) * c, '#ffe2a8', 52 * c, 4 + s, tilt + DOWN, 1.1); }
    if (kind === 'blunt') { wave(0, foot, k, r * (loud ? 1.75 : 1.25) * c, loud ? 7 : 4); dust(0, foot, k, (loud ? 12 : 6) * c, r * (loud ? 1.6 : 1.2) * c, 3 + s); if (loud) star(-Math.cos(dir) * 14, -Math.sin(dir) * 14, k * 1.6, r * .7 * c); }
    if (kind === 'stab') { needle(0, 0, dir + .25, k * 1.15, r * 2.5 * c, r * .1 * (1 + loud * .5)); if (loud) { needle(0, 0, dir - .35, k * 1.15 - .28, r * 2.4 * c, r * .13); star(0, 0, k * 1.7, r * .55 * c); } sparks(0, 0, k, (loud ? 7 : 3) * c, '#ffd0a0', 48 * c, 8 + s, dir, .9); }
    if (kind === 'claw') rips(tilt + .3, k, r * (1.2 + .25 * loud) * c);
    if (kind === 'bite') { teeth(k, loud ? c * 1.15 : c); sparks(0, 0, k - .15, 5 * c, '#ff6a4a', 46, 2 + s); }
    if (kind === 'fist') { star(0, 0, k * 1.2, r * (.75 + .25 * loud) * c); dust(0, foot, k, loud ? 6 : 3, r * 1.1, 7 + s); }
  }
  /* как цель вздрагивает: дробящее вдавливает, остальное толкает; свой обычный удар чуть блестит */
  function jolt(o, t) { const h = hump(t / .24) * (o.crit ? 1.7 : 1), f = o.shine ? h * .5 : 0; return KIND[o.w] === 'blunt' ? [0, 4 * h, 0, 1 + .07 * h, 1 - .13 * h, f] : [Math.cos(o.dir) * 5 * h, Math.sin(o.dir) * 5 * h, KIND[o.w] === 'cut' ? .06 * h : 0, 1, 1, f]; }

  /* ---------- блок: один железный щит на всех (владелец 2027-01-01), у врагов проще ---------- */
  const heater = (k, s) => { k.beginPath(); k.moveTo(-20 * s, -21 * s); k.quadraticCurveTo(0, -27 * s, 20 * s, -21 * s); k.quadraticCurveTo(22 * s, 8 * s, 0, 27 * s); k.quadraticCurveTo(-22 * s, 8 * s, -20 * s, -21 * s); k.closePath(); };
  const shield = simple => tex('shield ' + simple, 128, k => { k.translate(64, 64); k.scale(2, 2); heater(k, 1); k.fillStyle = '#120c06'; k.fill(); heater(k, .93); const q = k.createLinearGradient(-20, -20, 20, 20); q.addColorStop(0, '#eef4f8'); q.addColorStop(.5, '#93a0ad'); q.addColorStop(1, '#4f5a66'); k.fillStyle = q; k.fill();
    k.strokeStyle = simple ? '#6d5a42' : '#d2a544'; k.lineWidth = 3; heater(k, .86); k.stroke(); k.lineWidth = 2.2; k.beginPath(); k.moveTo(0, -21); k.lineTo(0, 21); k.moveTo(-17, -5); k.lineTo(17, -5); k.stroke(); });
  function block(o, t) {
    const cx = Math.cos(o.dir), cy = Math.sin(o.dir), a = clamp((t + .12) / .1) * clamp((.42 - t) / .18), e = (t < 0 ? out((t + .12) / .12) : 1 + .12 * hump(t / .15)) * (o.simple ? .8 : 1) * Z, k = t / .35;
    if (a > 0) { g.save(); g.translate(-cx * 17, -cy * 17 + (t > 0 ? hump(t / .2) * 4 * cy : 0)); g.scale(e, e); al(a); g.drawImage(shield(!!o.simple), -32, -32, 64, 64); if (t > 0 && t < .16) { light(1); al((1 - t / .16) * .4); heater(g, .93); g.fillStyle = '#fff3d0'; g.fill(); light(0); } g.restore(); }
    if (!o.simple) star(-cx * 34, -cy * 34, t / .2, 20 * Z); sparks(-cx * 34, -cy * 34, k, o.simple ? 5 : 13, '#ffd27a', o.simple ? 40 : 58, 6 + o.seed, o.dir + Math.PI, 2.6);
  }
  const recoil = (o, t) => { const h = 6 * hump(t / .28); return [Math.cos(o.dir) * h, Math.sin(o.dir) * h, 0, 1, 1, 0]; };

  /* ---------- уворот: уходит до удара, возвращается после ---------- */
  function dodge(o, t) {
    const b = clamp((t - .16) / .26), k = out((t + .17) / .15) * (1 - b * b * (3 - 2 * b)), s = o.side;
    return o.v === 'А' ? [Math.cos(o.dir) * 28 * k + s * 7 * k, Math.sin(o.dir) * 28 * k, 0, 1, 1, 0, k] : o.v === 'Б' ? [s * 42 * k, -7 * hump(k * .9), s * .16 * k, 1, 1, 0, k] : [s * 20 * k, 9 * k, s * .75 * k, 1 - .1 * k, 1 - .14 * k, 0, k];
  }
  /* след уворота: бледные копии лица, face — картинка кружка */
  function trail(o, t) {
    const p = dodge(o, t); if (p[6] < .02 || !o.face) return;
    for (const q of o.v === 'В' ? [.45] : [.2, .5, .78]) { g.save(); al(.3 * p[6] * (.4 + q)); g.translate(p[0] * q, p[1] * q); g.rotate(p[2] * q); g.beginPath(); g.arc(0, 0, 31, 0, TAU); g.clip(); g.drawImage(o.face, -32, -32, 64, 64); g.restore(); }
  }

  /* ---------- парирование ---------- */
  function parry(o, t) {
    const v = o.v, s = o.side, cx = Math.cos(o.dir), cy = Math.sin(o.dir), x = -cx * 33, y = -cy * 33, k = t / .38, a = clamp((t + .12) / .07) * clamp((.3 - t) / .14), p = out((t + .12) / .12);
    if (v === 'А' && a > 0) for (const q of [-1, 1]) arm(plain('sword'), x - q * 21 * Z, y + 20 * Z, q * lerp(.1, .82, p), a, .92 * Z);
    if (v === 'Б') { arm(plain('sword'), s * 12, -cy * 8, o.dir + Math.PI * 1.5 + s * lerp(-1.2, .9, out((t + .1) / .22)), a, .95 * Z); arc(-cx * 22, -cy * 22, 44 * Z, o.dir + Math.PI, (t + .06) / .36, 11 * Z, '#cfe4ff'); }
    star(x, y, t / .2, (v === 'В' ? 30 : 24) * Z); sparks(x, y, k, v === 'В' ? 18 : 13, '#ffd98a', 64, 3 + o.seed, v === 'А' ? undefined : s > 0 ? 0 : Math.PI, 1.2);
  }
  const parried = (o, t) => { const h = o.side * hump(t / .4), far = o.v === 'А'; return [h * (far ? 10 : 24), 0, h * (far ? .1 : .3), 1, 1, 0]; }; /* оружие бьющего отвели: его ведёт в сторону */

  /* ---------- сцена ---------- */
  const TAIL = { blow: .42, light: .45, block: .42, dodge: .42, parry: .4 }, PLAY = { blow, light: critLight, block, dodge: trail, parry };
  const MOVES = { blow: [jolt, 0, .24], light: [jolt, 0, .24], block: [recoil, 0, .28], dodge: [dodge, -.17, .42], parry: [recoil, 0, .28] };
  function frames(fn, o, from, to) { const n = Math.ceil((to - from) / .04), list = []; for (let i = 0; i <= n; i++) { const t = lerp(from, to, i / n); list.push([t].concat(i === n ? [0, 0, 0, 1, 1, 0] : fn(o, t).slice(0, 6))); } return list; }
  function scene(o) {
    o = Object.assign({ seed: 0, side: 1, from: [0, 0], lead: .2 }, o); const size = o.size || 1, q = (o.r || 32) / 32, m = MOVES[o.type], from = Math.max(m[1], -o.lead);
    o.from = [o.from[0] / q, o.from[1] / q];
    return { life: o.lead + TAIL[o.type], lead: o.lead, layer: o.type === 'dodge' ? 'under' : 'over', foe: frames(m[0], o, from, m[2]), actor: o.type === 'parry' ? frames(parried, o, 0, .4) : null,
      draw(ctx, t, u) { g = ctx; Z = size; g.save(); g.translate(u.x, u.y); g.scale(q, q); PLAY[o.type](o, t); g.restore(); al(1); light(0); g = null; } };
  }
  /* Картинки, которые иначе рисовались бы посреди боя (свечение дорогое): список мелких дел, по одному за кадр. w — чем бьёт свой герой. */
  function warm(w) { const glowing = w === 'arrow' ? ['bow', 'arrow'] : ARM[w] ? [w] : []; return glowing.map(k => () => lit(k)).concat([() => plain('sword'), () => shield(true), () => shield(false)]); }
  return { KIT, KIND, HELD, weapon, roll, scene, warm };
}
  return createWeaponBlows;
})()
