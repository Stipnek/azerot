'use strict';
// Ultimates of the named legendary companions (owner 2026-12-30): src/scripts/script-05/237-ultimates.js. Once a fight, only with legend: true.
const assert = require('node:assert/strict'), B = require('./lib_engine_load.cjs')(), SIM = require('./lib_sim_party.cjs')(B);
const C = (cls, spec, more) => Object.assign(SIM.companion(cls, spec, 25, 1), { stars: 1 }, more);
function fight(seed, uther, hemet, each) {
  const st = B.createBattle({ encounter: 'stock_hall', level: 25, main: 'mage', seed, party: [SIM.hero('mage', 'fire', 25, SIM.green), C('warrior', 'prot'), C('paladin', 'holy', { legend: uther }), C('rogue', 'combat'), C('hunter', 'mm', { legend: hemet, pet: 'cat' })] });
  const ev = []; let n = 0; while (!st.over && n++ < 50000) { if (each) each(st, ev); B.step(st).forEach(e => ev.push(e)); }
  return { st, ev, of: t => ev.filter(e => e.t === t) };
}
const slay = (i, sec) => st => { const h = st.heroes[i]; if (st.sec > sec && !h.slain && h.hp > 0) { h.hp = 1; h.dodgeBase = 0; st.enemies.forEach(e => { e.threat = e.threat || {}; e.threat[h.id] = 1e6; }); } if (h.hp <= 0) h.slain = true; };

assert.equal(B.ultimate('paladin', 'holy').skill, 'ultraise'); assert.equal(B.ultimate('hunter', 'mm').skill, 'ulthunt'); assert.equal(B.ultimate('mage', 'fire'), null);
for (let seed = 1; seed <= 12; seed++) {
  const plain = fight(seed, undefined, undefined, slay(3, 5));
  assert.ok(!plain.of('revive').length && !plain.of('call').length && plain.st.pets.length === 1, 'no ultimate without legend');
  // Uther: casts ten seconds (Redemption of Classic) and the first fallen hero stands up with half of his health; the second time nobody does
  let raisedHp = null; const f = fight(seed, true, undefined, (st, ev) => { slay(3, 5)(st); });
  const up = f.of('revive'), down = f.of('death').filter(e => e.id === f.st.heroes[3].id);
  assert.equal(up.length, 1, 'raised once'); assert.equal(up[0].id, f.st.heroes[3].id);
  assert.ok(up[0].at > down[0].at && up[0].at - down[0].at >= 10 && up[0].at - down[0].at < 20, `raised by a cast, after the death: ${down[0].at} -> ${up[0].at}`);
  assert.equal(f.of('skill').filter(e => e.skill === 'ultraise').length, 1);
  // Hemet: three beasts of his level at the start of the fight, to its end; his own pet stays his pet
  const g = fight(seed, undefined, true), beasts = g.st.pets.filter(p => p.called);
  assert.deepEqual(beasts.map(p => p.name), ['st_tiger', 'st_shadowmaw', 'st_lashtail'].map(k => B.ENEMIES[k].name));
  assert.equal(g.of('call').length, 1); assert.ok(g.of('call')[0].at < 4); assert.equal(g.st.pets.filter(p => !p.called).length, 1);
  assert.ok(beasts.every(p => p.level === 25 && p.stats.dmg > 0 && !p.skills.includes('pgrowl')), 'they fight and do not pull enemies off the tank');
}
// half of health and mana; the tank before the others; a dead Uther raises nobody; the beasts outlive Hemet
{
  const st = B.createBattle({ encounter: 'stock_hall', level: 25, main: 'mage', seed: 5, party: [SIM.hero('mage', 'fire', 25, SIM.green), C('warrior', 'prot'), C('paladin', 'holy', { legend: true }), C('rogue', 'combat'), C('hunter', 'mm', { legend: true, pet: 'cat' })] });
  while (!st.pets.some(p => p.called)) B.step(st);
  const [mage, tank, , rogue, hemet] = st.heroes; [mage, tank, rogue, hemet].forEach(h => { h.hp = 0; }); mage.mana = 0;
  st.enemies.forEach(e => { e.hp = e.maxHp = 1e6; e.effects.push({ kind: 'stun', turns: 999, name: 'x', icon: '' }); }); let up = null; for (let i = 0; i < 1500 && !up && !st.over; i++) up = B.step(st).find(e => e.t === 'revive');
  assert.equal(up && up.id, tank.id, 'the tank first'); assert.ok(tank.hp > 0 && tank.hp <= Math.round(tank.maxHp / 2)); assert.equal(st.heroes.filter(h => h.hp > 0).length, 2);
  assert.ok(st.pets.filter(p => p.called).some(p => p.hp > 0 && !p.gone), 'the beasts stay when Hemet falls'); assert.ok(st.pets.filter(p => !p.called).every(p => p.gone), 'his pet leaves with him');
}
{
  const st = B.createBattle({ encounter: 'stock_hall', level: 25, main: 'mage', seed: 6, party: [SIM.hero('mage', 'fire', 25, SIM.green), C('warrior', 'prot'), C('paladin', 'holy', { legend: true }), C('rogue', 'combat')] });
  B.step(st); st.heroes[2].hp = 0; st.heroes[3].hp = 0; let n = 0, up = 0; while (!st.over && n++ < 50000) up += B.step(st).filter(e => e.t === 'revive').length; assert.equal(up, 0, 'nobody raises Uther');
}
// a stun breaks the cast: nothing is spent, he begins again and raises; no healing while he reads
{
  const st = B.createBattle({ encounter: 'stock_hall', level: 25, main: 'mage', seed: 9, party: [SIM.hero('mage', 'fire', 25, SIM.green), C('warrior', 'prot'), C('paladin', 'holy', { legend: true }), C('rogue', 'combat')] });
  B.step(st); st.enemies.forEach(e => { e.hp = e.maxHp = 1e6; }); const uther = st.heroes[2], ev = []; st.heroes[3].hp = 0; let stunned = 0;
  for (let i = 0; i < 1500 && !st.over && !ev.some(e => e.t === 'revive'); i++) {
    st.heroes.forEach((h, k) => { if (k !== 3) h.hp = h.maxHp; }); if (!stunned && uther.casting && uther.casting.skill === 'ultraise' && uther.casting.end < 6) { stunned = 1; uther.effects.push({ kind: 'stun', turns: 2, name: 'x', icon: '' }); }
    B.step(st).forEach(e => ev.push(e));
  }
  const at = t => ev.filter(e => e.t === t && e.skill === 'ultraise'), up = ev.find(e => e.t === 'revive');
  assert.ok(stunned && at('castEnd').some(e => e.cut), 'the stun breaks the cast'); assert.equal(at('cast').length, 2, 'he begins again'); assert.ok(up && up.id === st.heroes[3].id, 'and raises');
  const from = ev.indexOf(at('cast')[1]), to = ev.indexOf(up); assert.ok(!ev.slice(from + 1, to).some(e => e.t === 'skill' && e.id === uther.id && e.skill !== 'ultraise'), 'nothing else while he reads');
}
console.log('Ultimates passed: Uther raises the first fallen once by a cast that can be broken, Hemet calls three beasts to the end of the fight, nothing without legend.');
