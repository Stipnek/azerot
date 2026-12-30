'use strict';
/* STAT-01 Э9 (owner 2026-12-12, decisions 15–17; 2026-12-24: two slots in a battle, four in a dungeon): the consumables of the hero.
   Numbers are the Classic text of the item; the hero uses them himself, one a turn, for no time; scrolls and food last from the start of the battle. */
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const B = require('./lib_engine_load.cjs')();
const items = Object.values(JSON.parse(fs.readFileSync(path.join(__dirname, '../src/generated/quest-data.json'), 'utf8')).items), item = id => items.find(i => i.id === id);
const use = (id, count = 5) => ({ id, name: item(id).name, count, use: item(id).consumable }), buff = id => ({ id, name: item(id).name, use: item(id).consumable });
const hero = (cls, spec, o = {}) => ({ cls, spec, level: 15, main: true, race: 'human', ...o });
const fight = (party, seed = 13, encounter = 'wf_flame') => B.createBattle({ encounter, level: party[0].level, main: party[0].cls, seed, party });
const run = (st, on) => { let g = 0; while (!st.over && g++ < 9000) { const evs = B.step(st); if (on) on(evs, st); } return st; };
const uses = (st, id) => { const out = []; run(st, evs => evs.forEach((e, i) => { if (e.t === 'item' && (!id || e.item === id)) out.push({ e, sec: st.sec, evs: evs.slice(i) }); })); return out; };
const sum = st => [st.result, st.actions, Math.round(st.heroes[0].hp)].join();

// Classic numbers of every kind.
for (const [id, want] of [[118, { type: 'potion', health: [70, 90] }], [858, { type: 'potion', health: [140, 180] }], [929, { type: 'potion', health: [280, 360] }], [1710, { type: 'potion', health: [455, 585] }],
  [2455, { type: 'potion', mana: [140, 180] }], [3385, { type: 'potion', mana: [280, 360] }], [3827, { type: 'potion', mana: [455, 585] }],
  [954, { type: 'buff', group: 'scroll:str', stats: { str: 5 } }], [1711, { type: 'buff', group: 'scroll:sta', stats: { sta: 8 } }], [3013, { type: 'buff', group: 'scroll:armor', stats: { armor: 60 } }],
  [724, { type: 'buff', group: 'food', stats: { sta: 4, spi: 4 } }], [9179, { type: 'buff', group: 'elixir', stats: { int: 25, spi: 25 } }],
  [1127, { type: 'use', effect: 'bomb', min: 55, max: 71, dot: 48, secs: 8, cd: 60 }], [1322, { type: 'use', effect: 'haste', pct: 10, secs: 30, cd: 120 }],
  [1434, { type: 'use', effect: 'acid', armor: 50, secs: 30, cd: 60 }], [1191, { type: 'use', effect: 'blur', pct: 25, secs: 10, cd: 60, charges: 10 }]]) assert.deepEqual(item(id).consumable, want, item(id).name);
assert.ok(items.filter(i => /^(Охранный свиток|Свиток)/.test(i.name)).every(i => i.consumable), 'every scroll works'); assert.equal(item(4540).consumable, undefined, 'plain bread is no consumable of the slots');
{ let n = 0, seed = 5; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 4000; i++) n += B.rollEnemyLoot('koboldMiner', rnd).filter(l => l[0] === 118).length; assert.ok(n > 40 && n < 140, 'Kobold Miner: Minor Healing Potion 2.1%: ' + n); }

// Nothing in the slots — the same fight. Potions: below 35%, one cooldown of 2 minutes for all, the count goes down, they help.
let wins = [0, 0], drunk = 0;
for (let s = 0; s < 40; s++) {
  const seed = s * 7919 + 13, bare = run(fight([hero('mage', 'fire')], seed)), empty = run(fight([hero('mage', 'fire', { consumables: { items: [], buffs: [] } })], seed)); assert.equal(sum(bare), sum(empty));
  const full = fight([hero('mage', 'fire', { consumables: { items: [use(858), use(3385)] } })], seed), got = uses(full);
  wins[0] += bare.result === 'win'; wins[1] += full.result === 'win'; drunk += got.length;
  assert.equal(full.heroes[0].items.reduce((a, p) => a + p.count, 0), 10 - got.length);
  for (let i = 1; i < got.length; i++) assert.ok(got[i].sec - got[i - 1].sec >= 119, 'one cooldown for all potions');
}
assert.ok(drunk > 0 && wins[1] > wins[0], 'potions help: ' + wins);
{ let seen = 0; for (let s = 0; s < 60 && !seen; s++) for (const g of uses(fight([hero('mage', 'fire', { consumables: { items: [use(118, 1)] } })], s * 7919 + 13))) {
  seen++; const heal = g.evs.find(e => e.t === 'heal' && e.fx === item(118).name); assert.ok(heal.amt >= 70 && heal.amt <= 90, heal.amt); } assert.ok(seen); }
for (let s = 0; s < 10; s++) assert.equal(uses(fight([hero('warrior', 'fury', { consumables: { items: [use(3385)] } })], s)).length, 0, 'no mana — no mana potion');

// Scrolls and food: the Classic formulas of the stats; armour as a number; no potion among them is drunk.
{ const base = fight([hero('warrior', 'arms')]).heroes[0], h = fight([hero('warrior', 'arms', { consumables: { buffs: [954, 1180, 3013, 724].map(buff) } })]).heroes[0];
  assert.equal(h.classic.ap - base.classic.ap, 10, 'warrior: 2 attack power a strength'); assert.equal(h.maxHp - base.maxHp, 80, '4 + 4 stamina'); assert.equal(h.hp, h.maxHp); assert.equal(h.armorValue - base.armorValue, 60);
  assert.deepEqual([...h.effects.filter(f => f.kind === 'item').map(f => f.desc)], ['+5 к силе', '+4 к выносливости', '+60 к броне', '+4 к выносливости, +4 к духу']); }
// A scroll and the class buff of the same stat do not add up: the stronger one works.
{ const maxHp = (buffs, priest) => { const st = fight([hero('warrior', 'arms', { consumables: { buffs: buffs.map(buff) } })].concat(priest ? [{ cls: 'priest', spec: 'holy', level: 15, race: 'human' }] : [])); for (let i = 0; i < 6; i++) B.step(st); return st.heroes[0].maxHp; };
  const fort = maxHp([], true) - maxHp([], false); assert.ok(fort > 0); assert.equal(maxHp([1180], true), maxHp([], true) + Math.max(0, 40 - fort)); assert.equal(maxHp([724], true), maxHp([], true) + 40, 'food adds up with everything');
  const mana = (buffs, mage) => fight([hero('priest', 'holy', { consumables: { buffs: buffs.map(buff) } })].concat(mage ? [{ cls: 'mage', spec: 'fire', level: 15, race: 'human' }] : [])).heroes[0].maxMana;
  assert.ok(mana([955], false) > mana([], false)); assert.ok(mana([955], true) >= mana([], true) && mana([955], true) < mana([], true) + (mana([955], false) - mana([], false)), 'Arcane Intellect'); }

// Items for a hard fight.
{ let n = 0; for (let s = 0; s < 12; s++) { const st = fight([hero('warrior', 'arms', { level: 20, consumables: { items: [use(1127, 3)] } })], s * 31 + 1);
    for (const g of uses(st, 1127)) { n++; const hit = g.evs.filter(e => e.t === 'dmg' && e.fx === item(1127).name && !e.dot); assert.ok(hit.length > 1, 'every enemy'); assert.ok(hit.every(e => !e.crit && e.amt <= 71 * 1.1), JSON.stringify(hit)); } }
  assert.ok(n, 'the bomb is thrown at two or more'); }
{ const st = fight([hero('warrior', 'arms', { consumables: { items: [use(1434)] } })]); let cut = 0; run(st, () => { cut = cut || st.enemies.some(e => e.effects.some(f => f.kind === 'itemacid' && f.amt === 50)); }); assert.ok(cut, 'the wax stick lies on an enemy'); }
{ const st = fight([hero('warrior', 'arms', { consumables: { items: [use(1322)] } })]); assert.ok(uses(st, 1322).length, 'oil for a warrior'); assert.equal(uses(fight([hero('mage', 'fire', { consumables: { items: [use(1322)] } })]), 1322).length, 0, 'no oil for a mage'); }
{ let n = 0; for (let s = 0; s < 10; s++) n += uses(fight([hero('warrior', 'arms', { consumables: { items: [use(1191)] } })], s * 17 + 2), 1191).length; assert.ok(n, 'marbles when the hero is hurt'); }
{ // A lone Classic elite is a hard fight (2026-12-30), a lone usual enemy is not.
  const lone = elite => Object.keys(B.ENCOUNTERS).filter(k => B.ENCOUNTERS[k].rare && B.ENCOUNTERS[k].enemies.length === 1 && !B.ENEMIES[B.ENCOUNTERS[k].enemies[0]].boss && !!B.rares[B.ENCOUNTERS[k].enemies[0]].elite === elite).slice(0, 6);
  const oil = k => uses(fight([hero('warrior', 'arms', { level: 40, consumables: { items: [use(1322)] } })], 13, k), 1322).length;
  assert.ok(lone(true).length && lone(false).length); for (const k of lone(true)) assert.ok(oil(k), k + ': oil against an elite'); for (const k of lone(false)) assert.equal(oil(k), 0, k + ': a usual enemy'); }
assert.deepEqual([B.CONSUMABLES.slots.battle, B.CONSUMABLES.slots.dungeon, B.CONSUMABLES.buffBattles], [2, 4, 10]);
console.log(`Consumables passed: Classic numbers, potions below 35% with one cooldown, scrolls and food, no sum with class buffs, items of a hard fight; mage 15 wins ${wins.join(' -> ')} of 40.`);
