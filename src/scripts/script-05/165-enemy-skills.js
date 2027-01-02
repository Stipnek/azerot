  /* Умения врагов из Classic (PLAN «Сейчас» п. 1, Срез 1 шаг 5; разбор docs/enemy-skills-2026-12-19.md, решения владельца В1–В14).
     Источник — src/generated/classic-creature-spells.json (scripts/build_creature_spells.py): списки заклинаний существа VMaNGOS
     (creature_spells) и EventAI, числа заклинаний — таблицы клиента Classic. Враг с записью там (все зоны заданий и Мёртвые копи) — «враг
     Classic» (e.foe): ходит раз в 6 с (скорость героя, В2), бьёт белыми ударами по одному на своё время атаки Classic, урон удара —
     от минимального до максимального урона существа; умения применяет по правилам сервера в секундах своего хода:
       список (creature_spells) проверяется каждые 1,2 с (CreatureAI.cpp CREATURE_CASTING_DELAY): у умения, чья задержка вышла, —
       бросок шанса; удалось — умение и новая задержка повтора, не удалось — новая задержка повтора (SPELL_FAILED_TRY_AGAIN); не
       может (оглушён, нет маны или энергии) — пробует на следующей проверке; за проверку — одно умение;
       EventAI проверяется каждые 0,5 с (CreatureEventAI.h EVENT_UPDATE_TIME): «в начале боя» (aggro), таймер в бою, порог здоровья,
       дистанция до цели, аура на цели или её нет; «при появлении» (spawn) и таймер вне боя (timerOoc: бафф, который уже висит, когда
       врага втянули) — при выходе врага в бой. Фазы EventAI: враг начинает в фазе 0, событие выключено в фазах своей маски (phaseMask),
       смерть врага (death) и заклинание по нему (spellHit) — сразу (foeDeath); действие «фаза» ставит, прибавляет или убавляет её (Раскол брони мурлока-сетеметателя: до 5 слоёв, потом ждёт, пока они спадут).
       Дальнее заклинание (флаг ranged, CreatureAI.cpp CF_MAIN_RANGED_SPELL): удалось — враг стоит и не бьёт вплотную; не смог (нет маны,
       Безмолвие, цель вплотную для Броска) — подходит и бьёт (решение В13).
       Босс на скрипте сервера (Мистер Смайт, SCRIPTED генератора; via script) — смена оружия на порогах здоровья: foeSwapStart, foeSwapEnd.
     Перезарядки Spell.dbc на диких существ не действуют (сервер ставит их только питомцам), повтор — только задержки списка и EventAI.
     Часы врага — секунды его боя: каждый его ход — следующие 6 с (f.t); оглушение короче хода отнимает начало хода (turnFrac).
     Удар «на следующий замах» (Пинок, Пронзённая броня) заменяет ближайший белый удар (UnitCombat.cpp). Каст со временем
     произнесения — событие с at/end, белые удары на время каста встают. */
  const CREATURE_SPELLS = withRares(__AZEROT_DATA_CLASSIC_CREATURE_SPELLS__, RARE_DATA.skills);
  const FOE_CHECK = Object.freeze({ step: 0.1, list: 1.2, event: 0.5 });
  /* Creature::RegeneratePower (Creature.cpp) каждые 2 с: энергия +20; мана в бою — Дух / 5 + 17 (у существ Дух 0) через 5 с после траты. */
  const FOE_REGEN = Object.freeze({ every: 2, mana: 17, manaWait: 5 });
  /* Иконки умений врагов для показа: по главному эффекту заклинания (данные Classic иконок не несут). */
  const FOE_ICONS = Object.freeze({ stun: '💫', charm: '🧠', healTaken: '💔', missPct: '🎯', statPct: '💢', parryPct: '⚔️', silence: '🤐', totem: '🗿', fear: '😱', schoolImmune: '🔥', critPct: '🎯', armorPct: '🛡️', armorFlat: '🛡️', dmgDone: '🐗', stance: '🛡️', dot: '🗡️', extraAttack: '⚔️', root: '🕸️', disarm: '🤚',
    hot: '💚', heal: '💚', leech: '🩸', manaBurn: '🔮', summon: '👥', resist: '🛡️', takenFlat: '🩸', apFlat: '📯', blockPct: '🛡️', proc: '🧪', weapon: '🗡️', damage: '🦶' });
  const FOE_SCHOOL_ICONS = Object.freeze({ fire: '🔥', frost: '❄️', holy: '✨', nature: '🧪', shadow: '🌑', arcane: '🔮' });
  /* Удар второй рукой (оружие в обеих руках — offhand генератора: Ван Клиф, Снид, Сталван…; Мистер Смайт с двумя топорами — по скрипту): половина урона через 0,2 с после первого (Creature.cpp
     SetBaseWeaponDamage OFF_ATTACK, ATTACK_DISPLAY_DELAY); +19% промаха обоим — missChance (120). */
  const FOE_OFFHAND = Object.freeze({ share: 0.5, delay: 0.2 });
  /* Разоружённый враг с оружием: урон основной руки ×0,4 (−60%), умения с эффектом «урон оружием» запрещены (VMaNGOS StatSystem.cpp
     Creature::UpdateDamagePhysical, Spell.cpp Spell::CheckItems; владелец 2026-12-23 «ослаблять врага с оружием»). */
  const FOE_DISARMED = 0.4;
  /* Заклинание по площади дальше этого (ярды) достаёт и героев дальнего боя (Топот Смайта — 45), ближе — только тех, кто вплотную. */
  const FOE_FAR = 30;
  const FOE_SEATS = 5; /* мест для врагов на экране боя (placePulled, script-06/130) */
  const FOE_PULSE_ENDLESS = 3600; /* излучение погромщика висит до конца боя */
  const DISPEL_SCHOOLS = ['holy', 'fire', 'nature', 'frost', 'shadow', 'arcane'];
  /* Бегство: VMaNGOS — паника без подмоги; владелец 2026-12-20: подмога приходит не всегда («Адаптации Classic»); 2026-12-29: «уменьшение вероятности… до 30%». */
  const FOE_FLEE_HELP = 0.3;
  /* Значение блока существа (Creature.h GetShieldBlockValue): уровень / 2 (+ сила / 20; силы у существ игры нет). */
  function foeBlockValue(e) { return Math.floor(e.level / 2); }
  function classicFoe(key) { return CREATURE_SPELLS.enemies[key] || null; }
  function foeSpell(id) { return CREATURE_SPELLS.spells[String(id)]; }
  /* Новое состояние врага Classic (spawnEnemy, 110). */
  function foeState(st, e, cf) {
    const f = { cf: cf, t: -CLASSIC.TURN_SECONDS, turns: 0, swing: 0, queued: null, procs: [], spent: -Infinity, flee: null, timers: [], phase: 0, ranged: false, offhand: !!cf.offhand };
    f.timers = cf.skills.map(function (s) { return { s: s, next: null, done: false }; });
    e.foe = f;
    if (cf.bane) log(st, cf.bane.item + ' снимает с ' + e.name + ' «' + cf.bane.name + '»', 'good'); /* предмет задания (Морбент Фел, владелец 2026-12-22) */
    f.timers.forEach(function (x) { if ((x.s.event === 'spawn' || x.s.event === 'timerOoc') && foeChance(st, x.s.chance)) { x.done = true; foeCast(st, e, x.s, 0); } });
    return f;
  }
  /* Метки порогов на полосе босса (updateBoss, script-06/130): призыв на пороге здоровья и смена оружия. */
  function foePhases(cf) {
    return cf.skills.filter(function (k) { return k.event === 'swap' || k.event === 'raise' || k.event === 'hp' && k.spell && foeSpell(k.spell).effects.some(function (x) { return x.type === 'summon'; }); })
      .map(function (k) { return { at: (k.below || k.hp) / 100, name: foeSpell(k.spell).nameRu, flag: 'cs' + k.spell }; });
  }
  function foeChance(st, chance) { return chance >= 100 || st.rnd() * 100 < chance; }
  function foeRoll(st, r) { return r[0] + st.rnd() * (r[1] - r[0]); }
  /* Числа эффекта на уровне врага; заклинание «по уровню существа» (scales) — × урон воина-существа его уровня / уровня заклинания
     (VMaNGOS SpellCaster.cpp CalculateSpellEffectValue, creature_classlevelstats), кроме урона оружия в %. */
  function foePoints(e, sp, x) {
    const p = CLASSIC.creatureSpellPoints(x, x.levels || sp.levels, e.level), m = CREATURE_SPELLS.warriorMeleeDamage;
    if (!sp.scales || x.type === 'weaponPct') return p;
    const k = m[Math.min(m.length, Math.max(1, e.level)) - 1] / m[sp.levels[1] - 1];
    return { min: Math.trunc(p.min * k), max: Math.trunc(p.max * k) };
  }
  function foeAmount(st, e, sp, x) { const p = foePoints(e, sp, x); return p.max > p.min ? p.min + Math.floor(st.rnd() * (p.max - p.min + 1)) : p.min; }
  /* Начало хода врага Classic (step, 170): его следующие TURN_SECONDS секунд; каст сбивают оглушение и немота; бегство длится круг (ROUND_TURNS ходов). */
  function foeTurnBegin(st, e) {
    const f = e.foe; f.t += CLASSIC.TURN_SECONDS; f.turns++;
    if (f.cast && (stunCover(e) > 0 || stunned(e) || foeSpell(f.cast.k.spell).school !== 'phys' && e.effects.some(function (x) { return x.kind === 'silence'; }))) { log(st, e.name + ': «' + (foeSpell(f.cast.k.spell).nameRu || foeSpell(f.cast.k.spell).name) + '» прервано', 'good'); emit(st, { t: 'castEnd', id: e.id, cut: true }); f.cast = null; } /* каст длится несколько ходов: оглушение и немота его сбивают */
    foePulses(st, e); foeFaces(st, e);
    if (f.flee === 'running' && f.turns - f.fledAt >= ROUND_TURNS) foeReturn(st, e);
  }
  /* Огненный щит на враге: каждые every секунд заклинание бьёт тех, кто вплотную к носителю, — и пока тот оглушён. Секунды — срок эффекта (effectsEnd, 120). */
  function foePulses(st, e) {
    e.effects.filter(function (f) { return f.kind === 'fpulse'; }).forEach(function (f) {
      const from = f.dur - f.sec, n = Math.floor(Math.min(f.dur, from + CLASSIC.TURN_SECONDS) / f.every + 1e-9) - Math.floor(from / f.every + 1e-9);
      for (let i = 0; i < n && e.hp > 0 && alive(st.heroes).length; i++) foeLand(st, e, foeSpell(f.pulse), e, f.pulse);
    });
    /* Задержка сигнала (Техбот): через after секунд чары на цели оглушают; снятые раньше — нет. */
    st.heroes.forEach(function (h) { h.effects.filter(function (f) { return f.kind === 'flate' && f.src === e.id && e.foe.t >= f.due; }).forEach(function (f) { h.effects.splice(h.effects.indexOf(f), 1); if (h.hp > 0) foeApply(st, e, foeSpell(f.then), h, f.then); }); });
  }
  /* Ходячая бомба и мина (Гномреган): не бьют и ни за кем не бегут — срок вышел, взрыв, и их нет. Бомба идёт к Термоштепселю (walks):
     оглушённая и скованная стоит, её срок не идёт. Срок — полосой над врагом. */
  function foeFuse(st, e) {
    const f = e.foe, u = f.cf.fuse, k = f.cf.skills[0], T = CLASSIC.TURN_SECONDS;
    if (u.walks && e.effects.some(function (x) { return x.kind === 'root'; })) { f.fuseSaid = 0; return; }
    if (f.fuse === undefined) f.fuse = foeRoll(st, u.secs);
    st.secHold = heroSecAhead(e, Math.min(T, f.fuse));
    if (f.fuse > T + 1e-9) {
      f.fuse -= T;
      if (f.fuseTurn !== f.turns - 1 || !f.fuseSaid) emit(st, { t: 'eskill', src: e.id, id: 'fuse', spell: k.spell, name: u.walks ? 'Идёт взрываться' : 'Взрыв', end: Math.round((st.secHold + f.fuse * (e.secRate || 1)) * 1000) / 1000 });
      f.fuseSaid = 1; f.fuseTurn = f.turns; battleRelease(st); return;
    }
    foeCast(st, e, k, 0);
    if (e.hp > 0) kill(st, e);
    battleRelease(st);
  }
  /* Лица на стенах у Термоштепселя (instance_gnomeregan.cpp): включённое роняет бомбу через first секунд и потом каждые every, что бы с боссом
     ни было. Погасить лицо в игре нечем (владелец 2026-12-31). */
  function foeFaces(st, e) {
    (e.foe.faces || []).forEach(function (x) {
      x.left -= CLASSIC.TURN_SECONDS; if (x.left > 0) return;
      x.left += x.every; foeSummon(st, e, { enemy: x.enemy }, 'Лицо на стене');
    });
  }
  /* Ход врага Classic (enemyAct, 160): с секунды, когда кончилось оглушение, до конца хода — проверки списка и EventAI, удары. Каст длиннее
     хода идёт через ходы остальных, как у героя (130), и его можно прервать. */
  function foeTurn(st, e) {
    if (e.foe.cf.fuse) { foeFuse(st, e); return; }
    const f = e.foe, T = CLASSIC.TURN_SECONDS, from = e.turnFrac !== undefined ? (1 - e.turnFrac) * T : 0;
    if (f.flee === 'running' || foeFlee(st, e)) return;
    const n0 = Math.round(from / FOE_CHECK.step), n1 = Math.round(T / FOE_CHECK.step);
    if (f.swing < f.t + from) f.swing = f.t + from;
    for (let i = n0; i < n1 && e.hp > 0 && !st.over && alive(st.heroes).length; i++) {
      const s = i * FOE_CHECK.step, now = f.t + s, tick = Math.round(now / FOE_CHECK.step);
      f.now = now;
      st.secHold = heroSecAhead(e, s); /* секунда боя этого места хода (125); ходы врага не перекрываются */
      if (tick % Math.round(FOE_REGEN.every / FOE_CHECK.step) === 0) foeRegen(f, e, now);
      if (f.totems) foeTotems(st, e, now);
      if (f.cast && now >= f.cast.end - 1e-9) foeCastEnd(st, e);
      if (f.raise && now >= f.raise.end - 1e-9) foeRaised(st, e);
      if (f.raise || now < (f.held || 0) - 1e-9) { f.swing = Math.max(f.swing, now); battleRelease(st); continue; } /* воскрешает павшего (foeRaise) или кружится в вихре (holds): не бьёт и не колдует */
      if (f.swap) { if (now >= f.swap.end - 1e-9) foeSwapEnd(st, e, now); else { battleRelease(st); continue; } } /* Смайт у сундука: не бьёт */
      if (!f.cast && tick % Math.round(FOE_CHECK.event / FOE_CHECK.step) === 0) foeEvents(st, e, now, s);
      if (!f.cast && tick % Math.round(FOE_CHECK.list / FOE_CHECK.step) === 0) foeList(st, e, now, s);
      if (!f.cast && !f.swap && now >= f.swing - 1e-9 && !f.ranged && !(foePacified(e) > 0)) { if (foeSwing(st, e, now)) { f.swing = now + e.attackTime * swingSlowOf(e); if (f.offhand) f.off = now + FOE_OFFHAND.delay; } } /* Боевое неистовство, Исступление (165) */
      if (!f.cast && !f.swap && f.off && now >= f.off - 1e-9) { f.off = 0; foeOffhand(st, e); }
      battleRelease(st);
    }
  }
  /* Тотемы врага (SUMMON_TOTEM: Дух-целитель и Тотем магмы знахарей, Опаляющий тотем шаманов): тотем повторяет своё заклинание каждые
     every секунд, пока не кончится его срок, не погибнет хозяин или тотем не разобьют; новый тотем того же заклинания сменяет старый.
     Тотем — цель на поле (владелец 2026-12-24): здоровье из заклинания (5), своего хода у него нет, опыта и добычи он не даёт. */
  function foeTotems(st, e, now) {
    e.foe.totems = e.foe.totems.filter(function (x) {
      if (x.unit.hp <= 0) return false; /* разбит */
      const sp = foeSpell(x.spell);
      while (x.next <= Math.min(now, x.until) + 1e-9 && e.hp > 0 && !st.over) { x.next += x.every; const t = sp.lands === 'target' ? enemyTarget(st, e) : e; if (t) foeLand(st, e, sp, t, x.spell); }
      if (x.next <= x.until + 1e-9) return true;
      totemGone(st, x.unit); return false;
    });
  }
  function totemGone(st, u) { if (u.hp > 0) { u.hp = 0; u.effects = []; emit(st, { t: 'death', id: u.id }); } }
  function totemsGone(st, e) { if (e.foe && e.foe.totems) { e.foe.totems.forEach(function (x) { totemGone(st, x.unit); }); e.foe.totems = []; } }
  function totemUnit(st, e, x, spell, name) {
    const u = { id: 'e' + (st.uid++), side: 'enemy', key: null, totem: spell, name: name, icon: FOE_ICONS.totem, boss: false, creature: 'totem', maxHp: x.hp, hp: x.hp, atk: 0, armor: 0, armorValue: 0, meleeAP: 0,
      mana: 0, maxMana: 0, spd: 0, crit: 0, level: e.level, eskills: [], phases: [], cd: {}, effects: [], tm: 0, threat: {}, aggro: null, flags: {} };
    st.enemies.push(u); emit(st, { t: 'pull', id: u.id }); return u;
  }
  function foeRegen(f, e, now) {
    if (e.maxMana > 0 && now - f.spent >= FOE_REGEN.manaWait) e.mana = Math.min(e.maxMana, e.mana + FOE_REGEN.mana);
  }
  /* Может ли враг применить заклинание сейчас: школа под Безмолвием, цена в мане. Эталон — VMaNGOS (Spell.cpp Spell::CheckPower): существо
     применяет умения на энергии и ярости без этой силы, умения на мане без маны (класс воина) — бесплатно; ману платит только тот, у кого она есть. */
  function foeManaCost(e, sp) { const c = sp.cost; return c && c.power === 'mana' && e.maxMana > 0 ? c.amount || 0 : 0; }
  /* Школа под Безмолвием (Удар щитом, Зуботычина, Антимагия героев: блок школы, решение В6). free — без проверки маны. */
  function foeCanPay(e, sp, free) {
    if (!free && e.mana < foeManaCost(e, sp)) return false;
    if (foeDisarmed(e) && sp.effects.some(function (x) { return x.type === 'weapon'; })) return false; /* нужно оружие, а его выбили */
    return !(sp.school !== 'phys' && e.effects.some(function (x) { return x.kind === 'silence'; }));
  }
  function foePay(e, sp, now) {
    const m = foeManaCost(e, sp); if (m > 0) { e.mana -= m; e.foe.spent = now; }
  }
  /* Враг вплотную к герою t (модель дистанции 160): не идёт к нему и не держит дистанцию дальним заклинанием; бойцы ближнего боя и
     питомцы подходят к врагу сами. */
  function foeMelee(e, t) { return !!t && !(e.approach > 0) && (e.near === '*' || e.near === t.id || !!t.pet || !rangedHero(t)); }
  /* Дальность заклинания (SpellRange): Бросок (5–30 м) не летит в цель вплотную, удар вплотную (до 5 м) — только вплотную. */
  function foeInRange(e, t, sp) {
    if (t === e || !(sp.range[1] > 0)) return true;
    if (sp.range[0] > 0 && foeMelee(e, t)) return false;
    return sp.range[1] > 5 || foeMelee(e, t);
  }
  /* Держит ли враг дистанцию (enemyApproach, 160): его дальнее заклинание сейчас можно применить к цели. */
  function foeKeepsRange(st, e) {
    if (e.foe.noList) return false; /* список снят (Тень мага Аргуса): идёт в ближний бой */
    const t = e.aggro ? byId(st, e.aggro) : firstTarget(st, e);
    return e.foe.timers.some(function (x) { const sp = foeSpell(x.s.spell); return x.s.via === 'list' && x.s.flags.indexOf('ranged') !== -1 && foeCanPay(e, sp) && (!t || !(sp.range[0] > 0) || !foeMelee(e, t)); });
  }
  /* Кастует ли цель (флаг targetCasting, Сокрушение щитом): в игре заклинатель читает между своими ходами — его же сбивает удар
     (pushback, 120); канал — тоже. «Адаптации Classic». */
  function foeTargetCasting(t) { if (t.side === 'enemy') return enemyCaster(t) && !stunned(t) && !hasEff(t, 'silence'); /* цель подконтрольного */ return t.side === 'hero' && !t.pet && (spellCaster(t) || !!t.chan || !!t.casting) && !stunned(t); }
  function foeEventOn(f, k) { return !k.phaseMask || !(k.phaseMask & (1 << f.phase)); }
  function foeHasAura(t, spell) { const x = t && t.effects.find(function (y) { return y.spell === spell; }); return x ? x.stacks || 1 : 0; }
  function foeEvents(st, e, now, s) {
    const f = e.foe, v = e.aggro ? byId(st, e.aggro) : null;
    f.timers.forEach(function (x) {
      const k = x.s, rep = (k.eventFlags || []).indexOf('repeatable') !== -1;
      if (k.waits && foeHasAura(e, k.waits)) { if (x.next !== null) x.next += FOE_CHECK.event; return; } /* под пузырём Доана остальные умения ждут */
      if (k.via === 'list' || x.done || !foeEventOn(f, k) || (x.next !== null && now < x.next - 1e-9)) return;
      let go = false;
      switch (k.event) {
        case 'aggro': x.done = true; go = true; break;
        case 'hp': { const hp = e.hp / e.maxHp * 100; go = hp <= k.hp && hp >= (k.hpMin || 0); break; } /* здоровье в пределах HPMax..HPMin % */
        case 'targetHp': { const hp = v ? v.hp / v.maxHp * 100 : 101; go = hp <= k.hp && hp >= (k.hpMin || 0); break; } /* здоровье цели (Казнь Нимара) */
        case 'timer': if (x.next === null) { x.next = foeRoll(st, k.init); return; } go = true; break; /* таймер — с начала боя (секунда 0 часов врага) */
        case 'range': /* до 5 м — вплотную; дальше — пока враг подходит, один бросок в начале боя («Адаптации Classic»: координат в игре нет) */
          if (k.range[0] >= 5) { x.done = true; go = f.turns === 1; } else go = !!v && foeMelee(e, v); break;
        case 'raise': x.done = e.hp / e.maxHp * 100 < k.below; if (x.done) foeRaise(st, e, k, now); return;
        case 'swap': go = !f.swap && k.step > (f.step || 0) && e.hp / e.maxHp * 100 < k.below; if (go) foeSwapStart(st, e, k, now); return;
        case 'stepTimer': if (f.swap || f.step !== k.step) return; x.next = now + (foeTry(st, e, k, now, s) ? foeRoll(st, k.repeat) : 1); return; /* не смог — через 1 с (EventMap::Repeat) */
        case 'targetAura': go = !!v && foeHasAura(v, k.aura) >= k.stacks; break;
        case 'ownAura': go = !!foeHasAura(e, k.aura); break; /* под своей аурой (Доан: взрыв под пузырём) */
        case 'ownMissingAura': go = !foeHasAura(e, k.aura); break; /* скрытность кончилась (Полковник Курцен: Гаррота) */
        case 'targetMissingAura': go = !!v && foeHasAura(v, k.aura) < k.stacks; break;
        default: return;
      }
      if (!go) return;
      if (k.event === 'hp') e.flags['cs' + k.spell] = true; /* метка порога на полосе босса пройдена (foePhases) */
      const ok = !foeChance(st, k.chance) || foeAct(st, e, k, now, s);
      if (!ok && (k.eventFlags || []).indexOf('checkResult') !== -1) return; /* не смог — пробует на следующей проверке */
      if (ok && k.holds) { f.held = now + k.holds; f.off = 0; }
      if (k.event === 'aggro' || k.event === 'range' && k.range[0] >= 5) return;
      if (rep && k.repeat) x.next = now + foeRoll(st, k.repeat); else x.done = true;
    });
  }
  /* Смена оружия (Мистер Смайт, boss_mr_smite.cpp): ниже порога — Топот и pause секунд у сундука без ударов; затем — оружие по здоровью
     в этот миг (ниже второго порога — сразу молот), его аура и таймер умения. */
  function foeSwapStart(st, e, k, now) {
    const f = e.foe; f.swap = { k: k, end: now + k.pause }; e.flags['cs' + k.spell] = true; f.queued = null; f.cast = null; f.off = 0;
    foeCast(st, e, { spell: k.open, target: 'self' }, 0);
    /* Полосой над ним: пока отряд оглушён, а он без ударов, бой выглядел зависшим (владелец 2026-12-30). */
    emit(st, { t: 'eskill', src: e.id, id: 'chest', spell: k.spell, name: 'Меняет оружие', end: Math.round((st.secHold + k.pause * (e.secRate || 1)) * 1000) / 1000 });
    log(st, e.name + ' идёт к сундуку за новым оружием', 'yell');
  }
  function foeSwapEnd(st, e, now) {
    const f = e.foe, swaps = f.cf.skills.filter(function (k) { return k.event === 'swap'; });
    const k = swaps.filter(function (x) { return x.step >= f.swap.k.step && e.hp / e.maxHp * 100 < x.below; }).pop() || f.swap.k;
    f.swap = null; f.step = k.step; f.offhand = !!k.offhand; f.swing = now;
    e.effects = e.effects.filter(function (x) { return !swaps.some(function (y) { return y.spell === x.spell; }); });
    foeCast(st, e, k, 0);
    f.timers.forEach(function (x) { if (x.s.event === 'stepTimer' && x.s.step === k.step) x.next = now + foeRoll(st, x.s.init); });
    log(st, e.name + ': «' + foeSpell(k.spell).nameRu + '»', 'yell');
  }
  /* Могрейн и Вайтмейн (creature_ai_events 3976xx, 3977xx): он падает — выходит она (falls) и до воскрешения не может погибнуть (floor, 120).
     Ниже below % — Глубокий сон по всем, затем чтение open и ещё stand секунд: он встаёт с полными здоровьем и маной (foeRaised), фаза 1. */
  function foeFallen(st, e) { return st.enemies.find(function (x) { return x.hp <= 0 && x.foe && x.foe.cf.falls === e.key && !x.foe.risen; }) || null; }
  function foeRaise(st, e, k, now) {
    const f = e.foe, sp = foeSpell(k.open); e.flags['cs' + k.spell] = true; f.queued = null; f.cast = null; f.off = 0;
    if (!foeFallen(st, e)) { f.floor = false; return; }
    foeCast(st, e, { spell: k.spell, target: 'self' }, 0);
    f.raiseSpell = k.open; f.raise = { end: now + sp.cast + k.stand };
    emit(st, { t: 'eskill', src: e.id, id: 'cs' + k.open, name: sp.nameRu, icon: foeIcon(sp), end: Math.round((st.secHold + (sp.cast + k.stand) * (e.secRate || 1)) * 1000) / 1000 });
  }
  function foeRaised(st, e) {
    const f = e.foe, a = foeFallen(st, e); f.raise = null; f.floor = false; if (!a) return;
    a.hp = a.maxHp; a.mana = a.maxMana; a.effects = []; a.threat = {}; a.aggro = null; a.tm = e.tm;
    Object.assign(a.foe, { risen: true, phase: 1, swing: a.foe.t, queued: null, cast: null });
    a.foe.timers.forEach(function (x) { if (x.s.via === 'list') x.next = null; });
    tankMeets(st, a); refreshAggro(st, a);
    emit(st, { t: 'revive', id: a.id, spell: f.raiseSpell }); log(st, e.name + ' воскрешает: ' + a.name + ' снова в бою', 'yell');
  }
  function foeComes(st, key) { const a = spawnEnemy(st, key); tankMeets(st, a); if (st.heroes.length) refreshAggro(st, a); emit(st, { t: 'pull', id: a.id }); return a; }
  /* С боссом приходят без заклинания: павшего поднимает falls; на место Герода выбегают новобранцы (waves) — count за весь бой, волнами по by. */
  function foeFollowers(st, e) {
    const c = e.foe.cf;
    if (c.falls && !e.foe.risen) { const a = foeComes(st, c.falls); a.foe.floor = true; log(st, e.name + ' падает, выходит ' + a.name, 'yell'); return; }
    if (c.waves) st.foeWaves = { enemy: c.waves.enemy, left: c.waves.count, by: c.waves.by };
    const w = st.foeWaves; if (!w || !w.left || alive(st.enemies).length) return;
    const n = Math.min(w.by, w.left); w.left -= n;
    for (let i = 0; i < n; i++) foeComes(st, w.enemy);
    log(st, c.waves ? 'Новобранцы бегут мстить за Герода' : 'Бегут ещё новобранцы: ' + n, 'yell');
  }
  /* Смерть врага (kill, 120; CreatureEventAI::JustDied): призыв (Снид из Крошилки) или заклинание по своим — их событие spellHit (огр
     Дробящего Хребта погиб — Вожак в исступлении). */
  function foeDeath(st, e) {
    if (e.foe.faces) { e.foe.faces = null; alive(st.enemies).forEach(function (a) { if (a.foe && a.foe.cf.fuse) totemGone(st, a); }); } /* с Термоштепселем пропадают и бомбы */
    e.foe.cf.skills.forEach(function (k) {
      if (k.event !== 'death' || !foeChance(st, k.chance)) return;
      const last = foeSpell(k.spell); if (last.lands === 'area' || last.lands === 'allies') foeCast(st, e, k, 0); /* облако слизи — по тем, кто вплотную; излучение погромщика — на своих */
      foeSpell(k.spell).effects.forEach(function (x) { if (x.type === 'summon') foeSummon(st, e, x, foeSpell(k.spell).nameRu); });
      alive(st.enemies).forEach(function (a) {
        if (a.foe) a.foe.timers.forEach(function (x) { if (x.s.event === 'spellHit' && x.s.hitBy === k.spell && !x.done) { x.done = x.s.eventFlags.indexOf('repeatable') === -1; if (foeChance(st, x.s.chance)) foeCast(st, a, x.s, 0); } });
      });
    });
    foeFollowers(st, e);
  }
  /* Действие события: заклинание, снятие своей ауры (REMOVE_AURA) или смена фазы (CreatureEventAI SET_PHASE: 0 — поставить, 1 — прибавить, 2 — убавить). */
  function foeAct(st, e, k, now, s) {
    if (k.removeAura) { e.effects = (e.effects || []).filter(function (x) { return x.spell !== k.removeAura; }); return true; }
    if (k.clearList) { e.foe.noList = true; e.foe.ranged = false; return true; } /* список заклинаний снят (SCRIPT_COMMAND_CREATURE_SPELLS без списка) */
    if (k.phase === undefined) return foeTry(st, e, k, now, s);
    const f = e.foe; f.phase = k.phaseMode === 'pick' ? k.phase[Math.floor(st.rnd() * k.phase.length)] /* случайная стихия (Радужный изгнанник) */ : k.phaseMode === 'set' ? k.phase : Math.max(0, f.phase + (k.phaseMode === 'add' ? k.phase : -k.phase));
    return k.spell === undefined || foeTry(st, e, k, now, s);
  }
  function foeList(st, e, now, s) {
    const f = e.foe; let cast = false; if (f.noList) return;
    f.timers.forEach(function (x) {
      const k = x.s, ranged = k.flags.indexOf('ranged') !== -1;
      if (k.via !== 'list') return;
      if (x.next === null) x.next = foeRoll(st, k.init);
      if (now < x.next - 1e-9 || cast) return;
      if (!foeChance(st, k.chance)) { x.next = now + foeRoll(st, k.repeat); if (ranged) f.ranged = false; return; }
      if (!foeTry(st, e, k, now, s)) { if (ranged) f.ranged = false; return; }
      if (ranged) f.ranged = true;
      cast = k.flags.indexOf('triggered') === -1;
      x.next = now + foeRoll(st, k.repeat);
    });
  }
  /* Кого враг может задеть умением: герои и питомцы, а с ними подконтрольный, который его задел; сам подконтрольный — остальных врагов (225). */
  function foeVictims(st, e) { if (charmOf(e)) return charmFoes(st, e); const m = charmRival(st, e); return m ? targetsOf(st).concat([m]) : targetsOf(st); }
  function foeAllies(st, e) { return charmOf(e) ? alive(st.heroes).concat(alive(st.pets || [])) : alive(st.enemies).filter(function (x) { return !charmOf(x); }); }
  /* Цель умения: сам враг, союзник, которому не хватает больше hpMissing % здоровья или hpLost единиц (меньше всех здоровья), или у которого нет этого эффекта
     (friendMissingBuff), случайный герой или питомец (random; randomNotTop — кроме цели врага, нет второго — не применяет: VMaNGOS ATTACKING_TARGET_RANDOM_NOT_TOP), или цель врага. */
  function foeTarget(st, e, k, sp) {
    if (sp.lands === 'pet') return alive(st.enemies).find(function (x) { return x.summoner === e.id; }) || null; /* питомец врага (Атака пирата) */
    if (k.target === 'self' || sp.lands === 'self' || sp.lands === 'area') return e;
    if (k.target === 'friendOf') { /* ближайшая из машин списка (spell_script_target); в бою — когда кому-то из своих не хватает больше hpMissing % */
      const own = foeAllies(st, e).filter(function (x) { return x !== e; }), m = own.filter(function (x) { return k.friends.indexOf(x.key) !== -1; });
      return m.length && (!k.hpMissing || own.some(function (x) { return 100 - pct(x) * 100 > k.hpMissing; })) ? m.find(function (x) { return !foeHasAura(x, k.spell); }) || m[0] : null;
    }
    if (k.target === 'friendInjured') return foeAllies(st, e).filter(function (x) { return k.hpLost ? x.maxHp - x.hp >= k.hpLost : 100 - pct(x) * 100 > k.hpMissing; }).sort(function (a, b) { return pct(a) - pct(b); })[0] || null;
    if (k.target === 'friendMissingBuff') return foeAllies(st, e).find(function (x) { return !foeHasAura(x, k.spell); }) || null; /* и сам тоже (FindFriendlyUnitMissingBuff) */
    if (k.target === 'random' || k.target === 'randomNotTop') {
      const top = enemyTarget(st, e), a = foeVictims(st, e).filter(function (x) { return k.target === 'random' || x !== top; });
      return a.length ? a[Math.floor(st.rnd() * a.length)] : null;
    }
    return enemyTarget(st, e);
  }
  /* Применить умение: цель, дальность, цена; «на следующий замах» — в очередь; каст со временем — до конца каста. false — не смог
     (повтор на следующей проверке). */
  function foeTry(st, e, k, now, s) {
    const sp = foeSpell(k.spell), t = sp && foeTarget(st, e, k, sp);
    if (!sp || !t || !foeCanPay(e, sp) || !foeInRange(e, t, sp)) return false;
    if (sp.effects.some(function (x) { return x.type === 'charm' && !foeCanCharm(st, e, t, sp, x); })) return false;
    if (k.flags.indexOf('auraNotPresent') !== -1 && foeHasAura(t, k.spell)) return false;
    if (k.flags.indexOf('targetCasting') !== -1 && !foeTargetCasting(t)) return false;
    if (sp.nextSwing) { if (e.foe.queued) return false; e.foe.queued = k; return true; }
    if (sp.cast > 0) { /* цена — в конце каста (Spell::cast, TakePower): прерванный каст маны не стоит */
      e.foe.cast = { k: k, tgt: t.id, end: now + sp.cast * (1 + castSlow(e)) }; /* castSlow — Дурманящий яд разбойника (224) */
      emit(st, { t: 'eskill', src: e.id, id: 'cs' + k.spell, name: sp.nameRu || sp.name, icon: foeIcon(sp), end: Math.round((st.secHold + sp.cast * (1 + castSlow(e)) * (e.secRate || 1)) * 1000) / 1000 });
      return true;
    }
    foePay(e, sp, now); foeCast(st, e, k, s, t);
    return true;
  }
  function foeCastEnd(st, e) {
    const c = e.foe.cast, sp = foeSpell(c.k.spell); e.foe.cast = null; foePay(e, sp, e.foe.now);
    emit(st, { t: 'eskill', src: e.id, id: 'cs' + c.k.spell, name: sp.nameRu || sp.name, icon: foeIcon(sp), held: true });
    const t = byId(st, c.tgt), to = t && t.hp > 0 ? t : foeTarget(st, e, c.k, sp);
    if (to || sp.lands !== 'target') foeLand(st, e, sp, to, c.k.spell);
  }
  function foeIcon(sp) { if (sp.school !== 'phys' && FOE_SCHOOL_ICONS[sp.school] && sp.effects.some(function (y) { return y.type === 'damage'; })) return FOE_SCHOOL_ICONS[sp.school]; const x = sp.effects.find(function (y) { return FOE_ICONS[y.type]; }); return x ? FOE_ICONS[x.type] : '✨'; }
  /* Мгновенное умение: событие eskill в секунду хода, затем эффекты. */
  function foeCast(st, e, k, s, tgt) {
    const sp = foeSpell(k.spell); if (!sp) return;
    const t = tgt || foeTarget(st, e, k, sp); if (!t) return;
    if (sp.effects.some(function (x) { return x.type !== 'proc'; })) emit(st, { t: 'eskill', src: e.id, id: 'cs' + k.spell, name: sp.nameRu || sp.name, icon: foeIcon(sp) });
    foeLand(st, e, sp, t, k.spell);
  }
  /* Заклинание по площади вокруг врага (Кольцо льда) — все герои и питомцы вплотную, дальше FOE_FAR (Топот) — все; цепь (Рассекающий удар:
     EffectChainTarget целей) — цель и случайные другие рядом с ней: вплотную к врагу или, как она, поодаль (Цепная молния); остальное — по цели, а эффект с пометкой area
     (страх Устрашающего крика) — ещё и по всем, кто вплотную. */
  function foeLand(st, e, sp, t, spell) {
    if (sp.lands === 'area') (charmOf(e) ? charmFoes(st, e) : alive(st.heroes).filter(function (h) { return !heroCharm(h); }).concat(alive(st.pets || []), charmRival(st, e) || [])).filter(function (h) { return sp.radius > FOE_FAR || foeMelee(e, h); }).forEach(function (h) { foeApply(st, e, sp, h, spell); });
    else if (sp.lands === 'allies') foeAllies(st, e).forEach(function (a) { foeApply(st, e, sp, a, spell); }); /* свои вокруг (Дух-целитель) */
    else {
      const chain = sp.effects.reduce(function (a, x) { return Math.max(a, x.chain || 1); }, 1), more = chain > 1 ? foeVictims(st, e).filter(function (h) { return h !== t && foeMelee(e, h) === foeMelee(e, t); }) : [], wide = sp.effects.filter(function (x) { return x.area; }), less = sp.effects.reduce(function (a, x) { return a * (x.chainMult || 1); }, 1);
      foeApply(st, e, sp, t, spell);
      if (wide.length) foeVictims(st, e).filter(function (h) { return h !== t && foeMelee(e, h); }).forEach(function (h) { foeApply(st, e, Object.assign({}, sp, { effects: wide }), h, spell); });
      for (let i = 1; i < chain && more.length && e.hp > 0; i++) foeApply(st, e, sp, more.splice(Math.floor(st.rnd() * more.length), 1)[0], spell, Math.pow(less, i));
    }
    if (e.hp > 0 && sp.effects.some(function (x) { return x.type === 'suicide'; })) { log(st, e.name + ': «' + (sp.nameRu || sp.name) + '» — погибает сам', ''); kill(st, e); } /* Подрыв: заклинатель погибает */
  }
  /* Белый удар врага Classic (или умение «на следующий замах» вместо него); false — цель не вплотную (удара нет). */
  function foeSwing(st, e, now) {
    const t = enemyTarget(st, e); if (!t || !foeMelee(e, t)) return false;
    const q = e.foe.queued;
    if (q) { e.foe.queued = null; const sp = foeSpell(q.spell); if (foeCanPay(e, sp)) { foePay(e, sp, now); foeCast(st, e, q, 0, t); return true; } }
    foeBlow(st, e, t, true);
    return true;
  }
  /* Урон замаха: main — основная рука (разоружённый враг бьёт ею слабее, foeDisarmed), вторая рука разоружение не замечает. */
  function foeWhite(st, e, off) { const sp = e.swingSpread || [1, 1]; return foeOpener(e) * (!off && foeDisarmed(e) ? FOE_DISARMED : 1) * e.atk * e.attackTime / CLASSIC.TURN_SECONDS * (sp[0] + st.rnd() * (sp[1] - sp[0])); }
  /* Враг с оружием в основной руке (weapon генератора, creature_equip_template VMaNGOS) и разоружён героем. */
  function foeArmed(e) { return !!(e.foe && e.foe.cf.weapon); }
  function foeDisarmed(e) { return foeArmed(e) && disarmed(e); }
  /* Крадущийся зверь (Горный лев): первый удар из скрытности +N%; урон по зверю или его удар её снимают (AuraInterruptFlags). */
  function foeOpener(e) {
    const o = e.effects.find(function (x) { return x.kind === 'fopener'; }); if (!o) return 1;
    e.effects = e.effects.filter(function (x) { return x !== o; });
    return e.hp >= e.maxHp ? 1 + o.amt : 1;
  }
  function foeOffhand(st, e) {
    const t = enemyTarget(st, e); if (!t || !foeMelee(e, t)) return;
    const dealt = damage(st, e, t, 1, { flat: foeWhite(st, e, true) * FOE_OFFHAND.share, auto: true, blow: true });
    if (dealt > 0) foeProcs(st, e, t, 'hit');
  }
  function foeBlow(st, e, t, procs) {
    /* удар — средний урон хода (atk, Classic perTurn) за время атаки, от минимального до максимального урона существа */
    const dealt = damage(st, e, t, 1, { flat: foeWhite(st, e), auto: true, blow: true });
    if (procs && dealt > 0) foeProcs(st, e, t, 'hit');
  }
  /* Срабатывания (SpellAuraOptions.ProcTypeMask): «hit» — когда враг попал в ближнем бою (Взмах, Процесс отравления), «struck» — когда по
     врагу попали в ближнем бою (Морозный доспех: Окоченение на атакующем). Срабатывание не срабатывает снова (дополнительные удары). */
  function foeProcs(st, e, t, on) {
    if (e.hp <= 0 || t.hp <= 0) return;
    e.foe.procs.forEach(function (p) { if (p.on === on && p.left > 0 && t.hp > 0 && st.rnd() * 100 < p.chance) { p.left--; /* заряды (Щит молний: 3) */ const sp = foeSpell(p.spell); if (p.own) { const d = foePoints(e, sp, p.own); damage(st, e, t, 1, { flat: foeRoll(st, [d.min, d.max]), type: 'magic', school: sp.school, blow: true, noCrit: true, fx: sp.nameRu || sp.name }); return; } /* урон самого щита */ if (!sp) return; const x = sp.lands === 'self' ? e : t, n = st.events.length; foeApply(st, e, sp, x, p.spell); if (st.events.length === n) emit(st, { t: 'trigger', src: e.id, tgt: x.id, spell: p.spell }); /* легло молча (Медлительность, Тина слуг Малатрома) — знак показу для звука */ } });
  }
  /* Удар героя или питомца вплотную по врагу Classic (damage, 120): блок Улучшенного блокирования, срабатывания «struck». */
  function foeMeleeFrom(src, type, opt) { return src.side === 'hero' && type !== 'magic' && !opt.dot && !opt.refl && (!!src.pet || meleeDodge(src, type)); }
  function foeBlocks(st, src, tgt, type, opt) {
    if (!tgt.foe || !foeMeleeFrom(src, type, opt)) return false;
    const b = canDodge(tgt) && tgt.effects.find(function (x) { return x.kind === 'fblock'; });
    if (!b || st.rnd() * 100 >= b.amt) return false;
    emit(st, { t: 'block', src: src.id, tgt: tgt.id }); log(st, tgt.name + ' блокирует удар щитом', 'bad');
    return true;
  }
  /* Парирование врага (Непревзойденная ловкость Федфенхеля): удар вплотную спереди — того, кого враг бьёт сам, и его питомца; оглушённый и читающий
     заклинание не парирует (Unit::GetUnitParryChance, RollMeleeOutcomeAgainst). Парировал — его следующий удар раньше, как у героя (parryHaste, 120). */
  function foeParries(st, src, tgt, type, opt) {
    if (!tgt.foe || !foeMeleeFrom(src, type, opt) || tgt.foe.cast || tgt.aggro && tgt.aggro !== src.id || !canDodge(tgt)) return false;
    const chance = tgt.effects.reduce(function (a, x) { return x.kind === 'fparry' ? a + x.amt : a; }, 0);
    if (!(chance > 0) || st.rnd() >= chance) return false;
    const f = tgt.foe, every = tgt.attackTime * swingSlowOf(tgt), left = f.swing - f.now;
    if (left > PARRY_HASTE.floor * every) f.swing = f.now + (left > PARRY_HASTE.above * every ? left - PARRY_HASTE.cut * every : PARRY_HASTE.floor * every);
    emit(st, { t: 'dmg', src: src.id, tgt: tgt.id, amt: 0, absorbed: 0, crit: false, dot: false, auto: !!opt.auto, parry: true }); log(st, tgt.name + ' парирует удар', 'bad');
    return true;
  }
  /* Господство над разумом врага (SPELL_AURA_MOD_CHARM; PlayerControlledAI): герой secs секунд дерётся за врага — бьёт оружием случайного живого
     героя (в одиночном бою — своего питомца), враги его не трогают. Ложится, пока есть кого бить, а уровень цели не выше числа заклинания. Урон его
     не снимает; кончается со смертью врага, с Рассеиванием заклинаний или когда бить больше некого. Заклинаний своего класса герой под
     контролем не читает («Адаптации Classic»: на сервере — случайные). */
  function heroCharm(h) { return h.side === 'hero' && h.effects.find(function (f) { return f.kind === 'herocharm'; }) || null; }
  function charmPrey(st, h) { return alive(st.heroes).filter(function (x) { return x !== h && !x.dummy && !heroCharm(x); }).concat(st.petTargets ? alive(st.pets || []) : []); }
  function foeCanCharm(st, e, t, sp, x) { return !charmOf(e) && t.side === 'hero' && !t.pet && !t.dummy && !heroCharm(t) && unitLevel(t) <= foePoints(e, sp, x).max && charmPrey(st, t).length > 0; }
  function heroCharmStart(st, e, h, c) {
    const sec = stunSecs(h, c.secs, 'charm'); if (!(sec > 0)) { emit(st, { t: 'immune', tgt: h.id, name: c.name }); return; }
    if (h.chan) chanStop(st, h, true); else if (h.casting) castCut(st, h);
    if (h.mcHold) mcRelease(st, h, 'жрец сам под контролем');
    h.hitting = h.charmPrey = null; h.swingAt = Math.min(h.swingAt || 0, mainSpeed(h)); /* сбитый каст замах не держит */
    addEffect(h, { kind: 'herocharm', sec: sec, src: e.id, spell: c.spell, magic: c.magic, name: c.name, icon: '🧠' });
    emit(st, { t: 'debuff', tgt: h.id }); log(st, h.name + ': «' + c.name + '» — ' + foeSecs(sec) + ' с бьёт своих', 'bad');
  }
  /* Смерть врага или героя (kill, 120): контроль погибшего снят; некого бить — тоже. */
  function heroCharmCheck(st) {
    st.heroes.forEach(function (h) {
      const c = h.hp > 0 && heroCharm(h), e = c && byId(st, c.src); if (!c || e && e.hp > 0 && charmPrey(st, h).length) return;
      h.effects = h.effects.filter(function (f) { return f !== c; }); log(st, h.name + ' снова владеет собой', 'good');
    });
  }
  /* Ход героя под контролем: белые удары основной рукой в свои секунды. Бьёт заместитель на стороне врагов (body), чтобы сработали уклонение, парирование и
     броня цели; ответный урон (Шипы, Возмездие) ложится на самого героя. */
  function heroCharmTurn(st, h) {
    const every = mainSpeed(h) * swingSlowOf(h), clock = h.clock || 0; let at = Math.max(h.swingAt || 0, clock);
    for (; at < TURN_SEC - 1e-6 && h.hp > 0 && heroCharm(h) && !st.over; at += every) {
      const prey = charmPrey(st, h); let t = prey.find(function (x) { return x.id === h.charmPrey; });
      if (!t) { t = prey[Math.floor(st.rnd() * prey.length)]; h.charmPrey = t.id; }
      h.clock = h.effAt = at;
      const c = h.classic, one = Object.assign({}, h, { classic: Object.assign({}, c, { off: null }) });
      const body = { id: h.id, side: 'enemy', name: h.name, level: h.level, hp: h.hp, maxHp: h.maxHp, crit: h.crit || 0, critMul: CLASSIC.CRIT_MULTIPLIER.physical, hitBonus: h.hitBonus || 0, atk: 0, attackTime: every, effects: h.effects.slice(), threat: {}, flags: {}, cd: {} };
      damage(st, body, t, 1, { flat: classicHit(st, one, { auto: true, ranged: false }, t) * every / TURN_SEC, auto: true, blow: true });
      if (h.hp > 0 && body.hp < h.hp) { h.hp = body.hp; if (h.hp <= 0) kill(st, h); }
    }
    h.swingAt = at; h.clock = clock;
  }
  function foeStruck(st, src, tgt, type, opt) { if (tgt.foe && foeMeleeFrom(src, type, opt)) foeProcs(st, tgt, src, 'struck'); }
  /* Удар умения в ближнем бою или заклинание без урона: промах, уклонение и парирование героя (Classic: DefenseType заклинания). */
  function foeAvoided(st, e, t, sp) {
    const type = sp.school === 'phys' ? 'phys' : 'magic';
    let r = st.rnd() < missChance(e, t, type, {}) + (type === 'phys' && !sp.melee ? t.spellMiss || 0 : 0) /* выстрелы: Обострённые чувства */ ? 'miss' : null;
    if (r && type === 'magic') rogueAvoided(st, t, 'resist');
    if (!r && sp.melee && t.side === 'hero') { if (canDodge(t) && st.rnd() < (t.dodgeBase || 0)) r = 'dodge'; else if (canParry(t) && st.rnd() < (t.parryBase || 0)) r = 'parry'; }
    if (r) emit(st, { t: 'dmg', src: e.id, tgt: t.id, amt: 0, absorbed: 0, crit: false, dot: false, miss: r === 'miss', dodge: r === 'dodge', parry: r === 'parry', fx: sp.nameRu || sp.name });
    return !!r;
  }
  /* Сопротивление контролю (h.shrug, 240: Железная воля, Несгибаемая воля, Непоколебимая вера): шанс, что оглушение, страх, немота или подчинение врага
     не подействует. Вид — механика заклинания Classic; сон, овца, изгнание и паралич Парализующего удара — другие механики. */
  function controlKind(x) { return x.type !== 'stun' ? x.type : x.group === 'fear' ? 'fear' : x.group === 'control' || !x.group && !x.breakOnDamage ? 'stun' : ''; }
  function controlShrugged(st, t, x, name) {
    const kind = ['stun', 'fear', 'root', 'charm'].indexOf(x.type) !== -1 && (controlKind(x) || 'stun'), p = (t.shrug && t.shrug[controlKind(x)] || 0) + (x.type === 'silence' ? paladinSilenceWard(st, t) : 0); if (!unshaken(t, kind) && (!p || st.rnd() >= p)) return false;
    emit(st, { t: 'immune', tgt: t.id, name: name }); log(st, t.name + ' сопротивляется: «' + name + '»', 'good'); return true;
  }
  /* Эффекты заклинания на цели (spell — id: его аура на цели). */
  function foeApply(st, e, sp, t, spell, share) { /* share — доля урона следующей цели цепи (dmgMultiplier заклинания) */
    if (!sp || !t || t.hp <= 0) return;
    const name = sp.nameRu || sp.name, hostile = sideNow(t) !== sideNow(e), charm = charmOf(e), magic = sp.dispel === 'magic' && !(charm && !hostile) || undefined; /* доброе умение подконтрольного лекарь не снимает */
    const holder = charm && hostile ? charm.src : e.id; /* контроль подконтрольного — контроль отряда (heldByHeroes, 160) */
    const fx = function (type) { return sp.effects.find(function (x) { return x.type === type; }); };
    const dmgFx = fx('damage') || fx('leech'), wpn = fx('weapon'), wpct = fx('weaponPct'), burn = fx('manaBurn');
    const facing = t.side === 'hero' ? t.hitting : t.aggro;
    if (hostile && sp.behind && !(facing && facing !== e.id)) return; /* Удар в спину — только когда цель бьёт другого (решение В10) */
    if (dmgFx || wpn || wpct) {
      /* урон оружием (Удар в спину, Разрыв мышц): белый удар + N, × процент (Spell::EffectWeaponDmg); иначе — число заклинания */
      const amt = dmgFx ? foeAmount(st, e, sp, dmgFx) : (foeWhite(st, e) + (wpn ? foeAmount(st, e, sp, wpn) : 0)) * (wpct ? foeAmount(st, e, sp, wpct) / 100 : 1);
      const n0 = st.events.length;
      const dealt = damage(st, e, t, 1, { flat: amt * (share || 1), type: sp.school === 'phys' ? 'phys' : 'magic', school: sp.school === 'phys' ? undefined : sp.school, blow: true, fx: name });
      const ev = st.events.slice(n0).find(function (x) { return x.t === 'dmg' && x.src === e.id && x.tgt === t.id; });
      if (ev && (ev.miss || ev.dodge || ev.parry || ev.immune)) return;
      if (sp.melee && dealt > 0) foeProcs(st, e, t, 'hit');
      /* Пожирание плоти: враг лечится на урон × EffectMultipleValue, урон сверх здоровья цели не в счёт (Spell::EffectHealthLeech) */
      if (dmgFx && dmgFx.type === 'leech' && dealt > 0 && e.hp > 0) heal(st, e, e, Math.round(dealt * dmgFx.mult), { noCrit: true, fx: name });
    } else if (burn && hostile) {
      /* Сожжение маны: снимает ману (не больше, чем есть) и бьёт на сожжённое × EffectMultipleValue; у цели без маны — ничего (Spell::EffectPowerBurn) */
      if (foeAvoided(st, e, t, sp)) return;
      const has = t.maxMana > 0 && t.resource !== 'rage' && t.resource !== 'energy' ? Math.floor(t.mana || 0) : 0, gone = Math.min(has, foeAmount(st, e, sp, burn));
      if (gone > 0) { t.mana -= gone; log(st, e.name + ': «' + name + '» — ' + t.name + ' теряет ' + gone + ' маны', 'bad'); damage(st, e, t, 1, { flat: gone * burn.mult, type: 'magic', school: sp.school, blow: true, noCrit: true, fx: name }); }
      return;
    } else if (hostile && foeAvoided(st, e, t, sp)) return;
    if (charm && hostile) t.mcAgg = e.id;
    sp.effects.forEach(function (x) {
      const pts = function () { return foeAmount(st, e, sp, x); };
      if (t.hp <= 0 || hostile && controlShrugged(st, t, x, name)) return;
      switch (x.type) {
        case 'stun': {
          /* убывание: оглушение — у всех, паралич Парализующего удара, сон, страх и Изгнание — у игроков; группа по механике заклинания (group, SpellEntry.cpp DRTYPE_ALL / DRTYPE_PLAYER) */
          const ban = x.group === 'banish', sec = stunSecs(t, x.secs, x.group || (x.breakOnDamage ? 'knockout' : 'control')), sheep = x.group === 'polymorph';
          if (!(sec > 0)) { emit(st, { t: 'immune', tgt: t.id, name: name }); return; }
          /* Изгнание (оглушение и невосприимчивость ко всем школам, SPELL_AURA_SCHOOL_IMMUNITY): не действует и не получает урона, как изгнанный враг (banishCover, 229) */
          addEffect(t, { kind: 'stun', sec: sec, brk: x.breakOnDamage || undefined, banish: ban || undefined, pacify: x.pacify || undefined, poison: sp.dispel === 'poison' || undefined, src: holder, spell: spell, magic: magic, name: name, icon: ban ? '🌀' : sheep ? '🐑' : '💫' });
          if (sheep) { if (t.chan) chanStop(st, t, true); else if (t.casting) castCut(st, t); }
          emit(st, { t: 'debuff', tgt: t.id }); log(st, t.name + ': «' + name + '» — ' + (ban ? 'изгнание ' : sheep ? 'овца ' : 'оглушение ') + Math.round(sec * 10) / 10 + ' с', 'bad'); return;
        }
        case 'fear': { /* страх врага (Запугивание): герой не действует свои секунды, урон его не снимает (правило 13, как страхи героев);
                          убывание — у игроков (DIMINISHING_FEAR, DRTYPE_PLAYER) */
          const sec = t.pet ? x.secs : stunSecs(t, x.secs, 'fear');
          if (!(sec > 0)) { emit(st, { t: 'immune', tgt: t.id, name: name }); return; }
          addEffect(t, { kind: 'stun', sec: sec, fear: true, src: holder, spell: spell, magic: magic, name: name, icon: '😱' });
          emit(st, { t: 'debuff', tgt: t.id }); log(st, t.name + ': «' + name + '» — страх ' + Math.round(sec * 10) / 10 + ' с', 'bad'); return;
        }
        case 'immune': return; /* вместе с оглушением того же заклинания (Изгнание), см. stun */
        case 'schoolImmune': addEffect(t, { kind: 'fimmune', schools: x.schools, sec: x.secs, src: e.id, spell: spell, magic: magic, name: name, icon: '🔥' }); emit(st, { t: 'buff', tgt: t.id }); return;
        case 'critPct': addEffect(t, { kind: 'fcrit', amt: pts() / 100, sec: x.secs, src: e.id, spell: spell, magic: magic, name: name, icon: '🎯' }); return;
        case 'heal': heal(st, e, t, pts(), { fx: name }); log(st, e.name + ': «' + name + '» на ' + t.name, charm ? 'good' : 'bad'); return;
        case 'maxHp': { const n = pts(); t.maxHp += n; t.hp += n; emit(st, { t: 'buff', tgt: t.id }); return; } /* запас здоровья до конца боя (Газбан: Водная форма) */
        case 'resist': addEffect(t, { kind: 'fresist', amt: pts(), schools: x.schools, sec: x.secs, src: e.id, spell: spell, magic: magic, name: name, icon: '🛡️' }); return;
        case 'takenFlat': {
          const old = t.effects.find(function (y) { return y.kind === 'takenflat' && y.spell === spell; }), n = old ? Math.min(x.stacks || 1, (old.stacks || 1) + 1) : 1; /* Удар пламенем: до 5 слоёв */
          t.effects = t.effects.filter(function (y) { return y !== old; }); /* то же проклятие от другого врага сменяет прежнее, а не складывается (Unit::AddSpellAuraHolder VMaNGOS: рядом стоят только периодические; владелец 2027-01-01) */
          addEffect(t, { kind: 'takenflat', school: x.school, amt: pts(), stacks: n, sec: x.secs, src: e.id, spell: spell, magic: magic, disease: sp.dispel === 'disease' || undefined, poison: sp.dispel === 'poison' || undefined, curse: sp.dispel === 'curse' || undefined, name: name, icon: '🩸' }); emit(st, { t: 'debuff', tgt: t.id }); return;
        }
        case 'apFlat': addEffect(t, { kind: 'apflat', amt: pts(), sec: x.secs, src: e.id, spell: spell, magic: magic, name: name, icon: '📯' }); emit(st, { t: 'debuff', tgt: t.id }); return;
        case 'summon': if (charm) return; for (let i = 0; i < (x.count || 1); i++) foeSummon(st, e, x, name); return; /* число существ — сумма очков эффекта (Стражи Элизы: 3) */
        case 'armorPct': addEffect(t, { kind: 'armorpct', amt: pts() / 100, sec: x.secs, src: e.id, spell: spell, name: name, icon: '🛡️' }); emit(st, { t: 'debuff', tgt: t.id }); return;
        case 'armorFlat': { /* броня ±N (Раскол брони — до stacks слоёв, каждый слой обновляет время; Морозный доспех врага) */
          const old = t.effects.find(function (y) { return y.kind === 'armorflat' && y.spell === spell; }), n = old ? Math.min(x.stacks || 1, (old.stacks || 1) + 1) : 1;
          if (old) t.effects = t.effects.filter(function (y) { return y !== old; });
          addEffect(t, { kind: 'armorflat', amt: pts(), stacks: n, sec: x.secs, src: e.id, spell: spell, magic: magic, name: name + (x.stacks > 1 ? ' ×' + n : ''), icon: '🛡️' });
          if (hostile) emit(st, { t: 'debuff', tgt: t.id }); else emit(st, { t: 'buff', tgt: t.id });
          return;
        }
        case 'atkSpeed': addEffect(t, { kind: 'atkslow', amt: -pts() / 100, sec: x.secs, src: e.id, spell: spell, poison: sp.dispel === 'poison' || undefined, disease: sp.dispel === 'disease' || undefined, snare: sp.snare, magic: magic, name: name, icon: '🐌' }); return;
        case 'dot': { const ticks = Math.max(1, Math.round(x.secs / x.period)); addEffect(t, { kind: 'dot', flat: pts() * ticks, drain: x.leech, mult: 1, sec: x.secs, dur: x.secs, school: sp.school, src: e.id, spell: spell, poison: sp.dispel === 'poison' || undefined, disease: sp.dispel === 'disease' || undefined, bleed: sp.bleed, snare: sp.snare, magic: magic, curse: sp.dispel === 'curse' || undefined, name: name, icon: '🗡️' }); emit(st, { t: 'debuff', tgt: t.id }); return; }
        case 'hot': { const ticks = Math.max(1, Math.round(x.secs / x.period)); addEffect(t, { kind: 'hot', perSec: pts() * ticks / x.secs, sec: x.secs, src: e.id, spell: spell, magic: magic, name: name, icon: '💚' }); emit(st, { t: 'buff', tgt: t.id }); log(st, e.name + ': «' + name + '» на ' + t.name, charm ? 'good' : 'bad'); return; }
        case 'root': /* корни на герое вплотную к врагу: бить его можно, отойти нельзя (distanceTurn, 160) */
          addEffect(t, { kind: 'root', inMelee: true, sec: x.secs, src: holder, spell: spell, magic: magic, name: name, icon: '🕸️' }); emit(st, { t: 'debuff', tgt: t.id }); return;
        case 'disarm': if (t.side === 'hero' ? !t.pet : foeArmed(t)) { addEffect(t, { kind: 'disarm', sec: x.secs, src: holder, spell: spell, name: name, icon: '🤚' }); emit(st, { t: 'debuff', tgt: t.id }); log(st, t.name + ': «' + name + '» — бьёт без оружия ' + foeSecs(x.secs) + ' с', 'bad'); } return;
        case 'stat': addEffect(t, { kind: 'statloss', stat: x.stat, amt: -pts(), sec: x.secs, src: e.id, spell: spell, magic: magic, disease: sp.dispel === 'disease' || undefined, curse: sp.dispel === 'curse' || undefined, name: name, icon: '💢' });
          foeStatSync(t); emit(st, { t: 'debuff', tgt: t.id }); return;
        case 'statPct': addEffect(t, { kind: 'statloss', stat: x.stat, pct: -pts() / 100, sec: x.secs, src: e.id, spell: spell, magic: magic, curse: sp.dispel === 'curse' || undefined, name: name, icon: '💢' });
          foeStatSync(t); emit(st, { t: 'debuff', tgt: t.id }); return; /* характеристики −N% (Мертвенный вой) */
        case 'healTaken': addEffect(t, { kind: 'healred', amt: -pts() / 100, sec: x.secs, src: e.id, spell: spell, magic: magic, curse: sp.dispel === 'curse' || undefined, name: name, icon: '💔' }); emit(st, { t: 'debuff', tgt: t.id }); return; /* получает меньше лечения (Пелена Тени) */
        case 'missPct': addEffect(t, { kind: 'miss', amt: -pts() / 100, sec: x.secs, src: e.id, spell: spell, magic: magic, curse: sp.dispel === 'curse' || undefined, name: name, icon: '🎯' }); emit(st, { t: 'debuff', tgt: t.id }); return; /* чаще промахивается (Проклятие банши) */
        case 'parryPct': addEffect(t, { kind: 'fparry', amt: pts() / 100, sec: x.secs, src: e.id, spell: spell, magic: magic, name: name, icon: '⚔️' }); emit(st, { t: 'buff', tgt: t.id }); return;
        case 'charm': if (foeCanCharm(st, e, t, sp, x)) heroCharmStart(st, e, t, { secs: x.secs, spell: spell, magic: magic, name: name }); return;
        case 'blockPct': addEffect(t, { kind: 'fblock', amt: pts(), sec: x.secs, src: e.id, spell: spell, name: name, icon: '🛡️' }); emit(st, { t: 'buff', tgt: t.id }); return;
        case 'dmgDone': /* charges 1 — следующий удар (Стремительный напор); 0 — каждый физический удар, пока висит (Исступление) */
          if (x.charges) addEffect(t, { kind: 'howl', amt: pts(), sec: x.secs, src: e.id, spell: spell, name: name, icon: '🐗' });
          else addEffect(t, { kind: 'dmgup', amt: pts(), sec: x.secs, src: e.id, spell: spell, magic: magic, name: name, icon: '😡' });
          return;
        case 'stance': { const ps = foeSpell(x.passive); const m = {}; (ps ? ps.effects : []).forEach(function (y) { if (y.type === 'apFlat') { addEffect(t, { kind: 'apflat', amt: foeAmount(st, e, ps, y), sec: x.secs, src: e.id, spell: spell, name: name, icon: '📯' }); return; } m[y.type] = 1 + foeAmount(st, e, ps, y) / 100; }); addEffect(t, { kind: 'fstance', dealt: m.dealtPct || 1, taken: m.takenPct || 1, sec: x.secs, src: e.id, spell: spell, name: name, icon: '🛡️' }); return; }
        case 'takenPct': addEffect(t, { kind: 'fstance', dealt: 1, taken: 1 + pts() / 100, sec: x.secs, src: e.id, spell: spell, magic: magic, name: name, icon: '🛡️' }); emit(st, { t: 'buff', tgt: t.id }); return; /* Глухая оборона Часового */
        case 'openerPct': addEffect(t, { kind: 'fopener', amt: pts() / 100, sec: x.secs, src: e.id, spell: spell, name: name, icon: '🐾' }); return;
        case 'proc': e.foe.procs = e.foe.procs.filter(function (p) { return p.left > 0; }); if (!e.foe.procs.some(function (p) { return p.spell === (x.spell || spell); })) e.foe.procs.push(Object.assign({ chance: x.chance, spell: x.spell || spell, on: x.on, left: x.charges || Infinity }, x.spell ? {} : { own: x })); return;
        case 'absorb': addEffect(t, { kind: 'shield', school: x.all ? undefined : 'phys', amt: pts(), sec: x.secs, src: e.id, spell: spell, name: name, icon: '🛡️' }); emit(st, { t: 'buff', tgt: t.id }); return; /* Моховая шкура: поглощает физический урон; Слово силы: Щит — любой */
        case 'late': addEffect(t, { kind: 'flate', then: x.spell, due: e.foe.t + x.after, sec: x.after + 2 * CLASSIC.TURN_SECONDS, src: e.id, spell: spell, magic: magic, name: name, icon: '⏳' }); emit(st, { t: 'debuff', tgt: t.id }); return; /* foePulses */
        case 'pulse': addEffect(t, { kind: 'fpulse', pulse: x.spell, every: x.every, dur: x.secs || FOE_PULSE_ENDLESS, sec: x.secs || FOE_PULSE_ENDLESS, src: e.id, spell: spell, magic: magic, name: name, icon: '🔥' }); emit(st, { t: 'buff', tgt: t.id }); return; /* Огненный щит (foePulses) */
        case 'spellReflect': addEffect(t, { kind: 'spellreflect', chance: pts() / 100, sec: x.secs, src: e.id, spell: spell, magic: magic, name: name, icon: '🪞' }); emit(st, { t: 'buff', tgt: t.id }); return; /* Оберег от сглаза (damage, 120) */
        case 'castSpeed': addEffect(t, { kind: 'castslow', amt: -pts() / 100, sec: x.secs, src: e.id, spell: spell, magic: magic, disease: sp.dispel === 'disease' || undefined, curse: sp.dispel === 'curse' || undefined, name: name, icon: '🐢' }); emit(st, { t: 'debuff', tgt: t.id }); return; /* каст дольше (castSeconds, 130) */
        case 'interrupt': { /* Classic: прерывает заклинание, которое цель читает, и запирает его школу на x.secs. Между ходами герой читает канал или
           каст длиннее хода (castHold, 130); умение без школы (Мощный удар) прервать нельзя. Запрет школы — откат всех умений этой школы (SKILL_SCHOOL, 205):
           ИИ классов откат соблюдают, полоса умений его показывает. */
          if (hostile && t.side === 'enemy') { if (!enemyCaster(t)) return; addEffect(t, { kind: 'silence', sec: x.secs, src: holder, name: name, icon: '🤐' }); emit(st, { t: 'debuff', tgt: t.id }); return; } /* цель подконтрольного: немота, как от прерываний героев */
          const c = hostile && (t.chan || t.casting), sch = c && SKILL_SCHOOL[c.skill]; if (!c || (!sch && !t.chan)) return;
          const foc = t.effects.find(function (f) { return f.kind === 'focused'; }), ward = (foc && foc.ward || 0) + paladinSilenceWard(st, t); /* Мученичество (14743, 27828) и Улучшенная аура сосредоточенности: устоять против прерывания */
          if (ward && st.rnd() < ward) { emit(st, { t: 'immune', tgt: t.id, name: name }); log(st, t.name + ' сопротивляется: «' + name + '»', 'good'); return; }
          log(st, e.name + ': «' + name + '» прерывает «' + SKILLS[c.skill].name + '» (' + t.name + ')' + (sch ? ', школа заперта на ' + foeSecs(x.secs) + ' с' : ''), 'bad'); if (t.chan) chanStop(st, t, true); else castCut(st, t);
          if (sch && t.cd) Object.keys(SKILL_SCHOOL).forEach(function (k) { if (SKILL_SCHOOL[k] === sch) t.cd[k] = Math.max(t.cd[k] || 0, x.secs / TURN_SEC); });
          return;
        }
        case 'totem': {
          const now = e.foe.now, list = (e.foe.totems || []).filter(function (y) { if (y.from === spell) totemGone(st, y.unit); return y.from !== spell; });
          e.foe.totems = list.concat([{ from: spell, spell: x.spell, every: x.every, next: now + x.every, until: now + x.secs, unit: totemUnit(st, e, x, spell, name) }]);
          log(st, e.name + ' ставит тотем: «' + name + '»', 'bad'); return;
        }
        case 'silence': { /* Classic: цель не читает заклинаний x.secs — все магические школы заперты (откат их умений, как у прерывания); начатый канал срывается */
          if (hostile && t.side === 'enemy') { if (!enemyCaster(t)) return; addEffect(t, { kind: 'silence', sec: x.secs, src: holder, name: name, icon: '🤐' }); emit(st, { t: 'debuff', tgt: t.id }); return; }
          if (!hostile || t.pet || !t.cd) return;
          if (t.chan && SKILL_SCHOOL[t.chan.skill]) chanStop(st, t, true); else if (t.casting && SKILL_SCHOOL[t.casting.skill]) castCut(st, t);
          Object.keys(SKILL_SCHOOL).forEach(function (k) { t.cd[k] = Math.max(t.cd[k] || 0, x.secs / TURN_SEC); });
          addEffect(t, { kind: 'fsilence', sec: x.secs, src: holder, spell: spell, name: name, icon: '🤐' }); emit(st, { t: 'debuff', tgt: t.id });
          log(st, t.name + ': «' + name + '» — без заклинаний ' + foeSecs(x.secs) + ' с', 'bad'); return;
        }
        case 'face': { /* лицо на стене (Активировать бомбу): уже включённое остаётся включённым */
          const f = e.foe, n = Math.floor(st.rnd() * x.faces); f.faces = f.faces || []; if (f.faces.some(function (y) { return y.n === n; })) return;
          f.faces.push({ n: n, enemy: x.enemy, every: x.every, left: foeRoll(st, x.first) }); log(st, 'Лицо на стене включилось: оно роняет ходячие бомбы', 'yell'); return;
        }
        case 'dropThreat': if (t.id in e.threat) { e.threat[t.id] = 0; refreshAggro(st, e); } return; /* Отталкивание: угроза цели пропадает, враг берёт следующего */
        case 'dispel': { /* Массовое рассеивание: со своих — вредные чары, проклятия, яды и болезни отряда */
          const bad = function (y) { return String(y.src || '').charAt(0) === 'h' && (y.magic || y.curse || y.poison || y.disease || DISPEL_SCHOOLS.indexOf(y.school || (y.skill && SKILL_SCHOOL[y.skill])) !== -1); };
          const had = t.effects.length; t.effects = t.effects.filter(function (y) { return !bad(y); }); if (t.effects.length < had) log(st, t.name + ': «' + name + '» снимает чары отряда', 'bad'); return;
        }
        case 'pacify': { /* SPELL_AURA_MOD_PACIFY (Умиротворение): ни ударов, ни физических умений; заклинания можно */
          if (t === e) { addEffect(t, { kind: 'fpacify', sec: x.secs, src: e.id, spell: spell, magic: magic, name: name, icon: '🕊️' }); return; } /* Доан под пузырём сам не бьёт */
          if (!hostile || t.side === 'enemy') return;
          if (!t.pet && t.cd) Object.keys(SKILLS).forEach(function (k) { if (!SKILL_SCHOOL[k]) t.cd[k] = Math.max(t.cd[k] || 0, x.secs / TURN_SEC); }); /* умения без школы — физические */
          addEffect(t, { kind: 'fpacify', sec: x.secs, src: holder, spell: spell, magic: magic, name: name, icon: '🕊️' }); emit(st, { t: 'debuff', tgt: t.id });
          log(st, t.name + ': «' + name + '» — ' + foeSecs(x.secs) + ' с без ударов', 'bad'); return;
        }
        case 'suicide': return; /* после урона по всем целям — foeLand */
        case 'trigger': { const tr = foeSpell(x.spell); if (tr && tr.lands === 'area') foeLand(st, e, tr, t, x.spell); else if (tr && tr.effects.length) foeApply(st, e, tr, tr.lands === 'self' ? e : t, x.spell); return; }
        case 'extraAttack': { const n = pts(); for (let i = 0; i < n && e.hp > 0; i++) { const v = enemyTarget(st, e); if (v) foeBlow(st, e, v, false); } return; }
        default: return;
      }
    });
  }
  /* Бегство (EventAI flee; VMaNGOS — паника ~7 с без подмоги, В8 владельца 2026-12-19 и 2026-12-20): на пороге здоровья из данных враг
     один раз убегает — свой следующий ход он бежит и не бьёт; бить его могут только герои дальнего боя и питомцы (foeOutOfReach). Пойман
     (замедление, корни или оглушение героя, heldByHeroes) — остаётся, и ближний бой бьёт его снова. Добежал — возвращается, с вероятностью
     FOE_FLEE_HELP с таким же врагом на полном здоровье («Адаптации Classic»); босс — всегда один. */
  function foeFlee(st, e) {
    const f = e.foe;
    if (charmOf(e) || !f.cf.flee || f.flee || e.hp / e.maxHp * 100 > f.cf.flee.hp) return false;
    f.flee = 'running'; f.fledAt = f.turns; f.queued = null; f.cast = null;
    addEffect(e, { kind: 'flee', turns: 1, name: 'Убегает', icon: '🏃' });
    emit(st, { t: 'eskill', src: e.id, id: 'flee', name: 'Бегство', icon: '🏃' });
    log(st, e.name + ' убегает', 'yell');
    return true;
  }
  function foeFleeing(e) { return !!(e.foe && e.foe.flee === 'running'); }
  function foeReturn(st, e) {
    const f = e.foe; f.flee = 'done';
    if (heldByHeroes(e)) { log(st, e.name + ' не добегает до своих', 'good'); return; }
    if (e.boss || st.rnd() >= FOE_FLEE_HELP) { log(st, e.name + ' не находит помощи и возвращается', 'info'); return; }
    const a = spawnEnemy(st, e.key);
    tankMeets(st, a);
    refreshAggro(st, a);
    log(st, e.name + ' возвращается с подмогой: ' + a.name, 'yell');
    emit(st, { t: 'pull', id: a.id });
  }
  /* Призыв (SUMMON_GUARDIAN, SUMMON_PET; владелец 2026-12-20: суккуб и Прислужник Морганта — как в Classic): существо входит в бой на уровне
     боя, как все враги; призыв вне боя (таймер вне боя, foeState) — уже в бою при пулле. */
  function foeSummon(st, e, x, name) {
    if (!ENEMIES[x.enemy] || alive(st.enemies).length >= FOE_SEATS) return; /* нет места на экране боя — не выходит */
    const a = spawnEnemy(st, x.enemy); if (x.pet) a.summoner = e.id; /* питомец (SUMMON_PET): ему приказывает хозяин (Атака пирата) */
    tankMeets(st, a);
    if (st.heroes.length) refreshAggro(st, a);
    log(st, e.name + ': «' + name + '» — ' + a.name, 'yell');
    emit(st, { t: 'pull', id: a.id });
  }
  /* Ближний бой героя не достаёт врага в бегстве, пока его не поймали (дальний бой, заклинания, ДоТ и питомцы — достают). */
  function foeOutOfReach(src, tgt, opt, type) {
    return foeFleeing(tgt) && src.side === 'hero' && !src.pet && !rangedHero(src) && type !== 'magic' && !opt.dot && !opt.refl && !heldByHeroes(tgt) && !hasEff(src, 'sprint'); /* sprint — разбойник догоняет (224) */
  }
  /* Заклинатель для прерываний героев (Удар щитом, Зуботычина, Антимагия, Молчание; 220–226): старые ИИ заклинателей или враг Classic с
     заклинанием со временем произнесения не физической школы (Огненный шар, Божественная кара, Летучая зараза). */
  function enemyCaster(e) { return WARRIOR_CLASSIC.casters.indexOf(e.ai) !== -1 || !!(e.foe && e.foe.cf.skills.some(function (k) { const sp = foeSpell(k.spell); return sp && sp.cast > 0 && sp.school !== 'phys'; })); }
  /* Эффекты врагов на героях: разоружение, сила −N (Разрыв мышц: сила атаки по формуле класса), броня ±N за слой. */
  function foePacified(h) { return (h.effects || []).reduce(function (a, f) { return f.kind === 'fpacify' ? Math.max(a, f.sec || 0) : a; }, 0); }
  function disarmed(h) { return !!(h.effects && h.effects.some(function (f) { return f.kind === 'disarm'; })); }
  /* Характеристики −N от умений врагов (SPELL_AURA_MOD_STAT: Разрыв мышц — сила, Бродячая чума — выносливость, Проклятие Сталвана — все):
     сумма по характеристике; сила и ловкость — сила атаки по формуле класса (на лету), остальное — foeStatSync. */
  function foeStatLoss(h, stat) { return (h.effects || []).reduce(function (a, f) { return f.kind === 'statloss' && (f.stat === stat || f.stat === 'all') ? a + (f.pct ? Math.round(h.classic.stats[stat] * f.pct) : f.amt) : a; }, 0); }
  function foeStatAP(h) {
    if (!h.classic || !h.classic.stats) return 0;
    const c = h.classic, s = c.stats, ds = foeStatLoss(h, 'str'), da = foeStatLoss(h, 'agi');
    return ds || da ? CLASSIC.meleeAttackPower(h.cls, h.level, s.str, s.agi, c.form) - CLASSIC.meleeAttackPower(h.cls, h.level, s.str - ds, s.agi - da, c.form) : 0;
  }
  function foeStatRAP(h) {
    if (!h.classic || !h.classic.stats || !h.classic.rap) return 0;
    const c = h.classic, s = c.stats, da = foeStatLoss(h, 'agi');
    return da ? CLASSIC.rangedAttackPower(h.cls, h.level, s.agi, c.form) - CLASSIC.rangedAttackPower(h.cls, h.level, s.agi - da, c.form) : 0;
  }
  /* Здоровье (выносливость), мана (интеллект), крит и уклонение (ловкость), броня (2 за ловкость), мана от духа за ход и крит заклинаний —
     по формулам Classic (classic-stats.js) с характеристиками героя; разница со снятыми ставится, пока эффект висит, и возвращается, когда
     он кончился или снят (сверка в начале каждого хода, 170, и при наложении). Текущее здоровье не выше нового максимума (Unit::SetMaxHealth). */
  function foeStatSync(h) {
    if (!h || !h.classic || !h.classic.stats) return;
    const c = h.classic, s = c.stats, C = CLASSIC, l = h.level, unit = (h.manaUnit || 0) * (h.primaryMultiplier || 1);
    const d = { sta: foeStatLoss(h, 'sta'), int: foeStatLoss(h, 'int'), agi: foeStatLoss(h, 'agi'), spi: foeStatLoss(h, 'spi') };
    const want = {
      hp: d.sta ? C.health(h.cls, l, s.sta) - C.health(h.cls, l, s.sta - d.sta) : 0,
      mana: d.int && h.maxMana && unit ? Math.round((C.mana(h.cls, l, s.int) - C.mana(h.cls, l, s.int - d.int)) * unit) : 0,
      scrit: d.int ? (C.spellCrit(h.cls, l, s.int) - C.spellCrit(h.cls, l, s.int - d.int)) / 100 : 0,
      crit: d.agi ? (C.meleeCrit(h.cls, l, s.agi) - C.meleeCrit(h.cls, l, s.agi - d.agi)) / 100 : 0,
      dodge: d.agi ? (C.dodge(h.cls, l, s.agi) - C.dodge(h.cls, l, s.agi - d.agi)) / 100 : 0,
      armor: d.agi ? C.armorFromAgility(d.agi) : 0,
      spi: d.spi && h.spiritMana !== undefined && unit ? (C.spiritManaPerTurn(h.cls, s.spi) - C.spiritManaPerTurn(h.cls, s.spi - d.spi)) * unit : 0
    };
    const had = h.statDown || { hp: 0, mana: 0, scrit: 0, crit: 0, dodge: 0, armor: 0, spi: 0 };
    if (Object.keys(want).every(function (k) { return want[k] === had[k]; })) return;
    h.maxHp -= want.hp - had.hp; if (h.hp > h.maxHp) h.hp = h.maxHp;
    if (h.maxMana) { h.maxMana -= want.mana - had.mana; if (h.mana > h.maxMana) h.mana = h.maxMana; }
    h.spellCrit -= want.scrit - had.scrit; h.crit -= want.crit - had.crit; h.dodgeBase -= want.dodge - had.dodge; h.armorValue -= want.armor - had.armor;
    if (h.spiritMana !== undefined) h.spiritMana -= want.spi - had.spi;
    h.statDown = want;
  }
  /* Крит врага +% (Стойка берсерка — пассивная, SPELL_AURA_MOD_CRIT_PERCENT): к физическим ударам. */
  function foeCritUp(u) { return (u.effects || []).reduce(function (a, x) { return x.kind === 'fcrit' ? a + x.amt : a; }, 0); }
  /* Невосприимчивость к школам (Быстрый оберег от пламени: огонь, 10 с): урон этих школ не проходит (damage, 120). */
  function foeSchoolImmune(u, school) { return !!school && (u.effects || []).some(function (x) { return x.kind === 'fimmune' && x.schools.indexOf(school) !== -1; }); }
  function armorFlatOf(u) { return (u.effects || []).reduce(function (a, x) { return a + (x.kind === 'armorflat' ? x.amt * (x.stacks || 1) : 0); }, 0); }
  /* Эффекты врагов на героях: броня −% (Пронзённая броня), скорость белых ударов (Ядовитый тычок), стойка врага. */
  function armorPctOf(u) { return Math.max(0, 1 + (u.effects || []).reduce(function (a, x) { return a + (x.kind === 'armorpct' ? x.amt : 0); }, 0)); }
  /* SPELL_AURA_MOD_ATTACKSPEED −25%: время атаки ×1,25 (Unit::ApplyAttackTimePercentMod). */
  /* Ускорение (Боевое неистовство +24%): время атаки ÷ 1,24 (тот же ApplyAttackTimePercentMod: положительное — деление). Эффекты одного заклинания не
     складываются, разные — множатся. */
  function swingSlowOf(u) { return (u.effects || []).reduce(function (a, y) { return y.kind === 'atkslow' ? a * (y.amt >= 0 ? 1 + y.amt : 1 / (1 - y.amt)) : y.swingSlow ? a * (1 + y.swingSlow) : a; }, 1); } /* swingSlow — Дубовая кожа (223) */
  /* Сопротивление от умения врага (Демонический доспех: Тьма), урон по цели +N (Зараженная рана: каждый физический удар по ней,
     Unit::MeleeDamageBonusTaken), сила атаки цели −N (Деморализующий крик), +N к каждому физическому удару врага (Исступление). */
  function foeResistOf(u, school) { return (u.effects || []).reduce(function (a, x) { return x.kind === 'fresist' && x.schools.indexOf(school) !== -1 ? a + x.amt : a; }, 0); }
  /* school — урон этой школы (Усиление пламени Темнопряда), без неё — физический. */
  function foeTakenFlat(u, school) { return (u.effects || []).reduce(function (a, x) { return x.kind === 'takenflat' && x.school === school ? a + x.amt * (x.stacks || 1) : a; }, 0); }
  function foeApFlat(u) { return (u.effects || []).reduce(function (a, x) { return x.kind === 'apflat' ? a + x.amt : a; }, 0); }
  function foeDmgUp(u) { return (u.effects || []).reduce(function (a, x) { return x.kind === 'dmgup' ? a + x.amt : a; }, 0); }
  function foeStanceMul(u, key) { return (u.effects || []).reduce(function (a, y) { return y.kind === 'fstance' ? a * y[key] : a; }, 1); }
  /* Умения врага Classic для панели и карточки (script-06/140, 230): название, иконка и что делает — из чисел Classic на уровне врага.
     cond: перезарядки в ходах у них нет (повтор — задержки сервера), значок «скоро умение» над врагом их не ждёт. */
  const FOE_SCHOOL_RU = Object.freeze({ phys: '', holy: ' светом', fire: ' огнём', nature: ' природой', frost: ' льдом', shadow: ' тьмой', arcane: ' тайной магией' });
  const FOE_RESIST_RU = Object.freeze({ holy: 'свету', fire: 'огню', nature: 'природе', frost: 'льду', shadow: 'Тьме', arcane: 'тайной магии' });
  function foeSecs(x) { return String(Math.round(x * 10) / 10).replace('.', ','); }
  function foeRange(a, b) { return a === b ? foeSecs(a) : foeSecs(a) + '–' + foeSecs(b); }
  function foeForSecs(x) { return x.secs === null ? '' : ', ' + foeSecs(x.secs) + ' с'; } /* без срока (оружие Смайта) — без секунд */
  function foeEffectText(e, sp, x) {
    const p = foePoints(e, sp, x), n = p.min === p.max ? String(p.min) : p.min + '–' + p.max;
    switch (x.type) {
      case 'damage': return n + ' урона' + FOE_SCHOOL_RU[sp.school] + (x.chain ? ', до ' + x.chain + ' целей рядом' + (x.chainMult ? ', каждой следующей на ' + Math.round(100 - x.chainMult * 100) + '% меньше' : '') : '');
      case 'stun': return x.group === 'polymorph' ? 'превращение в овцу ' + foeSecs(x.secs) + ' с: не бьёт и не читает заклинаний' : (x.group === 'banish' ? 'изгнание ' + foeSecs(x.secs) + ' с: не действует и не получает урона' : 'оглушение ' + foeSecs(x.secs) + ' с') + (x.breakOnDamage ? ' (урон снимает)' : '');
      case 'armorPct': return 'броня цели ' + n + '% на ' + foeSecs(x.secs) + ' с';
      case 'atkSpeed': if (sp.lands === 'self' && p.min < 0) return 'его удары медленнее на ' + (-p.min) + '%' + foeForSecs(x);
        return p.min > 0 ? 'атакует быстрее на ' + p.min + '% на ' + foeSecs(x.secs) + ' с' : 'атака цели медленнее на ' + (-p.min) + '% на ' + foeSecs(x.secs) + ' с';
      case 'dot': return n + ' урона' + FOE_SCHOOL_RU[sp.school] + ' каждые ' + foeSecs(x.period) + ' с, ' + foeSecs(x.secs) + ' с' + (x.leech ? ', лечится на нанесённое' : '') + (sp.dispel === 'poison' ? ' (яд)' : sp.dispel === 'disease' ? ' (болезнь)' : sp.dispel === 'magic' ? ' (магия)' : '');
      case 'dmgDone': return p.min < 0 ? 'физический урон цели ' + n + ', ' + foeSecs(x.secs) + ' с' : x.charges ? 'следующий удар +' + n + ' урона' : 'каждый удар +' + n + ' урона' + foeForSecs(x);
      case 'takenPct': return 'получает на ' + (-p.min) + '% меньше урона' + foeForSecs(x);
      case 'openerPct': return 'первый удар из скрытности +' + n + '% урона';
      case 'absorb': return 'поглощает ' + n + (x.all ? '' : ' физического') + ' урона, ' + foeSecs(x.secs) + ' с';
      case 'spellReflect': return 'отражает заклинания (' + n + '%), ' + foeSecs(x.secs) + ' с';
      case 'castSpeed': return 'заклинания цели читаются на ' + (-p.min) + '% дольше, ' + foeSecs(x.secs) + ' с';
      case 'silence': return 'цель не может читать заклинания ' + foeSecs(x.secs) + ' с';
      case 'late': { const t = foeSpell(x.spell); return 'через ' + foeSecs(x.after) + ' с: ' + t.effects.map(function (y) { return foeEffectText(e, t, y); }).join(', ') + (sp.dispel === 'magic' ? ' (магия, можно снять)' : ''); }
      case 'pulse': { const t = foeSpell(x.spell); return 'каждые ' + foeSecs(x.every) + ' с бьёт всех вплотную: ' + t.effects.map(function (y) { return foeEffectText(e, t, y); }).join(', ') + ', ' + foeSecs(x.secs) + ' с' + (sp.dispel === 'magic' ? ' (магия)' : ''); }
      case 'totem': { const t = foeSpell(x.spell); return 'тотем на ' + foeSecs(x.secs) + ' с, каждые ' + foeSecs(x.every) + ' с: ' + t.effects.map(function (y) { return foeEffectText(e, t, y); }).filter(Boolean).join(', ') + (t.lands === 'area' ? ' по всем вплотную' : t.lands === 'allies' ? ' всем своим' : ''); }
      case 'interrupt': return 'прерывает заклинание цели';
      case 'suicide': return 'заклинатель погибает';
      case 'face': return 'включает одно из ' + x.faces + ' лиц на стенах: оно роняет ходячую бомбу сразу и потом каждые ' + x.every + ' с';
      case 'dropThreat': return 'сбрасывает угрозу цели';
      case 'raise': return 'поднимает павшего с полными здоровьем и маной';
      case 'dispel': return 'снимает со своих все вредные чары, яды, проклятия и болезни';
      case 'pacify': return sp.lands === 'self' ? 'сам в это время не бьёт' : 'цель не бьёт и не применяет физические умения ' + foeSecs(x.secs) + ' с';
      case 'stance': { const ps = foeSpell(x.passive), y = ps && ps.effects[0]; return !y ? '' : y.type === 'apFlat' ? 'сила атаки +' + CLASSIC.creatureSpellPoints(y, ps.levels, e.level).min + foeForSecs(x) : 'наносит и получает на ' + (-CLASSIC.creatureSpellPoints(y, ps.levels, e.level).min) + '% меньше урона'; }
      case 'proc': { const t = foeSpell(x.spell); return x.chance + (x.on === 'struck' ? '% когда его бьют вплотную' + (x.charges ? ' (зарядов: ' + x.charges + ')' : '') + ': ' : '% за удар: ') + (!t ? n + ' урона' + FOE_SCHOOL_RU[sp.school] : t ? (t.nameRu || t.name) + ' — ' + t.effects.map(function (y) { return foeEffectText(e, t, y); }).join(', ') : ''); }
      case 'extraAttack': return n + ' дополнительных удара';
      case 'weapon': return 'удар оружием +' + n + (x.chain ? ' по ' + x.chain + ' целям вплотную' : '');
      case 'weaponPct': return n + '% урона оружием';
      case 'armorFlat': return 'броня ' + (p.min > 0 ? '+' : '') + n + (x.stacks > 1 ? ' за слой, до ' + x.stacks + ' слоёв' : '') + ' на ' + foeSecs(x.secs) + ' с';
      case 'root': return 'корни на ' + foeSecs(x.secs) + ' с';
      case 'disarm': return 'разоружение на ' + foeSecs(x.secs) + ' с';
      case 'stat': return ({ str: 'сила', agi: 'ловкость', sta: 'выносливость', int: 'интеллект', spi: 'дух', all: 'все характеристики' })[x.stat] + ' ' + n + ' на ' + foeSecs(x.secs) + ' с';
      case 'statPct': return 'все характеристики ' + n + '% на ' + foeSecs(x.secs) + ' с';
      case 'healTaken': return 'цель получает на ' + (-p.min) + '% меньше лечения, ' + foeSecs(x.secs) + ' с';
      case 'missPct': return 'цель на ' + (-p.min) + '% чаще промахивается, ' + foeSecs(x.secs) + ' с';
      case 'parryPct': return 'парирует удары вплотную на ' + n + '% чаще, ' + foeSecs(x.secs) + ' с';
      case 'charm': return 'подчиняет героя на ' + foeSecs(x.secs) + ' с: он бьёт своих';
      case 'fear': return 'страх ' + foeSecs(x.secs) + ' с';
      case 'maxHp': return '+' + n + ' к запасу здоровья';
      case 'schoolImmune': return 'невосприимчивость к ' + (x.schools.indexOf('phys') !== -1 ? 'любому урону' : x.schools.map(function (s) { return FOE_RESIST_RU[s]; }).join(', ')) + ' на ' + foeSecs(x.secs) + ' с';
      case 'critPct': return 'шанс крита +' + n + '%';
      case 'blockPct': return 'блок +' + n + '% на ' + foeSecs(x.secs) + ' с';
      case 'hot': return n + ' здоровья каждые ' + foeSecs(x.period) + ' с, ' + foeSecs(x.secs) + ' с';
      case 'heal': return 'лечит ' + n + ' здоровья';
      case 'leech': return n + ' урона, лечится на ' + Math.round(x.mult * 100) + '% нанесённого';
      case 'manaBurn': return 'сжигает до ' + n + ' маны и наносит ' + Math.round(x.mult * 100) + '% сожжённого урона' + FOE_SCHOOL_RU[sp.school];
      case 'summon': { const d = ENEMIES[x.enemy]; return 'призывает: ' + (d ? d.name : x.enemy) + (x.count > 1 ? ' ×' + x.count : ''); }
      case 'resist': return 'сопротивление ' + x.schools.map(function (s) { return FOE_RESIST_RU[s]; }).join(', ') + ' +' + n + ' на ' + foeSecs(x.secs) + ' с';
      case 'takenFlat': return 'цель получает +' + n + ' урона от каждого ' + (x.school ? 'заклинания' + FOE_SCHOOL_RU[x.school] : 'физического удара') + (x.stacks > 1 ? ' за слой, до ' + x.stacks + ' слоёв' : '') + ', ' + foeSecs(x.secs) + ' с';
      case 'apFlat': return 'сила атаки ' + n + ' на ' + foeSecs(x.secs) + ' с';
      case 'immune': return '';
      case 'trigger': { const t = sp.effects.length === 1 && foeSpell(x.spell); return t ? t.effects.map(function (y) { return foeEffectText(e, t, y); }).filter(Boolean).join(', ') : ''; } /* скрипт заклинания (Проклятие ока) */
      default: return '';
    }
  }
  function foeWhenText(k) {
    const ch = k.chance < 100 ? ', шанс ' + k.chance + '%' : '', rep = k.repeat && k.repeat[1] > 0 ? 'каждые ' + foeRange(k.repeat[0], k.repeat[1]) + ' с' : 'один раз';
    if (k.event === 'swapOpen') return 'при здоровье ниже ' + k.below.join('% и ') + '%, затем идёт к сундуку за новым оружием';
    if (k.event === 'swap') return 'при здоровье ниже ' + k.below + '%, после ' + k.pause + ' с у сундука' + (k.offhand ? ': бьёт двумя топорами' : '');
    if (k.event === 'stepTimer') return rep + ' с новым оружием, первый раз через ' + foeRange(k.init[0], k.init[1]) + ' с';
    if (k.event === 'death') return 'при гибели';
    if (k.event === 'raise') return 'при здоровье ниже ' + k.below + '%, один раз; погибнуть раньше не может';
    if (k.event === 'raised') return 'сразу после «' + foeSpell(9256).nameRu + '»';
    if (k.event === 'fuse') return 'когда выйдет срок, и сразу исчезает';
    if (k.phaseMask && k.init && k.via === 'script') return (k.phaseMask & 1 ? 'ниже 50% здоровья ' : 'выше 50% здоровья ') + rep;
    if (k.event === 'spellHit') return 'когда рядом гибнет другой огр Дробящего Хребта';
    const who = k.target === 'friendMissingBuff' ? ' на себя или союзника без этой защиты' : k.target === 'friendInjured' ? ' на союзника, у которого не хватает больше ' + k.hpMissing + '% здоровья' : k.target === 'random' ? ' на случайного героя' : k.target === 'randomNotTop' ? ' на случайного героя, кроме своей цели' : '';
    const flag = (k.flags.indexOf('targetCasting') !== -1 ? ', когда цель читает заклинание' : '') + (k.flags.indexOf('auraNotPresent') !== -1 ? ', если на цели его ещё нет' : '');
    if (k.via === 'list') return rep + ', первый раз через ' + foeRange(k.init[0], k.init[1]) + ' с' + who + flag + ch;
    if (k.event === 'aggro') return 'в начале боя' + ch;
    if (k.event === 'ownAura') return 'сразу после «' + foeSpell(k.aura).nameRu + '»';
    if (k.event === 'ownMissingAura') return 'когда выходит из скрытности';
    if (k.event === 'spawn' || k.event === 'timerOoc') return 'всегда';
    if (k.event === 'hp') return (k.phaseMask === 1 ? 'после воскрешения, ' : '') + 'при здоровье не выше ' + k.hp + '%' + (k.repeat && k.repeat[1] > 0 && k.via === 'script' ? ', ' + rep : '') + ch;
    if (k.event === 'targetHp') return 'когда у цели не больше ' + k.hp + '% здоровья, ' + rep + ch;
    if (k.event === 'range') return (k.range[0] >= 5 ? 'в начале боя, пока бежит к цели' : rep + ', когда цель вплотную') + ch;
    if (k.event === 'timer') return rep + ', первый раз через ' + foeRange(k.init[0], k.init[1]) + ' с' + ch;
    return rep + ch;
  }
  function foeSkillList(e) {
    const cf = classicFoe(e.key); if (!cf) return [];
    const shown = cf.skills.filter(function (k) { return k.spell !== undefined; }).filter(function (k, i, a) { return a.findIndex(function (y) { return y.spell === k.spell; }) === i; }); /* фаза — не умение; Раскол брони сетеметателя — одна строка */
    const stop = cf.skills.find(function (k) { return k.clearList; }); /* Тень мага Аргуса: с этого порога список не читает */
    const out = shown.filter(function (k) { return k.event !== 'death' || foeSpell(k.spell).effects.length; }).map(function (k) { /* смерть огра Дробящего Хребта — не умение: её слышит Вожак */
      const sp = foeSpell(k.spell), mana = foeManaCost(e, sp);
      const what = sp.effects.map(function (x) { const text = foeEffectText(e, sp, x); return text && x.area ? text + ' всем вплотную' : text; }).filter(Boolean).join(', ');
      return { id: 'cs' + k.spell, name: sp.nameRu || sp.name, icon: foeIcon(sp), cond: true, cd: 0,
        text: (sp.nextSwing ? 'Вместо удара: ' : '') + (sp.behind ? 'в спину цели, которая бьёт другого: ' : '') + (sp.lands === 'area' ? (sp.radius > FOE_FAR ? 'всем: ' : 'всем вплотную: ') : sp.lands === 'pet' ? 'своему питомцу: ' : '') + what + (sp.cast > 0 ? '; произнесение ' + foeSecs(sp.cast) + ' с' : '') + '. ' + foeWhenText(k).replace(/^./, function (ch) { return ch.toUpperCase(); }) + (stop && k.via === 'list' ? ', пока здоровье выше ' + stop.hp + '%' : '') + (mana > 0 ? '; ' + mana + ' маны' : '') + '.' };
    });
    if (cf.falls) out.push({ id: 'falls', name: 'Падает первым', icon: '✨', cond: true, cd: 0, text: 'Когда он падает, выходит ' + ENEMIES[cf.falls].name + ' и воскрешает его один раз.' });
    if (cf.waves) out.push({ id: 'waves', name: 'Новобранцы', icon: '⚔️', cond: true, cd: 0, text: 'После его смерти выбегают ' + cf.waves.count + ' новобранцев, по ' + cf.waves.by + ' сразу.' });
    if (cf.offhand) out.push({ id: 'offhand', name: 'Бой двумя оружиями', icon: '⚔️', cond: true, cd: 0, text: 'Бьёт оружием в каждой руке: второй удар — вполсилы сразу за первым; промахивается чаще на 19%.' });
    if (cf.flee) out.push({ id: 'flee', name: 'Бегство', icon: '🏃', cond: true, cd: 0, text: 'При здоровье не выше ' + cf.flee.hp + '% один раз убегает: 6 с бежит и не бьёт, затем возвращается' + (e.boss ? '.' : ' — с вероятностью ' + Math.round(FOE_FLEE_HELP * 100) + '% с таким же врагом.') + ' Замедление, корни или оглушение не дают ему уйти.' });
    return out;
  }
