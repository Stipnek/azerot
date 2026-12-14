'use strict';
// SLOT-01 PR 2 (owner 2026-12-11): the reference «full set of the level» for enemy tuning = the best items a hero of the class can really get
// in the game at that level: LOOT-01 quest rewards (QUEST_DATA loot, one item per choice, all fixed items) and the vendor's white gear.
// Also the class's PLAY-18 starter set. Not included: Deadmines boss items (LOOT-03 replaces them), random world drops (LOOT-05), old azerot quest-profile items (no longer rewards).
// Empty slots stay empty. A quest counts from its encounter level (the hero turns it in at about that level); an item also needs its required level.
// Items are worn with the game's own rules (script-06: canEquipQuestGear, gearKeyAllowed, dual wield, two-hand vs off hand) via equipGear.
// The set is chosen by local search on the engine's own numbers: maximise atk × hp / (1 − armor) of heroStats (or heal for a healer spec).
// Usage: const R = require('./lib_reference_gear.cjs')(B); R.bonuses(cls, spec, level) -> { armorFlat, stamina, strength, agility, intellect };
//        R.set(cls, spec, level) -> [{ key, id, name, quest }]
const vm = require('node:vm');
const L = require('./lib_engine_load.cjs');
module.exports = function referenceGear(B) {
  const source = L.source('src/scripts/script-06.txt');
  const cut = (a, b) => { const i = source.indexOf(a), j = source.indexOf(b, i); if (i < 0 || j <= i) throw new Error('reference gear: anchor ' + a); return source.slice(i, j); };
  const c = { B, S: { hero: null }, esc: s => String(s) };
  vm.createContext(c);
  vm.runInContext(cut('  function dmCatalogue(){', '  function dmGrant(') + cut('  const gearItems=', '  function hasMorbentsBane(') + cut('  const START_OUTFITS', '  function starterKitItems('), c);
  const items = vm.runInContext('gearItems', c), quests = vm.runInContext('QUEST_DATA', c).quests;
  const byId = new Map(items.map(i => [i.id, i]));
  const STATS = ['armorFlat', 'stamina', 'strength', 'agility', 'intellect'];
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
  for (const i of items) if (i.vendorGear && !i.noDamage) sources.push({ id: i.id, level: i.requiredLevel || 1, group: null, quest: 'vendor' }); // the vendor does not sell its weapons without damage (review 2026-12-14, K5)
  for (const i of items) if (i.starterKit) sources.push({ id: i.id, level: 1, group: null, quest: 'starter' }); // Classic starting outfits (STAT-01 E2v; the game's wear rules pick what the class wears)
  const statsOf = gear => { const o = {}; for (const id of Object.values(gear)) { const i = byId.get(id); for (const s of STATS) if (i[s]) o[s] = (o[s] || 0) + i[s]; } return o; };
  const value = (cls, spec, level, gear) => { const h = B.heroStats(cls, spec, level, statsOf(gear)), out = h.heal > h.atk ? h.heal : h.atk; return out * h.hp / (1 - h.armor); };
  const memo = new Map();
  function set(cls, spec, level) {
    const mk = cls + '/' + spec + '/' + level; if (memo.has(mk)) return memo.get(mk);
    const avail = sources.filter(s => s.level <= level && (byId.get(s.id).requiredLevel || 0) <= level);
    const hero = { cls, level, spec, items: {}, gear: {} };
    for (const s of avail) hero.items[s.id] = s.quest === 'vendor' ? 2 : 1; // quest rewards come once; a vendor item can be bought twice (dual wield)
    const groupOf = id => { const s = avail.find(x => x.id === id && x.group); return s ? s.group : null; };
    let best = value(cls, spec, level, hero.gear), changed = true, guard = 0;
    while (changed && guard++ < 20) {
      changed = false;
      for (const key of vm.runInContext('GEAR_SLOT_KEYS', c)) for (const s of avail) {
        const item = byId.get(s.id); if (!vm.runInContext('gearSlotKeysFor', c)(item).includes(key)) continue;
        const save = JSON.stringify(hero.gear);
        const g = s.group; if (g) for (const [k, id] of Object.entries(hero.gear)) if (k !== key && groupOf(id) === g) delete hero.gear[k];
        if (!c.equipGear(hero, item, key)) { hero.gear = JSON.parse(save); continue; }
        const v = value(cls, spec, level, hero.gear);
        if (v > best * 1.000001) { best = v; changed = true; } else hero.gear = JSON.parse(save);
      }
    }
    const out = Object.entries(hero.gear).map(([key, id]) => ({ key, id, name: byId.get(id).name, quest: (avail.find(s => s.id === id) || {}).group || (avail.find(s => s.id === id) || {}).quest }));
    memo.set(mk, out); return out;
  }
  function bonuses(cls, spec, level) { const g = {}; for (const r of set(cls, spec, level)) g[r.key] = r.id; return statsOf(g); }
  return { set, bonuses, sources, items: byId };
};
