'use strict';
// REPORT, not a gate: the racials of every race and class it may play, one seed list for all, so two versions of the engine compare fight by fight.
// Run: node scripts/sim_races.cjs [N=20] [--levels 10,20,30,40] [--classes priest,paladin] [--root <another checkout: the engine to measure>] [--json out.json]
// Everybody wears the greens of the level (scripts/lib_sim_party.cjs). solo - the hero against the solo quest fights of the level; party - the same race for
//   all five where the class allows it (the companions' racials count too), against the group quests of the level.
// Columns: win %, seconds, damage a second of the hero (with the pet), health left of the hero and of the party at the end (a dead one: 0).
const { Worker, isMainThread, parentPort, workerData } = require('node:worker_threads'), path = require('node:path');
const args = isMainThread ? process.argv.slice(2) : workerData, opt = (k, d) => args.includes(k) ? args[args.indexOf(k) + 1] : d;
const N = +(/^\d+$/.test(args[0]) ? args[0] : 20), ROOT = path.resolve(opt('--root', path.join(__dirname, '..'))), LEVELS = opt('--levels', '10,20,30,40').split(',').map(Number), ONLY = opt('--classes');
const B = require(path.join(ROOT, 'scripts/lib_engine_load.cjs'))(path.join(ROOT, 'src/scripts/script-05.txt')), SIM = require(path.join(ROOT, 'scripts/lib_sim_party.cjs'))(B), G = require('./fixtures/quest-graph.json');
const CLASSES = { human: ['warrior', 'paladin', 'rogue', 'priest', 'mage', 'warlock'], dwarf: ['warrior', 'paladin', 'hunter', 'rogue', 'priest'], gnome: ['warrior', 'rogue', 'mage', 'warlock'], nelf: ['warrior', 'hunter', 'rogue', 'priest', 'druid'] };
const pick = (list, n) => list.length <= n ? list : Array.from({ length: n }, (_, i) => list[Math.floor(i * list.length / n)]);
function fightsOf(L, solo) {
  const seen = new Set(), out = [];
  for (const q of G.quests) {
    const e = B.ENCOUNTERS[q.k]; if (!e || q.intro || !q.goals || e.type === 'talk' || e.type === 'dungeon' || (e.size === 1) !== solo || Math.abs(e.level - L) > 2) continue;
    const en = solo ? [q.goals[0].enemy] : B.questFoes.group(e, e.enemies, q.goals.map(g => [g.enemy]), q.goals.map(g => g.foes), kinds => kinds[0]);
    if (!en.length || en.some(x => B.enemyKind.isDummy(B.ENEMIES[x])) || seen.has(en.join())) continue; seen.add(en.join()); out.push({ k: q.k, en, size: e.size });
  }
  return pick(out.sort((a, b) => a.k < b.k ? -1 : 1), solo ? 10 : 6);
}
function job({ race, cls, spec, L, kind }) {
  const o = { race, cls, spec, L, kind, n: 0, win: 0, secs: 0, dps: 0, hp: 0, party: 0, racial: 0 };
  for (const f of fightsOf(L, kind === 'solo')) {
    const party = kind === 'solo' ? [SIM.hero(cls, spec, L, SIM.green)] : SIM.party(cls, spec, L, f.size, SIM.green); party.forEach(p => { if (CLASSES[race].includes(p.cls)) p.race = race; });
    const e = B.ENCOUNTERS[f.k], saved = e.enemies; e.enemies = f.en;
    try { for (let s = 0; s < N; s++) {
      const st = B.createBattle({ encounter: f.k, level: L, main: cls, seed: s * 7919 + 13, party: JSON.parse(JSON.stringify(party)) }), h = st.heroes[0]; let guard = 0;
      while (!st.over && guard++ < 60000) for (const x of B.step(st)) if (x.t === 'skill' && /^r_/.test(x.skill)) o.racial++;
      const secs = Math.max(1, st.sec), left = x => Math.max(0, x.hp) / x.maxHp;
      o.n++; o.win += st.result === 'win'; o.secs += secs; o.hp += left(h); o.party += st.heroes.reduce((a, x) => a + left(x), 0) / st.heroes.length;
      o.dps += (h.stats.dmg + (st.pets || []).reduce((a, p) => a + (p.owner === h.id && p.stats ? p.stats.dmg : 0), 0)) / secs;
    } } finally { e.enemies = saved; }
  }
  for (const k of ['win', 'secs', 'dps', 'hp', 'party', 'racial']) o[k] /= o.n || 1;
  return o;
}
if (!isMainThread) parentPort.on('message', j => parentPort.postMessage(Object.assign(job(j), { i: j.i })));
else (async () => {
  const jobs = [], rows = [];
  for (const race in CLASSES) for (const cls of CLASSES[race]) if (!ONLY || ONLY.split(',').includes(cls)) for (const spec of Object.keys(B.CLASSES[cls].specs)) for (const L of LEVELS) for (const kind of ['solo', 'party']) jobs.push({ race, cls, spec, L, kind, i: jobs.length });
  await Promise.all(Array.from({ length: require('node:os').availableParallelism() }, () => new Promise((done, fail) => {
    const w = new Worker(__filename, { workerData: args }), next = () => { const j = jobs.shift(); if (j) w.postMessage(j); else w.terminate().then(done); };
    w.on('error', fail); w.on('message', r => { rows[r.i] = r; next(); }); next();
  })));
  const some = rows.filter(r => r.n), mean = (l, k) => l.reduce((a, r) => a + r[k], 0) / l.length;
  for (const kind of ['solo', 'party']) for (const race in CLASSES) { const l = some.filter(r => r.kind === kind && r.race === race); if (l.length) console.log(`${kind} ${race}: win ${(mean(l, 'win') * 100).toFixed(1)}%, ${mean(l, 'secs').toFixed(1)} s, hero ${mean(l, 'dps').toFixed(2)}/s, health left ${(mean(l, 'hp') * 100).toFixed(1)}%, party ${(mean(l, 'party') * 100).toFixed(1)}%, racial used ${mean(l, 'racial').toFixed(2)}`); }
  if (opt('--json')) require('node:fs').writeFileSync(opt('--json'), JSON.stringify(some));
})();
