/* Эффекты умений на канвасе (демо, п. 7 плана) — рисует только эффекты: ни портретов, ни цифр, ни полос здесь нет.
   createSpellFx(unit): unit(id) → { id, x, y, r } — где сейчас круг бойца. Время движет вызывающий: step(dt), затем draw(g, 'under') под
   портретами (круги на земле) и draw(g, 'over') над ними. Вызовы по событиям хода:
     cast(id, умение, секунды)                    — идёт каст
     release(умение, кто, [цели], { crit, onHit }) — выпуск; onHit(цель, номер) — момент, когда показать цифру
     tick(id, школа)                               — тик ДоТа или ХоТа
   density — доля частиц (1 — до 3 целей, 0.6 — бой 5 на 5). Рецепт каждого умения — в SKILL_FX внизу. */
function createSpellFx(unit) {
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
  const fx = { density: 1, shake: 0, k: 1 };
  let parts = [], acts = [], timers = [];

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
  const hammerT = tex('hammer', 72, 72, g => { g.translate(36, 36); g.rotate(-.7); g.drawImage(glowT('#ffc436'), -36, -44, 72, 72); g.fillStyle = '#8a5a14'; g.fillRect(-3.5, -10, 7, 40); g.fillStyle = '#ffe9a0'; g.fillRect(-1.5, -10, 3, 40); const r = g.createLinearGradient(0, -26, 0, -6); r.addColorStop(0, '#fffdf0'); r.addColorStop(1, '#ffb52a'); g.fillStyle = r; g.strokeStyle = '#8a5208'; g.lineWidth = 2; g.beginPath(); g.moveTo(-19, -27); g.lineTo(19, -27); g.lineTo(22, -17); g.lineTo(19, -7); g.lineTo(-19, -7); g.lineTo(-22, -17); g.closePath(); g.fill(); g.stroke(); });
  const skullT = (light, dark) => tex('k' + light, 64, 72, g => { g.drawImage(glowT(dark), -8, -4, 80, 80); g.fillStyle = light; g.beginPath(); g.ellipse(32, 28, 21, 21, 0, 0, TAU); g.fill(); g.fillRect(21, 42, 22, 16); g.fillStyle = '#12041f'; g.beginPath(); g.ellipse(23, 30, 6.5, 7.5, .25, 0, TAU); g.ellipse(41, 30, 6.5, 7.5, -.25, 0, TAU); g.fill(); g.beginPath(); g.moveTo(32, 37); g.lineTo(28.5, 44); g.lineTo(35.5, 44); g.fill(); for (let i = 0; i < 4; i++) g.fillRect(23.5 + i * 5, 50, 1.8, 9); });

  /* ---------- частицы ---------- */
  function part(o) { if (parts.length < 900) parts.push(Object.assign({ vx: 0, vy: 0, t: 0, life: .5, s0: 6, s1: 0, rot: 0, vr: 0, drag: 1, grav: 0, add: true, a: 1 }, o)); }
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
  function act(life, draw, o) { const a = Object.assign({ t: 0, life, draw, layer: 'over' }, o); acts.push(a); return a; }
  const after = (sec, fn) => timers.push({ t: sec, fn });
  function img(g, t, x, y, w, h, rot, alpha) { g.globalAlpha = clamp(alpha === undefined ? 1 : alpha); if (rot) { g.save(); g.translate(x, y); g.rotate(rot); g.drawImage(t, -w / 2, -h / 2, w, h); g.restore(); } else g.drawImage(t, x - w / 2, y - h / 2, w, h); }
  const add = g => { g.globalCompositeOperation = 'lighter'; }, over = g => { g.globalCompositeOperation = 'source-over'; };
  function flash(x, y, r, pal, life, star) { const c = PAL[pal]; act(life || .3, (g, k) => { const s = r * (1 + k * .7); add(g); img(g, glowT(c[2]), x, y, s * 2.6, s * 2.6, 0, (1 - k) * .9); img(g, glowT(c[0]), x, y, s * 1.3, s * 1.3, 0, (1 - k) * (1 - k)); if (star) img(g, starT(c[1]), x, y, s * 3 * star, s * 3 * star, k * .5, 1 - k); }); }
  /* кольцо: flat — лежит на земле */
  function ring(x, y, r0, r1, pal, life, o) { o = o || {}; const c = PAL[pal], F = o.flat || 1; act(life, (g, k) => { const R = lerp(r0, r1, out3(k)), a = 1 - k, w = (o.w || 8) * (1 - k * .6);
    const e = () => { g.beginPath(); g.ellipse(x, y, R, R * F, 0, 0, TAU); }; over(g); g.globalAlpha = a * .45; g.strokeStyle = c[3]; g.lineWidth = w * 1.9; e(); g.stroke(); add(g); g.globalAlpha = a * .7; g.strokeStyle = c[2]; g.lineWidth = w; e(); g.stroke(); g.globalAlpha = a; g.strokeStyle = c[0]; g.lineWidth = w * .32; e(); g.stroke(); }, { layer: o.flat ? 'under' : 'over' }); }
  /* круг рун на земле */
  function rune(x, y, R, pal, life, o) { o = o || {}; const c = PAL[pal]; return act(life, (g, k, a) => { const v = Math.min(1, a.t / .25, (life - a.t) / .35), rot = a.t * (o.spin === undefined ? .7 : o.spin);
    g.save(); g.translate(x, y); g.scale(1, o.flat || .42); over(g); g.globalAlpha = v * .3; g.fillStyle = c[3]; g.beginPath(); g.arc(0, 0, R, 0, TAU); g.fill(); add(g); img(g, glowT(c[2]), 0, 0, R * 2.3, R * 2.3, 0, v * (.38 + .1 * Math.sin(a.t * 7)));
    g.globalAlpha = v; g.strokeStyle = c[1]; g.lineWidth = 3.5; g.beginPath(); g.arc(0, 0, R * .96, 0, TAU); g.stroke(); g.lineWidth = 1.6; g.beginPath(); g.arc(0, 0, R * .74, 0, TAU); g.stroke(); g.rotate(rot);
    for (let i = 0; i < 8; i++) { g.save(); g.rotate(i * TAU / 8); g.translate(R * .85, 0); g.lineWidth = 2.4; g.beginPath(); g.moveTo(-6, -6); g.lineTo(5, 0); g.lineTo(-6, 6); if (i % 2) { g.moveTo(-6, 0); g.lineTo(6, 0); } g.stroke(); g.restore(); }
    if (o.star) { g.lineWidth = 2; for (let j = 0; j < 2; j++) { g.beginPath(); for (let i = 0; i < 3; i++) { const q = i * TAU / 3 + j * Math.PI / 3; g[i ? 'lineTo' : 'moveTo'](Math.cos(q) * R * .72, Math.sin(q) * R * .72); } g.closePath(); g.stroke(); } }
    g.restore(); }, { layer: 'under' }); }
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
    hammer(g, m) { add(g); ribbon(g, m.trail, m.s * 1.1, PAL.holy[2], .45); img(g, glowT(PAL.holy[2]), m.x, m.y, m.s * 6, m.s * 6, 0, .7); over(g); img(g, hammerT, m.x, m.y, m.s * 4, m.s * 4, m.t * 17, 1); },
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
    hammer: m => part({ x: m.x, y: m.y, vx: rnd(-20, 20), vy: rnd(-20, 20), tex: sparkT(PAL.holy[1]), s0: rnd(5, 9), life: .45 }),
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
    chill: (id, life) => emit(id, life, 10, u => part({ x: u.x + rnd(-1, 1) * u.r, y: u.y + rnd(-1, .4) * u.r, vx: rnd(-6, 6), vy: rnd(14, 30), tex: sparkT(PAL.frost[1]), s0: rnd(4, 7), life: .8 }), { draw(g, k, a) { const u = unit(id), v = Math.min(1, a.t * 5, (life - a.t) * 4); add(g); img(g, glowT(PAL.frost[2]), u.x, u.y, u.r * 2.6, u.r * 2.6, 0, .55 * v); } }),
    shade: (id, life) => emit(id, life, 24, u => { const a = rnd(0, TAU); smoke(u.x + Math.cos(a) * u.r * .9, u.y + Math.sin(a) * u.r * .9, 27, pick(['#4a1390', '#2a0650']), -Math.sin(a) * 30, Math.cos(a) * 30 - 12, .7); if (Math.random() < .5) part({ x: u.x + rnd(-1, 1) * u.r * .8, y: u.y + u.r * .5, vy: rnd(-50, -25), tex: sparkT(PAL.shadow[1]), s0: 7, life: .6 }); }),
    venom: (id, life) => emit(id, life, 11, u => part({ x: u.x + rnd(-.8, .8) * u.r, y: u.y + rnd(0, .7) * u.r, vy: rnd(-34, -14), tex: sparkT(PAL.poison[1]), s0: rnd(5, 10), s1: 9, life: .7, a: .9 })),
    /* ледяная глыба у ног: кристаллы вырастают и держатся */
    frozen: (id, life) => act(life, (g, k, a) => { const u = unit(id), up = out3(clamp(a.t / .18)), v = Math.min(1, (life - a.t) / .2); over(g); g.globalAlpha = .42 * v; g.fillStyle = '#7fd0ff'; g.beginPath(); g.arc(u.x, u.y, u.r, 0, TAU); g.fill(); for (let i = 0; i < 11; i++) { const q = Math.PI * (i / 10), x = u.x - Math.cos(q) * u.r * 1.02, y = u.y + u.r * (.35 + Math.sin(q) * .72), h = u.r * (.75 + (i * 5 % 4) * .17) * up; img(g, shardT, x, y - h * .3, h * .42, h, (x - u.x) / u.r * .5, .92 * v); } add(g); img(g, glowT(PAL.frost[2]), u.x, u.y + u.r * .5, u.r * 3, u.r * 2, 0, .4 * v); }, { end() { const u = unit(id); burst(u.x, u.y + u.r * .4, 'frost', 9, 150, { shard: true, grav: 260, size: .8 }); } }),
    /* корни: побеги обвивают снизу */
    roots: (id, life) => act(life, (g, k, a) => { const u = unit(id), up = out3(clamp(a.t / .4)), v = Math.min(1, (life - a.t) / .25); over(g); g.globalAlpha = v; g.lineCap = 'round'; for (let i = 0; i < 6; i++) { const s = i % 2 ? 1 : -1, bx = u.x + (i - 2.5) * u.r * .42, N = 12; for (const [w, col] of [[7, '#1f1408'], [4.6, '#5a3b18'], [1.6, '#7fae3a']]) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); for (let j = 0; j <= N * up; j++) { const q = j / N, x = bx + Math.sin(q * 5 + i * 1.7) * u.r * .3 * s, y = u.y + u.r * 1.12 - q * u.r * (1.1 + (i % 3) * .28); g[j ? 'lineTo' : 'moveTo'](x, y); } g.stroke(); } } for (let i = 0; i < 9; i++) if (up > i / 9) { const q = (i % 3 + 1) / 3.6; img(g, leafT, u.x + ((i * 7) % 9 - 4) * u.r * .24, u.y + u.r * (1 - q * 1.15), 15, 7.5, i * 1.3, v); } }),
    /* звёзды оглушения над головой */
    stun: (id, life) => act(life, (g, k, a) => { const u = unit(id), v = Math.min(1, a.t * 6, (life - a.t) * 5); add(g); for (let i = 0; i < 4; i++) { const q = a.t * 5 + i * TAU / 4; img(g, starT('#ffd84a'), u.x + Math.cos(q) * u.r * .72, u.y - u.r * .92 + Math.sin(q) * u.r * .2, 24, 24, a.t * 4 + i, v * (.65 + .35 * Math.sin(q))); } }),
    fear: (id, life) => { STATE.shade(id, life); act(life, (g, k, a) => { const u = unit(id), v = Math.min(1, a.t * 5, (life - a.t) * 4), s = u.r * (1.15 + .1 * Math.sin(a.t * 9)); over(g); img(g, skullT('#d9b8ff', '#5b1fb8'), u.x + Math.sin(a.t * 5) * 4, u.y - u.r * 1.05 + Math.sin(a.t * 3) * 3, s, s * 1.12, Math.sin(a.t * 7) * .12, v * .95); }); },
    /* пузырь щита */
    bubble: (id, life, pal) => { const c = PAL[pal]; act(life, (g, k, a) => { const u = unit(id), v = Math.min(1, a.t * 6, (life - a.t) * 4), R = u.r * (1.32 + .22 * Math.pow(1 - clamp(a.t / .3), 2)); add(g); const r = g.createRadialGradient(u.x, u.y, R * .55, u.x, u.y, R); r.addColorStop(0, rgba(c[2], 0)); r.addColorStop(.75, rgba(c[2], .26)); r.addColorStop(.95, rgba(c[1], .85)); r.addColorStop(1, rgba(c[0], 0)); g.globalAlpha = v; g.fillStyle = r; g.beginPath(); g.arc(u.x, u.y, R, 0, TAU); g.fill(); g.strokeStyle = c[0]; g.lineWidth = 2; g.globalAlpha = v * .9; for (let i = 0; i < 2; i++) { const q = a.t * 1.6 + i * Math.PI; g.beginPath(); g.arc(u.x, u.y, R * .93, q, q + .9); g.stroke(); } img(g, glowT('#ffffff'), u.x - R * .42, u.y - R * .5, R * .7, R * .45, -.7, v * .75); }); },
    /* витки света снизу вверх: лечение и усиления */
    swirl: (id, life, pal) => { const c = PAL[pal]; let acc = 0; act(life, (g, k, a) => { const u = unit(id), v = Math.min(1, a.t * 6, (life - a.t) * 3); add(g); img(g, glowT(c[2]), u.x, u.y, u.r * 3, u.r * 3, 0, .5 * v); }, { step(a, dt) { const u = unit(id); acc += dt * 60 * fx.density; while (acc >= 1) { acc--; const q = a.t * 9 + (Math.random() < .5 ? Math.PI : 0), h = u.r * (1.1 - 2.2 * a.t / life); part({ x: u.x + Math.cos(q) * u.r * 1.15, y: u.y + h + Math.sin(q) * u.r * .3, vy: -26, tex: pal === 'nature' && Math.random() < .3 ? leafT : sparkT(c[1]), sy: 1, s0: rnd(7, 13), life: .5, add: true }); } } }); },
    vanish: (id, life) => { const u = unit(id); for (let i = count(26); i > 0; i--) { const a = rnd(0, TAU), v = rnd(10, 110); smoke(u.x + Math.cos(a) * 10, u.y + Math.sin(a) * 10, rnd(30, 52), pick(['#2b2540', '#4a4166', '#1a1628']), Math.cos(a) * v, Math.sin(a) * v * .7 - 14, rnd(.7, 1.3)); } burst(u.x, u.y, 'shadow', 12, 120, { grav: -20 }); }
  };

  /* ---------- луч, дождь по площади, удар ---------- */
  function beam(from, to, pal, life, back) { const c = PAL[pal]; let acc = 0; act(life, (g, k, a) => { const A = unit(from), B = unit(to), v = Math.min(1, a.t * 8, (life - a.t) * 6), dx = B.x - A.x, dy = B.y - A.y, d = Math.hypot(dx, dy) || 1, nx = -dy / d, ny = dx / d; g.lineCap = 'round';
    for (let s = 0; s < 3; s++) { const path = () => { g.beginPath(); for (let i = 0; i <= 26; i++) { const q = i / 26, w = Math.sin(q * Math.PI) * Math.sin(q * 11 + a.t * (back ? 13 : -13) + s * 2.1) * 9; g[i ? 'lineTo' : 'moveTo'](A.x + dx * q + nx * w, A.y + dy * q + ny * w); } }; over(g); g.globalAlpha = v * .4; g.strokeStyle = c[3]; g.lineWidth = 9; path(); g.stroke(); add(g); g.globalAlpha = v * .5; g.strokeStyle = c[2]; g.lineWidth = 5; g.stroke(); g.globalAlpha = v; g.strokeStyle = s ? c[1] : c[0]; g.lineWidth = 1.7; g.stroke(); }
    img(g, glowT(c[1]), A.x, A.y, 54, 54, 0, v * .8); img(g, glowT(c[2]), B.x, B.y, B.r * 3, B.r * 3, 0, v * (.7 + .2 * Math.sin(a.t * 20))); },
    { step(a, dt) { acc += dt * 34 * fx.density; const A = unit(from), B = unit(to), S = back ? B : A, E = back ? A : B; while (acc >= 1) { acc--; const l = .45; part({ x: S.x + rnd(-10, 10), y: S.y + rnd(-10, 10), vx: (E.x - S.x) / l, vy: (E.y - S.y) / l, tex: sparkT(c[1]), s0: rnd(7, 13), s1: 5, life: l }); } } }); }
  function rain(kind, ids, life) { /* по кругу, который накрывает все цели */
    const us = ids.map(unit), x = us.reduce((s, u) => s + u.x, 0) / us.length, y = us.reduce((s, u) => s + u.y, 0) / us.length + 24, R = Math.max(74, ...us.map(u => Math.abs(u.x - x) + u.r * 1.25)), F = Math.max(.42, ...us.map(u => (Math.abs(u.y + 24 - y) + u.r * .7) / R)), pal = { ice: 'frost', fire: 'fire', arrow: 'arcane', storm: 'nature' }[kind];
    rune(x, y, R, pal, life, { spin: kind === 'storm' ? 3 : .4, flat: F }); let acc = 0;
    act(life, (g, k, a) => { if (kind !== 'storm') return; const v = Math.min(1, a.t * 4, (life - a.t) * 4); add(g); g.lineCap = 'round'; for (let i = 0; i < 10; i++) { const q = a.t * (6 + i % 3) + i * 1.9, r = R * (.35 + (i % 5) * .15), h = -20 - i * 15; g.globalAlpha = v * .55; g.strokeStyle = i % 2 ? '#d9ffe6' : '#8fe8a0'; g.lineWidth = 2.6; g.beginPath(); g.ellipse(x, y + h, r, r * .3, 0, q, q + 1.5); g.stroke(); }
      if (Math.sin(a.t * 17) > .82) { g.globalAlpha = v; const bx = x + Math.sin(a.t * 91) * R * .7; for (const [w, col] of [[7, '#5fb0ff'], [2.4, '#ffffff']]) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(bx, y - 190); for (let i = 1; i < 7; i++) g.lineTo(bx + Math.sin(i * 47 + a.t * 60) * 17, y - 190 + i * 31); g.stroke(); } } },
    { step(a, dt) { if (a.t > life - .35) return; acc += dt * ({ ice: 62, fire: 18, arrow: 46, storm: 34 })[kind] * Math.max(.7, fx.density); while (acc >= 1) { acc--; const q = rnd(0, TAU), d = Math.sqrt(Math.random()) * R * .92, ex = x + Math.cos(q) * d, ey = y + Math.sin(q) * d * F, l = kind === 'fire' ? .42 : .3, H = 250, sx = kind === 'arrow' ? -60 : 70;
      if (kind === 'storm') { part({ x: ex, y: ey - rnd(0, 130), vx: 130 * (Math.random() < .5 ? -1 : 1), vy: rnd(-20, 20), tex: leafT, sy: .5, s0: 11, s1: 7, vr: 9, add: false, life: .5 }); continue; }
      const p = { x: ex + sx, y: ey - H, vx: -sx / l, vy: H / l, life: l, s1: undefined, end() { if (kind === 'ice') { burst(ex, ey, 'frost', 3, 90, { shard: true, size: .55, grav: 260 }); flash(ex, ey, 9, 'frost', .2); } else if (kind === 'fire') { HIT_SMALL(ex, ey); } else { burst(ex, ey, 'arcane', 3, 80, { size: .7 }); } } };
      if (kind === 'ice') Object.assign(p, { tex: shardT, sx: .38, face: true, turn: Math.PI / 2, s0: 26, s1: 26, add: false }); else if (kind === 'fire') Object.assign(p, { tex: puffT(PAL.fire[1], 1), s0: 30, s1: 26, vr: 12, trail: 'fire' }); else Object.assign(p, { tex: arrowT, sy: .2, face: true, s0: 40, s1: 40, add: false });
      part(p); } } });
  }
  function HIT_SMALL(x, y) { flash(x, y, 17, 'fire', .26); for (let i = count(5); i > 0; i--) flame(x, y, rnd(12, 22), rnd(-60, 60), rnd(-70, -10)); }

  /* ---------- вызовы ---------- */
  fx.cast = function (id, skill, sec) { const s = SKILL_FX[skill] || {}, pal = s.cast; if (!pal) return; const c = PAL[pal]; let acc = 0; /* сияние у рук, как precast в WoW */
    fx.stopCast(id); act(sec, (g, k, a) => { const u = unit(id), v = Math.min(1, a.t * 5), grow = .6 + .6 * k; add(g); img(g, glowT(c[2]), u.x, u.y + u.r * .3, u.r * 3.3, u.r * 2.8, 0, .32 * v * grow); for (const q of [-1, 1]) { const x = u.x + q * u.r * .98, y = u.y + u.r * .3 + Math.sin(a.t * 6 + q) * 2.5, s = u.r * (1.05 + .1 * Math.sin(a.t * 21 + q)) * grow; if (pal === 'shadow') { over(g); img(g, puffT('#14021f', 1), x, y, s * 1.3, s * 1.3, a.t * 5 * q, v * .9); add(g); } img(g, glowT(c[2]), x, y, s * 1.7, s * 1.7, 0, v); img(g, puffT(c[1], 1), x, y, s, s, a.t * 7 * q, v); img(g, glowT(c[0]), x, y, s * .55, s * .55, 0, v); } },
    { cast: id, step(a, dt) { acc += dt * 34 * fx.density; const u = unit(id); while (acc >= 1) { acc--; const q = Math.random() < .5 ? -1 : 1, ang = rnd(0, TAU), d = rnd(16, 34), l = .35, hx = u.x + q * u.r * .98, hy = u.y + u.r * .3; if (pal === 'fire') flame(hx + rnd(-4, 4), hy, rnd(9, 16), rnd(-8, 8), rnd(-60, -30)); else part({ x: hx + Math.cos(ang) * d, y: hy + Math.sin(ang) * d, vx: -Math.cos(ang) * d / l, vy: -Math.sin(ang) * d / l, tex: pal === 'nature' && Math.random() < .3 ? leafT : sparkT(c[1]), s0: rnd(4, 8), s1: 2, life: l }); } } }); };
  fx.stopCast = id => { acts = acts.filter(a => a.cast !== id); };
  fx.tick = function (id, pal) { const u = unit(id); if (pal === 'fire') for (let i = count(5); i > 0; i--) flame(u.x + rnd(-14, 14), u.y + rnd(0, 14), rnd(12, 20), rnd(-14, 14), rnd(-70, -30)); else burst(u.x, u.y, pal, 7, 80, { grav: pal === 'holy' || pal === 'nature' ? -60 : 40 }); };
  fx.state = (id, kind, life, pal) => { if (STATE[kind]) STATE[kind](id, life, pal); };
  fx.release = function (skill, from, tgts, o) {
    o = o || {}; const s = SKILL_FX[skill], c = o.crit ? 1.4 : 1, land = (id, i, pow) => { const u = unit(id); if (s.hit) HIT[s.hit](u, c * (pow || 1)); if (s.mark) s.mark(u, c, i, from); if (s.state) s.state.forEach(q => STATE[q[0]](id, q[1], q[2])); if (o.crit) fx.shake = Math.max(fx.shake, .28); if (o.onHit) o.onHit(id, i); };
    fx.stopCast(from); if (s.self) s.self(unit(from), from, tgts);
    if (s.shots) { let n = 0; for (let i = 0; i < s.shots; i++) after(i * .2, () => tgts.forEach(id => missile(from, id, s.missile, { size: s.size, dur: s.dur, arc: (i % 2 ? 1 : -1) * .16, pal: s.pal }, () => land(id, n++, .7)))); }
    else if (s.missile) tgts.forEach((id, i) => missile(from, id, s.missile, { size: s.size, dur: s.dur, arc: tgts.length > 1 ? 0 : s.arc || 0, pal: s.pal }, () => land(id, i)));
    else if (s.beam) { const life = o.sec || 1.8; tgts.forEach(id => { beam(from, id, s.beam, life, s.back); for (let i = 1; i <= 3; i++) after(life * i / 3 - .12, () => land(id, i, .5)); }); }
    else if (s.rain) { const life = o.sec || 1.9; rain(s.rain, tgts, life); for (let i = 1; i <= 3; i++) after(life * i / 3 - .1, () => tgts.forEach(id => land(id, i, .45))); }
    else after(s.delay || 0, () => tgts.forEach((id, i) => land(id, i)));
  };
  fx.step = function (dt) {
    timers.forEach(t => { t.t -= dt; }); const due = timers.filter(t => t.t <= 0); timers = timers.filter(t => t.t > 0); due.forEach(t => t.fn());
    acts.slice().forEach(a => { a.t += dt; if (a.step && a.t < a.life) a.step(a, dt); }); const dead = acts.filter(a => a.t >= a.life); acts = acts.filter(a => a.t < a.life); dead.forEach(a => { if (a.end) a.end(); });
    const done = []; parts.forEach(p => { p.t += dt; const d = Math.pow(p.drag, dt * 60); p.vx *= d; p.vy = p.vy * d + p.grav * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt; if (p.trail && Math.random() < .7) flame(p.x, p.y, 15, 0, 0); if (p.t >= p.life && p.end) done.push(p); }); parts = parts.filter(p => p.t < p.life); done.forEach(p => p.end());
    fx.shake = Math.max(0, fx.shake - dt);
  };
  fx.draw = function (g, layer) {
    g.save(); acts.forEach(a => { if (a.layer === layer) a.draw(g, a.t / a.life, a); });
    if (layer === 'over') for (const pass of [false, true]) { if (pass) add(g); else over(g); parts.forEach(p => { if (p.add !== pass) return; const k = p.t / p.life, s = p.s1 === undefined ? p.s0 : lerp(p.s0, p.s1, k), T = p.tex3 ? (k < .3 ? p.tex : k < .65 ? p.tex2 : p.tex3) : p.tex, rot = p.face ? Math.atan2(p.vy, p.vx) + (p.turn || 0) : p.rot; img(g, T, p.x, p.y, s * (p.sx || 1), s * (p.sy || 1), rot, p.a * Math.min(1, (1 - k) * 2)); }); }
    g.restore(); g.globalAlpha = 1; over(g);
  };
  fx.clear = () => { parts = []; acts = []; timers = []; fx.shake = 0; };
  fx.load = () => parts.length + acts.length;

  /* ---------- рецепты умений ----------
     cast — цвет рук во время каста; missile / beam / rain — путь к цели; hit — попадание; mark — рисунок на цели; state — что остаётся
     на цели; self — рисунок у героя; melee — удар вблизи (выпад портрета делает экран боя). */
  const ground = u => u.y + u.r * .95;
  const cut = (ang, k, pal, w) => (u, c) => slash(u.x, u.y, u.r * k * c, ang, pal || 'phys', { w: u.r * (w || .26) });
  const wave = (pal, R, w, flat) => u => ring(u.x, ground(u), 16, R, pal, .6, { flat: flat || .42, w: w || 13 });
  const middle = t => { const a = t.map(unit); return { x: a.reduce((s, u) => s + u.x, 0) / a.length, y: a.reduce((s, u) => s + u.y, 0) / a.length }; };
  const SKILL_FX = fx.skills = {
    /* воин */
    heroic: { melee: 1, mark: cut(.75, 2.6), hit: 'phys' },
    charge: { melee: 1, rush: 1, self: u => { for (let i = count(14); i > 0; i--) smoke(u.x + rnd(-18, 18), ground(u), 28, '#8a7350', rnd(-50, 50), rnd(-26, -4), .8); }, hit: 'phys', mark: u => ring(u.x, u.y, 10, u.r * 1.9, 'phys', .3, { w: 6 }), state: [['stun', 1.3]] },
    mortal: { melee: 1, mark: (u, c) => { slash(u.x, u.y, u.r * 3.1 * c, .85, 'blood', { w: u.r * .42, life: .4 }); }, hit: 'blood' },
    execute: { melee: 1, mark: (u, c) => { slash(u.x, u.y - 6, u.r * 3.5 * c, 1.45, 'phys', { w: u.r * .5, life: .42, bend: .16 }); after(.07, () => { burst(u.x, u.y, 'blood', 16, 280, { drop: true }); ring(u.x, u.y, 10, u.r * 2.1, 'blood', .4, { w: 7 }); }); fx.shake = .22; }, hit: 'blood' },
    whirlwind: { melee: 1, stay: 1, delay: .16, self: u => { act(.62, (g, k) => { const R = u.r * (1.4 + 2.6 * out3(k)), v = 1 - k * k; g.lineCap = 'round'; for (let j = 0; j < 3; j++) { const q = k * 15 + j * TAU / 3; for (let i = 0; i < 9; i++) { const e = q - i * .11; over(g); g.globalAlpha = v * (1 - i / 9) * .35; g.strokeStyle = '#4a4030'; g.lineWidth = 13 - i; g.beginPath(); g.ellipse(u.x, u.y + 4, R, R * .5, 0, e - .13, e); g.stroke(); add(g); g.globalAlpha = v * (1 - i / 9); g.strokeStyle = i < 3 ? '#ffffff' : '#ffe9bd'; g.lineWidth = 7 - i * .6; g.stroke(); } } }); for (let i = count(10); i > 0; i--) smoke(u.x + rnd(-24, 24), ground(u), 26, '#8a7350', rnd(-90, 90), rnd(-14, 0), .7); }, mark: cut(.2, 2.2), hit: 'phys' },
    thunder: { melee: 1, stay: 1, delay: .14, self: u => { wave('phys', 190, 16)(u); after(.08, () => wave('moon', 175, 7)(u)); act(.9, (g, k) => { g.save(); g.translate(u.x, ground(u)); g.scale(1, .42); over(g); g.globalAlpha = 1 - k; g.lineCap = 'round'; for (const [w, col] of [[7, '#160d05'], [2.4, '#bcd4ff']]) { g.strokeStyle = col; g.lineWidth = w; for (let i = 0; i < 9; i++) { const q = i * TAU / 9 + .3; g.beginPath(); g.moveTo(Math.cos(q) * 14, Math.sin(q) * 14); for (let j = 1; j < 5; j++) { const e = q + Math.sin(i * 5 + j * 3) * .22, d = 14 + j * 31 * out3(clamp(k * 4)); g.lineTo(Math.cos(e) * d, Math.sin(e) * d); } g.stroke(); } } g.restore(); }, { layer: 'under' }); fx.shake = .3; }, hit: 'phys', mark: u => burst(u.x, u.y, 'moon', 8, 180, { streak: true }) },
    /* паладин */
    judgement: { delay: .24, self: (u, id, t) => t.forEach(q => { const b = unit(q); act(.3, (g, k) => { const y = lerp(b.y - 150, b.y, k * k); add(g); img(g, glowT(PAL.holy[2]), b.x, y, 80, 80, 0, .9); over(g); img(g, hammerT, b.x, y, 54, 54, 2.4 - k * 1.6, 1); }); }), hit: 'holy' },
    hoj: { missile: 'hammer', size: 12, dur: .38, hit: 'phys', mark: u => { flash(u.x, u.y, u.r, 'holy', .35, 1.4); burst(u.x, u.y, 'holy', 14, 190); }, state: [['stun', 1.6]] },
    consecrate: { delay: .2, self: (h, id, t) => { const L = 1.9, u = middle(t), y = u.y + 24; rune(u.x, y, 150, 'holy', L, { star: 1 }); let acc = 0; act(L, () => {}, { step(a, dt) { acc += dt * 46 * fx.density; while (acc >= 1) { acc--; const q = rnd(0, TAU), d = Math.sqrt(Math.random()) * 140; part({ x: u.x + Math.cos(q) * d, y: y + Math.sin(q) * d * .42, vy: rnd(-90, -40), tex: puffT(pick([PAL.holy[1], PAL.holy[2]]), 1), s0: rnd(14, 26), s1: 5, life: rnd(.4, .8) }); } } }); }, mark: u => fx.tick(u.id, 'holy') },
    holylight: { cast: 'holy', hit: 'holy', mark: u => STATE.swirl(u.id, .9, 'holy') },
    divshield: { state: [['bubble', 2.2, 'holy']], mark: u => { flash(u.x, u.y, u.r, 'holy', .4, 1.6); ring(u.x, ground(u), 14, 90, 'holy', .5, { flat: .42 }); } },
    hammer: { cast: 'holy', missile: 'hammer', size: 15, dur: .36, hit: 'holy' },
    /* охотник */
    aimed: { cast: 'phys', missile: 'arrow', size: 14, dur: .24, hit: 'phys', mark: (u, c) => { ring(u.x, u.y, 8, u.r * 1.6 * c, 'phys', .3, { w: 5 }); burst(u.x, u.y, 'blood', 9, 200, { drop: true }); } },
    arcshot: { missile: 'arrow', pal: 'arcane', size: 12, dur: .3, hit: 'arcane' },
    multishot: { missile: 'arrow', size: 11, dur: .3, hit: 'phys' },
    serpent: { missile: 'arrow', pal: 'poison', size: 12, dur: .32, hit: 'poison', state: [['venom', 2.2]] },
    volley: { rain: 'arrow', cast: 'arcane' },
    freezetrap: { delay: .3, self: (u, id, t) => t.forEach(q => { const b = unit(q); rune(b.x, ground(b), 50, 'frost', .9); }), hit: 'frost', state: [['frozen', 1.6]] },
    /* разбойник */
    sinister: { melee: 1, mark: (u, c) => { slash(u.x, u.y, u.r * 2.4 * c, -.6, 'blood', { w: u.r * .24 }); }, hit: 'phys' },
    backstab: { melee: 1, behind: 1, mark: (u, c) => { slash(u.x, u.y, u.r * 2.5 * c, .8, 'phys', { w: u.r * .24, bend: .1 }); after(.05, () => slash(u.x, u.y, u.r * 2.5 * c, 2.35, 'phys', { w: u.r * .24, bend: .1 })); }, hit: 'blood' },
    eviscerate: { melee: 1, mark: (u, c) => { for (let i = 0; i < 3; i++) after(i * .06, () => slash(u.x, u.y + (i - 1) * u.r * .42, u.r * 2.7 * c, .25 - i * .25, 'blood', { w: u.r * .3, life: .36 })); }, hit: 'blood' },
    cheapshot: { melee: 1, hit: 'phys', mark: u => ring(u.x, u.y, 8, u.r * 1.5, 'phys', .26, { w: 6 }), state: [['stun', 1.6]] },
    vanish: { state: [['vanish', 1]] },
    deadlypoison: { melee: 1, mark: (u, c) => { slash(u.x, u.y, u.r * 2.4 * c, -.5, 'poison', { w: u.r * .26 }); }, hit: 'poison', state: [['venom', 2.2]] },
    /* жрец */
    smiteh: { cast: 'holy', hit: 'holy' },
    pws: { state: [['bubble', 2.2, 'frost']], mark: u => { flash(u.x, u.y, u.r, 'holy', .4, 1.2); ring(u.x, u.y, u.r * 2, u.r * 1.2, 'holy', .3, { w: 4 }); } },
    prayer: { cast: 'holy', self: u => { rune(u.x, ground(u), 70, 'holy', 1, { star: 1 }); wave('holy', 170, 10)(u); }, delay: .15, mark: u => { pillar(u.x, ground(u), u.r * 1.1, 170, 'holy', .6); STATE.swirl(u.id, .9, 'holy'); } },
    mindblast: { cast: 'shadow', hit: 'shadow', mark: (u, c) => { for (let i = 0; i < 3; i++) after(i * .07, () => ring(u.x, u.y - u.r * .2, u.r * 1.7 * c, u.r * .3, 'shadow', .3, { w: 5 })); } },
    mindflay: { beam: 'shadow', mark: u => fx.tick(u.id, 'shadow') },
    pscream: { self: u => { flash(u.x, u.y, u.r * 1.3, 'shadow', .4); wave('shadow', 380, 20, .8)(u); after(.12, () => wave('shadow', 330, 10, .8)(u)); }, delay: .22, state: [['fear', 1.7]] },
    /* маг */
    fireball: { cast: 'fire', missile: 'fire', size: 12, hit: 'fire', state: [['burn', 1.8]] },
    frostbolt: { cast: 'frost', missile: 'frost', size: 12, dur: .4, hit: 'frost', state: [['chill', 1.8]] },
    frostnova: { self: u => { wave('frost', 380, 20, .8)(u); after(.07, () => wave('frost', 330, 9, .8)(u)); flash(u.x, u.y, u.r * 1.2, 'frost', .35); burst(u.x, ground(u) - 8, 'frost', 26, 340, { shard: true, grav: 60 }); fx.shake = .2; }, delay: .2, state: [['frozen', 2]] },
    missiles: { cast: 'arcane', missile: 'arcane', shots: 5, size: 8, dur: .4, hit: 'arcane' },
    blizzard: { cast: 'frost', rain: 'ice', state: [['chill', .7]] },
    polymorph: { cast: 'arcane', mark: u => { flash(u.x, u.y, u.r, 'arcane', .35, 1); for (let i = count(18); i > 0; i--) { const a = rnd(0, TAU), v = rnd(20, 110); smoke(u.x, u.y, rnd(28, 46), pick(['#e8dcf4', '#c9b4e8']), Math.cos(a) * v, Math.sin(a) * v, rnd(.5, .9)); } burst(u.x, u.y, 'arcane', 12, 150, { grav: -20 }); } },
    /* чернокнижник */
    shadowbolt: { cast: 'shadow', missile: 'shadow', size: 12, dur: .42, hit: 'shadow' },
    corruption: { cast: 'shadow', mark: u => { ring(u.x, u.y, u.r * 1.9, u.r * .5, 'shadow', .4, { w: 6 }); burst(u.x, u.y, 'fel', 12, 110, { grav: -40 }); }, state: [['shade', 2.2]] },
    drainlife: { beam: 'fel', back: 1, mark: u => fx.tick(u.id, 'fel') },
    immolate: { cast: 'fire', mark: u => { pillar(u.x, ground(u), u.r * 1.3, 95, 'fire', .5); for (let i = count(20); i > 0; i--) flame(u.x + rnd(-1, 1) * u.r, ground(u), rnd(18, 32), rnd(-10, 10), rnd(-190, -80)); }, hit: 'fire', state: [['burn', 2.2]] },
    rainfire: { cast: 'fire', rain: 'fire' },
    deathcoil: { missile: 'skull', size: 13, dur: .45, arc: .12, hit: 'fel', state: [['fear', 1.5]] },
    /* друид */
    wrath: { cast: 'nature', missile: 'nature', size: 11, dur: .4, hit: 'nature' },
    starfire: { cast: 'moon', self: (u, id, t) => t.forEach(q => { const b = unit(q); act(.24, (g, k) => { add(g); img(g, starT('#ffffff'), b.x + (1 - k) * 46, lerp(b.y - 300, b.y, k), 74, 74, k * 3, 1); img(g, glowT(PAL.moon[2]), b.x + (1 - k) * 46, lerp(b.y - 300, b.y, k), 90, 90, 0, 1); }); }), delay: .22, hit: 'moon' },
    entangle: { cast: 'nature', mark: u => { ring(u.x, ground(u), 60, 20, 'nature', .4, { flat: .42 }); burst(u.x, ground(u), 'nature', 12, 150, { leaf: true }); }, state: [['roots', 2]] },
    htouch: { cast: 'nature', mark: (u, c) => { pillar(u.x, ground(u), u.r * 1.3 * c, 150, 'nature', .55); flash(u.x, u.y, u.r * .8, 'nature', .35, .9); STATE.swirl(u.id, 1, 'nature'); } },
    maul: { melee: 1, mark: (u, c) => claws(u.x, u.y, u.r * 1.25 * c, 1, 'blood'), hit: 'blood' },
    hurricane: { cast: 'nature', rain: 'storm', mark: u => burst(u.x, u.y, 'moon', 7, 150, { streak: true }) }
  };
  return fx;
}
