'use strict';
// The party of the balance simulators, one for all of them: built as the game builds it (partyArg, src/scripts/script-06/180-battle-start.js).
// The main hero wears a set of its level with its weapons and the type of the weapon in hand; below 10 the training kit, from 10 the talent
// line of the companions. A companion always has an `outfit` (its rarity; green when not said: nobody plays with a grey party, owner 2026-12-30): without it the engine takes a naked fighter without a weapon.
// Usage: const P = require('./lib_sim_party.cjs')(B); P.hero(cls, spec, level, gear) and P.companion(cls, spec, level, rarity), gear - a set of lib_reference_gear (what quests and vendors gave) or P.green (the full green set of the level).
module.exports = function simParty(B) {
  const S10 = B.specTalents.CONFIG.specLevel, RACE = { druid: 'nelf', hunter: 'dwarf' }, PET = { hunter: 'wolf', warlock: 'imp' };
  const roleOf = (cls, spec, L) => L < S10 ? 'dd' : B.CLASSES[cls].specs[spec].role;
  const talentsOf = (cls, spec, L) => cls === 'warrior' && spec === 'arms' ? { proto: 'arms', integratedArms: true, talents: B.armsIntegrated.line(L) } : (r => r ? { talents: r.line(L) } : {})(B.specTalents.rules(cls, spec));
  function hero(cls, spec, L, gear) {
    if (L < S10) spec = B.CLASSES[cls].def;
    const weapons = gear.weapons(cls, spec, L);
    return Object.assign({ cls, spec, level: L, main: true, race: RACE[cls] || 'human', pet: PET[cls], statBonuses: gear.bonuses(cls, spec, L), gearLevel: gear.level(cls, spec, L), weapons, weapon: weapons.main ? weapons.main.weaponType : null }, L < S10 ? { neutralTraining: true } : talentsOf(cls, spec, L));
  }
  // The full green Classic set of the level, given to the main hero as his own items (so the engine compares the companions' outfits with it), power of spells included.
  const greenOf = (cls, spec, L) => B.companionOutfit(cls, spec, L, 1, 1, null);
  const green = {
    bonuses(cls, spec, L) { const o = greenOf(cls, spec, L); return Object.assign({}, o.bonuses, o.power ? { spellDamage: { all: o.power.dmg }, healing: o.power.heal } : {}); },
    weapons(cls, spec, L) { return Object.fromEntries(Object.entries(greenOf(cls, spec, L).weapons).filter(x => x[1])); },
    level: (cls, spec, L) => L / B.gearRatio(L, L), // the item level of the greens of the level
  };
  // The set of another specialization of the class: a healer in the leather of the bear.
  const wornAs = (gear, other) => ({ bonuses: (c, s, L) => gear.bonuses(c, other, L), weapons: (c, s, L) => gear.weapons(c, other, L), level: (c, s, L) => gear.level(c, other, L) });
  function companion(cls, spec, L, rarity) {
    return Object.assign({ cls, spec, level: L, main: false, outfit: rarity === undefined ? 1 : rarity, race: RACE[cls] || 'human', pet: PET[cls] }, cls === 'warrior' && spec === 'arms' ? { proto: 'arms', integratedArms: true } : {});
  }
  // A party of `size` around the hero: a tank and a healer when the hero is neither, then damage dealers.
  function party(cls, spec, L, size, gear, rarity) {
    const role = roleOf(cls, spec, L), out = [hero(cls, spec, L, gear)], add = (c, s) => { if (out.length < size) out.push(companion(c, s, L, rarity)); };
    if (role !== 'tank') add('warrior', 'prot');
    if (role !== 'heal') add('priest', 'holy');
    add('mage', 'fire'); add('rogue', 'combat'); add('hunter', 'mm');
    return out;
  }
  // The kills of a quest fight as xpFor counts them (`xpMult` is not read since 2026-12-10: such an encounter gave the whole quest for every enemy).
  const kills = (enc, enemies) => Object.assign({}, enc, { kills: enemies.map(key => B.foeKill(enc, key)) });
  return { green, wornAs, hero, companion, party, kills, roleOf, talentsOf, RACE, PET, S10 };
};
