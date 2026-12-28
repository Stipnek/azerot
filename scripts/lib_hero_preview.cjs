'use strict';
// The forecast of the hero (partyHeroes, script-06/110) for a vm fixture with script-06/020 up to hasMorbentsBane: the real engine builds the hero from the items he wears.
module.exports = function heroPreview(B, c, spec) {
  const vm = require('node:vm'), cls = () => c.S.hero.cls;
  return Object.assign(c, { B, liveBuffs: () => [], prepArg: () => undefined, specKey: () => spec || B.CLASSES[cls()].def, armsLoadout: () => ({}), partyHeroes: () => { c.previews = (c.previews || 0) + 1; return B.createBattle({ main: cls(), encounter: 'test', level: c.S.hero.level, seed: 1, preview: true,
    party: [{ cls: cls(), spec: c.specKey('me'), level: c.S.hero.level, main: true, key: 'me', statBonuses: vm.runInContext("equipmentStats('me')", c), weapons: vm.runInContext("equippedWeapons('me')", c),
      consumables: { buffs: c.liveBuffs().map(b => ({ id: b.id, name: b.name, use: b.use })) } }] }).heroes; } });
};
