'use strict';
// Balance REPORT (not a regression gate; docs/evidence/elite-damage-2026-12-26): elite and group fights through the real engine — wins, dead heroes, length, health left.
// Run: node scripts/sim_elite_damage.cjs [N=4] [--dungeon deadmines,stockade] [--quests hogger,lm_mercs] [--rares] [--levels 0,-2] [--outfit 0] [--melee tharilzun=0.36,morganth=0.16] [--json out.json]
// Party: each main of MAINS in turn in the reference gear of the level, the rest companions of the hero's level in the full set of the quality --outfit (0 common, 1 uncommon, 2 rare, 3 epic).
// --specs all: every specialization leads in turn (N fights each); the line then names the worst one.
// Levels are relative to the dungeon's or the fight's own. A run ends as in the game: cleared, wiped or left (B.autoDecide). Quests: full health at the start, the enemies the game puts there (B.questFoes); the last wave of an escort.
// --melee: a trial, the melee damage of these creatures times the number (memory only; the data of the game is changed by its generator).
// --rares: every rare enemy of the maps (script-05/246), alone or up to three heroes, as the game does (docs/evidence/rare-enemies-2026-12-26).
// --pack 5: a trial, the dungeon rooms without a boss hold this many enemies (their own kinds repeated).
// --retries 20: after a wipe the party comes back to the same room, as the game does (B.dungeonRun, docs/evidence/dungeon-death-2026-12-26), up to so many times a run; the line adds the runs cleared
//   without a wipe (what the win was before) and the wipes of the cleared ones: average, median, most.
// --foes hogger=hogger+riverpawOutrunner: a trial, the list of enemies of the fight in the zone file (memory only). --group: every fight of a quest for a party outside the dungeons.
// --size 3: the party of the fight instead of its own. Experience and coins of the enemies: B.foeKill, the coins of world-loot.json on average.
// Seeds: s*7919+13, the same for every variant.
const B = require('./lib_engine_load.cjs')(), G = require('./fixtures/quest-graph.json'), GEAR = require('./lib_reference_gear.cjs')(B);
const WORLD = require('../src/generated/quest-data.json');
const args = process.argv.slice(2), opt = (k, d) => args.includes(k) ? args[args.indexOf(k) + 1] : d, list = k => (opt(k, '') || '').split(',').filter(Boolean);
const N = /^\d+$/.test(args[0] || '') ? +args[0] : 4, LEVELS = opt('--levels', '0,-2').split(',').map(Number), OUTFIT = +opt('--outfit', 0), RETRIES = +opt('--retries', 0), GUARD = 20000;
const MAINS = opt('--specs', '') === 'all' ? Object.keys(B.CLASSES).flatMap(c => Object.keys(B.CLASSES[c].specs).map(s => [c, s])) : [['warrior', 'arms'], ['warrior', 'prot'], ['priest', 'holy'], ['mage', 'fire'], ['rogue', 'combat']];
const RACE = { druid: 'nelf', hunter: 'dwarf' }, PET = { hunter: 'wolf', warlock: 'imp' };
for (const pair of list('--melee')) {
  const [key, k] = pair.split('='), c = B.classic.creature(key);
  if (!c || !(+k > 0)) throw new Error('--melee: ' + pair);
  c.damageMultiplier *= +k; if (c.levels) for (const l of Object.values(c.levels)) { l.minDamage *= +k; l.maxDamage *= +k; }
}
for (const dk of +opt('--pack', 0) ? list('--dungeon') : []) for (const r of B.DUNGEONS[dk].rooms) { const e = B.ENCOUNTERS[r], own = e.enemies; if (!own.some(k => B.ENEMIES[k].boss)) e.enemies = Array.from({ length: +opt('--pack') }, (_, i) => own[i % own.length]); }
const talents = (cls, spec, L) => cls === 'warrior' && spec === 'arms' ? { proto: 'arms', integratedArms: true, talents: B.armsIntegrated.line(L) } : (r => r ? { talents: r.line(L) } : {})(B.specTalents.rules(cls, spec));
function party([cls, spec], L, size) {
  const role = B.CLASSES[cls].specs[spec].role, mate = (c, s) => ({ cls: c, spec: s, level: L, outfit: OUTFIT, race: RACE[c] || 'human', pet: PET[c] });
  const out = [Object.assign({ cls, spec, level: L, main: true, race: RACE[cls] || 'human', pet: PET[cls], statBonuses: GEAR.bonuses(cls, spec, L), weapons: GEAR.weapons(cls, spec, L) }, talents(cls, spec, L))];
  if (size > 1 && role !== 'tank') out.push(mate('warrior', 'prot'));
  if (size > 1 && role !== 'heal') out.push(mate('priest', 'holy'));
  for (const [c, s] of [['mage', 'fire'], ['rogue', 'combat'], ['hunter', 'mm']]) if (out.length < size) out.push(mate(c, s));
  return out;
}
const copy = x => JSON.parse(JSON.stringify(x)), health = st => st.heroes.reduce((a, h) => a + Math.max(0, h.hp) / h.maxHp, 0) / st.heroes.length, dead = st => st.heroes.filter(h => h.hp <= 0).length;
function play(st) { let g = 0; while (!st.over && g++ < GUARD) B.step(st); if (!st.over) throw new Error('no end in ' + GUARD + ' steps'); return { win: st.result === 'win', dead: dead(st), secs: st.sec || 0, hp: health(st) }; }
function dungeonRun(dk, heroes, seed) {
  const run = B.newRun(dk, copy(heroes), heroes[0].cls, heroes[0].level, seed), rooms = [];
  while (run.state === 'room' || run.state === 'between') {
    if (run.state === 'between') { const d = B.autoDecide(run); if (d === 'exit' && !RETRIES) { run.state = 'exit'; break; } if (d === 'rest') B.restRun(run); run.state = 'room'; continue; }
    const key = B.roomKey(run), st = B.startRoom(run), r = play(st); rooms.push(Object.assign({ key }, r)); B.endRoom(run, st);
    if (run.state === 'wipe' && run.wipes <= RETRIES) run.state = 'between';
  }
  return { win: run.state === 'cleared', dead: rooms.reduce((a, r) => a + r.dead, 0), secs: rooms.reduce((a, r) => a + r.secs, 0), hp: rooms[rooms.length - 1].hp, rests: run.usedRest, wipes: run.wipes, low: Math.min(...rooms.map(r => r.hp)), rooms, end: run.state === 'cleared' ? '' : rooms[rooms.length - 1].key };
}
for (const pair of list('--foes')) { const [k, foes] = pair.split('='); B.ENCOUNTERS[k].enemies = foes.split('+'); if (foes.split('+').some(x => !B.ENEMIES[x])) throw new Error('--foes: ' + pair); }
function questFoes(k) { // prepareQuestEnemies (script-06/030); a kind of several takes its turn
  const e = B.ENCOUNTERS[k], q = G.quests.find(x => x.k === k), w = WORLD.quests[k] || {}, own = w.quest && w.quest.goals || []; let n = 0;
  if (q && q.goals && q.goals.length) return B.questFoes.group(e, e.enemies, q.goals.map((g, i) => [g.enemy, ...(own[i] && own[i].also || [])]), q.goals.map(g => g.foes), kinds => kinds[n++ % kinds.length]);
  return e.enemies.length ? e.enemies : w.gather ? w.gather.guard : w.escort.waves[w.escort.waves.length - 1]; // the guards of a gathering place, the only enemies of the quest
}
function questFight(k, heroes, seed) {
  const e = B.ENCOUNTERS[k], saved = e.enemies, type = e.type;
  e.enemies = questFoes(k); if (type === 'talk') e.type = 'group'; // the guards and the waves are a fight too
  try { return play(B.createBattle({ encounter: k, level: heroes[0].level, main: heroes[0].cls, seed, party: copy(heroes) })); } finally { e.enemies = saved; e.type = type; }
}
const COINS = require('../src/generated/world-loot.json').coins;
const worth = k => questFoes(k).reduce((s, x) => { const c = COINS[x] || [0, 0]; return { xp: s.xp + Math.round(B.xpFor(B.ENCOUNTERS[k].level, Object.assign({}, B.ENCOUNTERS[k], { kills: [B.foeKill(B.ENCOUNTERS[k], x)] }))), coins: s.coins + (c[0] + c[1]) / 2 }; }, { xp: 0, coins: 0 });
const rows = [], avg = (a, f) => a.length ? a.reduce((s, r) => s + f(r), 0) / a.length : 0, t0 = Date.now();
function measure(k, own, size, fight) {
  for (const d of LEVELS) {
    const all = []; for (const main of MAINS) for (let s = 0; s < N; s++) all.push(Object.assign({ main: main.join(':') }, fight(party(main, own + d, size), s * 7919 + 13)));
    const won = all.filter(r => r.win), ends = {}; all.forEach(r => { if (r.end) ends[r.end] = (ends[r.end] || 0) + 1; });
    const row = { k, size, foes: B.ENCOUNTERS[k] && !B.DUNGEONS[k] && k in WORLD.quests ? questFoes(k) : undefined, worth: k in WORLD.quests && B.ENCOUNTERS[k] ? worth(k) : undefined, level: own + d, n: all.length, win: won.length / all.length, dead: avg(all, r => r.dead), secs: avg(won, r => r.secs), hp: avg(won, r => r.hp), rests: avg(won, r => r.rests || 0), low: avg(won, r => r.low || 0), ends,
      byMain: Object.fromEntries(MAINS.map(m => [m.join(':'), all.filter(r => r.main === m.join(':') && r.win).length])) };
    if (all[0].rooms) { row.rooms = {}; all.forEach(r => r.rooms.forEach(x => { const y = row.rooms[x.key] = row.rooms[x.key] || { n: 0, win: 0, dead: 0, secs: 0, hp: 0 }; y.n++; y.win += x.win; y.dead += x.dead; y.secs += x.secs; y.hp += x.hp; })); }
    if (RETRIES) { const w = won.map(r => r.wipes).sort((a, b) => a - b); row.first = w.filter(x => !x).length / all.length; row.wipes = avg(won, r => r.wipes); row.median = w[w.length >> 1] || 0; row.most = w[w.length - 1] || 0; }
    rows.push(row); const worst = Math.min(...Object.values(row.byMain));
    console.log(`${k.padEnd(14)}${row.foes ? ' ' + size + 'v' + row.foes.length : ''} L${String(row.level).padEnd(2)} n${row.n} | win ${(row.win * 100).toFixed(0).padStart(3)}% | dead ${row.dead.toFixed(1)} | ${row.secs.toFixed(0).padStart(4)} s | hp ${(row.hp * 100).toFixed(0).padStart(3)}%` + (MAINS.length > 5 ? ` | worst ${(worst / N * 100).toFixed(0)}% ${Object.keys(row.byMain).filter(m => row.byMain[m] === worst).slice(0, 3).join(' ')}` : '') + (all[0].rooms ? ` | lowest room ${(row.low * 100).toFixed(0)}% | rests ${row.rests.toFixed(1)} | ends ${JSON.stringify(ends)}` : '') + (RETRIES ? ` | without a wipe ${(row.first * 100).toFixed(0)}% | wipes ${row.wipes.toFixed(1)}, median ${row.median}, most ${row.most}` : ''));
  }
}
for (const dk of list('--dungeon')) measure(dk, B.DUNGEONS[dk].level, 5, (h, s) => dungeonRun(dk, h, s));
const GROUP = args.includes('--group') ? G.quests.map(q => q.k).filter(k => { const e = B.ENCOUNTERS[k], w = WORLD.quests[k]; return e && e.size > 1 && e.type !== 'dungeon' && (e.enemies.length || w && (w.gather && w.gather.guard || w.escort)) && !e.enemies.some(x => B.enemyKind.isDummy(B.ENEMIES[x])); }) : [];
for (const k of [...list('--quests'), ...GROUP, ...(args.includes('--rares') ? Object.keys(B.rares) : [])]) measure(k, B.ENCOUNTERS[k].level, +opt('--size', 0) || B.ENCOUNTERS[k].size, (h, s) => questFight(k, h, s));
console.log(`${Math.round((Date.now() - t0) / 1000)} s`);
if (opt('--json')) require('node:fs').writeFileSync(opt('--json'), JSON.stringify(rows));
