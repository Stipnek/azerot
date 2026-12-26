(function itemBonusesCore() {
  /* Что дают надетые вещи — одно место сложения для боя, окна героя, подсказок, совета «лучше надетого» и симуляций (владелец 2026-12-25: «вещи,
     которые ничего не делают»). Числа вещи — Classic 1.12, src/generated/quest-data.json и свойства world-loot.json (scripts/build_item_bonuses.py):
     белые числа (STATS), блок и щит, resist, bonus («Если на персонаже»), procs («При попадании» и «Когда вас ударили»). */
  const STATS = Object.freeze(['armorFlat', 'stamina', 'strength', 'agility', 'intellect', 'spirit']);
  const HANDS = Object.freeze([['mainhand', 'main'], ['offhand', 'off'], ['ranged', 'ranged']]);
  /* Числа складываются, вложенные ({fire: 5}) — по ключам. */
  function put(out, more) {
    Object.keys(more || {}).forEach(function (k) { const v = more[k]; if (v && typeof v === 'object') out[k] = put(Object.assign({}, out[k]), v); else out[k] = (out[k] || 0) + v; });
    return out;
  }
  /* Сумма вещей: { armorFlat, stamina…, block, shield, resist, attackPower…, struck: [срабатывания, когда героя ударили] }. */
  function sum(items) {
    const out = {};
    items.forEach(function (i) {
      STATS.concat('block').forEach(function (k) { if (i[k]) out[k] = (out[k] || 0) + i[k]; });
      if (i.shield) out.shield = 1;
      put(out, i.bonus); if (i.resist) put(out, { resist: i.resist });
      (i.procs || []).forEach(function (p) { if (p.on === 'struck') out.struck = (out.struck || []).concat(p); });
    });
    return out;
  }
  /* Вещь со случайным свойством Classic: числа вещи и свойства вместе. */
  function withSuffix(base, suffix) {
    const out = Object.assign({}, base);
    STATS.forEach(function (k) { if (suffix[k]) out[k] = (base[k] || 0) + suffix[k]; });
    ['resist', 'bonus'].forEach(function (k) { if (suffix[k]) out[k] = put(put({}, base[k]), suffix[k]); });
    if (suffix.effects) out.effects = (base.effects || []).concat(suffix.effects);
    return out;
  }
  /* Оружие по рукам, как его берёт движок (classicWeapon, script-05/060): slots — { mainhand, offhand, ranged }. Вещь без чисел урона — не оружие. */
  function weapons(slots) {
    const out = {};
    HANDS.forEach(function (h) {
      const i = slots[h[0]]; if (!i || !i.weaponType || i.shield || !Array.isArray(i.dmg)) return;
      const w = out[h[1]] = { dmg: i.dmg.slice(), speed: i.speed, weaponType: i.weaponType, twoHand: !!i.twoHand }, procs = (i.procs || []).filter(function (p) { return p.on === 'hit'; });
      if (procs.length) w.procs = procs;
    });
    return out;
  }
  /* Сила заклинаний и лечения вещей: { dmg — любой школы, heal, school: { fire: n } }; нет — null. */
  function spellPower(b) {
    const s = b && b.spellDamage, heal = b && b.healing || 0; if (!s && !heal) return null;
    const school = Object.assign({}, s); delete school.all;
    return { dmg: s && s.all || 0, heal: heal, school: school };
  }
  /* Навык оружия этого вида от вещей: у двуручных топоров, мечей и дробящего навык свой. */
  function weaponSkill(b, item) {
    const s = b && b.weaponSkill; if (!s || !item) return 0;
    return s[item.weaponType + (item.twoHand && ['axe', 'sword', 'mace'].indexOf(item.weaponType) !== -1 ? '2h' : '')] || 0;
  }
  /* Строки сравнения двух вещей: [название, число, единица]. */
  const NAMES = { armorFlat: 'Броня', stamina: 'Выносливость', strength: 'Сила', agility: 'Ловкость', intellect: 'Интеллект', spirit: 'Дух' };
  const BONUS_NAMES = { attackPower: 'Сила атаки', rangedAttackPower: 'Сила атаки дальнего боя', crit: ['Крит', '%'], hit: ['Меткость', '%'], dodge: ['Уклонение', '%'], blockChance: ['Блок', '%'], defense: 'Защита', healing: 'Сила лечения',
    manaPer5: 'Мана за 5 с', healthPer5: 'Здоровье за 5 с' };
  const SCHOOL_NAMES = { all: '', holy: ' (свет)', fire: ' (огонь)', nature: ' (природа)', frost: ' (лёд)', shadow: ' (Тьма)', arcane: ' (тайная магия)' }, TYPE_NAMES = { beast: 'животных', undead: 'нежити' };
  const SKILL_NAMES = { sword: 'мечи', axe: 'топоры', dagger: 'кинжалы', axe2h: 'двуручные топоры', mace2h: 'двуручное дробящее' }, RESIST_NAMES = { fire: 'огню', frost: 'льду', nature: 'природе', shadow: 'Тьме', arcane: 'тайной магии' };
  function diff(item, worn) {
    const a = sum([item]), b = sum([worn]), rows = [], push = function (name, x, y, unit) { const d = (x || 0) - (y || 0); if (d) rows.push([name, d, unit || '']); };
    const part = function (key, names, text) { Object.keys(names).forEach(function (k) { push(text(names[k]), a[key] && a[key][k], b[key] && b[key][k]); }); };
    STATS.forEach(function (k) { push(NAMES[k], a[k], b[k]); });
    Object.keys(BONUS_NAMES).forEach(function (k) { const n = BONUS_NAMES[k]; if (k === 'rangedAttackPower' && (a[k] || 0) - (b[k] || 0) === (a.attackPower || 0) - (b.attackPower || 0)) return; push(Array.isArray(n) ? n[0] : n, a[k], b[k], Array.isArray(n) ? n[1] : ''); });
    part('spellDamage', SCHOOL_NAMES, function (n) { return 'Сила заклинаний' + n; });
    part('attackPowerVs', TYPE_NAMES, function (n) { return 'Сила атаки против ' + n; });
    part('damageVs', TYPE_NAMES, function (n) { return 'Урон против ' + n; });
    part('weaponSkill', SKILL_NAMES, function (n) { return 'Навык: ' + n; });
    const res = Object.keys(RESIST_NAMES), gap = res.map(function (k) { return (a.resist && a.resist[k] || 0) - (b.resist && b.resist[k] || 0); });
    if (gap[0] && gap.every(function (d) { return d === gap[0]; })) push('Все сопротивления', gap[0], 0); else part('resist', RESIST_NAMES, function (n) { return 'Сопротивление ' + n; });
    return rows;
  }
  return Object.freeze({ STATS: STATS, sum: sum, withSuffix: withSuffix, weapons: weapons, spellPower: spellPower, weaponSkill: weaponSkill, diff: diff });
})
