  /* CLASS-01 (owner 2026-11-28: «как в классике»): the warrior learns the Classic trainer abilities by own level, the same for every
     specialization and before 15 (nothing is lost at 15). Stances are the spec's state (adaptation): abilities of another stance are used
     without switching. Shield abilities (Shield Bash, Shield Block, Shield Wall) need a shield, so only Protection has them.
     Levels checked against warcraft.wiki.gg «Warrior abilities (Classic)» (2026-11-28). Charge (step 3b, owner 2026-12-03) is the warrior's first turn (WARRIOR_CHARGE below); Intercept (30, owner 2026-12-04: «делай А как в классике») is an in-combat charge to an enemy on a healer or ranged ally. */
  const WARRIOR_TRAINER = [["heroicstrike", 1], ["rend", 4], ["charge", 4], ["thunder", 6], ["hamstring", 8], ["bloodrage", 10], ["taunt", 10], ["sunder", 10], ["overpower", 12], ["demoshout", 14], ["revenge", 14], ["mockingblow", 16], ["disarm", 18], ["cleave", 20], ["retaliation", 20], ["intimshout", 22], ["execute", 24], ["challshout", 26], ["slam", 30], ["intercept", 30], ["berserkerrage", 32], ["whirlwind", 36], ["pummel", 38], ["recklessness", 50]];
  const WARRIOR_CLASSIC = { parry: 0.05, parryLevel: 6, casters: ['mystic', 'hexer', 'summoner', 'smite'], recklessTaken: 1.2 }; /* Shield Bash interrupts spellcasters */
  const WARRIOR_PERMANENT = [
    { id: 'battleshout', kind: 'bshout', name: 'Боевой крик', icon: '📯', level: 1, desc: 'Сила атаки ближнего боя отряда +15…193 (ранг) на 2 мин; воин кричит в начале боя без ярости' },
    { id: 'parry', kind: 'passive', name: 'Парирование', icon: '🤺', level: 6, desc: '5% шанс парировать удар ближнего боя; парирование открывает Реванш и ускоряет следующий удар' }];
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
  /* Раскол брони Classic: броня цели −N за слой, N — ранг воина его уровня (CLASSIC_RESOURCE_RANKS: 90…450 с 10…58 ур.). */
  function sunderArmor(level) { return CLASSIC.rankAmount(resourceRank('sunder', level || 1).armor, level || 1); }
  function sunderOf(t) { const f = t.effects && t.effects.find(function (x) { return x.kind === 'sunder'; }); return f ? f.amt * f.stacks : 0; }
  /* Броня цели после Раскола и Жажды смерти (−20% брони носителя, Э4б) — для снижения урона Classic (damage(), прогноз ИИ). */
  function faerieFireOf(t) { return (t.effects || []).reduce(function (a, f) { return f.kind === 'faeriefire' ? Math.max(a, f.amt) : a; }, 0); } /* Волшебный огонь друида (223): складывается с Расколом брони, не сам с собой */
  function armorAfterSunder(t) { const dw = t.effects && t.effects.some(function (f) { return f.kind === 'deathwish'; }); return Math.max(0, (t.armorValue || 0) * (dw ? DEATHWISH.armor : 1) * armorPctOf(t) + armorFlatOf(t) - Math.max(sunderOf(t), exposeOf(t)) - warlockArmorCut(t) - faerieFireOf(t) - itemArmorCut(t)); } /* armorPctOf, armorFlatOf — Пронзённая броня, Раскол брони и Морозный доспех врагов Classic (165) */ /* и Проклятие безрассудства (229) */
  /* Э4б: длительность ранга умения воина в секундах Classic (поле secs ранга, клиент 1.15.9: SpellMisc/SpellDuration). */
  /* Э4б ч. 2: щит воина (Classic). Без щита нет ни блока, ни умений щита (Удар щитом, Блок щитом, Мощный удар щитом — «Requires Shields»). */
  /* Бой в одиночку: Блок щитом снимает с одного удара только значение блока щита (в Classic на 20 ур. около 9), поэтому он не должен отбирать
     ярость у ударов — жмётся, когда после него остаётся spare ярости (самое дорогое умение 20). */
  const WARRIOR_SOLO_BLOCK = Object.freeze({ spare: 20 });
  const WARRIOR_IMP_CLEAVE = 0.4; /* Улучшенный рассекающий удар: бонус Рассекающего +40/80/120% (12329/12950/20496) */
  const SHIELD_SKILLS = Object.freeze(['shieldbash', 'shieldblock', 'shieldslam']);
  const SHIELD_BASH_LEVEL = 12; /* тренер Classic: Удар щитом знает любой воин, нужен щит */
  function hasShield(h) { return !!(h && h.classic && h.classic.shield); }
  function blockValue(h) { return hasShield(h) ? h.classic.blockValue || 0 : 0; }
  /* Последний рубеж (12975 → 12976, Э4б): максимум и текущее здоровье +30% на 20 с; когда спадает, здоровье теряет столько же, но не ниже 1,
     у погибшего — ничего (cmangos-classic Aura::HandleAuraModIncreaseHealth). Перезарядка 10 мин: раз за бой, в подземелье — раз за заход. */
  const WARRIOR_LAST_STAND = Object.freeze({ hp: 0.3, below: 0.4 });
  function lastStandOn(h, sec) {
    const gain = Math.round(h.maxHp * WARRIOR_LAST_STAND.hp); h.maxHp += gain; h.hp += gain; h.lastStandUsed = true;
    addEffect(h, { kind: 'laststand', amt: gain, sec: sec, src: h.id, name: SKILLS.laststand.name, icon: SKILLS.laststand.icon });
  }
  function lastStandOff(u, f) { u.maxHp -= f.amt; if (u.hp > 0) u.hp = Math.min(u.maxHp, u.hp > f.amt ? u.hp - f.amt : 1); }
  function rankSecs(skill, level) { const r = resourceRank(skill, level || 1); return r && r.secs ? r.secs : 0; }
  /* Э4б, Деморализующий крик (1160…11556): сила атаки ближнего боя врага −X (ранг, Улучшенный деморализующий +8% за ранг); урон существа
     от силы атаки — min(X, сила атаки шаблона) / 14 за секунду атаки (Creature::UpdateDamagePhysical, сила атаки не ниже 0), то есть
     −min(X, AP) / 14 в секунду. Доля урона, которая остаётся: 1 − снижение / урон за ход (особые удары — в той же доле). */
  function demoShare(e) {
    const f = e.effects.find(function (x) { return x.kind === 'demo'; }), cov = function (x) { return x.cover === undefined ? 1 : x.cover; };
    const taint = e.effects.reduce(function (a, x) { return a + (x.kind === 'taint' ? x.ap * x.stacks * cov(x) : x.kind === 'scorpid' ? x.ap * cov(x) : 0); }, 0); /* Порченая кровь охотника Скверны (Э7 К2); Жало скорпида (228) */
    if ((!f && !taint) || !(e.atk > 0)) return 1;
    const ap = Math.min(e.meleeAP || 0, (f ? Math.min(f.ap, e.meleeAP || 0) * cov(f) : 0) + taint);
    return Math.max(0, 1 - ap * atkSecs(e) / 14 / e.atk);
  }
  /* Сильнейший крик одного вида на носителе (Classic: та же аура заменяется более сильной, слабая не ложится). */
  function shoutOn(u, kind, eff) {
    const cur = u.effects.find(function (f) { return f.kind === kind; });
    if (cur && cur.ap > eff.ap) return false;
    u.effects = u.effects.filter(function (f) { return f !== cur; });
    addEffect(u, eff); return true;
  }
  /* Боевой крик (6673…11551; владелец 2026-12-14, spec §6 п. 5): в начале боя каждый воин отряда (и спутник) кричит, ярость не тратит;
     на отряде остаётся сильнейший — сила атаки ранга × (1 + 5% за ранг Улучшенного боевого крика), 2 мин (+10% за ранг Зычного голоса).
     Сила атаки идёт только в ближний бой (meleeAP, 120); у питомцев и манекенов её нет. */
  function battleShoutAp(h) { const r = resourceRank('battleshout', h.level); return Math.floor(CLASSIC.rankAmount(r.ap, h.level) * (1 + WARRIOR_TALENT_FX.impbattleshout * ((h.wt && h.wt.impbattleshout) || 0))); }
  function warriorShoutStart(st) {
    const ws = st.heroes.filter(function (h) { return h.cls === 'warrior' && !h.pet && !h.dummy && h.hp > 0; });
    if (!ws.length) return;
    const best = ws.reduce(function (a, h) { return battleShoutAp(h) > battleShoutAp(a) ? h : a; }), ap = battleShoutAp(best), b = WARRIOR_PERMANENT[0];
    const secs = rankSecs('battleshout', best.level) * (1 + WARRIOR_TALENT_FX.boomingvoice * ((best.wt && best.wt.boomingvoice) || 0));
    st.heroes.forEach(function (x) { if (x.pet || x.dummy) return; shoutOn(x, 'bshout', { kind: 'bshout', ap: ap, sec: secs, src: best.id, name: b.name, icon: b.icon, desc: '+' + ap + ' к силе атаки ближнего боя' }); });
    log(st, best.name + ': «' + b.name + '» — отряду +' + ap + ' к силе атаки', 'skill');
  }
  /* Возмездие (20230): 15 с каждый удар ближнего боя по воину получает ответный удар оружием (со скоростью оружия), не больше 30.
     Ответов столько, сколько ударов врага (скорость атаки существа, Э4б). */
  function retaliate(st, h, e, opt) {
    const f = h.effects.find(function (x) { return x.kind === 'retaliation'; });
    if (!f || !h.classic) return;
    const n = Math.min(f.charges, opt && opt.blow ? 1 : Math.max(1, Math.round(atkSwings(e)))); /* blow — один удар врага Classic (165) */
    for (let i = 0; i < n && e.hp > 0 && h.hp > 0; i++) { f.charges--; damage(st, h, e, 1, { weapon: true, real: true, fx: f.name }); } /* ответ — удар умения: может промахнуться, ярости не даёт */
    if (f.charges <= 0) h.effects = h.effects.filter(function (x) { return x !== f; });
  }
  /* Кровожадность (23881…23894): следующие 5 удачных ударов ближнего боя лечат воина на число ранга (10/13/17/20), 8 с. Белые удары хода —
     несколько ударов (по скорости оружия, вторая рука — свои), каждый тратит заряд. */
  function bloodthirstHeal(st, h, opt) {
    const f = h.effects.find(function (x) { return x.kind === 'btheal'; });
    if (!f) return;
    const c = h.classic, secs = opt.secs !== undefined ? opt.secs : CLASSIC.TURN_SECONDS;
    const swings = opt.auto && c ? secs / ((c.main && c.main.speed) || CLASSIC.UNARMED.speed) + (c.off ? secs / c.off.speed : 0) : 1;
    const n = Math.min(f.charges, Math.max(1, Math.round(swings)));
    f.charges -= n; heal(st, h, h, f.amt * n, { noCrit: true });
    if (f.charges <= 0) h.effects = h.effects.filter(function (x) { return x !== f; });
  }
  function warriorClassicSetup(st) {
    const ws = st.heroes.filter(function (h) { return h.cls === 'warrior' && !h.pet && !h.dummy; });
    ws.forEach(function (h) {
      if (h.level >= WARRIOR_CLASSIC.parryLevel) h.parryBase = (h.parryBase || 0) + WARRIOR_CLASSIC.parry;
      if (h.prep && h.prep.style === 'shield' && hasShield(h) && h.level >= SHIELD_BASH_LEVEL && h.skills.indexOf('shieldbash') === -1) h.skills.push('shieldbash');
      const s = warriorStance(h.neutralTraining ? null : h.spec, h.level);
      h.stanceDealt = s.dealt || 1; h.stanceTaken = s.taken || 1; if (s.threat) h.threatMult = (h.threatMult || 1) * s.threat; if (s.crit) h.crit = (h.crit || 0) + s.crit;
      h.effects.push({ kind: 'stance', turns: 999, src: h.id, name: s.name, icon: s.icon, permanent: true, desc: s.desc });
    });
    warriorShoutStart(st);
  }
  /* One priority list for every warrior (main from level 1, companions, all specs): the spec decides tank or damage priorities
     and adds its talent abilities; no ability of the kit is left unused when its situation comes. */
  /* Шаг 3б, Рывок (Classic: 4 ур., 9 ярости, оглушение): первый ход воина в бою — бросок к цели (к заклинателю, если он есть: дальника
     иначе не достать), +9 ярости (+3/+6 от «Улучшенного рывка»), цель не босс — оглушена на ход; сам рывок, как в Classic, урона не наносит. Цель становится вплотную
     к воину (DISTANCE), её подход отменяется. Ход идёт до автоатаки, как в Classic: рывок мгновенный, замах — следом по той же цели.
     Ярость — ранга Рывка уровня воина (Э4: 9/12/15 с 4/26/46 ур.). */
  const WARRIOR_CHARGE = { impRage: [3, 6] };
  function warriorCharge(st, h) {
    if (h.cls !== 'warrior' || h.charged || !h.skills || h.skills.indexOf('charge') === -1) return false;
    h.charged = true;
    const foes = alive(st.enemies); if (!foes.length) return false;
    const caster = foes.filter(function (e) { return enemyCaster(e); }).sort(function (a, b) { return b.atk - a.atk; })[0];
    const tgt = caster || (h.role === 'tank' ? tankTarget(st, h) : focusEnemy(st));
    use(st, h, 'charge');
    h.rage = Math.min(h.maxRage || 100, (Number(h.rage) || 0) + CLASSIC.rankAmount(resourceRank('charge', h.level).gain, h.level) + (h.impCharge ? WARRIOR_CHARGE.impRage[h.impCharge - 1] : 0));
    tgt.near = h.id; tgt.approach = 0;
    addThreat(tgt, h, 1);
    warriorStun(st, h, tgt, 'charge', rankSecs('charge', h.level), 'trigger'); /* Оглушение Рывка 7922 — 1 с */
    return tgt;
  }
  /* Оглушение воина (Э4б): секунды Classic с убыванием по группе (120 stunSecs); невосприимчивого (205 stunImmune) не берёт (addEffect), счёт убывания не идёт. */
  function warriorStun(st, h, e, skill, secs, group, extra) {
    if (e.hp <= 0) return;
    const s = stunImmune(e) ? secs : stunSecs(e, secs, group);
    if (!(s > 0)) { (e.immuneQ || (e.immuneQ = [])).push(SKILLS[skill].name); return; }
    addEffect(e, Object.assign({ kind: 'stun', sec: s, src: h.id, name: SKILLS[skill].name, icon: SKILLS[skill].icon }, extra || {})); emit(st, { t: 'debuff', tgt: e.id });
  }
  /* Таланты воина на механиках, которые уже есть (владелец 2026-12-04, «всё что можно сделать уже делай»). Classic → ходы: длительность
     умножается и округляется случайно (3,6 хода = 3 хода и 60% шанс на четвёртый, адаптация), без ранга случайность не тратится. */
  /* Э4б, числа Classic: Кровавая ярость (2687/29131; Улучшенная 12301/12818), Улучшенная глухая оборона (12312/12803), Возмездие (20230),
     оглушение Улучшенного реванша (12798 — 3 с), Смертельный удар (12294: аура 118, −50% лечения). */
  const WARRIOR_BLOODRAGE = Object.freeze({ cost: 0.2, now: 10, perSec: 1, imp: [2, 5] });
  const WARRIOR_WALL_IMP = Object.freeze([3, 5]);
  const WARRIOR_RETALIATION = Object.freeze({ charges: 30 });
  const WARRIOR_REVENGE_STUN = 3, WARRIOR_MORTAL_HEALRED = 0.5;
  const WARRIOR_HOWL = Object.freeze({ pct: 50, secs: 6 }); /* Пронзительный вой 12323 */
  const WARRIOR_HAMSTRING = Object.freeze({ pct: [[8, 40], [32, 45], [54, 50]], secs: 15, margin: 25 }); /* margin — за сколько процентов здоровья до бегства врага его подрезают */
  const WARRIOR_TALENT_FX = Object.freeze({ impoverpower: 0.25, imphamstring: 0.05, boomingvoice: 0.10, impdemo: 0.08, impbattleshout: 0.05, impsunder: 1, impBerserker: [5, 10] });
  function warriorTurn(st, h) {
    const foes = alive(st.enemies); if (!foes.length) return;
    /* Пока на враге оковы жреца (урон их снимает), воин не бьёт по площади — Удар грома, Вихрь (как игроки в Classic). */
    const shackled = shackleUp(st);
    const t = focusEnemy(st), multi = foes.length >= 2 && !shackled, mode = h.neutralTraining ? 'none' : h.spec, tank = mode === 'prot';
    const T = h.wt || {};
    const R = function (id) { return (h.wt && h.wt[id]) || protoRank(h, id); }, FX = WARRIOR_TALENT_FX;
    const secs = function (s) { return rankSecs(s, h.level); };
    const opX = function (extra) { return R('impoverpower') ? Object.assign({ critBonus: FX.impoverpower * R('impoverpower') }, extra) : extra; };
    /* Сухожилия (1715…): в Classic замедляют только бег — у нас без замедления атак (владелец 2026-12-14, вариант «в», Х20); Улучшенные сухожилия —
       5% за ранг обездвижить на 5 с (12289…12668). */
    /* Подрезать сухожилия (1715, 7372, 7373): бег −40/45/50% на 15 с; враг, который на исходе здоровья убегает за подмогой, до своих не добегает (165). */
    const ham = function (e) { const p = rankAt(WARRIOR_HAMSTRING.pct, h.level); if (!e.boss) ui(e, 'slow', { amt: 0, move: true, slowPct: p, sec: WARRIOR_HAMSTRING.secs, desc: 'Бег медленнее на ' + p + '%' }, 'hamstring'); if (R('imphamstring') && !e.boss && st.rnd() < FX.imphamstring * R('imphamstring')) ui(e, 'root', { sec: 5 }, 'hamstring'); };
    const demoAp = Math.floor(CLASSIC.rankAmount((resourceRank('demoshout', h.level) || resourceRank('demoshout', 14)).ap, h.level) * (1 + FX.impdemo * R('impdemo')));
    const demo = function (e) { if (skillLands(st, h, e, 'magic', 'demoshout') && shoutOn(e, 'demo', { kind: 'demo', ap: demoAp, sec: secs('demoshout') * (1 + FX.boomingvoice * R('boomingvoice')), src: h.id, name: SKILLS.demoshout.name, icon: SKILLS.demoshout.icon, desc: '−' + demoAp + ' к силе атаки ближнего боя' })) emit(st, { t: 'debuff', tgt: e.id }); };
    const demoOff = function (e) { const f = e.effects.find(function (x) { return x.kind === 'demo'; }); return !f || f.ap < demoAp; };
    const has = function (s) { return h.skills.indexOf(s) !== -1 && (SHIELD_SKILLS.indexOf(s) === -1 || hasShield(h)) && weaponReady(h, s); };
    const sk = function (s) { return has(s) && !h.cd[s] && !castElse(h, s) && canPayRage(h, s) && (s !== 'revenge' || h.revengeReady > 0) && (s !== 'overpower' || h.overpowerReady > 0); };
    /* Боец с 40: ярость на Смертельный удар или Кровожадность держится всегда — Мощный удар и сбросы ярости берут только лишнее (как играют
       в Classic); прерывания, рывок, спасение союзника и дешёвое Кровопускание запас не ждут. */
    const main = tank ? null : has('mortal') ? 'mortal' : has('bloodthirst') ? 'bloodthirst' : null, needRage = function (s) { return (h.wt ? talentRageNeed(h, s) : RAGE_COST[s]) || 0; }, mainRage = main ? needRage(main) : 0;
    /* Сильное умение, готовое сейчас или через 2 с, — ярость копится на него (ярость приходит понемногу, и дешёвые удары съели бы её
       раньше): танку — Мощный удар щитом, бойцу против двоих и больше — Размашистые удары, затем Вихрь. */
    const soon = function (s) { return has(s) && !(h.cd[s] > 2 / TURN_SEC); }, sweeper = (h.integratedArms || h.proto === 'arms') && !h.sweepCharges;
    const big = tank ? (soon('shieldslam') ? 'shieldslam' : null) : !multi ? null : sweeper && soon('sweeping') ? 'sweeping' : soon('whirlwind') ? 'whirlwind' : null;
    const bigRage = !big ? 0 : big === 'sweeping' ? ARMS_PROTO.sweeping.rage : needRage(big);
    const urgent = ['shieldbash', 'pummel', 'intercept', 'mockingblow', 'intimshout', 'piercinghowl', 'rend'];
    const spare = function (s, keep) { return sk(s) && h.rage >= rageCost(h, s) + Math.max(keep || 0, s === main || s === big || urgent.indexOf(s) !== -1 ? 0 : Math.max(mainRage, bigRage)); };
    let hitOk = false; /* попал ли последний удар умения: промах не вешает его дебаф */
    const w = function (s, tgt, m, extra) { const n0 = st.events.length, r = damage(st, h, tgt, m, Object.assign({ weapon: true, skill: s }, extra || {})); hitOk = hitLanded(st, h, tgt, n0); return r; };
    /* Э4: урон умений — число ранга Classic (rankHit, 120), множитель 1; Казнь — ярость сверх цены идёт в урон ранга. */
    const exec = function (tgt) { w('execute', tgt, 1, { extraRage: Math.max(0, (h.lastRageSpent || 0) - (h.wt ? talentRageNeed(h, 'execute') : RAGE_COST.execute)) }); };
    /* Кровопускание: урон ранга за его секунды (9…21 с), тик в ход цели берёт долю покрытых секунд (120 startTurn). */
    const rend = function (tgt) { if (!skillLands(st, h, tgt, 'phys', 'rend')) return; const ir = protoRank(h, 'imprend'), d = secs('rend'); addEffect(tgt, { kind: 'dot', bleed: true, mult: 1 + (ir ? ARMS_PROTO.impRend[ir - 1] : 0), sec: d, dur: d, src: h.id, skill: 'rend', name: 'Кровопускание', icon: '🩸' }); emit(st, { t: 'debuff', tgt: tgt.id }); };
    const on = function (e) { return alive(st.heroes).find(function (x) { return x.id === e.aggro; }); };
    const attackers = foes.filter(function (e) { return e.aggro === h.id; });
    const isTank = function (x) { return x && !x.pet && x.role === 'tank'; };
    const tankAlive = alive(st.heroes).some(function (x) { return x !== h && isTank(x); });
    const ui = function (target, kind, extra, skill) { addEffect(target, Object.assign({ kind: kind, src: h.id, name: SKILLS[skill].name, icon: SKILLS[skill].icon }, extra)); emit(st, { t: 'debuff', tgt: target.id }); };
    const tauntOne = function (e, skill) { e.effects = e.effects.filter(function (f) { return f.kind !== 'taunt'; }); e.effects.push({ kind: 'taunt', target: h.id, sec: secs(skill), name: SKILLS[skill].name + ': ' + h.name, icon: SKILLS[skill].icon }); };
    /* Удар грома: урон ранга до 4 врагам (цель первой), скорость атаки −10% на секунды ранга (6343…11581). */
    const thunder = function (first, threat) { use(st, h, 'thunder'); [first].concat(foes.filter(function (e) { return e !== first; })).slice(0, 4).forEach(function (e) { if (e.hp <= 0) return; const n0 = st.events.length; damage(st, h, e, 1, { threatBonus: threat, skill: 'thunder' }); if (e.hp > 0 && hitLanded(st, h, e, n0)) addEffect(e, { kind: 'atkslow', amt: 0.10, desc: 'Атакует на 10% реже', sec: secs('thunder'), src: h.id, name: 'Удар грома', icon: '⚡' }); }); };
    const sunderOn = function (e) { const f = e.effects.find(function (x) { return x.kind === 'sunder'; }); if (f) { f.stacks = Math.min(5, f.stacks + 1); f.sec = secs('sunder'); } else e.effects.push({ kind: 'sunder', amt: sunderArmor(h.level), stacks: 1, sec: secs('sunder'), src: h.id, name: SKILLS.sunder.name, icon: SKILLS.sunder.icon }); return f; };
    const sunder = function (e) { use(st, h, 'sunder'); if (!skillLands(st, h, e, 'phys', 'sunder')) return; sunderOn(e); addThreat(e, h, h.atk * 1.2 * (h.threatMult || 1)); emit(st, { t: 'debuff', tgt: e.id }); };
    /* Рассекающий удар (845…20569): цель и ещё один свободный враг — не овца и не подконтрольный. В Classic это сброс ярости вместо Удара героя,
       когда врагов двое и больше: пара свободных врагов (pair) — Удар героя, Мощный удар и Сухожилия ярость не берут. */
    const pair = multi && has('cleave') && !h.neutralTraining && freeFoes(st).length >= 2;
    const cleave = function (first) { const tb = { threatBonus: tank ? 1.5 : 1 }; use(st, h, 'cleave'); w('cleave', first, 1, tb); const o = freeFoes(st).filter(function (e) { return e !== first; }).sort(function (a, b) { return a.hp - b.hp; })[0]; if (o) w('cleave', o, 1, tb); };
    const hasEffOn = function (e, kind, name) { return e.effects.some(function (f) { return f.kind === kind && (!name || f.name === name); }); };
    const sunderStacks = function (e) { const f = e.effects.find(function (x) { return x.kind === 'sunder'; }); return f ? f.stacks : 0; };
    /* Кровавая ярость (2687, без глобальной перезарядки): цена — 20% базового здоровья (без Выносливости), +10 ярости сразу (Улучшенная
       кровавая ярость +2/+5) и +10 за 10 с (29131: 1 ярость в секунду, тик в начале хода воина, 120 startTurn). */
    if (sk('bloodrage') && h.rage < 20 && pct(h) > 0.4) { use(st, h, 'bloodrage'); h.hp = Math.max(1, h.hp - Math.round(CLASSIC.baseHealth('warrior', h.level) * WARRIOR_BLOODRAGE.cost)); gainRage(h, WARRIOR_BLOODRAGE.now + (R('impbloodrage') ? WARRIOR_BLOODRAGE.imp[R('impbloodrage') - 1] : 0), 'bloodrage'); addEffect(h, { kind: 'ragegen', per: WARRIOR_BLOODRAGE.perSec, sec: secs('bloodrage'), src: h.id, name: SKILLS.bloodrage.name, icon: SKILLS.bloodrage.icon }); emit(st, { t: 'buff', tgt: h.id }); }
    /* Ярость берсерка (Classic 32; владелец 2026-12-10 «сейчас, часть»): ярость от урона ×1,3 на 10 с, когда воина бьют; ход не тратит
       (адаптация, как Кровавая ярость). «Улучшенная ярость берсерка» — сразу +5/10 ярости (Classic). Защита от страха — с шагом 5. */
    if (sk('berserkerrage') && attackers.length && h.rage < 60) { use(st, h, 'berserkerrage'); addEffect(h, { kind: 'berserkrage', sec: secs('berserkerrage'), src: h.id, name: SKILLS.berserkerrage.name, icon: SKILLS.berserkerrage.icon }); if (R('impberserker')) h.rage = Math.min(h.maxRage || 100, h.rage + FX.impBerserker[R('impberserker') - 1]); emit(st, { t: 'buff', tgt: h.id }); }
    /* Emergencies. Глухая оборона (871): получаемый урон −75% на 10 с, Улучшенная +3/+5 с. */
    if (sk('laststand') && !h.lastStandUsed && pct(h) < WARRIOR_LAST_STAND.below) { use(st, h, 'laststand'); lastStandOn(h, secs('laststand')); emit(st, { t: 'buff', tgt: h.id }); return; } /* ИИ: на том же пороге, что Глухая оборона */
    if (tank && sk('wall') && pct(h) < 0.4) { use(st, h, 'wall'); addEffect(h, { kind: 'wall', mult: 0.25, sec: secs('wall') + (T.impwall ? WARRIOR_WALL_IMP[T.impwall - 1] : 0), src: h.id, name: SKILLS.wall.name, icon: SKILLS.wall.icon }); return; }
    const party = alive(st.heroes).some(function (x) { return x !== h && !x.pet && !x.dummy; });
    const furyParty = party && !tank && has('bloodthirst') && has('whirlwind'); /* ротация Classic в отряде: Кровожадность, Вихрь и по одной цели, без Кровопускания */
    /* Возмездие (20230): один против троих — сразу; в отряде — на крайний случай: раннее отнимает у танка удары, которыми он держит врагов. */
    if (sk('retaliation') && attackers.length >= (pct(h) < 0.5 ? 2 : party ? Infinity : 3)) { use(st, h, 'retaliation'); addEffect(h, { kind: 'retaliation', charges: WARRIOR_RETALIATION.charges, sec: secs('retaliation'), src: h.id, name: SKILLS.retaliation.name, icon: SKILLS.retaliation.icon }); emit(st, { t: 'buff', tgt: h.id }); return; }
    /* Устрашающий крик (5246): страх 8 с, до 5 врагов. */
    const scared = attackers.filter(function (e) { return !e.boss && !fearImmune(e); }); /* нежить не боится */
    if (((pct(h) < (tank ? 0.25 : 0.5) && scared.length >= 2) || (!tank && scared.length >= 3)) && !hasEff(h, 'retaliation') && spare('intimshout')) { use(st, h, 'intimshout'); scared.slice(0, 5).forEach(function (e) { if (skillLands(st, h, e, 'magic', 'intimshout')) ui(e, 'stun', { sec: secs('intimshout'), fear: true }, 'intimshout'); }); return; }
    if (!tank && sk('overpower')) { use(st, h, 'overpower'); h.overpowerReady = 0; w('overpower', t, 1, opX({ noDodge: true })); return; }
    /* Enemies on allies: the tank takes them back; a damage warrior pulls one off a healer or a weak ally. */
    const loose = foes.filter(function (e) { const a = on(e); return a && a !== h && !isTank(a); });
    const rescue = loose.filter(function (e) { const a = on(e); return tank || a.role === 'heal' || pct(a) < 0.5 || !tankAlive; });
    if (sk('challshout') && rescue.length >= (tank ? 3 : 2) && (!tank || h.cd.taunt)) { use(st, h, 'challshout'); alive(st.enemies).forEach(function (e) { if (skillLands(st, h, e, 'magic', 'challshout')) tauntOne(e, 'challshout'); }); log(st, h.name + ': «Вызывающий крик», все враги переключаются на него', 'skill'); return; }
    const save = rescue.sort(function (a, b) { return b.atk - a.atk; })[0];
    if (save && sk('taunt')) { use(st, h, 'taunt'); doTaunt(st, h, 'taunt', save, secs('taunt')); if (T.imptaunt) cdCut(h, 'taunt', T.imptaunt); /* Classic: −1 с за ранг */ return; }
    /* Перехват (Classic 30, владелец 2026-12-04 «делай А как в классике»): рывок к врагу, который бьёт лекаря, дальнего бойца или раненого
       союзника; оглушение на ход (Classic 3 с), небольшой урон; бьёт и тратит ход. Стойка берсерка не нужна (адаптация, как остальные умения). */
    const icT = loose.filter(function (e) { const a = on(e); return !stunImmune(e) && e.near !== h.id && !hasEffOn(e, 'stun') && (a.role === 'heal' || rangedHero(a) || pct(a) < 0.5); }).sort(function (a, b) { return b.atk - a.atk; })[0];
    if (icT && (!has('taunt') || h.cd.taunt) && spare('intercept', tank ? 0 : 5)) { use(st, h, 'intercept'); if (R('impintercept')) cdCut(h, 'intercept', 5 * R('impintercept')); /* Classic: −5 с за ранг */ w('intercept', icT, 1, { threatBonus: 1.5 }); if (hitOk) { warriorStun(st, h, icT, 'intercept', secs('intercept'), 'control'); log(st, h.name + ': «Перехват» — ' + icT.name + ' оглушён', 'skill'); } return; }
    if (save && (!tank || on(save).role === 'heal') && spare('mockingblow')) { use(st, h, 'mockingblow'); w('mockingblow', save, 1, { threatBonus: 2 }); if (hitOk && save.hp > 0) tauntOne(save, 'mockingblow'); return; }
    const stunE = foes.filter(function (e) { return !stunImmune(e) && !hasEffOn(e, 'stun'); }).sort(function (a, b) { return b.atk - a.atk; })[0];
    if (stunE && sk('concussion') && pct(h) < 0.6) { use(st, h, 'concussion'); if (skillLands(st, h, stunE, 'phys', 'concussion')) warriorStun(st, h, stunE, 'concussion', secs('concussion'), 'control'); return; }
    /* Разоружение (676, 10 с, Улучшенное +1 с за ранг): враг с оружием в руке бьёт на 60% слабее (foeDisarmed, 165). Танк — своих целей,
       боец — врага, который бьёт его и опасен; цель не при смерти, иначе ярость впустую. */
    const armed = attackers.filter(function (e) { return !e.boss && foeArmed(e) && !foeDisarmed(e) && !hasEffOn(e, 'stun') && !e.foe.ranged && pct(e) > 0.5; }).sort(function (a, b) { return b.atk - a.atk; })[0];
    if (armed && (tank || pct(h) < 0.7) && spare('disarm')) { use(st, h, 'disarm'); if (!skillLands(st, h, armed, 'phys', 'disarm')) return; ui(armed, 'disarm', { sec: secs('disarm') + (T.impdisarm || 0) }, 'disarm'); log(st, h.name + ': «Разоружение» — ' + armed.name + ' бьёт слабее', 'skill'); return; }
    /* Пронзительный вой (12323): бег врагов рядом −50% на 6 с — враг, который бежит к дальнему бойцу или лекарю, подходит дольше (160). */
    if (spare('piercinghowl')) {
      const runs = foes.filter(function (e) { return !heldByHeroes(e) && alive(st.heroes).some(function (x) { return approachComing(st, e, x); }); });
      if (runs.length) { use(st, h, 'piercinghowl'); foes.forEach(function (e) { if (skillLands(st, h, e, 'magic', 'piercinghowl')) ui(e, 'slow', { amt: 0, move: true, slowPct: WARRIOR_HOWL.pct, sec: WARRIOR_HOWL.secs, desc: 'Бег медленнее на ' + WARRIOR_HOWL.pct + '%' }, 'piercinghowl'); }); return; }
    }
    const caster = foes.filter(function (e) { return !e.boss && enemyCaster(e) && !hasEffOn(e, 'silence') && !hasEffOn(e, 'stun'); }).sort(function (a, b) { return b.atk - a.atk; })[0];
    if (caster && spare('shieldbash', 10)) { use(st, h, 'shieldbash'); w('shieldbash', caster, 1, { threatBonus: 1.5 }); if (hitOk && caster.hp > 0) { ui(caster, 'silence', { sec: secs('shieldbash') }, 'shieldbash'); lockSilence(st, h, caster, T.impshieldbash, secs('shieldbash'), 3); } return; } /* запрет школы 6 с (72), с Улучшенным ударом щитом после него немота 3 с (12311) */
    /* Зуботычина (Classic 38): прерывание, когда Удар щитом недоступен или его нет (Оружие, Неистовство). */
    if (caster && spare('pummel', tank ? 0 : 10)) { use(st, h, 'pummel'); w('pummel', caster, 1, { threatBonus: 1.5 }); if (hitOk && caster.hp > 0) ui(caster, 'silence', { sec: secs('pummel') }, 'pummel'); return; }
    /* Безрассудство (Classic 50, раз за бой): все удары критические 3 хода, получаемый урон +20%. Боец — на боссе или против 3+ врагов при ХП от 60%;
       танк — только один (без отряда) против босса: в отряде лишний урон по танку опаснее. */
    if (sk('recklessness') && pct(h) >= 0.6 && (tank ? !party && t.boss : t.boss || foes.length >= 3)) { use(st, h, 'recklessness'); addEffect(h, { kind: 'reckless', sec: secs('recklessness'), src: h.id, name: SKILLS.recklessness.name, icon: SKILLS.recklessness.icon }); emit(st, { t: 'buff', tgt: h.id }); return; }
    /* Вихрь (Classic 36): урон оружием до 4 врагам, цель первой. */
    const ww = function (first, threat) { use(st, h, 'whirlwind'); [first].concat(foes.filter(function (e) { return e !== first; })).slice(0, 4).forEach(function (e) { if (e.hp > 0) w('whirlwind', e, 1.0, threat ? { threatBonus: threat } : {}); }); };
    if (!tank && sk('execute') && pct(t) < 0.2) { use(st, h, 'execute'); exec(t); return; }
    /* Бегун: гуманоид, который вот-вот побежит за подмогой, — сначала подрезать (в Classic — в боевой стойке и стойке берсерка; танк без отряда
       на удар выходит из защитной: держать ему некого). */
    const runner = foes.find(function (e) { return e.foe && e.foe.cf.flee && !e.foe.flee && !e.boss && !heldByHeroes(e) && pct(e) * 100 <= e.foe.cf.flee.hp + WARRIOR_HAMSTRING.margin; });
    if ((!tank || !party) && runner && sk('hamstring')) { use(st, h, 'hamstring'); w('hamstring', runner, 1); if (hitOk && runner.hp > 0) ham(runner); return; }
    if (tank) {
      const tt = tankTarget(st, h);
      /* Блок щитом (2565): без глобальной перезарядки (StartRecoveryTime 0), 10 ярости — танк, которого бьют, держит его всегда (один, без отряда, — только с запасом ярости WARRIOR_SOLO_BLOCK; здоровый — если хватит и на готовый Мощный удар щитом: сначала угроза); нажимает в
         тот момент хода, с которого блок доживёт до ударов врагов (конец хода снимает его длину). */
      const blockSecs = secs('shieldblock') + SHIELD_BLOCK.impSecs[T.impshieldblock || 0];
      const solo = !st.heroes.some(function (x) { return x !== h && !x.pet && !x.dummy; });
      if (sk('shieldblock') && (!solo || h.rage >= RAGE_COST.shieldblock + WARRIOR_SOLO_BLOCK.spare) && !hasEff(h, 'sblock') && attackers.length && (h.clock || 0) + blockSecs > CLASSIC.TURN_SECONDS && (pct(h) < 0.6 || !has('shieldslam') || h.cd.shieldslam || h.rage >= RAGE_COST.shieldblock + RAGE_COST.shieldslam)) { use(st, h, 'shieldblock'); addEffect(h, { kind: 'sblock', charges: SHIELD_BLOCK.charges + (T.impshieldblock ? SHIELD_BLOCK.impCharges : 0), sec: blockSecs, src: h.id, name: 'Блок щитом', icon: '🛡️' }); /* 5 с (2565); Улучшенный: +1 удар и +0,5/1/2 с (12945/12307/12944) */ emit(st, { t: 'buff', tgt: h.id }); }
      if (multi && h.lastMainRageSkill === 'thunder' && sk('shieldslam')) { use(st, h, 'shieldslam'); w('shieldslam', tt, 1, { threatBonus: 2 }); return; }
      if (sk('thunder') && multi) { thunder(tt, 1.5); return; }
      if (sk('shieldslam')) { use(st, h, 'shieldslam'); w('shieldslam', tt, 1, { threatBonus: 2 }); return; }
      if (sk('revenge')) { use(st, h, 'revenge'); w('revenge', tt, 1, { threatBonus: 2 }); if (hitOk && T.imprevenge && tt.hp > 0 && !stunImmune(tt) && st.rnd() < 0.15 * T.imprevenge) warriorStun(st, h, tt, 'revenge', WARRIOR_REVENGE_STUN, 'trigger'); return; }
      const nw = foes.filter(demoOff);
      if (nw.length >= 2 && spare('demoshout')) { use(st, h, 'demoshout'); nw.forEach(demo); return; }
      /* Владелец 2026-12-09 («танк, которым можно качаться», как в Classic): Кровопускание на цель танка; без союзников (угроза не нужна)
         Раскол брони не копится — ярость уходит в урон: Удар героя с 40 ярости. В отряде Раскол держит угрозу, как раньше. */
      const group = alive(st.heroes).some(function (x) { return x !== h && !x.pet && !x.dummy; });
      if (!tt.effects.some(function (f) { return f.bleed && f.name === 'Кровопускание' && !f.gear; }) && !bleedImmune(tt) && pct(tt) > 0.5 && spare('rend', group ? 15 : 0)) { use(st, h, 'rend'); rend(tt); return; }
      if (!group && h.rage >= 40 && spare('heroicstrike')) { use(st, h, 'heroicstrike'); w('heroicstrike', tt, PROT_CFG.heroicMultiplier, { threatBonus: 1.5 }); return; }
      const tsT = tt.effects.find(function (x) { return x.kind === 'sunder'; });
      if ((!tsT || tsT.stacks < 3) && group && spare('sunder', 5)) { sunder(tt); return; }
      if (pair && !(foes.length >= 3 && sk('whirlwind')) && spare('cleave')) { cleave(tt); return; }
      /* Лишняя ярость (Classic: Удар героя «в очередь» при полной ярости): одному с 60 ярости, в отряде с 80 — Удар героя после главных умений угрозы (Мощный удар щитом, Удар грома, Реванш, в отряде — Раскол брони до 3)
         (в отряде ярость приходит от ударов врагов быстрее, она нужна Раскол брони и Удару грома для угрозы). */
      if (h.rage >= (alive(st.heroes).some(function (x) { return x !== h && !x.pet && !x.dummy; }) ? 80 : 60) && spare('heroicstrike')) { use(st, h, 'heroicstrike'); w('heroicstrike', tt, PROT_CFG.heroicMultiplier, { threatBonus: 1.5 }); return; }
      if (multi && foes.length >= 3 && spare('whirlwind', group ? 10 : 0)) { ww(tt, 1.5); return; }
      if (!multi && h.rage >= 50 && spare('slam')) { use(st, h, 'slam'); w('slam', tt, 1.0, { threatBonus: 1.2 }); return; }
      if (pct(t) < 0.2 && h.rage >= 30 && spare('execute')) { use(st, h, 'execute'); exec(t); return; }
      if (spare('overpower')) { use(st, h, 'overpower'); h.overpowerReady = 0; w('overpower', tt, 1, opX({ noDodge: true, threatBonus: 1.2 })); return; }
      if (h.rage >= 35 && spare('heroicstrike')) { use(st, h, 'heroicstrike'); w('heroicstrike', tt, PROT_CFG.heroicMultiplier, { threatBonus: 1.5 }); return; }
    } else {
      /* Жажда смерти (+20% урона) — раньше Кровожадности: запас ярости на неё не ждёт, иначе талант не срабатывает почти ни в одном бою. */
      if (sk('deathwish') && !hasEff(h, 'deathwish') && pct(h) >= 0.4) { use(st, h, 'deathwish'); addEffect(h, { kind: 'deathwish', sec: secs('deathwish'), src: h.id, name: 'Жажда смерти', icon: '🔥' }); emit(st, { t: 'buff', tgt: h.id }); return; }
      if ((h.integratedArms || h.proto === 'arms') && has('sweeping') && multi && !h.sweepCharges && !h.cd.sweeping && !h.swingNow && h.rage >= ARMS_PROTO.sweeping.rage) { const S = ARMS_PROTO.sweeping; h.rage -= S.rage; h.lastRageSpent = S.rage; h.totalRageSpent = (h.totalRageSpent || 0) + S.rage; h.cd.sweeping = S.cd * ROUND_TURNS; h.sweepCharges = S.charges; h.sweepSec = S.secs + (h.inTurn ? h.clock || 0 : 0); spendGcd(h); emit(st, { t: 'skill', src: h.id, skill: 'sweeping', name: 'Размашистые удары', icon: '🌀' }); return; }
      const nwd = foes.filter(demoOff);
      if (nwd.length >= 2 && attackers.length >= 2 && pct(h) < 0.8 && spare('demoshout')) { use(st, h, 'demoshout'); nwd.forEach(demo); return; }
      if (multi && foes.length >= 3 && sk('whirlwind')) { ww(t, 0); return; } /* Classic: против толпы Вихрь — главный удар берсерка, раньше Удара грома */
      if (multi && sk('thunder') && foes.length >= 3 && h.rage >= rageCost(h, 'thunder') + bigRage) { thunder(t, 1); return; }
      /* Смертельный удар (12294): лечение цели −50% на 10 с. Кровожадность (23881): следующие 5 ударов лечат по числу ранга, 8 с. */
      if (sk('mortal')) { use(st, h, 'mortal'); w('mortal', t, 1); if (hitOk && t.hp > 0) addEffect(t, { kind: 'healred', amt: WARRIOR_MORTAL_HEALRED, stacks: 1, sec: secs('mortal'), src: h.id, name: 'Смертельный удар', icon: '💀' }); return; }
      if (sk('bloodthirst')) { use(st, h, 'bloodthirst'); w('bloodthirst', t, 1); const bh = resourceRank('bloodthirst', h.level).heals; addEffect(h, { kind: 'btheal', charges: bh.hits, amt: CLASSIC.rankAmount(bh.amount, h.level), sec: secs('bloodthirst'), src: h.id, name: 'Кровожадность', icon: '🩸' }); return; }
      if ((multi || furyParty) && sk('whirlwind')) { ww(t, 0); return; }
      if (pair && spare('cleave')) { cleave(t); return; } /* двое: второй удар оружием сильнее Удара грома; троих и больше Удар грома бьёт раньше */
      if (sk('thunder') && multi && h.rage >= rageCost(h, 'thunder') + bigRage) { thunder(t, 1); return; }
      if (sk('revenge')) { use(st, h, 'revenge'); w('revenge', t, 1); return; }
      if (!h.neutralTraining && h.rage >= 50 && spare('heroicstrike')) { use(st, h, 'heroicstrike'); w('heroicstrike', t, PROT_CFG.heroicMultiplier); return; } /* Classic: rage dump (шаг 3б: Смертельный удар и Кровожадность теперь с 40 — у спека сброс ярости не ждёт их; учебный набор без изменений) */
    }
    const notWeak = foes.filter(demoOff);
    if (notWeak.length >= 2 && (attackers.length || tank || foes.some(function (e) { const a = on(e); return a && !isTank(a); })) && spare('demoshout', tank ? 0 : 15)) { use(st, h, 'demoshout'); notWeak.forEach(demo); return; }
    if (multi && spare('cleave', 10)) { cleave(tank ? tankTarget(st, h) : t); return; }
    const rendOn = t.effects.some(function (f) { return f.bleed && f.name === 'Кровопускание' && !f.gear; });
    if (!rendOn && !furyParty && !bleedImmune(t) && pct(t) > 0.5 && spare('rend', tank ? 10 : 0)) { use(st, h, 'rend'); rend(t); return; }
    const sT = tank ? tankTarget(st, h) : t;
    if (sunderStacks(sT) < (tank ? 5 : 3) && (tank ? alive(st.heroes).some(function (x) { return x !== h && !x.pet && !x.dummy; }) : pct(sT) > 0.6) && spare('sunder', tank ? 0 : 25)) {
      sunder(sT); return;
    }
    if (!pair && spare('slam', tank ? 10 : 0)) { use(st, h, 'slam'); w('slam', t, 1.0); return; }
    const otherRage = h.skills.some(function (x) { return x !== 'heroicstrike' && RAGE_COST[x] > 0; }); /* запас ярости — только под другие умения на ярости (у воина 1–3 ур. их нет) */
    if (!pair && spare('heroicstrike', otherRage ? (tank ? 10 : 15) : 0)) { use(st, h, 'heroicstrike'); w('heroicstrike', tank ? tankTarget(st, h) : t, PROT_CFG.heroicMultiplier, { threatBonus: tank ? 1.5 : 1 }); return; }
    /* Сухожилия — только дешёвый удар, когда на Удар героя ярости уже не осталось в запасе (владелец 2026-12-14, Х20). */
    if (!tank && !pair && pct(t) > 0.3 && spare('hamstring', 15)) { use(st, h, 'hamstring'); w('hamstring', t, 1); if (hitOk && t.hp > 0) ham(t); return; }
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
