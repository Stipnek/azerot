'use strict';
// Owner 2026-12-23 («потом делай угрозу танка»): an enemy keeps its target until another one has more than 110% of its threat in melee or
// 130% from range; Taunt and Growl give the threat of the one the enemy is hitting now, the shouts give none.
// Classic 1.12, VMaNGOS ThreatContainer::selectNextVictim and Spell::EffectTaunt.
const assert = require('node:assert/strict');
const B = require('./lib_engine_load.cjs')();
let n = 0; const ok = (name, f) => { f(); n++; console.log('ok', name); };
const L = 20;
const make = () => {
  B.ENCOUNTERS.__threat = { name: 't', place: 't', type: 'solo', size: 4, level: L, enemies: ['looter'] };
  const st = B.createBattle({ encounter: '__threat', level: L, main: 'warrior', seed: 3, party: [['warrior', 'prot'], ['rogue', 'combat'], ['mage', 'fire'], ['hunter', 'surv']].map(([cls, spec], i) => ({ cls, spec, level: L, main: !i })) });
  const [tank, rogue, mage, surv] = st.heroes, e = st.enemies[0]; e.near = tank.id; e.approach = 0; e.effects = []; st.heroes.forEach(h => { h.effects = []; }); /* no stealth opener */
  return { st, e, tank, rogue, mage, surv };
};
// the target after a refresh with the given threat (refreshAggro is not exported: its source runs with small stand-ins)
const core = require('node:fs').readFileSync(require('node:path').join(__dirname, '../src/scripts/script-05/120-battle-core.js'), 'utf8');
const src = core.slice(core.indexOf('  const THREAT_SWITCH ='), core.indexOf('  function addThreat('));
const refresh = new Function('RANGED_PETS', 'rangedHero', 'targetsOf', 'byId', 'charmOf', 'charmRival', 'ROUND_TURNS', src + '\nreturn refreshAggro;')({ imp: true },
  h => ['hunter', 'mage', 'priest', 'warlock'].includes(h.cls),
  st => st.heroes.concat(st.pets || []).filter(h => h.hp > 0 && !h.effects.some(f => f.kind === 'hidden')), (st, id) => st.heroes.concat(st.pets || []).find(h => h.id === id), () => null, () => null, 3); /* nobody is under Mind Control here */
const after = (c, held, threat) => { c.e.aggro = held.id; c.e.threat = {}; for (const [h, v] of threat) c.e.threat[h.id] = v; refresh(c.st, c.e); return c.e.aggro; };

ok('melee: 110% keeps the target, more than 110% takes it', () => {
  const c = make();
  assert.equal(after(c, c.tank, [[c.tank, 100], [c.rogue, 110]]), c.tank.id); assert.equal(after(c, c.tank, [[c.tank, 100], [c.rogue, 111]]), c.rogue.id);
  assert.equal(after(c, c.tank, [[c.tank, 100], [c.surv, 130]]), c.tank.id, 'a Survival hunter shoots: 130%'); assert.equal(after(c, c.tank, [[c.tank, 100], [c.surv, 131]]), c.surv.id);
});
ok('range: 130%; an enemy that stands at the mage counts as melee', () => {
  const c = make();
  assert.equal(after(c, c.tank, [[c.tank, 100], [c.mage, 130]]), c.tank.id); assert.equal(after(c, c.tank, [[c.tank, 100], [c.mage, 131]]), c.mage.id);
  c.e.near = c.mage.id; assert.equal(after(c, c.tank, [[c.tank, 100], [c.mage, 111]]), c.mage.id);
});
ok('a ranged leader under 130% does not shield a melee hero over 110%', () => { const c = make(); assert.equal(after(c, c.tank, [[c.tank, 100], [c.mage, 125], [c.rogue, 115]]), c.rogue.id); });
ok('no held target, a dead, hidden or threatless one: the first by threat', () => {
  const c = make(), t = [[c.tank, 100], [c.rogue, 50]];
  c.tank.hp = 0; assert.equal(after(c, c.tank, t), c.rogue.id); c.tank.hp = 1;
  c.tank.effects.push({ kind: 'hidden' }); assert.equal(after(c, c.tank, t), c.rogue.id); c.tank.effects = [];
  assert.equal(after(c, c.tank, [[c.tank, 0], [c.rogue, 1]]), c.rogue.id);
  c.e.aggro = undefined; c.e.threat = { [c.rogue.id]: 101, [c.tank.id]: 100 }; refresh(c.st, c.e); assert.equal(c.e.aggro, c.rogue.id);
});
ok('a taunted enemy hits the taunter', () => { const c = make(); c.e.effects.push({ kind: 'taunt', target: c.tank.id }); assert.equal(after(c, c.rogue, [[c.rogue, 900], [c.tank, 1]]), c.tank.id); });
ok('Taunt in a fight: the threat of the present target, not of the first by threat', () => {
  let seen = 0;
  for (let seed = 1; seed <= 30; seed++) {
    const c = make(), { st, e, tank, rogue, mage } = c; st.enemies.forEach(x => { x.maxHp = x.hp = 1e7; }); st.heroes.forEach(h => { h.maxHp = h.hp = 1e7; });
    for (let g = 0; g < 120 / B.TURN_SEC && !st.over; g++) {
      e.effects = e.effects.filter(f => f.kind !== 'taunt'); e.aggro = rogue.id; e.threat = { [rogue.id]: 1e6, [mage.id]: 1.2e6, [tank.id]: 5 };
      const ev = B.step(st);
      if (ev.some(x => x.t === 'skill' && x.skill === 'taunt' && x.src === tank.id)) { assert.ok(e.threat[tank.id] >= 1e6 && e.threat[tank.id] < 1.1e6, 'got ' + e.threat[tank.id]); assert.equal(e.aggro, tank.id); seen++; break; }
    }
  }
  assert.ok(seen > 0, 'Taunt was used');
});
console.log(n + ' tests passed');
