  function alive(list) { return list.filter(function (u) { return u.hp > 0; }); }
  function pct(u) { return u.hp / u.maxHp; }
  function all(st) { return st.heroes.concat(st.pets || [], st.enemies); }
  function byId(st, id) { return all(st).find(function (u) { return u.id === id; }); }
  function hasEff(u, kind, src) { return u.effects.some(function (f) { return f.kind === kind && (!src || f.src === src); }); }
  function emit(st, ev) { ev.at = battleStamp(st); st.events.push(ev); } /* секунда боя (125) */
  function log(st, text, cls) { st.log.push({ text, cls: cls || '' }); st.logged = (st.logged || 0) + 1; if (st.log.length > 80) st.log.shift(); }

  /* Кого бьёт враг (Classic 1.12, VMaNGOS ThreatContainer::selectNextVictim): Провокация — того, кто её применил; иначе враг держится нынешней
     цели, пока другой не наберёт больше 110% её угрозы вплотную к врагу или больше 130% издали. Нынешняя цель погибла, скрылась или потеряла
     всю угрозу — берёт первого по угрозе. */
  const THREAT_SWITCH = Object.freeze({ near: 1.1, far: 1.3 });
  function threatFar(e, t) { return t.pet ? !!RANGED_PETS[t.spec] : rangedHero(t) && !(e.near === t.id && !(e.approach > 0)); }
  /* Того, кого урон освободит (овца, сон, Парализующий удар), враг не бьёт, пока есть кого ещё (владелец 2026-12-31; так в AzerothCore 3.3.5a,
     ThreatContainer::SelectNextVictim, second choice target; по VMaNGOS 1.12 не сверено). */
  function foeTargets(st) { const a = targetsOf(st), free = a.filter(function (h) { return !h.effects.some(function (f) { return f.brk; }); }); return free.length ? free : a; }
  function refreshAggro(st, e) {
    const rival = charmOf(e) ? charmVictim(st, e) : charmRival(st, e); if (rival || charmOf(e)) { e.aggro = rival ? rival.id : null; return; } /* Контроль над разумом (225) */
    const taunt = e.effects.find(function (f) { return f.kind === 'taunt'; });
    if (taunt) { const t = byId(st, taunt.target); if (t && t.hp > 0) { e.aggro = t.id; return; } }
    const list = foeTargets(st), held = list.find(function (h) { return h.id === e.aggro; }), hold = held ? e.threat[held.id] || 0 : 0;
    let best = hold > 0 ? held : null, bestV = 0;
    list.forEach(function (h) { const v = e.threat[h.id] || 0; if (v > bestV && h !== held && (!hold || v > hold * (threatFar(e, h) ? THREAT_SWITCH.far : THREAT_SWITCH.near))) { bestV = v; best = h; } });
    e.aggro = best ? best.id : null;
  }

  /* Танк пулит первым (владелец 2026-12-23: «всегда танк пулит первый»; замеры — docs/evidence/tank-pulls-first-2026-12-23.md). Правило отряда:
     есть живой танк и ещё хотя бы один герой. Танк ходит первым (раньше него — только Ошеломление из незаметности, 222) и бьёт по разу каждого
     врага (tankTarget, 130); бойцы и их питомцы берут врага, которого танк уже ударил (focusEnemy, 130), а пока такого нет — ждут, но не
     больше TANK_PULL.wait ходов подряд. Лекарь не ждёт. Начальная угроза TANK_PULL.threat — враг встречает танка; больше неё — танк его ударил. */
  const TANK_PULL = Object.freeze({ threat: 40, wait: 2 * ROUND_TURNS });
  function tankMeets(st, e) { st.heroes.forEach(function (h) { if (h.role === 'tank' && h.hp > 0) e.threat[h.id] = TANK_PULL.threat; }); }
  function pullTanks(st) { const a = alive(st.heroes).filter(function (h) { return !h.dummy; }); return a.length > 1 ? a.filter(function (h) { return h.role === 'tank'; }) : []; }
  function tankStruck(e, tanks) { return tanks.some(function (h) { return (e.threat[h.id] || 0) > TANK_PULL.threat; }); }
  function tanksFirst(st) { pullTanks(st).forEach(function (h) { h.tm = TM_ROLL; }); } /* лучший бросок очереди: первый, но без лишнего хода */
  function waitsForTank(st, u) {
    const o = u.pet ? byId(st, u.owner) : u; if (!o || o.role !== 'dd') return false;
    const tanks = pullTanks(st).filter(function (h) { return !stunned(h); });
    return tanks.length > 0 && !freeFoes(st).some(function (e) { return tankStruck(e, tanks); });
  }
  /* Почему боец не действует — одной строкой журнала на всё время, а не на каждый ход в 0,5 с. */
  function lostLog(st, u, why) { if (u.lostWhy === why) return; u.lostWhy = why; log(st, u.name + ' ' + why, 'info'); }
  /* Ход пропущен в ожидании танка; незаметный разбойник с целью для Ошеломления ходит — оно не начинает бой. */
  function waitTurn(st, u) {
    if (!waitsForTank(st, u) || (u.tankWait || 0) >= TANK_PULL.wait || (isRogue(u) && heroHidden(u) && rogueSapTarget(st, u))) { u.tankWait = 0; return false; }
    u.tankWait = (u.tankWait || 0) + 1;
    emit(st, { t: 'eskill', src: u.id, id: 'wait', name: 'Ждёт танка', icon: '⏳' }); lostLog(st, u, 'ждёт первого удара танка'); return true;
  }
  function addThreat(e, h, amt) {
    if (!e || e.side !== 'enemy' || !h || h.side !== 'hero') return;
    e.threat[h.id] = (e.threat[h.id] || 0) + amt;
  }

  function dmgMult(st, src) {
    if (src.side !== 'hero') {
      return (hasEff(src, 'enrage') ? 1.5 : 1) * (1 + (st.enrage ? st.enrageStacks * st.enrage.step : 0));
    }
    return 1;
  }

  /* Classic 1.12 (MaNGOS Zero b7fface, Player::Regenerate, PlayerRegen.cpp): энергия +20 за тик 2 с — один ход, запас 100.
     Ярость (Player::RewardRage): нанесённый белый урон / rageConversion(уровень) × 7,5, полученный урон × 2,5 (Ярость берсерка ×1,3);
     ярость только от белых ударов ближнего боя (DIRECT_DAMAGE, не дальний бой). Без потолка за ход; в начале боя 0. */
  const ENERGY_CFG = Object.freeze({ max: 100, start: 100, regen: 20 * CLASSIC.TURN_SECONDS / CLASSIC.TICK_SECONDS });
  const RAGE_CFG = Object.freeze({ max: 100, start: 0, autoFactor: 7.5, takenFactor: 2.5, berserkTaken: 1.3 });
  function rageConversion(level) {
    const l = Math.max(1, Math.min(60, Number.isFinite(level) ? level : 1));
    return 0.0091107836 * l * l + 3.225598133 * l + 4.2652911;
  }
  function gainRage(u, amount, source) {
    if (!u || u.resource !== 'rage' || !u.maxRage || u.hp <= 0 || !Number.isFinite(amount) || amount <= 0) return 0;
    const before = Number.isFinite(u.rage) ? Math.max(0, Math.min(u.maxRage, u.rage)) : 0;
    let grant = amount;
    /* Ярость берсерка (воин 32): ярость от получаемого урона ×1,3 (Player::RewardRage, аура 18499). */
    if (source === 'taken' && u.effects && u.effects.some(function (f) { return f.kind === 'berserkrage'; })) grant *= RAGE_CFG.berserkTaken;
    grant = Math.max(0, Math.min(grant, u.maxRage - before));
    u.rage = before + grant;
    return grant;
  }

  /* STAT-01 Э2а: the attack table of Classic 1.12 (CLASSIC.meleeMissChance, spellHitChance) for every attack between the sides —
     5% melee miss at equal level, spells 96%, each by the level difference; a talent's hitBonus lowers any miss, the base 5%
     included (decision 12). Periodic ticks and reflected damage do not roll. */
  function unitLevel(u) { return Math.max(1, Math.round(Number(u.level) || 1)); }
  /* Числа «Если на персонаже» надетых вещей (h.classic.gear, 110); навык — оружия, которым бьют: у ударов двух рук вместе — основной. */
  function gearOf(u, key) { return u.classic && u.classic.gear && u.classic.gear[key] || 0; }
  function weaponSkillOf(h, opt) { const c = h.classic; if (!c || c.form) return 0; const w = (h.cls === 'hunter' ? hunterShoots(h, opt || {}) : c.shoots) ? c.ranged : disarmed(h) ? null : c.main; return w && w.skill || 0; }
  function missChance(src, tgt, type, opt) {
    const hexed = type !== 'magic' && src.side === 'hero' && src.effects ? src.effects.reduce(function (a, f) { return a + (f.kind === 'miss' ? f.amt : 0); }, 0) : 0; /* Проклятие банши; промахи врагов от «miss» — в damage */
    const hit = ((src.hitBonus || 0) + ((opt && opt.hitBonus) || 0) - hexed) * 100, victimIsPlayer = tgt.side === 'hero', sl = unitLevel(src), tl = unitLevel(tgt);
    if (type === 'magic') return 1 - CLASSIC.spellHitChance(sl, tl, { victimIsPlayer: victimIsPlayer, school: schoolOf(src, opt), hitBonus: hit }) / 100 + (tgt.spellMiss || 0); /* spellMiss — Обострённые чувства разбойника (240) */
    const dual = !!(opt && opt.auto && (src.foe ? src.foe.offhand : src.classic && src.classic.off && !src.classic.shoots)); /* foe.offhand: враг с оружием в обеих руках (165) */
    return CLASSIC.meleeMissChance(sl, tl, { victimIsPlayer: victimIsPlayer, dualWield: dual, hitBonus: hit + 100 * (src.meleeHit || 0) + gearOf(src, 'hit'), weaponSkill: weaponSkillOf(src, opt), defense: gearOf(tgt, 'defense') }) / 100;
  }
  /* Decision 11: a hero's miss at close range shows as the enemy's dodge (Overpower for every warrior); a shot or a spell misses. */
  function meleeDodge(src, type) { return src.side === 'hero' && !src.pet && type !== 'magic' && !(src.classic && src.classic.shoots); }
  /* Умение героя без своего урона (дебаф, контроль, крик, провокация) бросает попадание, как удар или заклинание: type 'phys' — удар оружием (промах
     вплотную виден как уклонение, решение 11), 'magic' — заклинание, крик, провокация (DefenseType Classic; VMaNGOS SpellCaster::SpellHitResult).
     Свет не промахивается (classic-stats spellHitChance): Молот правосудия, Покаяние, Изгнание и Сковывание нежити бросок не делают. */
  function skillLands(st, h, x, type, skill, hitBonus) {
    if (x.hp <= 0) return false;
    h.aimed = { skill: skill, id: x.id }; /* цель канала — для показа (channel, 130) */
    if (st.test || st.rnd() >= missChance(h, x, type, { type: type, skill: skill, hitBonus: hitBonus || 0, school: SKILL_SCHOOL[skill] || 'phys' })) return true;
    const dodge = meleeDodge(h, type); emit(st, Object.assign({ t: 'dmg', src: h.id, tgt: x.id, amt: 0, absorbed: 0, crit: false, dot: false, auto: false }, dodge ? { dodge: true } : { miss: true }));
    if (dodge) { log(st, x.name + ' уклоняется от удара', ''); if (h.skills && h.skills.indexOf('overpower') !== -1) h.overpowerReady = REACTIVE_TURNS; }
    return false;
  }
  /* Попал ли по цели x последний удар или заклинание героя: n0 — число событий до него. Промахнулся — его дебаф не ложится. */
  function hitLanded(st, h, x, n0) {
    const ev = st.events.slice(n0).find(function (e) { return e.t === 'dmg' && e.src === h.id && e.tgt === x.id && !e.auto && !e.dot; });
    return !!ev && !ev.miss && !ev.dodge && !ev.parry && !ev.immune;
  }
  function classicBlow(src, type) { return src.side === 'hero' && !src.pet && !!src.classic && type !== 'magic'; }
  /* Прибавка брони от Вдохновения, Каменной формы (доля всей брони, Classic aura 101) и Улучшенного возложения рук (items: доля брони предметов, aura 142). */
  function armorUp(u) { return u.effects.reduce(function (a, f) { return f.kind === 'armorup' ? a + f.amt * ((f.items && u.classic ? u.classic.itemArmor : u.armorValue) || 0) : a; }, 0); }
  /* Share of physical damage the unit's armor removes against an attacker of its own level (the hero tab shows it): Classic armor + shares from effects. */
  function armorShare(u) { return Math.min(0.75, (u.armorValue ? CLASSIC.armorReduction(u.armorValue, unitLevel(u)) : 0) + (u.armor || 0)); }
  /* Часть заклинания с рангом Classic (60 spellParts), которой бьёт или лечит герой: умение — opt.skill, иначе только что применённое
     (curSkill); автоатака, печати и отражение — без ранга. */
  function spellPart(src, opt, key) {
    if (!src.spellBook || opt.auto || opt.seal || opt.refl) return null;
    const b = src.spellBook[opt.skill || (opt.dot || opt.hot ? null : src.curSkill)], p = b && b[key];
    return p && (key !== 'h' || src.healBase) && (key === 'h' || src.atkBase) ? p : null;
  }
  function spellCritOf(u) { return (u.spellCrit !== undefined ? u.spellCrit : (u.crit || 0)) + (u.effects ? u.effects.reduce(function (a, f) { return f.kind === 'spellcrit' ? a + f.amt : a; }, 0) : 0); } /* Аура лунного совуха (223) */
  /* Classic (VMaNGOS Unit.cpp GetUnitDodgeChance, GetUnitParryChance, GetUnitBlockChance): оглушённый не уклоняется, не парирует и не
     блокирует; парируют только оружием в руке. Страх и овца (pacify) — не оглушение. */
  function canDodge(u) { return !u.effects.some(function (f) { return f.kind === 'stun' && !f.fear && !f.pacify; }); }
  function canParry(u) { return canDodge(u) && !(u.classic && (u.classic.form || !u.classic.main || disarmed(u))); }
  /* Парирование ускоряет следующий удар того, кто парировал (Classic 1.12, VMaNGOS Unit::DealMeleeDamage, VICTIMSTATE_PARRY): таймер замаха
     той руки, которая ударит раньше, — если до удара больше 60% времени замаха, минус 40%; если 20–60% — остаётся 20%; меньше — без изменений.
     Белые удары героя считаются за ход целиком, поэтому выигранные секунды копятся по рукам (parryGain) и входят в его следующие белые
     удары (autoAttack 130, classicHit). Место в замахе — от секунды удара врага (125); all — уже выигранное, чтобы два парирования подряд не
     ускорили один замах дважды. Стреляющих (охотник) не касается: таймер выстрела — другой. */
  const PARRY_HASTE = Object.freeze({ cut: 0.4, above: 0.6, floor: 0.2 });
  function parryHaste(st, h) {
    const c = h.classic; if (!c || !c.main || c.form || c.shoots) return;
    const t = battleSec(st), g = h.parryGain || (h.parryGain = { main: 0, off: 0, all: { main: 0, off: 0 } }), k = swingSlowOf(h) / rogueHaste(h);
    const at = function (hand) { const s = c[hand].speed * k; return { hand: hand, speed: s, left: s - (t + g.all[hand]) % s }; };
    let w = at('main'); if (c.off) { const o = at('off'); if (o.left < w.left) w = o; }
    const cut = w.left > PARRY_HASTE.above * w.speed ? PARRY_HASTE.cut * w.speed : Math.max(0, w.left - PARRY_HASTE.floor * w.speed);
    g[w.hand] += cut; g.all[w.hand] += cut;
  }
  /* A hero's physical blow on Classic numbers (design section 14). Auto-attack: the white swings of one turn (TURN_SECONDS / weapon
     speed), the off hand at half damage; an ability: one normalized blow. A hunter shoots with the ranged weapon and ranged attack
     power; cat and bear forms hit by level (CLASSIC.feralHit). The weapon's damage rolls between its minimum and maximum. */
  /* Сила атаки ближнего боя героя: своя (Classic) + Боевой крик на нём (Э4б: сила атаки ранга, сильнейший крик отряда). */
  function meleeAP(h) { const sc = h.cls === 'paladin' && h.effects ? paladinSealAP(h) : 0, bs = h.effects && h.effects.find(function (f) { return f.kind === 'bshout'; }); return h.classic.ap + sc + (bs && bs.ap ? bs.ap : 0) - foeStatAP(h) + foeApFlat(h); } /* сила, снятая врагом Classic, Деморализующий крик (165) */
  /* opt.real — удар умения со скоростью самого оружия (Э4б, spec §4: эффект 17 — Удар героя, Рассекающий, Мощный удар, ответный удар
     Возмездия); без него удар умения нормализован (эффект 121 — Смертельный удар, Превосходство, Вихрь; умения других классов). */
  /* Охотник (Э7, 228): opt.ranged выбирает оружие умения (выстрел или удар вплотную), сила атаки дальнего боя — с Духом, Аурой и Меткой на цели tgt,
     автоматическая стрельба — быстрее на Быструю стрельбу (hunterHaste). */
  function classicHit(st, h, opt, tgt) {
    const c = h.classic, hunter = h.cls === 'hunter', ranged = hunter ? hunterShoots(h, opt) && !!c.ranged : c.shoots, w = ranged ? c.ranged : disarmed(h) ? null : c.main; /* разоружён врагом Classic (165): правая рука — без оружия */
    const ap = (ranged ? (hunter ? hunterRap(h, tgt) : c.rap - foeStatRAP(h)) : meleeAP(h)) + itemApVs(h, tgt, ranged), vs = itemDamageVs(h, tgt), auto = !!opt.auto, norm = !auto && !opt.real, haste = auto && ranged && hunter ? hunterHaste(h) : auto && !ranged ? rogueHaste(h) * itemHaste(h) * (opt.flurry || 1) / swingSlowOf(h) : 1; /* swingSlowOf — замедление атаки врагом Classic (165) */
    const roll = function (r) { return r.min + st.rnd() * (r.max - r.min); };
    const normal = norm ? CLASSIC.NORMALIZED_SPEED[w ? w.type : 'unarmed'] : 0;
    if (c.form) { const speed = CLASSIC.FERAL_SPEED[c.form]; return (roll(CLASSIC.feralHit(h.level, c.form, ap, normal)) + druidFury(h) + vs) * (auto ? CLASSIC.swingsPerTurn(speed) * haste : 1); }
    const blow = function (x) { return (roll(CLASSIC.weaponHit(x, ap, norm)) + vs) * (auto ? CLASSIC.swingsPerTurn(x ? x.speed : CLASSIC.UNARMED.speed) * haste : 1); };
    const pg = auto && !ranged && opt.parryGain && opt.secs > 0 ? opt.parryGain : null; /* секунды, выигранные парированием: доля сверх opt.secs */
    let amt = blow(w) * (pg ? 1 + pg.main / opt.secs : 1);
    if (auto && !ranged && c.off && !opt.extra) amt += blow(c.off) * (pg ? 1 + pg.off / opt.secs : 1) * CLASSIC.OFF_HAND_DAMAGE * offHandMul(h); /* extra — лишний удар основной рукой (224) */
    return amt;
  }
  /* STAT-01 Э4: удар умения воина с рангом Classic (CLASSIC_RESOURCE_RANKS, 060): «урон оружием плюс N» — удар оружием (со скоростью
     оружия или нормализованный — поле weapon ранга, Э4б) + N; «N урона» или «X–Y» — без оружия; Кровожадность — доля силы атаки; Казнь — N + M за каждую ярость сверх
     цены (opt.extraRage); кровотечение — весь урон ранга (тик берёт свою долю множителем эффекта). Умение без числа ранга — null. */
  function rankHit(st, h, opt, tgt) {
    if (h.cls === 'hunter') return hunterHit(st, h, opt, tgt); /* охотник (Э7): ранги CLASSIC_SPELLS (228) */
    if (h.cls === 'rogue') return rogueHit(st, h, opt, tgt); /* разбойник (Э7): ранги CLASSIC_SPELLS (224) */
    if (h.cls === 'druid') return druidHit(st, h, opt, tgt); /* друид в облике зверя (Э7, 221) */
    if (opt.auto || !opt.skill || h.cls !== 'warrior') return null;
    const r = resourceRank(opt.skill, h.level), lv = h.level, n = function (x) { return CLASSIC.rankAmount(x, lv); };
    if (!r) return null;
    if (r.bonus) return opt.dot ? null : classicHit(st, h, r.weapon === 'real' ? Object.assign({}, opt, { real: true }) : opt, tgt) + n(r.bonus) * (opt.skill === 'cleave' && h.wt && h.wt.impcleave ? 1 + WARRIOR_IMP_CLEAVE * h.wt.impcleave : 1); /* Улучшенный рассекающий: +40% бонуса за ранг (Classic) */
    if (r.hit) { const lo = n(r.hit.min), hi = n(r.hit.max); return opt.dot ? null : lo + st.rnd() * (hi - lo) + (opt.skill === 'shieldslam' ? blockValue(h) : 0); } /* Мощный удар щитом + значение блока (23922) */
    if (r.apPct) return opt.dot ? null : meleeAP(h) * n(r.apPct) / 100;
    if (r.base) return opt.dot ? null : n(r.base) + n(r.perRage) * (opt.extraRage || 0);
    if (r.over) return opt.dot ? n(r.over) : null;
    return null;
  }
  /* Жезл (решение 5; часы хода, владелец 2026-12-13): выстрелы — в свободное от кастов время хода, secs / скорость жезла выстрелов; урон жезла
     Classic, без силы атаки; магия, крит — дальний (ловкость), ×1,5; Специализация на жезлах — autoMul. */
  function hasWand(h) { return !!(h && !h.pet && h.classic && h.classic.ranged && h.classic.ranged.kind === 'wand'); }
  function wandShot(st, h, secs) { const w = h.classic.ranged; return (w.min + st.rnd() * (w.max - w.min)) * (h.autoMul || 1) * (secs === undefined ? CLASSIC.TURN_SECONDS : secs) / w.speed; }
  /* Шанс, что прямой урон снимет корни (VMaNGOS, Unit::HandleRemoveByDamageChanceProc): урон / (25 × уровень скованного − 150), до 8 уровня — / 50. */
  function rootBreak(u, amount) { return amount / (u.level > 8 ? 25 * u.level - 150 : 50); }
  function damage(st, src, tgt, mult, opt) {
    if (src.side === 'hero' && tgt.side === 'enemy' && tgt.effects.some(function (f) { return f.kind === 'mc'; })) return 0; /* Контроль над разумом: подконтрольный враг сейчас на стороне отряда */
    opt = opt || {};
    if (tgt.hp <= 0) return 0;
    const type = opt.type || src.type || 'phys';
    let blocked = false;
    if (tgt.ghost) return 0;
    if (foeOutOfReach(src, tgt, opt, type)) return 0; /* враг Classic в бегстве: ближний бой не достаёт (165) */
    if (src.side === 'hero' && tgt.side === 'enemy' && !opt.dot && !opt.refl) src.hitting = tgt.id; /* кого бьёт герой: Удар в спину врага Classic (165) */
    if (!st.test && !opt.refl && !opt.dot && !opt.noMiss && (src.side !== tgt.side || (src.side === 'enemy' && src !== tgt)) && st.rnd() < missChance(src, tgt, type, opt)) { /* noMiss: тик канала-ауры (Похищение жизни и души, 229) — попадание проверено при наложении */
      if (meleeDodge(src, type) && !opt.noDodge) { /* решение 11: промах вплотную показывается как уклонение и открывает Превосходство */
        emit(st, { t: 'dmg', src: src.id, tgt: tgt.id, amt: 0, absorbed: 0, crit: false, dot: false, auto: !!opt.auto, dodge: true }); log(st, tgt.name + ' уклоняется от удара', '');
        if (src.skills && src.skills.indexOf('overpower') !== -1) src.overpowerReady = REACTIVE_TURNS;
      } else emit(st, { t: 'dmg', src: src.id, tgt: tgt.id, amt: 0, absorbed: 0, crit: false, dot: false, auto: !!opt.auto, miss: true });
      if (type === 'magic' && src.side === 'enemy') rogueAvoided(st, tgt, 'resist');
      return 0;
    }
    if (foeParries(st, src, tgt, type, opt)) return 0; /* враг Classic парирует (165) */
    if (st.pal && tgt.side === 'hero' && src.side === 'enemy' && paladinImmune(tgt, type)) { /* паладин: Божественная защита/щит, Благословение защиты */
      emit(st, { t: 'dmg', src: src.id, tgt: tgt.id, amt: 0, absorbed: 0, crit: false, dot: !!opt.dot, auto: !!opt.auto, immune: true }); log(st, tgt.name + ': невосприимчивость', 'good'); return 0;
    }
    if (tgt.foe && foeSchoolImmune(tgt, type === 'magic' ? schoolOf(src, opt) : 'phys')) { emit(st, { t: 'dmg', src: src.id, tgt: tgt.id, amt: 0, absorbed: 0, crit: false, dot: !!opt.dot, auto: !!opt.auto, immune: true }); return 0; } /* оберег врага от школы (165) */
    if (tgt.side === 'hero' && src.side === 'enemy' && mageBlocked(tgt)) { emit(st, { t: 'dmg', src: src.id, tgt: tgt.id, amt: 0, absorbed: 0, crit: false, dot: !!opt.dot, auto: !!opt.auto, immune: true }); return 0; } /* Ледяная глыба (226) */
    if (tgt.side === 'hero' && src.side === 'enemy' && !opt.dot && !opt.refl && type !== 'magic') {
      const ms = src.effects.reduce(function (a, f) { return a + (f.kind === 'miss' ? f.amt : 0); }, 0);
      if (ms > 0 && st.rnd() < ms) { emit(st, { t: 'dmg', src: src.id, tgt: tgt.id, amt: 0, absorbed: 0, crit: false, dot: false, auto: !!opt.auto, miss: true }); log(st, src.name + ' промахивается', 'good'); return 0; }
      const deter = tgt.effects.find(function (f) { return f.kind === 'deter'; }); /* Сдерживание охотника (19263): +25% уклонения и парирования */
      const free = canDodge(tgt), dg = !free ? 0 : tgt.effects.reduce(function (a, f) { return a + (f.kind === 'dodge' ? f.amt : 0); }, 0) + (tgt.dodgeBase || 0) + (deter ? deter.dodge : 0);
      if (dg > 0 && st.rnd() < dg) { emit(st, { t: 'dmg', src: src.id, tgt: tgt.id, amt: 0, absorbed: 0, crit: false, dot: false, auto: !!opt.auto, dodge: true }); log(st, tgt.name + ' уклоняется от удара', 'good'); if (tgt.skills && tgt.skills.indexOf('revenge') !== -1) tgt.revengeReady = REACTIVE_TURNS; hunterAvoided(tgt, 'dodge'); rogueAvoided(st, tgt, 'dodge'); return 0; }
      const pr = canParry(tgt) ? (tgt.parryBase || 0) + (deter ? deter.parry : 0) : 0;
      if (pr > 0 && st.rnd() < pr) {
        if (tgt.skills && tgt.skills.indexOf('revenge') !== -1) tgt.revengeReady = REACTIVE_TURNS;
        parryHaste(st, tgt); hunterAvoided(tgt, 'parry'); rogueAvoided(st, tgt, 'parry');
        emit(st, {t:'dmg',src:src.id,tgt:tgt.id,amt:0,absorbed:0,crit:false,dot:false,auto:!!opt.auto,parry:true}); log(st,tgt.name+' парирует удар','good'); return 0;
      }
      const sblk = tgt.cls === 'warrior' ? tgt.effects.find(function (f) { return f.kind === 'sblock'; }) : null;
      if (free && tgt.shieldBlock && st.rnd() < paladinBlockChance(tgt)) { blocked = true; emit(st, { t: 'block', src: src.id, tgt: tgt.id }); log(st, tgt.name + ' блокирует удар щитом', 'good'); paladinBlocked(st, tgt, src); } /* паладин-танк со щитом (Classic) */
      else if (free && tgt.cls === 'warrior' && hasShield(tgt) && st.rnd() < PROT_CFG.blockChance + (tgt.blockBonus || 0) + (sblk ? SHIELD_BLOCK.chance : 0)) {
        blocked = true; tgt.revengeReady = REACTIVE_TURNS;
        if (sblk && --sblk.charges <= 0) tgt.effects = tgt.effects.filter(function (f) { return f !== sblk; });
        if (tgt.blockRage && st.rnd() < tgt.blockRage) gainRage(tgt, 1, 'block');
        emit(st,{t:'block',src:src.id,tgt:tgt.id}); log(st,tgt.name+' блокирует удар щитом','good');
      }
    }
    if (foeBlocks(st, src, tgt, type, opt)) blocked = true; /* Улучшенное блокирование врага Classic (165) */
    const classicPhys = classicBlow(src, type);
    /* Э2б (раздел 18): заклинание героя с рангом Classic бьёт от числа своего ранга (часть d или тик o), с разбросом ранга; остальное —
       от силы опорного заклинания (atk) с его разбросом. Тик по времени не разбросан. */
    const part = !classicPhys && !opt.wand && spellPart(src, opt, opt.dot ? 'o' : 'd');
    const spread = part ? (opt.dot ? 0 : part.spread || 0) : src.spellSpread === undefined ? 0.1 : opt.dot ? 0 : src.spellSpread;
    const rank = classicPhys && !opt.wand ? rankHit(st, src, opt, tgt) : null; /* Э4: число ранга умения воина */
    /* opt.flat — число ранга заклинания питомца (Э7 К2, CLASSIC.petSpellRank): урон без разброса силы атаки. */
    let amt = (opt.flat !== undefined ? opt.flat : opt.wand ? wandShot(st, src, opt.secs) : classicPhys ? (rank !== null ? rank : classicHit(st, src, opt, tgt) * (opt.auto && opt.secs !== undefined ? opt.secs / CLASSIC.TURN_SECONDS : 1)) : (part ? (part.ref + itemSpellVs(src, tgt, opt.skill || src.curSkill, opt.dot ? 'o' : 'd')) * src.atk / src.atkBase : src.atk) * (1 + spread * (2 * st.rnd() - 1))) * mult * dmgMult(st, src);
    if (opt.auto && !opt.wand && !classicPhys && opt.secs !== undefined) amt *= opt.secs / CLASSIC.TURN_SECONDS;
    if (src.turnFrac !== undefined && !opt.dot && !opt.refl && !opt.blow) amt *= src.turnFrac; /* blow — один удар врага Classic (165): его время уже без оглушения */ /* оглушение короче хода отняло часть хода врага (Э4б) */
    const howl = type !== 'magic' && !opt.dot && !opt.refl && src.effects ? src.effects.find(function (f) { return f.kind === 'howl'; }) : null;
    if (howl) { amt += howl.amt; src.effects = src.effects.filter(function (f) { return f !== howl; }); } /* Неистовый вой (Classic 24604…): +N к следующему физическому удару */
    if (!opt.dot && !opt.refl) amt += type === 'magic' ? foeTakenFlat(tgt, schoolOf(src, opt)) : foeDmgUp(src) + foeTakenFlat(tgt) + rogueHemo(src, tgt, opt); /* Исступление врага Classic, Зараженная рана на цели (165) */
    amt = Math.max(0, amt + mageMagicTaken(src, tgt, opt, type)); /* Ослабление и Усиление магии (226): до крита, как сила заклинаний Classic */
    const cbEff = (!opt.dot && !opt.refl && !opt.auto && src.effects) ? src.effects.find(function (f) { return f.kind === 'coldblood' && (!f.only || f.only.indexOf(opt.skill) !== -1); }) : null;
    if (cbEff) src.effects = src.effects.filter(function (f) { return f !== cbEff; });
    if (src.side === 'hero' && !opt.dot && !opt.refl && src.effects && src.effects.some(function (f) { return f.kind === 'hidden'; })) src.effects = src.effects.filter(function (f) { return f.kind !== 'hidden'; });
    const whiteBlock = blocked && opt.auto && tgt.side === 'hero'; /* белый удар — один бросок: либо блок, либо крит (VMaNGOS Unit::RollMeleeOutcomeAgainst); умение врага может и то и другое */
    const crit = !!cbEff || !opt.noCrit && !opt.dot && !whiteBlock && st.rnd() < (type === 'magic' && !opt.wand ? spellCritOf(src) : (src.crit || 0) + (type !== 'magic' ? foeCritUp(src) + weaponSkillOf(src, opt) * CLASSIC.DEFENSE_POINT : 0)) + (opt.critBonus || 0) + (classicPhys && src.cls === 'hunter' ? hunterCritBonus(src, opt) : 0) + (classicPhys && src.cls === 'rogue' ? rogueCritBonus(src, opt) : 0) - (tgt.critCut || 0) + (!opt.dot && src.effects && src.effects.some(function (f) { return f.kind === 'reckless'; }) ? 1 : 0);
    if (crit) amt *= (src.proto ? protoCritMul(src, opt) : classicPhys || (src.pet && type !== 'magic') || (src.foe && type !== 'magic') ? Math.max(CLASSIC.CRIT_MULTIPLIER.physical, src.critMul || 0) : (src.critMul || 1.5)); /* решение 9: физический крит ×2 (и у питомца) */
    if (crit && classicPhys && src.cls === 'hunter') amt *= hunterCritMul(src, opt, tgt, CLASSIC.CRIT_MULTIPLIER.physical) / CLASSIC.CRIT_MULTIPLIER.physical; /* Смертельные выстрелы, Убийство (228) */
    if (crit && src.cls === 'warlock') amt *= warlockCritMul(src, opt); /* Разгром (229) */
    if (crit && classicPhys && src.cls === 'rogue') amt *= rogueCritMul(src, opt); /* Смертоносность (224) */
    if (crit && src.cls === 'mage') amt *= mageCritMul(src, opt); /* Ледяные осколки (226) */
    if (crit && src.cls === 'druid') amt *= druidCritMul(src, opt); /* Отмщение (223) */
    if (src.proto) amt *= protoWeaponMul(src, opt);
    if (src.wt) amt *= talentDmgMul(src, opt, tgt);
    if (crit && src.pet && src.frenzy && st.rnd() < src.frenzy) addEffect(src, { kind: 'haste', amt: HUNTER_CLASSIC.frenzy.pct, sec: HUNTER_CLASSIC.frenzy.secs, src: src.id, name: 'Эффект бешенства', icon: '🐺' }); /* талант охотника (19621…): шанс 20% за ранг */
    if (src.petDmg) amt *= src.petDmg; /* Неудержимое неистовство охотника: урон питомца +4% за ранг */
    const bw = src.effects && src.effects.find(function (f) { return f.kind === 'bwrath'; }); if (bw) amt *= 1 + bw.amt; /* Звериный гнев (19574): +50% урона питомца */
    if (src.effects && src.effects.some(function (f) { return f.kind === 'deathwish'; })) amt *= DEATHWISH.dealt;
    if (type !== 'magic' && src.effects) src.effects.forEach(function (f) { if (f.kind === 'avatar') amt *= f.amt; }); /* «Аватара» Магни (237): физический урон */
    if (!opt.auto && !opt.dot && src.pushMul !== undefined) amt *= src.pushMul; /* канал, укороченный ударами (Spell::DelayedChannel) */
    if (src.deadZone && !opt.dot) amt *= DISTANCE.deadZone;
    if (src.effects && src.effects.some(function (f) { return f.kind === 'pi'; }) && type === 'magic') amt *= 1.2; /* Придание сил (10060): урон заклинаний, не оружия */
    if (src.side === 'enemy') { const wk = src.effects.find(function (f) { return f.kind === 'weak'; }); if (wk) amt *= 1 - (wk.amt || 0.15); } /* amt: Улучшенный деморализующий крик */
    if (src.side === 'enemy' && type !== 'magic') amt *= demoShare(src);
    if (src.side === 'enemy') amt = warlockWeakened(src, amt, opt, type); /* Проклятия слабости и безрассудства (229) */
    amt *= warlockTakenMul(src, tgt, opt, type); /* Проклятия стихий и Тьмы, Улучшенная стрела Тьмы (229) */
    amt *= mageTakenMul(src, tgt, opt, type); /* Уязвимость к огню (226) */
    amt *= rogueTakenMul(tgt); /* Улучшенный удар по почкам (224) */
    if (src.meleeMul && opt.auto && type !== 'magic') amt *= src.meleeMul; /* Нечестивая сила: удары демона ближнего боя (229) */
    if (src.stanceDealt) amt *= src.stanceDealt;
    if (tgt.stanceTaken) amt *= tgt.stanceTaken;
    amt *= foeStanceMul(src, 'dealt') * foeStanceMul(tgt, 'taken'); /* стойка врага Classic (165) */
    if (tgt.effects.some(function (f) { return f.kind === 'reckless'; })) amt *= WARRIOR_CLASSIC.recklessTaken; /* Безрассудство: получаемый урон +20% (Classic) */
    if (src.shadowform && type === 'magic' && schoolOf(src, opt) === 'shadow') amt *= 1.15; /* 15473: урон Тьмой, не жезлом другой школы */
    if (src.mdAll) amt *= 1 + src.mdAll;
    const vgn = src.effects && src.effects.find(function (f) { return f.kind === 'veng'; }); if (vgn) amt *= 1 + 0.05 * vgn.stacks;
    if (tgt.mdTaken && type !== 'magic') amt *= 1 - tgt.mdTaken; /* Мастер-демонолог с демоном Бездны: физический урон (229) */
    if (tgt.shadowform && type !== 'magic') amt *= 0.85; /* Облик Тьмы: −15% физического урона (Classic; шаг 4) */
    if (tgt.spellWard && type === 'magic') amt *= 1 - tgt.spellWard; /* шаг 4: талант «Защита от заклинаний» */
    const school = type === 'magic' ? schoolOf(src, opt) : null;
    const bnc = banishCover(tgt);
    if (bnc >= 1) { emit(st, { t: 'dmg', src: src.id, tgt: tgt.id, amt: 0, absorbed: 0, crit: false, dot: !!opt.dot, auto: !!opt.auto, immune: true }); return 0; } /* Изгнание: неуязвим (229) */
    if (bnc > 0) amt *= 1 - bnc; /* Изгнание кончается в этом ходу: урон проходит в той доле хода, что враг действует (turnFrac) */
    if (school && !opt.pure && immuneTo(tgt, school)) { /* иммунитет к школе (элементаль к своей стихии, Classic) */
      emit(st, { t: 'dmg', src: src.id, tgt: tgt.id, amt: 0, absorbed: 0, crit: false, dot: !!opt.dot, auto: !!opt.auto, immune: true, school: school });
      log(st, tgt.name + ': невосприимчивость (' + MAGIC_SCHOOLS[school] + ')', ''); return 0;
    }
    /* Защита от огня или от магии льда мага с Улучшенной защитой от огня или Защитой от льда (226): шанс отразить заклинание этой школы. */
    const wrd = school && !opt.dot && !opt.refl && src.side === 'enemy' && tgt.effects.find(function (f) { return f.kind === 'shield' && f.reflect > 0 && f.school === school; });
    if (wrd && src.hp > 0 && st.rnd() < wrd.reflect) {
      emit(st, { t: 'dmg', src: src.id, tgt: tgt.id, amt: 0, absorbed: 0, crit: false, dot: false, auto: !!opt.auto, immune: true, school: school }); log(st, tgt.name + ': «' + wrd.name + '» отражает заклинание', 'good');
      damage(st, tgt, src, 1, { type: 'magic', refl: true, noCrit: true, flat: amt, school: school }); return 0;
    }
    /* Отражение заклинаний врагом Classic (Оберег от сглаза, 165): шанс вернуть заклинание героя в него самого. */
    const srf = school && !opt.dot && !opt.refl && src.side === 'hero' && tgt.foe && tgt.effects.find(function (f) { return f.kind === 'spellreflect'; });
    if (srf && src.hp > 0 && st.rnd() < srf.chance) {
      emit(st, { t: 'dmg', src: src.id, tgt: tgt.id, amt: 0, absorbed: 0, crit: false, dot: false, auto: !!opt.auto, immune: true, school: school }); log(st, tgt.name + ': «' + srf.name + '» отражает заклинание', 'bad');
      damage(st, tgt, src, 1, { type: 'magic', refl: true, noCrit: true, flat: amt, school: school }); return 0;
    }
    if (st.pal) amt = paladinDmgMod(st, src, tgt, opt, type, school, amt); /* ауры, благословения, печати и таланты паладина (227) */
    const sres = school && !opt.pure ? resistRoll(st, resistOf(tgt, school), src.level) : 0;
    if (sres) amt *= 1 - sres;
    if (!opt.pure && type !== 'magic') amt *= 1 - ((tgt.armorValue ? CLASSIC.armorReduction(Math.max(0, armorAfterSunder(tgt) + armorUp(tgt) - rogueArmorIgnore(src)), unitLevel(src)) : 0) + tgt.armor);
    tgt.effects.forEach(function (f) { if (f.kind === 'wall' && !(f.phys && type === 'magic')) amt *= f.mult; }); /* phys — Дубовая кожа (223) */
    let blockedAmt = 0;
    if (blocked) { blockedAmt = Math.min(amt, tgt.foe ? foeBlockValue(tgt) : blockValue(tgt) * (tgt.blockMul || 1)); amt -= blockedAmt; } /* Э4б: блок воина снимает значение блока щита (Classic), весь удар — если оно больше */
    const fullBlock = blockedAmt > 0 && amt <= 0;
    amt = fullBlock ? 0 : Math.max(1, Math.round(amt));
    if (st.pal && tgt.side === 'hero' && src.side === 'enemy') amt = paladinSacrifice(st, src, tgt, amt); /* Благословение жертвенности */
    if (tgt.soulLink && src.side === 'enemy') amt = warlockSoulLink(st, src, tgt, amt); /* Связка души (229) */
    let absorbed = 0;
    const gs = tgt.side === 'hero' ? tgt.effects.find(function (f) { return f.kind === 'healup' && f.cheat; }) : null;
    if (gs && tgt.hp - amt <= 0) {
      tgt.effects = tgt.effects.filter(function (f) { return f !== gs; });
      absorbed = amt; amt = 0;
      const back = Math.max(0, Math.round(tgt.maxHp * 0.5) - tgt.hp); tgt.hp += back;
      const gsrc = byId(st, gs.src); if (gsrc && gsrc.side === 'hero') gsrc.stats.heal += back;
      emit(st, { t: 'heal', src: gs.src, tgt: tgt.id, amt: back, crit: false, hot: false });
      log(st, tgt.name + ' спасён Духом-хранителем', 'skill');
    }
    /* school: Защита от темной магии — только урон Тьмой (229); Защита от огня и от магии льда — своя школа, Щит маны — физический урон (226). */
    const sh = tgt.effects.find(function (f) { return f.kind === 'shield' && (!f.school || f.school === school || (f.school === 'phys' && !school) || (f.school === 'magic' && school && school !== 'phys')); }); /* magic — камень чар (229) */
    if (sh) {
      absorbed = Math.min(sh.amt, amt);
      if (sh.drain) { absorbed = Math.min(absorbed, Math.floor((tgt.mana || 0) / sh.drain)); tgt.mana = Math.max(0, (tgt.mana || 0) - absorbed * sh.drain); } /* Щит маны: мана за каждую единицу (226) */
      sh.amt -= absorbed; amt -= absorbed;
      if (sh.amt <= 0 || (sh.drain && tgt.mana < sh.drain)) tgt.effects = tgt.effects.filter(function (f) { return f !== sh; });
    }
    const dealt = Math.min(tgt.foe && tgt.foe.floor ? tgt.hp - 1 : tgt.hp, amt); /* floor: Вайтмейн не погибает, пока не воскресит Могрейна (165) */
    tgt.hp -= dealt;
    /* Контроль, который снимает урон (Сковывание нежити, как в Classic): любой урон освобождает цель. brkHit (корни Кольца льда, «Damage
       caused may interrupt the effect») — прямой урон с шансом rootBreak: тики DoT, периодическая Снежная буря (opt.periodic) и ответный урон
       (Шипы — opt.refl, в VMaNGOS TriggerDamageShields) не снимают; это не контроль, который отряд обходит (heldOff/shackleUp, 130, смотрят только brk). */
    const brkNow = function (f) { return f.brk || (f.brkHit && !opt.dot && !opt.periodic && !opt.refl && st.rnd() < rootBreak(tgt, dealt)); };
    const br = dealt > 0 && tgt.hp > 0 ? tgt.effects.filter(brkNow) : [];
    if (br.length) { tgt.effects = tgt.effects.filter(function (f) { return br.indexOf(f) === -1; }); log(st, tgt.name + ': урон снимает контроль', 'info'); br.forEach(function (f) { hunterWake(st, tgt, f); }); }
    if (dealt > 0 && !opt.dot && !opt.refl) {
      if (src.side === 'hero' && tgt.side === 'enemy' && opt.auto && !opt.seal && type === 'phys') gainRage(src, dealt * RAGE_CFG.autoFactor / rageConversion(src.level), 'auto');
      if (src.side === 'enemy' && tgt.side === 'hero') gainRage(tgt, dealt * RAGE_CFG.takenFactor / rageConversion(tgt.level), 'taken');
      if (src.side === 'enemy' && tgt.side === 'hero' && !tgt.pet && tgt.cls !== 'hunter' && (rangedHero(tgt) || tgt.cls === 'paladin') && !(st.pal && paladinKeepCast(st, tgt)) && !tgt.effects.some(function (f) { return f.keepCast; })) { tgt.pushback = (tgt.pushback | 0) + 1; tgt.struckAt = battleSec(st); } /* шаг 3б: сбитый каст; владелец 2026-12-10: сбивает любое прямое попадание, и магией тоже (DoT и отражение — нет) */
      if (src.wtRageChance && opt.auto && tgt.side === 'enemy' && st.rnd() < src.wtRageChance) gainRage(src, 1, 'talent');
      foeStruck(st, src, tgt, type, opt); /* Морозный доспех врага Classic: Окоченение на атакующем (165) */
    }
    if (src.side === 'hero' && !opt.auto) src.spellOut = (src.spellOut || 0) + dealt; /* урон действий за секунду хода — для выбора жезла (wandTail) */
    if (src.side === 'hero') { src.stats.dmg += dealt; addThreat(tgt, src, (dealt + absorbed) * src.threatMult * (opt.threatBonus || 1) * (src.effects.some(function (f) { return f.kind === 'rf'; }) ? (src.rfMul || 1.6) : 1)); }
    if (tgt.side === 'hero') tgt.stats.taken += dealt;
    else if (charmOf(src) && src !== tgt) tgt.mcAgg = src.id; /* задетый подконтрольным бьёт его (225) */
    emit(st, { t: 'dmg', src: src.id, tgt: tgt.id, amt: dealt, absorbed, crit, dot: !!opt.dot, auto: !!opt.auto, blocked: blockedAmt ? Math.round(blockedAmt) : undefined, fx: opt.fx || undefined, resisted: sres || undefined });
    if (st.test && src.side === 'hero' && !src.dummy) { const so = src.pet ? byId(st, src.owner) : src; st.series.push([so ? (so.stats.turns || 0) : 0, so ? so.id : src.id, dealt, crit ? 1 : 0]); }
    if (crit && !opt.dot && !opt.refl) { if (src.side === 'hero' && !src.pet && src.pids) onCrit(st, src, tgt, type); if (src.side === 'enemy' && tgt.side === 'hero' && tgt.pids && tgt.pids.indexOf('reckon') !== -1) tgt.extraAuto = true; }
    if (crit && !opt.dot && !opt.refl && tgt.side === 'hero' && tgt.wt && tgt.hp > 0) { if (tgt.cls === 'paladin') paladinCritTaken(st, tgt); else talentCritTaken(st, tgt, dealt); }
    if (src.cls === 'warrior' && src.side === 'hero' && dealt + absorbed > 0) talentBlow(st, src, tgt, opt); /* Исступление, Мощный удар щитом (240) */
    if (src.proto) protoAfterHit(st, src, tgt, mult, opt, crit, dealt);
    if (src.side === 'hero' && !opt.refl && dealt > 0 && school === 'shadow' && src.effects.some(function (f) { return f.kind === 'vemb'; })) alive(st.heroes).forEach(function (x) { heal(st, src, x, dealt * (src.vembPct || VAMP_EMBRACE), { noCrit: true }); });
    if (tgt.side === 'hero' && src.side === 'enemy' && !opt.dot && !opt.refl && src.hp > 0 && type !== 'magic') { retaliate(st, tgt, src, opt); if (druidClassic(tgt) && tgt.hp > 0) druidStruck(st, tgt, src, opt); /* Природный захват (223) */ }
    if (tgt.pet && src.side === 'enemy' && !opt.dot && !opt.refl && src.hp > 0 && type !== 'magic') { /* Порченая кровь (Э7 К2): каждый удар врага за ход — слой −силы атаки ранга, до 5, 10 с */
      const tb = tgt.effects.find(function (f) { return f.kind === 'tainted'; });
      if (tb) { const n = opt.blow ? 1 : Math.max(1, Math.round(atkSwings(src))), f = src.effects.find(function (x) { return x.kind === 'taint' && x.src === tgt.id; });
        if (f) { f.stacks = Math.min(tb.stacks, f.stacks + n); f.sec = tb.apSecs; } else addEffect(src, { kind: 'taint', ap: tb.ap, stacks: Math.min(tb.stacks, n), sec: tb.apSecs, src: tgt.id, name: tb.name, icon: tb.icon }); }
    }
    if (tgt.side === 'hero' && src.side === 'enemy' && !opt.dot && !opt.refl && src.hp > 0) { tgt.effects.filter(function (f) { return f.kind === 'reflect' && (!f.meleeOnly || type !== 'magic'); }).forEach(function (rfl) { if (tgt.hp > 0 && src.hp > 0) damage(st, tgt, src, rfl.flat !== undefined ? (opt.blow ? 1 : atkSwings(src)) : rfl.amt, { type: rfl.dtype || 'magic', refl: true, noCrit: true, flat: rfl.flat, school: rfl.school }); /* flat: Огненный щит беса — урон ранга за каждый удар; удар врага в движке — весь его ход (6 с / время атаки) */ }); }
    if (tgt.side === 'hero' && src.side === 'enemy' && !opt.dot && !opt.refl && type !== 'magic' && src.hp > 0 && tgt.hp > 0) itemStruck(st, tgt, src, opt); /* вещи: «когда вас ударили» (236) */
    if (st.pal) paladinAfterHit(st, src, tgt, opt, type, crit, dealt); /* печати, Правосудия, Аура воздаяния, таланты паладина (227) */
    if (src.side === 'hero' && !opt.dot && dealt > 0 && type !== 'magic' && src.hp > 0) bloodthirstHeal(st, src, opt);
    if (tgt.hp <= 0 && tgt.side === 'enemy' && src.spiritTap && st.rnd() < src.spiritTap) addEffect(src, { kind: 'spirittap', sec: 15, src: src.id, name: 'Захват духа', icon: '👻' }); /* шаг 4 */
    if (tgt.hp <= 0 && tgt.spiritRedemption) priestRedemption(st, tgt);
    if (tgt.hp <= 0 && st.pal && tgt.cls === 'paladin' && tgt.side === 'hero') paladinDown(st, tgt);
    if (druidClassic(src) && dealt > 0) { druidSwing(st, src, opt); if (crit) druidCrit(st, src, tgt, opt); } /* Знамение ясности (223), Изначальное и Кровавое неистовство (221) */
    if (isRogue(src) && tgt.side === 'enemy') { const up = tgt.hp > 0; rogueAfterHit(st, src, tgt, opt, type, crit, dealt); if (up && tgt.hp <= 0) return dealt + absorbed; } /* яды, таланты оружия (224); добил яд — смерть уже отмечена */
    if (classicPhys && !opt.dot && !opt.refl && !opt.extra && !opt.wand && tgt.side === 'enemy' && tgt.hp > 0) { itemStrikes(st, src, tgt, opt); if (tgt.hp <= 0) return dealt + absorbed; } /* вещи: «при попадании» (236); добил эффект — смерть уже отмечена */
    if (tgt.hp <= 0 && tgt.side === 'enemy') alive(st.heroes).forEach(function (x) { if (comboFighter(x)) comboKilled(x, tgt); if (isRogue(x) && x === src) rogueKilled(x); });
    if (tgt.hp <= 0) kill(st, tgt);
    return dealt + absorbed;
  }

  function heal(st, src, tgt, raw, opt) {
    opt = opt || {};
    if (tgt.hp <= 0) return 0;
    /* Э2б (раздел 18): прямое лечение с рангом Classic — от числа своего ранга (raw идёт от силы опорного лечения healBase); тик не разбросан. */
    const part = !opt.hot && spellPart(src, opt, 'h');
    if (part) raw = raw * part.ref / src.healBase;
    const spread = opt.exact ? 0 : part ? part.spread || 0 : src.healSpread === undefined ? 0.1 : opt.hot ? 0 : src.healSpread;
    let amt = raw * (1 + spread * (2 * st.rnd() - 1));
    amt = Math.max(0, amt + mageMagicHeal(src, tgt, opt)); /* Ослабление и Усиление магии (226): до крита, как сила лечения Classic */
    const fav = src.effects && !opt.hot ? src.effects.find(function (f) { return f.kind === 'favor'; }) : null;
    const crit = fav ? true : (!opt.noCrit && !opt.hot && st.rnd() < spellCritOf(src) + (opt.critBonus || 0));
    if (fav) src.effects = src.effects.filter(function (f) { return f !== fav; });
    if (crit) amt *= 1.5;
    if (src.effects && src.effects.some(function (f) { return f.kind === 'pi'; })) amt *= 1.2;
    if (!opt.hot && src.pushMul !== undefined) amt *= src.pushMul;
    if (st.pal) amt = paladinHealMod(st, src, tgt, opt, amt);
    if (crit && src.pids) { if (src.pids.indexOf('illum') !== -1 && src.maxMana) src.mana = Math.min(src.maxMana, src.mana + 5); } if (crit && opt.insp && src.inspireAmt) addEffect(tgt, { kind: 'armorup', amt: src.inspireAmt, sec: 15, src: src.id, name: 'Вдохновение', icon: '✨' }); /* шаг 4: талант жреца «Вдохновение» */
    const hr = tgt.effects.reduce(function (a, f) { return f.kind === 'healred' ? a + f.amt * (f.stacks || 1) : a; }, 0);
    if (hr) amt *= Math.max(0.1, 1 - hr);
    amt = Math.max(0, amt - tgt.effects.reduce(function (a, f) { return f.kind === 'healflat' ? a + f.amt : a; }, 0)); /* Нейтрализующий яд (224): −N за слой */
    const hu = tgt.effects.reduce(function (a, f) { return f.kind === 'healup' ? a + f.amt : a; }, 0);
    if (hu) amt *= 1 + hu;
    amt = Math.round(amt);
    const eff = Math.min(amt, tgt.maxHp - tgt.hp);
    tgt.hp += eff;
    if (st.test && src.side === 'hero' && !src.dummy) st.hlog.push([src.stats.turns || 0, src.id, eff, amt - eff]);
    if (src.side === 'hero' && eff > 0) {
      src.stats.heal += eff; src.spellOut = (src.spellOut || 0) + eff;
      const foes = alive(st.enemies);
      foes.forEach(function (e) { addThreat(e, src, eff * 0.5 * (src.healThreat || 1) * (opt.threat === undefined ? 1 : opt.threat) / Math.max(1, foes.length)); }); /* Скрытность, Улучшенное спокойствие (223) */
    }
    emit(st, { t: 'heal', src: src.id, tgt: tgt.id, amt: eff, over: amt > eff ? amt - eff : undefined, crit, hot: !!opt.hot, fx: opt.fx || undefined }); /* over — лечение сверх здоровья */
    return eff;
  }

  function kill(st, u) {
    u.hp = 0; u.effects = [];
    if (u.pet) { const o = byId(st, u.owner); if (o && o.soulLink) warlockUnlink(o, u); bloodPact(st); } /* Связка души рвётся, Кровавый договор спадает, когда демон погиб (229) */
    emit(st, { t: 'death', id: u.id });
    log(st, u.name + (u.totem ? ' — тотем разбит' : ' погибает'), u.side === 'hero' ? 'bad' : 'good');
    totemsGone(st, u); /* тотемы гибнут с хозяином (165) */
    if (u.foe) foeDeath(st, u); /* события EventAI «смерть»: Снид из Крошилки, исступление Вожака Дробящего Хребта (165) */
    if (u.side === 'hero') { u.falls = (u.falls || 0) + 1; st.enemies.forEach(function (e) { delete e.threat[u.id]; }); } /* falls — сколько раз погиб: износ вещей (src/core/durability.js) */
    heroCharmCheck(st); /* Господство над разумом кончается (165) */
  }

  /* Владелец 2026-12-05: боссы невосприимчивы к контролю — сон, овца, страх, корни, замедление на них не ложатся; оглушение с 2026-12-31 — по базе существа (stunImmune, 205) (warcraft.wiki.gg «Boss»: почти все боссы невосприимчивы к контролю). */
  const BOSS_IMMUNE = { stun: true, root: true, slow: true };
  /* Не берёт контроль: Жажда смерти воина — страх (12328), Звериный гнев питомца — любой (19574: «не остановить, пока не убьёшь»). */
  function unshaken(u, kind) { return !!kind && u.effects.some(function (f) { return f.kind === 'bwrath' || f.kind === 'deathwish' && kind === 'fear'; }); }
  function addEffect(u, eff) {
    if (u.side === 'enemy' && (trueStun(eff) ? stunImmune(u) : u.boss && BOSS_IMMUNE[eff.kind])) { (u.immuneQ || (u.immuneQ = [])).push(eff.name); return; }
    if (eff.fear && u.effects.some(function (f) { return f.kind === 'creckless'; })) { (u.immuneQ || (u.immuneQ = [])).push(eff.name); return; } /* Проклятие безрассудства: страх и ужас не действуют (Classic, 229) */
    if (eff.fear && !eff.turn && fearImmune(u)) { (u.immuneQ || (u.immuneQ = [])).push(eff.name); return; } /* нежить не боится страха и ужаса (205); Изгнание нежити — свой механизм (turn) */
    if ((eff.kind === 'root' || eff.kind === 'slow') && unshaken(u, eff.kind)) return;
    if (eff.bleed && bleedImmune(u)) { (u.immuneQ || (u.immuneQ = [])).push(eff.name); return; } /* Classic: механизмы и элементали не кровоточат */ /* показ: «Иммунитет» (событие immune в конце хода, step) */
    /* Устранение болезни (жрец 32): пока действует, новые болезни врагов не ложатся. */
    if (eff.disease && String(eff.src || '').charAt(0) !== 'h' && u.effects.some(function (f) { return f.kind === 'abolish'; })) return;
    if ((eff.kind === 'root' || eff.kind === 'slow') && String(eff.src || '').charAt(0) !== 'h' && hasEff(u, 'freedom')) return; /* Благословение свободы (227): корни и замедления не ложатся */
    if (eff.poison && String(eff.src || '').charAt(0) !== 'h' && hasEff(u, 'abolishpoison')) return; /* Устранение яда (223) */
    if (stoneEnds(eff) && u.effects.some(function (f) { return f.stone; })) return; /* Каменная форма (090): яды, болезни и кровотечения не ложатся */
    u.effects = u.effects.filter(function (f) { return !(f.kind === eff.kind && f.src === eff.src && f.name === eff.name && !f.gear === !eff.gear); }); /* gear — эффект вещи (236): одно имя с умением героя, но другое заклинание */
    if (eff.sec === null) { eff.sec = Infinity; eff.permanent = true; } /* без срока (длительность −1 в данных Classic): стойки, оружие Смайта (165) */
    if (eff.sec !== undefined && u.inTurn) eff.sec += u.clock || 0; /* наложен в свой ход: секунды идут с этого места хода (конец хода спишет весь ход) */
    u.effects.push(eff);
    if (eff.kind === 'silence' && u.foe) u.lockQ = true; /* враг Classic: блок школы (Удар щитом, Зуботычина, Антимагия) — над ним «Прервано» (170, владелец 2026-12-19 В6) */
  }
  /* Немота талантов прерывания (Улучшенный удар щитом, Улучшенная Антимагия: шанс 50% за ранг). В Classic она идёт вместе с запретом школы и
     короче его, а у врагов игры одна школа — талант ничего бы не давал. Владелец 2026-12-23: немота после запрета, секунды складываются. */
  function lockSilence(st, h, e, rank, lockSecs, secs) {
    if (!rank || e.hp <= 0 || st.rnd() >= 0.5 * rank) return;
    const f = e.effects.find(function (x) { return x.kind === 'silence' && x.src === h.id; }); if (f) f.sec += secs;
  }
  /* Э4б (spec §6 п. 1, владелец 2026-12-14): длительность эффекта воина — секунды Classic по часам боя (поле sec), остальные классы пока
     в ходах (turns, хвост Х17). В начале хода носителя эффект покрывает min(sec, 6) секунд этого хода (cover, доля хода); конец хода
     носителя списывает его ход, 2 с. Оглушение и страх короче хода забирают свои секунды у хода цели: враг бьёт долю хода (turnFrac). */
  function effectSecs(f) { return f.sec !== undefined; }
  function stunCover(u) { return u.effects.reduce(function (a, f) { return f.kind === 'stun' && effectSecs(f) ? Math.max(a, f.cover === undefined ? Math.min(1, f.sec / CLASSIC.TURN_SECONDS) : f.cover) : a; }, 0); }
  function stunned(u) { return u.effects.some(function (f) { return f.kind === 'stun' && !effectSecs(f); }) || stunCover(u) >= 1 - 1e-9; }
  /* Оставшееся время эффекта для иконки и карточки (script-06): секунды («8 с») или ходы; без срока — пусто. */
  function effTimeText(f) { if (!f || f.permanent || f.kind === 'enrage' || f.kind === 'shield') return ''; if (effectSecs(f)) return f.sec >= 60 ? Math.ceil(f.sec / 60 - 1e-9) + '\u00a0мин' : f.sec > 0 ? Math.ceil(f.sec - 1e-9) + '\u00a0с' : ''; /* минуты — как в WoW (бафф жертвы 30 мин, проклятия 2 мин) */ /* неразрывный пробел: на значке над фигуркой — одной строкой */ const left = f.kind === 'mc' ? f.left * CLASSIC.TURN_SECONDS : (f.turns || 0) * CLASSIC.ROUND_SECONDS; /* mc — сколько жрец ещё держит контроль (225); turns — круги по 6 с */ return left > 0 ? Math.ceil(left - 1e-6) + '\u00a0с' : ''; }
  /* Убывание оглушений против существ (MaNGOS Zero SpellMgr GetDiminishingReturnsGroupType, DRTYPE_ALL): в одной группе по одной цели
     подряд — полностью, 50%, 25%, затем невосприимчивость; счёт сбрасывается через 15 с после конца последнего. Группы воина: вызванные
     (оглушение Рывка, Улучшенного реванша — DIMINISHING_TRIGGER_STUN) и прямые (Перехват, Оглушающий удар — DIMINISHING_CONTROL_STUN). */
  const STUN_DR = Object.freeze({ steps: [1, 0.5, 0.25], reset: 15 });
  function stunSecs(u, secs, group) {
    const dr = u.dr || (u.dr = {}), d = dr[group] && dr[group].sec > 0 ? dr[group] : { n: 0, sec: 0 };
    const k = d.n < STUN_DR.steps.length ? STUN_DR.steps[d.n] : 0;
    dr[group] = { n: d.n + 1, sec: secs * k + STUN_DR.reset };
    return secs * k;
  }
  /* Конец хода носителя (170 step): секундные эффекты теряют длину хода, счётчики убывания идут, доля хода сбрасывается. */
  function effectsEnd(st, u) {
    const T = CLASSIC.TURN_SECONDS;
    u.effects = u.effects.filter(function (f) { if (!effectSecs(f)) return true; f.sec -= T; delete f.cover; if (f.sec > 1e-9) return true; if (f.kind === 'laststand') lastStandOff(u, f); hunterWake(st, u, f); return false; });
    if (u.mongooseAt > 0) u.mongooseAt = Math.max(0, u.mongooseAt - T); /* окна Укуса мангуста и Контратаки (5 с Classic, 228) */
    if (u.riposteAt > 0) u.riposteAt = Math.max(0, u.riposteAt - T); /* окно Ответного удара (224) */
    if (u.counterAt > 0) u.counterAt = Math.max(0, u.counterAt - T);
    if (u.sweepSec > 0 && (u.sweepSec -= T) <= 1e-9) { u.sweepSec = 0; u.sweepCharges = 0; } /* Размашистые удары: 20 с на часах боя */
    if (u.dr) Object.keys(u.dr).forEach(function (g) { u.dr[g].sec -= T; });
    delete u.turnFrac;
  }

  const DEATHWISH = Object.freeze({ dealt: 1.20, armor: 0.8 }); /* Жажда смерти (12328): урон +20%, броня и сопротивления −20% (Э4б) */
  /* Замедление бега (slow) сюда не входит: в Classic оно не мешает бить и колдовать — враг только дольше подходит (160). */
  function effSpd(u) {
    let m = 1;
    const hs = u.effects ? u.effects.find(function (f) { return f.kind === 'haste'; }) : null;
    if (hs) m += hs.amt;
    const ab = u.effects ? u.effects.find(function (f) { return f.kind === 'arcb'; }) : null;
    if (ab) m -= 0.05 * ab.stacks;
    return u.spd * m;
  }
  function nextActor(st) {
    const units = all(st).filter(function (u) { return u.hp > 0 && !u.totem; });
    let ready = units.filter(function (u) { return u.tm >= TM; });
    if (!ready.length) {
      let ticks = Infinity;
      units.forEach(function (u) { ticks = Math.min(ticks, Math.ceil((TM - u.tm) / effSpd(u))); });
      units.forEach(function (u) { u.tm += effSpd(u) * ticks; });
      battleTicks(st, ticks); /* секунда боя (125) */
      ready = units.filter(function (u) { return u.tm >= TM; });
    }
    ready.sort(function (a, b) { return b.tm - a.tm; });
    return ready[0];
  }

  function turnOrder(st, n) {
    const sim = all(st).filter(function (u) { return u.hp > 0 && !u.totem; }).map(function (u) { return { id: u.id, tm: u.tm, spd: effSpd(u) }; });
    const out = [];
    for (let i = 0; i < n && sim.length; i++) {
      let ready = sim.filter(function (u) { return u.tm >= TM; });
      if (!ready.length) {
        let ticks = Infinity;
        sim.forEach(function (u) { ticks = Math.min(ticks, Math.ceil((TM - u.tm) / u.spd)); });
        sim.forEach(function (u) { u.tm += u.spd * ticks; });
        ready = sim.filter(function (u) { return u.tm >= TM; });
      }
      ready.sort(function (a, b) { return b.tm - a.tm; });
      ready[0].tm -= TM;
      out.push(ready[0].id);
    }
    return out;
  }

  function startTurn(st, u) {
    if (u.maxEnergy && !comboFighter(u)) u.energy = Math.min(u.maxEnergy, Math.max(0, Number.isFinite(u.energy) ? u.energy : 0) + ENERGY_CFG.regen);
    if (!(u.side === 'hero' && !u.pet && !u.dummy)) Object.keys(u.cd).forEach(function (k) { if (u.cd[k] > 0) u.cd[k] = Math.max(0, u.cd[k] - (u.pet ? 1 : 1 / ROUND_TURNS)); if (u.cd[k] < 1e-6) u.cd[k] = 0; }); /* у героя перезарядки идут по часам хода (cdTick, 130) */
    if (u.proto && u.tal && u.tal.anger > 0) gainRage(u, ARMS_PROTO.angerRage / ROUND_TURNS, 'anger');
    if (u.side === 'hero' && u.maxMana) {
      u.mana = Math.min(u.maxMana, u.mana + manaRegenOf(u)); /* правило пяти секунд — manaAgo (решение 8; 225, 130) */
      if (u.oom && u.mana >= u.maxMana * MANA_CFG.oomBack) u.oom = false;
    }
    itemHealthTick(u); /* здоровье за 5 с от вещей (236) */
    hunterSpiritBond(st, u); /* талант охотника (228) */
    const list = u.effects.slice();
    for (let i = 0; i < list.length; i++) {
      const f = list[i];
      if (u.hp <= 0) break;
      if (u.effects.indexOf(f) === -1) continue;
      const src = f.src ? byId(st, f.src) : null;
      if (effectSecs(f)) f.cover = Math.min(1, Math.max(0, f.sec) / CLASSIC.TURN_SECONDS);
      if (f.every) { f.due = (f.due || 0) + f.cover * CLASSIC.TURN_SECONDS; if (f.due < f.every - 1e-9) continue; f.due -= f.every; } /* тик раз в every секунд, как в Classic, — доля every / dur */
      if (f.kind === 'dot' && src && !(src.cls === 'warlock' && warlockTick(st, src, u, f))) { const mm = f.ramp ? f.ramp[Math.min(f.tick || 0, f.ramp.length - 1)] : f.agony ? f.mult * warlockAgonyShare(f) : effectSecs(f) ? f.mult * (f.every || f.cover * CLASSIC.TURN_SECONDS) / f.dur : f.mult / ROUND_TURNS; f.tick = (f.tick || 0) + 1; const dd = damage(st, src, u, mm, { type: f.bleed ? 'phys' : 'magic', dot: true, pure: !!f.bleed, fx: f.name, skill: f.skill, flat: f.flat, school: f.school, threatBonus: f.threatBonus }); /* flat — весь урон ранга (ловушки и Укус виверны охотника, 228); тик берёт свою долю множителем */ if (f.vt && dd) alive(st.heroes).forEach(function (x) { if (x.maxMana) x.mana = Math.min(x.maxMana, x.mana + dd * 0.05); }); if (f.drain && dd > 0 && src.hp > 0) heal(st, src, src, dd, { hot: true, noCrit: true, fx: f.name }); /* Вытягивание жизни (229) */ }
      if (f.kind === 'ragegen') gainRage(u, f.per * f.cover * CLASSIC.TURN_SECONDS, 'regen'); /* Кровавая ярость: ярость за покрытые секунды хода (Э4б) */
      if (f.kind === 'furyregen') druidRegenTick(st, u, f, f.cover * CLASSIC.TURN_SECONDS); /* Неистовое восстановление (221): ярость в здоровье */
      if (f.kind === 'hot' && src) heal(st, src, u, f.perSec ? f.perSec * f.cover * CLASSIC.TURN_SECONDS : f.dur ? f.amt * f.cover * CLASSIC.TURN_SECONDS / f.dur : f.amt / ROUND_TURNS, { hot: true, fx: f.name }); /* perSec — лечение в секунду за покрытые секунды хода (Обновление врага Classic, 165) */ /* owner 2026-12-04: effects cast before death keep ticking until they expire */
    }
    if (u.hp <= 0) return;
    if (u.side === 'enemy') { const sc = stunCover(u); if (sc > 0 && sc < 1) u.turnFrac = 1 - sc; }
    u.effects = u.effects.filter(function (f) { if (f.kind === 'enrage' || effectSecs(f)) return true; f.turns -= 1 / ROUND_TURNS; const on = f.turns > 1e-6; if (!on && f.kind === 'bless') paladinUnbless(u, f); return on; });
  }

