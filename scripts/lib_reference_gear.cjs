'use strict';
// SLOT-01 PR 2 (owner 2026-12-11): the reference «full set of the level» for enemy tuning = the best items a hero of the class can really get
// in the game at that level: LOOT-01 quest rewards (QUEST_DATA loot, one item per choice, all fixed items) and the vendor's gear.
// Also the class's PLAY-18 starter set. The loot of the dungeon bosses (LOOT-03) only with { dungeons: true }: one item per boss, from two levels below the dungeon (the sets
// for enemy tuning stay without it: at 18-20 the dungeon is not cleared yet). The loot of the ordinary enemies (LOOT-05)
// only as { drops: [{ id, level }] }: what one run really found (scripts/sim_player_path.cjs --loot).
// Empty slots stay empty. A quest counts from its encounter level (the hero turns it in at about that level); an item also needs its required level.
// Items are worn with the game's own rules (script-06: canEquipQuestGear, gearKeyAllowed, dual wield, two-hand vs off hand) via equipGear.
// The set is chosen by local search on the engine's own numbers: maximise atk × hp / (1 − armor) of heroStats (or heal for a healer spec).
// Usage: const R = require('./lib_reference_gear.cjs')(B); R.bonuses(cls, spec, level) -> { armorFlat, stamina, strength, agility, intellect, shield, block };
//        R.weapons(cls, spec, level) -> { main, off, ranged } as the engine takes them; R.set(cls, spec, level) -> [{ key, id, name, quest }]
const vm = require('node:vm');
const L = require('./lib_engine_load.cjs');
module.exports = function referenceGear(B, opts) {
  const source = L.source('src/scripts/script-06.txt');
  const cut = (a, b) => { const i = source.indexOf(a), j = source.indexOf(b, i); if (i < 0 || j <= i) throw new Error('reference gear: anchor ' + a); return source.slice(i, j); };
  const c = { B, S: { hero: null }, esc: s => String(s) };
  vm.createContext(c);
  vm.runInContext(cut('  const gearItems=', '  function hasMorbentsBane(') + cut('  const START_OUTFITS', '  function starterKitItems('), c);
  const items = vm.runInContext('gearItems', c), quests = vm.runInContext('QUEST_DATA', c).quests;
  for (const d of (opts && opts.drops) || []) vm.runInContext('suffixItem', c)(d.id);
  const byId = new Map(items.map(i => [i.id, i]));
  const STATS = ['armorFlat', 'stamina', 'strength', 'agility', 'intellect'];
  const GOODS = JSON.parse(require('node:fs').readFileSync(require('node:path').join(__dirname, '../src/generated/vendor-goods.json'), 'utf8'));
  // Copper a hero has earned by the level on the route of sim_player_path.cjs (quests, coins of the enemies, sold loot, all Classic; measured 2026-12-23, about 25 silver a level after 16).
  const EARNED = [0, 0, 44, 154, 247, 511, 644, 1776, 2567, 4552, 5951, 6742, 8558, 11413, 14311, 14837, 18042], earned = l => EARNED[l] || EARNED[16] + (l - 16) * 2500;
  const SPEND = 0.6; // the rest went into food, stones and what was worn before
  const isGear = i => !!(i && i.slot);
  // Sources: [{ id, level, group }] — group = quest key for a choice (one item per quest), null for fixed rewards and vendor items.
  const sources = [];
  for (const [k, q] of Object.entries(quests)) {
    if (!q.loot || k === 'dungeon') continue;
    const lvl = (q.enc && q.enc.level) || (B.ENCOUNTERS[k] && B.ENCOUNTERS[k].level);
    if (!Number.isFinite(lvl)) continue;
    for (const id of q.loot.choice) if (isGear(byId.get(id))) sources.push({ id, level: lvl, group: k });
    for (const [id] of q.loot.fixed) if (isGear(byId.get(id))) sources.push({ id, level: lvl, group: null, quest: k });
  }
  for (const [id, price] of Object.entries(GOODS)) sources.push({ id: +id, level: byId.get(+id).requiredLevel || 1, group: null, quest: 'vendor', price }); // LOOT-04: white Classic goods, within the hero's purse (SPEND)
  for (const i of items) if (i.starterKit) sources.push({ id: i.id, level: 1, group: null, quest: 'starter' }); // Classic starting outfits (STAT-01 E2v; the game's wear rules pick what the class wears)
  if (opts && opts.dungeons) for (const D of Object.values(B.DUNGEONS)) for (const boss of [...D.rooms, ...(D.optional || []).filter(k => !(D.rare || {})[k])].flatMap(k => B.DUNGEON_LOOT[k] || []))
    for (const [, , table] of (boss.loot.refs || []).filter(r => typeof r[2] !== 'string')) for (const [id] of (table.groups || []).flat()) if (isGear(byId.get(id))) sources.push({ id, level: D.level - 2, group: 'boss:' + boss.enemy });
  for (const d of (opts && opts.drops) || []) if (isGear(byId.get(d.id))) sources.push({ id: d.id, level: d.level, group: null, quest: 'drop' });
  const statsOf = gear => { const o = {}; for (const id of Object.values(gear)) { const i = byId.get(id); for (const s of STATS) if (i[s]) o[s] = (o[s] || 0) + i[s]; if (i.shield) { o.shield = 1; o.block = (o.block || 0) + (i.block || 0); } } return o; }; // E4b: a shield and its Classic block, as script-06 equipmentStats
  // Weapons as the game passes them to the engine (script-06 equippedWeapons): only items with Classic damage numbers.
  const weaponsOf = gear => { const o = {}; for (const [key, hand] of [['mainhand', 'main'], ['offhand', 'off'], ['ranged', 'ranged']]) { const i = byId.get(gear[key]); if (i && i.weaponType && !i.shield && Array.isArray(i.dmg)) o[hand] = { dmg: i.dmg.slice(), speed: i.speed, weaponType: i.weaponType, twoHand: !!i.twoHand }; } return o; };
  // STAT-01 (review 2026-12-14): a fighter without spells is valued by its Classic white damage per second (weapon + attack power / 14 x speed;
  // the off hand at half damage; a hunter by the ranged weapon), not by the old game attack number, which ignored weapon damage and picked
  // the vendor's weaponless stat sticks. Casters, healers (Holy paladin included) and feral druids (weapon damage does not count in a form) keep heroStats.
  const whiteDps = (cls, spec, level, gear) => {
    const ch = B.classicHero(cls, spec, level, statsOf(gear), undefined, weaponsOf(gear)), C = B.classic;
    const dps = (w, ap, mul) => { const x = C.weaponHit(w, ap); return (x.min + x.max) / 2 / (w ? w.speed : C.UNARMED.speed) * mul; };
    return cls === 'hunter' ? dps(ch.ranged, ch.rangedAP, 1) : dps(ch.main, ch.meleeAP, 1) + (ch.off ? dps(ch.off, ch.meleeAP, C.OFF_HAND_DAMAGE) : 0);
  };
  const value = (cls, spec, level, gear) => {
    const h = B.heroStats(cls, spec, level, statsOf(gear)), feral = cls === 'druid' && (spec === 'cat' || spec === 'bear');
    const melee = h.resource !== 'mana' && !feral || cls === 'hunter' || (cls === 'paladin' && h.role !== 'heal'); // Retribution and Protection paladins hit with the weapon
    const out = melee ? whiteDps(cls, spec, level, gear) : h.heal > h.atk ? h.heal : h.atk;
    return out * h.hp / (1 - h.armor);
  };
  const memo = new Map(), HANDS = ['mainhand', 'offhand', 'ranged'], ALL = vm.runInContext('GEAR_SLOT_KEYS', c), KEYS = HANDS.concat(ALL.filter(k => !HANDS.includes(k))); // money goes into the weapon first
  function set(cls, spec, level) {
    const mk = cls + '/' + spec + '/' + level; if (memo.has(mk)) return memo.get(mk);
    const avail = sources.filter(s => s.level <= level && (byId.get(s.id).requiredLevel || 0) <= level);
    const hero = { cls, level, spec, items: {}, gear: {} };
    for (const s of avail) hero.items[s.id] = s.quest === 'vendor' ? 2 : 1; // quest rewards come once; a vendor item can be bought twice (dual wield)
    const shieldOnly = cls === 'warrior' && spec === 'prot' && level >= B.specTalents.CONFIG.specLevel && avail.some(x => byId.get(x.id).shield && vm.runInContext('canEquipQuestGear', c)(hero, byId.get(x.id)));
    const groupOf = id => { const s = avail.find(x => x.id === id && x.group); return s ? s.group : null; };
    const prices = new Map(avail.filter(s => s.price).map(s => [s.id, s.price])), cost = gear => Object.values(gear).reduce((a, id) => a + (prices.get(id) || 0), 0), purse = earned(level) * SPEND;
    let best = value(cls, spec, level, hero.gear), changed = true, guard = 0;
    while (changed && guard++ < 20) {
      changed = false;
      for (const key of KEYS) for (const s of avail) {
        const item = byId.get(s.id); if (!vm.runInContext('gearSlotKeysFor', c)(item).includes(key)) continue;
        if (shieldOnly && (item.twoHand || (key === 'offhand' && !item.shield))) continue; // owner 2026-12-15 («да»): Protection wears a one-hander and a shield, as in Classic
        const save = JSON.stringify(hero.gear);
        const g = s.group; if (g) for (const [k, id] of Object.entries(hero.gear)) if (k !== key && groupOf(id) === g) delete hero.gear[k];
        if (!c.equipGear(hero, item, key)) { hero.gear = JSON.parse(save); continue; }
        if (s.price && cost(hero.gear) > purse) { hero.gear = JSON.parse(save); continue; }
        const v = value(cls, spec, level, hero.gear);
        if (v > best * 1.000001) { best = v; changed = true; } else hero.gear = JSON.parse(save);
      }
    }
    // Two one-handers: the greedy pass fills one hand at a time and cannot trade them — the better weapon belongs in the main hand (the off hand hits at half).
    if (hero.gear.mainhand && hero.gear.offhand && !byId.get(hero.gear.offhand).shield) {
      const g = Object.assign({}, hero.gear, { mainhand: hero.gear.offhand, offhand: hero.gear.mainhand }), slots = k => vm.runInContext('gearSlotKeysFor', c)(byId.get(g[k]));
      if (slots('mainhand').includes('mainhand') && slots('offhand').includes('offhand') && value(cls, spec, level, g) > best) hero.gear = g;
    }
    const out = Object.entries(hero.gear).map(([key, id]) => ({ key, id, name: byId.get(id).name, quest: (avail.find(s => s.id === id) || {}).group || (avail.find(s => s.id === id) || {}).quest }));
    memo.set(mk, out); return out;
  }
  const gearOf = (cls, spec, level) => { const g = {}; for (const r of set(cls, spec, level)) g[r.key] = r.id; return g; };
  function bonuses(cls, spec, level) { return statsOf(gearOf(cls, spec, level)); }
  function weapons(cls, spec, level) { return weaponsOf(gearOf(cls, spec, level)); }
  return { set, bonuses, weapons, sources, items: byId };
};
