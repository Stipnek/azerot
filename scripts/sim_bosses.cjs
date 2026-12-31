'use strict';
// REPORT, not a gate: every fight with a boss, one seed list, so two versions of the engine compare fight by fight (as sim_races.cjs).
// Run: node scripts/sim_bosses.cjs [N=6] [--root <another checkout: the engine to measure>] [--json out.json]
// Greens of the level (scripts/lib_sim_party.cjs), the party of the encounter's size, each class in turn as the main hero with its default damage spec.
// Columns: win %, seconds, health of the party left (a dead one: 0), seconds of a boss under a true stun.
const { Worker, isMainThread, parentPort, workerData } = require('node:worker_threads'), path = require('node:path');
const args = isMainThread ? process.argv.slice(2) : workerData, opt = (k, d) => args.includes(k) ? args[args.indexOf(k) + 1] : d;
const N = +(/^\d+$/.test(args[0]) ? args[0] : 6), ROOT = path.resolve(opt('--root', path.join(__dirname, '..')));
const B = require(path.join(ROOT, 'scripts/lib_engine_load.cjs'))(path.join(ROOT, 'src/scripts/script-05.txt')), SIM = require(path.join(ROOT, 'scripts/lib_sim_party.cjs'))(B);
const MAIN = { warrior: 'arms', paladin: 'ret', rogue: 'combat', druid: 'cat', hunter: 'mm', mage: 'frost', priest: 'shadow', warlock: 'aff' };
const FIGHTS = Object.keys(B.ENCOUNTERS).filter(k => { const e = B.ENCOUNTERS[k]; return e.level >= 10 && e.enemies && e.enemies.some(x => B.ENEMIES[x] && B.ENEMIES[x].boss) && !e.enemies.some(x => B.enemyKind.isDummy(B.ENEMIES[x])); });
function job({ k, cls }) {
  const e = B.ENCOUNTERS[k], o = { k, cls, L: e.level, n: 0, win: 0, secs: 0, party: 0, stun: 0 };
  for (let s = 0; s < N; s++) {
    const st = B.createBattle({ encounter: k, level: e.level, main: cls, seed: s * 7919 + 13, party: SIM.party(cls, MAIN[cls], e.level, e.size || 5, SIM.green) }); let guard = 0, last = 0;
    while (!st.over && guard++ < 60000) { B.step(st); if (st.sec !== last) { if (st.enemies.some(x => x.boss && x.hp > 0 && x.effects.some(f => f.kind === 'stun'))) o.stun += st.sec - last; last = st.sec; } }
    o.n++; o.win += st.result === 'win'; o.secs += st.sec; o.party += st.heroes.reduce((a, x) => a + Math.max(0, x.hp) / x.maxHp, 0) / st.heroes.length;
  }
  for (const x of ['win', 'secs', 'party', 'stun']) o[x] /= o.n;
  return o;
}
if (!isMainThread) parentPort.on('message', j => parentPort.postMessage(Object.assign(job(j), { i: j.i })));
else (async () => {
  const jobs = [], rows = []; for (const k of FIGHTS) for (const cls in MAIN) jobs.push({ k, cls, i: jobs.length });
  await Promise.all(Array.from({ length: require('node:os').availableParallelism() }, () => new Promise((done, fail) => {
    const w = new Worker(__filename, { workerData: args }), next = () => { const j = jobs.shift(); if (j) w.postMessage(j); else w.terminate().then(done); };
    w.on('error', fail); w.on('message', r => { rows[r.i] = r; next(); }); next();
  })));
  const mean = (l, k) => l.reduce((a, r) => a + r[k], 0) / l.length, line = (name, l) => console.log(`${name}: win ${(mean(l, 'win') * 100).toFixed(0)}%, ${mean(l, 'secs').toFixed(1)} s, party ${(mean(l, 'party') * 100).toFixed(0)}%, boss stunned ${mean(l, 'stun').toFixed(1)} s`);
  for (const k of FIGHTS) line(k + ' (' + B.ENCOUNTERS[k].level + ')', rows.filter(r => r.k === k)); line('all', rows);
  if (opt('--json')) require('node:fs').writeFileSync(opt('--json'), JSON.stringify(rows));
})();
