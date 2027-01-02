  /* Автоатака: базовый удар героя перед умением, вне слотов умений, нажимать не нужно.
     У ближнего боя удар оружием, у дальнего жезлом (ванд) или луком. Числа ориентировочные, баланс потом. */
  const AUTO_MULT = 0.2;
  /* Временная компенсация общего урона после урезания автоатак: атака всех героев ×1,35 (снимется при общем проходе баланса). */
  const ATKMUL = 1.35;
  const AUTO_DEFAULT = { name: AUTO_NAME.melee, icon: '🗡️', type: 'phys' };
  const AUTO = {
    warrior: { name: AUTO_NAME.melee, icon: '🗡️', type: 'phys' },
    paladin: { name: AUTO_NAME.melee, icon: '🔨', type: 'phys' },
    rogue: { name: AUTO_NAME.melee, icon: '🔪', type: 'phys' },
    druid: { name: AUTO_NAME.melee, icon: '🪵', type: 'phys' },
    hunter: { name: AUTO_NAME.shot, icon: '🏹', type: 'phys', ranged: true },
    mage: { name: AUTO_NAME.wand, icon: '🪄', type: 'magic', ranged: true },
    priest: { name: AUTO_NAME.wand, icon: '🪄', type: 'magic', ranged: true },
    warlock: { name: AUTO_NAME.wand, icon: '🪄', type: 'magic', ranged: true },
  };
  function autoOf(cls, spec) { if (!spec && (cls === 'mage' || cls === 'priest' || cls === 'warlock')) return TRAINING_STAFF; /* PLAY-11: учебный набор (spec null) */ const c = CLASSES[cls], sp = c && c.specs[spec]; return (sp && sp.auto) || AUTO[cls] || AUTO_DEFAULT; }
  /* Bug hunt 2026-11-28, finding 1.1 (PLAY-11, PLAY-19): spell casters whose auto-attack is a melee staff (training mage, priest,
     warlock and druid; Balance and Restoration druids) stay at range. On their turn they cast; the staff swing (melee) happens
     only on a turn with no spell cast, e.g. out of mana. A root then stops only that swing, not the spells; nets target melee heroes. */
  /* Решение 5 (Classic): у мага, жреца и чернокнижника дальняя автоатака — только с жезлом (выстрел перед заклинанием каждый ход, 170);
     без жезла — удар посохом вблизи и только в ход без заклинания (casterTurn). */
  function heroAuto(h) {
    const a = autoOf(h.cls, h.spec);
    if (h.pet || !h.classic || ['mage', 'priest', 'warlock'].indexOf(h.cls) === -1) return a;
    return hasWand(h) ? (a.ranged ? a : AUTO[h.cls]) : TRAINING_STAFF;
  }
  /* Заклинатель (маг, жрец, чернокнижник, друид вне облика зверя): ход — заклинания, свободное время — жезл или посох (casterTurn). */
  function spellCaster(h) { return !!h && !h.pet && (['mage', 'priest', 'warlock'].indexOf(h.cls) !== -1 || (h.cls === 'druid' && !h.beast)); }
  function casterStaff(h) {
    if (!h || h.pet || heroAuto(h).ranged) return false;
    return h.cls === 'mage' || h.cls === 'priest' || h.cls === 'warlock' || (h.cls === 'druid' && !h.beast);
  }
  /* Часы хода (владелец 2026-12-13, дизайн STAT-01 раздел 23; шаг 0,5 с, живой бой — владелец 2026-12-25): ход героя — CLASSIC.TURN_SECONDS секунд на «часах хода» h.clock.
     Заклинание стоит своё время произнесения ранга Classic (канал — свою длительность), мгновенное — глобальную перезарядку: 1,5 с,
     у умений на энергии — 1 с (разбойник, кошка). Действие можно начать, пока часы меньше хода; что не уместилось — долг следующего хода
     (эффект — сразу, решение владельца). Перезарядки Classic в секундах идут по тем же часам (h.cd хранит остаток в ходах, дробный;
     в окне боя — с округлением вверх); у умений без числа Classic — прежние ходы (×6 с). Белые удары и выстрелы жезлом идут во время,
     не занятое кастами; мгновенные умения замах не останавливают. */
  const TURN_SEC = CLASSIC.TURN_SECONDS;
  const GCD = Object.freeze({ base: 1.5, energy: 1 });
  /* Без глобальной перезарядки (Classic): Кровавая ярость; «следующее заклинание» Внутреннего сосредоточения и Божественного
     одобрения (в Classic их ставят в один макрос с заклинанием); Ярость берсерка — как раньше «не тратит ход». */
  const OFF_GCD = Object.freeze(['bloodrage', 'berserkerrage', 'shieldblock', 'innerfocus', 'divinefavor', 'arcpower', 'combustion', 'pom', 'coldsnap', 'counterspell', 'evasion', 'sprint', 'vanish', 'coldblood', 'premeditation', 'riposte', 'natswift', 'roar', 'bearenrage', 'bearcharge', 'prowl', 'tigersfury',
    'taunt', 'charge', 'intercept', 'concussion', 'laststand', 'judgement', 'bwrath', 'rapidfire', 'feign', 'deterrence', 'powerinf', 'amplify', 'feldom', 'sacrifice']); /* вторая строка — spell_template VMaNGOS 1.12, StartRecoveryTime 0 (2026-12-23) */ /* разбойник (224): те же данные клиента */ /* маг (226): SpellCategories Classic Era — StartRecoveryCategory 0 */
  /* «На следующий замах» (Classic: Удар героя, Рассекающий удар, Трёпка, Удар ящера): без глобальной перезарядки, заменяют ближайший белый
     удар — за ход не больше одного на замах (перезарядка = скорость оружия), замененный замах не идёт в белые удары (swingDebt) и не даёт ярости. */
  const NEXT_SWING = Object.freeze(['heroicstrike', 'cleave', 'maul', 'raptor']);
  function mainSpeed(h) { const c = h.classic; if (!c) return CLASSIC.UNARMED.speed; if (c.form) return CLASSIC.FERAL_SPEED[c.form]; return c.main && !disarmed(h) ? c.main.speed : CLASSIC.UNARMED.speed; } /* разоружён врагом Classic (165) */
  /* Задержка каста при ударе (Spell::Delayed, MaNGOS Zero: 1,0 с, затем на 0,2 с меньше за каждый удар, не меньше 0,2 с). */
  function pushbackDelay(hits) { let d = 0; for (let i = 0; i < hits; i++) d += Math.max(0.2, 1 - 0.2 * i); return d; }
  /* Умения ярости и энергии (хвост Х16): перезарядка и время произнесения Classic в секундах (src/generated/classic-cooldowns.json,
     scripts/build_classic_data.py, подсказки Wowhead Classic) — для часов хода они то же, что ранг заклинания с маной. */
  const CLASSIC_COOLDOWNS = __AZEROT_DATA_CLASSIC_COOLDOWNS__;
  function classicRankOf(h, skill) { skill = (SKILLS[skill] || {}).rankOf || skill; /* ульта — ранг своего заклинания (237) */ const d = CLASSIC_SPELLS[skill]; return d ? CLASSIC.spellRank(d.ranks, h.level || 1) : CLASSIC_COOLDOWNS[skill] || null; }
  function castSeconds(h, skill) { const r = classicRankOf(h, skill); return r ? (skill === 'revivepet' ? -3 * ((h.wt && h.wt.imprevive) || 0) : skill === 'slam' ? -0.1 * ((h.wt && h.wt.impslam) || 0) : 0) + priestCast(h, skill, druidCast(h, skill, mageCast(h, skill, warlockCast(h, skill, r.cast || 0), r), r)) * (r.channel ? 1 : 1 + castSlow(h)) : (SKILLS[skill].cast || 0) * (1 + castSlow(h)); } /* SKILLS.cast — каст ульты (237) */ /* таланты и Транс Тьмы чернокнижника (229), таланты и Присутствие разума мага (226), таланты друида (223) */
  /* Каст дольше от проклятий врагов Classic (Проклятие ока: +20%, SPELL_AURA_MOD_CASTING_SPEED; канал не меняется). */
  function castSlow(h) { return (h.effects || []).reduce(function (a, x) { return x.kind === 'castslow' ? a + x.amt : a; }, 0); }
  function actionSeconds(h, skill) {
    if (OFF_GCD.indexOf(skill) !== -1 || NEXT_SWING.indexOf(skill) !== -1) return 0;
    return Math.max(Object.prototype.hasOwnProperty.call(ENERGY_COST, skill) || skill === 'feralfire' ? GCD.energy : GCD.base, castSeconds(h, skill));
  }
  /* Перезарядка умения в ходах: Classic (секунды ранга / 6), без числа Classic — ходы игры. */
  function cdTurns(h, skill) { const r = classicRankOf(h, skill); return r && r.cd !== undefined ? r.cd / TURN_SEC : (SKILLS[skill].cd || 0) * ROUND_TURNS; }
  /* Перезарядка умения для окна умений и подсказок — тот же источник, что cdTurns: секунды Classic (у всех рангов одна) или ходы игры. */
  function skillCooldown(skill) { const d = CLASSIC_SPELLS[skill], r = d && d.ranks ? d.ranks[0] : CLASSIC_COOLDOWNS[skill]; return r && r.cd !== undefined ? { sec: r.cd } : { turns: (SKILLS[skill] && SKILLS[skill].cd) || 0 }; }
  /* Талант укорачивает Classic-перезарядку на sec секунд (Улучшенный ментальный крик −2 с за ранг и т. п.). */
  function cdCut(h, skill, sec) { h.cd[skill] = Math.max(0, (h.cd[skill] || 0) - sec / TURN_SEC); }
  function cdTick(h, sec) { if (!(sec > 0)) return; if (comboFighter(h) && h.maxEnergy) energyTick(h, sec); /* энергия тиками (222) */ Object.keys(h.cd).forEach(function (k) { if (h.cd[k] > 0 && h.cd[k] < 900) { h.cd[k] -= sec / TURN_SEC; if (h.cd[k] < 1e-6) h.cd[k] = 0; } }); }
  function clocked(h) { return !!h && h.inTurn && h.side === 'hero' && !h.pet && !h.dummy; }
  function turnLeft(h) { return TURN_SEC - (h.clock || 0); }
  /* Секунды до конца круга героя (3 хода по 2 с): окно, на которое ИИ планирует остаток времени и энергии. */
  function roundLeft(h) { return (ROUND_TURNS - 1 - (Math.max(1, h.turnNo || 1) - 1) % ROUND_TURNS) * TURN_SEC + turnLeft(h); }
  /* Герой нарочно не бьёт (Парализующий удар разбойника, ожидание танка). */
  function heroHeld(h) { return (h.holdSec || 0) > (h.clock || 0) + 1e-9; }
  /* Каст длиннее остатка хода (короткие ходы, владелец 2026-12-25): герой начинает его и ходит дальше, когда каст кончится; урон и лечение —
     в конце, как в Classic. Удары по герою задерживают каст (Spell::Delayed), оглушение, немота и запрет школы сбивают. use бросает CAST_HOLD — ход ИИ
     кончается; в секунду конца каста ИИ выбирает снова, но доступно только это заклинание (castElse): цель — нынешняя. */
  const CAST_HOLD = { castHold: true };
  function castElse(h, skill) { return !!h.castReady && h.castReady !== skill || h.inTurn && !!h.swingNow !== (NEXT_SWING.indexOf(skill) !== -1); } /* swingNow — секунда замаха: только «на следующий замах» (swingsTo) */
  function castHold(st, h, skill) {
    if (h.castReady === skill) return false;
    if (h.castReady) castDrop(h);
    const cast = castSeconds(h, skill); if (!(cast > 0) || isChannel(h, skill)) return false;
    if (struckBefore(h)) h.pushNow = 0;
    const n = h.pushNow === true ? 1 : h.pushNow || 0, end = h.clock + cast + (n ? Math.min(cast, pushbackDelay(n)) : 0);
    if (end <= TURN_SEC + 1e-9) return false;
    h.casting = { skill: skill, start: h.clock, end: end, cast: cast, hits: n }; h.pushNow = 0; h.effAt = h.clock;
    if (h.swingAt !== undefined) h.swingAt = Math.max(h.swingAt, h.clock) + cast;
    emit(st, { t: 'cast', id: h.id, skill: skill, end: Math.round(heroSecAhead(h, end) * 1000) / 1000 });
    cdTick(h, TURN_SEC - h.clock); h.clock = TURN_SEC;
    return true;
  }
  /* Classic задерживает только идущий каст (Spell::Delayed): удар, полученный раньше его начала, не считается. */
  function struckBefore(h) { return h.struckAt !== undefined && h.struckAt <= heroSecAhead(h, h.clock) + 1e-9; }
  /* Каст сбит: оглушение, немота, прерывание врага (165). */
  function castCut(st, h) { const c = h.casting; if (!c) return; emit(st, { t: 'castEnd', id: h.id, skill: c.skill, cut: true }); log(st, h.name + ': «' + SKILLS[c.skill].name + '» прервано', 'bad'); castDrop(h); }
  function castDrop(h) { if (h.stats && h.casting) h.stats.castLost = (h.stats.castLost || 0) + 1; h.casting = null; h.castReady = null; }
  function castKeep(h, s) {
    const T = h.wt || {};
    return h.cls === 'warlock' ? warlockKeepChance(h, s) : h.cls === 'mage' ? mageKeepChance(h, s) : h.cls === 'druid' ? druidKeepChance(h, s) : h.cls === 'priest' && ['lesserheal', 'pheal', 'greatheal', 'flashheal', 'prayer'].indexOf(s) !== -1 ? 0.35 * (T.healfocus || 0) :
      h.cls === 'paladin' && (s === 'holylight' || s === 'flash') ? 0.14 * (T.spiritualfocus || 0) : 0;
  }
  /* Начало хода: каст идёт дальше. */
  function castRun(st, h) {
    const c = h.casting; if (!c) return;
    if (h.hp <= 0 || stunned(h) || stunCover(h) > 0 || h.cd[c.skill] > 0 || c.skill !== 'r_escape' && h.effects.some(function (f) { return f.kind === 'silence'; })) { castCut(st, h); return; }
    const keep = castKeep(h, c.skill);
    for (; (h.pushback | 0) > 0; h.pushback--) { if (keep && st.rnd() < keep) continue; const d = Math.max(0.2, 1 - 0.2 * c.hits); c.end += d; c.hits++; if (h.swingAt !== undefined) h.swingAt += d; }
    const to = Math.min(TURN_SEC, c.end); cdTick(h, Math.max(0, to - h.clock)); h.clock = Math.max(h.clock, to);
    if (c.end <= TURN_SEC + 1e-9) h.castReady = c.skill;
  }
  /* Начало хода героя: часы — с долга прошлого хода. */
  /* Оглушение короче хода (умения врагов Classic, 165) отнимает у героя начало хода: часы — с конца оглушения, белые удары — тоже. */
  function heroClockStart(st, h) {
    if (h.chan) chanHits(st, h); h.clock = h.debt || 0; h.debt = 0; h.inTurn = true; h.turnStep = 0; h.turnNo = (h.turnNo || 0) + 1; h.swingAt = h.swingAt || 0;
    const sc = stunCover(h) * TURN_SEC;
    if (sc > 1e-9 && sc < TURN_SEC - 1e-9) { h.clock = Math.max(h.clock, sc); h.swingAt = Math.max(h.swingAt, sc); }
    h.effAt = Math.min(h.clock, TURN_SEC); /* канал длиннее хода: секунда боя не забегает за этот ход (125) */ if (h.chan) { chanRun(st, h, Math.min(TURN_SEC, h.clock)); h.effAt = Math.min(h.clock, TURN_SEC); } /* цели нет — время канала вернулось */
    castRun(st, h);
  }
  /* Конец хода: свободное время уходит на перезарядки, лишнее — в долг. */
  function heroClockEnd(h) { if (!h.inTurn) return; if (h.casting) { h.casting.start -= TURN_SEC; h.casting.end -= TURN_SEC; } h.swingAt = Math.max(0, (h.swingAt || 0) - TURN_SEC); h.holdSec = Math.max(0, (h.holdSec || 0) - TURN_SEC); if (h.manaAgo !== undefined) h.manaAgo += TURN_SEC; if (h.chan) { h.chan.start -= TURN_SEC; h.chan.end -= TURN_SEC; } /* канал идёт дальше: время — от начала следующего хода */ if (h.secBase !== undefined) h.secBase += TURN_SEC * h.secRate; /* и секунда боя (125) */ const left = turnLeft(h); if (h.stats) { h.stats.turnSec = (h.stats.turnSec || 0) + TURN_SEC; h.stats.idleSec = (h.stats.idleSec || 0) + Math.max(0, left); } if (left > 0) cdTick(h, left); else h.debt = -left; h.clock = TURN_SEC; h.inTurn = false; }
  /* Действие героя занимает время хода (из use()). Каст со временем у бойца ближнего боя занимает и время замаха (swingDebt). */
  function spendTime(h, skill) {
    if (h.castReady === skill) { /* каст кончился: время уже прошло (castHold, castRun) */
      const c = h.casting, rest = Math.max(0, GCD.base - c.cast); h.casting = null; h.castReady = null;
      h.pushMul = 1; h.chanAt = h.effAt = h.effEnd = h.clock; h.cd[skill] = cdTurns(h, skill) || 0; cdTick(h, rest); h.clock += rest;
      h.actSec = (h.actSec || 0) + c.cast + rest; h.actCount = (h.actCount || 0) + 1; h.lastSec = c.cast + rest; return;
    }
    let sec = actionSeconds(h, skill);
    const cast = castSeconds(h, skill), r = classicRankOf(h, skill), channel = !!(r && r.channel);
    h.pushMul = 1; h.chanAt = h.clock;
    h.effAt = h.clock; h.effEnd = h.clock + (cast > 0 && !channel ? cast : 0); /* секунда боя: начало действия и конец каста (125, use) */
    if (cast > 0 && struckBefore(h)) h.pushNow = 0;
    if (h.pushNow && cast > 0) { /* удары между ходами задерживают первый каст хода (канал — укорачивают: последние тики пропадают, время возвращается) */
      const d = Math.min(cast, pushbackDelay(h.pushNow === true ? 1 : h.pushNow));
      if (channel) { h.pushMul = Math.max(0, 1 - d / cast); sec = Math.max(GCD.base, cast - d); } else { sec += d; h.effEnd += d; }
      h.pushNow = 0;
    }
    const swing = NEXT_SWING.indexOf(skill) !== -1, cd = cdTurns(h, skill) || 0;
    if (swing) h.swingAt = (h.swingAt || 0) + autoSwingSec(h);
    if (cast > 0) { cdTick(h, sec); h.cd[skill] = cd; } else { h.cd[skill] = cd; cdTick(h, sec); }
    h.clock += sec;
    if (cast > 0) h.swingAt = Math.max(h.swingAt || 0, h.effAt) + cast;
    h.actSec = (h.actSec || 0) + sec; h.actCount = (h.actCount || 0) + 1; h.lastSec = sec;
  }
  /* Канал (владелец 2026-12-13, карточка Г и хвост Х18(а), «по тикам»): эффект приходит тиками за время канала, как в Classic, — не весь
     в момент каста. Тиков — по рангу Classic (over.ticks: Ураган 10, Чародейские стрелы 5), без числа — по одному в секунду (Пытка разума 3).
     Тики идут в ходы самого героя, каждый в свою секунду. Удар по герою во время канала укорачивает его (Spell::DelayedChannel,
     1,0 с, затем на 0,2 с меньше), оглушение и страх обрывают; tick(f) получает долю f = 1/тиков и возвращает false, если цели больше нет. */
  function chanTicks(h, skill) { const r = classicRankOf(h, skill); return (r && r.over && r.over.ticks) || Math.max(1, Math.round(castSeconds(h, skill))); }
  function channel(st, h, skill, tick) {
    const n = chanTicks(h, skill), dur = castSeconds(h, skill), keep = h.pushMul === undefined ? 1 : h.pushMul;
    h.pushMul = 1; /* укороченный канал теряет последние тики, а не силу каждого */
    if (!clocked(h) || !(dur > 0)) { for (let i = 0; i < n; i++) if (tick(1 / n) === false) break; return; }
    const s = SKILLS[skill] || {}, start = h.chanAt || 0;
    h.chan = { skill: skill, name: s.name, icon: s.icon, n: n, k: 0, start: start, dur: dur, end: start + dur * keep, hits: 0, tick: tick };
    emit(st, { t: 'chan', id: h.id, on: h.aimed && h.aimed.skill === skill ? h.aimed.id : undefined, skill: skill, name: s.name, icon: s.icon, dur: dur, left: dur * keep, end: Math.round(heroSecAhead(h, h.chan.end) * 1000) / 1000 }); /* end — секунда боя конца канала (125) */
    chanRun(st, h, Math.min(TURN_SEC, h.chan.end));
  }
  /* Тики канала до времени upTo (секунды хода героя). */
  function chanRun(st, h, upTo) {
    const c = h.chan; if (!c) return;
    const at = function (k) { return c.start + k * c.dur / c.n; };
    if (h.hp <= 0 || h.effects.some(function (f) { return f.kind === 'stun'; })) return chanStop(st, h, true, at(c.k));
    const cur = h.curSkill, hold = st.secHold; let stop = null;
    while (c.k < c.n && !st.over) {
      if (at(c.k + 1) > c.end + 1e-9) { stop = { cut: true }; break; } /* укорочен ударами: время уже вернулось (chanHits, spendTime) */
      if (at(c.k + 1) > upTo + 1e-9) break;
      c.k++; h.curSkill = c.skill; battleHold(st, h, at(c.k)); /* секунда боя: тик — в свой момент канала (125) */
      const e0 = st.events.length, r = alive(st.enemies).length ? c.tick(1 / c.n) : false;
      for (let i = e0; i < st.events.length; i++) { const e = st.events[i]; if ((e.t === 'dmg' || e.t === 'heal') && e.src === h.id) e.chan = c.skill; } /* итоги боя: тик — под именем канала */
      if (r === false) { stop = { cut: false, at: at(c.k) }; break; }
      checkEnd(st);
    }
    h.curSkill = cur;
    if (stop) chanStop(st, h, stop.cut, stop.at); else if (c.k >= c.n || st.over) chanStop(st, h, false);
    battleRelease(st, hold);
  }
  /* Удар по каналу: шанс не сбиться — таланты чернокнижника (Сосредоточение Скверны, Напряжение; warlockKeepChance, 229) и мага (Улучшенный
     чародейский снаряд, Ледяная преграда; mageKeepChance, 226). */
  function chanHits(st, h) { const c = h.chan, keep = h.cls === 'warlock' ? warlockKeepChance(h, c.skill) : h.cls === 'mage' ? mageKeepChance(h, c.skill) : h.cls === 'druid' ? druidKeepChance(h, c.skill) : 0; for (; (h.pushback | 0) > 0; h.pushback--) { if (keep && st.rnd() < keep) continue; c.end -= Math.max(0.2, 1 - 0.2 * c.hits); c.hits++; } chanFree(h, c.end); }
  /* Канал кончился раньше (удары, смерть цели, оглушение): время после него снова у героя — в этом ходу или в долге следующего. */
  function chanFree(h, at) {
    const c = h.chan, t = Math.max(at, c.start + GCD.base);
    if (h.inTurn) { const back = h.clock - Math.max(t, 0); if (back > 1e-9 && c.end >= h.clock - 1e-9) { h.clock -= back; Object.keys(h.cd).forEach(function (k) { if (h.cd[k] > 0 && h.cd[k] < 900) h.cd[k] += back / TURN_SEC; }); } }
    else if (h.debt > t) h.debt = Math.max(0, t);
  }
  function chanStop(st, h, cut, freeAt) {
    const c = h.chan; if (!c) return;
    if (freeAt !== undefined) chanFree(h, freeAt);
    emit(st, { t: 'chanEnd', id: h.id, skill: c.skill, cut: !!cut }); h.chan = null;
  }
  /* Бой кончился в чужой ход (спутник добил последнего врага), а канал героя ещё шёл: оставшиеся тики пропадают, канал закрывается —
     иначе полоса канала под героем висит на экране «Победа» (B.chanState, castBarSync). */
  function chanEndAll(st) { st.heroes.forEach(function (h) { if (h.chan) chanStop(st, h, true); }); }
  /* Для полосы канала под героем (script-06): умение, сколько секунд осталось и всего; нет канала — null. */
  function isChannel(h, skill) { const r = classicRankOf(h, skill); return !!(r && r.channel); }
  function chanState(h) { const c = h && h.chan; if (!c) return null; return { skill: c.skill, name: c.name, dur: c.dur, left: Math.max(0, c.end - (c.start + c.k * c.dur / c.n)) }; }
  /* Ход другого бойца: удары по герою укорачивают его канал (а не следующий каст), смерть и оглушение обрывают сразу. Тики — в ходы самого героя. */
  function chanGap(st, u) { st.heroes.forEach(function (h) { if (h.chan && h !== u) { chanHits(st, h); chanRun(st, h, 0); } }); }
  /* Глобальная перезарядка действия, которое идёт мимо use() (Боевой крик, благословения на отряд, Размашистые удары): n раз по 1,5 с. */
  function spendGcd(h, n) { if (!clocked(h)) return; const sec = GCD.base * (n || 1); h.effAt = h.clock; cdTick(h, sec); h.clock += sec; h.actSec = (h.actSec || 0) + sec; h.actCount = (h.actCount || 0) + 1; }
  /* Ход героя: действия, пока есть время (не больше 12 шагов, чтобы ИИ не зациклился). Владелец 2026-12-13 (карточка А, «держать в голове,
     сколько времени осталось»): если сейчас ИИ ничего не применил, а умение спадёт с перезарядки в этом же ходу и на него хватает ресурса,
     герой ждёт его (cdWait) и выбирает снова; заклинатель в ожидании стреляет жезлом или бьёт посохом. Иначе ход кончается. */
  const TURN_ACTIONS = 12;
  function heroTurnLoop(st, u) {
    for (let i = 0; i < TURN_ACTIONS && u.clock < TURN_SEC - 1e-9 && u.hp > 0 && alive(st.enemies).length; i++) {
      if (i > 0 && wandTail(st, u)) break;
      if (i > 0 && runFrom(st, u).length) break; /* каст дочитан, враг рядом удержан — герой отходит (160) */
      u.turnStep = i;
      if (!spellCaster(u)) { swingsTo(st, u, u.clock + 1e-9); if (st.over || !alive(st.enemies).length) break; }
      const a = u.actCount || 0, n = st.events.length;
      try { heroAct(st, u); } catch (x) { if (x !== CAST_HOLD) throw x; break; } /* начал каст длиннее хода */
      const did = (u.actCount || 0) !== a; /* actCount не задан до первого действия боя */
      if (!did && u.stats && st.events.slice(n).some(function (x) { return x.t === 'skill' && x.src === u.id; })) u.stats.freeActs = (u.stats.freeActs || 0) + 1; /* действие мимо use() и spendGcd */
      if (st.over) break;
      if (u.castReady && !did) { castDrop(u); continue; } /* начатое заклинание больше не нужно */
      if (!did) { const w = cdWait(u); if (!(w > 0)) break; waitFor(st, u, w); }
    }
  }
  /* Секунды до ближайшего умения героя, которое спадёт с перезарядки в остаток хода и на которое хватает маны, ярости и энергии; нет — 0. */
  function cdWait(h) {
    if (comboFighter(h) && h.wantEnergy > h.energy) return energyWait(h); /* ждёт тик энергии (222) */
    const left = turnLeft(h); let best = 0;
    (h.skills || []).forEach(function (s) {
      const c = h.cd[s], sec = c > 0 ? c * TURN_SEC : 0;
      if (!(sec > 1e-9) || sec >= left - 1e-9 || (best && sec >= best)) return;
      const m = manaCostOf(h, s); if (m && h.maxMana && h.mana < m) return;
      if (!canPayRage(h, s) || !canPayEnergy(h, s)) return;
      best = sec;
    });
    return best;
  }
  function waitFor(st, h, sec) {
    if (spellCaster(h) && !h.effects.some(function (f) { return f.kind === 'hidden'; }) && (heroAuto(h).ranged || !h.effects.some(function (f) { return f.kind === 'root'; }))) freeShots(st, h, sec);
    cdTick(h, sec); h.clock += sec;
    if (h.stats) h.stats.waitSec = (h.stats.waitSec || 0) + sec;
  }
  /* Решение владельца 2026-12-13 («выгоднее по урону»): в остаток хода не влезает такое же действие, как прошлое, — жезл добивает ход ровно до 6 с,
     если выстрелы жезла за этот остаток дают не меньше, чем доля заклинаний за то же время (средний урон и лечение героя за секунду действий). */
  function wandTail(st, u) {
    if (!hasWand(u) || !heroAuto(u).ranged || u.castReady || roundLeft(u) >= Math.max(GCD.base, u.lastSec || 0)) return false;
    const w = u.classic.ranged, wandRate = (w.min + w.max) / 2 * (u.autoMul || 1) / w.speed;
    const spellRate = u.actSec > 0 ? (u.spellOut || 0) / u.actSec : Infinity;
    return wandRate >= spellRate;
  }
  /* Белые удары героя до секунды to его хода: каждый — целый удар в свою секунду (swingAt), раз в скорость оружия; первый — сразу. Незаметный и
     выжидающий герой не бьёт, его удар готов. Каст и удар «на следующий замах» отодвигают замах (castHold, spendTime), оглушение — тоже. */
  function swingsTo(st, h, to) {
    for (let i = 0; i < 20 && (h.swingAt || 0) <= to && h.hp > 0 && !st.over && alive(st.enemies).length; i++) {
      if (heroHidden(h)) { h.swingAt = Math.max(h.swingAt || 0, h.clock || 0); return; }
      if (heroHeld(h)) { h.swingAt = h.holdSec; continue; }
      const calm = foePacified(h); if (calm > 0) { h.swingAt = Math.max(h.swingAt || 0, h.clock || 0) + calm; continue; } /* Умиротворение врага (165) */
      if (staffOnly(h) && !staffTarget(st, h)) { h.swingAt = Math.max(h.swingAt || 0, h.clock || 0); return; }
      const every = autoSwingSec(h), at = h.swingAt || 0, clock = h.clock, o = { target: staffOnly(h) ? staffTarget(st, h) : h.swingOn, secs: every };
      h.clock = at;
      if (!comboFighter(h) && NEXT_SWING.some(function (s) { return h.skills.indexOf(s) !== -1 && !h.cd[s]; })) { /* вместо белого удара — удар «на следующий замах», если ИИ его выберет */
        const step = h.turnStep; h.turnStep = 1; h.swingNow = true; heroAct(st, h); h.swingNow = false; h.turnStep = step;
        if (h.swingAt > at) { h.clock = clock; h.swingOn = undefined; continue; }
      }
      h.swingOn = undefined;
      const hit = autoAttack(st, h, o); if (h.extraAuto) { h.extraAuto = false; autoAttack(st, h, o); }
      h.clock = clock; h.swingAt = at + every;
      if (hit === false) return;
    }
  }
  /* Посохом (и охотник без лука — рукой) бьют только врага вплотную: кто ещё бежит к дальнику или скован в стороне (e.approach, 160), того не достать, как и ему
     героя (владелец 2026-12-28: «друид бил в мили подходящего врага, который сам бить не мог»). Нынешняя цель, а если она далеко — тот, кто рядом. */
  function staffFar(st, e) { return e.approach > 0 || e.approach === undefined && approachAtStart(st, e); }
  function staffTarget(st, h) {
    const t = focusEnemy(st); if (t && !staffFar(st, t)) return t;
    return alive(st.enemies).find(function (e) { return e.aggro === h.id && !staffFar(st, e); }) || null;
  }
  function staffOnly(h) { return rangedHero(h) && (h.cls === 'hunter' ? !!h.classic && !h.classic.shoots : !heroAuto(h).ranged); }
  /* Жезл или посох заклинателя в свободные секунды: копятся до целого выстрела или удара; пока посохом некого достать, готовый удар ждёт. */
  function freeShots(st, h, sec) {
    if (foePacified(h) > 0) return;
    const every = autoSwingSec(h); h.shotSec = (h.shotSec || 0) + sec;
    const staff = staffOnly(h);
    while (h.shotSec >= every - 1e-9 && alive(st.enemies).length && h.hp > 0) {
      const t = staff ? staffTarget(st, h) : undefined; if (t === null) { h.shotSec = every; return; }
      h.shotSec -= every; if (autoAttack(st, h, { secs: every, target: t }) === false) break;
    }
  }
  /* Текст автоатаки для окна умений и карточки боя (один источник, правило 11). */
  function autoAttackText(cls, spec, a) {
    const caster = ['mage', 'priest', 'warlock'].indexOf(cls) !== -1 || (cls === 'druid' && !druidBeast(cls, spec));
    if (caster) return 'В свободное от заклинаний время: с жезлом — выстрелы жезлом, по одному на скорость жезла; без жезла — удар посохом вблизи.';
    return (cls === 'hunter' ? 'Выстрелы всё время боя, по одному на скорость оружия' : 'Белые удары всё время боя, по одному на скорость оружия') + (a && a.hits > 1 ? ', в ' + a.hits + ' удара' : '') + '; мгновенные умения их не останавливают, заклинание со временем произнесения — останавливает.';
  }
  function casterTurn(st, u) {
    const hidden = u.effects.some(function (f) { return f.kind === 'hidden'; });
    heroTurnLoop(st, u);
    const left = turnLeft(u);
    if (left <= 1e-9 || hidden || !alive(st.enemies).length) { u.extraAuto = false; return; }
    if (!heroAuto(u).ranged && u.effects.some(function (f) { return f.kind === 'root'; })) return;
    freeShots(st, u, left); cdTick(u, left);
    u.clock = TURN_SEC;
  }
  /* Секунды одного белого удара или выстрела — как их считает classicHit (120) и wandShot: оружие дальнего боя у стреляющего (у охотника — с
     ускорением выстрелов), облик друида, основная рука. Расчёт боя этим не пользуется: показ разносит белые удары хода по этим секундам (script-06/170). */
  function autoSwingSec(h) {
    const c = h && h.classic; if (!c || h.pet) return CLASSIC.UNARMED.speed;
    const a = heroAuto(h);
    if (hasWand(h) && a.ranged) return c.ranged.speed;
    if (c.form) return CLASSIC.FERAL_SPEED[c.form] * swingSlowOf(h);
    if (c.shoots && c.ranged) return c.ranged.speed / (h.cls === 'hunter' ? hunterHaste(h) : 1);
    return mainSpeed(h) * swingSlowOf(h) / rogueHaste(h); /* замедление атаки врагом Classic (165) */
  }
  /* Белые удары врага и питомца в его ходу — для показа (script-06/170, владелец 2026-12-19): расчёт даёт их урон за ход одним событием,
     показ делит его на round(секунды ударов / every) ударов равными долями. from — с какой секунды своего хода боец бьёт (оглушение
     короче хода у врага — turnFrac, каст и канал питомца), every — секунды одного удара: время атаки Classic (classic-creatures.json; у
     питомца — тело pet_levelstats, под Панцирным щитом — реже); 0 — у врага нет времени атаки Classic (манекены), показ не делит.
     Расчёт этим не пользуется и случайных чисел не тратит. */
  function swingMark(u, from, every) { u.swing = { from: from, every: every }; }
  /* Умения, которым в Classic нужно оружие ближнего боя (VMaNGOS spell_template 1.12, equippedItemClass 2): разоружённый герой их не применяет. */
  const NEEDS_MELEE = Object.freeze(['cleave', 'concussion', 'execute', 'hamstring', 'heroicstrike', 'mockingblow', 'mortal', 'overpower', 'rend', 'revenge', 'slam', 'sunder', 'whirlwind',
    'cheapshot', 'eviscerate', 'exposearmor', 'flurry', 'ghostlystrike', 'gouge', 'hemorrhage', 'kidneyshot', 'rupture', 'sap', 'sinister', 'ambush', 'backstab', 'raptor', 'wingclip', 'disengage']);
  function weaponReady(h, s) { return NEEDS_MELEE.indexOf(s) === -1 || !disarmed(h); }
  function autoAttack(st, h, opt) {
    if (h.hp <= 0 || !alive(st.enemies).length) return false;
    if (st.pal && paladinNoAttack(h)) return false; /* под Божественной защитой и Благословением защиты оружием не бьют (Classic) */
    const secs = opt && opt.secs !== undefined ? opt.secs : TURN_SEC;
    if (!(secs > 1e-9)) return false;
    if (clocked(h)) h.effAt = h.clock; /* секунда боя: белые удары — с нынешнего момента хода (125) */
    const a = heroAuto(h), tank = h.role === 'tank', n = a.hits || 1, wand = hasWand(h) && a.ranged;
    let t = opt && opt.target && opt.target.hp > 0 ? opt.target : tank ? tankTarget(st, h) : comboFighter(h) ? comboTarget(st, h) : focusEnemy(st);
    const ev = { t: 'auto', src: h.id, name: a.name, icon: a.icon };
    emit(st, comboFighter(h) ? markBack(h, t, ev) : ev);
    const flurry = flurrySwings(st, h, secs);
    const g = h.parryGain, parry = !a.ranged && g && (g.main > 0 || g.off > 0) ? { main: g.main, off: g.off } : undefined; if (parry) g.main = g.off = 0; /* ускорение после парирования (120) */
    for (let i = 0; i < n; i++) {
      if (t.hp <= 0) { if (!alive(st.enemies).length) break; t = tank ? tankTarget(st, h) : focusEnemy(st); }
      damage(st, h, t, (wand || classicBlow(h, a.type) ? 1 : AUTO_MULT * (h.autoMul || 1)) / n, { type: a.type, auto: true, wand: wand, secs: secs, flurry: flurry, parryGain: parry, threatBonus: tank ? 1.3 : 1 }); /* Classic: белые удары за secs (classicHit, 120) */
    }
  }

  function use(st, h, skill) {
    if (skill === 'revenge' && !(h.revengeReady > 0)) return false;
    if (!canPayRage(h, skill)) return false;
    if (!canPayEnergy(h, skill)) return false;
    if (clocked(h) && castElse(h, skill)) return false;
    if (clocked(h) && castHold(st, h, skill)) throw CAST_HOLD; /* каст кончится в другом ходу */
    if (Object.prototype.hasOwnProperty.call(ENERGY_COST, skill)) { h.energy = Math.max(0, h.energy - energyCost(h, skill)); h.totalEnergySpent = (h.totalEnergySpent || 0) + energyCost(h, skill); }
    if (Object.prototype.hasOwnProperty.call(RAGE_COST, skill)) {
      const paid = rageCost(h, skill);
      h.rage = Math.max(0, h.rage - paid);
      h.lastRageSpent = paid;
      if (['shieldslam','thunder','bloodthirst','whirlwind','maul','swipe'].indexOf(skill) !== -1) h.lastMainRageSkill = skill;
      h.totalRageSpent = (h.totalRageSpent || 0) + paid;
    }
    if (skill === 'revenge') h.revengeReady = 0;
    const held = h.castReady === skill;
    if (clocked(h)) spendTime(h, skill); else h.cd[skill] = cdTurns(h, skill);
    h.curSkill = skill; /* школа магии удара без явного skill (205-creature-schools.js) */
    const c = h.cls === 'paladin' ? paladinManaCost(h, skill) : h.cls === 'hunter' ? hunterManaCost(h, skill) : h.cls === 'warlock' ? warlockManaCost(h, skill) : h.cls === 'mage' ? mageManaCost(h, skill) : h.cls === 'druid' ? druidManaCost(h, skill) : priestManaCost(h, skill); /* шаг 4: таланты жреца и паладина меняют цену; у остальных — manaCostOf (ранг Classic) */
    if (c && h.maxMana) { h.mana = Math.max(0, h.mana - c); if (clocked(h)) h.manaAgo = -Math.max(h.effAt || 0, h.effEnd || 0); }
    priestSpend(h, skill);
    const ev = held ? { t: 'skill', src: h.id, skill, held: true } : { t: 'skill', src: h.id, skill }; /* held — конец каста, начатого в прошлом ходу (событие cast) */
    emit(st, ev);
    if (clocked(h) && h.effEnd > h.effAt) { h.effAt = h.effEnd; ev.end = battleStamp(st); } /* каст: событие — в начале, действие — в конце (125) */
    return true;
  }

  /* Не бить без нужды скованного (урон снимет оковы) и подконтрольного жрецу врага (Контроль над разумом), пока есть другие. */
  /* Оковы жреца (урон их снимает, Classic): пока они на враге, герои не бьют по площади — как игроки в Classic (владелец 2026-12-10 «как было в классике»). */
  function shackleUp(st) { return alive(st.enemies).some(function (e) { return e.effects.some(function (f) { return f.brk; }); }); }
  function heldOff(e) { return e.effects.some(function (f) { return f.brk || f.kind === 'mc' || f.banish; }); } /* banish — Изгнание чернокнижника (229) */
  /* Х26 (владелец 2026-12-18): игрок Classic не вешает контроль, который снимает урон (Превращение, Сковывание нежити), на цель, где тикает ДоТ
     героев: ДоТ тут же снял бы контроль. */
  function heroDotted(e) { return e.effects.some(function (f) { return f.kind === 'dot' && f.src && String(f.src).charAt(0) === 'h'; }); }
  /* Контроль, который снимает урон (Превращение 226, Сковывание нежити 225, Спячка 223): врагов 2–3 — сильнейший враг подходящего типа, не босс, не
     цель отряда, без ДоТов героев (Х26); mine(f) — такой контроль этого героя уже висит (одно за раз, Classic). */
  function ccTarget(foes, t, types, mine) {
    if (foes.length < 2 || foes.length > 3 || foes.some(function (e) { return e.effects.some(mine); })) return null;
    return foes.filter(function (e) { return !e.boss && e !== t && types.indexOf(creatureOf(e)) !== -1 && !hasEff(e, 'stun') && !heldOff(e) && !heroDotted(e); }).sort(function (a, b) { return b.atk - a.atk; })[0] || null;
  }
  /* Враг Classic в бегстве (165) недосягаем для ближнего боя действующего героя: пока есть другие, герой берёт их. */
  function freeFoes(st) {
    const a = alive(st.enemies), cur = st.current ? byId(st, st.current) : null, near = cur ? a.filter(function (e) { return !foeOutOfReach(cur, e, {}, 'phys'); }) : a, f = near.length ? near : a;
    const free = f.filter(function (e) { return !heldOff(e); }), loose = free.filter(function (e) { return !e.effects.some(function (x) { return x.leave; }); });
    return loose.length ? loose : free.length ? free : f; /* leave — Гнев деревьев (223): скованного не трогают, пока есть свободный (владелец 2026-12-28) */
  }
  /* Мультидот (владелец 2026-12-13, «как лекарь, всем дотерам»): дотер вешает свой дот на цель отряда, а если на ней дот уже есть — на
     другого врага без этого дота, который проживёт дольше половины дота: ХП врага / урон отряда за ход (по бою) ≥ ходов дота / 2.
     Скованных и подконтрольных не трогает (freeFoes); лекарь — только цель отряда. Нет такой цели — null. */
  function dotTarget(st, h, name, turns) {
    const has = function (e) { return e.effects.some(function (f) { return f.kind === 'dot' && f.src === h.id && f.name === name && !f.gear; }); };
    const t = focusEnemy(st); if (t && !has(t)) return t;
    if (h.role === 'heal') return null; /* лекарь дотит только цель отряда: дот на втором враге снимает его с танка на лекаря */
    const heroes = st.heroes.filter(function (x) { return !x.dummy; }), done = heroes.reduce(function (a, x) { return a + ((x.stats && x.stats.dmg) || 0); }, 0);
    const rounds = Math.max(1, (h.stats && h.stats.turnSec ? h.stats.turnSec / TURN_SEC : 0)), rate = done / rounds;
    return freeFoes(st).filter(function (e) { return e !== t && !has(e) && (!(rate > 0) || e.hp / rate >= turns / 2); }).sort(function (a, b) { return b.hp - a.hp; })[0] || null;
  }
  function focusEnemy(st) { const f = freeFoes(st), fused = f.filter(function (e) { return e.foe && e.foe.cf.fuse; })[0]; if (fused) return fused; /* бомбу и мину — первыми, пока не взорвались (165) */ const tanks = pullTanks(st); f.sort(function (a, b) { return a.hp - b.hp; }); return tanks.length && f.find(function (e) { return tankStruck(e, tanks); }) || f[0]; } /* цель отряда: слабейший из тех, кого танк уже ударил (120) */
  function tankTarget(st, h) { const f = freeFoes(st), tanks = pullTanks(st); return f.find(function (e) { return e.aggro !== h.id; }) || (tanks.length && f.find(function (e) { return !tankStruck(e, tanks); })) || f.sort(function (a, b) { return a.hp - b.hp; })[0]; } /* сначала — кто бьёт других, потом — кого танк ещё не ударил */
  function lowestAlly(st) { const a = alive(st.heroes); a.sort(function (x, y) { return pct(x) - pct(y); }); return a[0]; }

  /* sec — длительность в секундах Classic (воин, Э4б); без неё — 3 хода игры (остальные классы, хвост Х17). */
  function doTaunt(st, h, skill, one, sec) {
    const s = SKILLS[skill];
    const got = (one ? [one] : alive(st.enemies)).filter(function (e) { return skillLands(st, h, e, 'magic', skill); }); /* провокация попадает как заклинание (120) */
    got.forEach(function (e) {
      if (one) e.threat[h.id] = Math.max(e.threat[h.id] || 0, e.aggro ? e.threat[e.aggro] || 0 : 0); /* Провокация и Рык: угроза того, кого враг бьёт сейчас (VMaNGOS EffectTaunt); Вызывающий рев угрозы не даёт */
      e.effects = e.effects.filter(function (f) { return f.kind !== 'taunt'; });
      e.effects.push(Object.assign({ kind: 'taunt', target: h.id, name: s.name + ': ' + h.name, icon: s.icon }, sec ? { sec: sec } : { turns: 3 }));
    });
    if (got.length) log(st, h.name + ': «' + s.name + '», все враги переключаются на него', 'skill');
  }

  function aoe(st, h, mult, opt) { alive(st.enemies).forEach(function (e) { damage(st, h, e, mult, opt); }); }
  function dot(st, h, t, skill, mult) { const s = SKILLS[skill]; addEffect(t, { kind: 'dot', mult, turns: 3, src: h.id, name: s.name, icon: s.icon, skill: skill }); }
  /* Раздел 18: лечение по времени с рангом Classic — от числа ранга (amt идёт от силы опорного лечения healBase). */
  /* amt — лечение за ход, всего turns ходов; secs — срок Classic: то же лечение ложится на секунды (Обновление жреца, 15 с). */
  function hot(st, h, t, skill, amt, turns, secs) { const s = SKILLS[skill], p = spellPart(h, { skill: skill }, 'o'); if (p && h.healBase) amt = amt * p.ref / h.healBase; addEffect(t, { kind: 'hot', amt: secs ? amt * turns : amt, sec: secs, dur: secs, turns: turns || 3, src: h.id, name: s.name, icon: s.icon }); }
  /* Раздел 18: щит заклинания с рангом Classic — от числа ранга (amt идёт от силы опорного лечения). */
  function absorbOf(h, skill, amt) { const p = spellPart(h, { skill: skill }, 'a'); return p && h.healBase ? Math.round(amt * p.ref / h.healBase) : amt; }

