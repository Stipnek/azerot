  const LVL = { growth: 1.06, base: 10, heroPen: 0.10, foePen: 0.14, heroAdv: 0.03, foeWeak: 0.08 };
  function lvlFactor(l) { return Math.pow(LVL.growth, l - LVL.base); }
  /* Общая кривая силы врагов по уровню врага (23 ноября): на 1 уровне ХП и атака ниже, к уровню full плавно выходят на 1.0.
     Одинакова для всех видов врагов, элиты и боссов; не зависит от класса героя, умений и квеста. */
  const ENEMY_CURVE = { full: 15, hp: 0.45, atk: 0.40, pow: 2 };
  /* BAL-04 (26 ноября): одиночные бои героя (соло-квесты, цели квестов, засады) на уровнях 1–14 по правилу владельца:
     обычный враг умирает за 3–5 ударов, бой с двумя врагами того же уровня без снаряжения стоит около половины ХП,
     с тремя нужен перевес по уровню или снаряжение. Множители — по уровню врага, индекс 0 = 1 уровень; с уровня full — 1.0; enabled: false возвращает общую кривую.
     Групповые бои, подземелья и манекены по-прежнему используют общую кривую ENEMY_CURVE. */
  const SOLO_ENEMY_CURVE = { enabled: true, full: 15,
    /* PLAY-11: с умением с 1 уровня враг 1 уровня ставится как на 2-м (было hp 0.50 / atk 0.65 под одну автоатаку). */
    hp:  [1.55, 1.30, 1.35, 1.35, 1.30, 1.30, 1.20, 1.15, 1.10, 1.00, 1.00, 0.95, 0.90, 0.90],
    /* SLOT-01 PR 2 (владелец 2026-12-11): цели BAL-04/05 считаются в эталонном наборе уровня — лучшие реальные вещи класса на этом уровне
       (награды квестов LOOT-01 + белые вещи торговца + стартовый комплект; scripts/lib_reference_gear.cjs), а не в стартовом комплекте.
       Атака подобрана scripts/sim_campaign.cjs --ref-gear: два врага уровня героя ≈ половина ХП, худший класс выигрывает ≥75%,
       и путь кампании (sim_campaign --only campaign) проходим. 1–5 уровни не тронуты: вещей там почти нет (эталон ≈ стартовый комплект),
       а учебные бои новичка должны оставаться проходимыми (test_new_player_path_browser.py). Было: 1.20, 2.20, 2.30, 2.30, 2.30, 2.30, 2.20, 2.20, 2.20, 2.20, 2.00, 1.90, 1.90, 1.90.
       Пересчитать после LOOT-03/04/05. Отчёт docs/evidence/slot-01/enemy-tuning-2026-12-11.md. */
    atk: [1.20, 2.20, 2.30, 2.30, 2.30, 2.65, 3.40, 3.20, 2.75, 2.65, 2.90, 2.90, 2.60, 2.40] };
  /* BAL-05 (владелец, 27 ноября): правило одиночных боёв действует на всех уровнях, а не только на 1–14 —
     один враг лёгкий, два того же уровня без снаряжения ≈ половина ХП, три — только со снаряжением или перевесом в уровнях.
     С уровня full множители берутся из опорных точек [уровень, ХП, атака] с линейной интерполяцией; после последней точки — как в ней.
     Замерено scripts/sim_campaign.cjs на врагах зон 15–35; выше 35 контента нет, значения последней точки. */
  /* SLOT-01 PR 2 (2026-12-11): атака с 15 уровня пересчитана в эталонном наборе уровня (см. выше); было [[15, 1.00, 1.30], [17, 1.00, 1.50], [20, 1.00, 1.75]].
     Выше 35 контента нет: значения последней точки. */
  SOLO_ENEMY_CURVE.high = [[15, 1.00, 2.40], [17, 1.00, 2.50], [20, 1.00, 2.60], [25, 1.00, 3.00], [30, 1.00, 3.10], [35, 1.00, 3.20]];
  /* BAL-06 (владелец, 27 ноября): групповые задания (не подземелья) рассчитаны на троих героев уровня задания —
     втроём бой обычный, вдвоём практически невозможен, если спутник не сильный эпический/легендарный, а главный герой не прокачан и не одет.
     Базовая сила врагов групповых заданий различалась в 90 раз (три слабых скелета против босса с охраной), поэтому каждому заданию
     задаётся один бюджет силы (groupBudget) и приводится к target (по размеру задания, 3 или 5);
     ХП и атака умножаются на одинаковый коэффициент в пределах [min, max]. Для заданий с целями считается средний враг текущего боя
     × packSize (размер полного боя за целями), поэтому неполный последний бой слабее полного. */
  /* Поверх бюджета — поправка по уровню points [уровень, ХП, атака] (рост набора умений героев). enabled: false возвращает прежние групповые бои.
     Замерено scripts/sim_campaign.cjs (раздел 3). */
  const GROUP_ENEMY_CURVE = { enabled: true, target: { 3: 1300000, 5: 2400000 }, single: 0.8, min: 0.75, max: 12, points: [[1, 2.70, 2.70], [6, 2.50, 2.50], [8, 1.60, 1.60], [13, 1.25, 1.25], [16, 1.10, 1.10]],
    /* Поправка отдельных заданий поверх формулы (умения врагов формула не видит): подобрана scripts/sim_campaign.cjs --calibrate так, чтобы
       трое героев уровня задания (главный + защитник + лекарь, без снаряжения) выигрывали самый трудный полный бой задания примерно в 9 случаях из 10.
       2026-12-09: групповые задания с целями — бой с 5 врагами (packSize 5); вне цели оказался только cl_worgen3 (5 «Порченых», 68%) — 0.89 → 0.82 (--calibrate, N=20); отчёт docs/evidence/feedback-2026-12-09/group-pack5-sim.md. */
    tune: { cl_emb10: 1.07, cl_emb15: 0.97, cl_emb7: 0.98, cl_emb9: 0.99, cl_grave3: 0.88, cl_stalvan13: 0.96, cl_stars3: 0.85, cl_stars4: 1.18, cl_sven15: 1.02, cl_sven8: 0.84, cl_totem: 0.97, cl_watch1: 0.83, cl_watch2: 0.98, cl_watch3: 1.09, cl_worgen1: 0.84, cl_worgen2: 0.84, cl_worgen3: 0.82, db4: 0.96, garrick: 0.91, gnolls: 0.83, goldtooth: 0.93, hogger: 0.57, manhunt: 0.92, princess: 0.94, rr_fangore: 0.84, rr_gath: 1.10, rr_howler: 0.88, rr_morganth: 0.81, rr_shadow: 0.95, rr_tharil: 1.01, wf_coast2: 0.79, wf_militia2: 0.94, wf_militia3: 0.77, wf_silk: 0.92 } };
  function curvePoints(points, level, kind) {
    const i = kind === 'hp' ? 1 : kind === 'atk' ? 2 : 0;
    if (!i || !Array.isArray(points) || !points.length || !Number.isFinite(level)) return 1;
    let v = points[points.length - 1][i];
    if (level <= points[0][0]) v = points[0][i];
    else for (let k = 1; k < points.length; k++) if (level <= points[k][0]) { const a = points[k - 1], b = points[k], t = (level - a[0]) / (b[0] - a[0]); v = a[i] + (b[i] - a[i]) * t; break; }
    return Number.isFinite(v) && v > 0 ? v : 1;
  }
  function isGroupFight(enc) { return !!enc && enc.size >= 3 && enc.type !== 'dungeon' && enc !== ENCOUNTERS.test; }
  function isSoloFight(enc) { return !!enc && enc.size === 1 && enc.type !== 'dungeon' && enc !== ENCOUNTERS.test; }
  /* Бюджет = урон, который отряд врагов успевает нанести, пока его убивают по одному, начиная с самого слабого: сумма атаки_i × (ХП врагов 1..i).
     Один враг: ХП × атака; три одинаковых по трети — 2/3 от этого, потому что погибшие уже не бьют. */
  function groupBudget(enc) {
    /* Учебные манекены (обучение «Первая совместная тренировка» с первым спутником) бюджет не получают. */
    const g = GROUP_ENEMY_CURVE, list = (enc.enemies || []).filter(function (k) { return !/dummy/i.test(k); }).map(function (k) { return ENEMIES[k]; }).filter(function (d) { return d && d.hp < 1e8 && !/dummy/.test(d.ai || ''); });
    const target = g.target[enc.size >= 5 ? 5 : 3];
    if (!list.length || !(target > 0)) return null;
    let dmg = 0;
    if (Number.isInteger(enc.packSize) && enc.packSize > 0) {
      const n = enc.packSize, hp = list.reduce(function (s, d) { return s + d.hp; }, 0) / list.length, atk = list.reduce(function (s, d) { return s + d.atk; }, 0) / list.length;
      dmg = atk * hp * n * (n + 1) / 2;
    } else {
      let hp = 0; list.slice().sort(function (a, b) { return a.hp - b.hp; }).forEach(function (d) { hp += d.hp; dmg += d.atk * hp; });
    }
    if (list.length === 1 && !(enc.packSize > 1)) dmg *= g.single; /* одиночного врага отряд бьёт всем составом без потерь на разделение — он слабее своего бюджета */
    return dmg > 0 ? Math.max(g.min, Math.min(g.max, Math.sqrt(target / dmg))) : 1;
  }
  /* Множитель группового задания для ХП или атаки врагов: бюджет × поправка по уровню; 1 вне групповых заданий. */
  function groupCurve(enc, kind, key) {
    const g = GROUP_ENEMY_CURVE; if (!g.enabled || !isGroupFight(enc)) return 1;
    const t = key && Object.prototype.hasOwnProperty.call(g.tune, key) && g.tune[key] > 0 ? g.tune[key] : 1;
    const f = groupBudget(enc); if (f === null) return 1;
    return f * curvePoints(g.points, enc.level, kind) * t;
  }
  /* Полный множитель врагов боя по кривым (общая или одиночная × групповая) — для боя и для сводки врагов в интерфейсе. */
  function encounterCurve(enc, kind, key) { if (!enc) return 1; return enemyCurve(enc.level, kind, isSoloFight(enc)) * groupCurve(enc, kind, key); }
  function enemyCurve(level, kind, solo) {
    if (solo && SOLO_ENEMY_CURVE.enabled) {
      const sc = SOLO_ENEMY_CURVE, row = sc[kind];
      if (!Number.isFinite(level) || !row) return 1;
      if (level >= sc.full) return curvePoints(sc.high, level, kind);
      const v = row[Math.max(0, Math.min(row.length - 1, Math.round(level) - 1))];
      return Number.isFinite(v) && v > 0 ? v : 1;
    }
    const c = ENEMY_CURVE, start = c[kind];
    if (!Number.isFinite(level) || level >= c.full) return 1;
    const t = Math.max(0, (level - 1) / (c.full - 1)), s = Math.pow(t, c.pow);
    return start + (1 - start) * s;
  }
  /* Промах по цели выше уровнем (Классика 1.12, упрощённо): +1 ур. 2%, +2 ур. 4%, +3 ур. 15%, дальше +11% за уровень, +10 и больше — 100% (решение 16 ноября) */
  const LVL_MISS = [0, 0.02, 0.04, 0.15, 0.26, 0.37, 0.48, 0.59, 0.70, 0.81, 1];
  function lvlMiss(d) { return d <= 0 ? 0 : d >= 10 ? 1 : LVL_MISS[d]; }
  function heroDmgMod(d) { return d > 0 ? Math.max(0.45, 1 - LVL.heroPen * d) : Math.min(1.25, 1 + LVL.heroAdv * -d); }
  function foeDmgMod(d) { return d > 0 ? 1 + LVL.foePen * d : Math.max(0.65, 1 - LVL.foeWeak * -d); }
