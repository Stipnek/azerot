  /* CLASS-01 (owner 2026-11-28: «как в классике»): the warrior learns the Classic trainer abilities by own level, the same for every
     specialization and before 15 (nothing is lost at 15). Stances are the spec's state (adaptation): abilities of another stance are used
     without switching. Shield abilities (Shield Bash, Shield Block, Shield Wall) need a shield, so only Protection has them.
     Levels checked against warcraft.wiki.gg «Warrior abilities (Classic)» (2026-11-28). Charge (step 3b, owner 2026-12-03) is the warrior's first turn (WARRIOR_CHARGE below); Intercept (30, owner 2026-12-04: «делай А как в классике») is an in-combat charge to an enemy on a healer or ranged ally. */
  const WARRIOR_TRAINER = [["heroicstrike", 1], ["rend", 4], ["charge", 4], ["thunder", 6], ["hamstring", 8], ["bloodrage", 10], ["taunt", 10], ["sunder", 10], ["overpower", 12], ["demoshout", 14], ["revenge", 14], ["mockingblow", 16], ["disarm", 18], ["cleave", 20], ["retaliation", 20], ["intimshout", 22], ["execute", 24], ["challshout", 26], ["slam", 30], ["intercept", 30], ["berserkerrage", 32], ["whirlwind", 36], ["pummel", 38], ["recklessness", 50]];
  const WARRIOR_CLASSIC = { shout: 0.05, parry: 0.05, parryLevel: 6, casters: ['mystic', 'hexer', 'summoner', 'smite'], recklessTaken: 1.2, shoutRage: 10, shoutTurns: 20 }; /* Shield Bash interrupts spellcasters */
  const WARRIOR_PERMANENT = [
    { id: 'battleshout', kind: 'bshout', name: 'Боевой крик', icon: '📯', level: 1, desc: '+5% урона всему отряду на 2 мин (20 ходов); воин кричит в бою за 10 ярости' },
    { id: 'parry', kind: 'passive', name: 'Парирование', icon: '🤺', level: 6, desc: '5% шанс парировать удар ближнего боя; парирование открывает Реванш' }];
  /* Stances (owner 2026-11-28, option 2): no switching; the spec stands in its Classic stance, which gives only its own effects.
     Every trainer ability stays usable in any stance (adaptation). Defensive Stance is learned at 10, Berserker Stance at 30 (quest). */
  const WARRIOR_STANCES = {
    battle: { id: 'battlestance', kind: 'stance', name: 'Боевая стойка', icon: '⚔️', level: 1, desc: 'Без изменений урона и защиты; умения всех стоек доступны.' },
    def: { id: 'defstance', kind: 'stance', name: 'Оборонительная стойка', icon: '🛡️', level: 10, desc: 'Получаемый урон −10%, свой урон −10%, угроза ×1,3.', dealt: 0.9, taken: 0.9, threat: 1.3 }, /* владелец 2026-12-09: −10% получаемого урона, как в Classic */
    bers: { id: 'berserkerstance', kind: 'stance', name: 'Стойка берсерка', icon: '😡', level: 30, desc: '+3% к шансу крита, получаемый урон +10%', crit: 0.03, taken: 1.1 } };
  function warriorStance(spec, level) {
    if (spec === 'prot' && level >= WARRIOR_STANCES.def.level) return WARRIOR_STANCES.def;
    if (spec === 'fury' && level >= WARRIOR_STANCES.bers.level) return WARRIOR_STANCES.bers;
    return WARRIOR_STANCES.battle;
  }
  /* Hero view: the stance the hero stands in now; the next one (Defensive at 10, Berserker at 30) greyed with its level until then. */
  function warriorStanceList(spec, training, level) {
    const lv = Number.isInteger(level) ? level : 1, now = warriorStance(training ? null : spec, lv), out = [now];
    const next = training ? null : spec === 'prot' ? WARRIOR_STANCES.def : spec === 'fury' ? WARRIOR_STANCES.bers : null;
    if (next && next !== now) out.push(next);
    return out;
  }
  /* Раскол брони Classic: броня цели −N за слой, N по рангу на уровне воина (7386/7405/8380/11596/11597: 90/180/270/360/450 с 10/22/34/46/58 ур.). */
  const SUNDER_RANKS = [[58, 450], [46, 360], [34, 270], [22, 180], [1, 90]];
  function sunderArmor(level) { const r = SUNDER_RANKS.find(function (x) { return (level || 1) >= x[0]; }); return r[1]; }
  function sunderOf(t) { const f = t.effects && t.effects.find(function (x) { return x.kind === 'sunder'; }); return f ? f.amt * f.stacks : 0; }
  /* Броня цели после Раскола — для снижения урона Classic (damage(), прогноз ИИ). */
  function armorAfterSunder(t) { return Math.max(0, (t.armorValue || 0) - sunderOf(t)); }
  function warriorClassicSetup(st) {
    const ws = st.heroes.filter(function (h) { return h.cls === 'warrior' && !h.pet && !h.dummy; });
    ws.forEach(function (h) {
      if (h.level >= WARRIOR_CLASSIC.parryLevel) h.parryBase = (h.parryBase || 0) + WARRIOR_CLASSIC.parry;
      const s = warriorStance(h.neutralTraining ? null : h.spec, h.level);
      h.stanceDealt = s.dealt || 1; h.stanceTaken = s.taken || 1; if (s.threat) h.threatMult = (h.threatMult || 1) * s.threat; if (s.crit) h.crit = (h.crit || 0) + s.crit;
      h.effects.push({ kind: 'stance', turns: 999, src: h.id, name: s.name, icon: s.icon, permanent: true, desc: s.desc });
    });
  }
  /* Боевой крик (Classic: 10 ярости, 2 мин = 20 ходов по 6 с; владелец 2026-12-13: короткий бафф, как благословения, обновляется в бою):
     воин кричит, когда крика на нём нет (или его крик сильнее висящего: Улучшенный боевой крик, +5% за ранг) и есть 10 ярости; тратит ход. */
  function warriorShout(st, h) {
    const ibs = (h.wt && h.wt.impbattleshout) || 0, amt = ibs ? WARRIOR_CLASSIC.shout * (1 + WARRIOR_TALENT_FX.impbattleshout * ibs) : 0;
    const cur = h.effects.find(function (f) { return f.kind === 'bshout'; });
    if (cur && (cur.amt || WARRIOR_CLASSIC.shout) >= (amt || WARRIOR_CLASSIC.shout)) return false;
    if ((Number(h.rage) || 0) < WARRIOR_CLASSIC.shoutRage) return false;
    h.rage -= WARRIOR_CLASSIC.shoutRage; spendGcd(h);
    const b = WARRIOR_PERMANENT[0];
    alive(st.heroes).forEach(function (x) {
      if (x.dummy) return;
      x.effects = x.effects.filter(function (f) { return f.kind !== 'bshout'; });
      x.effects.push(Object.assign({ kind: 'bshout', turns: WARRIOR_CLASSIC.shoutTurns, src: h.id, name: b.name, icon: b.icon, desc: b.desc }, amt ? { amt: amt, desc: '+' + Math.round(amt * 1000) / 10 + '% урона всему отряду (2 мин)' } : {}));
    });
    emit(st, { t: 'buff', tgt: h.id }); log(st, h.name + ': «' + b.name + '»', 'skill');
    return true;
  }
  /* One priority list for every warrior (main from level 1, companions, all specs): the spec decides tank or damage priorities
     and adds its talent abilities; no ability of the kit is left unused when its situation comes. */
  /* Шаг 3б, Рывок (Classic: 4 ур., 9 ярости, оглушение): первый ход воина в бою — бросок к цели (к заклинателю, если он есть: дальника
     иначе не достать), +9 ярости (+3/+6 от «Улучшенного рывка»), цель не босс — оглушена на ход; сам рывок, как в Classic, урона не наносит. Цель становится вплотную
     к воину (DISTANCE), её подход отменяется. Ход идёт до автоатаки, как в Classic: рывок мгновенный, замах — следом по той же цели. */
  const WARRIOR_CHARGE = { rage: 9, impRage: [3, 6] };
  function warriorCharge(st, h) {
    if (h.cls !== 'warrior' || h.charged || !h.skills || h.skills.indexOf('charge') === -1) return false;
    h.charged = true;
    const foes = alive(st.enemies); if (!foes.length) return false;
    const caster = foes.filter(function (e) { return WARRIOR_CLASSIC.casters.indexOf(e.ai) !== -1; }).sort(function (a, b) { return b.atk - a.atk; })[0];
    const tgt = caster || (h.role === 'tank' ? tankTarget(st, h) : focusEnemy(st));
    use(st, h, 'charge');
    h.rage = Math.min(h.maxRage || 100, (Number(h.rage) || 0) + WARRIOR_CHARGE.rage + (h.impCharge ? WARRIOR_CHARGE.impRage[h.impCharge - 1] : 0));
    tgt.near = h.id; tgt.approach = 0;
    addThreat(tgt, h, 1);
    if (!tgt.boss) { addEffect(tgt, { kind: 'stun', turns: 2, src: h.id, name: SKILLS.charge.name, icon: SKILLS.charge.icon }); emit(st, { t: 'debuff', tgt: tgt.id }); }
    return tgt;
  }
  /* Таланты воина на механиках, которые уже есть (владелец 2026-12-04, «всё что можно сделать уже делай»). Classic → ходы: длительность
     умножается и округляется случайно (3,6 хода = 3 хода и 60% шанс на четвёртый, адаптация), без ранга случайность не тратится. */
  const WARRIOR_TALENT_FX = Object.freeze({ impoverpower: 0.25, imphamstring: 0.05, boomingvoice: 0.10, impdemo: 0.08, impbattleshout: 0.05, impsunder: 1, impdisarm: 0.10, impshieldbash: 0.5, impBerserker: [5, 10] });
  function warriorTurn(st, h) {
    const foes = alive(st.enemies); if (!foes.length) return;
    /* Пока на враге оковы жреца (урон их снимает), воин не бьёт по площади — Удар грома, Вихрь (как игроки в Classic). */
    const shackled = shackleUp(st);
    const t = focusEnemy(st), multi = foes.length >= 2 && !shackled, mode = h.neutralTraining ? 'none' : h.spec, tank = mode === 'prot';
    const T = h.wt || {};
    const R = function (id) { return (h.wt && h.wt[id]) || protoRank(h, id); }, FX = WARRIOR_TALENT_FX;
    const dur = function (base, mul) { const x = base * mul, n = Math.floor(x + 1e-9); return n + (x - n > 1e-9 && st.rnd() < x - n ? 1 : 0); };
    const opX = function (extra) { return R('impoverpower') ? Object.assign({ critBonus: FX.impoverpower * R('impoverpower') }, extra) : extra; };
    const ham = function (e) { ui(e, 'slow', { amt: 0.2, turns: 3 }, 'hamstring'); if (R('imphamstring') && !e.boss && st.rnd() < FX.imphamstring * R('imphamstring')) ui(e, 'root', { turns: 2 }, 'hamstring'); };
    const demo = function (e) { ui(e, 'weak', Object.assign({ turns: dur(4, 1 + FX.boomingvoice * R('boomingvoice')) }, R('impdemo') ? { amt: 0.15 * (1 + FX.impdemo * R('impdemo')) } : {}), 'demoshout'); };
    const has = function (s) { return h.skills.indexOf(s) !== -1; };
    const sk = function (s) { return has(s) && !h.cd[s] && canPayRage(h, s) && (s !== 'revenge' || h.revengeReady > 0) && (s !== 'overpower' || h.overpowerReady > 0); };
    const spare = function (s, keep) { return sk(s) && h.rage >= rageCost(h, s) + (keep || 0); };
    const w = function (s, tgt, m, extra) { return damage(st, h, tgt, m, Object.assign({ weapon: true, skill: s }, extra || {})); };
    const on = function (e) { return alive(st.heroes).find(function (x) { return x.id === e.aggro; }); };
    const attackers = foes.filter(function (e) { return e.aggro === h.id; });
    const isTank = function (x) { return x && !x.pet && x.role === 'tank'; };
    const tankAlive = alive(st.heroes).some(function (x) { return x !== h && isTank(x); });
    const ui = function (target, kind, extra, skill) { addEffect(target, Object.assign({ kind: kind, src: h.id, name: SKILLS[skill].name, icon: SKILLS[skill].icon }, extra)); emit(st, { t: 'debuff', tgt: target.id }); };
    const tauntOne = function (e, skill) { e.effects = e.effects.filter(function (f) { return f.kind !== 'taunt'; }); e.effects.push({ kind: 'taunt', target: h.id, turns: 3, name: SKILLS[skill].name + ': ' + h.name, icon: SKILLS[skill].icon }); };
    const hasEffOn = function (e, kind, name) { return e.effects.some(function (f) { return f.kind === kind && (!name || f.name === name); }); };
    const sunderStacks = function (e) { const f = e.effects.find(function (x) { return x.kind === 'sunder'; }); return f ? f.stacks : 0; };
    /* Bloodrage does not take the turn (Classic: no global cooldown). */
    if (sk('bloodrage') && h.rage < 20 && pct(h) > 0.4) { use(st, h, 'bloodrage'); h.hp = Math.max(1, h.hp - Math.round(h.maxHp * 0.05)); h.rage = Math.min(h.maxRage || 100, h.rage + 20); emit(st, { t: 'buff', tgt: h.id }); }
    /* Ярость берсерка (Classic 32; владелец 2026-12-10 «сейчас, часть»): ярость от урона ×2 на 3 хода, когда воина бьют; ход не тратит
       (адаптация, как Кровавая ярость). «Улучшенная ярость берсерка» — сразу +5/10 ярости (Classic). Защита от страха — с шагом 5. */
    if (sk('berserkerrage') && attackers.length && h.rage < 60) { use(st, h, 'berserkerrage'); addEffect(h, { kind: 'berserkrage', turns: 3, src: h.id, name: SKILLS.berserkerrage.name, icon: SKILLS.berserkerrage.icon }); if (R('impberserker')) h.rage = Math.min(h.maxRage || 100, h.rage + FX.impBerserker[R('impberserker') - 1]); emit(st, { t: 'buff', tgt: h.id }); }
    /* Emergencies */
    if (tank && sk('wall') && pct(h) < 0.4) { use(st, h, 'wall'); mitig(h, 'wall', 0.5, 3 + (T.impwall || 0)); return; }
    if (sk('retaliation') && pct(h) < 0.5 && attackers.length >= 2) { use(st, h, 'retaliation'); addEffect(h, { kind: 'reflect', amt: 0.5, dtype: 'phys', meleeOnly: true, turns: 4, src: h.id, name: SKILLS.retaliation.name, icon: SKILLS.retaliation.icon }); emit(st, { t: 'buff', tgt: h.id }); return; }
    if (warriorShout(st, h)) return; /* после спасательных умений: крик держится 20 ходов */
    const scared = attackers.filter(function (e) { return !e.boss; });
    if (((pct(h) < (tank ? 0.25 : 0.5) && scared.length >= 2) || (!tank && scared.length >= 3)) && spare('intimshout')) { use(st, h, 'intimshout'); attackers.filter(function (e) { return !e.boss; }).forEach(function (e) { ui(e, 'stun', { turns: 2 }, 'intimshout'); }); return; }
    if (!tank && sk('overpower')) { use(st, h, 'overpower'); h.overpowerReady = 0; w('overpower', t, 1.2, opX({ noDodge: true })); return; }
    /* Enemies on allies: the tank takes them back; a damage warrior pulls one off a healer or a weak ally. */
    const loose = foes.filter(function (e) { const a = on(e); return a && a !== h && !isTank(a); });
    const rescue = loose.filter(function (e) { const a = on(e); return tank || a.role === 'heal' || pct(a) < 0.5 || !tankAlive; });
    if (sk('challshout') && rescue.length >= (tank ? 3 : 2) && (!tank || h.cd.taunt)) { use(st, h, 'challshout'); alive(st.enemies).forEach(function (e) { tauntOne(e, 'challshout'); }); log(st, h.name + ': «Вызывающий крик», все враги переключаются на него', 'skill'); return; }
    const save = rescue.sort(function (a, b) { return b.atk - a.atk; })[0];
    if (save && sk('taunt')) { use(st, h, 'taunt'); doTaunt(st, h, 'taunt', save); if (T.imptaunt) cdCut(h, 'taunt', T.imptaunt); /* Classic: −1 с за ранг */ return; }
    /* Перехват (Classic 30, владелец 2026-12-04 «делай А как в классике»): рывок к врагу, который бьёт лекаря, дальнего бойца или раненого
       союзника; оглушение на ход (Classic 3 с), небольшой урон; бьёт и тратит ход. Стойка берсерка не нужна (адаптация, как остальные умения). */
    const icT = loose.filter(function (e) { const a = on(e); return !e.boss && e.near !== h.id && !hasEffOn(e, 'stun') && (a.role === 'heal' || rangedHero(a) || pct(a) < 0.5); }).sort(function (a, b) { return b.atk - a.atk; })[0];
    if (icT && (!has('taunt') || h.cd.taunt) && spare('intercept', tank ? 0 : 5)) { use(st, h, 'intercept'); if (R('impintercept')) cdCut(h, 'intercept', 5 * R('impintercept')); /* Classic: −5 с за ранг */ w('intercept', icT, 0.3, { threatBonus: 1.5 }); if (icT.hp > 0) ui(icT, 'stun', { turns: 2 }, 'intercept'); log(st, h.name + ': «Перехват» — ' + icT.name + ' оглушён', 'skill'); return; }
    if (!tank && save && !hasEffOn(save, 'slow', SKILLS.hamstring.name) && h.cd.taunt && spare('hamstring')) { use(st, h, 'hamstring'); w('hamstring', save, 0.25); if (save.hp > 0) ham(save); return; }
    if (save && (!tank || on(save).role === 'heal') && spare('mockingblow')) { use(st, h, 'mockingblow'); w('mockingblow', save, 0.5, { threatBonus: 2 }); if (save.hp > 0) tauntOne(save, 'mockingblow'); return; }
    const stunE = foes.filter(function (e) { return !e.boss && !hasEffOn(e, 'stun'); }).sort(function (a, b) { return b.atk - a.atk; })[0];
    if (stunE && sk('concussion') && pct(h) < 0.6) { use(st, h, 'concussion'); ui(stunE, 'stun', { turns: 2 }, 'concussion'); return; }
    const armed = attackers.filter(function (e) { return !e.boss && e.type !== 'magic' && !hasEffOn(e, 'disarm'); }).sort(function (a, b) { return b.atk - a.atk; })[0];
    if (armed && pct(h) < (tank ? 0.5 : 0.6) && spare('disarm', tank ? 0 : 10)) { use(st, h, 'disarm'); ui(armed, 'disarm', { turns: dur(3, 1 + FX.impdisarm * R('impdisarm')) }, 'disarm'); return; }
    const caster = foes.filter(function (e) { return !e.boss && WARRIOR_CLASSIC.casters.indexOf(e.ai) !== -1 && !hasEffOn(e, 'silence') && !hasEffOn(e, 'stun'); }).sort(function (a, b) { return b.atk - a.atk; })[0];
    if (caster && spare('shieldbash', 10)) { use(st, h, 'shieldbash'); w('shieldbash', caster, 0.2, { threatBonus: 1.5 }); if (caster.hp > 0) ui(caster, 'silence', { turns: 2 + (R('impshieldbash') && st.rnd() < FX.impshieldbash * R('impshieldbash') ? 1 : 0) }, 'shieldbash'); return; }
    /* Зуботычина (Classic 38): прерывание, когда Удар щитом недоступен или его нет (Оружие, Неистовство). */
    if (caster && spare('pummel', tank ? 0 : 10)) { use(st, h, 'pummel'); w('pummel', caster, 0.1, { threatBonus: 1.5 }); if (caster.hp > 0) ui(caster, 'silence', { turns: 2 }, 'pummel'); return; }
    /* Безрассудство (Classic 50, раз за бой): все удары критические 3 хода, получаемый урон +20%. Боец — на боссе или против 3+ врагов при ХП от 60%;
       танк — только один (без отряда) против босса: в отряде лишний урон по танку опаснее. */
    const party = alive(st.heroes).some(function (x) { return x !== h && !x.pet && !x.dummy; });
    if (sk('recklessness') && pct(h) >= 0.6 && (tank ? !party && t.boss : t.boss || foes.length >= 3)) { use(st, h, 'recklessness'); addEffect(h, { kind: 'reckless', turns: 3, src: h.id, name: SKILLS.recklessness.name, icon: SKILLS.recklessness.icon }); emit(st, { t: 'buff', tgt: h.id }); return; }
    /* Вихрь (Classic 36): урон оружием до 4 врагам, цель первой. */
    const ww = function (first, threat) { use(st, h, 'whirlwind'); [first].concat(foes.filter(function (e) { return e !== first; })).slice(0, 4).forEach(function (e) { if (e.hp > 0) w('whirlwind', e, 1.0, threat ? { threatBonus: threat } : {}); }); };
    if (!tank && sk('execute') && pct(t) < 0.2) { use(st, h, 'execute'); w('execute', t, 3 * (1 + Math.max(0, h.lastRageSpent - 15) / 85)); return; }
    if (tank) {
      const tt = tankTarget(st, h);
      if (multi && h.lastMainRageSkill === 'thunder' && sk('shieldslam')) { use(st, h, 'shieldslam'); w('shieldslam', tt, 1.4, { threatBonus: 2 }); return; }
      if (sk('thunder') && multi) { use(st, h, 'thunder'); aoe(st, h, 0.55, { threatBonus: 1.5, skill: 'thunder' }); alive(st.enemies).forEach(function (e) { addEffect(e, { kind: 'slow', amt: 0.10, turns: 3, src: h.id, name: 'Удар грома', icon: '⚡' }); }); return; }
      if (sk('shieldslam')) { use(st, h, 'shieldslam'); w('shieldslam', tt, 1.4, { threatBonus: 2 }); return; }
      if (sk('revenge')) { use(st, h, 'revenge'); w('revenge', tt, PROT_CFG.revengeMultiplier, { threatBonus: 2 }); if (T.imprevenge && tt.hp > 0 && !tt.boss && st.rnd() < 0.15 * T.imprevenge) ui(tt, 'stun', { turns: 2 }, 'revenge'); return; }
      if (sk('shieldblock') && !hasEff(h, 'sblock') && attackers.length && h.rage >= RAGE_COST.shieldblock + (has('shieldslam') ? RAGE_COST.shieldslam : 0)) { use(st, h, 'shieldblock'); addEffect(h, { kind: 'sblock', charges: 1 + (T.impshieldblock || 0), turns: SHIELD_BLOCK.turns, src: h.id, name: 'Блок щитом', icon: '🛡️' }); emit(st, { t: 'buff', tgt: h.id }); return; }
      const nw = foes.filter(function (e) { return !hasEffOn(e, 'weak'); });
      if (nw.length >= 2 && spare('demoshout')) { use(st, h, 'demoshout'); nw.forEach(demo); return; }
      /* Владелец 2026-12-09 («танк, которым можно качаться», как в Classic): Кровопускание на цель танка; без союзников (угроза не нужна)
         Раскол брони не копится — ярость уходит в урон: Удар героя с 40 ярости. В отряде Раскол держит угрозу, как раньше. */
      const group = alive(st.heroes).some(function (x) { return x !== h && !x.pet && !x.dummy; });
      if (!tt.effects.some(function (f) { return f.bleed && f.name === 'Кровопускание'; }) && !bleedImmune(tt) && pct(tt) > 0.5 && spare('rend', group ? 15 : 0)) { use(st, h, 'rend'); const ir = protoRank(h, 'imprend'); addEffect(tt, { kind: 'dot', bleed: true, mult: 0.12 * (1 + (ir ? ARMS_PROTO.impRend[ir - 1] : 0)), turns: 6, src: h.id, name: 'Кровопускание', icon: '🩸' }); emit(st, { t: 'debuff', tgt: tt.id }); return; }
      if (!group && h.rage >= 40 && spare('heroicstrike')) { use(st, h, 'heroicstrike'); w('heroicstrike', tt, PROT_CFG.heroicMultiplier, { threatBonus: 1.5 }); return; }
      const tsT = tt.effects.find(function (x) { return x.kind === 'sunder'; });
      if ((!tsT || tsT.stacks < 3) && group && spare('sunder', 5)) { use(st, h, 'sunder'); if (tsT) { tsT.stacks += 1; tsT.turns = 8; } else tt.effects.push({ kind: 'sunder', amt: sunderArmor(h.level), stacks: 1, turns: 8, src: h.id, name: SKILLS.sunder.name, icon: SKILLS.sunder.icon }); addThreat(tt, h, h.atk * 1.2 * (h.threatMult || 1)); emit(st, { t: 'debuff', tgt: tt.id }); return; }
      /* Лишняя ярость (Classic: Удар героя «в очередь» при полной ярости): одному с 60 ярости, в отряде с 80 — Удар героя после главных умений угрозы (Мощный удар щитом, Удар грома, Реванш, в отряде — Раскол брони до 3)
         (в отряде ярость приходит от ударов врагов быстрее, она нужна Раскол брони и Удару грома для угрозы). */
      if (h.rage >= (alive(st.heroes).some(function (x) { return x !== h && !x.pet && !x.dummy; }) ? 80 : 60) && spare('heroicstrike')) { use(st, h, 'heroicstrike'); w('heroicstrike', tt, PROT_CFG.heroicMultiplier, { threatBonus: 1.5 }); return; }
      if (multi && foes.length >= 3 && spare('whirlwind', group ? 10 : 0)) { ww(tt, 1.5); return; }
      if (multi && spare('cleave')) { use(st, h, 'cleave'); w('cleave', tt, 0.8, { threatBonus: 1.5 }); const o = alive(st.enemies).find(function (e) { return e !== tt; }); if (o) w('cleave', o, 0.8, { threatBonus: 1.5 }); return; }
      if (!multi && h.rage >= 50 && spare('slam')) { use(st, h, 'slam'); w('slam', tt, 1.0, { threatBonus: 1.2 }); return; }
      if (pct(t) < 0.2 && h.rage >= 30 && spare('execute')) { use(st, h, 'execute'); w('execute', t, 3 * (1 + Math.max(0, h.lastRageSpent - 15) / 85)); return; }
      if (sk('overpower')) { use(st, h, 'overpower'); h.overpowerReady = 0; w('overpower', tt, 1.2, opX({ noDodge: true, threatBonus: 1.2 })); return; }
      if (h.rage >= 35 && spare('heroicstrike')) { use(st, h, 'heroicstrike'); w('heroicstrike', tt, PROT_CFG.heroicMultiplier, { threatBonus: 1.5 }); return; }
    } else {
      if (sk('deathwish') && h.rage >= RAGE_COST.deathwish + (has('bloodthirst') ? RAGE_COST.bloodthirst : 0) && !hasEff(h, 'deathwish') && pct(h) >= 0.4) { use(st, h, 'deathwish'); addEffect(h, { kind: 'deathwish', turns: 3, src: h.id, name: 'Жажда смерти', icon: '🔥' }); emit(st, { t: 'buff', tgt: h.id }); return; }
      if ((h.integratedArms || h.proto === 'arms') && has('sweeping') && multi && !h.sweepCharges && !h.cd.sweeping && h.rage >= ARMS_PROTO.sweeping.rage) { const S = ARMS_PROTO.sweeping; h.rage -= S.rage; h.lastRageSpent = S.rage; h.totalRageSpent = (h.totalRageSpent || 0) + S.rage; h.cd.sweeping = S.cd; h.sweepCharges = S.charges; h.sweepTurns = S.turns; spendGcd(h); emit(st, { t: 'skill', src: h.id, skill: 'sweeping', name: 'Размашистые удары', icon: '🌀' }); return; }
      const nwd = foes.filter(function (e) { return !hasEffOn(e, 'weak'); });
      if (nwd.length >= 2 && attackers.length >= 2 && pct(h) < 0.8 && spare('demoshout')) { use(st, h, 'demoshout'); nwd.forEach(demo); return; }
      if (multi && foes.length >= 3 && sk('whirlwind')) { ww(t, 0); return; } /* Classic: против толпы Вихрь — главный удар берсерка, раньше Удара грома */
      if (multi && sk('thunder') && foes.length >= 3) { use(st, h, 'thunder'); aoe(st, h, 0.55, { skill: 'thunder', threatBonus: 1 }); alive(st.enemies).forEach(function (e) { addEffect(e, { kind: 'slow', amt: 0.10, turns: 3, src: h.id, name: 'Удар грома', icon: '⚡' }); }); return; }
      if (sk('mortal')) { use(st, h, 'mortal'); w('mortal', t, 1.8); if (t.hp > 0) addEffect(t, { kind: 'healred', amt: 0.25, stacks: 1, turns: 3, src: h.id, name: 'Смертельный удар', icon: '💀' }); return; }
      if (sk('bloodthirst')) { use(st, h, 'bloodthirst'); w('bloodthirst', t, 1.6); addEffect(h, { kind: 'btheal', charges: 3, turns: 4, src: h.id, name: 'Кровожадность', icon: '🩸' }); return; }
      if (multi && sk('whirlwind')) { ww(t, 0); return; }
      if (sk('piercinghowl') && foes.filter(function (e) { return !e.boss && !hasEffOn(e, 'slow', 'Пронзительный вой'); }).length >= 2) { use(st, h, 'piercinghowl'); foes.forEach(function (e) { addEffect(e, { kind: 'slow', amt: 0.20, turns: 3, src: h.id, name: 'Пронзительный вой', icon: '📣' }); }); emit(st, { t: 'debuff', tgt: t.id }); return; }
      if (sk('thunder') && multi) { use(st, h, 'thunder'); aoe(st, h, 0.55, { skill: 'thunder', threatBonus: 1 }); alive(st.enemies).forEach(function (e) { addEffect(e, { kind: 'slow', amt: 0.10, turns: 3, src: h.id, name: 'Удар грома', icon: '⚡' }); }); return; }
      if (sk('revenge')) { use(st, h, 'revenge'); w('revenge', t, PROT_CFG.revengeMultiplier); return; }
      if (!h.neutralTraining && h.rage >= 50 && spare('heroicstrike')) { use(st, h, 'heroicstrike'); w('heroicstrike', t, PROT_CFG.heroicMultiplier); return; } /* Classic: rage dump (шаг 3б: Смертельный удар и Кровожадность теперь с 40 — у спека сброс ярости не ждёт их; учебный набор без изменений) */
    }
    const notWeak = foes.filter(function (e) { return !hasEffOn(e, 'weak'); });
    if (notWeak.length >= 2 && (attackers.length || tank || foes.some(function (e) { const a = on(e); return a && !isTank(a); })) && spare('demoshout', tank ? 0 : 15)) { use(st, h, 'demoshout'); notWeak.forEach(demo); return; }
    if (multi && spare('cleave', 10)) { use(st, h, 'cleave'); w('cleave', t, 0.8, { threatBonus: tank ? 1.5 : 1 }); const o = alive(st.enemies).find(function (e) { return e !== t; }); if (o) w('cleave', o, 0.8, { threatBonus: tank ? 1.5 : 1 }); return; }
    const rendOn = t.effects.some(function (f) { return f.bleed && f.name === 'Кровопускание'; });
    if (!rendOn && !bleedImmune(t) && pct(t) > 0.5 && spare('rend', tank ? 10 : 0)) { use(st, h, 'rend'); const ir = protoRank(h, 'imprend'); addEffect(t, { kind: 'dot', bleed: true, mult: 0.12 * (1 + (ir ? ARMS_PROTO.impRend[ir - 1] : 0)), turns: 6, src: h.id, name: 'Кровопускание', icon: '🩸' }); emit(st, { t: 'debuff', tgt: t.id }); return; }
    const sT = tank ? tankTarget(st, h) : t;
    if (sunderStacks(sT) < (tank ? 5 : 3) && (tank ? alive(st.heroes).some(function (x) { return x !== h && !x.pet && !x.dummy; }) : pct(sT) > 0.6) && spare('sunder', tank ? 0 : 25)) {
      use(st, h, 'sunder'); const f = sT.effects.find(function (x) { return x.kind === 'sunder'; });
      if (f) { f.stacks = Math.min(5, f.stacks + 1); f.turns = 8; } else sT.effects.push({ kind: 'sunder', amt: sunderArmor(h.level), stacks: 1, turns: 8, src: h.id, name: SKILLS.sunder.name, icon: SKILLS.sunder.icon });
      addThreat(sT, h, h.atk * 1.2 * (h.threatMult || 1)); emit(st, { t: 'debuff', tgt: sT.id }); return;
    }
    if (!hasEffOn(t, 'slow', SKILLS.hamstring.name) && pct(t) > 0.3 && spare('hamstring', 15)) { use(st, h, 'hamstring'); w('hamstring', t, 0.25); if (t.hp > 0) ham(t); return; }
    if (spare('slam', tank ? 10 : 0)) { use(st, h, 'slam'); w('slam', t, 1.0); return; }
    const otherRage = h.skills.some(function (x) { return x !== 'heroicstrike' && RAGE_COST[x] > 0; }); /* запас ярости — только под другие умения на ярости (у воина 1–3 ур. их нет) */
    if (spare('heroicstrike', otherRage ? (tank ? 10 : 15) : 0)) { use(st, h, 'heroicstrike'); w('heroicstrike', tank ? tankTarget(st, h) : t, PROT_CFG.heroicMultiplier, { threatBonus: tank ? 1.5 : 1 }); return; }
  }
  function armsProtoAct(st, h, t, foes, multi, sk) {
    if (sk('execute') && pct(t) < 0.2) { if (!use(st, h, 'execute')) return; damage(st, h, t, 3 * (1 + Math.max(0, h.lastRageSpent - 15) / 85), { weapon: true, skill: 'execute' }); return; }
    const S = ARMS_PROTO.sweeping;
    if (h.skills.indexOf('sweeping') !== -1 && multi && !h.sweepCharges && !h.cd.sweeping && h.rage >= S.rage) {
      h.rage -= S.rage; h.lastRageSpent = S.rage; h.totalRageSpent = (h.totalRageSpent || 0) + S.rage; h.cd.sweeping = S.cd; h.sweepCharges = S.charges; h.sweepTurns = S.turns; spendGcd(h);
      emit(st, { t: 'skill', src: h.id, skill: 'sweeping', name: 'Размашистые удары', icon: '🌀' }); return;
    }
    if (sk('mortal')) { if (!use(st, h, 'mortal')) return; damage(st, h, t, 1.8, { weapon: true, skill: 'mortal' }); if (t.hp > 0) addEffect(t, { kind: 'healred', amt: 0.25, stacks: 1, turns: 3, src: h.id, name: 'Смертельный удар', icon: '💀' }); return; }
    if (sk('cleave') && multi && h.rage >= protoRageNeed(h, 'cleave') + 10) { if (!use(st, h, 'cleave')) return; damage(st, h, t, 0.8, { weapon: true, skill: 'cleave' }); const o = alive(st.enemies).find(function (e) { return e !== t; }); if (o) damage(st, h, o, 0.8, { weapon: true, skill: 'cleave' }); return; }
    if (sk('thunder') && multi) { if (!use(st, h, 'thunder')) return; aoe(st, h, 0.55, { skill: 'thunder' }); alive(st.enemies).forEach(function (e) { addEffect(e, { kind: 'slow', amt: 0.10, turns: 3, src: h.id, name: 'Удар грома', icon: '⚡' }); }); return; }
    const rendOn = t.effects.some(function (f) { return f.bleed && f.name === 'Кровопускание'; });
    if (sk('rend') && !rendOn && !bleedImmune(t) && pct(t) > 0.3) { if (!use(st, h, 'rend')) return; const ir = protoRank(h, 'imprend'); addEffect(t, { kind: 'dot', bleed: true, mult: 0.12 * (1 + (ir ? ARMS_PROTO.impRend[ir - 1] : 0)), turns: 6, src: h.id, name: 'Кровопускание', icon: '🩸' }); emit(st, { t: 'debuff', tgt: t.id }); return; }
    if (sk('slam') && h.rage >= protoRageNeed(h, 'slam') + 30) { if (!use(st, h, 'slam')) return; damage(st, h, t, 1.0, { weapon: true, skill: 'slam' }); return; }
    if (sk('heroicstrike') && h.rage >= protoRageNeed(h, 'heroicstrike') + 15) { if (!use(st, h, 'heroicstrike')) return; damage(st, h, t, PROT_CFG.heroicMultiplier, { weapon: true, skill: 'heroicstrike' }); return; }
  }
  function armsMigrateSave(raw) {
    const d = { schema: ARMS_PROTO.schema, main: { level: 15, talents: {} }, comp: { level: 15 }, enc: 'daily_wf_coast', seeds: 50, exp: { acc: false, scale: 'B', tier: 2 } };
    if (!raw || typeof raw !== 'object' || raw.schema !== ARMS_PROTO.schema) return { state: d, reset: !!raw };
    const lv = function (x) { x = Math.floor(Number(x)); return x >= 1 && x <= XPC.cap ? x : 15; };
    const s = { schema: ARMS_PROTO.schema, main: { level: lv(raw.main && raw.main.level), talents: {} }, comp: { level: lv(raw.comp && raw.comp.level) },
      enc: ENCOUNTERS[raw.enc] ? raw.enc : d.enc, seeds: Math.max(1, Math.min(500, Math.floor(Number(raw.seeds)) || 50)),
      exp: { acc: !!(raw.exp && raw.exp.acc), scale: raw.exp && raw.exp.scale === 'A' ? 'A' : 'B', tier: Math.max(0, Math.min(5, Math.floor(Number(raw.exp && raw.exp.tier)) || 0)) } };
    const t = raw.main && raw.main.talents;
    const shapeOk = t == null || (typeof t === 'object' && !Array.isArray(t));
    const alloc = shapeOk && t != null ? t : {};
    const v = armsValidate(alloc, s.main.level);
    if (!shapeOk) { v.ok = false; v.errors.push('Некорректный формат талантов в сохранении'); }
    if (v.ok) Object.keys(alloc).forEach(function (k) { if (alloc[k] > 0) s.main.talents[k] = alloc[k]; });
    return { state: s, reset: !v.ok, errors: v.ok ? [] : v.errors };
  }
  function armsLoad(storage) { let raw = null; try { raw = JSON.parse(storage.getItem(ARMS_PROTO.saveKey)); } catch (e) { raw = null; } return armsMigrateSave(raw); }
  function armsSave(storage, s) {
    const clean = armsMigrateSave(s).state;
    storage.setItem(ARMS_PROTO.saveKey, JSON.stringify(clean));
    return clean;
  }
