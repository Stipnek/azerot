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

assert.deepEqual([5, 10, 25, 40].map(B.legendLimit), [1, 2, 5, 8], 'one legend for every five (owner 2027-01-01)');
assert.equal(B.ultimate('paladin', 'holy').skill, 'ultraise'); assert.equal(B.ultimate('hunter', 'mm').skill, 'ulthunt'); assert.equal(B.ultimate('mage', 'fire'), null);
assert.deepEqual([['mage', 'frost'], ['priest', 'holy'], ['warlock', 'destro']].map(x => B.ultimate(...x).skill), ['ultstorm', 'ultstars', 'ultinfernal']);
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
  B.step(st); st.heroes[2].hp = 0; st.heroes[3].hp = 0; let n = 0, up = 0; while (!st.over && n++ < 50000 && st.heroes.some(h => h.hp > 0)) up += B.step(st).filter(e => e.t === 'revive').length; assert.equal(up, 0, 'nobody raises Uther while somebody fights');
}
// the whole party fell: everybody stands up with a half, the enemies stay as they were; once in a dungeon run, in a quest once a fight (owner 2027-01-01)
{
  const party = legend => [SIM.hero('mage', 'fire', 25, SIM.green), C('warrior', 'prot'), C('paladin', 'holy', { legend, key: 'u' }), C('rogue', 'combat')];
  const wipe = st => { B.step(st); st.heroes.forEach(h => { h.hp = 1; }); st.enemies.forEach(e => { e.hp = e.maxHp = 1e5; }); const ev = []; let n = 0, low = null, asleep = true;
    while (!st.over && n++ < 9000) { const now = B.step(st); now.forEach(e => ev.push(e)); if (st.riseAt !== undefined && st.heroes.every(h => h.hp <= 0)) { if (low === null) low = st.enemies.map(e => e.hp).join(); else if (!now.some(e => e.t === 'revive')) asleep = asleep && low === st.enemies.map(e => e.hp).join(); }
      if (now.filter(e => e.t === 'revive').length === 4) { st.heroes.forEach(h => { assert.equal(h.hp, Math.round(h.maxHp / 2)); if (h.maxMana) assert.equal(h.mana, Math.round(h.maxMana / 2)); }); assert.equal(st.enemies.map(e => e.hp).join(), low); } }
    assert.equal(st.result, 'lose'); assert.ok(asleep); return ev; };
  const run = B.newRun('stockade', party(true), 'mage', 25, 5), st = B.startRoom(run), ev = wipe(st), up = ev.filter(e => e.t === 'revive'), last = ev.filter(e => e.t === 'death' && e.at < up[0].at).pop();
  const all = up.filter(e => e.at === up[0].at); assert.equal(all.length, 4, 'everybody, Uther too'); assert.ok(up[0].at - last.at >= 1.5 && up[0].at - last.at < 2.6, `after the last death: ${last.at} -> ${up[0].at}`);
  B.endRoom(run, st); assert.equal(run.state, 'wipe'); const kept = B.dungeonRun.clean(JSON.parse(JSON.stringify(B.dungeonRun.keep(run))), B.DUNGEONS, B.ENEMIES, B.SKILLS); assert.ok(kept.cd.u.includes('massRaiseUsed'), 'the save of the run remembers');
  const again = B.startRoom(run); again.heroes.forEach(h => { h.ultUsed = true; }); assert.equal(wipe(again).filter(e => e.t === 'revive').length, 0, 'once in a run');
  const plain = B.startRoom(B.newRun('stockade', party(undefined), 'mage', 25, 5)); assert.equal(wipe(plain).filter(e => e.t === 'revive').length, 0, 'only the named legend');
  for (const seed of [1, 2]) assert.ok(wipe(B.createBattle({ encounter: 'stock_hall', level: 25, main: 'mage', seed, party: party(true) })).filter(e => e.t === 'revive').length >= 4, 'a new fight of a quest: again');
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
// Jaina, Tyrande, Gul'dan: storm and stars hit every enemy by a channel, the storm holds them only while it lasts; the infernal of Classic falls, stuns and serves
for (let seed = 1; seed <= 6; seed++) {
  const party = legend => [SIM.hero('rogue', 'combat', 25, SIM.green), C('warrior', 'prot'), C('mage', 'frost', { legend }), C('warlock', 'destro', { legend }), C('priest', 'holy', { legend })];
  const run = legend => { const st = B.createBattle({ encounter: 'stock_hall', level: 25, main: 'rogue', seed, party: party(legend) }), ev = [], held = { on: 0, off: 0 }; let n = 0;
    while (!st.over && n++ < 50000) { B.step(st).forEach(e => ev.push(e)); const j = st.heroes[2], on = j.chan && j.chan.skill === 'ultstorm' && j.chan.k > 0; if (st.enemies.some(e => e.hp > 0 && e.effects.some(f => f.name === B.SKILLS.ultstorm.name))) held[on ? 'on' : 'off']++; }
    return { st, ev, held }; };
  const plain = run(undefined), f = run(true), used = (e, k) => e.filter(x => x.t === 'skill' && x.skill === k);
  for (const k of ['ultstorm', 'ultstars', 'ultinfernal']) { assert.equal(used(plain.ev, k).length, 0); assert.equal(used(f.ev, k).length, 1, `${k} once a fight, seed ${seed}`); }
  for (const k of ['ultstorm', 'ultstars']) assert.ok(new Set(f.ev.filter(e => e.t === 'dmg' && e.chan === k).map(e => e.tgt)).size >= 3, k + ' hits all enemies');
  assert.ok(used(f.ev, 'ultstorm')[0].at >= 4, 'the tank gathers the enemies first'); assert.ok(f.held.on > 0, 'held while the storm lasts');
  assert.ok(!f.ev.some(e => e.t === 'immune'), 'no word of immunity on every tick');
  const c = B.classicStats ? B.classicStats.creatureInFight('infernal', 25) : null, inf = f.st.pets.find(p => p.called === 'infernal');
  assert.ok(inf && inf.stats.dmg > 0 && !inf.skills.length && f.st.pets.filter(p => !p.called).length === 1, 'the infernal fights beside the demon'); if (c) assert.equal(inf.maxHp, c.health);
  assert.ok(f.ev.some(e => e.t === 'debuff' && f.st.enemies.some(x => x.id === e.tgt)));
}
// a stun cuts the storm: the ultimate is spent and the enemies are free again soon
{
  const st = B.createBattle({ encounter: 'stock_hall', level: 25, main: 'rogue', seed: 4, party: [SIM.hero('rogue', 'combat', 25, SIM.green), C('warrior', 'prot'), C('mage', 'frost', { legend: true }), C('priest', 'holy')] });
  st.enemies.forEach(e => { e.hp = e.maxHp = 1e6; }); const j = st.heroes[2], ev = []; let n = 0; const go = until => { while (!st.over && n++ < 5000 && !until()) { st.heroes.forEach(h => { h.hp = h.maxHp; }); B.step(st).forEach(e => ev.push(e)); } };
  go(() => j.chan && j.chan.skill === 'ultstorm' && j.chan.k >= 2); j.effects.push({ kind: 'stun', turns: 2, name: 'x', icon: '' }); const at = st.sec; go(() => st.sec > at + 3);
  assert.ok(ev.some(e => e.t === 'chanEnd' && e.skill === 'ultstorm' && e.cut)); assert.ok(!st.enemies.some(e => e.effects.some(f => f.name === B.SKILLS.ultstorm.name)), 'free when the storm is cut');
}
// Magni, Mathias Shaw, Fandral
for (let seed = 1; seed <= 6; seed++) {
  const st = B.createBattle({ encounter: 'stock_hall', level: 25, main: 'mage', seed, party: [SIM.hero('mage', 'fire', 25, SIM.green), C('warrior', 'prot', { legend: true }), C('priest', 'holy'), C('rogue', 'subt', { legend: true }), C('druid', 'balance', { legend: true })] });
  const ev = [], [, magni, , shaw, fandral] = st.heroes; let n = 0, avatar = 0, treants = 0, hid = null, first = null;
  while (!st.over && n++ < 50000) {
    if (st.sec > 6 && !first && magni.hp > 0) { magni.hp = Math.min(magni.hp, Math.round(magni.maxHp * 0.6)); first = st.sec; }
    const now = B.step(st); now.forEach(e => ev.push(e)); if (now.some(e => e.t === 'skill' && e.skill === 'ultshade')) hid = st.enemies.every(e => !e.threat || !e.threat[shaw.id]);
    if (magni.effects.some(f => f.kind === 'avatar')) { avatar++; assert.ok(magni.effects.some(f => f.kind === 'wall' && f.mult === 0.25) && magni.effects.some(f => f.kind === 'armorup' && f.amt === 0.5)); }
    treants = Math.max(treants, st.pets.filter(p => p.called === 'treant' && p.hp > 0).length);
  }
  const used = k => ev.filter(e => e.t === 'skill' && e.skill === k);
  for (const k of ['ultavatar', 'ultshade', 'ultgrove']) assert.equal(used(k).length, 1, `${k} once a fight, seed ${seed}`);
  assert.ok(!ev.some(e => e.t === 'cast' && /^ult/.test(e.skill)), 'none of the three is cast'); assert.ok(avatar > 0 && hid, 'the avatar stands, the shadow leaves no threat');
  const blow = ev.find((e, i) => e.t === 'dmg' && e.src === shaw.id && i > ev.indexOf(used('ultshade')[0])); assert.ok(blow.crit && blow.amt > 0, 'one sure critical blow');
  assert.equal(treants, 3); assert.ok(st.pets.filter(p => p.called === 'treant').every(p => p.stats.dmg > 0 && !p.skills.length));
}
{ // in a fight that does not end: the treants stay; Jaina's storm waits for the help of a boss, then freezes it and chills the boss (Classic 6136: +25% between attacks)
  const st = B.createBattle({ encounter: 'vancleef', level: 25, main: 'mage', seed: 2, party: [SIM.hero('mage', 'fire', 25, SIM.green), C('warrior', 'prot'), C('priest', 'holy'), C('druid', 'balance', { legend: true }), C('mage', 'frost', { legend: true })] });
  const boss = st.enemies.find(e => e.boss), jaina = st.heroes[4]; let n = 0, storm = null, chill = false, alone = null;
  st.enemies.forEach(e => { if (!e.boss) e.hp = e.maxHp = 1e6; });
  while (!(st.sec >= 45) && n++ < 9000 && !st.over) {
    st.heroes.concat(st.pets).forEach(h => { if (!h.gone && h.hp > 0) h.hp = h.maxHp; }); if (!(st.sec >= 12)) boss.hp = boss.maxHp; else boss.hp = Math.max(boss.hp, Math.round(boss.maxHp * 0.3)); if (st.sec >= 12 && st.enemies.length === 3) boss.hp = Math.min(boss.hp, Math.round(boss.maxHp * 0.45));
    if (B.step(st).some(e => e.t === 'skill' && e.skill === 'ultstorm')) { storm = st.sec; alone = st.enemies.filter(e => e.hp > 0).length; }
    const c = boss.effects.find(f => f.kind === 'atkslow' && f.src === jaina.id); if (c) { chill = true; assert.equal(c.amt, 0.25); } assert.ok(!boss.effects.some(f => f.frozen && f.src === jaina.id), 'a boss is never frozen');
  }
  assert.ok(storm >= 12 && storm < 25 && alone >= 4 && chill, `the storm waits for the help: ${storm}, ${alone}`);
  assert.equal(st.pets.filter(p => p.called === 'treant' && p.hp > 0 && !p.gone).length, 3, 'the treants serve to the end of the fight');
  const hunt = B.createBattle({ encounter: 'stock_hall', level: 25, main: 'mage', seed: 2, party: [SIM.hero('mage', 'fire', 25, SIM.green), C('warrior', 'prot'), C('hunter', 'mm', { legend: true })] }); for (let i = 0; i < 40 && !hunt.pets.some(p => p.called); i++) B.step(hunt);
  assert.ok(hunt.pets.filter(p => p.called).every(p => p.petDmg === 0.75) && hunt.pets.some(p => !p.called && p.petDmg !== 0.75), 'only the called beasts are weaker');
}
console.log('Ultimates passed: Uther raises the first fallen once by a cast that can be broken and the whole party once in a run, Hemet calls three beasts to the end of the fight, Jaina and Tyrande rain on all enemies, the infernal falls and serves, Magni, Mathias Shaw and Fandral act at once, nothing without legend.');
