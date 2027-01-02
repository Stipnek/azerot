/* Удары оружием, блок, уворот, парирование, промах и смерть (владелец 2026-12-31 и 2027-01-01, утверждённый показ docs/demos/battle-blows): как это выглядит и что
   с какой вероятностью выпадает. Только показ: исход уже решил расчёт боя. Чистые функции времени, своего цикла кадров нет: рисует их движок
   эффектов (spell-fx.js, fx.play), фигурки двигает экран боя (script-06/150).
     weapon(u, звук)  — чем бьёт: sword axe mace hammer staff dagger spear arrow gun fist claw bite
     warm(оружие)     — что нарисовать заранее, до первого удара
     magic(цвет)      — какой смертью умирают от такой магии
     roll(имя, luck)  — вариант из KIT; luck — число 0…1
     remains({ w, v, dir, side, face, c }).paint(холст, k) — погибший: куски кружка, k 0…1; назад — встаёт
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
  /* Смерть от оружия, %: что значит буква — у рисунков ниже (DEATH). */
  const DEATHS = { sword: { А: 45, Б: 25, В: 30 }, axe: { А: 40, Б: 35, В: 25 }, dagger: { А: 65, В: 35 }, spear: { А: 65, В: 35 }, arrow: { Б: 50, А: 30, В: 20 }, gun: { Г: 75, В: 25 }, mace: { А: 40, Б: 35, В: 25 }, hammer: { А: 50, Б: 20, В: 30 }, staff: { А: 30, Б: 50, В: 20 },
    fist: { А: 50, Б: 35, В: 15 }, claw: { А: 50, Б: 30, В: 20 }, bite: { А: 50, Б: 30, В: 20 }, fire: { А: 100 }, frost: { А: 100 }, shadow: { А: 100 }, light: { А: 100 }, spell: { Б: 100 } };
  function roll(name, luck) { const set = KIT[name] || DEATHS[name], keys = Object.keys(set); let q = luck * 100; for (const k of keys) if ((q -= set[k]) < 0) return k; return keys[0]; }

  const KIND = { sword: 'cut', axe: 'cut', mace: 'blunt', hammer: 'blunt', staff: 'blunt', dagger: 'stab', spear: 'stab', arrow: 'stab', gun: 'stab', claw: 'claw', bite: 'bite', fist: 'fist', fire: 'fire', frost: 'frost', shadow: 'shadow', light: 'light', spell: 'spell' };
  /* Какой магией добит: школа или цвет рисунка → смерть. Природа, яд и кровь — просто лёг. */
  const MAGIC = { fire: 'fire', frost: 'frost', shadow: 'shadow', fel: 'shadow', holy: 'light', arcane: 'light', moon: 'light' }, magic = tone => MAGIC[tone] || 'spell';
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

  /* ---------- промах: след проходит мимо цели; поглощение: чары вспыхивают навстречу удару ---------- */
  function miss(o, t) {
    const k = t / .3, kind = KIND[o.w], s = o.side; if (k <= 0 || k >= 1) return; g.save(); g.translate(-Math.sin(o.dir) * 40 * s, Math.cos(o.dir) * 40 * s);
    if (kind === 'stab') needle(0, 0, o.dir, k, 92 * Z, 3); else arc(0, 0, 44 * Z, o.dir - .4, k, 7 * Z, '#d9dde2'); g.restore();
  }
  function absorb(o, t) {
    const k = t / .4; if (k <= 0 || k >= 1) return; const back = o.dir + Math.PI, R = 41; light(1); glow(Math.cos(back) * 30, Math.sin(back) * 30, 34 * Z, '#7fb4ff', (1 - k) * .8); g.lineCap = 'round';
    for (const [w, c, a, d] of [[9, '#4f86e8', .5, 0], [3, '#ffffff', .9, 0], [2, '#a9ccff', .6, 9 * out(k)]]) { al(a * (1 - k)); g.strokeStyle = c; g.lineWidth = w * (1 - k * .5); g.beginPath(); g.arc(0, 0, R + d, back - .5 - .7 * out(k), back + .5 + .7 * out(k)); g.stroke(); } light(0);
    sparks(Math.cos(back) * R, Math.sin(back) * R, k, 7, '#bcd8ff', 40, 5 + o.seed, back, 2.2);
  }

  /* ---------- смерть: за полсекунды, потом куски лежат; серыми и бледными их делает CSS (.tok.dead) ----------
     Рисуется на своём маленьком холсте вместо лица (remains), цель в (0,0), радиус 32. part — часть кружка: path — вырез, o — куда отъехала. */
  const DIE = .5;
  let pic = null;
  function part(path, o, after) {
    g.save(); g.translate(o.x || 0, o.y || 0); if (o.px !== undefined) g.translate(o.px, o.py); g.rotate(o.r || 0); g.scale(o.sx || 1, o.sy || 1); if (o.px !== undefined) g.translate(-o.px, -o.py);
    g.save(); if (path) { g.beginPath(); path(); g.clip(); } g.drawImage(pic, -40, -40, 80, 80); g.restore();
    if (after) { if (!o.free) { g.beginPath(); g.arc(0, 0, 32, 0, TAU); g.clip(); } after(); } g.restore();
  }
  const zigzag = i => (i % 2 ? 5 : -5) * (1 + rnd(i) * .6), line = (c, w, draw) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); draw(); g.stroke(); };
  const half = (a, s, zig) => () => { const c = Math.cos(a), n = Math.sin(a), P = (p, q) => g.lineTo(p * c - q * n, p * n + q * c); if (zig) for (let i = 0; i <= 10; i++) P(-50 + i * 10, zigzag(i)); else { P(-50, 0); P(50, 0); } P(50, 60 * s); P(-50, 60 * s); };
  const edge = (a, zig) => () => { const c = Math.cos(a), n = Math.sin(a); for (const [col, w] of [['#0c0705', 3.4], ['#d8c9ae', 1]]) line(col, w, () => { if (zig) for (let i = 2; i <= 8; i++) { const p = -50 + i * 10, q = zigzag(i); g.lineTo(p * c - q * n, p * n + q * c); } else { g.moveTo(-31 * c, -31 * n); g.lineTo(31 * c, 31 * n); } }); };
  function crack(px, py, n, L, seed, from, span) {
    g.lineCap = g.lineJoin = 'round';
    for (const [col, w, o] of [['#e2d4b8', 1, 1], ['#0a0604', 2.2, 0]]) for (let i = 0; i < n; i++) { let a = (from || 0) + (i + .5 * rnd(i + seed)) * (span || TAU) / n, x = px, y = py;
      line(col, w, () => { g.moveTo(x + o, y + o); for (let j = 0; j < 4; j++) { a += rnd(i * 5 + j + seed) - .5; const l = L / 4 * (.7 + .6 * rnd(i * 3 + j + seed)), nx = x + Math.cos(a) * l, ny = y + Math.sin(a) * l; if (Math.hypot(nx, ny) > 29) break; x = nx; y = ny; g.lineTo(x + o, y + o); } }); }
  }
  function hole(x, y, r) { g.fillStyle = '#070403'; g.beginPath(); g.ellipse(x, y, r, r * .8, .4, 0, TAU); g.fill(); line('#d8c9ae', 1, () => g.ellipse(x, y, r + .6, r * .8 + .6, .4, .4, 2.6)); }
  const fall = k => k * k, whole = () => g.rect(-50, -50, 100, 100);
  function halves(k, a, zig, turn) { /* половинки разошлись поперёк разреза и съехали вдоль него, верхняя сильнее */
    const e = out(k), c = Math.cos(a), n = Math.sin(a), lean = n < 0 ? 1 : -1;
    for (const s of [1, -1]) part(half(a, s, zig), { px: -n * s * 13, py: c * s * 13, x: (-n * 10 - c * 8 * lean) * s * e, y: (c * 8 - n * 8 * lean) * s * e + 6 * fall(k) - 5 * hump(k), r: lean * turn * e * (s < 0 ? 1 : .3) }, edge(a, zig));
  }
  const lie = (k, turn, dir) => ({ r: turn * out(k), y: -9 * hump(k * 1.1) + 5 * fall(k), x: Math.cos(dir) * 8 * out(k) }); /* лёг на бок с отскоком */
  const dent = (b, d, i, N, edgeR, off) => { const a = b + (i / N - .5) * 2, q = Math.cos(a - b), m = q > .55 ? (q - .55) / .45 : 0, r = edgeR - (d + off) * Math.sin(m * DOWN); g.lineTo(Math.cos(a) * r, Math.sin(a) * r); };
  const scars = {
    fist: () => crack(-4, -2, 6, 18, 9), bite: () => { for (const s of [-1, 1]) for (let i = -2; i <= 2; i++) hole(i * 8, s * (15 - i * i * 1.6), 2.8); },
    claw: () => { for (const o of [-12, 0, 12]) for (const [c, w] of [['#0a0604', 4], ['#a03020', 1.4]]) line(c, w, () => { g.moveTo(o - 9, -19); g.quadraticCurveTo(o + 5, 0, o + 1, 20); }); }
  };
  const mark = (k, o) => part(null, lie(k, 1.4, o.dir), scars[o.w]), ragged = (k, o) => halves(k, { fist: .2, claw: -.9, bite: 1.35 }[o.w], 1, .45);
  const ashes = k => { if (k <= 0) return; /* горстка золы у ног */
    g.save(); g.translate(0, 33); g.scale(1.25, 1.35); g.translate(0, -33);
    g.fillStyle = '#3a3531'; g.beginPath(); g.moveTo(-31 * k, 32); g.quadraticCurveTo(-12, 32 - 9 * k, -3, 32 - 17 * k); g.quadraticCurveTo(12, 32 - 11 * k, 31 * k, 32); g.quadraticCurveTo(0, 37, -31 * k, 32); g.fill();
    for (let i = 0; i < 120; i++) { const a = (rnd(i) + rnd(i + 77) - 1) * 1.05, h = Math.max(0, 1 - Math.abs(a)) * 17 * k, x = a * 32 * k, y = 33 - h * rnd(i + 11), r = (1 + 1.7 * rnd(i + 21)) * k; g.fillStyle = ['#57514b', '#7d766e', '#a8a29a', '#241f1b'][i % 4]; g.beginPath(); g.ellipse(x, y, r * 1.3, r * .75, rnd(i + 31) * 3, 0, TAU); g.fill(); }
    g.restore();
  };
  const DEATH = {
    cut: {
      А: (k, o) => halves(k, o.w === 'axe' ? .75 : -.75, 0, .5), /* наискосок */
      Б: k => { for (const s of [1, -1]) part(half(DOWN, s), { px: 0, py: 30, x: -s * 3 * out(k), r: -s * .5 * (fall(k) + .12 * hump(k)) }, edge(DOWN)); }, /* сверху вниз */
      В: (k, o) => { const e = out(k), s = o.side, a = -.3 * s, up = f => () => { g.translate(0, -6); f(); g.translate(0, 6); }; part(up(half(a, 1)), { y: 5 * fall(k), r: -.16 * s * e }, up(edge(a))); part(up(half(a, -1)), { px: 0, py: -18, x: 42 * s * e, y: 36 * fall(k) - 10 * hump(k), r: 2.9 * s * e }, up(edge(a))); } /* верх срезан */
    },
    stab: {
      А: (k, o) => part(null, lie(k, TAU + 1.4, o.dir), () => { hole(0, 2, 6); crack(0, 2, 5, 17, 3); }), /* дыра, крутанулся и лёг */
      Б: (k, o) => part(null, Object.assign(lie(k, 1.1, o.dir), { free: 1 }), () => { hole(2, 2, 5); g.rotate(o.dir + DOWN + .35); g.beginPath(); g.rect(-30, 0, 60, 90); g.clip(); arm(plain(o.w), 0, 18, 0, 1, 1); }), /* стрела торчит */
      В: (k, o) => { const c = Math.cos(out(k) * Math.PI * 3), sx = Math.max(.08, Math.abs(c)), p = { x: Math.cos(o.dir) * 6 * k, y: -16 * hump(k) + 6 * k, r: .3 * k, sx }; if (c >= 0) return part(null, p, () => hole(0, 2, 6)); /* рубашкой вверх */
        g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.scale(sx, 1); g.fillStyle = '#4a3a28'; g.beginPath(); g.arc(0, 0, 31, 0, TAU); g.fill(); line('#a98a55', 3, () => g.arc(0, 0, 30.5, 0, TAU)); line('#a98a55', 1.4, () => g.arc(0, 0, 23, 0, TAU)); hole(0, 2, 6); crack(0, 2, 6, 20, 3); g.restore(); },
      Г: (k, o) => { const p = lie(k, 1.5, o.dir); p.x += Math.cos(o.dir) * 5 * k; /* пуля насквозь: в дыру видно землю */
        part(() => { whole(); for (let i = 0; i <= 14; i++) { const a = -i / 14 * TAU, q = 9.5 * (i % 2 ? .8 : 1.12); g[i ? 'lineTo' : 'moveTo'](1 + Math.cos(a) * q, 1 + Math.sin(a) * q); } }, p, () => { for (const [c, w, q] of [['#050302', 4, 10.5], ['#8a5a34', 1.4, 13]]) line(c, w, () => g.arc(1, 1, q, 0, TAU)); for (let i = 0; i < 7; i++) { const a = i * .9 + rnd(i); crack(1 + Math.cos(a) * 11, 1 + Math.sin(a) * 11, 1, 13, i, a - .2, .1); } }); }
    },
    blunt: {
      А: k => { const e = out(k / .56); part(null, { y: 19 * e, sx: 1 + .22 * e, sy: 1 - .58 * e }, () => crack(0, -4, 8, 32, 5)); }, /* в лепёшку */
      Б: (k, o) => { const e = out(k / .32), d = 13 * e, b = o.dir + Math.PI + .5; /* вмятина */
        part(() => { for (let i = 0; i <= 40; i++) { const a = i / 40 * TAU, q = Math.cos(a - b), m = q > .55 ? (q - .55) / .45 : 0, r = 39 - (d + 6) * Math.sin(m * DOWN); g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } }, { y: 5 * fall(k), x: 3 * e, r: .5 * out((k - .2) / .8) }, () => { line('#0a0604', 3, () => { for (let i = 0; i <= 12; i++) dent(b, d, i, 12, 32, -1); }); crack(Math.cos(b) * (31 - d), Math.sin(b) * (31 - d), 6, 40, 2, o.dir - 1.1, 2.2); }); },
      В: k => { const e = out(k), cut = [0, 1.1, 2.3, 3.4, 4.4, 5.5, TAU]; /* на куски */
        for (let i = 0; i < 6; i++) { const a = cut[i] + .3, b = cut[i + 1] + .3, m = (a + b) / 2, d = e * (6 + 5 * rnd(i)), at = (q, r) => g.lineTo(Math.cos(q) * r, Math.sin(q) * r);
          part(() => { g.moveTo(0, -3); at(a, 60); at(m, 80); at(b, 60); }, { x: Math.cos(m) * d * 1.15, y: Math.sin(m) * d * .7 + 7 * fall(k) - 6 * hump(k) * rnd(i + 4), r: (rnd(i + 8) - .5) * .8 * e }, () => line('#0a0604', 1.6, () => { at(a, 29); g.lineTo(0, -3); at(b, 29); })); } }
    },
    fist: { А: (k, o) => part(null, { x: 14 * hump(k * .6), y: Math.sin(o.dir) * 9 * out(k) - 16 * hump(k), r: (TAU + 1.4) * out(k) }, scars.fist), Б: mark, В: ragged }, /* А — отлетел кувырком, Б — лёг со следом, В — рваный край */
    claw: { А: k => { const e = out(k), X = [-60, -15, 0, 15, 60]; for (let i = 0; i < 4; i++) part(() => { g.moveTo(X[i] - 6, -50); g.lineTo(X[i + 1] - 6, -50); g.lineTo(X[i + 1] + 6, 50); g.lineTo(X[i] + 6, 50); }, { x: (i - 1.5) * 5.5 * e, y: (i % 2 ? 9 : -1) * e + 5 * fall(k), r: (i - 1.5) * .15 * e },
      () => { for (const x of [X[i], X[i + 1]]) if (Math.abs(x) < 30) { const h = Math.sqrt(900 - x * x) - 1; line('#0a0604', 2, () => { g.moveTo(x - 6 * h / 50, -h); g.lineTo(x + 6 * h / 50, h); }); } }); }, Б: mark, В: ragged }, /* А — располосован */
    bite: { А: (k, o) => { const jag = () => { for (let i = 14; i >= 0; i--) { const a = 1.75 + i / 14 * 2.5, r = i % 2 ? 17 : 23; g.lineTo(27 + Math.cos(a) * r * 1.05, -17 + Math.sin(a) * r); } }; part(() => { whole(); g.moveTo(17, -60); jag(); g.lineTo(60, 5); g.lineTo(60, -60); g.closePath(); }, lie(k, 1.1, o.dir), () => line('#0a0604', 2.4, jag)); }, Б: mark, В: ragged }, /* А — откушен край */
    /* огонь (владелец 2027-01-02: «сгорает в пепел»): обуглился с краёв, осыпался, осталась горстка золы */
    fire: { А: (k, o) => {
      const e = clamp(k / .85), R = 35 * (1 - e * e), cy = 15 * e * e, rim = d => { for (let i = 0; i <= 36; i++) { const a = i / 36 * TAU, r = Math.max(0, R + d - (i % 36 ? 9 * e * rnd(i % 36 + 3) : 9 * e * rnd(3))); g.lineTo(Math.cos(a) * r, cy + Math.sin(a) * r); } };
      ashes(out(k * 1.1));
      if (R > 1) { g.save(); g.beginPath(); rim(0); g.clip(); g.drawImage(pic, -40, -40, 80, 80); al(clamp(e * 1.5)); g.fillStyle = '#120a06'; g.fillRect(-50, -50, 100, 100); al(1); g.restore(); g.lineJoin = 'round'; if (e > .02) for (const [c, w, a] of [['#1a0d06', 7, .9], ['#ff5a12', 3.6, 1], ['#ffe08a', 1.4, 1]]) { al(a); line(c, w, () => rim(0)); } al(1); }
      for (let i = 0; i < 34; i++) { const at = rnd(i + 40) * .7, q = clamp((k - at) / .4); if (q <= 0 || q >= 1) continue; const a = rnd(i) * TAU, r = 32 * (1 - at); al(1 - q * .5); g.fillStyle = i % 4 ? i % 2 ? '#3a342f' : '#8b857d' : '#ff8a2a'; const z = 1.6 + 2.6 * rnd(i + 9); g.fillRect(Math.cos(a) * r + 8 * (rnd(i + 5) - .5) * q, lerp(Math.sin(a) * r, 30, q * q), z, z * .8); } al(1);
    } },
    /* лёд: покрылся инеем и разлетелся на осколки */
    frost: { А: (k, o) => {
      const ice = clamp(k / .3), b = clamp((k - .3) / .7), e = out(b), N = 7, at = (a, r) => g.lineTo(Math.cos(a) * r, Math.sin(a) * r), cold = () => { al(.62 * ice); g.fillStyle = '#9fdcff'; g.fillRect(-50, -50, 100, 100); al(.8 * ice); for (let i = 0; i < 9; i++) line('#f4fcff', 1.3, () => { const a = i * .7, r = 32; g.moveTo(Math.cos(a) * r, Math.sin(a) * r); g.lineTo(Math.cos(a + .5) * r * lerp(1, .35, ice * rnd(i + 2)), Math.sin(a + .5) * r * lerp(1, .35, ice * rnd(i + 2))); }); al(1); };
      for (let i = 0; i < N * 2; i++) { const inner = i >= N, j = i % N, a = (j + .35 * rnd(j)) * TAU / N, c = (j + 1 + .35 * rnd((j + 1) % N)) * TAU / N, m = (a + c) / 2, d = e * (inner ? 5 + 5 * rnd(i) : 9 + 11 * rnd(i)), q = 15 + 5 * rnd(j + 20), w = 15 + 5 * rnd((j + 1) % N + 20);
        const px = Math.cos(m) * (inner ? 10 : 25), py = Math.sin(m) * (inner ? 10 : 25), shard = () => { g.beginPath(); if (inner) { g.moveTo(0, 0); at(a, q); at(c, w); } else { at(a, q); at(a, 32); at((a + m) / 2, 32); at(m, 32); at((m + c) / 2, 32); at(c, 32); at(c, w); } g.closePath(); };
        g.save(); g.translate(Math.cos(m) * d + px, Math.sin(m) * d * .6 + 12 * fall(b) - 12 * hump(b) * rnd(i + 4) + py); g.rotate((rnd(i + 8) - .5) * 2.6 * e); g.translate(-px, -py); g.save(); shard(); g.clip(); g.drawImage(pic, -40, -40, 80, 80); cold(); g.restore();
        if (b > 0) { g.lineJoin = 'round'; g.strokeStyle = '#eefaff'; g.lineWidth = 1.5; shard(); g.stroke(); } g.restore(); }
    } },
    /* Тьма: почернел, затянуло в тёмное пятно на земле */
    shadow: { А: (k, o) => {
      const e = clamp(k), s = fall(e), y = 21 * s; g.save(); g.translate(0, 23); g.scale(1, .42); g.globalAlpha = .9 * out(e * 1.3); g.drawImage(spot('#0b0313', .9, 1), -46, -46, 92, 92); for (let i = 0; i < 3; i++) line('#4a2370', 2, () => g.arc(0, 0, 12 + i * 8, i * 2 + e * 5, i * 2 + e * 5 + 2.4)); g.restore(); al(1);
      g.save(); g.translate(0, y); g.scale(1 - .35 * s, 1 - .7 * s); g.rotate(1.1 * s); g.drawImage(pic, -40, -40, 80, 80); const r = 34 * (1 - e * .8), q = g.createRadialGradient(0, 0, Math.max(0, r * .4), 0, 0, Math.max(1, r)); q.addColorStop(0, 'rgba(14,4,24,' + .55 * e + ')'); q.addColorStop(1, 'rgba(14,4,24,' + Math.min(.94, e * 4) + ')'); g.fillStyle = q; g.beginPath(); g.arc(0, 0, 32.5, 0, TAU); g.fill(); g.restore();
    } },
    /* Свет и тайная магия: побелел и распался на искры, остался бледный след рамки */
    light: { А: (k, o) => {
      const c = o.c || '#ffeb95', e = clamp(k * 1.15), N = 13, S = 68 / N, left = [], off = []; for (let i = 0; i < N * N; i++) { const gy = Math.floor(i / N), x = -34 + (i % N + .5 * (gy % 2) + .25) * S, y = -34 + (gy + .5) * S; if (Math.hypot(x, y) > 35) continue;
        const q = clamp((e - .5 * (1 - gy / N) - .25 * rnd(i)) / .28); if (q < 1) left.push([x, y, S * .95 * (1 - q)]); if (q > 0 && q < 1 && i % 2) off.push([x + 12 * (rnd(i + 3) - .5) * q, y - 34 * q * (.4 + rnd(i + 6)), 3.4 * (1 - q)]); }
      g.save(); g.beginPath(); for (const [x, y, r] of left) { g.moveTo(x + r, y); g.arc(x, y, r, 0, TAU); } g.clip(); g.drawImage(pic, -40, -40, 80, 80); al(clamp(e * 2.4) * .8); g.fillStyle = c; g.beginPath(); g.arc(0, 0, 32, 0, TAU); g.fill(); al(clamp(e * 2.4 - .3) * .6); g.fillStyle = '#ffffff'; g.fill(); g.restore(); al(1);
      off.forEach(([x, y, r], i) => { g.fillStyle = i % 3 ? c : '#ffffff'; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); });
      const r = out(e); g.save(); g.translate(0, 22 * r); g.scale(1, lerp(1, .42, r)); for (let i = 0; i < 6; i++) { al(.85 * clamp(e * 3)); line('#d8cfae', 3.4, () => g.arc(0, 0, 30, i * 1.05 + .25 * rnd(i), i * 1.05 + .3 + .5 * rnd(i + 2))); } g.restore(); al(1);
    } },
    spell: { Б: (k, o) => part(null, lie(k, 1.4, o.dir)) } /* магия, яд, кровь: просто лёг */
  };
  /* Останки: paint(холст, k) — k от 0 (цел) до 1 (лежит); обратно — так встаёт поднятый. face — картинка кружка целиком, 80×80 с целью посередине. */
  const SPAN = 180; /* сколько единиц рисунка помещается в холст останков */
  function remains(o) {
    return { w: o.w, v: o.v, paint(c, k) { g = c.getContext('2d'); pic = o.face; const s = c.width / SPAN; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); g.setTransform(s, 0, 0, s, c.width / 2, c.height / 2); al(1);
      if (k <= 0) g.drawImage(pic, -40, -40, 80, 80); else DEATH[KIND[o.w]][o.v](clamp(k), o); g = pic = null; } };
  }
  /* пыль и искры смерти — на общем холсте, у чужих бледнее */
  const AIR = { fire: 1, frost: 1, shadow: 1, light: 1 }, LINGER = .9; /* после магии в воздухе ещё держатся дым, искры и иней; бой их не ждёт */
  function fell(o, t) {
    const k = t / DIE, kind = KIND[o.w], s = o.seed; if (AIR[kind]) { gone(kind, t / LINGER, s, o.c); return; } if (k <= 0 || k >= 1) return;
    if (kind === 'blunt' || kind === 'fist') { dust(0, 30, k, 14, 46 * Z, 21 + s); if (kind === 'blunt') wave(0, 31, k, 52 * Z, 6); } else { if (kind !== 'spell') sparks(0, 0, k, 10, kind === 'cut' ? '#ffe2a8' : '#ff8a6a', 60, 31 + s); dust(0, 31, k - .3, 5, 32 * Z, 12 + s); }
  }

  function gone(kind, k, s, c) {
    if (k <= 0 || k >= 1) return; const rise = (n, tone, a, H, R, add) => { light(add); const t = spot(tone, .4, a); for (let i = 0; i < n; i++) { const at = .35 * rnd(i + s), q = clamp((k - at) / (1 - at)), r = R * (.5 + rnd(i + s + 7)) * (add ? 1 - q : .6 + q) * Z; if (q <= 0) continue; al(hump(q)); g.drawImage(t, 46 * (rnd(i + s + 3) - .5) + 9 * Math.sin(q * 5 + i) - r, 18 - H * q * (.5 + rnd(i + s + 5)) - r, r * 2, r * 2); } light(0); };
    if (kind === 'fire') { rise(7, '#2a2420', .5, 62, 13); rise(16, '#ff9a3a', 1, 74, 3.4, 1); }
    if (kind === 'frost') { const q = (k - .17) / .6; if (q > 0 && q < 1) { light(1); glow(0, 0, 44 * Z, '#bfeaff', .55 * (1 - q)); light(0); sparks(0, 0, q, 18, '#dff6ff', 66, 40 + s); } rise(5, '#bfe6ff', .35, 26, 15); }
    if (kind === 'shadow') { rise(10, '#16071f', .75, 56, 15); rise(6, '#8a4be0', .8, 50, 6, 1); }
    if (kind === 'light') { light(1); glow(0, 0, 50 * Z, c || '#ffeb95', .6 * hump(k * 1.6)); light(0); rise(22, c || '#ffeb95', 1, 86, 4.4, 1); }
  }

  /* ---------- сцена ---------- */
  const TAIL = { blow: .42, light: .45, block: .42, dodge: .42, parry: .4, miss: .3, absorb: .4, death: DIE }, PLAY = { miss, absorb, death: fell, blow, light: critLight, block, dodge: trail, parry };
  const MOVES = { blow: [jolt, 0, .24], light: [jolt, 0, .24], block: [recoil, 0, .28], dodge: [dodge, -.17, .42], parry: [recoil, 0, .28], absorb: [recoil, 0, .28] };
  function frames(fn, o, from, to) { const n = Math.ceil((to - from) / .04), list = []; for (let i = 0; i <= n; i++) { const t = lerp(from, to, i / n); list.push([t].concat(i === n ? [0, 0, 0, 1, 1, 0] : fn(o, t).slice(0, 6))); } return list; }
  function scene(o) {
    o = Object.assign({ seed: 0, side: 1, from: [0, 0], lead: .2 }, o); const size = o.size || 1, q = (o.r || 32) / 32, m = MOVES[o.type], from = m && Math.max(m[1], -o.lead);
    o.from = [o.from[0] / q, o.from[1] / q];
    return { life: o.lead + (o.type === 'death' && AIR[KIND[o.w]] ? LINGER : TAIL[o.type]), lead: o.lead, layer: o.type === 'dodge' ? 'under' : 'over', foe: m ? frames(m[0], o, from, m[2]) : null, actor: o.type === 'parry' ? frames(parried, o, 0, .4) : null,
      draw(ctx, t, u) { g = ctx; Z = size; g.save(); g.translate(u.x, u.y); g.scale(q, q); PLAY[o.type](o, t); g.restore(); al(1); light(0); g = null; } };
  }
  /* Картинки, которые иначе рисовались бы посреди боя (свечение дорогое): список мелких дел, по одному за кадр. w — чем бьёт свой герой. */
  function warm(w) { const glowing = w === 'arrow' ? ['bow', 'arrow'] : ARM[w] ? [w] : []; return glowing.map(k => () => lit(k)).concat([() => plain('sword'), () => shield(true), () => shield(false)]); }
  return { KIT, DEATHS, magic, DIE, SPAN, KIND, HELD, weapon, roll, scene, remains, warm };
}
  return createWeaponBlows;
})()
