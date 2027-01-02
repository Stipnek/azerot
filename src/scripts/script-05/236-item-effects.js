  /* Особые эффекты надетых вещей (Classic 1.12, procs вещи — scripts/build_item_bonuses.py; постоянные числа — src/core/item-bonuses.js, 060 и 110).
     «При попадании»: после каждого удара этой рукой — шанс скорость оружия × раз в минуту / 60 (VMaNGOS Player::CastItemCombatSpell), у большинства раз в
     минуту. Прямой урон и яд — свой бросок попадания, без силы заклинаний; крит — как у вида заклинания: магия — критом заклинаний, удар — критом оружия,
     стрела — без крита. В облике зверя оружие не действует. «Когда вас ударили» — шанс на каждый удар врага. */
  function weaponStrikes(h, opt) { /* сколько ударов каждой рукой в этом событии урона: у стреляющего — выстрелы дальним */
    const c = h.classic, ranged = c.ranged && (h.cls === 'hunter' ? hunterShoots(h, opt) : c.shoots);
    if (ranged) return { ranged: opt.auto ? (opt.secs === undefined ? TURN_SEC : opt.secs) * (h.cls === 'hunter' ? hunterHaste(h) : 1) / c.ranged.speed : 1 };
    return rogueStrikes(h, opt);
  }
  function itemStrikes(st, h, tgt, opt) {
    const c = h.classic; if (c.form || !['main', 'off', 'ranged'].some(function (k) { return c[k] && c[k].procs; })) return;
    const n = weaponStrikes(h, opt);
    Object.keys(n).forEach(function (hand) {
      const w = c[hand], x = n[hand]; if (!w || !w.procs || !(x > 0) || (hand === 'main' && disarmed(h))) return;
      const k = Math.floor(x + 1e-9), hits = k + (x - k > 1e-9 && st.rnd() < x - k ? 1 : 0);
      for (let i = 0; i < hits; i++) w.procs.forEach(function (p) { if (tgt.hp > 0 && st.rnd() < (p.ppm ? w.speed * p.ppm / 60 : p.chance / 100)) itemProc(st, h, tgt, p); });
    });
  }
  function itemProc(st, h, tgt, p) {
    const magic = p.school !== 'phys', base = { src: h.id, name: p.name, icon: '🗡️', gear: true };
    const hit = { type: magic ? 'magic' : 'phys', school: p.school, noDodge: true, extra: true, hitBonus: -(h.hitBonus || 0) }; /* меткость талантов — у ударов самого героя */
    if (p.swings) for (let i = 0; i < p.swings && tgt.hp > 0; i++) damage(st, h, tgt, 1, { type: 'phys', auto: true, extra: true, secs: mainSpeed(h) * swingSlowOf(h) / rogueHaste(h), fx: p.name });
    if (p.min) { if (!damage(st, h, tgt, 1, Object.assign({ flat: p.min + st.rnd() * (p.max - p.min), noCrit: p.cls !== 1 && p.cls !== 2, fx: p.name }, hit))) return; }
    else if (!p.swings && !st.test && st.rnd() < missChance(h, tgt, hit.type, hit)) return;
    if (tgt.hp <= 0) return;
    const put = function (e) { addEffect(tgt, Object.assign({}, base, e)); emit(st, { t: 'debuff', tgt: tgt.id }); };
    if (p.over) put({ kind: 'dot', bleed: !magic, mult: 1, flat: p.over.total, dur: p.over.secs, sec: p.over.secs, school: p.school });
    if (p.armor) put({ kind: 'armorflat', amt: p.armor.amt, stacks: 1, sec: p.armor.secs });
    if (p.slow) put({ kind: 'slow', amt: 0, move: true, slowPct: p.slow.pct, sec: p.slow.secs, desc: 'Бег медленнее на ' + p.slow.pct + '%' });
    if (p.interrupt && enemyCaster(tgt)) put({ kind: 'silence', sec: p.interrupt });
  }
  /* Урон в секунду эффектов «при попадании» оружия, которым боец бьёт, — для прогноза «лучше надетого» (script-06/020 heroForce). */
  function itemProcDps(h) {
    const c = h.classic, hands = c.form ? [] : (h.cls === 'hunter' || c.shoots) && c.ranged ? ['ranged'] : ['main', 'off'];
    return hands.reduce(function (sum, k) {
      const w = c[k]; return sum + (w && w.procs || []).reduce(function (a, p) {
        const blow = p.swings && c.main ? CLASSIC.weaponHit(c.main, meleeAP(h), false) : null, amt = (p.min ? (p.min + p.max) / 2 : 0) + (p.over ? p.over.total : 0) + (blow ? p.swings * (blow.min + blow.max) / 2 : 0);
        return a + amt * (p.ppm ? p.ppm / 60 : p.chance / 100 / w.speed);
      }, 0);
    }, 0);
  }
  /* Врага, ударившего героя (физический удар, damage 120): урон ему или щит на герое. */
  function itemStruck(st, h, e, opt) {
    const list = h.classic && h.classic.gear && h.classic.gear.struck; if (!list) return;
    const n = opt.blow ? 1 : Math.max(1, Math.round(atkSwings(e)));
    list.forEach(function (p) {
      for (let i = 0; i < n && e.hp > 0 && h.hp > 0; i++) {
        if (st.rnd() >= p.chance / 100) continue;
        const base = { src: h.id, name: p.name, icon: '🛡️', gear: true };
        if (p.min) damage(st, h, e, 1, { flat: p.min + st.rnd() * (p.max - p.min), type: 'magic', school: p.school, refl: true, noCrit: true, fx: p.name });
        if (p.thorns) addEffect(h, Object.assign({ kind: 'reflect', flat: p.thorns.amt, meleeOnly: true, dtype: 'magic', school: p.school, sec: p.thorns.secs }, base));
        if (p.resist) addEffect(h, Object.assign({ kind: 'fresist', schools: [p.resist.school], amt: p.resist.amt, sec: p.resist.secs }, base));
        if (p.thorns || p.resist) emit(st, { t: 'buff', tgt: h.id });
      }
    });
  }
  /* Числа «Если на персонаже», которые движок держит у бойца рядом с талантами (createBattle, 110 — после всех талантов): защита +1 — по 0,04% к
     парированию и блоку и столько же от крита врага (уклонение — classicHero, промах врага — missChance; VMaNGOS Unit::GetUnitParryChance…). */
  function itemDefenseSetup(st) {
    st.heroes.forEach(function (h) {
      const g = h.classic && h.classic.gear; if (!g || !(g.defense || g.blockChance)) return;
      const d = (g.defense || 0) * CLASSIC.DEFENSE_POINT;
      if (d && h.parryBase) h.parryBase += d;
      if (d) h.critCut = (h.critCut || 0) + d;
      h.blockBonus = (h.blockBonus || 0) + d + (g.blockChance || 0) / 100;
    });
  }
  /* Здоровье за 5 секунд от вещей — и в бою (VMaNGOS Player::RegenerateHealth); дробное копится. */
  function itemHealthTick(u) {
    const g = u.classic && u.classic.gear; if (!g || !g.healthPer5 || u.hp <= 0 || u.hp >= u.maxHp) return;
    const x = (u.hpCarry || 0) + g.healthPer5 * CLASSIC.TURN_SECONDS / 5, n = Math.floor(x + 1e-9);
    u.hpCarry = x - n; u.hp = Math.min(u.maxHp, u.hp + n);
  }
  /* Сила атаки вещей против вида существ — только в ударе оружием по такому врагу; урон против животных («с символом зверобоя») — к каждому удару. */
  function itemApVs(h, tgt, ranged) { const v = h.classic.gear && h.classic.gear[ranged ? 'rangedAttackPowerVs' : 'attackPowerVs']; return v && tgt && v[creatureOf(tgt)] || 0; }
  function itemDamageVs(h, tgt) { const v = h.classic && h.classic.gear && h.classic.gear.damageVs; return v && tgt && v[creatureOf(tgt)] || 0; }
  /* Урон против животных в заклинании — с тем же коэффициентом, что сила заклинаний. */
  function itemSpellVs(h, tgt, skill, key) {
    const n = itemDamageVs(h, tgt); if (!n || !skill) return 0;
    const a = spellParts(h.cls, skill, h.level, { dmg: n, heal: 0 })[key], b = spellParts(h.cls, skill, h.level)[key]; return a && b ? a.ref - b.ref : 0;
  }
