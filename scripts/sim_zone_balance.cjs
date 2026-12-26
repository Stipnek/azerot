'use strict';
// Balance REPORT (not a regression gate; owner 2026-12-24, PLAN item 6): every quest fight of every zone and the Deadmines, for all 24 specializations.
// Run: node scripts/sim_zone_balance.cjs [N=12] [--cls warrior,mage] [--ahead 0] [--arrive] [--runs 3] [--route] [--rest 1 [--perkill 1] [--outside]] [--dungeon stockade [--levels 22,25]] [--json out.json]   (one process per class keeps it under a minute)
// Hero: in the reference gear of the level (scripts/lib_reference_gear.cjs: quest rewards, the vendor within the purse; no enemy drops),
//   the companion talent line, hunter with a wolf, warlock with an imp. Level: the quest's own (--ahead adds levels; --arrive takes the hero's real level when the quest opens on the route).
// Solo goal quests start with 1-2 enemies, as the game does (soloPack), with --hardcore 1-3: the seeds take 1, 2 (, 3) in turn, `by` keeps them apart.
//   «Пулл», ambushes and what is left of the hero after the previous fight are not modelled: every fight starts at full health.
// Group quests: a party of the quest's size with a tank and a healer, common companions of the hero's level.
// The route line: the hero's level on arrival in each quest (lowest quest first, Classic XP for kills and quests, no ambushes; extra kills only when no quest is open: `ground`).
// Dungeons (owner 2026-12-24: every check of experience and levelling takes at least three runs, and the quests of the dungeon): each dungeon of the game is run --runs times (3; 0 - none)
//   one level below its own, its quest is turned in once, and the hero wears its loot in the quests after. --route prints only the route; --dungeon runs only that dungeon, at --levels.
// --rest H [--perkill M]: rested experience (B.rest, plan 1.4): the hero plays H hours a day, M minutes of play an enemy (1; the playthrough of 2026-12-25 took 0.25 at x8), and is left in a tavern
//   for the rest of the day (--outside: anywhere else). The route line adds the days and the experience rest gave.
// Seeds: s*7919+13.
const B = require('./lib_engine_load.cjs')(), lib = require('./lib_reference_gear.cjs'), G = require('./fixtures/quest-graph.json');
const args = process.argv.slice(2), opt = (k, d) => args.includes(k) ? args[args.indexOf(k) + 1] : d;
const N = +(args[0] && /^\d+$/.test(args[0]) ? args[0] : 12), AHEAD = +opt('--ahead', 0), GUARD = 20000, SOLO_PACK = args.includes('--hardcore') ? 3 : 2, RUNS = +opt('--runs', 3), S10 = B.specTalents.CONFIG.specLevel;
const GEAR = lib(B), DUNGEON_GEAR = lib(B, { dungeons: true });
const RACE = { druid: 'nelf', hunter: 'dwarf' }, PET = { hunter: 'wolf', warlock: 'imp' };
const CLS = opt('--cls', Object.keys(B.CLASSES).join()).split(',');
const talentsOf = (cls, spec, L) => cls === 'warrior' && spec === 'arms' ? { proto: 'arms', integratedArms: true, talents: B.armsIntegrated.line(L) } : (r => r ? { talents: r.line(L) } : {})(B.specTalents.rules(cls, spec));
function hero(cls, spec, L, gear) {
  if (L < S10) spec = B.CLASSES[cls].def;
  return Object.assign({ cls, spec, level: L, main: true, race: RACE[cls] || 'human', pet: PET[cls], statBonuses: gear.bonuses(cls, spec, L), weapons: gear.weapons(cls, spec, L) }, L < S10 ? { neutralTraining: true } : talentsOf(cls, spec, L));
}
function party(cls, spec, L, size, gear) {
  const role = L < S10 ? 'dd' : B.CLASSES[cls].specs[spec].role, out = [hero(cls, spec, L, gear)], add = (c, s) => out.push({ cls: c, spec: s, level: L, outfit: 0, race: RACE[c] || 'human', pet: PET[c] });
  if (size > 1 && role !== 'tank') add('warrior', 'prot');
  if (size > 1 && role !== 'heal') add('priest', 'holy');
  for (const [c, s] of [['mage', 'fire'], ['rogue', 'combat'], ['hunter', 'mm']]) if (out.length < size) add(c, s); // a tank or a healer brings three damage dealers
  return out;
}
const goalList = (q, cap, solo) => { // prepareQuestEnemies: solo takes the kinds in turn, a group quest fills them in order
  const left = q.goals.map(g => g.foes), a = [];
  if (solo) for (let r = 0; a.length < cap && left.some(n => n > 0); r++) { const i = r % left.length; if (left[i] > 0) { a.push(q.goals[i].enemy); left[i]--; } }
  else q.goals.forEach((g, i) => { for (; left[i] > 0 && a.length < cap; left[i]--) a.push(g.enemy); });
  return a;
};
function fight(key, enemies, heroes, seed) {
  const e = B.ENCOUNTERS[key], saved = e.enemies; if (enemies) e.enemies = enemies;
  try {
    const st = B.createBattle({ encounter: key, level: heroes[0].level, main: heroes[0].cls, seed, party: JSON.parse(JSON.stringify(heroes)) });
    let g = 0; while (!st.over && g++ < GUARD) B.step(st);
    if (!st.over) throw new Error('no end in ' + GUARD + ' steps');
    const win = st.result === 'win', m = st.heroes[0];
    return { win, lost: win ? 1 - Math.max(0, m.hp) / m.maxHp : 1 };
  } finally { e.enemies = saved; }
}

const quests = G.quests.filter(q => { const e = B.ENCOUNTERS[q.k]; return e && !q.intro && e.type !== 'dungeon' && (q.goals || (e.type !== 'talk' && e.enemies.length)) && !(q.goals ? q.goals.map(g => g.enemy) : e.enemies).some(x => B.enemyKind.isDummy(B.ENEMIES[x])); });

// Route: levels on arrival
const REST = opt('--rest') ? { hours: +opt('--rest'), perKill: +opt('--perkill', 1), pool: { at: 0, xp: 0 }, days: 0, minutes: 0, gave: 0, at: {} } : null;
const WORLD = require('../src/generated/quest-data.json');
const arrive = {}, ground = {}, seen = {}; { const done = new Set(), all = G.quests.filter(q => B.ENCOUNTERS[q.k]); let xp = 0;
  const kill = (base, n) => { // the experience of n enemies; the played minutes bring the next night in the tavern
    xp += base; if (!REST) return;
    const more = B.rest.spend(REST.pool, base); xp += more; REST.gave += more; REST.minutes += n * REST.perKill;
    while (REST.minutes >= REST.hours * 60 * (REST.days + 1)) { REST.days++; REST.pool.at = 0; B.rest.pass(REST.pool, (24 - REST.hours) * 3600000, !args.includes('--outside'), B.levelProgress(xp).need); }
    for (const l of [10, 15, 20, 25, 30, 40]) if (!REST.at[l] && B.levelOf(xp) >= l) REST.at[l] = [REST.days, REST.gave, REST.minutes];
  };
  const dungeons = RUNS ? Object.keys(B.DUNGEONS) : [];
  for (;;) {
    for (const k of dungeons.filter(d => B.levelOf(xp) >= B.DUNGEONS[d].level - 1)) {
      const D = B.DUNGEONS[k], classicXp = B.CLASSIC_QUEST_XP['dungeon:' + k];
      for (let i = 0; i < RUNS; i++) for (const r of D.rooms.concat(D.optional || [])) kill(B.xpFor(B.levelOf(xp), B.ENCOUNTERS[r]), B.ENCOUNTERS[r].enemies.length);
      if (classicXp) xp += B.xpFor(B.levelOf(xp), { level: D.level, classicXp });
      dungeons.splice(dungeons.indexOf(k), 1);
    }
    const L = B.levelOf(xp), open = all.filter(q => !done.has(q.k) && q.need.every(n => done.has(n) || !all.some(x => x.k === n)) && (!q.minLevel || L >= q.minLevel)).sort((a, b) => B.ENCOUNTERS[a.k].level - B.ENCOUNTERS[b.k].level || a.k.localeCompare(b.k));
    if (!open.length) { // nothing is open yet: kill enemies of the own level up to the next quest's minLevel
      const next = Math.min(...all.filter(q => !done.has(q.k) && q.need.every(n => done.has(n) || !all.some(x => x.k === n))).map(q => q.minLevel || 0));
      if (!Number.isFinite(next)) break; while (B.levelOf(xp) < next) { kill(Math.round(B.mobXp(L, L) * B.XP_GAIN), 1); ground[next] = (ground[next] || 0) + 1; } continue;
    }
    const q = open[0], e = B.ENCOUNTERS[q.k], w = WORLD.quests[q.k].quest || {}, give = enc => { const got = B.xpShares(enc, [{ cls: 'me', level: B.levelOf(xp), main: true, fights: true }])[0].xp; if (B.killXp(enc)) kill(got, enc.kills.length); else xp += got; };
    for (const at of new Set([w.t, w.d, w.e || w.t])) { const p = WORLD.places[at]; if (p && p.explore && !seen[at]) { seen[at] = 1; give({ explore: p.explore }); } } // every place gives its experience once
    arrive[q.k] = L; if (q.goals && !(RUNS && w.dungeon)) q.goals.forEach(g => { /* the kills of a dungeon quest are those of the runs above */ for (let i = 0; i < g.foes; i++) give(Object.assign({}, e, { kills: [B.foeKill(e, g.enemy)] })); });
    give(e); done.add(q.k);
  }
}

const BANDS = [[1, 9], [10, 14], [15, 19], [20, 24], [25, 29], [30, 34], [35, 40], [41, 60]];
console.log('Route, hero level minus quest level: ' + BANDS.map(([a, b]) => { const v = Object.keys(arrive).filter(k => B.ENCOUNTERS[k].level >= a && B.ENCOUNTERS[k].level <= b); return a + '-' + b + ' ' + (v.reduce((s, k) => s + arrive[k] - B.ENCOUNTERS[k].level, 0) / v.length).toFixed(1); }).join(', ')
  + '; extra kills to reach a level: ' + (Object.entries(ground).map(([l, n]) => l + ' - ' + n).join(', ') || 'none'));
if (REST) console.log('Rest, ' + REST.hours + ' h a day, ' + REST.perKill + ' min an enemy: ' + Object.entries(REST.at).map(([l, [d, x, m]]) => 'level ' + l + ' - day ' + (d + 1) + ', ' + (m / 60).toFixed(1) + ' h played, rest gave ' + x + ' (' + (x / B.xpAt(+l) * 100).toFixed(0) + '%)').join('; '));
if (args.includes('--route')) process.exit();

const ONLY = opt('--dungeon'), LEVELS = opt('--levels');
const rows = [], dungeon = [], t0 = Date.now();
for (const cls of CLS) for (const spec of Object.keys(B.CLASSES[cls].specs)) {
  if (!ONLY) for (const q of quests) {
    const e = B.ENCOUNTERS[q.k], solo = e.size === 1 && e.type !== 'dungeon', L = args.includes('--arrive') ? arrive[q.k] : Math.min(B.XPC.cap, e.level + AHEAD);
    if (L < S10 && spec !== B.CLASSES[cls].def) continue;
    const mates = party(cls, spec, L, e.size, RUNS ? DUNGEON_GEAR : GEAR), by = {}; let win = 0, lost = 0;
    for (let s = 0; s < N; s++) {
      const list = q.goals ? goalList(q, solo ? q.k === 'rr_menace' ? 1 : 1 + s % SOLO_PACK : e.elite ? 2 : 5, solo) : null, r = fight(q.k, list, mates, s * 7919 + 13), n = (list || e.enemies).length;
      win += r.win; lost += r.lost; by[n] = by[n] || [0, 0]; by[n][0] += r.win; by[n][1]++;
    }
    rows.push({ k: q.k, z: q.z, L, size: e.size, arrive: arrive[q.k], goals: !!q.goals, cls, spec, win: win / N, lost: lost / N, by, enemies: q.goals ? q.goals.map(g => g.enemy) : e.enemies });
  }
  for (const [dk, D] of Object.entries(B.DUNGEONS).filter(([k]) => !ONLY || k === ONLY)) for (const L of LEVELS ? LEVELS.split(',').map(Number) : [-1, 1, 3, 6].map(d => D.level + d)) for (const [name, gear] of [['quests', GEAR], ['dungeon', DUNGEON_GEAR]]) {
    let clear = 0, kills = 0; for (let s = 0; s < N; s++) { const r = B.newRun(dk, JSON.parse(JSON.stringify(party(cls, spec, L, 5, gear))), cls, L, s * 7919 + 13); B.simulateRun(r); clear += r.state === 'cleared'; kills += r.kills; }
    dungeon.push({ dungeon: dk, cls, spec, L, gear: name, clear: clear / N, kills: kills / N });
  }
}
const pct = x => String(Math.round(x * 100)).padStart(3) + '%', avg = a => a.reduce((s, r) => s + r.win, 0) / a.length;
for (const cls of CLS) for (const spec of Object.keys(B.CLASSES[cls].specs)) {
  const mine = rows.filter(r => r.cls === cls && r.spec === spec);
  console.log((cls + ' ' + spec).padEnd(17) + [...new Set(mine.map(r => r.z))].map(z => { const s = mine.filter(r => r.z === z && r.size === 1), g = mine.filter(r => r.z === z && r.size > 1); return `${z} ${s.length ? pct(avg(s)) : '-'}/${g.length ? pct(avg(g)) : '-'}`; }).join(' | ')
    + Object.keys(B.DUNGEONS).filter(k => !ONLY || k === ONLY).map(dk => ` | ${dk} ` + dungeon.filter(d => d.dungeon === dk && d.cls === cls && d.spec === spec).map(d => d.L + d.gear[0] + pct(d.clear)).join(' ')).join(''));
}
console.log(`${rows.length} rows, N=${N}, ${Math.round((Date.now() - t0) / 1000)} s`);
const out = opt('--json'); if (out) require('node:fs').writeFileSync(out, JSON.stringify({ N, AHEAD, arrive, ground, rows, dungeon }));
