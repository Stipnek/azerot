  function heroAct(st, h) {
    if (h.cls === 'warrior' && !h.pet && !h.dummy) return warriorTurn(st, h);
    if (h.cls === 'priest' && !h.pet && !h.dummy) return priestTurn(st, h); /* шаг 4: один ИИ жреца (225-priest-classic.js) */
    if (h.cls === 'paladin' && !h.pet && !h.dummy) return paladinTurn(st, h); /* паладин 1.12: один ИИ на все спеки (227-paladin-classic.js) */
    if (h.cls === 'warlock' && !h.pet && !h.dummy) return warlockTurn(st, h); /* чернокнижник 1.12 (Э7): один ИИ на все спеки и учебный набор (229-warlock-classic.js) */
    if (h.cls === 'hunter' && !h.pet && !h.dummy) return hunterTurn(st, h); /* охотник 1.12 (Э7): один ИИ на все спеки и учебный набор (228-hunter-classic.js) */
    if (h.cls === 'mage' && !h.pet && !h.dummy) return mageTurn(st, h); /* маг 1.12 (Э7): один ИИ на все спеки и учебный набор (226-mage-classic.js) */
    if (isRogue(h)) return rogueTurn(st, h); /* разбойник 1.12 (Э7): один ИИ на все спеки и учебный набор (224-rogue-classic.js) */
    if (druidClassic(h) && (druidBackup(st, h) || druidCrowdBear(st, h))) return; /* подстраховка и медведь против толпы (221) */
    if (druidClassic(h)) return h.beast ? feralTurn(st, h) : druidTurn(st, h); /* друид 1.12 (Э7): медведь и кошка — 221-druid-feral.js, заклинатель и лекарь — 223-druid-classic.js */
  }
  /* Подлечивание не-лекарем (владелец 2026-12-05: «если он не хил, но может хилить … видит, что кто-то проседает, накидывает на него хил,
     чтобы сохранить команду»). Как в Classic, Свет небес у паладина и Целительное прикосновение у друида — с 1 уровня в любом спеке.
     Сила лечения паладина не-лекаря — от силы лечения спека-лекаря ×0,7 (как самолечение жреца Тьмы); лечат priestTurn, paladinTurn, druidTurn. */
  /* Владелец 2026-12-09/10: лекарь просчитывает урон до своего следующего хода. Очередь ходов (turnOrder) — до хода лекаря: каждый враг,
     который успеет ходить (не оглушён, не подходит), бьёт свою цель на оценку удара (атака, слабость, броня, стойка, разница уровней, ×margin
     на разброс и криты); тики вражеских DoT на героях. Лечить нужно, если по прогнозу союзник окажется ниже HEAL_AI.pct ХП (щит учтён);
     иначе лекарь бьёт или контролит (жрец, паладин, друид). Порог 50% — вариант по умолчанию (владелец 2026-12-10, «да»). */
  const HEAL_AI = { pct: 0.5, margin: 1.15, look: 24 * ROUND_TURNS };
  function enemyHitGuess(st, e, t) {
    const phys = (e.type || 'phys') !== 'magic';
    let a = e.atk * HEAL_AI.margin;
    const wk = e.effects.find(function (f) { return f.kind === 'weak'; }); if (wk) a *= 1 - (wk.amt || 0.15);
    if (phys) a *= demoShare(e); /* Деморализующий крик (220) */
    if (phys) a *= 1 - Math.min(0.75, Math.max(0, (t.armorValue ? CLASSIC.armorReduction(armorAfterSunder(t), unitLevel(e)) : 0) + (t.armor || 0))); /* броня Classic, как в damage() */
    if (t.stanceTaken) a *= t.stanceTaken;
    return a;
  }
  function healForecast(st, h) {
    const inc = {}, add = function (id, v) { inc[id] = (inc[id] || 0) + v; };
    const order = turnOrder(st, HEAL_AI.look); let own = 0; /* прогноз — на круг вперёд: каст лечения длиннее хода */
    for (let i = 0; i < order.length; i++) {
      const u = byId(st, order[i]); if (u === h) { if (++own >= ROUND_TURNS) break; continue; } if (!u || u.hp <= 0) continue;
      if (u.side === 'enemy') {
        if (u.effects.some(function (f) { return f.kind === 'stun'; }) || u.approach > 0) continue;
        const t = u.aggro ? byId(st, u.aggro) : null; if (!t || t.hp <= 0 || t.side !== 'hero') continue;
        add(t.id, enemyHitGuess(st, u, t));
      } else u.effects.forEach(function (f) { const src = f.kind === 'dot' && f.src ? byId(st, f.src) : null; if (src && src.side === 'enemy') add(u.id, src.atk * (f.mult || 0.3)); });
    }
    return inc;
  }
  /* Доля ХП союзника к следующему ходу лекаря по прогнозу (щит поглощает). */
  function healAfter(x, inc) { const sh = x.effects.reduce(function (a, f) { return a + (f.kind === 'shield' ? f.amt || 0 : 0); }, 0); return (x.hp + sh - Math.max(0, (inc[x.id] || 0))) / x.maxHp; }
  function healNeedy(st, h, list) { const inc = healForecast(st, h); return list.filter(function (x) { return x.hp > 0 && healAfter(x, inc) < HEAL_AI.pct; }).sort(function (a, b) { return healAfter(a, inc) - healAfter(b, inc); }).map(function (x) { return { x: x, after: healAfter(x, inc), inc: inc[x.id] || 0 }; }); }
  /* Лекарь, пока танк жив (владелец 2026-12-30: «раскидывать хотки, сначала смотреть, как идёт отхил», «танка держать главное… потерять дд — терпимо»): лечить —
     когда здоровье уже ниже R.big, а прогноз вместе с идущим лечением по времени (R.look секунд) ниже порога: танк и сам лекарь — R.tank, остальные — R.other и
     только при запасе маны R.spare; маны почти полный запас (R.dps) — бойца раньше, чем бить (HEAL_AI.pct). Первым танк, потом лекарь. Числа — у класса (heal). */
  function tankOf(list) { return list.find(function (a) { return a.role === 'tank' && a.hp > 0 && !a.pet && !a.dummy; }); }
  function tankNeedy(st, h, list, R) {
    const inc = healForecast(st, h), tank = tankOf(list), main = function (x) { return x === tank ? 2 : x === h ? 1 : 0; };
    const soon = function (x) { return healAfter(x, inc) + x.effects.reduce(function (a, f) { return a + (f.kind === 'hot' ? f.perSec * Math.min(f.sec, R.look) : 0); }, 0) / x.maxHp; };
    return list.filter(function (x) { return x.hp > 0 && x.hp / x.maxHp < R.big && (main(x) || h.mana > h.maxMana * R.spare); }).map(function (x) { return { x: x, after: soon(x), inc: inc[x.id] || 0 }; })
      .filter(function (n) { return n.after < (main(n.x) ? R.tank : h.mana >= h.maxMana * R.dps ? HEAL_AI.pct : R.other); }).sort(function (a, b) { return main(b.x) - main(a.x) || a.after - b.after; });
  }
  const OFF_HEAL = { pct: 0.4, ddHeal: 0.7, spec: { paladin: 'holy' }, mul: { holylight: 2.2 } };
  function offHealSetup(st, opts) {
    st.heroes.forEach(function (h, i) {
      if (h.pet || h.dummy || h.role === 'heal' || h.healPow || !OFF_HEAL.spec[h.cls]) return;
      if (!h.skills.some(function (s) { return OFF_HEAL.mul[s]; })) return;
      const p = opts.party[i] || {};
      h.healPow = heroStats(h.cls, OFF_HEAL.spec[h.cls], h.level, p.statBonuses).rawHeal * OFF_HEAL.ddHeal * (h.primaryMultiplier || 1);
    });
  }

