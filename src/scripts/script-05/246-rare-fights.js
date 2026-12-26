  /* Бои с редкими врагами (055): по одному на врага, ключ боя — ключ врага. Уровень, числа и умения — его собственные, Classic. Редкий (ранг 4) слабее
     элиты — бой в одиночку, редкий элитный — до трёх героев, как именная элита заданий. kills — опыт за убийство (xpFor, 040), задания здесь нет. look —
     враг того же вида: значок и запасные числа. */
  /* minions — кого редкий призывает (Прислужники Малатрома): враги без места на карте, боя и добычи. */
  Object.keys(RARE_DATA.minions).forEach(function (key) {
    const c = CLASSIC.creature(key), look = ENEMIES[RARE_DATA.minions[key].look];
    ENEMIES[key] = { name: c.nameRu, icon: look.icon, hp: look.hp, atk: look.atk, armor: look.armor, creature: c.type, boss: false, resist: c.resist || null, immune: null };
  });
  Object.keys(RARE_DATA.rares).forEach(function (key) {
    const r = RARE_DATA.rares[key], c = CLASSIC.creature(key), look = ENEMIES[r.look], immune = {};
    (r.immune || []).forEach(function (school) { immune[school] = true; });
    ENEMIES[key] = { name: c.nameRu, icon: look.icon, hp: look.hp, atk: look.atk, armor: look.armor, creature: c.type, boss: false, resist: c.resist || null, immune: r.immune ? immune : null };
    ENCOUNTERS[key] = { rare: true, name: c.nameRu, place: '', type: r.elite ? 'group' : 'solo', size: r.elite ? 3 : 1, level: c.maxLevel, ownLevels: true, elite: !!r.elite, enemies: [key],
      kills: [foeKill({ ownLevels: true, level: c.maxLevel }, key)], enrage: { after: r.elite ? 150 : 100, every: 10, step: 0.15 }, text: '', tip: '' };
  });
