'use strict';
// Classic class tools added after the 2026-11-27 class audit: whole-fight effects by own level, not in the neutral training kit.
const assert = require('node:assert/strict');
const B = require('./lib_engine_load.cjs')();
const kinds = (cls, spec, level, extra) => B.createBattle({ encounter: 'cl_watch1', level: 24, main: cls, seed: 3, party: [Object.assign({ cls, spec, level, main: true }, extra || {})] }).heroes[0].effects.map(e => e.kind).join(',');
// Paladin 1.12 (owner 2026-12-05): Righteous Fury (16, Protection as tank), auras (one per paladin) and Parry (8) replace the old class tools; the seal is put on before the pull (pseal).
assert.equal(kinds('paladin', 'prot', 16).split(',').sort().join(','), 'aura,pseal,rf', 'Protection paladin: Righteous Fury from 16 and an aura');
assert.equal(kinds('paladin', 'prot', 15).split(',').sort().join(','), 'aura,pseal', 'Righteous Fury not before 16');
assert.equal(kinds('paladin', 'holy', 1).split(',').sort().join(','), 'aura,pseal', 'Holy paladin: Devotion Aura and Seal of Righteousness from 1');
assert.equal(kinds('mage', 'arcane', 19), '', 'Mana Shield not before 20');
const st = B.createBattle({ encounter: 'cl_watch1', level: 24, main: 'mage', seed: 3, party: [{ cls: 'mage', spec: 'arcane', level: 20, main: true }] });
const sh = st.heroes[0].effects.find(e => e.kind === 'shield');
assert.ok(sh && sh.amt === Math.round(st.heroes[0].maxHp * B.CLASS_TOOLS['mage:arcane'].shield), 'Arcane: Mana Shield absorbs a share of max HP');
assert.equal(kinds('paladin', 'ret', 20).split(',').sort().join(','), 'aura,pseal', 'Retribution: only the aura, no Righteous Fury');
console.log('class tools ok');
