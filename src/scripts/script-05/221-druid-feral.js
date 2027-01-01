  /* Друид по Classic 1.12 (Э7): «Сила зверя» — медведь и кошка. Числа — ранги клиента (src/generated/classic-spells.json, feral_numbers в
     scripts/build_classic_data.py), угроза — spell_threat MaNGOS Zero, сила атаки в облике — Player::UpdateAttackPowerAndDamage
     (CLASSIC.meleeAttackPower), удар лапой — от уровня и силы атаки, не от оружия (CLASSIC.feralHit). Энергия, приёмы серии, незаметность и «за
     спиной» — общие с разбойником (222). Источники и умения без применения — docs/evidence/stat-01-druid-2026-12-23.md.
     Адаптации к автобою (правило 15 плана, раздел «Адаптации Classic»):
     — бой начинается уже в облике (вход до боя, без маны); кошка — в Крадущемся звере, как разбойник в незаметности;
     — спек держит облик весь бой. Выходит (бесплатно, как в Classic), чтобы подлечить, только если лекаря в отряде нет, и возвращается за ману
       облика: выходит, лишь когда маны хватает и на лечение, и на возврат; ярость и энергия при этом пропадают (Classic);
     — Звериная атака — без координат: прерывает заклинателя на 4 с, корни рядом с медведем ничего не меняют;
     — Вызывающий рев (10 мин) — раз за бой, в подземелье — раз за заход (longUsed, 180). */
  const DRUID_FORMS = Object.freeze({ moonkin: true, bearform: 'bear', direbear: 'bear', catform: 'cat' });
  const FERAL_CLASSIC = Object.freeze({ bearLevel: 10, catLevel: 20, direLevel: 40,
    bear: ['roar', 'maul', 'demoroar', 'bearenrage', 'bash', 'swipe', 'challroar', 'regen', 'bearform', 'direbear', 'bearcharge', 'feralfire'],
    cat: ['claw', 'rip', 'prowl', 'shred', 'rake', 'tigersfury', 'cower', 'ravage', 'bite', 'pounce', 'catform', 'feralfire'],
    human: ['htouch', 'regrowth', 'motw', 'thorns', 'rejuv', 'barkskin'], /* вне облика: подлечить; баффы — до боя */
    cheap: ['maul', 'swipe', 'claw', 'rake'], /* Свирепость 16934…: −1 ярости или энергии за ранг */
    savage: ['claw', 'rake', 'maul', 'swipe'], /* Бешеное неистовство 16998… */
    builders: ['claw', 'rake', 'shred', 'ravage', 'pounce'],
    ripAp: 0.06, ripCp: 4, /* Разорвать: 6% силы атаки за приём, не больше четырёх (1.12.0, warcraft.wiki.gg Rip) */
    biteAp: 0.03, /* Свирепый укус: 3% силы атаки за приём (MaNGOS Classic, Spell::EffectSchoolDMG) */
    catHeal: 0.3, healUp: 0.9, /* кошка один на один выходит лечиться ниже 30%, любой облик — сразу до 90% (замер: docs/evidence/class-tactics-2026-12-28) */
    primalRage: 5, regenHp: 0.5, enrageHp: 0.6, bashHp: 0.6 });
  function druidFormSkill(kind, level) { return kind === 'cat' ? 'catform' : level >= FERAL_CLASSIC.direLevel ? 'direbear' : 'bearform'; }
  /* Что даёт облик kind сверх гуманоида с теми же характеристиками stats и бронёй вещей itemArmor; T — таланты: Удары хищника (сила атаки +50% уровня
     за ранг), Сердце дикой природы (выносливость медведя, сила кошки +4%), Острые когти (крит +2%), Кошачья скорость (уклонение +2%),
     Животный инстинкт (угроза медведя +3%). */
  function druidFormMods(kind, level, stats, itemArmor, T) {
    const t = T || {}, C = CLASSIC, r = C.spellRank(CLASSIC_SPELLS[druidFormSkill(kind, level)].ranks, level), n = function (v) { return v ? C.rankAmount(v, level) : 0; };
    const cat = kind === 'cat', heart = 1 + 0.04 * (t.heart || 0), str = Math.floor(stats.str * (cat ? heart : 1)), sta = Math.floor(stats.sta * (cat ? 1 : heart));
    const ap = function (s, form, pred) { return Math.max(0, C.meleeAttackPower('druid', level, s, stats.agi, form, pred)); };
    return { ap: ap(str, kind, 0.5 * (t.predatory || 0)) + n(r.ap) - ap(stats.str, null, 0), hp: C.health('druid', level, sta) - C.health('druid', level, stats.sta) + n(r.health),
      armor: Math.round(itemArmor * (r.itemArmor || 0) / 100), crit: 0.02 * (t.sharpclaws || 0), dodge: cat ? 0.02 * (t.felineswift || 0) : 0, threat: 1 + (r.modThreat + (cat ? 0 : 3 * (t.feralinstinct || 0))) / 100 };
  }
  /* Облик зверя (druidFormOn, 223). start — до боя: энергия полна; в бою ярость и энергия — с нуля, доля здоровья сохраняется. */
  function beastFormOn(st, h, form, start) {
    const kind = DRUID_FORMS[form], T = h.wt || {}, c = h.classic, m = druidFormMods(kind, h.level, c.stats, c.itemArmor * (1 + 0.02 * (T.thickhide || 0)), T), share = h.hp / h.maxHp;
    h.form = form; c.form = kind; c.ap += m.ap; h.maxHp += m.hp; h.hp = Math.max(1, Math.round(share * h.maxHp));
    h.armorValue = (h.armorValue || 0) + m.armor; h.crit += m.crit; h.dodgeBase = (h.dodgeBase || 0) + m.dodge; h.threatMult *= m.threat;
    h.resource = kind === 'cat' ? 'energy' : 'rage'; h.maxEnergy = kind === 'cat' ? ENERGY_CFG.max : 0; h.energy = start ? h.maxEnergy : 0; h.maxRage = kind === 'cat' ? 0 : RAGE_CFG.max; h.rage = RAGE_CFG.start;
    if (T.furor && !start && st.rnd() < FUROR.chance * T.furor) { if (kind === 'cat') h.energy = Math.min(h.maxEnergy, h.energy + FUROR.energy); else gainRage(h, FUROR.rage, 'furor'); }
    addEffect(h, { kind: 'form', form: form, mods: m, armor: m.armor, turns: 999, permanent: true, src: h.id, name: SKILLS[form].name, icon: SKILLS[form].icon, desc: beastFormText(kind, m) });
    if (T.leaderpack) st.heroes.forEach(function (x) { if (x.pet || x.dummy || hasEff(x, 'leaderpack')) return; x.crit += FERAL_PACK; x.effects.push({ kind: 'leaderpack', turns: 999, permanent: true, src: h.id, name: 'Вожак стаи', icon: SKILLS[form].icon, desc: 'крит ударов и выстрелов +3%' }); });
  }
  /* Гнев (17056…, ветка Исцеления): вход в облик с шансом 20% за ранг даёт 10 ярости медведю, 40 энергии кошке. */
  const FUROR = Object.freeze({ chance: 0.2, rage: 10, energy: 40 });
  const FERAL_PACK = 0.03; /* Вожак стаи 17007 */
  function beastFormText(kind, m) { return '+' + Math.round(m.ap) + ' к силе атаки' + (m.hp ? ', +' + Math.round(m.hp) + ' к здоровью' : '') + (m.armor ? ', +' + m.armor + ' к броне' : '') + ', угроза ' + (m.threat < 1 ? '−' : '+') + Math.abs(Math.round((m.threat - 1) * 100)) + '%; обычные заклинания недоступны'; }
  /* Выход из облика зверя (druidFormOff, 223): снимает всё, что облик дал (f.mods); ярость и энергия пропадают. */
  function beastFormOff(h, f) {
    const m = f.mods, share = h.hp / h.maxHp;
    h.classic.form = null; h.classic.ap -= m.ap; h.maxHp -= m.hp; h.hp = Math.max(1, Math.round(share * h.maxHp)); h.crit -= m.crit; h.dodgeBase -= m.dodge; h.threatMult /= m.threat;
    h.resource = 'mana'; h.maxRage = h.rage = h.maxEnergy = h.energy = 0; h.effects = h.effects.filter(function (x) { return x.kind !== 'hidden' && x.kind !== 'ragegen' && x.kind !== 'furyregen' && x.kind !== 'tfury' && !(x.kind === 'armorpct' && x.src === h.id); });
  }
  function beastPackOff(st, h) { st.heroes.forEach(function (x) { const f = x.effects.find(function (y) { return y.kind === 'leaderpack' && y.src === h.id; }); if (f) { x.crit -= FERAL_PACK; x.effects = x.effects.filter(function (y) { return y !== f; }); } }); }
  /* Умение применяет этот облик (книга умений, 140; панель умений, 06/140): кошка до 20 уровня дерётся медведем; level — только то, что годится на нём. */
  function druidSpecUses(spec, s, level) {
    const C = FERAL_CLASSIC, beast = C.bear.indexOf(s) !== -1 || C.cat.indexOf(s) !== -1;
    if (spec !== 'bear' && spec !== 'cat') return !beast;
    return C.human.indexOf(s) !== -1 || C[spec].indexOf(s) !== -1 || (spec === 'cat' && s !== 'direbear' && !(level >= C.catLevel) && C.bear.indexOf(s) !== -1);
  }
  /* Начало боя (druidClassicSetup, 223): облик и Крадущийся зверь — до боя. */
  function feralSetup(st, h) {
    if (!h.beast) return;
    const form = druidFormSkill(h.beast, h.level); if (h.skills.indexOf(form) === -1) h.skills.push(form);
    const T = h.wt || {}; if (T.thickhide) h.armorValue += h.classic.itemArmor * 0.02 * T.thickhide; if (T.heart) mageAddInt(h, Math.floor(h.classic.stats.int * 0.04 * T.heart));
    h.maxCp = h.beast === 'cat' ? 5 : 0;
    beastFormOn(st, h, form, true);
    if (h.beast === 'cat' && h.skills.indexOf('prowl') !== -1 && !h.seen) heroHide(h, 'prowl');
  }
  /* Подстраховка (владелец 2026-12-08, 2026-12-23): погиб последний танк или лекарь отряда — друид с этой настройкой (prep.backup) до конца боя
     играет его роль. Порога здоровья нет, только гибель. Умения — тренера Classic его уровня, таланты и вещи остаются своими, поэтому в чужой
     роли он слабее. Облик медведя стоит маны и времени, выход из облика — нет (Classic). */
  const DRUID_BACKUP = Object.freeze({ tank: FERAL_CLASSIC.bearLevel, heal: 1 });
  function druidLearn(h, beast) { DRUID_TRAINER.forEach(function (r) { const own = FERAL_CLASSIC.bear.indexOf(r[0]) !== -1; if (r[1] <= h.level && h.skills.indexOf(r[0]) === -1 && (beast ? own : !own && FERAL_CLASSIC.cat.indexOf(r[0]) === -1)) h.skills.push(r[0]); }); }
  /* До конца боя — медведь, из любого спека; нет маны на облик или идёт каст — ложь, ждёт. */
  function druidToBear(st, h) {
    const form = druidFormSkill('bear', h.level); if (h.mana < druidManaCost(h, form) || castElse(h, form)) return false; /* начатый каст сначала кончается */
    druidLearn(h, true); if (h.form) druidFormOff(st, h);
    h.beast = 'bear'; h.role = 'tank'; h.cp = h.maxCp = 0; h.wantEnergy = 0; use(st, h, form); beastFormOn(st, h, form); emit(st, { t: 'buff', tgt: h.id }); return true;
  }
  /* Заклинатель или лекарь один, а враги не по силам (владелец 2026-12-28: «чтобы он сам понимал по ситуации»): уходит в медведя — броня вещей +180% и здоровье
     облика. От трёх врагов; при меньшем числе решает риск (элита, сильные удары, слабые вещи, мало здоровья). Кошка остаётся кошкой, медведь — медведем: облик
     выбрал игрок (владелец 2027-01-01), после поражения кошке советуют медведя (defeatTip, 06/210). risk — порог по замеру (docs/evidence/class-tactics-2026-12-28): ниже побеждает и свой облик, выше — медведь. */
  const DRUID_CROWD = Object.freeze({ caster: 3, risk: 1.2, rooted: 0.5 });
  /* Риск: сколько нынешних запасов здоровья друид потеряет, пока убьёт всех по одному, слабых первыми (удары врагов — enemyHitGuess, 150; свой урон — лучшее
     заклинание). Заклинателю ещё два поправочных: второго врага половину боя держат корни (rooted), а здоровье врагов против урона, на который хватит маны, — во
     сколько раз бой длиннее или короче. */
  function druidRisk(st, h, foes) {
    const best = ['wrath', 'starfire'].filter(function (s) { return h.skills.indexOf(s) !== -1; }).map(function (s) { const r = druidSpellRate(h, s); return { rate: r, pool: h.mana / Math.max(1, druidManaCost(h, s)) * r * Math.max(1.5, castSeconds(h, s)) }; });
    const top = function (k) { return Math.max.apply(null, [1].concat(best.map(function (b) { return b[k]; }))); }, held = h.skills.indexOf('entangle') !== -1 ? DRUID_CROWD.rooted : 1;
    let hp = 0, hurt = 0;
    foes.slice().sort(function (a, b) { return a.hp - b.hp; }).forEach(function (e, i) { hp += e.hp; hurt += enemyHitGuess(st, e, h) / CLASSIC.TURN_SECONDS * (i ? held : 1) * hp / top('rate'); });
    return hurt / Math.max(1, h.hp) * hp / top('pool');
  }
  function druidCrowdBear(st, h) {
    if (h.beast || h.level < FERAL_CLASSIC.bearLevel || h.prep && h.prep.nobear || /* свой герой еще не прошел задание (041) */ h.neutralTraining || st.heroes.some(function (x) { return x !== h && !x.pet && !x.dummy; })) return false;
    const foes = alive(st.enemies); if (!foes.some(function (e) { return e.aggro === h.id; })) return false;
    const crowd = foes.length >= DRUID_CROWD.caster;
    if (!crowd && !(druidRisk(st, h, foes) > DRUID_CROWD.risk) || !druidToBear(st, h)) return false;
    log(st, h.name + ' уходит в облик медведя: ' + (crowd ? 'врагов ' + foes.length : 'бьют слишком сильно'), 'skill'); return true;
  }
  function druidBackup(st, h) {
    const want = h.prep && h.prep.backup; if (!DRUID_BACKUP[want] || h.role === want || h.level < DRUID_BACKUP[want] || h.neutralTraining || want === 'tank' && h.prep.nobear) return false;
    const peers = st.heroes.filter(function (x) { return x !== h && !x.pet && !x.dummy && x.role === want; });
    if (!peers.length || alive(peers).length) return false;
    if (want === 'tank') { if (!druidToBear(st, h)) return false; }
    else { if (h.form) druidFormOff(st, h); h.beast = null; h.role = 'heal'; h.cp = h.maxCp = 0; h.wantEnergy = 0; druidLearn(h, false); }
    log(st, h.name + ' подхватывает роль: ' + (want === 'tank' ? 'танк' : 'лекарь') + ' (погиб ' + peers[0].name + ')', 'skill');
    return want === 'tank';
  }
  /* Свирепость и Улучшенное полосование: сколько снято с цены в ярости или энергии. */
  function druidCostCut(h, s) { const T = (h && h.cls === 'druid' && h.wt) || null; return !T ? 0 : s === 'shred' ? 6 * (T.impshred || 0) : FERAL_CLASSIC.cheap.indexOf(s) !== -1 ? T.ferocity || 0 : 0; }
  function druidFury(h) { const f = h.effects.find(function (x) { return x.kind === 'tfury'; }); return f ? f.amt : 0; } /* Тигриное неистовство: +N к урону каждого удара */
  /* Урон умения облика (rankHit, 120): «урон оружием (лапой) плюс N», у Полоснуть и Накинуться — в долях; Размах и Глубокая рана — число ранга; Свирепый
     укус — число за приёмы серии opt.combo, сила атаки и вся лишняя энергия opt.extraEnergy. */
  function druidHit(st, h, opt, tgt) {
    if (opt.auto || opt.dot || !opt.skill) return null;
    const r = druidRank(h, opt.skill); if (!r) return null;
    if (opt.skill === 'bite') { const p = r.points[opt.combo - 1]; return p[0] + st.rnd() * (p[1] - p[0]) + meleeAP(h) * opt.combo * FERAL_CLASSIC.biteAp + (opt.extraEnergy || 0) * r.perEnergy; }
    if (r.weapon) return (classicHit(st, h, { real: true }, tgt) + r.bonus) * (r.pct || 100) / 100;
    return r.hit !== undefined ? r.hit : null;
  }
  /* Крит в облике (damage, 120): Изначальное неистовство — медведю 5 ярости (50/100%), Кровавое неистовство — кошке лишний приём серии. */
  function druidCrit(st, h, tgt, opt) {
    const T = h.wt; if (!T || !h.classic.form || opt.dot || opt.refl) return;
    if (h.classic.form === 'bear' && T.primalfury && st.rnd() < 0.5 * T.primalfury) gainRage(h, FERAL_CLASSIC.primalRage, 'talent');
    if (h.classic.form === 'cat' && T.bloodfrenzy && tgt.hp > 0 && FERAL_CLASSIC.builders.indexOf(opt.skill) !== -1 && st.rnd() < 0.5 * T.bloodfrenzy) comboAdd(h, tgt, 1);
  }
  /* Неистовое восстановление 22842: до 10 ярости в секунду в здоровье, secs — покрытые секунды (этот ход — сразу, дальше — startTurn, 120). */
  function druidRegenTick(st, h, f, secs) { const n = Math.min(h.rage || 0, f.perSec * secs); if (!(n > 0)) return; h.rage -= n; heal(st, h, h, n * f.heal, { hot: true, noCrit: true, fx: f.name }); }

  /* Один ИИ «Силы зверя»: вне облика — вернуться; лечить некому, а союзник или сам ниже 40% — выйти и подлечить (druidTurn, 223); иначе бой облика. */
  function feralTurn(st, h) {
    const foes = alive(st.enemies); if (!foes.length) return; if (!h.turnStep) h.drTurn = (h.drTurn || 0) + 1;
    h.wantEnergy = 0;
    const form = druidFormSkill(h.beast, h.level), others = alive(st.heroes).filter(function (x) { return x !== h && !x.dummy && !x.pet; });
    const cost = function (s) { return h.skills.indexOf(s) === -1 ? Infinity : druidManaCost(h, s); };
    const own = h.beast === 'cat' ? FERAL_CLASSIC.catHeal : OFF_HEAL.pct, again = !h.form && pct(h) < FERAL_CLASSIC.healUp; /* вышел — лечится, пока не подлечится: дважды платить за облик дороже */
    if (!others.some(function (x) { return x.role === 'heal'; }) && (again || !(h.offHealAt > h.drTurn - 2 * ROUND_TURNS)) && (again || others.concat(h).some(function (x) { return pct(x) < (x === h ? own : OFF_HEAL.pct); })) && h.mana >= cost('htouch') + cost(form)) {
      const n = h.actCount || 0; druidTurn(st, h); if ((h.actCount || 0) !== n) return;
    }
    if (!h.form) { if (h.mana >= cost(form) && !h.cd[form]) { use(st, h, form); beastFormOn(st, h, form); emit(st, { t: 'buff', tgt: h.id }); log(st, h.name + ': «' + SKILLS[form].name + '»', 'skill'); } return; }
    return h.beast === 'cat' ? catTurn(st, h, foes, others) : bearTurn(st, h, foes, others);
  }
  /* Общее у двух обликов: проверка умения, удар с угрозой ранга, эффект на себя, Волшебный огонь (сила зверя). */
  function feralKit(st, h, foes, others) {
    const T = h.wt || {}, has = function (s) { return h.skills.indexOf(s) !== -1; }, R = function (s) { return druidRank(h, s); };
    const K = { T: T, has: has, R: R, sk: function (s) { return has(s) && !h.cd[s] && !castElse(h, s) && canPayRage(h, s) && canPayEnergy(h, s); } };
    K.threat = function (s, x) { const n = R(s).flatThreat; if (n && x.hp > 0) addThreat(x, h, n * h.threatMult); };
    K.strike = function (s, x, hit, free) { const ok = comboStrike(st, h, s, x, { rank: R(s), finisher: s === 'bite', refund: h.maxEnergy && !free ? energyCost(h, s) : 0, hit: hit }); if (ok) K.threat(s, x); return ok; };
    K.self = function (s, eff) { addEffect(h, Object.assign({ src: h.id, name: SKILLS[s].name, icon: SKILLS[s].icon }, eff)); emit(st, { t: 'buff', tgt: h.id }); };
    K.bleed = function (s, x, total, secs) { addEffect(x, { kind: 'dot', bleed: true, mult: 1, flat: total, sec: secs, dur: secs, src: h.id, skill: s, name: SKILLS[s].name, icon: SKILLS[s].icon }); emit(st, { t: 'debuff', tgt: x.id }); };
    K.lives = function (x) { return x.boss || foes.length > 1 || x.hp > h.maxHp * 0.4; };
    K.faerie = function (x) {
      if (!K.sk('feralfire') || !K.lives(x) || hasEff(x, 'faeriefire')) return false;
      const r = R('feralfire'); use(st, h, 'feralfire');
      if (skillLands(st, h, x, 'magic', 'feralfire')) { addEffect(x, { kind: 'faeriefire', amt: r.armor, sec: r.secs, src: h.id, name: SKILLS.feralfire.name, icon: SKILLS.feralfire.icon }); K.threat('feralfire', x); emit(st, { t: 'debuff', tgt: x.id }); }
      return true;
    };
    return K;
  }
  /* Медведь: Неистовое восстановление → Исступление, пока ярости нет → враги, которые бьют не медведя (танк): Вызывающий рев, Рык → заклинатель:
     Звериная атака, Оглушить → Устрашающий рев → Волшебный огонь → Размах по группе → Трепка. */
  function bearTurn(st, h, foes, others) {
    const K = feralKit(st, h, foes, others), sk = K.sk, R = K.R, T = K.T, tank = h.role === 'tank', t = tank ? tankTarget(st, h) : focusEnemy(st);
    const attackers = foes.filter(function (e) { return e.aggro === h.id && !heldOff(e); }), loose = foes.filter(function (e) { return e.aggro && e.aggro !== h.id && !e.mcAgg && !heldOff(e); }).sort(function (a, b) { return b.atk - a.atk; });
    if (sk('regen') && attackers.length && pct(h) < FERAL_CLASSIC.regenHp && h.rage >= 20) { const r = R('regen'), f = { kind: 'furyregen', perSec: r.perSec, heal: r.heal, sec: r.secs, desc: 'ярость переходит в здоровье' }; use(st, h, 'regen'); K.self('regen', f); druidRegenTick(st, h, Object.assign({ name: SKILLS.regen.name }, f), turnLeft(h)); return; }
    if (sk('bearenrage') && h.rage < 20 && pct(h) > FERAL_CLASSIC.enrageHp && K.lives(t)) { /* 5229: 20 ярости за 10 с, броня −27% (лютый медведь −16%) */
      const r = R('bearenrage'), per = r.gain / r.secs; use(st, h, 'bearenrage'); gainRage(h, per * turnLeft(h) + 5 * (T.impenrage || 0), 'enrage'); /* Улучшенное исступление (17079, 17082): +5/10 сразу */
      K.self('bearenrage', { kind: 'ragegen', per: per, sec: r.secs }); K.self('bearenrage', { kind: 'armorpct', amt: -(h.form === 'direbear' ? r.cutDire : r.cut) / 100, sec: r.secs, name: SKILLS.bearenrage.name + ': броня' }); return;
    }
    if (tank && loose.length > 2 && sk('challroar')) { use(st, h, 'challroar'); (h.longUsed = h.longUsed || {}).challroar = true; doTaunt(st, h, 'challroar', null, R('challroar').secs); return; }
    if (tank && loose.length && sk('roar')) { use(st, h, 'roar'); doTaunt(st, h, 'roar', loose[0], R('roar').secs); return; }
    const caster = foes.filter(function (e) { return !e.boss && enemyCaster(e) && !hasEff(e, 'silence') && !hasEff(e, 'stun') && !heldOff(e); }).sort(function (a, b) { return b.atk - a.atk; })[0];
    if (caster && sk('bearcharge')) { use(st, h, 'bearcharge'); if (K.strike('bearcharge', caster) && caster.hp > 0) { addEffect(caster, { kind: 'silence', sec: R('bearcharge').secs, src: h.id, name: SKILLS.bearcharge.name, icon: SKILLS.bearcharge.icon }); addEffect(caster, { kind: 'root', sec: R('bearcharge').secs, src: h.id, name: SKILLS.bearcharge.name, icon: SKILLS.bearcharge.icon }); emit(st, { t: 'debuff', tgt: caster.id }); } return; }
    const daze = caster || (attackers.length && pct(h) < FERAL_CLASSIC.bashHp && attackers.filter(function (e) { return !stunImmune(e) && !hasEff(e, 'stun'); }).sort(function (a, b) { return b.atk - a.atk; })[0]);
    if (daze && sk('bash')) { use(st, h, 'bash'); if (K.strike('bash', daze) && daze.hp > 0) meleeStun(st, h, daze, R('bash').stun + 0.5 * (T.brutalimpact || 0), 'control', SKILLS.bash.name, SKILLS.bash.icon); return; }
    if (sk('demoroar')) { /* 99…: сила атаки врагов −N, 30 с — как Деморализующий крик воина (220) */
      const r = R('demoroar'), ap = Math.round(CLASSIC.rankAmount(r.ap, h.level) * (1 + 0.08 * (T.feralaggr || 0))), weak = foes.filter(function (e) { const f = e.effects.find(function (x) { return x.kind === 'demo'; }); return !heldOff(e) && (e.meleeAP || 0) > 0 && K.lives(e) && (!f || f.ap < ap); });
      if (attackers.length && weak.length) { use(st, h, 'demoroar'); weak.forEach(function (e) { if (!skillLands(st, h, e, 'magic', 'demoroar') || !shoutOn(e, 'demo', { kind: 'demo', ap: ap, sec: r.secs, src: h.id, name: SKILLS.demoroar.name, icon: SKILLS.demoroar.icon, desc: '−' + ap + ' к силе атаки ближнего боя' })) return; K.threat('demoroar', e); emit(st, { t: 'debuff', tgt: e.id }); }); return; }
    }
    if (K.faerie(t)) return;
    const near = freeFoes(st);
    if (near.length > 1 && !shackleUp(st) && sk('swipe') && (!tank || near.length > 2 || h.lastMainRageSkill !== 'swipe')) { use(st, h, 'swipe'); [t].concat(near.filter(function (e) { return e !== t; })).slice(0, R('swipe').targets).forEach(function (e) { if (e.hp > 0) damage(st, h, e, 1, { skill: 'swipe', type: 'phys' }); }); return; }
    if (sk('maul')) { use(st, h, 'maul'); K.strike('maul', t); }
  }
  /* Кошка: первый удар из Крадущегося зверя (со спины) → Попятиться → Волшебный огонь → завершающие (Свирепый укус добивает или при 5 приёмах,
     Разорвать — пока цель проживёт кровотечение) → приёмы серии: Полоснуть за спиной, Глубокая рана, Когти; не хватает энергии — ждёт тик. */
  function catTurn(st, h, foes, others) {
    comboTurn(h, foes);
    const K = feralKit(st, h, foes, others), sk = K.sk, has = K.has, R = K.R, T = K.T, t = comboTarget(st, h), C = FERAL_CLASSIC;
    const go = function (s) { if (canPayEnergy(h, s)) return !h.cd[s] && use(st, h, s); h.wantEnergy = energyCost(h, s); return false; };
    if (heroHidden(h)) {
      const from = h.clock || 0, open = has('pounce') && !others.length && !stunImmune(t) && !bleedImmune(t) ? 'pounce' : ['ravage', 'shred', 'claw'].find(has);
      if (open !== 'pounce' && sk('tigersfury') && !hasEff(h, 'tfury') && h.energy >= energyCost(h, 'tigersfury') + energyCost(h, open)) { const r = R('tigersfury'); use(st, h, 'tigersfury'); K.self('tigersfury', { kind: 'tfury', amt: r.dmg, sec: r.secs, desc: 'урон ударов +' + r.dmg }); return; }
      if (!go(open)) return;
      if (K.strike(open, t) && open === 'pounce' && t.hp > 0) { const r = R('pounce'); K.bleed('pounce', t, r.over, r.dur); meleeStun(st, h, t, r.stun + 0.5 * (T.brutalimpact || 0), 'control', SKILLS.pounce.name + ': оглушение', SKILLS.pounce.icon); }
      hiddenWhites(st, h, from); return;
    }
    const attackers = foes.filter(function (e) { return e.aggro === h.id && !heldOff(e) && !stunned(e); });
    if (attackers.length && others.some(function (x) { return x.role === 'tank'; }) && sk('cower')) { const x = attackers[0]; use(st, h, 'cower'); if (K.strike('cower', x)) x.threat[h.id] = Math.max(0, (x.threat[h.id] || 0) + R('cower').threat); return; }
    if (!hasEff(t, 'stun') && K.faerie(t)) return; /* оглушённого — сначала Полоснуть */
    const cp = comboOn(h, t), on = function (s) { return t.effects.some(function (f) { return f.skill === s && f.src === h.id; }); }, bleeds = !bleedImmune(t);
    if (cp) {
      const p = has('bite') && R('bite').points[cp - 1], spare = Math.max(0, h.energy - energyCost(h, 'bite')), ar = 1 - CLASSIC.armorReduction(armorAfterSunder(t), h.level);
      const bite = p ? ((p[0] + p[1]) / 2 + meleeAP(h) * cp * C.biteAp + spare * R('bite').perEnergy) * druidDmgMul(h, { skill: 'bite' }) * ar : 0;
      const rip = has('rip') && bleeds && !on('rip') ? R('rip').points[cp - 1] + meleeAP(h) * C.ripAp * Math.min(C.ripCp, cp) : 0;
      if (bite >= t.hp || (cp >= h.maxCp && bite && !(rip > bite && t.hp > 1.5 * rip))) { const extra = Math.max(0, h.energy - energyCost(h, 'bite')); if (go('bite') && K.strike('bite', t, { combo: cp, extraEnergy: extra }, true)) { h.energy = 0; if (h.cpTgt === t.id) h.cp = 0; } return; }
      if (rip && (cp >= h.maxCp || (!bite && cp > 2)) && t.hp > 1.5 * rip) { if (go('rip') && K.strike('rip', t, null, true)) { K.bleed('rip', t, rip, R('rip').secs); h.cp = 0; } return; }
    }
    const rk = has('rake') && R('rake'), rake = rk && bleeds && !on('rake') && t.hp > rk.hit + rk.tick * rk.secs / rk.period;
    const main = has('shred') && behindFoe(h, t) ? 'shred' : rake ? 'rake' : 'claw';
    if (go(main) && K.strike(main, t) && main === 'rake' && t.hp > 0) K.bleed('rake', t, rk.tick * rk.secs / rk.period, rk.secs);
  }
