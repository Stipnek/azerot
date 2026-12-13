'use strict';
// Report, not a regression gate (owner 2026-12-09: the Protection warrior must be a tank you can level with, as in Classic).
// One hero alone, own level = enemy level, two enemies of the zone at that level (solo enemy curve), companion talent line of the spec,
// Classic starter-like bonuses as sim_early.cjs. Per spec: win rate, HP lost (losses count 100%), battle length in the hero's turns.
// --ref-gear: the hero in the reference gear of the level (SLOT-01 PR 2, scripts/lib_reference_gear.cjs) instead of the starter-like bonuses.
// Run: node scripts/sim_tank.cjs [N=40] [--levels 10,12,14,16,18,20] [--ref-gear]   SPEC_STATS='{"warrior:prot":{"atk":80}}' overrides spec stats for one run.
const B = require('./lib_engine_load.cjs')();
const args = process.argv.slice(2), N = +args.find(a => /^\d+$/.test(a)) || 40;
const LV = args.includes('--levels') ? args[args.indexOf('--levels') + 1].split(',').map(Number) : [10, 12, 14, 16, 18, 20];
const MOBS = { 10: ['youngGoretusk', 'riverpawRunt'], 11: ['looter', 'harvester'], 12: ['looter', 'riverpawMiner'], 13: ['murlocWarrior', 'looter'], 14: ['murlocWarrior', 'pillager'],
  15: ['pillager', 'trapper'], 16: ['trapper', 'looter'], 17: ['trapper', 'pillager'], 18: ['starvingDireWolf', 'skeletalHorror'], 19: ['skeletalHorror', 'fleshEater'], 20: ['fleshEater', 'skeletalHorror'] };
if (process.env.SPEC_STATS) for (const [k, v] of Object.entries(JSON.parse(process.env.SPEC_STATS))) { const [c, sp] = k.split(':'); Object.assign(B.CLASSES[c].specs[sp], v); }
const REF = args.includes('--ref-gear') ? require('./lib_reference_gear.cjs')(B) : null;
const SPECS = [['warrior', 'prot'], ['warrior', 'arms'], ['warrior', 'fury'], ['paladin', 'prot'], ['druid', 'bear']];
B.ENCOUNTERS.__tank = { name: 'sim', place: 'sim', type: 'solo', size: 1, level: 1, enemies: [] };
function run(cls, spec, L, enemies, seed) {
  const e = B.ENCOUNTERS.__tank; e.level = L; e.enemies = enemies;
  const st = B.createBattle({ encounter: '__tank', level: L, main: cls, seed, party: [{ cls, spec, level: L, race: 'human', statBonuses: REF ? REF.bonuses(cls, spec, L) : { armorFlat: 8, stamina: 1, [B.primaryKey(cls, spec)]: 1 } }] });
  const m = st.heroes[0]; let turns = 0, g = 0;
  while (!st.over && g++ < 8000) for (const x of B.step(st)) if (x.t === 'turn' && x.id === m.id) turns++;
  return { win: st.result === 'win', lost: st.result === 'win' ? 1 - Math.max(0, m.hp) / m.maxHp : 1, turns };
}
const pct = x => String(Math.round(x * 100)).padStart(3) + '%';
console.log('level spec          | win  | HP lost | turns (wins)');
for (const L of LV) for (const [cls, spec] of SPECS) {
  let win = 0, lost = 0, n = 0, turns = 0;
  for (const mob of MOBS[L]) for (let s = 0; s < N; s++) { const r = run(cls, spec, L, [mob, mob], s * 7919 + 17); n++; win += r.win; lost += r.lost; if (r.win) turns += r.turns; }
  console.log(`L${String(L).padEnd(3)} ${(cls + ':' + spec).padEnd(13)} | ${pct(win / n)} | ${pct(lost / n)}    | ${win ? (turns / win).toFixed(1) : '-'}`);
}
