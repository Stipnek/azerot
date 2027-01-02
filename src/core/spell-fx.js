/* Эффекты умений на канвасе (п. 7 плана) — рисует только эффекты: портреты, цифры и полосы — дело экрана боя (script-06/150).
   createSpellFx(unit): unit(id) → { id, x, y, r } — где сейчас круг бойца. Время движет вызывающий: step(секунды), затем draw(g, 'under')
   под портретами (круги на земле) и draw(g, 'over') над ними. Вызовы — по событиям хода:
     cast(id, умение, секунды), stopCast(id)     — сияние у рук, пока идёт каст
     launch(умение, кто, [цели]) → секунды        — выпуск; через столько секунд показать попадание (land и цифру)
     land(умение, кто, цель, { crit, pow })       — попадание, метка и состояние на цели
     channel(умение, кто, [цели], секунды)        — луч или дождь по площади; повторный вызов продлевает
     tick(id, цвет)                               — тик ДоТа или ХоТа
     play(сцена, цель)                            — готовый рисунок удара, блока, уворота (weapon-blows.js): его время идёт с кадрами остальных
   release — launch и land одним вызовом (демо docs/demos/battle-fx). density — доля частиц (1 — до 3 целей, 0.6 — бой 5 на 5),
   k — размер снарядов. soft — следующие рисунки бледнее (не про своего героя), без тряски экрана. Рецепт каждого умения — SKILL_FX, заклинания врага — foeRecipe. */
(function () {
function createSpellFx(unit, pictures) {
  const TAU = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[(Math.random() * a.length) | 0];
  const lerp = (a, b, k) => a + (b - a) * k, clamp = k => Math.max(0, Math.min(1, k)), out3 = k => 1 - Math.pow(1 - k, 3);
  /* светлая сердцевина → цвет школы → тёмный край */
  const PAL = {
    fire: ['#fff2b8', '#ffae2b', '#ff5a12', '#9c1a04'], frost: ['#ffffff', '#c2f1ff', '#58bcff', '#1a56bd'],
    arcane: ['#ffeaff', '#ff9df3', '#c257ff', '#5226c9'], shadow: ['#ecd0ff', '#a75cff', '#6a22cf', '#1c0738'],
    holy: ['#fffdee', '#ffeb95', '#ffc436', '#b06f10'], nature: ['#f4ffd2', '#b4f552', '#4cc922', '#125a18'],
    phys: ['#ffffff', '#fff0cf', '#d8c49a', '#5d4c33'], blood: ['#ffd0c0', '#ff4a30', '#c01010', '#4a0404'],
    moon: ['#ffffff', '#d5e4ff', '#8fb0ff', '#3b4fc0'], poison: ['#f0ffc0', '#a6e83a', '#5fa814', '#213f08'], fel: ['#eaffc8', '#8dff5a', '#2fb52a', '#0a3a12']
  };
  const fx = { density: 1, shake: 0, k: 1, soft: false };
  const SOFT = .45; /* яркость чужих эффектов */
  let parts = [], acts = [], timers = [];
  /* Всё, что родилось из рисунка (частицы, таймеры), той же яркости, что он сам. */
  const as = (o, fn) => { const was = fx.soft; fx.soft = o.soft; fn(); fx.soft = was; };
  const shake = v => { if (!fx.soft) fx.shake = Math.max(fx.shake, v); };

  /* ---------- текстуры: рисуются один раз ---------- */
  const texs = {};
  function tex(key, w, h, paint) {
    if (texs[key]) return texs[key];
    const c = document.createElement('canvas'); c.width = w; c.height = h; paint(c.getContext('2d'), w, h); return (texs[key] = c);
  }
  const rgba = (hex, a) => 'rgba(' + parseInt(hex.slice(1, 3), 16) + ',' + parseInt(hex.slice(3, 5), 16) + ',' + parseInt(hex.slice(5, 7), 16) + ',' + a + ')';
  const glowT = col => tex('g' + col, 64, 64, g => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, rgba(col, 1)); r.addColorStop(.25, rgba(col, .62)); r.addColorStop(.6, rgba(col, .16)); r.addColorStop(1, rgba(col, 0)); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
  const sparkT = col => tex('s' + col, 32, 32, g => { const r = g.createRadialGradient(16, 16, 0, 16, 16, 16); r.addColorStop(0, '#fff'); r.addColorStop(.22, '#fff'); r.addColorStop(.42, rgba(col, .9)); r.addColorStop(1, rgba(col, 0)); g.fillStyle = r; g.fillRect(0, 0, 32, 32); });
  /* клочок пламени или дыма: рваное пятно из мелких кругов */
  const puffT = (col, n) => tex('p' + col + n, 64, 64, g => { for (let i = 0; i < 16; i++) { const a = i * 2.4 + n, d = 3 + (i * 7 + n * 5) % 17, x = 32 + Math.cos(a) * d, y = 32 + Math.sin(a) * d, R = 8 + (i * 5 + n * 3) % 8, r = g.createRadialGradient(x, y, 0, x, y, R); r.addColorStop(0, rgba(col, .4)); r.addColorStop(1, rgba(col, 0)); g.fillStyle = r; g.fillRect(0, 0, 64, 64); } });
  const starT = col => tex('*' + col, 96, 96, g => { g.translate(48, 48); g.drawImage(glowT(col), -26, -26, 52, 52); for (let i = 0; i < 4; i++) { g.save(); g.rotate(i * Math.PI / 4); const L = i % 2 ? 24 : 47, r = g.createLinearGradient(-L, 0, L, 0); r.addColorStop(0, rgba(col, 0)); r.addColorStop(.5, '#fff'); r.addColorStop(1, rgba(col, 0)); g.fillStyle = r; g.beginPath(); g.moveTo(-L, 0); g.lineTo(0, -2.6); g.lineTo(L, 0); g.lineTo(0, 2.6); g.fill(); g.restore(); } });
  const shardT = tex('shard', 24, 64, g => { g.fillStyle = '#8fdcff'; g.beginPath(); g.moveTo(12, 0); g.lineTo(21, 40); g.lineTo(12, 64); g.lineTo(3, 40); g.fill(); g.fillStyle = '#e9fbff'; g.beginPath(); g.moveTo(12, 0); g.lineTo(13, 42); g.lineTo(3, 40); g.fill(); g.fillStyle = 'rgba(30,100,200,.55)'; g.beginPath(); g.moveTo(13, 42); g.lineTo(21, 40); g.lineTo(12, 64); g.fill(); });
  const leafT = tex('leaf', 32, 16, g => { const r = g.createLinearGradient(0, 0, 32, 0); r.addColorStop(0, '#2f8a1c'); r.addColorStop(1, '#c8ff6a'); g.fillStyle = r; g.beginPath(); g.moveTo(0, 8); g.quadraticCurveTo(14, -5, 32, 8); g.quadraticCurveTo(14, 21, 0, 8); g.fill(); g.strokeStyle = 'rgba(20,70,10,.6)'; g.beginPath(); g.moveTo(2, 8); g.lineTo(28, 8); g.stroke(); });
  const dropT = tex('drop', 24, 12, g => { g.fillStyle = '#b01010'; g.beginPath(); g.moveTo(0, 6); g.quadraticCurveTo(14, -3, 22, 6); g.quadraticCurveTo(14, 15, 0, 6); g.fill(); g.fillStyle = 'rgba(255,150,130,.8)'; g.fillRect(14, 3, 4, 2); });
  const streakT = col => tex('l' + col, 64, 8, g => { const r = g.createLinearGradient(0, 0, 64, 0); r.addColorStop(0, rgba(col, 0)); r.addColorStop(.8, rgba(col, .9)); r.addColorStop(1, '#fff'); g.fillStyle = r; g.beginPath(); g.moveTo(0, 4); g.lineTo(58, 1); g.lineTo(64, 4); g.lineTo(58, 7); g.fill(); });
  const arrowT = tex('arrow', 72, 14, g => { g.strokeStyle = '#3a2614'; g.lineWidth = 4; g.beginPath(); g.moveTo(8, 7); g.lineTo(60, 7); g.stroke(); g.strokeStyle = '#b98a50'; g.lineWidth = 2; g.stroke(); g.fillStyle = '#e8edf2'; g.beginPath(); g.moveTo(72, 7); g.lineTo(57, 1); g.lineTo(60, 7); g.lineTo(57, 13); g.fill(); g.fillStyle = '#e9e2d0'; g.beginPath(); g.moveTo(0, 0); g.lineTo(14, 1); g.lineTo(20, 7); g.lineTo(14, 13); g.lineTo(0, 14); g.lineTo(6, 7); g.fill(); });
  const skullT = (light, dark) => tex('k' + light, 64, 72, g => { g.drawImage(glowT(dark), -8, -4, 80, 80); g.fillStyle = light; g.beginPath(); g.ellipse(32, 28, 21, 21, 0, 0, TAU); g.fill(); g.fillRect(21, 42, 22, 16); g.fillStyle = '#12041f'; g.beginPath(); g.ellipse(23, 30, 6.5, 7.5, .25, 0, TAU); g.ellipse(41, 30, 6.5, 7.5, -.25, 0, TAU); g.fill(); g.beginPath(); g.moveTo(32, 37); g.lineTo(28.5, 44); g.lineTo(35.5, 44); g.fill(); for (let i = 0; i < 4; i++) g.fillRect(23.5 + i * 5, 50, 1.8, 9); });

  /* ---------- частицы ---------- */
  function part(o) { if (parts.length < 900) parts.push(Object.assign({ vx: 0, vy: 0, t: 0, life: .5, s0: 6, s1: 0, rot: 0, vr: 0, drag: 1, grav: 0, add: true, a: 1, soft: fx.soft }, o)); }
  const count = n => { const v = n * fx.density; return Math.floor(v) + (Math.random() < v % 1 ? 1 : 0); };
  function flame(x, y, s, vx, vy, pal) { const c = PAL[pal || 'fire']; part({ x, y, vx, vy, tex: puffT(c[1], (Math.random() * 3) | 0), tex2: puffT(c[2], 1), tex3: puffT(c[3], 2), s0: s, s1: s * .45, life: rnd(.28, .55), rot: rnd(0, TAU), vr: rnd(-3, 3), grav: -70, drag: .94 }); }
  function smoke(x, y, s, col, vx, vy, life) { part({ x, y, vx: vx || 0, vy: vy || -18, tex: puffT(col || '#2a2320', (Math.random() * 3) | 0), s0: s * .6, s1: s * 1.5, life: life || rnd(.5, .9), rot: rnd(0, TAU), vr: rnd(-1, 1), add: false, a: .6, drag: .95 }); }
  function burst(x, y, pal, n, speed, o) {
    o = o || {}; const c = PAL[pal];
    for (let i = count(n); i > 0; i--) { const a = o.dir === undefined ? rnd(0, TAU) : o.dir + rnd(-1, 1) * (o.spread || .6), v = speed * rnd(.25, 1);
      const p = { x: x + Math.cos(a) * 4, y: y + Math.sin(a) * 4, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rnd(.3, .75) * (o.life || 1), drag: .92, grav: o.grav === undefined ? 90 : o.grav, s0: rnd(4, 9) * (o.size || 1) };
      if (o.shard) Object.assign(p, { tex: shardT, sx: .38, face: true, s0: rnd(10, 20) * (o.size || 1), s1: 4, add: false, turn: Math.PI / 2 });
      else if (o.leaf) Object.assign(p, { tex: leafT, sy: .5, s0: rnd(8, 14), s1: 6, vr: rnd(-9, 9), rot: a, add: false, drag: .94, grav: 40 });
      else if (o.drop) Object.assign(p, { tex: dropT, sy: .5, face: true, s0: rnd(6, 12), s1: 3, add: false, grav: 420 });
      else if (o.streak) Object.assign(p, { tex: streakT(c[1]), sy: .12, face: true, s0: rnd(14, 30), s1: 6 });
      else p.tex = sparkT(pick([c[1], c[1], c[2]]));
      part(p); }
  }

  /* ---------- длящиеся рисунки ---------- */
  function act(life, draw, o) { const a = Object.assign({ t: 0, life, draw, layer: 'over', soft: fx.soft }, o); acts.push(a); return a; }
  const after = (sec, fn) => timers.push({ t: sec, fn, soft: fx.soft });
  function img(g, t, x, y, w, h, rot, alpha) { g.globalAlpha = clamp(alpha === undefined ? 1 : alpha); if (rot) { g.save(); g.translate(x, y); g.rotate(rot); g.drawImage(t, -w / 2, -h / 2, w, h); g.restore(); } else g.drawImage(t, x - w / 2, y - h / 2, w, h); }
  const add = g => { g.globalCompositeOperation = 'lighter'; }, over = g => { g.globalCompositeOperation = 'source-over'; };
  function flash(x, y, r, pal, life, star) { const c = PAL[pal]; act(life || .3, (g, k) => { const s = r * (1 + k * .7); add(g); img(g, glowT(c[2]), x, y, s * 2.6, s * 2.6, 0, (1 - k) * .9); img(g, glowT(c[0]), x, y, s * 1.3, s * 1.3, 0, (1 - k) * (1 - k)); if (star) img(g, starT(c[1]), x, y, s * 3 * star, s * 3 * star, k * .5, 1 - k); }); }
  /* кольцо: flat — лежит на земле */
  function ring(x, y, r0, r1, pal, life, o) { o = o || {}; const c = PAL[pal], F = o.flat || 1; act(life, (g, k) => { const R = lerp(r0, r1, out3(k)), a = 1 - k, w = (o.w || 8) * (1 - k * .6);
    const e = () => { g.beginPath(); g.ellipse(x, y, R, R * F, 0, 0, TAU); }; over(g); g.globalAlpha = a * .45; g.strokeStyle = c[3]; g.lineWidth = w * 1.9; e(); g.stroke(); add(g); g.globalAlpha = a * .7; g.strokeStyle = c[2]; g.lineWidth = w; e(); g.stroke(); g.globalAlpha = a; g.strokeStyle = c[0]; g.lineWidth = w * .32; e(); g.stroke(); }, { layer: o.flat ? 'under' : 'over' }); }
  /* круг рун на земле */
  function rune(x, y, R, pal, life, o) { o = o || {}; const c = PAL[pal]; return act(life, (g, k, a) => { const v = Math.min(1, a.t / .25, (a.life - a.t) / .35), rot = a.t * (o.spin === undefined ? .7 : o.spin);
    g.save(); g.translate(x, y); g.scale(1, o.flat || .42); over(g); g.globalAlpha = v * .3; g.fillStyle = c[3]; g.beginPath(); g.arc(0, 0, R, 0, TAU); g.fill(); add(g); img(g, glowT(c[2]), 0, 0, R * 2.3, R * 2.3, 0, v * (.38 + .1 * Math.sin(a.t * 7)));
    g.globalAlpha = v; g.strokeStyle = c[1]; g.lineWidth = 3.5; g.beginPath(); g.arc(0, 0, R * .96, 0, TAU); g.stroke(); g.lineWidth = 1.6; g.beginPath(); g.arc(0, 0, R * .74, 0, TAU); g.stroke(); g.rotate(rot);
    for (let i = 0; i < 8; i++) { g.save(); g.rotate(i * TAU / 8); g.translate(R * .85, 0); g.lineWidth = 2.4; g.beginPath(); g.moveTo(-6, -6); g.lineTo(5, 0); g.lineTo(-6, 6); if (i % 2) { g.moveTo(-6, 0); g.lineTo(6, 0); } g.stroke(); g.restore(); }
    if (o.star) { g.lineWidth = 2; for (let j = 0; j < 2; j++) { g.beginPath(); for (let i = 0; i < 3; i++) { const q = i * TAU / 3 + j * Math.PI / 3; g[i ? 'lineTo' : 'moveTo'](Math.cos(q) * R * .72, Math.sin(q) * R * .72); } g.closePath(); g.stroke(); } }
    g.restore(); }, { layer: 'under', key: o.key }); }
  /* столб света или огня */
  const pillarT = pal => tex('|' + pal, 96, 256, (g, w, h) => { const c = PAL[pal]; g.globalCompositeOperation = 'lighter';
    for (const [q, col, al] of [[1, c[2], .4], [.6, c[1], .6], [.24, c[0], 1]]) { const r = g.createLinearGradient(w / 2 - w * q / 2, 0, w / 2 + w * q / 2, 0); r.addColorStop(0, rgba(col, 0)); r.addColorStop(.5, rgba(col, al)); r.addColorStop(1, rgba(col, 0)); g.fillStyle = r; g.fillRect(w / 2 - w * q / 2, 0, w * q, h); }
    g.globalCompositeOperation = 'destination-in'; const v = g.createLinearGradient(0, 0, 0, h); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(.55, 'rgba(0,0,0,.8)'); v.addColorStop(.92, '#000'); v.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = v; g.fillRect(0, 0, w, h); });
  function pillar(x, y, w, h, pal, life) { act(life, (g, k) => { const v = Math.min(1, k * 6) * Math.min(1, (1 - k) * 2.2), W = w * 1.6 * (.55 + .45 * Math.min(1, k * 5)) * (1 - k * .3); add(g); img(g, pillarT(pal), x, y - h / 2 + 8, W, h, 0, v); img(g, glowT(PAL[pal][1]), x, y, W * 1.5, W * .6, 0, v); }); }
  /* росчерк: серп, который пробегает по дуге */
  function slash(x, y, len, ang, pal, o) { o = o || {}; const c = PAL[pal], N = 18, bend = o.bend === undefined ? .28 : o.bend, wide = o.w || 9; act(o.life || .3, (g, k) => { const head = out3(clamp(k * 1.7)), tail = clamp((k - .35) / .65); if (head - tail < .02) return;
    const P = u => [(u - .5) * len, -Math.sin(u * Math.PI) * len * bend]; g.save(); g.translate(x, y); g.rotate(ang);
    const strip = (w, col, al) => { g.fillStyle = col; g.globalAlpha = al; g.beginPath(); for (let s = 0; s < 2; s++) for (let i = 0; i <= N; i++) { const v = s ? 1 - i / N : i / N, u = lerp(tail, head, v), p = P(u), h = Math.sin(v * Math.PI * .92 + .08) * w * (s ? .25 : -1); g[!s && !i ? 'moveTo' : 'lineTo'](p[0], p[1] + h); } g.closePath(); g.fill(); };
    over(g); strip(wide * 1.7, c[3], .5); add(g); strip(wide * 1.35, c[2], .75); strip(wide * .62, c[0], 1); g.restore(); }); }
  function claws(x, y, r, dir, pal) { for (let i = -1; i <= 1; i++) after((i + 1) * .035, () => slash(x + i * r * .36 * dir, y + i * r * .1, r * 1.8, 1.15 * dir + (dir < 0 ? Math.PI : 0), pal, { bend: .12, w: r * .15, life: .36 })); }
  /* лента за снарядом */
  function ribbon(g, tr, w, col, al) { if (tr.length < 3) return; g.fillStyle = col; g.globalAlpha = al; g.beginPath(); const L = [], R = []; for (let i = 0; i < tr.length; i++) { const p = tr[i], q = tr[Math.min(tr.length - 1, i + 1)], o = tr[Math.max(0, i - 1)], dx = q.x - o.x, dy = q.y - o.y, d = Math.hypot(dx, dy) || 1, h = w * i / tr.length; L.push([p.x - dy / d * h, p.y + dx / d * h]); R.unshift([p.x + dy / d * h, p.y - dx / d * h]); } L.concat(R).forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p[0], p[1])); g.closePath(); g.fill(); }

  /* ---------- снаряды ---------- */
  const SHOT = {
    fire(g, m) { over(g); img(g, glowT('#000000'), m.x, m.y, m.s * 4, m.s * 4, 0, .5); add(g); ribbon(g, m.trail, m.s * .8, PAL.fire[2], .5); ribbon(g, m.trail, m.s * .4, PAL.fire[1], .7); img(g, glowT(PAL.fire[2]), m.x, m.y, m.s * 5, m.s * 5, 0, .9); img(g, puffT(PAL.fire[1], 1), m.x, m.y, m.s * 3, m.s * 3, m.t * 14, 1); img(g, puffT(PAL.fire[0], 2), m.x, m.y, m.s * 2, m.s * 2, -m.t * 18, 1); img(g, glowT('#ffffff'), m.x, m.y, m.s * 1.4, m.s * 1.4, 0, 1); },
    frost(g, m) { over(g); img(g, glowT('#04204a'), m.x, m.y, m.s * 4.4, m.s * 4.4, 0, .55); add(g); ribbon(g, m.trail, m.s * .75, PAL.frost[3], .7); ribbon(g, m.trail, m.s * .3, PAL.frost[1], .8); img(g, glowT(PAL.frost[2]), m.x, m.y, m.s * 4.4, m.s * 4.4, 0, .9); over(g); for (const q of [-.42, .42, 0]) img(g, shardT, m.x - Math.cos(m.a) * (q ? m.s * .5 : 0), m.y - Math.sin(m.a) * (q ? m.s * .5 : 0), m.s * (q ? .55 : .95), m.s * (q ? 1.8 : 3.1), m.a + Math.PI / 2 + q, 1); add(g); img(g, starT(PAL.frost[1]), m.x + Math.cos(m.a) * m.s, m.y + Math.sin(m.a) * m.s, m.s * 2.4, m.s * 2.4, m.t * 4, .8); },
    shadow(g, m) { over(g); ribbon(g, m.trail, m.s * 1.1, '#1a0533', .8); add(g); ribbon(g, m.trail, m.s * .55, PAL.shadow[2], .8); img(g, glowT(PAL.shadow[1]), m.x, m.y, m.s * 5.6, m.s * 5.6, 0, .95); over(g); img(g, puffT('#14021f', 1), m.x, m.y, m.s * 3.1, m.s * 3.1, m.t * 9, 1); img(g, puffT('#14021f', 2), m.x, m.y, m.s * 2.5, m.s * 2.5, -m.t * 12, 1); add(g); for (let i = 0; i < 3; i++) { const q = m.t * 16 + i * TAU / 3; img(g, sparkT(PAL.shadow[1]), m.x + Math.cos(q) * m.s, m.y + Math.sin(q) * m.s, m.s * 1.1, m.s * 1.1, 0, 1); } img(g, glowT(PAL.shadow[0]), m.x, m.y, m.s * 1.1, m.s * 1.1, 0, .9); },
    arcane(g, m) { add(g); ribbon(g, m.trail, m.s * .8, PAL.arcane[3], .9); ribbon(g, m.trail, m.s * .36, PAL.arcane[1], 1); img(g, glowT(PAL.arcane[2]), m.x, m.y, m.s * 4.6, m.s * 4.6, 0, 1); img(g, starT(PAL.arcane[1]), m.x, m.y, m.s * 4, m.s * 4, m.t * 9, 1); img(g, glowT('#ffffff'), m.x, m.y, m.s * 1.6, m.s * 1.6, 0, 1); },
    nature(g, m) { over(g); img(g, glowT('#04240a'), m.x, m.y, m.s * 4.4, m.s * 4.4, 0, .5); add(g); ribbon(g, m.trail, m.s * .75, PAL.nature[3], .9); ribbon(g, m.trail, m.s * .36, PAL.nature[1], .9); img(g, glowT(PAL.nature[2]), m.x, m.y, m.s * 5, m.s * 5, 0, 1); img(g, puffT(PAL.nature[1], 2), m.x, m.y, m.s * 2.8, m.s * 2.8, m.t * 12, 1); img(g, glowT('#ffffff'), m.x, m.y, m.s * 1.4, m.s * 1.4, 0, .9); over(g); for (let i = 0; i < 3; i++) { const q = m.t * 13 + i * TAU / 3; img(g, leafT, m.x + Math.cos(q) * m.s * 1.35, m.y + Math.sin(q) * m.s * 1.35, m.s * 1.2, m.s * .6, q + 1.6, 1); } },
    moon(g, m) { add(g); ribbon(g, m.trail, m.s * 1.1, PAL.moon[3], .8); ribbon(g, m.trail, m.s * .5, PAL.moon[1], .9); img(g, glowT(PAL.moon[2]), m.x, m.y, m.s * 6, m.s * 6, 0, 1); img(g, starT('#ffffff'), m.x, m.y, m.s * 5, m.s * 5, m.t * 3, 1); img(g, glowT('#ffffff'), m.x, m.y, m.s * 2.2, m.s * 2.2, 0, 1); },
    arrow(g, m) { add(g); ribbon(g, m.trail, m.s * (m.pal === 'phys' ? .3 : .75), PAL[m.pal][2], .75); ribbon(g, m.trail, m.s * .2, PAL[m.pal][0], .8); if (m.pal !== 'phys') img(g, glowT(PAL[m.pal][2]), m.x, m.y, m.s * 5, m.s * 5, 0, .9); over(g); img(g, arrowT, m.x, m.y, m.s * 4.2, m.s * .85, m.a, 1); },
    bullet(g, m) { const q = m.trail[Math.max(0, m.trail.length - 4)]; if (!q) return; add(g); g.lineCap = 'round'; for (const [c, w, a] of [['#ffb040', 5, .5], ['#ffffff', 2, 1]]) { g.globalAlpha = a; g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(q.x, q.y); g.lineTo(m.x, m.y); g.stroke(); } },
    skull(g, m) { over(g); ribbon(g, m.trail, m.s * 1.3, '#0a2a10', .7); add(g); ribbon(g, m.trail, m.s * .8, PAL.fel[2], .7); img(g, glowT(PAL.fel[2]), m.x, m.y, m.s * 6.4, m.s * 6.4, 0, .9); over(g); img(g, skullT('#d8ffb8', '#2fb52a'), m.x, m.y, m.s * 3, m.s * 3.4, Math.sin(m.t * 12) * .15, 1); }
  };
  const TRAIL = {
    fire: m => { flame(m.x, m.y, m.s * 1.9, rnd(-18, 18), rnd(-18, 18)); if (Math.random() < .35) smoke(m.x, m.y, m.s * 1.6); },
    frost: m => part({ x: m.x + rnd(-5, 5), y: m.y + rnd(-5, 5), vx: rnd(-16, 16), vy: rnd(0, 34), tex: sparkT(PAL.frost[1]), s0: rnd(4, 9), life: .5 }),
    shadow: m => smoke(m.x, m.y, m.s * 1.7, '#2a0a4a', rnd(-15, 15), rnd(-15, 15), .5),
    arcane: m => part({ x: m.x, y: m.y, vx: rnd(-22, 22), vy: rnd(-22, 22), tex: sparkT(PAL.arcane[2]), s0: rnd(4, 8), life: .4 }),
    nature: m => part(Math.random() < .4 ? { x: m.x, y: m.y, vx: rnd(-30, 30), vy: rnd(-20, 30), tex: leafT, sy: .5, s0: 10, s1: 6, add: false, rot: rnd(0, 6), vr: rnd(-8, 8), life: .55 } : { x: m.x, y: m.y, vx: rnd(-20, 20), vy: rnd(-20, 20), tex: sparkT(PAL.nature[1]), s0: rnd(5, 9), life: .45 }),
    moon: m => part({ x: m.x + rnd(-8, 8), y: m.y + rnd(-8, 8), vx: rnd(-14, 14), vy: rnd(-14, 14), tex: starT(PAL.moon[2]), s0: rnd(10, 20), life: .5 }),
    arrow: m => { if (m.pal !== 'phys') part({ x: m.x, y: m.y, vx: rnd(-14, 14), vy: rnd(-14, 14), tex: sparkT(PAL[m.pal][1]), s0: rnd(4, 8), life: .4 }); },
    bullet: () => {},
    skull: m => smoke(m.x, m.y, m.s * 1.8, '#1c5a1a', rnd(-15, 15), rnd(-15, 15), .5)
  };
  function missile(from, to, kind, o, done) {
    const A = unit(from), a0 = { x: A.x, y: A.y - A.r * .35 }, side = o.arc === undefined ? 0 : o.arc, life = (o.dur || .42), m = { s: (o.size || 11) * fx.k, pal: o.pal || 'phys', trail: [], t: 0, x: a0.x, y: a0.y, a: 0 };
    act(life, (g) => SHOT[kind](g, m), { step(a, dt) { const B = unit(to), k = clamp(a.t / life), e = k * k * .45 + k * .55, dx = B.x - a0.x, dy = B.y - a0.y, bow = Math.sin(e * Math.PI) * side, x = a0.x + dx * e - dy * bow, y = a0.y + dy * e + dx * bow;
      if (x !== m.x || y !== m.y) m.a = Math.atan2(y - m.y, x - m.x); m.x = x; m.y = y; m.t += dt; m.trail.push({ x, y }); if (m.trail.length > 11) m.trail.shift(); for (let i = count(kind === 'fire' ? 2.2 : 1.6); i > 0; i--) TRAIL[kind](m); }, end: done });
  }

  /* ---------- попадания ---------- */
  const HIT = {
    fire(u, c) { flash(u.x, u.y, u.r * c, 'fire', .32); ring(u.x, u.y, u.r * .4, u.r * 1.9 * c, 'fire', .38, { w: 7 }); for (let i = count(20 * c); i > 0; i--) { const a = rnd(0, TAU), v = rnd(30, 170) * c; flame(u.x + Math.cos(a) * 8, u.y + Math.sin(a) * 8, rnd(16, 32) * c * fx.k, Math.cos(a) * v, Math.sin(a) * v - 30); } burst(u.x, u.y, 'fire', 14 * c, 260 * c, { streak: true, grav: 200 }); for (let i = count(5); i > 0; i--) smoke(u.x + rnd(-14, 14), u.y - 6, 30, '#241a16', rnd(-20, 20), rnd(-50, -20)); },
    frost(u, c) { flash(u.x, u.y, u.r * c, 'frost', .3, 1); ring(u.x, u.y, u.r * .4, u.r * 1.7 * c, 'frost', .36, { w: 6 }); burst(u.x, u.y, 'frost', 17 * c, 260 * c, { shard: true, grav: 260 }); burst(u.x, u.y, 'frost', 16 * c, 150 * c); for (let i = count(4); i > 0; i--) smoke(u.x + rnd(-16, 16), u.y + rnd(-8, 14), 34, '#cdeeff', rnd(-25, 25), rnd(-12, 6), .7); },
    arcane(u, c) { flash(u.x, u.y, u.r * .9 * c, 'arcane', .32, 1.1); ring(u.x, u.y, u.r * 1.5 * c, u.r * .5, 'arcane', .26, { w: 4 }); ring(u.x, u.y, u.r * .4, u.r * 1.7 * c, 'arcane', .4, { w: 5 }); burst(u.x, u.y, 'arcane', 20 * c, 230 * c, { grav: 0 }); },
    shadow(u, c) { act(.42, (g, k) => { over(g); img(g, puffT('#14021f', 0), u.x, u.y, u.r * 3.4 * c * (.5 + k * .6), u.r * 3.4 * c * (.5 + k * .6), k * 2, (1 - k) * 1.2); }); flash(u.x, u.y, u.r * .9 * c, 'shadow', .36); ring(u.x, u.y, u.r * .4, u.r * 1.8 * c, 'shadow', .42, { w: 8 }); for (let i = count(12 * c); i > 0; i--) { const a = rnd(0, TAU), v = rnd(40, 150); smoke(u.x, u.y, rnd(18, 30), '#2a0a4a', Math.cos(a) * v, Math.sin(a) * v, .6); } burst(u.x, u.y, 'shadow', 18 * c, 190 * c, { grav: -40 }); },
    holy(u, c) { pillar(u.x, u.y + u.r * .8, u.r * 1.5 * c, 230, 'holy', .5); flash(u.x, u.y, u.r * c, 'holy', .4, 1.3); ring(u.x, u.y + u.r * .8, u.r * .4, u.r * 2 * c, 'holy', .45, { flat: .42, w: 7 }); burst(u.x, u.y, 'holy', 18 * c, 210 * c, { grav: 30 }); },
    nature(u, c) { flash(u.x, u.y, u.r * .95 * c, 'nature', .3); ring(u.x, u.y, u.r * .4, u.r * 1.7 * c, 'nature', .36, { w: 6 }); burst(u.x, u.y, 'nature', 14 * c, 200 * c, { leaf: true }); burst(u.x, u.y, 'nature', 16 * c, 190 * c); },
    moon(u, c) { pillar(u.x, u.y + u.r * .7, u.r * 1.7 * c, 330, 'moon', .55); flash(u.x, u.y, u.r * 1.1 * c, 'moon', .42, 1.6); burst(u.x, u.y, 'moon', 22 * c, 220 * c, { grav: 20 }); ring(u.x, u.y + u.r * .7, u.r * .3, u.r * 2 * c, 'moon', .45, { flat: .42, w: 6 }); },
    phys(u, c) { flash(u.x, u.y, u.r * .5 * c, 'phys', .16, .8); burst(u.x, u.y, 'phys', 9 * c, 230 * c, { streak: true, grav: 260 }); },
    blood(u, c) { flash(u.x, u.y, u.r * .5 * c, 'blood', .18); burst(u.x, u.y, 'blood', 13 * c, 230 * c, { drop: true }); },
    poison(u, c) { flash(u.x, u.y, u.r * .7 * c, 'poison', .28); burst(u.x, u.y, 'poison', 14 * c, 130 * c, { grav: 120 }); for (let i = count(6); i > 0; i--) smoke(u.x + rnd(-14, 14), u.y + rnd(-10, 10), 26, '#4c8a14', rnd(-22, 22), rnd(-30, -8), .8); },
    fel(u, c) { flash(u.x, u.y, u.r * c, 'fel', .36); ring(u.x, u.y, u.r * .4, u.r * 1.8, 'fel', .4, { w: 7 }); burst(u.x, u.y, 'fel', 20 * c, 200 * c, { grav: -30 }); }
  };

  /* ---------- состояние на бойце ---------- */
  function emit(id, life, rate, fn, o) { let acc = 0; return act(life, (o && o.draw) || (() => {}), Object.assign({ step(a, dt) { acc += dt * rate * fx.density; while (acc >= 1) { acc--; fn(unit(id), a); } } }, o)); }
  const STATE = {
    burn: (id, life) => emit(id, life, 26, u => flame(u.x + rnd(-.7, .7) * u.r, u.y + rnd(-.1, .8) * u.r, rnd(12, 22), rnd(-8, 8), rnd(-60, -25))),
    shade: (id, life) => emit(id, life, 24, u => { const a = rnd(0, TAU); smoke(u.x + Math.cos(a) * u.r * .9, u.y + Math.sin(a) * u.r * .9, 27, pick(['#4a1390', '#2a0650']), -Math.sin(a) * 30, Math.cos(a) * 30 - 12, .7); if (Math.random() < .5) part({ x: u.x + rnd(-1, 1) * u.r * .8, y: u.y + u.r * .5, vy: rnd(-50, -25), tex: sparkT(PAL.shadow[1]), s0: 7, life: .6 }); }),
    venom: (id, life) => emit(id, life, 11, u => part({ x: u.x + rnd(-.8, .8) * u.r, y: u.y + rnd(0, .7) * u.r, vy: rnd(-34, -14), tex: sparkT(PAL.poison[1]), s0: rnd(5, 10), s1: 9, life: .7, a: .9 })),
    /* ледяная глыба у ног: кристаллы вырастают и держатся */
    /* корни: побеги обвивают снизу */
    /* звёзды оглушения над головой */
    /* пузырь щита */
    bubble: (id, life, pal) => { const c = PAL[pal]; act(life, (g, k, a) => { const u = unit(id), v = Math.min(1, a.t * 6, (a.life - a.t) * 4), R = u.r * (1.32 + .22 * Math.pow(1 - clamp(a.t / .3), 2)); add(g); const r = g.createRadialGradient(u.x, u.y, R * .55, u.x, u.y, R); r.addColorStop(0, rgba(c[2], 0)); r.addColorStop(.75, rgba(c[2], .26)); r.addColorStop(.95, rgba(c[1], .85)); r.addColorStop(1, rgba(c[0], 0)); g.globalAlpha = v; g.fillStyle = r; g.beginPath(); g.arc(u.x, u.y, R, 0, TAU); g.fill(); g.strokeStyle = c[0]; g.lineWidth = 2; g.globalAlpha = v * .9; for (let i = 0; i < 2; i++) { const q = a.t * 1.6 + i * Math.PI; g.beginPath(); g.arc(u.x, u.y, R * .93, q, q + .9); g.stroke(); } img(g, glowT('#ffffff'), u.x - R * .42, u.y - R * .5, R * .7, R * .45, -.7, v * .75); }); },
    /* витки света снизу вверх: лечение и усиления */
    swirl: (id, life, pal) => { const c = PAL[pal]; let acc = 0; act(life, (g, k, a) => { const u = unit(id), v = Math.min(1, a.t * 6, (life - a.t) * 3); add(g); img(g, glowT(c[2]), u.x, u.y, u.r * 3, u.r * 3, 0, .5 * v); }, { step(a, dt) { const u = unit(id); acc += dt * 60 * fx.density; while (acc >= 1) { acc--; const q = a.t * 9 + (Math.random() < .5 ? Math.PI : 0), h = u.r * (1.1 - 2.2 * a.t / life); part({ x: u.x + Math.cos(q) * u.r * 1.15, y: u.y + h + Math.sin(q) * u.r * .3, vy: -26, tex: pal === 'nature' && Math.random() < .3 ? leafT : sparkT(c[1]), sy: 1, s0: rnd(7, 13), life: .5, add: true }); } } }); },
    vanish: (id, life) => { const u = unit(id); for (let i = count(26); i > 0; i--) { const a = rnd(0, TAU), v = rnd(10, 110); smoke(u.x + Math.cos(a) * 10, u.y + Math.sin(a) * 10, rnd(30, 52), pick(['#2b2540', '#4a4166', '#1a1628']), Math.cos(a) * v, Math.sin(a) * v * .7 - 14, rnd(.7, 1.3)); } burst(u.x, u.y, 'shadow', 12, 120, { grav: -20 }); }
  };

  /* ---------- луч, дождь по площади, удар ---------- */
  function beam(from, to, pal, life, back, key) { const c = PAL[pal]; let acc = 0; act(life, (g, k, a) => { const A = unit(from), B = unit(to), v = Math.min(1, a.t * 8, (a.life - a.t) * 6), dx = B.x - A.x, dy = B.y - A.y, d = Math.hypot(dx, dy) || 1, nx = -dy / d, ny = dx / d; g.lineCap = 'round';
    for (let s = 0; s < 3; s++) { const path = () => { g.beginPath(); for (let i = 0; i <= 26; i++) { const q = i / 26, w = Math.sin(q * Math.PI) * Math.sin(q * 11 + a.t * (back ? 13 : -13) + s * 2.1) * 9; g[i ? 'lineTo' : 'moveTo'](A.x + dx * q + nx * w, A.y + dy * q + ny * w); } }; over(g); g.globalAlpha = v * .4; g.strokeStyle = c[3]; g.lineWidth = 9; path(); g.stroke(); add(g); g.globalAlpha = v * .5; g.strokeStyle = c[2]; g.lineWidth = 5; g.stroke(); g.globalAlpha = v; g.strokeStyle = s ? c[1] : c[0]; g.lineWidth = 1.7; g.stroke(); }
    img(g, glowT(c[1]), A.x, A.y, 54, 54, 0, v * .8); img(g, glowT(c[2]), B.x, B.y, B.r * 3, B.r * 3, 0, v * (.7 + .2 * Math.sin(a.t * 20))); },
    { key, step(a, dt) { acc += dt * 34 * fx.density; const A = unit(from), B = unit(to), S = back ? B : A, E = back ? A : B; while (acc >= 1) { acc--; const l = .45; part({ x: S.x + rnd(-10, 10), y: S.y + rnd(-10, 10), vx: (E.x - S.x) / l, vy: (E.y - S.y) / l, tex: sparkT(c[1]), s0: rnd(7, 13), s1: 5, life: l }); } } }); }
  function rain(kind, ids, life, key) { /* по кругу, который накрывает все цели */
    const us = ids.map(unit), x = us.reduce((s, u) => s + u.x, 0) / us.length, y = us.reduce((s, u) => s + u.y, 0) / us.length + 24, R = Math.max(74, ...us.map(u => Math.abs(u.x - x) + u.r * 1.25)), F = Math.max(.42, ...us.map(u => (Math.abs(u.y + 24 - y) + u.r * .7) / R)), pal = { ice: 'frost', fire: 'fire', arrow: 'arcane', storm: 'nature', star: 'moon' }[kind];
    let acc = 0; const fall = { ice: 'blizzard', fire: 'rain-of-fire' }[kind]; if (ART[fall]) { act(life, () => {}, { key, step(a, dt) { if (a.t > a.life - .35) return; acc += dt * (kind === 'fire' ? fx.warlocks > 1 ? 2 : 3 : fx.mages > 1 ? 4 : 6) * Math.max(.6, fx.density); while (acc >= 1) { acc--; const q = rnd(0, TAU), d = Math.sqrt(Math.random()) * R * .92; original(ids[0], fall, null, { x: x + Math.cos(q) * d, y: y + Math.sin(q) * d * F, r: us[0].r }); } } }); return; } /* Снежная буря и Огненный ливень: снаряды клиента, упавшие где придётся; магов или чернокнижников двое и больше — реже (владелец 2027-01-02) */
    rune(x, y, R, pal, life, { spin: kind === 'storm' ? 3 : .4, flat: F, key });
    act(life, (g, k, a) => { if (kind !== 'storm') return; const v = Math.min(1, a.t * 4, (a.life - a.t) * 4); add(g); g.lineCap = 'round'; for (let i = 0; i < 10; i++) { const q = a.t * (6 + i % 3) + i * 1.9, r = R * (.35 + (i % 5) * .15), h = -20 - i * 15; g.globalAlpha = v * .55; g.strokeStyle = i % 2 ? '#d9ffe6' : '#8fe8a0'; g.lineWidth = 2.6; g.beginPath(); g.ellipse(x, y + h, r, r * .3, 0, q, q + 1.5); g.stroke(); }
      if (Math.sin(a.t * 17) > .82) { g.globalAlpha = v; const bx = x + Math.sin(a.t * 91) * R * .7; for (const [w, col] of [[7, '#5fb0ff'], [2.4, '#ffffff']]) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(bx, y - 190); for (let i = 1; i < 7; i++) g.lineTo(bx + Math.sin(i * 47 + a.t * 60) * 17, y - 190 + i * 31); g.stroke(); } } },
    { key, step(a, dt) { if (a.t > a.life - .35) return; acc += dt * ({ ice: 62, fire: 18, arrow: 46, storm: 34, star: 16 })[kind] * Math.max(.7, fx.density); while (acc >= 1) { acc--; const q = rnd(0, TAU), d = Math.sqrt(Math.random()) * R * .92, ex = x + Math.cos(q) * d, ey = y + Math.sin(q) * d * F, l = kind === 'fire' ? .42 : .3, H = 250, sx = kind === 'arrow' ? -60 : 70;
      if (kind === 'storm') { part({ x: ex, y: ey - rnd(0, 130), vx: 130 * (Math.random() < .5 ? -1 : 1), vy: rnd(-20, 20), tex: leafT, sy: .5, s0: 11, s1: 7, vr: 9, add: false, life: .5 }); continue; }
      const p = { x: ex + sx, y: ey - H, vx: -sx / l, vy: H / l, life: l, s1: undefined, end() { if (kind === 'ice') { burst(ex, ey, 'frost', 3, 90, { shard: true, size: .55, grav: 260 }); flash(ex, ey, 9, 'frost', .2); } else if (kind === 'fire') { HIT_SMALL(ex, ey); } else { burst(ex, ey, 'arcane', 3, 80, { size: .7 }); } } };
      if (kind === 'ice') Object.assign(p, { tex: shardT, sx: .38, face: true, turn: Math.PI / 2, s0: 26, s1: 26, add: false }); else if (kind === 'fire') Object.assign(p, { tex: puffT(PAL.fire[1], 1), s0: 30, s1: 26, vr: 12, trail: 'fire' }); else if (kind === 'star') Object.assign(p, { tex: starT(PAL.moon[1]), s0: 34, s1: 34, vr: 6 }); else Object.assign(p, { tex: arrowT, sy: .2, face: true, s0: 40, s1: 40, add: false });
      part(p); } } });
  }
  function HIT_SMALL(x, y) { flash(x, y, 17, 'fire', .26); for (let i = count(5); i > 0; i--) flame(x, y, rnd(12, 22), rnd(-60, 60), rnd(-70, -10)); }

  /* ---------- рисунки из клиента Classic (scripts/build_classic_spell_art.py; владелец 2027-01-02: «только оригиналы») ----------
     Лист готовых кадров модели. Свет в клиенте прибавляется к фону, поэтому и здесь 'lighter'; соседние кадры переходят один в другой.
     Ярд модели — YARD кругов бойца. Вспышка у ног чуть бледнее: лицо остаётся видно. Она на одном холсте: второй, под фигурками, стоил бы кадров. */
  const ground = u => u.y + u.r * .95, middle = t => { const a = t.map(unit); return { x: a.reduce((s, u) => s + u.x, 0) / a.length, y: a.reduce((s, u) => s + u.y, 0) / a.length }; };
  const ART = pictures ? pictures.art : {}, YARD = 1.35, FRONT = .75, shots = {};
  /* Лист раскрывается заранее, в фоне и по одному: createImageBitmap из файла (blob) не занимает поток боя, а из <img> занимал, и начало боя стояло до 0,3 с. Пока не готов — рисунка нет. */
  /* Раскрытый лист — четыре байта на точку; вместе они не больше KEEP (телефон), лишним уходит тот, который дольше всех не рисовали. */
  const KEEP = 240e6, used = {}, now = [], later = []; let busy = false, clock = 0;
  const weight = name => { const a = ART[name]; return a.sw * a.sh * 4; };
  function room() {
    const on = Object.keys(shots).filter(n => shots[n]).sort((a, b) => used[a] - used[b]); let sum = on.reduce((s, n) => s + weight(n), 0);
    while (sum > KEEP && on.length > 1) { const n = on.shift(); sum -= weight(n); if (shots[n].close) shots[n].close(); delete shots[n]; }
  }
  const sheet = src => fetch(src).then(r => { if (!r.ok) throw new Error(r.status); return r.blob(); }).then(b => createImageBitmap(b));
  /* Сначала лист, который рисуют сейчас, потом заготовки (warm): иначе знак над оглушённым ждал, пока придут рисунки всех умений боя. */
  function load() {
    if (busy) return; const name = now.shift() || later.shift(); if (!name) return; busy = true;
    sheet(ART[name].src).then(b => { shots[name] = b; used[name] = ++clock; room(); }, () => { setTimeout(() => { delete shots[name]; }, 5000); }).then(() => { busy = false; load(); }); /* не пришёл — ещё раз через 5 с */
  }
  const picture = (name, early) => {
    if (!(name in shots)) { shots[name] = null; (early === true ? later : now).push(name); load(); }
    else if (early !== true && !shots[name]) { const i = later.indexOf(name); if (i >= 0) now.push(later.splice(i, 1)[0]); }
    if (shots[name]) used[name] = ++clock; return shots[name];
  };
  function frame(g, name, at, x, y, k, alpha) {
    const a = ART[name], p = picture(name); if (!p || alpha <= 0) return;
    const one = (i, v) => { if (v <= 0) return; const [l, t, w, h, sx, sy] = a.box[i]; if (!w) return; g.globalAlpha = v; g.drawImage(p, sx, sy, w, h, x + (l - a.x) * k, y + (t - a.y) * k, w * k, h * k); }; /* box — занятая часть кадра: пустые поля стоили долгих кадров */
    const q = clamp(at / (a.n - 1)) * (a.n - 1), i = Math.floor(q); (a.dark ? over : add)(g); one(i, alpha * (1 - q + i)); one(Math.min(a.n - 1, i + 1), alpha * (q - i));
  }
  /* Место рисунка — как у крепления в клиенте: у ног, над головой, иначе на груди. */
  const FEET = /^(seal|bless|fury|justice-cast|wrath-sparks|holy-sparks|shock-heal|purify|cleanse|polymorph|dampen|amplify|remove-curse|detect|evocation|presence|frozen|burning|summon-circle|summon$|dark-pact$|howl|lash$|hellfire-hit|holy-fire|flash-heal|great-heal|lesser-heal|renew$|cure$|dispel|fortitude|spirit|star-shards|nova|well$|shackle|starfire|moonfire|healing-touch|rejuvenation|cure-poison|tranquility|hurricane|roots|shapeshift|thorn-sparks|demo-wave|charge-|trap-|trueshot|rapid-fire|counterattack|deterr|pet-|immolation|shell-|screech-wave|sprint|vanish-smoke|adrenaline|retaliation|chall-wave|battle-shout|wall$|whirl$|shield-block|net$|web$|radiation|great-explosion|blood-curse|shadow-burst|slime|orbs-cast|lightning-orbs|frost-guard|dust-wind|pacify|mass-dispel)/, HEAD = /^(holy-light|repentance|fear-hit|fear-mind|frost-armor|ice-armor|mage-armor|intellect|slow-fall|chill|dark-pact-head|mind-control)$/, CLEAR = /^(battle-shout|chall-wave|shock-heal|purify|cleanse|wrath-sparks|holy-sparks|polymorph|dampen|amplify|remove-curse|detect|evocation|summon|dark-pact|trap-|pet-|immolation|vanish-smoke|sprint|great-explosion|shadow-burst|orbs-cast|mass-dispel)/;
  const CROWN = /^(paw|roar|demo-mark|sleep|cower|faerie-fire|tiger-roar|hawk|monkey|cheetah|wild-aspect|dazed|scattered|mark-arrow|armor-break|slow-mark|guard-sign|smoke-burst|smoke-flash|dead-howl)$/; /* в клиенте — над головой; у нас там полоски и значки, поэтому на самой фигурке */
  const spotY = (u, name) => name === 'holy-fire' ? u.y + u.r * 1.9 /* в клиенте столб стоит над головой; у нас — на самой цели, иначе он висит в воздухе отдельно */ : FEET.test(name) ? u.y + u.r * .95 : HEAD.test(name) ? u.y - u.r : name === 'fear' ? u.y - u.r * .4 : name === 'stun' ? u.y - u.r * .05 : CROWN.test(name) ? u.y + (CROWN_MID.test(name) ? 0 : u.r * .1) : u.y;
  /* Величина — по фигурке того, кто колдует (by): на крупном боссе вспышка не больше. Самые большие вспышки меньше, чем в клиенте: там они закрыли бы весь ряд врагов; Чародейские снаряды бьют каждую секунду. at — место, если не за бойцом. */
  const CROWN_MID = /^(paw|roar|demo-mark|cower|hawk|monkey|cheetah|wild-aspect|armor-break|slow-mark|guard-sign|smoke-burst|smoke-flash|dead-howl)$/;
  const TINY = /^(roar|slow-mark|demo-mark|cower|hawk|monkey|cheetah)$/; /* знаки над головой: в клиенте меньше полуярда, на фигурке их не видно — вдвое крупнее */
  const BIG = .7, LARGE = /^(wrath-hit|holy-wrath|turn|arcane-hit|rain-of-fire|hurricane|scorpid-hit|sprint|lightning-hit|shock-hit)$/;
  function original(id, name, by, at) { /* один раз и столько, сколько в Classic */
    const a = ART[name]; if (!a) return; const size = () => Math.min(unit(id).r, unit(by || id).r * (/^p/.test(by) ? 1.6 : 1)) * YARD * (LARGE.test(name) ? BIG : TINY.test(name) ? 2 : 1) / a.yard;
    const show = alpha => (g, k, c) => { const u = at || unit(id); frame(g, name, c.t * a.fps, u.x, spotY(u, name), size(), alpha); }, ring = FEET.test(name) && !CLEAR.test(name);
    act(a.n / a.fps, show(ring ? FRONT : 1));
  }
  /* То, что держится: появление, круг, пока действует (held), и своё исчезновение. Конец круга переходит в его начало. */
  function cycle(g, name, c, x, y, k, alpha) {
    const a = ART[name], head = a.loop[0], turn = a.loop[1], tail = a.n - head - turn, at = c.t * a.fps; let q = at < head ? at : head + (at - head) % turn, v = alpha === undefined ? 1 : alpha; if (!tail) v *= clamp((c.life - c.t) * 5);
    if (c.left !== undefined) { frame(g, name, head + turn + Math.min(tail - 1, (c.t - c.left) * a.fps), x, y, k, v); return; }
    if (q > head + turn - 1) { const w = q - head - turn + 1; frame(g, name, head + turn - 1, x, y, k, v * (1 - w)); frame(g, name, head, x, y, k, v * w); } else frame(g, name, q, x, y, k, v);
  }
  const ending = name => { const a = ART[name]; return (a.n - a.loop[0] - a.loop[1]) / a.fps || undefined; };
  const lasting = (name, size, layer, alpha) => (id, life) => { if (ART[name]) act(life, (g, k, c) => { const u = unit(id); cycle(g, name, c, u.x, spotY(u, name), u.r * size / ART[name].yard, alpha); }, { out: ending(name), layer: layer || 'over', sheet: true }); };
  STATE.divine = lasting('shield-divine', 1.5); STATE.protection = lasting('shield-protection', 1.5); STATE.repentance = lasting('repentance', YARD);
  /* Страх: череп в рунном круге, пока боец боится, и вспышка в голове, когда страх пришёл. В клиенте он висит над головой; у нас там полоски и значки, поэтому он на фигурке. */
  const dread = lasting('fear', YARD * .85); STATE.fear = (id, life) => { dread(id, life); after(.01, () => original(id, 'fear-mind')); };
  /* Маг. Лёд на ногах, глыба, щиты и снежинки замедления — пока действуют. Шар Мощи тайной магии — под фигуркой: лицо остаётся видно. */
  STATE.frozen = lasting('frozen', YARD);
  STATE.iceblock = lasting('ice-block', YARD * .6); STATE.barrier = lasting('ice-barrier', 1.5); STATE.manashield = lasting('mana-shield', 1.5); STATE.chill = lasting('chill', YARD);
  STATE.burning = lasting('burning', YARD * .55, 'over', .85); /* горит: Воспламенение, Огненный столб, Жертвенный огонь — в клиенте одно пламя. Перед фигуркой и вдвое ниже, чем там: лицо видно */
  /* Чернокнижник. Дым порчи, зелёное облако изгнания, сердца соблазна — пока действуют. Чёрный дым клиента закрывает, а не светит (dark в таблице). */
  STATE.corruption = lasting('corruption', YARD); STATE.banish = lasting('banish', YARD * .8, 'over', .85); STATE.seduction = lasting('seduction', YARD * 1.5);
  /* Жрец. Щит, Обновление, цепи Сковывания, знак Безмолвия и пузырь Контроля над разумом — пока действуют; звёздные осколки падают на цель, пока жрец читает. */
  STATE.wordshield = lasting('word-shield', 1.5); STATE.renew = lasting('renew', YARD, 'over', .7); STATE.shackle = lasting('shackle', .8 * YARD); STATE.silence = lasting('silence', YARD); STATE.mindcontrol = lasting('mind-control', YARD); STATE.starshards = lasting('star-shards', YARD);
  /* Колодец Света — предмет на земле справа от жреца (в Classic его призывает заклинание 724), а не знак на самом жреце. */
  STATE.lightwell = (id, life) => { const a = ART.lightwell; if (a) act(life, (g, k, c) => { const u = unit(id); cycle(g, 'lightwell', c, u.x + u.r * 1.55, u.y + u.r * 1.05, u.r * 1.5 / a.yard); }, { out: ending('lightwell'), layer: 'over', sheet: true }); };
  /* Друид: корни, сон, рой, огоньки, кора и ярость зверя — пока действуют; Спокойствие идёт дождём вокруг друида весь канал. */
  STATE.roots = lasting('roots', YARD); STATE.sleep = lasting('sleep', YARD); STATE.swarm = lasting('swarm', YARD); STATE.faerie = lasting('faerie-fire', YARD); STATE.bark = lasting('barkskin', YARD); STATE.tigerfury = lasting('tiger-fury', YARD); STATE.charged = lasting('charge-hold', YARD); STATE.tranquility = lasting('tranquility', YARD);
  /* Охотник: стрела метки над целью, звёзды Шокирующего и Дизориентирующего выстрелов, кольцо Сдерживания, панцирь черепахи — пока действуют. */
  STATE.huntersmark = (id, life) => { const a = ART['mark-arrow']; if (a) act(life, (g, k, c) => { const u = unit(id); cycle(g, 'mark-arrow', c, u.x, u.y - u.r * .55, u.r * .6 * YARD / a.yard); }, { layer: 'over', sheet: true }); };
  STATE.dazed = lasting('dazed', 1.5 * YARD); STATE.scattered = lasting('scattered', 1.5 * YARD); STATE.deter = lasting('deterring', YARD); STATE.shell = lasting('shell-shield', YARD, 'over', .8);
  /* Разбойник: кольцо Выброса адреналина и холодный свет Хладнокровия — пока действуют. */
  STATE.adrenaline = lasting('adrenaline', YARD); STATE.coldblood = (id, life) => hands(id, 'frost-throw', life, true);
  /* Воин: огонь в руках ярости и Жажды смерти, Безрассудство, клинки Возмездия — пока действуют. */
  STATE.rage = (id, life) => hands(id, 'rage-hands', life, true); STATE.deathwish = (id, life) => hands(id, 'deathwish-hands', life, true); STATE.reckless = lasting('reckless', YARD); STATE.retaliation = lasting('retaliation', YARD);
  STATE.stun = lasting('stun', 1.5 * YARD); /* вихрь оглушения: один на всех, как в Classic; над головой у нас полоски, поэтому он на верхнем крае фигурки */
  STATE.hellfire = (id, life) => { const a = ART.hellfire; if (a) act(life, (g, k, c) => { const u = unit(id); cycle(g, 'hellfire', c, u.x, ground(u), 130 / 6 / a.yard, clamp(c.t * 3)); }, { layer: 'under', sheet: true }); }; /* весь канал, круг без шва */
  STATE.arcpower = lasting('arcane-power', YARD, 'under');
  STATE.evocation = (id, life) => { lasting('evocation', YARD)(id, life); hands(id, 'storm-hands', life, true); };
  /* Огненный столб: столб перед фигурками, пылающая земля под ними. Место — среди тех, кого бьёт. */
  STATE.flames = (id, life, t) => {
    const a = ART.flamestrike; if (!t || !a) return; const m = middle(t), y = m.y + unit(t[0]).r * .8, R = Math.max(70, ...t.map(unit).map(b => Math.abs(b.x - m.x) + b.r * .6)), head = a.loop[0] / a.fps;
    for (const top of [true, false]) act(life, (g, k, c) => { if (c.t < head === top) cycle(g, 'flamestrike', top ? { t: c.t, life: 99 } : c, m.x, y, R / 6 / a.yard); }, { layer: top ? 'over' : 'under', sheet: !top, out: top ? undefined : ending('flamestrike') });
  };
  /* Снаряд: в листе он летит вверх, здесь повёрнут к цели. Хвост не длиннее того, что снаряд пролетел. */
  const THING = /^(dynamite|wrench|spikes|small-shot|boulder)$/; /* вещи в клиенте с ладонь: на нашем поле вдвое крупнее, иначе их не видно */
  function bolt(from, to, name, dur) { const big = THING.test(name) ? 2 : 1;
    const a = ART[name]; if (!a) return; picture(name); const A = unit(from), x0 = A.x, y0 = A.y;
    act(dur, (g, k, c) => {
      const p = picture(name), B = unit(to), dx = B.x - x0, dy = B.y - y0, z = A.r * YARD / a.yard * big, h = Math.min(a.h, a.y + Math.hypot(dx, dy) * k / z); if (!p || h < 1) return;
      const q = c.t * a.fps, i = Math.floor(q) % a.n, one = (n, v) => { const [l, t, w, bh, sx, sy] = a.box[n], f = Math.min(bh, h - t); if (w && f > 0 && v > 0) { g.globalAlpha = v; g.drawImage(p, sx, sy, w, f, (l - a.x) * z, (t - a.y) * z, w * z, f * z); } };
      g.save(); g.translate(x0 + dx * k, y0 + dy * k); g.rotate(Math.atan2(dy, dx) + Math.PI / 2); add(g); one(i, 1 - q % 1); one((i + 1) % a.n, q % 1); g.restore();
    });
  }
  /* Волна от мага до самого дальнего врага: yards — её радиус в клиенте. Кольца по земле идут под фигурками. */
  function surge(from, t, name, yards, layer) {
    const a = ART[name]; if (!a) return; const u = unit(from), y = layer === 'over' ? u.y : ground(u), R = Math.max(120, ...t.map(unit).map(b => Math.hypot(b.x - u.x, (b.y - y) / .8)));
    act(a.n / a.fps, (g, k, c) => frame(g, name, c.t * a.fps, u.x, y, R / yards / a.yard, 1), { layer });
  }
  function sweep(from, t, name, yards) { /* в листе летит вниз */
    const a = ART[name]; if (!a) return; const u = unit(from), m = middle(t), R = Math.max(120, Math.hypot(m.x - u.x, m.y - u.y)), q = Math.atan2(m.y - u.y, m.x - u.x) - Math.PI / 2;
    act(a.n / a.fps, (g, k, c) => { g.save(); g.translate(u.x, u.y); g.rotate(q); frame(g, name, c.t * a.fps, 0, 0, R / yards / a.yard, 1); g.restore(); });
  }
  /* Похищение жизни, души, маны и Канал здоровья: лента клиента (SpellChainEffects: полярда в ширину, повтор раз в 5,6 ярда, бежит к тому, кто пьёт) и вспышки у руки чернокнижника и на цели. */
  function drain(from, to, band, glow, life, back, key) {
    const a = ART[band]; if (!a || !ART[glow]) return; const n = acts.length; for (const id of [from, to]) act(life, (g, k, c) => { const u = unit(id); cycle(g, glow, c, u.x, u.y, unit(from).r * YARD / ART[glow].yard); }, { out: ending(glow) });
    act(life, (g, k, c) => {
      const p = picture(band), A = unit(from), B = unit(to), d = Math.hypot(B.x - A.x, B.y - A.y), yd = A.r * YARD, w = yd * .6, step = yd * 5.56, v = Math.min(1, c.t * 6, (c.life - c.t) * 5); if (!p || v <= 0) return;
      g.save(); g.translate(A.x, A.y); g.rotate(Math.atan2(B.y - A.y, B.x - A.x)); add(g); g.globalAlpha = v; let x = back ? -(c.t % 1) * step : (c.t % 1 - 1) * step;
      for (; x < d; x += step) { const l = Math.max(0, x), r = Math.min(d, x + step); if (r > l) g.drawImage(p, (l - x) / step * a.w, 0, (r - l) / step * a.w, a.h, l, -w / 2, r - l, w); } g.restore();
    }); acts.slice(n).forEach(q => { q.key = key; });
  }
  /* Освящённая земля лежит там, где паладин её освятил, под фигурками. Только свет на полу, без дыма клиента (владелец 2027-01-02); круг накрывает тех, кого бьёт. */
  STATE.ground = (id, life, t) => {
    if (!t || !ART.consecration) return; const u = unit(id), x = u.x, y = u.y + u.r * .95 - 10, R = Math.max(110, ...t.map(unit).map(b => Math.abs(b.x - x) + b.r * .9));
    act(life, (g, k, c) => cycle(g, 'consecration', c, x, y, R / 6 / ART.consecration.yard), { layer: 'under', sheet: true, out: ending('consecration') });
  };
  function flight(from, to, name, dur) { if (ART[name]) act(dur, (g, k, c) => { const A = unit(from), B = unit(to); cycle(g, name, { t: c.t, life: 9 }, lerp(A.x, B.x, k), lerp(A.y, B.y, k), A.r * YARD / ART[name].yard); }); }
  /* Свет в руках, пока читается заклинание: рук у фигурки нет, он по её бокам. */
  const hands = (id, name, sec, free) => { if (ART[name]) act(sec, (g, k, c) => { const u = unit(id); for (const q of [-1, 1]) cycle(g, name, c, u.x + q * u.r * .98, u.y + u.r * .3, u.r * YARD / ART[name].yard); }, free ? {} : { cast: id }); }; /* free — не гаснет с концом каста */
  const palms = (id, name) => { const a = ART[name]; if (a) act(a.n / a.fps, (g, k, c) => { const u = unit(id); for (const q of [-1, 1]) frame(g, name, c.t * a.fps, u.x + q * u.r * .98, u.y + u.r * .3, u.r * YARD / a.yard, 1); }); };
  fx.warm = skills => { if (pictures) skills.forEach(k => { const s = SKILL_FX[k]; if (!s) return; if (s.art) s.art.forEach(n => picture(n, true)); if (s.state && s.state.some(q => q[0] === 'fear')) ['fear', 'fear-mind', 'fear-hit'].forEach(n => picture(n, true)); }); }; /* до первого удара: картинки приходят, пока бойцы стоят */

  /* ---------- вызовы ---------- */
  fx.cast = function (id, skill, sec) { const s = SKILL_FX[skill] || {}, pal = s.cast; if (s.hands) { fx.stopCast(id); hands(id, s.hands, sec); if (s.circle && ART[s.circle]) act(sec, (g, k, c) => { const u = unit(id); cycle(g, s.circle, c, u.x, spotY(u, s.circle), u.r * YARD / ART[s.circle].yard, FRONT); }, { cast: id }); } if (!pal) return; const c = PAL[pal]; let acc = 0; /* сияние у рук, как precast в WoW */
    fx.stopCast(id); act(sec, (g, k, a) => { const u = unit(id), v = Math.min(1, a.t * 5), grow = .6 + .6 * k; add(g); img(g, glowT(c[2]), u.x, u.y + u.r * .3, u.r * 3.3, u.r * 2.8, 0, .32 * v * grow); for (const q of [-1, 1]) { const x = u.x + q * u.r * .98, y = u.y + u.r * .3 + Math.sin(a.t * 6 + q) * 2.5, s = u.r * (1.05 + .1 * Math.sin(a.t * 21 + q)) * grow; if (pal === 'shadow') { over(g); img(g, puffT('#14021f', 1), x, y, s * 1.3, s * 1.3, a.t * 5 * q, v * .9); add(g); } img(g, glowT(c[2]), x, y, s * 1.7, s * 1.7, 0, v); img(g, puffT(c[1], 1), x, y, s, s, a.t * 7 * q, v); img(g, glowT(c[0]), x, y, s * .55, s * .55, 0, v); } },
    { cast: id, step(a, dt) { acc += dt * 34 * fx.density; const u = unit(id); while (acc >= 1) { acc--; const q = Math.random() < .5 ? -1 : 1, ang = rnd(0, TAU), d = rnd(16, 34), l = .35, hx = u.x + q * u.r * .98, hy = u.y + u.r * .3; if (pal === 'fire') flame(hx + rnd(-4, 4), hy, rnd(9, 16), rnd(-8, 8), rnd(-60, -30)); else part({ x: hx + Math.cos(ang) * d, y: hy + Math.sin(ang) * d, vx: -Math.cos(ang) * d / l, vy: -Math.sin(ang) * d / l, tex: pal === 'nature' && Math.random() < .3 ? leafT : sparkT(c[1]), s0: rnd(4, 8), s1: 2, life: l }); } } }); };
  fx.stopCast = id => { acts = acts.filter(a => a.cast !== id); };
  fx.tick = function (id, pal) { if (pal === 'none') return; const u = unit(id); if (pal === 'fire') for (let i = count(5); i > 0; i--) flame(u.x + rnd(-14, 14), u.y + rnd(0, 14), rnd(12, 20), rnd(-14, 14), rnd(-70, -30)); else burst(u.x, u.y, pal, 7, 80, { grav: pal === 'holy' || pal === 'nature' ? -60 : 40 }); };
  /* Рисунок состояния на бойце. Второй такой же продлевает первый, а не ложится поверх. */
  fx.state = (id, kind, life, pal) => { const key = 'state:' + kind + ':' + id, n = acts.length; if (!STATE[kind]) return; if (acts.some(a => a.key === key)) { fx.extend(key, life); return; } STATE[kind](id, life, pal); acts.slice(n).forEach(a => { a.key = key; }); };
  /* Бойцы, которые не могут действовать или идти, и баблы: [[id, рисунок, цвет, бледнее]] — рисунок горит, пока бойца держат, и гаснет вместе с эффектом. Звать не реже чем раз в sec секунд боя. */
  function leave(a) { a.held = false; if (a.out) { a.key = null; a.left = a.t; a.life = a.t + a.out; } else a.life = Math.min(a.life, a.t + .25); }
  fx.held = function (list, sec) {
    const on = {}, was = fx.soft; list.forEach(q => { const key = 'state:' + q[1] + ':' + q[0]; on[key] = true; fx.soft = !!q[3]; fx.state(q[0], q[1], sec, q[2]); acts.forEach(a => { if (a.key === key) a.held = true; }); }); fx.soft = was;
    acts.forEach(a => { if (a.held && !on[a.key]) leave(a); });
  };
  fx.signs = id => acts.filter(a => a.key && a.key.indexOf('state:') === 0 && a.key.split(':')[2] === id).length; /* сколько знаков состояния горит на бойце */
  /* Сцена удара (weapon-blows.js): s.lead секунд до попадания. До попадания рисунок идёт за целью, дальше стоит там, где её застал, как и прочие метки. */
  fx.play = (s, id) => { let u = unit(id); act(s.life, (g, k, a) => { const t = a.t - s.lead; if (t < 0 && !s.still) u = unit(id); s.draw(g, t, u); }, { layer: s.layer }); };
  const recipe = id => SKILL_FX[id], aimed = {}, picked = {}; /* picked — в кого летит залп, который бьёт немногих */
  fx.land = function (id, from, tgt, o) {
    o = o || {}; const s = recipe(id), c = (o.crit ? 1.4 : 1) * (o.pow || (s.shots ? .7 : s.beam ? .5 : s.rain ? .45 : 1)), u = unit(tgt); if (!s || !u) return;
    if (o.drawn) { if (o.crit) shake(.28); return; } /* удар уже рисует его сцена (play) */
    if (s.hit) HIT[s.hit](u, c); if (s.mark && !(s.few && s.bolt && picked[from + id] && !picked[from + id].includes(tgt)) && !(s.few && !s.bolt && (acts.filter(a => a.few === id && a.t < .9).length >= s.few || o.many > s.few && acts.some(a => a.few === id && a.on === tgt && a.t < 1.3)))) { const n = acts.length; s.mark(u, c, from); if (s.few) acts.slice(n).forEach(a => { a.few = id; a.on = tgt; }); } /* few — столько целей вспыхивает за один раз: иначе каждую секунду закрыт весь ряд врагов; в следующий раз — другие */ if (s.state) s.state.forEach(q => fx.state(tgt, q[0], q[1], q[2])); if (o.crit) shake(.28);
  };
  fx.travel = id => { const s = recipe(id); return !s ? 0 : s.missile ? s.dur || .42 : s.delay || 0; };
  fx.launch = function (id, from, tgts) {
    const s = recipe(id); if (!s) return 0; fx.stopCast(from); if (s.self && (tgts.length || s.self.length < 3)) s.self(unit(from), from, tgts); /* рисунок к целям без целей не нужен */ fx.n = (fx.n || 0) + 1;
    if (s.few && s.bolt && tgts.length > s.few) { const i = aimed[from] = ((aimed[from] || 0) + s.few) % tgts.length; tgts = tgts.concat(tgts).slice(i, i + s.few); } /* Град стрел: за раз летит в двоих, в следующий — в других (владелец 2027-01-02) */ if (s.few && s.bolt) picked[from + id] = tgts;
    if (s.missile) tgts.forEach(t => { const art = s.bolt && ART[s.bolt]; if (t !== from && art) bolt(from, t, s.bolt, s.dur || .42); if (t !== from && (!art || s.missile === 'arrow')) /* стрела наша, её след — клиента */ missile(from, t, s.missile, { size: s.size, dur: s.dur, arc: s.shots ? (fx.n % 2 ? 1 : -1) * .16 : tgts.length > 1 ? 0 : s.arc || 0, pal: s.pal }); });
    return fx.travel(id);
  };
  fx.channel = function (id, from, tgts, sec) {
    const s = recipe(id), key = 'chan:' + from + ':' + id, on = acts.filter(a => a.key === key); if (!s) return;
    if (on.length) { fx.extend(key, sec); return; }
    fx.stopCast(from); if (s.swirl) { const n = acts.length; STATE[s.swirl](from, sec); acts.slice(n).forEach(a => { a.key = key; }); } else if (s.falls && ART[s.art[s.art.length - 1]]) tgts.forEach(t => { const n = acts.length; STATE[s.falls](t, sec); acts.slice(n).forEach(a => { a.key = key; }); }); else if (s.band && ART[s.band]) tgts.forEach(t => drain(from, t, s.band, s.glow, sec, s.back, key)); else if (s.beam) tgts.forEach(t => beam(from, t, s.beam, sec, s.back, key)); else if (s.rain && tgts.length) rain(s.rain, tgts, sec, key);
  };
  fx.extend = (key, sec) => { acts.forEach(a => { if (a.key === key) a.life = Math.max(a.life, a.t + sec); }); };
  const fade = key => acts.forEach(a => { if (a.key && a.key.indexOf(key) === 0) a.life = Math.min(a.life, a.t + .3); });
  fx.stopChannel = from => fade('chan:' + from + ':');
  fx.release = function (id, from, tgts, o) {
    o = o || {}; const s = recipe(id), hit = (t, i) => { fx.land(id, from, t, o); if (o.onHit) o.onHit(t, i); };
    if (s.beam || s.rain) { const life = o.sec || 1.9; fx.channel(id, from, tgts, life); for (let i = 1; i <= 3; i++) after(life * i / 3 - .11, () => tgts.forEach(t => hit(t, i))); return; }
    for (let j = 0; j < (s.shots || 1); j++) after(j * .2, () => { const t = fx.launch(id, from, tgts); after(t, () => tgts.forEach(hit)); });
  };
  fx.step = function (dt) {
    timers.forEach(t => { t.t -= dt; }); const due = timers.filter(t => t.t <= 0); timers = timers.filter(t => t.t > 0); due.forEach(t => as(t, t.fn));
    acts.slice().forEach(a => { a.t += dt; if (a.step && a.t < a.life) as(a, () => a.step(a, dt)); }); const dead = acts.filter(a => a.t >= a.life); acts = acts.filter(a => a.t < a.life); dead.forEach(a => { if (a.end) as(a, a.end); });
    const done = []; parts.forEach(p => { p.t += dt; const d = Math.pow(p.drag, dt * 60); p.vx *= d; p.vy = p.vy * d + p.grav * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt; if (p.trail && Math.random() < .7) as(p, () => flame(p.x, p.y, 15, 0, 0)); if (p.t >= p.life && p.end) done.push(p); }); parts = parts.filter(p => p.t < p.life); done.forEach(p => as(p, p.end));
    fx.shake = Math.max(0, fx.shake - dt);
  };
  function drawPart(g, p) { const k = p.t / p.life, s = p.s1 === undefined ? p.s0 : lerp(p.s0, p.s1, k), T = p.tex3 ? (k < .3 ? p.tex : k < .65 ? p.tex2 : p.tex3) : p.tex, rot = p.face ? Math.atan2(p.vy, p.vx) + (p.turn || 0) : p.rot; img(g, T, p.x, p.y, s * (p.sx || 1), s * (p.sy || 1), rot, p.a * Math.min(1, (1 - k) * 2)); }
  function drawAll(g, layer, soft) {
    g.save(); acts.forEach(a => { if (a.layer === layer && a.soft === soft) a.draw(g, a.t / a.life, a); });
    if (layer === 'over') for (const pass of [false, true]) { if (pass) add(g); else over(g); parts.forEach(p => { if (p.add === pass && p.soft === soft) drawPart(g, p); }); }
    g.restore(); g.globalAlpha = 1; over(g);
  }
  /* Холст пуст: сначала бледные рисунки, весь холст гаснет до SOFT, поверх — свои в полную силу. Гасит destination-out: destination-in с той же
     долей даёт ту же картинку, но браузер складывает для него отдельный слой размером с холст, и это было самым дорогим в кадре большого боя. */
  fx.draw = function (g, layer) {
    if (acts.some(a => a.soft && a.layer === layer) || layer === 'over' && parts.some(p => p.soft)) {
      drawAll(g, layer, true); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'destination-out'; g.globalAlpha = 1 - SOFT; g.fillStyle = '#000'; g.fillRect(0, 0, g.canvas.width, g.canvas.height); g.restore();
    }
    drawAll(g, layer, false);
  };
  fx.slow = layer => acts.every(a => a.layer !== layer || a.sheet); /* на холсте одни листы клиента (20–30 кадров в секунду): его можно обновлять реже экрана */
  fx.any = layer => acts.some(a => a.layer === layer) || layer === 'over' && parts.length > 0; /* есть что рисовать на этом холсте */
  fx.clear = () => { parts = []; acts = []; timers = []; fx.shake = 0; fx.soft = false; };
  fx.load = () => parts.length + acts.length + timers.length;

  /* ---------- рецепты умений ----------
     cast — цвет рук во время каста; missile / beam / rain — путь к цели (dur — секунды полёта, delay — секунды до попадания без снаряда);
     hit — попадание; mark — рисунок на цели; state — что остаётся на цели; self — рисунок у героя; melee — удар вблизи (выпад портрета
     делает экран боя), stay — герой задерживается у врагов; me — на себя; area — по всем врагам; tone — цвет тиков. */
  const cut = (ang, k, pal, w, bend) => (u, c) => slash(u.x, u.y, u.r * k * c, ang, pal || 'phys', { w: u.r * (w || .26), bend });
  const wave = (pal, R, w) => u => ring(u.x, ground(u), 16, R, pal, .6, { flat: .42, w: w || 13 });
  /* волна по земле до самых дальних целей */
  function reach(u, tgts, pal, w) { const d = tgts.map(unit).map(b => [Math.abs(b.x - u.x), Math.abs(b.y - ground(u))]), F = d.some(q => q[1] > q[0] * .5) ? .8 : .42, R = Math.max(120, ...d.map(q => Math.hypot(q[0], q[1] / F))) * 1.25; ring(u.x, ground(u), 16, R, pal, .6, { flat: F, w }); after(.07, () => ring(u.x, ground(u), 16, R * .86, pal, .6, { flat: F, w: w * .45 })); }
  function dust(u, n) { for (let i = count(n); i > 0; i--) smoke(u.x + rnd(-18, 18), ground(u), 28, '#8a7350', rnd(-60, 60), rnd(-26, -4), .8); }
  function starFall(b) { act(.24, (g, k) => { add(g); const x = b.x + (1 - k) * 46, y = lerp(b.y - 300, b.y, k); img(g, starT('#ffffff'), x, y, 74, 74, k * 3, 1); img(g, glowT(PAL.moon[2]), x, y, 90, 90, 0, 1); }); }

  /* Общие рецепты: одинаковые по сути умения выглядят одинаково. */
  const strike = (ang, k, pal, hit, more) => Object.assign({ melee: 1, mark: cut(ang, k, pal), hit: hit || 'phys', tone: 'blood' }, more);
  const claw = (k, more) => Object.assign({ melee: 1, mark: (u, c) => claws(u.x, u.y, u.r * k * c, 1, 'blood'), hit: 'blood', tone: 'blood' }, more);
  const blast = (pal, more) => Object.assign({ cast: pal, hit: pal, tone: pal }, more);
  const boon = (pal, more) => Object.assign({ me: 1, ally: 1, cast: pal, tone: pal, mark: u => { flash(u.x, u.y, u.r * .7, pal, .35, .8); STATE.swirl(u.id, .8, pal); } }, more); /* усиление, благословение, доспех */
  const heal = (pal, h, more) => Object.assign({ ally: 1, me: 1, cast: pal, tone: pal, mark: (u, c) => { pillar(u.x, ground(u), u.r * 1.25 * c, h, pal, .55); flash(u.x, u.y, u.r * .8, pal, .35, .9); STATE.swirl(u.id, 1, pal); } }, more);
  const cleanse = pal => ({ ally: 1, me: 1, cast: pal, mark: u => { ring(u.x, u.y, u.r * .5, u.r * 1.6, pal, .4, { w: 5 }); burst(u.x, u.y, pal, 14, 120, { grav: -90 }); } });
  const shell = (pal, more) => Object.assign({ me: 1, ally: 1, cast: pal, state: [['bubble', 2.2, pal]], mark: u => flash(u.x, u.y, u.r * .9, pal, .35, 1) }, more);
  const shout = (pal, more) => Object.assign({ me: 1, self: u => { ring(u.x, u.y, u.r * .6, u.r * 3.4, pal, .5, { w: 9 }); after(.1, () => ring(u.x, u.y, u.r * .6, u.r * 2.8, pal, .5, { w: 5 })); } }, more);
  const rage = pal => ({ me: 1, mark: u => { flash(u.x, u.y, u.r, pal, .4); ring(u.x, u.y, u.r * .7, u.r * 1.8, pal, .4, { w: 6 }); burst(u.x, u.y, pal, 14, 130, { grav: -120 }); } });
  const conjure = pal => ({ me: 1, cast: pal, mark: u => { rune(u.x, ground(u), 46, pal, .8); flash(u.x, u.y, u.r * .8, pal, .4, 1.2); } });
  const summon = pal => ({ me: 1, cast: pal, self: u => { rune(u.x, ground(u), 74, pal, 1.3, { star: 1 }); pillar(u.x, ground(u), u.r * 1.4, 150, pal, .8); for (let i = count(8); i > 0; i--) smoke(u.x + rnd(-30, 30), ground(u), 34, '#2a0a4a', rnd(-20, 20), rnd(-50, -15), 1); } });
  const shape = () => ({ me: 1, cast: 'nature', mark: u => { for (let i = count(12); i > 0; i--) smoke(u.x + rnd(-16, 16), u.y + rnd(-16, 16), 36, '#5a4020', rnd(-50, 50), rnd(-40, 20), .8); burst(u.x, u.y, 'nature', 12, 170, { leaf: true }); ring(u.x, u.y, u.r * .5, u.r * 1.8, 'nature', .4, { w: 6 }); } });
  const arrow = (pal, more) => Object.assign({ missile: 'arrow', pal, size: 12, dur: .3, hit: pal, tone: pal }, more);
  const gate = (more) => Object.assign({ cast: 'shadow', state: [['fear', 1.6]] }, more);
  const mote = pal => ({ quiet: 1, missile: { phys: 'arrow', holy: 'arcane' }[pal] || pal, pal, size: 7, dur: .34, mark: u => { flash(u.x, u.y, u.r * .5, pal, .2); burst(u.x, u.y, pal, 6, 120); } }); /* выстрел жезла */
  const venom = () => ({ melee: 1, mark: cut(-.5, 2.4, 'poison'), hit: 'poison', tone: 'poison', state: [['venom', 2.2]] });
  const hush = pal => ({ cast: pal, mark: u => { ring(u.x, u.y, u.r * 1.8, u.r * .4, pal, .3, { w: 7 }); flash(u.x, u.y, u.r * .8, pal, .3, 1.2); } });
  const dash = () => ({ me: 1, self: u => dust(u, 12) });
  const parry = () => ({ me: 1, mark: u => { ring(u.x, u.y, u.r * 1.5, u.r * 1.05, 'phys', .35, { w: 5 }); flash(u.x, u.y, u.r * .7, 'phys', .25, 1.2); } });

  const SKILL_FX = fx.skills = {
    /* удары без умения: тихо */
    swing: { quiet: 1, melee: 1, mark: (u, c) => { slash(u.x, u.y, u.r * 1.7 * c, .8, 'phys', { w: u.r * .13, life: .22 }); burst(u.x, u.y, 'phys', 4, 150, { streak: true, grav: 260, size: .7 }); } },
    autoshot: { quiet: 1, missile: 'arrow', pal: 'phys', size: 9, dur: .3, mark: u => burst(u.x, u.y, 'phys', 5, 150, { streak: true, grav: 260, size: .7 }) },
    gunshot: { quiet: 1, missile: 'bullet', size: 9, dur: .14, self: (u, id, t) => { const b = t.length ? unit(t[0]) : u, a = Math.atan2(b.y - u.y, b.x - u.x); flash(u.x + Math.cos(a) * u.r * 1.15, u.y + Math.sin(a) * u.r * 1.15, 11, 'phys', .14, 1); }, mark: u => burst(u.x, u.y, 'phys', 5, 150, { streak: true, grav: 260, size: .7 }) },
    wand_arcane: mote('arcane'), wand_shadow: mote('shadow'), wand_holy: mote('holy'), wand_nature: mote('nature'), wand_fire: mote('fire'), wand_frost: mote('frost'),
    echo_heal: { mark: u => STATE.swirl(u.id, .6, 'nature') }, /* лечение попутно: вампиризм, вытягивание */
    /* паладин */

    
    /* владелец 2026-12-23: паладин подходит к врагам, освящает землю вокруг себя и отходит, круг остаётся */
    
    /* «Воскрешение» Утера на весь отряд (script-05/237): ultgather — свет стекается к павшему и ждёт; ultraise — столб света до неба, он встаёт */
    ultgather: { mark: u => { act(1.5, (g, k, a) => { const v = Math.min(1, a.t * 3, (a.life - a.t) * 8), s = .5 + .9 * k; add(g); img(g, glowT(PAL.holy[2]), u.x, ground(u), u.r * 4 * s, u.r * 1.7 * s, 0, .75 * v); img(g, glowT(PAL.holy[0]), u.x, u.y, u.r * 1.5 * s, u.r * 1.5 * s, 0, .5 * v * k); });
      emit(u.id, 1.35, 46, w => { const q = rnd(0, TAU), d = w.r * rnd(1.7, 3), l = rnd(.45, .7); part({ x: w.x + Math.cos(q) * d, y: w.y + Math.sin(q) * d * .8, vx: -Math.cos(q) * d / l, vy: -Math.sin(q) * d * .8 / l, tex: sparkT(PAL.holy[1]), s0: rnd(5, 10), s1: 3, life: l }); }); } },
    ultraise: { tone: 'holy', mark: u => { const y = ground(u); pillar(u.x, y, u.r * 1.9, 620, 'holy', 1.25); flash(u.x, u.y, u.r * 1.5, 'holy', .6, 1.6); ring(u.x, y, u.r * .4, u.r * 2.7, 'holy', .7, { flat: .42, w: 9 }); after(.18, () => ring(u.x, y, u.r * .3, u.r * 1.9, 'holy', .6, { flat: .42, w: 5 }));
      burst(u.x, u.y, 'holy', 22, 190, { grav: -90 }); emit(u.id, 1.1, 34, w => part({ x: w.x + rnd(-1, 1) * w.r, y: w.y + w.r * rnd(.2, 1), vx: rnd(-8, 8), vy: rnd(-150, -70), tex: sparkT(PAL.holy[1]), s0: rnd(5, 11), life: rnd(.6, 1) })); STATE.swirl(u.id, 1.3, 'holy'); shake(.35); } },
    ulthunt: summon('nature'), ultstorm: { cast: 'frost', rain: 'ice', state: [['frozen', 1.2]], tone: 'frost' }, ultstars: { cast: 'moon', rain: 'star', tone: 'moon', mark: u => { starFall(u); fx.tick(u.id, 'moon'); } }, ultavatar: { me: 1, self: u => dust(u, 18), mark: u => { const y = ground(u); pillar(u.x, y, u.r * 1.9, 320, 'holy', .9); flash(u.x, u.y, u.r * 1.4, 'holy', .5, 1.6); ring(u.x, y, u.r * .5, u.r * 3.2, 'holy', .6, { flat: .42, w: 12 }); after(.1, () => ring(u.x, y, u.r * .5, u.r * 2.4, 'phys', .55, { flat: .42, w: 7 })); burst(u.x, u.y, 'holy', 24, 240, { grav: -110 }); shake(.3); } }, /* растёт и бронзовеет (styles.css .grown), как «Аватара» Warcraft III */
    ultshade: { melee: 1, state: [['vanish', 1]], mark: (u, c) => { cut(.8, 3.6, 'blood', .4, .1)(u, c); after(.05, () => cut(2.35, 3.6, 'shadow', .36, .1)(u, c)); shake(.25); }, hit: 'blood' }, ultgrove: summon('nature'), ultinfernal: blast('fire', { cast: 'shadow', area: 1, mark: u => { pillar(u.x, ground(u), u.r * 1.8, 260, 'fire', .7); rune(u.x, ground(u), 60, 'fire', 1.2); } }), 
    
    
    /* охотник — рисунки клиента (ниже); обычный выстрел и Притвориться мёртвым — наши: своего рисунка в клиенте у них нет */
    feign: dash(),
    /* разбойник — рисунки клиента (ниже); у незаметности, Подготовки и Умысла своего рисунка в клиенте нет */
    stealth: { me: 1, state: [['vanish', 1]] }, preparation: rage('phys'), premeditation: rage('shadow'),
    /* чернокнижник */
    prowl: { me: 1, state: [['vanish', 1]] }, /* друид: остальное — рисунки клиента ниже */
    /* питомцы и расы */
    phowl: shout('blood'), pprowl: { me: 1, state: [['vanish', 1]] }, 
    r_emfh: rage('holy'), r_stoneform: shell('phys'), r_escape: dash(), r_meld: { me: 1, state: [['vanish', 1]] }
  };
  [['holy', 'pwf divinespirit'], 
    ['nature', 'motw thorns']].forEach(g => g[1].split(' ').forEach(id => { SKILL_FX[id] = boon(g[0]); }));
  /* Паладин — рисунки клиента и их время (владелец 2027-01-02: «все как в классик, включая тайминги»). self — у паладина, mark — на цели; у Вспышки Света в клиенте
     есть только свет в руках. Ауру держит картинка под фигуркой (auraLook, script-06/150), баблы, Покаяние и освящённую землю — held. */
  const SELF = { me: 1 }, ALLY = { me: 1, ally: 1 }, LOW = 'hands', HIGH = 'hands-high', FLY = .36, each = n => (id, by) => n.forEach(q => original(id, q, by));
  const client = (ids, base, o) => ids.split(' ').forEach(id => { /* o: hands — руки во время каста, palms — руки в миг броска; self, mark — рисунки у себя и на цели; fly — что летит; bolt — снаряд, повёрнутый к цели; more — что ещё загрузить */
    const self = o.self || [], mark = o.mark || [], s = SKILL_FX[id] = Object.assign({ tone: 'holy', hands: o.hands, art: self.concat(mark, o.hands || [], o.palms || [], o.fly || [], o.bolt || [], o.more || []) }, o.bolt ? { bolt: o.bolt } : {}, base);
    if (self.length || o.fly || o.palms || o.go) s.self = (u, from, t) => { each(self)(from); if (o.palms) ART[o.palms] && ART[o.palms].loop ? hands(from, o.palms, .6, true) : palms(from, o.palms); if (o.go && t.length) o.go(from, t); if (o.fly) t.forEach(q => flight(from, q, o.fly, FLY)); }; if (o.fly) s.delay = FLY;
    if (mark.length) s.mark = (u, c, from) => each(mark)(u.id, from);
  });
  const mage = (ids, base, o) => client(ids, Object.assign({ tone: 'none' }, base), o); /* тиков мага в клиенте не видно: горит и мёрзнет сама цель */
  client('righteous crusader seal sealcrusader sealjustice seallight sealwisdom', SELF, { mark: ['seal'] });
  Object.entries({ bmight: 'might', bwisdom: 'wisdom', bkings: 'wisdom', bsalv: 'salvation', blight: 'salvation', bfreedom: 'fury', bsacrifice: 'fury', bsanct: 'fury', bprot: 'protection' }).forEach(q => client(q[0], ALLY, { mark: ['bless-' + q[1]], more: q[0] === 'bprot' ? ['shield-protection'] : [] }));
  client('devotion retaura concaura sanctaura shadowaura frostaura fireaura', SELF, {}); client('divshield divprot', SELF, { more: ['shield-divine'] }); client('holyshield', SELF, { mark: ['holy-sparks', 'holy-wrath'] });
  client('rf', SELF, { mark: ['fury'] }); client('divinefavor', SELF, { mark: ['favor'] });
  client('judgement pjudgement', {}, { mark: ['judgement'] }); client('exorcism', {}, { hands: LOW, mark: ['exorcism'] });
  client('hoj', { state: [['stun', 1.6]] }, { self: ['justice-cast'], mark: ['justice'] }); client('hammer', {}, { fly: 'wrath', mark: ['wrath-sparks', 'wrath-hit'] });
  client('holywrath', { area: 1 }, { hands: HIGH, self: ['holy-wrath-cast'], fly: 'holy-wrath-flight', mark: ['holy-sparks', 'holy-wrath'] });
  client('turnundead', { state: [['fear', 1.6]] }, { hands: LOW, self: ['turn-cast'], mark: ['turn'] }); client('repentance', { state: [['repentance', 1.6]] }, { mark: ['judgement'], more: ['repentance'] });
  client('holylight', ALLY, { hands: LOW, mark: ['holy-light'] }); client('flash', ALLY, { hands: LOW }); client('layhands', ALLY, { hands: LOW, mark: ['lay-hands'] });
  client('purify', ALLY, { hands: LOW, mark: ['purify'] }); client('cleanse', ALLY, { hands: LOW, mark: ['cleanse'] });
  client('hshock', { either: 1 }, { hands: LOW, more: ['shock', 'shock-heal'] }); SKILL_FX.hshock.mark = (u, c, from) => original(u.id, from && from.charAt(0) === u.id.charAt(0) ? 'shock-heal' : 'shock', from); /* друг или враг — по номеру бойца: h…, e… */
  client('consecrate pconsecrate', { melee: 1, stay: 1, area: 1, tone: 'none' }, { more: ['consecration'] });
  SKILL_FX.consecrate.self = SKILL_FX.pconsecrate.self = (u, id, t) => { acts.forEach(a => { if (a.key === 'state:ground:' + id) leave(a); }); fx.state(id, 'ground', 1.6, t); };
  /* Маг — рисунки клиента (владелец 2027-01-02: «все, что можно, сделать оригиналом»). missile — имя для прицела и звука, рисует bolt. */
  const LIT = ['burning'], DUSK = { hands: 'shadow-hands', palms: 'shadow-hands' }, FIRE = { hands: 'fire-hands', palms: 'fire-throw' }, FROST = { hands: 'frost-hands', palms: 'frost-hands' }, ICY = { hands: 'frost-hands', palms: 'frost-throw' }, ARCANE = { hands: 'arcane-hands', palms: 'arcane-throw' }, and = Object.assign;
  mage('fireball', { missile: 'fire' }, and({}, FIRE, { bolt: 'fireball', mark: ['fire-hit'], more: LIT })); mage('pyroblast', { missile: 'fire', dur: .45 }, and({}, FIRE, { bolt: 'pyroblast', mark: ['fire-hit'], more: LIT }));
  mage('scorch', {}, and({}, FIRE, { mark: ['scorch'], more: LIT })); mage('fireblast', {}, { palms: 'fire-throw', mark: ['fireblast'], more: LIT }); mage('combustion fireward', SELF, { palms: 'fire-throw', mark: ['fire-ward'] });
  mage('flamestrike', { area: 1 }, and({}, FIRE, { more: ['flamestrike', 'burning'], go: (from, t) => { acts.forEach(a => { if (a.key === 'state:flames:' + from) leave(a); }); fx.state(from, 'flames', 2.4, t); } }));
  mage('blastwave', { area: 1, delay: .3 }, { palms: 'fire-hands', more: ['blastwave'], go: (from, t) => surge(from, t, 'blastwave', 10, 'under') });
  mage('frostbolt', { missile: 'frost', dur: .4, state: [['chill', 1.8]] }, and({}, FROST, { bolt: 'frostbolt', mark: ['frost-hit'], more: ['chill'] }));
  mage('frostnova', { area: 1, delay: .3, state: [['frozen', 2]] }, { more: ['frostnova', 'frozen'], go: (from, t) => surge(from, t, 'frostnova', 10, 'under') });
  mage('cone', { area: 1, delay: .3, state: [['chill', 1.4]] }, { palms: 'frost-hands', mark: ['frost-hit'], more: ['cone', 'chill'], go: (from, t) => sweep(from, t, 'cone', 9) });
  mage('blizzard', { rain: 'ice', state: [['chill', .7]] }, { hands: 'frost-throw', more: ['blizzard', 'chill'] });
  mage('frostarmor', SELF, and({}, FROST, { mark: ['frost-armor'] })); mage('icearmor', SELF, and({}, FROST, { mark: ['ice-armor'] })); mage('frostward', SELF, and({}, ICY, { mark: ['frost-ward'] })); mage('coldsnap', SELF, { palms: 'frost-hands', mark: ['frost-ward'] });
  mage('icebarrier', SELF, { palms: 'frost-hands', more: ['ice-barrier'] }); mage('iceblock', SELF, { palms: 'frost-hands', more: ['ice-block'] });
  mage('missiles', { missile: 'arcane', shots: 5, dur: .4 }, { palms: 'arcane-hands', bolt: 'arcane-missile', mark: ['arcane-hit'] });
  mage('arcexplosion', { area: 1, delay: .25 }, { palms: 'arcane-throw', mark: ['arcane-explosion-hit'], more: ['arcane-explosion'], go: (from, t) => surge(from, t, 'arcane-explosion', 6, 'over') });
  mage('polymorph', {}, and({}, ARCANE, { mark: ['polymorph'] })); mage('counterspell', {}, { palms: 'arcane-throw', mark: ['counterspell'] }); mage('blink', SELF, { palms: 'arcane-throw', mark: ['blink'] });
  mage('arcint', ALLY, { palms: 'arcane-throw', mark: ['intellect'] }); mage('dampenmagic', ALLY, { palms: 'arcane-throw', mark: ['dampen-magic'] }); mage('amplifymagic', ALLY, { palms: 'arcane-throw', mark: ['amplify-magic'] });
  mage('removecurse', ALLY, { palms: 'arcane-throw', mark: ['remove-curse'] }); mage('detectmagic', {}, { palms: LOW, mark: ['detect-magic'] }); mage('slowfall', ALLY, { palms: LOW, mark: ['slow-fall'] });
  mage('magearmor', SELF, and({}, ARCANE, { mark: ['mage-armor'] })); mage('manashield', SELF, { palms: 'arcane-throw', more: ['mana-shield'] }); mage('arcpower', SELF, { palms: 'storm-hands', more: ['arcane-power'] }); mage('pom', SELF, { mark: ['presence-of-mind'] });
  mage('evocation', { me: 1, chan: 1, swirl: 'evocation' }, { more: ['evocation', 'storm-hands'] }); mage('manaagate manajade manacitrine manaruby conjurewater conjurefood', SELF, { hands: 'conjure', palms: 'conjure' });
  /* Чернокнижник и его демоны — рисунки клиента; у многих одна и та же модель, так в Classic. */
  const warlock = mage, TERROR = { state: [['fear', 1.6]] };
  warlock('shadowbolt', { missile: 'shadow' }, and({}, DUSK, { bolt: 'shadowbolt', mark: ['shadow-hit'] })); warlock('deathcoil', { missile: 'shadow', state: [['fear', 1.5]] }, and({}, DUSK, { bolt: 'shadowbolt', mark: ['shadow-hit'], more: ['fear', 'fear-mind'] }));
  warlock('shadowburn', {}, and({}, DUSK, { mark: ['shadowburn'] })); warlock('soulfire', { missile: 'fire', dur: .45 }, and({}, FIRE, { bolt: 'pyroblast', mark: ['fire-hit'] })); warlock('searing', {}, and({}, FIRE, { mark: ['scorch'] }));
  warlock('conflag', {}, { palms: 'fire-throw', mark: ['conflagrate'] }); warlock('immolate', {}, and({}, FIRE, { mark: ['immolate'], more: LIT }));
  warlock('corruption siphon', {}, and({}, DUSK, { mark: ['corruption-hit'], more: ['corruption'] }));
  Object.entries({ agony: 'agony', weakness: 'weakness', cshadow: 'weakness', elements: 'elements', creckless: 'recklessness', exhaustion: 'exhaustion', doom: 'doom' }).forEach(q => warlock(q[0], {}, and({}, DUSK, { mark: ['curse-' + q[1]] })));
  Object.entries({ drainlife: ['life', 'fel'], drainsoul: ['soul', 'shadow'], drainmana: ['mana', 'frost'] }).forEach(([id, q]) => warlock(id, { beam: q[1], back: 1, band: 'beam-' + q[0], glow: 'drain-' + q[0] }, { more: ['beam-' + q[0], 'drain-' + q[0]] }));
  warlock('healthfunnel', { beam: 'fel', ally: 1, band: 'beam-life', glow: 'drain-life' }, { more: ['beam-life', 'drain-life'] });
  warlock('rainfire', { rain: 'fire', state: [['burning', .9]] }, { hands: 'fire-hands', more: ['rain-of-fire', 'burning'] }); warlock('hellfire', { area: 1, chan: 1, swirl: 'hellfire' }, { palms: 'fire-hands', mark: ['hellfire-hit'], more: ['hellfire'] });
  warlock('fear', TERROR, and({}, DUSK, { mark: ['fear-hit'], more: ['fear', 'fear-mind'] })); warlock('howl', { area: 1, delay: .2, state: [['fear', 1.7]] }, { hands: 'shadow-hands', more: ['howl', 'fear', 'fear-mind'], go: (from, t) => surge(from, t, 'howl', 1.7, 'under') });
  warlock('banish', { state: [['banish', 2.4]] }, and({}, DUSK, { more: ['banish'] })); warlock('sacrifice', { me: 1, ally: 1, state: [['banish', 2.4]] }, and({}, DUSK, { more: ['banish'] }));
  warlock('lifetap', SELF, and({}, DUSK, { mark: ['life-tap'] })); warlock('darkpact', SELF, and({}, FIRE, { mark: ['dark-pact', 'dark-pact-head'] })); warlock('amplify feldom', SELF, { mark: ['presence-of-mind'] });
  warlock('soullink', ALLY, and({}, ARCANE, { mark: ['amplify-magic'] })); warlock('shadowward', SELF, and({}, DUSK, { mark: ['shadow-ward'] })); warlock('demonskin demonarmor', SELF, and({}, DUSK, { mark: ['demon-skin'] }));
  warlock('summonimp summonvoid summonsuccubus summonfelhunter', and({ circle: 'summon-circle' }, SELF), { hands: 'summon-hands', mark: ['summon'], more: ['summon-circle'] });
  warlock('healthstone soulstone spellstone', SELF, { hands: 'stone-hands', palms: 'stone-hands' }); warlock('firestone', SELF, { hands: 'fire-hands', palms: 'fire-hands' });
  warlock('pfireball', { missile: 'fire', dur: .38 }, and({}, FIRE, { bolt: 'fireball', mark: ['fire-hit'] })); warlock('pfireshield', ALLY, { palms: 'fire-throw', mark: ['fire-shield'] }); warlock('pbloodpact', ALLY, { palms: 'blood-pact-hands', mark: ['blood-pact'] });
  warlock('psacrifice', SELF, { palms: 'hands', more: ['shield-divine'] }); warlock('ptorment', { melee: 1 }, { mark: ['torment'] }); warlock('psuffering', { area: 1 }, { palms: 'shadow-hands', mark: ['torment'] }); warlock('pconsume', { me: 1, chan: 1 }, { self: ['consume'], mark: ['consume-hit'] });
  /* Жрец — рисунки клиента; у Молитвы исцеления, Пытки разума и Взрыва разума они общие с другими классами, так в Classic. */
  const priest = mage, PRAY = { hands: LOW, palms: LOW }, NOVA = { hands: 'nova-hands', palms: 'nova-hands' };
  priest('smiteh', {}, and({}, PRAY, { mark: ['shock'] })); priest('holyfire', {}, and({}, FIRE, { mark: ['holy-fire', 'wrath-hit'] }));
  priest('pws', { me: 1, ally: 1, state: [['wordshield', 2.4]] }, and({}, PRAY, { more: ['word-shield'] })); priest('renew', { me: 1, ally: 1, state: [['renew', 2.4]] }, and({}, PRAY, { mark: ['renew-hit'], more: ['renew'] }));
  Object.entries({ lesserheal: 'lesser-heal', pheal: 'shock-heal', flashheal: 'flash-heal', greatheal: 'great-heal', desperate: 'lay-hands', curedisease: 'cure', abolishdisease: 'cure', dispelmagic: 'dispel', pwf: 'fortitude', divinespirit: 'spirit', elunegrace: 'dampen-magic' }).forEach(q => priest(q[0], ALLY, and({}, PRAY, { mark: [q[1]] })));
  priest('prayer', ALLY, { hands: LOW, self: ['prayer'], mark: ['slow-fall'] }); priest('holynova', { area: 1, delay: .15 }, { palms: 'nova-hands', self: ['nova-cast'], mark: ['holy-wrath'], more: ['nova'], go: (from, t) => surge(from, t, 'nova', 5, 'under') });
  priest('swp', {}, and({}, DUSK, { mark: ['torment'] })); priest('mindblast', {}, and({}, DUSK, { mark: ['shadowburn'] })); priest('vampembrace', SELF, and({}, DUSK, { mark: ['embrace'] }));
  priest('mindflay', { beam: 'shadow', back: 1, band: 'beam-mana', glow: 'drain-mana' }, { more: ['beam-mana', 'drain-mana'] }); priest('starshards', { beam: 'moon', falls: 'starshards' }, { hands: 'arcane-hands', more: ['star-shards'] });
  priest('mindcontrol', { state: [['mindcontrol', 2.4]] }, and({}, DUSK, { more: ['mind-control'] })); priest('psilence', { state: [['silence', 2.4]] }, and({}, DUSK, { more: ['silence'] })); priest('shackle', { state: [['shackle', 2.4]] }, and({}, PRAY, { more: ['shackle'] }));
  priest('pscream', { area: 1, delay: .2, state: [['fear', 1.7]] }, { more: ['howl', 'fear', 'fear-mind'], go: (from, t) => surge(from, t, 'howl', 1.7, 'under') }); priest('fade', SELF, and({}, ARCANE, { mark: ['fade'] }));
  priest('innerfocus', SELF, and({}, ARCANE, { mark: ['favor'] })); priest('powerinf', { me: 1, ally: 1, state: [['arcpower', 2.4]] }, { palms: 'nova-hands', self: ['nova-cast'], more: ['arcane-power'] }); priest('lightwell', ALLY, { hands: 'well-hands', palms: 'nova-hands', self: ['well'], more: ['lightwell'] });
  /* Друид. Следы когтей и лапа — тоже рисунки клиента; удары лапой без умения остаются нашей сценой (weapon-blows.js). */
  const druid = mage, GREEN = { hands: 'nature-hands', palms: 'nature-throw' }, BEAST = { melee: 1 };
  druid('wrath', { missile: 'nature' }, { hands: 'wrath-hands', palms: 'wrath-hands', bolt: 'green-bolt', mark: ['green-hit'] }); druid('starfire', {}, and({}, ARCANE, { mark: ['starfire'] })); druid('moonfire', {}, { palms: 'arcane-throw', mark: ['moonfire'] });
  druid('entangle', { state: [['roots', 2.4]] }, and({}, GREEN, { more: ['roots'] })); druid('hurricane', { area: 1, chan: 1, few: 2 }, { hands: 'storm-hands', palms: 'storm-hands', mark: ['hurricane'] }); druid('insectswarm', { state: [['swarm', 2.4]] }, and({}, GREEN, { more: ['swarm'] }));
  druid('hibernate', { state: [['sleep', 2.4]] }, and({}, GREEN, { more: ['sleep'] })); druid('faeriefire feralfire', { state: [['faerie', 2.4]] }, and({}, GREEN, { more: ['faerie-fire'] }));
  Object.entries({ htouch: 'healing-touch', regrowth: 'healing-touch', swiftmend: 'healing-touch', innervate: 'healing-touch', rejuv: 'rejuvenation', natswift: 'swiftness', curepoison: 'cure-poison', abolishpoison: 'cure-poison', motw: 'paw', natgrasp: 'paw' }).forEach(q => druid(q[0], ALLY, and({}, GREEN, { mark: [q[1]] }))); druid('thorns', ALLY, and({}, GREEN, { mark: ['thorns', 'thorn-sparks'] }));
  druid('decurse', ALLY, and({}, ARCANE, { mark: ['remove-curse'] })); druid('tranq', { ally: 1, me: 1, chan: 1, swirl: 'tranquility' }, and({}, GREEN, { mark: ['tranquility-heal'], more: ['tranquility'] })); druid('barkskin', { me: 1, state: [['bark', 2.4]] }, { palms: 'nature-throw', more: ['barkskin'] });
  druid('bearform direbear catform moonkin', SELF, and({}, GREEN, { mark: ['shapeshift'] })); druid('regen bearenrage', SELF, { palms: 'rage-hands' }); druid('tigersfury', { me: 1, state: [['tigerfury', 2.4]] }, { self: ['tiger-roar'], more: ['tiger-fury'] });
  Object.entries({ maul: 'maul', claw: 'claws', shred: 'claws', ravage: 'claws', rip: 'swipe', rake: 'rake' }).forEach(q => druid(q[0], BEAST, { mark: [q[1], 'bleed'] })); druid('swipe', { melee: 1, area: 1 }, { mark: ['swipe', 'bleed'] }); druid('bite', BEAST, { mark: ['bite'] });
  druid('pounce bash', { melee: 1, state: [['stun', 1.6]] }, { mark: ['bleed'] }); druid('bearcharge', { melee: 1, state: [['charged', 1.6]] }, { self: ['charge-dust'], more: ['charge-hold'] });
  druid('roar', {}, { mark: ['roar'] }); druid('challroar', { area: 1 }, { mark: ['roar'] }); druid('demoroar', { area: 1 }, { self: ['demo-wave'], mark: ['demo-mark'] }); druid('cower', {}, { mark: ['cower'] });
  SKILL_FX.pbite = SKILL_FX.bite;
  /* Охотник и его питомец. Стрелу и лук рисуем мы, след и вспышку — клиент. Капкан — предмет мира (gameobject): стоит там, где сработал, и захлопывается. */
  const hunter = mage, ARROW = { missile: 'arrow', pal: 'phys', size: 11, dur: .3 }, TUNE = { palms: 'arcane-throw' }, snare = name => (from, t) => { const m = middle(t), r = unit(from).r; original(from, name, null, { x: m.x, y: m.y + r * .35, r }); };
  hunter('arcshot', { missile: 'arrow', pal: 'arcane', size: 11, dur: .3 }, { bolt: 'arcane-shot', mark: ['arcane-hit'] }); hunter('aimed distract', ARROW, { bolt: 'arcane-shot', mark: ['arcane-hit'] }); hunter('steady', and({ state: [['dazed', 2.4]] }, ARROW), { bolt: 'arcane-shot', mark: ['arcane-hit'], more: ['dazed'] });
  hunter('multishot', ARROW, { bolt: 'multi-shot', mark: ['multi-hit'] }); hunter('serpent', ARROW, { bolt: 'serpent-shot', mark: ['serpent-hit'] }); hunter('scorpid', ARROW, { bolt: 'scorpid-shot', mark: ['scorpid-hit'] });
  hunter('wyvern', and({ state: [['sleep', 2.4]] }, ARROW), { bolt: 'scorpid-shot', more: ['sleep'] }); hunter('scatter', and({ state: [['scattered', 2.4]] }, ARROW), { bolt: 'fireball', mark: ['scatter-hit'], more: ['scattered'] });
  hunter('volley', { missile: 'arcane', dur: .5, few: 2 }, { hands: 'arcane-hands', palms: 'arcane-throw', bolt: 'volley-shot', mark: ['arcane-hit'] });
  hunter('freezetrap', { state: [['iceblock', 2.4]] }, { go: snare('trap-ice'), more: ['trap-ice', 'ice-block'] }); hunter('frosttrap', { area: 1 }, { go: snare('trap-frost'), more: ['trap-frost'] });
  hunter('immotrap', { state: [['burning', 2.4]] }, { go: snare('trap-fire'), mark: ['immolation'], more: ['trap-fire', 'burning'] }); hunter('explotrap', { area: 1, state: [['burning', 2.4]] }, { go: snare('trap-blast'), mark: ['fire-hit'], more: ['trap-blast', 'burning'] });
  hunter('raptor mongoose', BEAST, { mark: ['strike-hit'] }); hunter('wingclip', BEAST, { mark: ['wing-clip'] }); hunter('counterattack', { melee: 1, state: [['charged', 2.4]] }, { mark: ['counterattack'], more: ['charge-hold'] }); hunter('disengage', SELF, { mark: ['fade'] });
  hunter('deterrence', { me: 1, state: [['deter', 2.4]] }, { mark: ['deterrence'], more: ['deterring'] }); hunter('huntersmark', { state: [['huntersmark', 2.4]] }, { mark: ['mark-aim'], more: ['mark-arrow'] });
  Object.entries({ hawk: 'hawk', monkey: 'monkey', cheetah: 'cheetah', wild: 'wild-aspect', trueshot: 'trueshot' }).forEach(q => hunter(q[0], ALLY, and({}, q[0] === 'trueshot' ? {} : { palms: 'nature-throw' }, { mark: [q[1]] })));
  hunter('rapidfire', SELF, and({}, TUNE, { mark: ['rapid-fire'] })); hunter('bwrath', ALLY, and({}, TUNE, { mark: ['tiger-roar'] })); hunter('intimidation', { state: [['stun', 1.6]] }, { hands: HIGH, palms: HIGH });
  hunter('mendpet', { ally: 1, me: 1, chan: 1 }, and({}, GREEN, { mark: ['shock-heal', 'pet-mend'] })); hunter('revivepet', ALLY, and({}, GREEN, { mark: ['pet-revive'] })); hunter('scarebeast', TERROR, and({}, DUSK, { mark: ['fear-hit'], more: ['fear', 'fear-mind'] }));
  hunter('pgrowl', {}, { mark: ['roar'] }); hunter('pclaw', BEAST, { mark: ['claws', 'bleed'] }); hunter('pshell', { me: 1, state: [['shell', 2.4]] }, { more: ['shell-shield'] }); hunter('pscreech', { area: 1 }, { self: ['screech-wave'], mark: ['screech-hit'] });
  /* Разбойник. Взмах клинка в клиенте висит перед ним, у нас — на том, кого он бьёт. */
  const rogue = mage, DAZE = { melee: 1, state: [['repentance', 2.4]] }, KNOCK = { melee: 1, state: [['stun', 1.6]] }, RED = { palms: 'rage-hands' };
  rogue('sinister', BEAST, { mark: ['sinister'] }); rogue('eviscerate', BEAST, { palms: 'finisher-hands', mark: ['bite'] }); rogue('backstab ambush', BEAST, { mark: ['blade-stroke', 'lash-hit'] }); rogue('hemorrhage garrote', BEAST, { mark: ['bleed'] }); rogue('rupture', BEAST, and({}, RED, { mark: ['bleed'] }));
  rogue('ghostlystrike', BEAST, { mark: ['ghost-hit'] }); rogue('riposte', BEAST, { mark: ['riposte-hit'] }); rogue('feint', BEAST, { mark: ['blink'] }); rogue('exposearmor', BEAST, and({}, RED, { mark: ['armor-break'] })); rogue('kick', BEAST, { mark: ['kick'] });
  rogue('cheapshot', KNOCK, { mark: ['sap-stroke', 'low-blow'] }); rogue('kidneyshot', KNOCK, { palms: 'blood-pact-hands', mark: ['kidney-stroke', 'low-blow'] }); rogue('sap', DAZE, { mark: ['sap-stroke'], more: ['repentance'] }); rogue('gouge', DAZE, { palms: 'gouge-hands', mark: ['lash-hit'], more: ['repentance'] });
  rogue('blind', { state: [['scattered', 2.4]] }, and({}, TUNE, { more: ['scattered'] })); rogue('vanish', SELF, { mark: ['vanish-smoke'] }); rogue('evasion', SELF, and({}, TUNE, { mark: ['fade'] })); rogue('sprint', SELF, { mark: ['sprint'] }); rogue('sliceanddice', SELF, { mark: ['slice-dice'] });
  rogue('flurry', SELF, { palms: LOW, mark: ['seal'] }); rogue('adrenaline', { me: 1, state: [['adrenaline', 2.4]] }, { more: ['adrenaline'] }); rogue('coldblood', { me: 1, state: [['coldblood', 2.4]] }, { more: ['frost-throw'] });
  rogue('instantpoison deadlypoison cripplingpoison mindpoison woundpoison', BEAST, { mark: ['poison-hit'] });
  /* Воин. Вихрь крутит саму фигурку (spin); замедление от Удара грома и Пронзительного воя кругом на каждом враге не висит: закрыло бы весь ряд. */
  const warrior = mage;
  warrior('heroic heroicstrike overpower revenge mockingblow mortal', BEAST, { mark: ['strike-hit'] }); warrior('bloodthirst rend hamstring', BEAST, { mark: ['bleed'] }); warrior('execute', BEAST, and({}, RED, { mark: ['bleed'] })); warrior('sunder', BEAST, { mark: ['sunder-hit'] });
  warrior('disarm', BEAST, { mark: ['riposte-hit'] }); warrior('slam', BEAST, { mark: ['slam-hit'] }); warrior('concussion', KNOCK, { mark: ['slam-hit'] }); warrior('shieldbash shieldslam', BEAST, { mark: ['shield-hit'] }); warrior('pummel', BEAST, { mark: ['kick'] }); warrior('cleave', BEAST, { mark: ['cleave-stroke', 'cleave-hit'] });
  warrior('charge intercept', KNOCK, { self: ['charge-dust'] }); warrior('sweeping', SELF, { palms: LOW, mark: ['seal'] });
  warrior('whirlwind', { melee: 1, stay: 1, spin: 1, area: 1, delay: .16 }, { self: ['whirl'], mark: ['strike-hit'] });
  warrior('thunder', { melee: 1, stay: 1, area: 1, delay: .14 }, { palms: 'thunder-hands', mark: ['thunder-hit'], more: ['thunder-ground'], go: (from, t) => surge(from, t, 'thunder-ground', 5, 'under') });
  warrior('taunt', {}, { mark: ['roar'] }); warrior('challshout', { area: 1 }, { self: ['chall-wave'], mark: ['roar'] }); warrior('demoshout', { area: 1 }, { self: ['demo-wave'], mark: ['demo-mark'] }); warrior('piercinghowl', { area: 1 }, { self: ['demo-wave'], mark: ['slow-mark'] });
  warrior('battleshout', SELF, { self: ['battle-shout'] });
  warrior('intimshout', { area: 1, delay: .2, state: [['fear', 1.7]] }, { more: ['howl', 'fear', 'fear-mind'], go: (from, t) => surge(from, t, 'howl', 1.7, 'under') });
  warrior('wall', SELF, { mark: ['wall'] }); warrior('shieldblock', SELF, { mark: ['shield-block'] }); warrior('laststand', SELF, { palms: 'blood-pact-hands', mark: ['blood-pact-hands'] }); warrior('retaliation', { me: 1, state: [['retaliation', 2.4]] }, { palms: 'finisher-hands', more: ['retaliation'] });
  warrior('bloodrage berserkerrage', { me: 1, state: [['rage', 2.4]] }, { mark: ['tiger-roar'], more: ['rage-hands'] }); warrior('recklessness', { me: 1, state: [['reckless', 2.4]] }, { palms: 'finisher-hands', more: ['reckless'] }); warrior('deathwish', { me: 1, state: [['deathwish', 2.4]] }, { more: ['deathwish-hands'] });
  warlock('pspelllock', {}, and({}, DUSK, { mark: ['counterspell'] })); warlock('ptainted', SELF, { palms: 'blood-pact-hands', mark: ['blood-pact'] }); warlock('pseduction', { state: [['seduction', 1.8]] }, { palms: 'shadow-hands', more: ['seduction'] }); warlock('plash', { melee: 1 }, { self: ['lash'], mark: ['lash-hit'] });
  /* Заклинания врагов Classic (src/generated/classic-creature-spells.json): школа, каст, дальность и действие → общий рецепт. */
  /* Заклинания врагов: что показывает клиент и где — pictures.foes (scripts/build_classic_foe_looks.py), рисует тот же client, что у классов. */
  const FOE = {}, LOOKS = pictures && pictures.foes || {}, WAVE = { blastwave: [10, 'under'], frostnova: [10, 'under'], 'arcane-explosion': [6, 'over'], howl: [1.7, 'under'], 'thunder-ground': [5, 'under'] }, BREATH = { 'fire-breath': 13, 'frost-breath': 9, 'acid-breath': 9 };
  const SIGN = { burning: 'burning', stun: 'stun', fear: 'fear', chill: 'chill', roots: 'roots', frozen: 'frozen', banish: 'banish', sleep: 'sleep', repentance: 'repentance', silence: 'silence', 'mind-control': 'mindcontrol', 'rage-hands': 'rage', 'tiger-fury': 'tigerfury', 'charge-hold': 'charged', 'faerie-fire': 'faerie', renew: 'renew', 'word-shield': 'wordshield', corruption: 'corruption', dazed: 'dazed', 'mana-shield': 'manashield', 'shield-divine': 'divine' };
  'net web drain-life radiation lightning-orbs hex-ward shadow-shroud slime dust-wind'.split(' ').forEach(n => { STATE['sheet-' + n] = lasting(n, YARD * (n === 'radiation' ? BIG : 1)); SIGN[n] = 'sheet-' + n; });
  fx.foeSign = id => { const l = LOOKS[id], on = (l && l.state || []).map(n => SIGN[n]).filter(Boolean); return on.find(n => n !== 'rage') || on[0] || null; }; /* знак, который висит, пока действует эффект этого заклинания */
  function foeRecipe(id, sp) {
    const has = t => sp.effects.some(x => x.type === t), far = (sp.range || [0, 0])[1], l = LOOKS[id], blow = sp.school === 'phys' && sp.lands === 'target' && far <= 8;
    if (!l) { if (has('summon') || has('totem')) return summon(sp.school); return sp.school === 'phys' && sp.lands === 'target' && far > 8 && has('damage') + has('weapon') ? arrow('phys', { size: 11 }) : blow && !has('proc') ? null : { tone: 'none' }; } /* в клиенте пусто: удар — обычный удар оружием, выстрел — наша стрела, призыв — наш круг */
    const self = l.self || [], waves = self.filter(n => WAVE[n]), breath = self.filter(n => BREATH[n]), to = sp.lands === 'self' || has('summon') ? SELF : sp.lands === 'allies' ? ALLY : sp.lands === 'area' ? { area: 1 } : { either: 1 }; /* either — и врагу, и своему: лечение */
    client('foe:' + id, and({ tone: sp.school === 'phys' ? 'blood' : 'none' }, to, blow && !l.bolt && !l.fly && !l.hands ? { melee: 1 } : {}, l.bolt ? { missile: { fire: 'fire', frost: 'frost', shadow: 'shadow', arcane: 'arcane', nature: 'nature' }[sp.school] || 'fire', dur: .4 } : {}, self.includes('summon-circle') ? { circle: 'summon-circle' } : {}, breath.length ? { delay: .3 } : {}, l.state ? { state: l.state.filter(n => SIGN[n]).map(n => [SIGN[n], 1.6]) } : {}), {
      hands: l.hands, palms: l.palms, bolt: l.bolt, fly: l.fly, mark: l.mark, self: self.filter(n => !WAVE[n] && !BREATH[n] && n !== 'summon-circle'), more: self.concat(l.state || []),
      go: waves.length || breath.length ? (from, t) => { waves.forEach(n => surge(from, t, n, WAVE[n][0], WAVE[n][1])); breath.forEach(n => sweep(from, t, n, BREATH[n])); } : null
    });
    return SKILL_FX['foe:' + id];
  }
  /* Имя рецепта заклинания врага: рецепт заводится при первом вызове; удар без рисунка в клиенте — обычный удар. */
  fx.foe = function (id, sp) { const key = 'foe:' + id; if (!FOE[key]) { const r = sp ? foeRecipe(id, sp) : null; FOE[key] = r ? key : 'swing'; if (r) SKILL_FX[key] = r; } return FOE[key]; };
  return fx;
}
  return createSpellFx;
})()
