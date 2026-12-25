'use strict';
// Owner 2026-12-23 («всегда танк пулит первый»): in a party with a tank the tank acts first and hits each enemy once; damage dealers and
// their pets take the enemy the tank has hit and wait (at most two turns in a row) while there is none. docs/evidence/tank-pulls-first-2026-12-23.md
const assert = require('node:assert/strict');
const B = require('./lib_engine_load.cjs')();
const { green } = require('./lib_green_outfit.cjs');
let n = 0; const ok = (name, f) => { f(); n++; console.log('ok', name); };
const L = 20, START = 40;
const make = (party, enemies, seed) => {
  B.ENCOUNTERS.__pull = { name: 't', place: 't', type: 'solo', size: party.length, level: L, enemies };
  return B.createBattle({ encounter: '__pull', level: L, main: party[0][0], seed, party: green(party.map(([cls, spec, more], i) => Object.assign({ cls, spec, level: L, race: 'human', main: !i }, more))) });
};
const three = ['looter', 'looter', 'looter'];
const waits = ev => ev.filter(x => x.t === 'eskill' && x.id === 'wait');
const actor = ev => (ev.find(x => x.t === 'act') || {}).id;

for (const tank of [['warrior', 'prot'], ['paladin', 'prot'], ['druid', 'bear', { race: 'nelf' }]]) ok(tank[0] + ': the tank acts first in every fight', () => {
  for (let seed = 1; seed <= 20; seed++) {
    const st = make([['mage', 'fire'], ['priest', 'holy'], tank, ['hunter', 'bm', { pet: 'wolf' }]], three, seed);
    assert.equal(actor(B.step(st)), st.heroes[2].id);
  }
});
ok('no damage dealer or pet strikes an enemy the tank has not hit with a single-target attack; it waits instead, 12 s in a row at most', () => {
  let strikes = 0, waited = 0;
  for (let seed = 1; seed <= 40; seed++) {
    const st = make([['warrior', 'prot'], ['priest', 'holy'], ['warrior', 'arms'], ['hunter', 'bm', { pet: 'wolf' }]], three, seed), t = st.heroes[0], row = {};
    for (let g = 0; g < 240 / B.TURN_SEC && !st.over && t.hp > 0; g++) {
      const free = st.enemies.filter(e => e.hp > 0), hit = new Set(free.filter(e => (e.threat[t.id] || 0) > START).map(e => e.id)), reach = free.filter(e => hit.has(e.id) && !e.effects.length && !(e.foe && e.foe.flee)).map(e => e.id), ev = B.step(st), id = actor(ev);
      const u = st.heroes.concat(st.pets).find(x => x.id === id); if (!u || u === t || u.role === 'heal') continue;
      if (waits(ev).length) { waited++; row[id] = (row[id] || 0) + 1; assert.equal(reach.length, 0, 'waits only while no enemy hit by the tank is within reach'); assert.ok(row[id] <= 12 / B.TURN_SEC); assert.ok(!ev.some(x => x.t === 'dmg' && x.src === id && !x.dot)); continue; }
      if (row[id] === 12 / B.TURN_SEC) { row[id] = 0; continue; } /* 12 s, then: it fights whatever the tank does */
      row[id] = 0;
      const first = ev.find(x => x.t === 'dmg' && x.src === id && x.auto && !x.dot);
      if (first && hit.size && !ev.some(x => x.t === 'death')) { strikes++; assert.ok(hit.has(first.tgt), 'seed ' + seed); } /* a turn that kills the target is finished on the next one */
    }
  }
  assert.ok(strikes > 90, 'strikes ' + strikes); assert.ok(waited > 0, 'waits ' + waited);
});
ok('the tank hits enemies it has not hit yet before it returns to the weakest', () => {
  let all = 0;
  for (let seed = 1; seed <= 20; seed++) {
    const st = make([['warrior', 'prot'], ['priest', 'holy']], three, seed), t = st.heroes[0]; st.enemies.forEach(e => { e.maxHp = e.hp = 1e6; }); t.maxHp = t.hp = 1e6;
    for (let g = 0; g < 60 / B.TURN_SEC; g++) B.step(st);
    if (st.enemies.every(e => (e.threat[t.id] || 0) > START)) all++;
  }
  assert.ok(all >= 18, all + '/20');
});
ok('alone, or without a tank, or while the tank is stunned or dead, nobody waits', () => {
  const none = (st, touch) => { for (let g = 0; g < 60 / B.TURN_SEC && !st.over; g++) { if (touch) touch(st); assert.equal(waits(B.step(st)).length, 0); } };
  for (let seed = 1; seed <= 10; seed++) {
    none(make([['warrior', 'prot']], three, seed)); none(make([['warrior', 'arms'], ['mage', 'fire']], three, seed));
    none(make([['mage', 'fire'], ['warrior', 'prot']], three, seed), st => { const t = st.heroes[1]; t.effects = t.effects.filter(f => f.kind !== 'stun').concat({ kind: 'stun', sec: 60, src: 'e', name: 'x' }); });
    none(make([['mage', 'fire'], ['warrior', 'prot']], three, seed), st => { st.heroes[1].hp = 0; });
  }
});
ok('Sap from stealth still comes before the pull, and the rogue then waits for the tank', () => {
  let sapped = 0;
  for (let seed = 1; seed <= 20; seed++) {
    const st = make([['warrior', 'prot'], ['priest', 'holy'], ['rogue', 'combat']], three, seed), r = st.heroes[2], ev = B.step(st);
    if (!ev.some(x => x.t === 'skill' && x.skill === 'sap')) continue;
    sapped++; assert.equal(actor(ev), r.id); assert.ok(!ev.some(x => x.t === 'dmg' && x.src === r.id), 'only Sap before the tank'); assert.equal(actor(B.step(st)), st.heroes[0].id);
  }
  assert.ok(sapped > 10, 'sapped ' + sapped);
});
console.log(n + ' tests passed');
