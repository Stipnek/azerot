  /* ===== Ульты именных легенд (владелец 2026-12-30): раз за бой, с первой звезды, только у восьми героев HERO_NAMES_LEG (script-06/010); обычный
     герой, поднятый до легендарного повторами, ульты не имеет. partyArg передаёт legend: true. Само умение — наше (в Classic героев-спутников нет),
     звери и их числа — Classic; «Воскрешение» — ульта Утера в Warcraft III, «Большая охота» — имя наше. Применяет сам герой в свой ход; мана не тратится, занимает общую перезарядку. «Воскрешение» читается 10 с, как «Искупление» Classic: удары задерживают, оглушение и немота сбивают,
     сбитое не потрачено — Утер начинает заново (решение владельца 2026-12-30).
     Каждая: when(st, h) — цель или повод (null — ещё рано), run(st, h, что вернул when). */
  const ULTIMATE = Object.freeze({
    fallSec: 1, /* секунд после гибели, прежде чем Утер поднимает: смерть успевает случиться на экране */
    raise: 0.5, /* Утер: доля здоровья и маны поднятого — наше: 65–500 здоровья «Искупления» Classic вне боя хватает, а в бою это один удар */
    beasts: Object.freeze(['st_tiger', 'st_shadowmaw', 'st_lashtail']) /* звери заданий Экспедиции Эрнестуэя в Тернистой долине: тигр, пантера, ящер */
  });
  /* soundLike — своих звуков у ульт в Classic нет: звук ближайшего умения (script-06/175). */
  Object.assign(SKILLS, {
    ultraise: { name: 'Воскрешение', icon: '✨', cd: 0, cast: CLASSIC_SPELLS.redemption.ranks[0].cast, soundLike: 'layhands', text: 'Павший союзник встает с половиной здоровья и маны.' },
    ulthunt: { name: 'Большая охота', icon: '🐅', cd: 0, soundLike: 'pgrowl', text: 'Тигр, пантера и ящер из Тернистой долины дерутся за отряд до конца боя.' }
  });
  SKILL_SCHOOL.ultraise = 'holy'; /* немота и прерывание врага (165) сбивают каст, как любое заклинание Света */
  const ULTIMATES = {
    'paladin:holy': { skill: 'ultraise', when: function (st) { return ultFallen(st); }, run: ultRaise,
      say: 'Как только в бою пал союзник: танк, потом ты, потом лекарь, потом остальные. Читает 10 секунд и в это время не лечит; оглушение и немота сбивают заклинание, тогда начинает заново.', classic: 'Искупление паладина поднимает павшего только вне боя.' },
    'hunter:mm': { skill: 'ulthunt', when: function (st) { return alive(st.enemies).length ? true : null; }, run: ultHunt,
      say: 'В начале боя.', classic: 'Хеминг Эрнестуэй — охотник на крупную дичь: его экспедиция в Тернистой долине дает задания на тигров, пантер и ящеров.' }
  };
  function ultimateOf(cls, spec) { return ULTIMATES[cls + ':' + spec] || null; }
  function ultimateUse(st, h) {
    const u = h.legend && !h.ultUsed && ultimateOf(h.cls, h.spec), mine = u && h.casting && h.casting.skill === u.skill;
    if (!u || h.hp <= 0 || stunned(h) || h.cd[u.skill] > 0 || mine && !h.castReady) return;
    const what = u.when(st, h); if (!what) { if (mine) castDrop(h); return; }
    if (h.casting && !mine) castDrop(h); if (h.chan) chanStop(st, h); /* лекарь читает заклинание за заклинанием: ради ульты бросает начатое, как игрок */
    if (h.clock >= TURN_SEC - 1e-9) return;
    try { if (!use(st, h, u.skill)) return; } catch (x) { if (x !== CAST_HOLD) throw x; log(st, h.name + ' читает «' + SKILLS[u.skill].name + '»', 'info'); return; } /* каст кончится в другом ходу; сбитый — начнёт заново */
    h.ultUsed = true; u.run(st, h, what);
  }
  function ultFallen(st) {
    const rank = function (u) { return u.role === 'tank' ? 0 : u.isMain ? 1 : u.role === 'heal' ? 2 : 3; };
    st.heroes.forEach(function (u) { u.fallen = u.hp > 0 ? 0 : (u.fallen || 0) + 1; }); /* ходов Утера с гибели */
    return st.heroes.filter(function (u) { return u.fallen > ULTIMATE.fallSec / TURN_SEC && !u.dummy; }).sort(function (a, b) { return rank(a) - rank(b); })[0] || null;
  }
  function ultRaise(st, h, u) {
    raiseHero(st, u, Math.round(u.maxHp * ULTIMATE.raise), Math.round((u.maxMana || 0) * ULTIMATE.raise));
    emit(st, { t: 'buff', tgt: u.id }); /* свет на поднятом */
    log(st, h.name + ': «' + SKILLS.ultraise.name + '» — ' + u.name + ' снова в бою', 'good');
  }
  /* Звери — тела питомца охотника уровня хозяина (createPet, 090; у всех семейств тело одно, модификаторы — кошки), с Укусом и Когтями, без Рыка: врагов держит танк.
     called — позванный: не питомец хозяина (hunterPet, 228) — его не лечат и не воскрешают. */
  function ultHunt(st, h) {
    ULTIMATE.beasts.forEach(function (key) {
      const p = createPet(st, h, 'cat'); p.called = key; p.name = ENEMIES[key].name; p.skills = p.skills.filter(function (s) { return s === 'pbite' || s === 'pclaw'; }); delete p.prowl;
    });
    emit(st, { t: 'call', src: h.id }); log(st, h.name + ': «' + SKILLS.ulthunt.name + '» — тигр, пантера и ящер вступают в бой', 'good');
  }
