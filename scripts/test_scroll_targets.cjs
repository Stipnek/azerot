'use strict';
// Scrolls of the slots go to whom they help most (owner 2026-12-30: «на хила инту или дух, на танка манускрипт выносливости»): scrollTarget (script-05/235) and startBuffs (script-06/184).
const vm = require('node:vm'), assert = require('node:assert/strict'), load = require('./lib_engine_load.cjs'), B = load(), source = load.source('src/scripts/script-06.txt');
const heroes = (...list) => B.createBattle({ party: list.map(([cls, spec], i) => ({ cls, spec, level: 30, main: !i, race: 'human' })), main: list[0][0], encounter: 'test', level: 30, seed: 1, preview: true }).heroes;
const to = (group, ...list) => list[B.scrollTarget(group, heroes(...list))][1];
const FIVE = [['mage', 'fire'], ['warrior', 'prot'], ['priest', 'holy'], ['rogue', 'combat'], ['paladin', 'ret']];
assert.deepEqual(['sta', 'armor', 'int', 'spi', 'agi', 'str'].map(s => to('scroll:' + s, ...FIVE)), ['prot', 'prot', 'holy', 'holy', 'combat', 'ret']);
assert.equal(to('scroll:int', ['mage', 'fire'], ['warlock', 'aff'], ['rogue', 'combat']), 'fire', 'equal — the hero'); assert.equal(to('scroll:int', ['rogue', 'combat'], ['hunter', 'mm'], ['mage', 'frost']), 'frost');
assert.equal(to('scroll:sta', ['rogue', 'combat'], ['mage', 'fire']), 'combat', 'no tank — the hero'); assert.equal(to('scroll:str', ['mage', 'fire'], ['priest', 'holy']), 'fire', 'nobody needs it — the hero');
assert.equal(to('scroll:str', ['warrior', 'prot'], ['warrior', 'arms']), 'arms'); assert.equal(to('food', ...FIVE), 'fire', 'food is for oneself');
// in the game: one of each kind, each on his own; the battles of him who is away do not count; the dead lose theirs
const section = (a, b) => { const i = source.indexOf(a), j = source.indexOf(b, i); assert.ok(i >= 0 && j > i, a); return source.slice(i, j); };
const keys = ['me', 'warrior', 'priest'], cls = { me: ['mage', 'fire'], warrior: ['warrior', 'prot'], priest: ['priest', 'holy'] }, STA = 1180, INT = 955, SPI = 1181, SOUP = 3663;
const c = { B, S: { hero: { cls: 'mage', level: 30, items: { [STA]: 2, [INT]: 1, [SPI]: 1, [SOUP]: 1 }, slots: [STA, INT, SPI, SOUP, 0, 0], gear: {}, buffs: [] } }, go: keys, hLevel: () => 30, save() {}, battleParty: () => c.go, partyHeroes: k => heroes(...k.map(x => cls[x])) };
vm.createContext(c); vm.runInContext('const MEAL_KINDS=B.recovery.KINDS;' + section('  const gearItems=', '  function hasMorbentsBane(') + section('  function consumableItem(', '  /* Когда вещь сработает') + section('  function liveBuffs(', '\n') + section('  function mealItem(', '\n') + section('  function startBuffs(', '  /* Истраченное уходит'), c);
const on = () => Object.fromEntries(JSON.parse(JSON.stringify(c.S.hero.buffs)).map(b => [b.id, (b.who || 'me') + b.left]));
vm.runInContext('startBuffs()', c); assert.deepEqual(on(), { [STA]: 'warrior9', [INT]: 'priest9', [SPI]: 'priest9', [SOUP]: 'me9' }); assert.deepEqual(JSON.parse(JSON.stringify(c.S.hero.items)), { [STA]: 1 });
const arg = k => (vm.runInContext('consumablesArg(' + JSON.stringify(k) + ')', c) || { buffs: [] }).buffs.map(b => b.id).join(); assert.deepEqual(keys.map(arg), [String(SOUP), String(STA), [INT, SPI].join()]);
c.go = ['me']; vm.runInContext('startBuffs()', c); assert.deepEqual(c.S.hero.buffs.filter(b => b.who).map(b => b.left), [9, 9, 9], 'they stayed at home'); assert.ok(c.S.hero.buffs.some(b => b.id === STA && !b.who), 'alone he reads his own');
vm.runInContext("endBuffs({ heroes: [{ isMain: true, hp: 5 }, { pkey: 'priest', hp: 0 }, { pkey: 'warrior', hp: 1 }] })", c); assert.deepEqual(JSON.parse(JSON.stringify(c.S.hero.buffs)).map(b => b.id + (b.who || 'me')).sort(), [STA + 'me', STA + 'warrior', SOUP + 'me'].sort());
c.S.hero.buffs = [{ id: STA, left: 4 }, { id: STA, left: 5, who: 'warrior' }, { id: STA, left: 5, who: 7 }, { id: 1, left: 2 }]; assert.equal(vm.runInContext('liveBuffs().length', c), 2, 'an old save and a broken one');
console.log('PASS test_scroll_targets');
