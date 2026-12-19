  /* Умения врагов из Classic (PLAN «Сейчас» п. 1, Срез 1 шаг 5; разбор docs/enemy-skills-2026-12-19.md, решения владельца В1–В14).
     Источник — src/generated/classic-creature-spells.json (scripts/build_creature_spells.py): списки заклинаний существа MaNGOS Zero
     (creature_spells) и EventAI, числа заклинаний — таблицы клиента Classic. Враг с записью там (зона за зоной; сейчас Элвинн) — «враг
     Classic» (e.foe): ходит раз в 6 с (скорость героя, В2), бьёт белыми ударами по одному на своё время атаки Classic, урон удара —
     от минимального до максимального урона существа; умения применяет по правилам сервера в секундах своего хода:
       список (creature_spells) проверяется каждые 1,2 с (CreatureAI.cpp CREATURE_CASTING_DELAY): у умения, чья задержка вышла, —
       бросок шанса; удалось — умение и новая задержка повтора, не удалось — новая задержка повтора (SPELL_FAILED_TRY_AGAIN); не
       может (оглушён, нет маны или энергии) — пробует на следующей проверке; за проверку — одно умение;
       EventAI проверяется каждые 0,5 с (CreatureEventAI.h EVENT_UPDATE_TIME): «в начале боя» (aggro), таймер в бою, порог здоровья;
       «при появлении» (spawn) — при выходе врага в бой.
     Перезарядки Spell.dbc на диких существ не действуют (сервер ставит их только питомцам), повтор — только задержки списка и EventAI.
     Часы врага — секунды его боя: каждый его ход — следующие 6 с (f.t); оглушение короче хода отнимает начало хода (turnFrac).
     Удар «на следующий замах» (Пинок, Пронзённая броня) заменяет ближайший белый удар (UnitCombat.cpp). Каст со временем
     произнесения — событие с at/end, белые удары на время каста встают. */
  const CREATURE_SPELLS = __AZEROT_DATA_CLASSIC_CREATURE_SPELLS__;
  const FOE_CHECK = Object.freeze({ step: 0.1, list: 1.2, event: 0.5 });
  /* Creature::RegeneratePower (Creature.cpp) каждые 2 с: энергия +20; мана в бою — Дух / 5 + 17 (у существ Дух 0) через 5 с после траты. */
  const FOE_REGEN = Object.freeze({ every: 2, energy: 20, mana: 17, manaWait: 5 });
  /* Иконки умений врагов для показа: по главному эффекту заклинания (данные Classic иконок не несут). */
  const FOE_ICONS = Object.freeze({ stun: '💫', armorPct: '🛡️', dmgDone: '🐗', stance: '🛡️', dot: '🗡️', extraAttack: '⚔️', damage: '🦶' });
  function classicFoe(key) { return CREATURE_SPELLS.enemies[key] || null; }
  function foeSpell(id) { return CREATURE_SPELLS.spells[String(id)]; }
  /* Новое состояние врага Classic (spawnEnemy, 110). */
  function foeState(st, e, cf) {
    const f = { cf: cf, t: -CLASSIC.TURN_SECONDS, turns: 0, swing: 0, queued: null, procs: [], energy: cf.energy, maxEnergy: cf.energy, spent: -Infinity, flee: null, timers: [] };
    f.timers = cf.skills.map(function (s) { return { s: s, next: null, done: false }; });
    e.foe = f;
    f.timers.forEach(function (x) { if (x.s.event === 'spawn' && foeChance(st, x.s.chance)) foeCast(st, e, x.s, 0); });
    return f;
  }
  function foeChance(st, chance) { return chance >= 100 || st.rnd() * 100 < chance; }
  function foeRoll(st, r) { return r[0] + st.rnd() * (r[1] - r[0]); }
  function foeAmount(st, e, x) { const p = CLASSIC.creatureSpellPoints(x, x.levels, e.level); return p.max > p.min ? p.min + Math.floor(st.rnd() * (p.max - p.min + 1)) : p.min; }
  /* Начало хода врага Classic (step, 170): его следующие 6 с; бегство прошлого хода кончается. */
  function foeTurnBegin(st, e) {
    const f = e.foe; f.t += CLASSIC.TURN_SECONDS; f.turns++;
    if (f.flee === 'running') foeReturn(st, e);
    if (f.cast && stunCover(e) > 0) { log(st, e.name + ': оглушение сбивает «' + (foeSpell(f.cast.k.spell).nameRu || '') + '»', 'good'); f.cast = null; } /* каст, перешедший в этот ход, сбит оглушением */
  }
  /* Ход врага Classic (enemyAct, 160): с секунды, когда кончилось оглушение, до конца хода — проверки списка и EventAI, удары. */
  function foeTurn(st, e) {
    const f = e.foe, T = CLASSIC.TURN_SECONDS, from = e.turnFrac !== undefined ? (1 - e.turnFrac) * T : 0;
    if (foeFlee(st, e)) return;
    const n0 = Math.round(from / FOE_CHECK.step), n1 = Math.round(T / FOE_CHECK.step);
    if (f.swing < f.t + from) f.swing = f.t + from;
    for (let i = n0; i < n1 && e.hp > 0 && !st.over && alive(st.heroes).length; i++) {
      const s = i * FOE_CHECK.step, now = f.t + s, tick = Math.round(now / FOE_CHECK.step);
      st.secHold = heroSecAhead(e, s); /* секунда боя этого места хода (125); ходы врага не перекрываются */
      if (tick % Math.round(FOE_REGEN.every / FOE_CHECK.step) === 0) foeRegen(f, e, now);
      if (f.cast && now >= f.cast.end - 1e-9) foeCastEnd(st, e);
      if (!f.cast && tick % Math.round(FOE_CHECK.event / FOE_CHECK.step) === 0) foeEvents(st, e, now, s);
      if (!f.cast && tick % Math.round(FOE_CHECK.list / FOE_CHECK.step) === 0) foeList(st, e, now, s);
      if (!f.cast && now >= f.swing - 1e-9) { foeSwing(st, e, now); f.swing = now + e.attackTime; }
      battleRelease(st);
    }
  }
  function foeRegen(f, e, now) {
    if (f.maxEnergy > 0) f.energy = Math.min(f.maxEnergy, f.energy + FOE_REGEN.energy);
    if (e.maxMana > 0 && now - f.spent >= FOE_REGEN.manaWait) e.mana = Math.min(e.maxMana, e.mana + FOE_REGEN.mana);
  }
  /* Может ли враг применить заклинание сейчас: школа под Безмолвием, цена в мане или энергии (SpellChecks.cpp Spell::CheckPower). */
  function foeCanPay(e, sp) {
    const c = sp.cost || { power: 'mana', amount: 0 };
    if (c.amount > 0 && (c.power === 'energy' ? e.foe.energy : c.power === 'mana' ? e.mana : 0) < c.amount) return false;
    return !(sp.school !== 'phys' && e.effects.some(function (x) { return x.kind === 'silence'; }));
  }
  function foePay(e, sp, now) {
    const c = sp.cost; if (!c || !(c.amount > 0)) return;
    if (c.power === 'energy') e.foe.energy -= c.amount; else if (c.power === 'mana') { e.mana -= c.amount; e.foe.spent = now; }
  }
  function foeEvents(st, e, now, s) {
    const f = e.foe;
    f.timers.forEach(function (x) {
      const k = x.s;
      if (k.via !== 'event' || x.done) return;
      if (k.event === 'aggro') { x.done = true; if (foeChance(st, k.chance)) foeTry(st, e, k, now, s); return; }
      if (k.event === 'hp') { /* здоровье в пределах HPMax..HPMin %; повтор — через задержку события */
        const hp = e.hp / e.maxHp * 100; if (hp > k.hp || hp < (k.hpMin || 0) || (x.next !== null && now < x.next - 1e-9)) return;
        if (!k.repeatable) x.done = true; else x.next = now + foeRoll(st, k.repeat || [0, 0]);
        if (foeChance(st, k.chance)) foeTry(st, e, k, now, s); return;
      }
      if (k.event !== 'timer') return;
      if (x.next === null) x.next = foeRoll(st, k.init); /* таймер — с начала боя (секунда 0 часов врага) */
      if (now < x.next - 1e-9) return;
      if (foeChance(st, k.chance)) { if (!foeTry(st, e, k, now, s)) return; }
      if (k.repeatable) x.next = now + foeRoll(st, k.repeat); else x.done = true;
    });
  }
  function foeList(st, e, now, s) {
    const f = e.foe; let cast = false;
    f.timers.forEach(function (x) {
      const k = x.s;
      if (k.via !== 'list') return;
      if (x.next === null) x.next = foeRoll(st, k.init);
      if (now < x.next - 1e-9 || cast) return;
      if (!foeChance(st, k.chance)) { x.next = now + foeRoll(st, k.repeat); return; }
      if (!foeTry(st, e, k, now, s)) return;
      cast = k.flags.indexOf('triggered') === -1;
      x.next = now + foeRoll(st, k.repeat);
    });
  }
  /* Применить умение: цель, цена; «на следующий замах» — в очередь; каст со временем — до конца каста. false — не смог (повтор на
     следующей проверке). */
  function foeTry(st, e, k, now, s) {
    const sp = foeSpell(k.spell);
    if (!sp || !foeCanPay(e, sp) || (k.flags.indexOf('auraNotPresent') !== -1 && e.effects.some(function (x) { return x.spell === k.spell; }))) return false;
    if (sp.nextSwing) { if (e.foe.queued) return false; e.foe.queued = k; return true; }
    foePay(e, sp, now);
    if (sp.cast > 0) {
      const t = k.target === 'self' ? e : enemyTarget(st, e);
      e.foe.cast = { k: k, tgt: t ? t.id : null, end: now + sp.cast };
      emit(st, { t: 'eskill', src: e.id, id: 'cs' + k.spell, name: sp.nameRu || sp.name, icon: foeIcon(sp), end: Math.round((st.secHold + sp.cast * (e.secRate || 1)) * 1000) / 1000 });
      return true;
    }
    foeCast(st, e, k, s);
    return true;
  }
  function foeCastEnd(st, e) {
    const c = e.foe.cast; e.foe.cast = null;
    const t = c.tgt ? byId(st, c.tgt) : null;
    foeApply(st, e, foeSpell(c.k.spell), c.k.target === 'self' ? e : t && t.hp > 0 ? t : enemyTarget(st, e), c.k.spell);
  }
  function foeIcon(sp) { const x = sp.effects.find(function (y) { return FOE_ICONS[y.type]; }); return x ? FOE_ICONS[x.type] : '✨'; }
  /* Мгновенное умение: событие eskill в секунду хода, затем эффекты. */
  function foeCast(st, e, k, s) {
    const sp = foeSpell(k.spell); if (!sp) return;
    const t = k.target === 'self' ? e : enemyTarget(st, e); if (!t) return;
    if (sp.effects.some(function (x) { return x.type !== 'proc'; })) emit(st, { t: 'eskill', src: e.id, id: 'cs' + k.spell, name: sp.nameRu || sp.name, icon: foeIcon(sp) });
    foeApply(st, e, sp, t, k.spell);
  }
  /* Белый удар врага Classic (или умение «на следующий замах» вместо него). */
  function foeSwing(st, e, now) {
    const t = enemyTarget(st, e); if (!t) return;
    const q = e.foe.queued;
    if (q) { e.foe.queued = null; const sp = foeSpell(q.spell); if (foeCanPay(e, sp)) { foePay(e, sp, now); foeCast(st, e, q, 0); return; } }
    foeBlow(st, e, t, true);
  }
  function foeBlow(st, e, t, procs) {
    /* удар — средний урон хода (atk, Classic perTurn) за время атаки, от минимального до максимального урона существа */
    const avg = e.atk * e.attackTime / CLASSIC.TURN_SECONDS, sp = e.swingSpread || [1, 1];
    const dealt = damage(st, e, t, 1, { flat: avg * (sp[0] + st.rnd() * (sp[1] - sp[0])), auto: true, blow: true });
    if (procs && dealt > 0 && e.hp > 0) e.foe.procs.forEach(function (p) { if (t.hp > 0 && st.rnd() * 100 < p.chance) foeCast(st, e, { spell: p.spell, target: 'self' }, 0); }); /* срабатывание (Взмах 8876): дополнительные удары не срабатывают снова */
  }
  /* Удар умения в ближнем бою или заклинание без урона: промах, уклонение и парирование героя (Classic: DefenseType заклинания). */
  function foeAvoided(st, e, t, sp) {
    const type = sp.school === 'phys' ? 'phys' : 'magic';
    let r = st.rnd() < missChance(e, t, type, {}) ? 'miss' : null;
    if (!r && sp.melee && t.side === 'hero') { if (st.rnd() < (t.dodgeBase || 0)) r = 'dodge'; else if (st.rnd() < (t.parryBase || 0)) r = 'parry'; }
    if (r) emit(st, { t: 'dmg', src: e.id, tgt: t.id, amt: 0, absorbed: 0, crit: false, dot: false, miss: r === 'miss', dodge: r === 'dodge', parry: r === 'parry', fx: sp.nameRu || sp.name });
    return !!r;
  }
  /* Эффекты заклинания на цели (spell — id, для эффектов «пока нет ауры»). */
  function foeApply(st, e, sp, t, spell) {
    if (!sp || !t || t.hp <= 0) return;
    const name = sp.nameRu || sp.name, hostile = t.side !== e.side;
    const dmgFx = sp.effects.find(function (x) { return x.type === 'damage'; });
    if (dmgFx) {
      const n0 = st.events.length;
      damage(st, e, t, 1, { flat: foeAmount(st, e, Object.assign({ levels: sp.levels }, dmgFx)), type: sp.school === 'phys' ? 'phys' : 'magic', school: sp.school === 'phys' ? undefined : sp.school, blow: true, fx: name });
      const ev = st.events.slice(n0).find(function (x) { return x.t === 'dmg' && x.src === e.id && x.tgt === t.id; });
      if (ev && (ev.miss || ev.dodge || ev.parry || ev.immune)) return;
    } else if (hostile && foeAvoided(st, e, t, sp)) return;
    sp.effects.forEach(function (x) {
      const pts = function () { return foeAmount(st, e, Object.assign({ levels: sp.levels }, x)); };
      if (t.hp <= 0) return;
      switch (x.type) {
        case 'stun': {
          const sec = stunSecs(t, x.secs, x.breakOnDamage ? 'knockout' : 'control'); /* убывание: оглушение — у всех, паралич Парализующего удара — у игроков (SpellMgr.cpp DRTYPE_ALL / DRTYPE_PLAYER) */
          if (!(sec > 0)) { emit(st, { t: 'immune', tgt: t.id, name: name }); return; }
          addEffect(t, { kind: 'stun', sec: sec, brk: x.breakOnDamage || undefined, src: e.id, spell: spell, name: name, icon: '💫' });
          emit(st, { t: 'debuff', tgt: t.id }); log(st, t.name + ': «' + name + '» — оглушение ' + Math.round(sec * 10) / 10 + ' с', 'bad'); return;
        }
        case 'armorPct': addEffect(t, { kind: 'armorpct', amt: pts() / 100, sec: x.secs, src: e.id, spell: spell, name: name, icon: '🛡️' }); emit(st, { t: 'debuff', tgt: t.id }); return;
        case 'atkSpeed': addEffect(t, { kind: 'atkslow', amt: -pts() / 100, sec: x.secs, src: e.id, spell: spell, poison: sp.dispel === 'poison' || undefined, name: name, icon: '🐌' }); return;
        case 'dot': { const ticks = Math.max(1, Math.round(x.secs / x.period)); addEffect(t, { kind: 'dot', flat: pts() * ticks, mult: 1, sec: x.secs, dur: x.secs, school: sp.school, src: e.id, spell: spell, poison: sp.dispel === 'poison' || undefined, disease: sp.dispel === 'disease' || undefined, magic: sp.dispel === 'magic' || undefined, curse: sp.dispel === 'curse' || undefined, name: name, icon: '🗡️' }); emit(st, { t: 'debuff', tgt: t.id }); return; }
        case 'dmgDone': addEffect(t, { kind: 'howl', amt: pts(), sec: x.secs, src: e.id, spell: spell, name: name, icon: '🐗' }); return;
        case 'stance': { const ps = foeSpell(x.passive); const m = {}; (ps ? ps.effects : []).forEach(function (y) { m[y.type] = 1 + foeAmount(st, e, Object.assign({ levels: ps.levels }, y)) / 100; }); addEffect(t, { kind: 'fstance', dealt: m.dealtPct || 1, taken: m.takenPct || 1, sec: x.secs, src: e.id, spell: spell, name: name, icon: '🛡️' }); return; }
        case 'proc': if (!e.foe.procs.some(function (p) { return p.spell === x.spell; })) e.foe.procs.push({ chance: x.chance, spell: x.spell }); return;
        case 'extraAttack': { const n = pts(); for (let i = 0; i < n && e.hp > 0; i++) { const v = enemyTarget(st, e); if (v) foeBlow(st, e, v, false); } return; }
        default: return;
      }
    });
  }
  /* Бегство за подмогой (EventAI flee, В8 владельца 2026-12-19): на пороге здоровья из данных враг один раз убегает — свой следующий ход
     он бежит и не бьёт; бить его могут только герои дальнего боя и питомцы (foeOutOfReach). Пойман (замедление, корни или оглушение героя,
     heldByHeroes) — остаётся, и ближний бой бьёт его снова. Добежал — возвращается с таким же врагом на полном здоровье; помощи для
     босса нет (MaNGOS DoFleeToGetAssistance: без помощи рядом — паника 7 с и возврат). */
  function foeFlee(st, e) {
    const f = e.foe;
    if (!f.cf.flee || f.flee || e.hp / e.maxHp * 100 > f.cf.flee.hp) return false;
    f.flee = 'running'; f.queued = null; f.cast = null;
    addEffect(e, { kind: 'flee', turns: 1, name: 'Бежит за подмогой', icon: '🏃' });
    emit(st, { t: 'eskill', src: e.id, id: 'flee', name: 'Бегство', icon: '🏃' });
    log(st, e.name + ' убегает за подмогой', 'yell');
    return true;
  }
  function foeFleeing(e) { return !!(e.foe && e.foe.flee === 'running'); }
  function foeReturn(st, e) {
    const f = e.foe; f.flee = 'done';
    if (heldByHeroes(e)) { log(st, e.name + ' не добегает до своих', 'good'); return; }
    if (e.boss) { log(st, e.name + ' не находит помощи и возвращается', 'info'); return; }
    const a = spawnEnemy(st, e.key);
    st.heroes.forEach(function (h) { if (h.role === 'tank' && h.hp > 0) a.threat[h.id] = 40; });
    refreshAggro(st, a);
    log(st, e.name + ' возвращается с подмогой: ' + a.name, 'yell');
    emit(st, { t: 'pull', id: a.id });
  }
  /* Ближний бой героя не достаёт врага в бегстве, пока его не поймали (дальний бой, заклинания, ДоТ и питомцы — достают). */
  function foeOutOfReach(src, tgt, opt, type) {
    return foeFleeing(tgt) && src.side === 'hero' && !src.pet && !rangedHero(src) && type !== 'magic' && !opt.dot && !opt.refl && !heldByHeroes(tgt);
  }
  /* Эффекты врагов на героях: броня −% (Пронзённая броня), скорость белых ударов (Ядовитый тычок), стойка врага. */
  function armorPctOf(u) { return Math.max(0, 1 + (u.effects || []).reduce(function (a, x) { return a + (x.kind === 'armorpct' ? x.amt : 0); }, 0)); }
  /* SPELL_AURA_MOD_ATTACKSPEED −25%: время атаки ×1,25 (Unit::ApplyAttackTimePercentMod). */
  function swingSlowOf(u) { const x = (u.effects || []).find(function (y) { return y.kind === 'atkslow'; }); return x ? 1 + x.amt : 1; }
  function foeStanceMul(u, key) { const x = u.effects && u.effects.find(function (y) { return y.kind === 'fstance'; }); return x ? x[key] : 1; }
  /* Умения врага Classic для панели и карточки (script-06/140, 230): название, иконка и что делает — из чисел Classic на уровне врага.
     cond: перезарядки в ходах у них нет (повтор — задержки сервера), значок «скоро умение» над врагом их не ждёт. */
  const FOE_SCHOOL_RU = Object.freeze({ phys: '', holy: ' светом', fire: ' огнём', nature: ' природой', frost: ' льдом', shadow: ' тьмой', arcane: ' тайной магией' });
  function foeSecs(x) { return String(Math.round(x * 10) / 10).replace('.', ','); }
  function foeRange(a, b) { return a === b ? foeSecs(a) : foeSecs(a) + '–' + foeSecs(b); }
  function foeEffectText(e, sp, x) {
    const p = CLASSIC.creatureSpellPoints(x, sp.levels, e.level), n = p.min === p.max ? String(p.min) : p.min + '–' + p.max;
    switch (x.type) {
      case 'damage': return n + ' урона' + FOE_SCHOOL_RU[sp.school];
      case 'stun': return 'оглушение ' + foeSecs(x.secs) + ' с' + (x.breakOnDamage ? ' (урон снимает)' : '');
      case 'armorPct': return 'броня цели ' + n + '% на ' + foeSecs(x.secs) + ' с';
      case 'atkSpeed': return 'атака цели медленнее на ' + (-p.min) + '% на ' + foeSecs(x.secs) + ' с';
      case 'dot': return n + ' урона' + FOE_SCHOOL_RU[sp.school] + ' каждые ' + foeSecs(x.period) + ' с, ' + foeSecs(x.secs) + ' с' + (sp.dispel === 'poison' ? ' (яд)' : sp.dispel === 'disease' ? ' (болезнь)' : '');
      case 'dmgDone': return 'следующий удар +' + n + ' урона';
      case 'stance': { const ps = foeSpell(x.passive), y = ps && ps.effects[0]; return y ? 'наносит и получает на ' + (-CLASSIC.creatureSpellPoints(y, ps.levels, e.level).min) + '% меньше урона' : ''; }
      case 'proc': { const t = foeSpell(x.spell); return x.chance + '% за удар: ' + (t ? (t.nameRu || t.name) + ' — ' + t.effects.map(function (y) { return foeEffectText(e, t, y); }).join(', ') : ''); }
      case 'extraAttack': return n + ' дополнительных удара';
      default: return '';
    }
  }
  function foeWhenText(k) {
    const ch = k.chance < 100 ? ', шанс ' + k.chance + '%' : '';
    if (k.via === 'list') return 'каждые ' + foeRange(k.repeat[0], k.repeat[1]) + ' с, первый раз через ' + foeRange(k.init[0], k.init[1]) + ' с' + ch;
    if (k.event === 'aggro') return 'в начале боя' + ch;
    if (k.event === 'spawn') return 'всегда';
    if (k.event === 'hp') return 'при здоровье не выше ' + k.hp + '%' + ch;
    return 'каждые ' + foeRange(k.repeat[0], k.repeat[1]) + ' с' + ch;
  }
  function foeSkillList(e) {
    const cf = classicFoe(e.key); if (!cf) return [];
    const out = cf.skills.filter(function (k) { const c = foeSpell(k.spell).cost || {}; return !(c.power === 'energy' && c.amount > cf.energy); }).map(function (k) { /* умение дороже всей энергии врага он не применит (Морган: 0 энергии, Парализующий удар 45) */
      const sp = foeSpell(k.spell), c = sp.cost || {};
      const what = sp.effects.map(function (x) { return foeEffectText(e, sp, x); }).filter(Boolean).join(', ');
      return { id: 'cs' + k.spell, name: sp.nameRu || sp.name, icon: foeIcon(sp), cond: true, cd: 0,
        text: (sp.nextSwing ? 'Вместо удара: ' : '') + what + (sp.cast > 0 ? '; произнесение ' + foeSecs(sp.cast) + ' с' : '') + '. ' + foeWhenText(k).replace(/^./, function (ch) { return ch.toUpperCase(); }) + (c.amount > 0 ? '; ' + c.amount + (c.power === 'energy' ? ' энергии' : ' маны') : '') + '.' };
    });
    if (cf.flee) out.push({ id: 'flee', name: 'Бегство', icon: '🏃', cond: true, cd: 0, text: 'При здоровье не выше ' + cf.flee.hp + '% один раз убегает за подмогой: ход бежит и не бьёт, ' + (e.boss ? 'помощи рядом нет, через ход возвращается.' : 'затем возвращается с таким же врагом.') + ' Замедление, корни или оглушение не дают ему уйти.' });
    return out;
  }
