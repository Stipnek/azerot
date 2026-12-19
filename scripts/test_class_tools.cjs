'use strict';
// Classic class tools added after the 2026-11-27 class audit: whole-fight effects by own level, not in the neutral training kit.
const assert = require('node:assert/strict');
const B = require('./lib_engine_load.cjs')();
const kinds = (cls, spec, level, extra) => B.createBattle({ encounter: 'cl_watch1', level: 24, main: cls, seed: 3, party: [Object.assign({ cls, spec, level, main: true }, extra || {})] }).heroes[0].effects.map(e => e.kind).join(',');
// Paladin 1.12 (owner 2026-12-05): Righteous Fury (16, Protection as tank), auras (one per paladin) and Parry (8) replace the old class tools; the seal is put on before the pull (pseal).
assert.equal(kinds('paladin', 'prot', 16).split(',').sort().join(','), 'aura,pseal,rf', 'Protection paladin: Righteous Fury from 16 and an aura');
assert.equal(kinds('paladin', 'prot', 15).split(',').sort().join(','), 'aura,pseal', 'Righteous Fury not before 16');
assert.equal(kinds('paladin', 'holy', 1).split(',').sort().join(','), 'aura,pseal', 'Holy paladin: Devotion Aura and Seal of Righteousness from 1');
// Э7 mage 1.12 (owner 2026-12-18): the invented battle-start Mana Shield is gone; Arcane Intellect and the armor of the spec and level
// (Frost Armor 1, Ice Armor 30, Mage Armor 34 for Fire and Arcane) are the whole fight; Mana Shield is a trainer spell (part 2).
assert.equal(JSON.stringify(B.CLASS_TOOLS), '{}', 'no invented class tools left');
// Dampen Magic (owner 2026-12-19): cl_watch1 has a Skeletal Mage (frost) and no healer — the mage puts Dampen Magic on before the fight.
assert.equal(kinds('mage', 'arcane', 19).split(',').sort().join(','), 'arcint,armor,magicmod', 'Arcane mage 19: Arcane Intellect, Frost Armor, Dampen Magic');
const armor = (spec, level) => B.createBattle({ encounter: 'cl_watch1', level: 24, main: 'mage', seed: 3, party: [{ cls: 'mage', spec, level, main: true }] }).heroes[0].effects.find(e => e.kind === 'armor').name;
assert.equal(armor('arcane', 29), B.SKILLS.frostarmor.name);
assert.equal(armor('frost', 30), B.SKILLS.icearmor.name);
assert.equal(armor('fire', 34), B.SKILLS.magearmor.name);
assert.equal(armor('frost', 40), B.SKILLS.icearmor.name, 'Frost keeps Ice Armor');
assert.equal(kinds('paladin', 'ret', 20).split(',').sort().join(','), 'aura,pseal', 'Retribution: only the aura, no Righteous Fury');
console.log('class tools ok');
