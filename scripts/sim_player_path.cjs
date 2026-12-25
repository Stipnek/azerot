'use strict';
// New player path REPORT (not a regression gate; review 2026-12-14, owner decision K1 for the acceptance of E4 and E7).
// Run: node scripts/sim_player_path.cjs [N=20] [--only accept,path] [--allspecs] [--json out.json]
// Route: Elwynn + Westfall quests of scripts/fixtures/quest-graph.json, greedy lowest encounter level first, every fight won,
//   own XP via the engine's xpShares (as sim_campaign.cjs); goal fights at the most enemies at once (solo 2, with --hardcore 3; group 5): the worst case,
//   the game starts a solo goal fight with 1-2, in «Хардкор» 1-3 (soloPack), so HARD here is an upper bound.
// Hero: as the game builds the main hero, in the reference gear of its level (scripts/lib_reference_gear.cjs: quest rewards, the vendor,
//   the Classic starting outfit; weapons with Classic damage), hunter with a wolf, warlock with an imp; neutral training below 10, talents from 10.
//   Group quests add one free companion of the tavern (warrior main: holy priest, otherwise prot warrior) in its common outfit at its own level.
// Section accept (E4/E7 acceptance, PLAN.md): every class, every specialization from 10, alone against two enemies of its own level
//   (the non-boss enemies the route fights at that level, or at the nearest level below). Target: the worst spec of the class wins >= 70%.
// Section path: every quest fight on the route for every class (damage spec; --allspecs: every spec from 10).
//   Flags: ERROR (exception), HANG (no end in 20000 steps), ODD (other result), HARD (win < 50%), EASY (always won, < 15% HP lost).
// Section walk (only with --only walk): the solo quest fights of the route up to level 20 one after another, health and mana carried over by the game's own rules
//   (B.recovery, B.partyAid), against «full before every fight» as it was before 2026-12-25. 1-2 enemies a fight, up to 6 tries; money: coins, quests, sold loot; bought: only food
//   and water, whenever a quest starts and the bag holds less than 10. N runs a class (3 or more). Policies: before; rush: 5 s between the fights of a quest, 20 s between quests;
//   warn: also waits until the warning of the game is gone (RESTAT); wait: waits until full; nofood: rush without food; nofoodwait: until full, no food. Columns are averages of a run.
// Seeds: s*7919+13 for s in 0..N-1. --json rows carry secs: the average battle second of the last turn (fight length).
const fs = require('node:fs');
const B = require('./lib_engine_load.cjs')();
const QUEST_GEAR = require('./lib_reference_gear.cjs')(B);
const G = require('./fixtures/quest-graph.json');
const args = process.argv.slice(2), N = +args.find(a => /^\d+$/.test(a)) || 20;
const ONLY = args.includes('--only') ? new Set(args[args.indexOf('--only') + 1].split(',')) : new Set(['accept', 'path']);
const ALLSPECS = args.includes('--allspecs'), jsonOut = args.includes('--json') ? args[args.indexOf('--json') + 1] : null;
const CLS = ['warrior', 'paladin', 'druid', 'priest', 'mage', 'hunter', 'rogue', 'warlock'].filter(c => !args.includes('--cls') || args[args.indexOf('--cls') + 1].split(',').includes(c)); // --cls warrior,mage: only these
const RACE = { druid: 'nelf', hunter: 'dwarf' }, PET = { hunter: 'wolf', warlock: 'imp' };
const DD = { warrior: 'arms', paladin: 'ret', druid: 'cat', priest: 'shadow', mage: 'fire', hunter: 'mm', rogue: 'combat', warlock: 'aff' };
const ZONES = new Set(['elwynn', 'westfall']), ACCEPT = 0.7, GUARD = 20000;
const S10 = B.specTalents.CONFIG.specLevel;

// --loot [K=10]: the hero also wears what the enemies dropped on the way: K runs along the route, every killed enemy rolls its Classic table (LOOT-05);
//   the fights of a row take the runs in turn, so a win rate is the average over lucky and unlucky runs.
const LOOT = args.includes('--loot') ? +args[args.indexOf('--loot') + 1] || 10 : 0;
let runs = null, turn = 0;
function lootRuns() {
  const out = []; for (let k = 0; k < LOOT; k++) {
    let seed = k * 104729 + 17; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }, drops = [];
    for (const s of route) for (const f of s.goalFights || s.fights) for (const key of f.enemies || B.ENCOUNTERS[s.k].enemies)
      for (const [id, , property] of B.rollEnemyLoot(key, rnd)) drops.push({ id: property ? property * 100000 + id : id, level: f.mainLevel });
    out.push(require('./lib_reference_gear.cjs')(B, { drops }));
  } return out;
}
function hero(cls, L, spec) {
  const R = LOOT ? (runs = runs || lootRuns())[turn++ % LOOT] : QUEST_GEAR;
  spec = L < S10 ? B.CLASSES[cls].def : spec;
  const u = { cls, spec, level: L, main: true, race: RACE[cls] || 'human', pet: PET[cls], statBonuses: R.bonuses(cls, spec, L), weapons: R.weapons(cls, spec, L) };
  if (L < S10) u.neutralTraining = true;
  else if (cls === 'warrior' && spec === 'arms') Object.assign(u, { proto: 'arms', integratedArms: true, talents: B.armsIntegrated.line(L) });
  else { const rules = B.specTalents.rules(cls, spec); if (rules) u.talents = rules.line(L); }
  return u;
}
const freeComp = (cls, L) => cls === 'warrior' ? { cls: 'priest', spec: 'holy', level: L, outfit: 0 } : { cls: 'warrior', spec: 'prot', level: L, outfit: 0 };
const specsOf = (cls, L, all) => L < S10 ? [B.CLASSES[cls].def] : all ? Object.keys(B.CLASSES[cls].specs) : [DD[cls]];

function fight(encKey, enemies, party, seed) {
  const e = B.ENCOUNTERS[encKey], saved = e.enemies; if (enemies) e.enemies = enemies;
  try {
    const st = B.createBattle({ encounter: encKey, level: party[0].level, main: party[0].cls, seed, party: JSON.parse(JSON.stringify(party)) });
    let g = 0; while (!st.over && g++ < GUARD) B.step(st);
    const m = st.heroes[0];
    return { res: st.result || 'hang', lost: st.result === 'win' ? 1 - Math.max(0, m.hp) / m.maxHp : 1, secs: st.sec || 0 }; /* secs: секунда боя последнего хода (125) */
  } catch (err) { return { res: 'error', err: String(err && err.stack || err).split('\n').slice(0, 3).join(' | '), lost: 1 }; }
  finally { e.enemies = saved; }
}
function rate(encKey, enemies, mk) {
  const rs = []; for (let s = 0; s < N; s++) rs.push(fight(encKey, enemies, mk(), s * 7919 + 13));
  const n = rs.length, err = rs.find(r => r.res === 'error');
  return { win: rs.filter(r => r.res === 'win').length / n, lost: rs.reduce((a, r) => a + r.lost, 0) / n, secs: rs.reduce((a, r) => a + (r.secs || 0), 0) / n, hang: rs.filter(r => r.res === 'hang').length,
    other: rs.filter(r => !['win', 'lose', 'hang', 'error'].includes(r.res)).map(r => r.res), err: err ? err.err : '' };
}

// Route
const Q = G.quests.filter(q => ZONES.has(q.z) && B.ENCOUNTERS[q.k] && !q.intro);
const done = new Set(), route = []; let xpMain = 0, xpComp = 0;
for (let guard = 0; guard < 200; guard++) {
  const Lm = B.levelOf(xpMain);
  const open = Q.filter(q => !done.has(q.k) && q.need.every(n => done.has(n) || !Q.some(x => x.k === n)) && (!q.minLevel || Lm >= q.minLevel))
    .sort((a, b) => B.ENCOUNTERS[a.k].level - B.ENCOUNTERS[b.k].level || a.k.localeCompare(b.k));
  if (!open.length) break;
  const q = open[0], e = B.ENCOUNTERS[q.k];
  const step = { k: q.k, zone: q.z, size: e.size, encLevel: e.level, mainLevel: Lm, compLevel: B.levelOf(xpComp), fights: [] };
  const share = (enc, fights) => { const x = B.xpShares(enc, [{ cls: 'me', level: B.levelOf(xpMain), main: true, fights: true }, { cls: 'c', level: B.levelOf(xpComp), fights }]); xpMain += x[0].xp; xpComp += x[1].xp; };
  if (q.goals) {
    const solo = e.size === 1 && e.type !== 'dungeon', cap = solo ? (args.includes('--hardcore') ? 3 : 2) : 5, left = q.goals.map(g => g.foes);
    while (left.some(n => n > 0)) {
      const en = []; q.goals.forEach((g, i) => { const n = Math.min(left[i], cap - en.length); for (let j = 0; j < n; j++) en.push(g.enemy); left[i] -= n; });
      (step.goalFights = step.goalFights || []).push({ enemies: en, mainLevel: B.levelOf(xpMain) }); // every fight, repeats too: their loot counts
      if (!step.fights.some(f => f.enemies.join() === en.join() && f.mainLevel === B.levelOf(xpMain))) step.fights.push({ enemies: en, mainLevel: B.levelOf(xpMain) });
      share(Object.assign({}, e, { xpMult: 0.12 * en.length }), false);
    }
  } else if (e.type !== 'talk' && e.enemies.length) step.fights.push({ enemies: null, mainLevel: Lm });
  share(e, e.size !== 1); done.add(q.k); step.levelAfter = B.levelOf(xpMain); route.push(step);
}
console.log('route: ' + route.map(s => s.k + '@' + s.mainLevel).join(' '));
console.log('end level ' + B.levelOf(xpMain) + ', companion ' + B.levelOf(xpComp) + '; N=' + N);
const pct = x => String(Math.round(x * 100)).padStart(3) + '%';
const report = { route, accept: [], path: [] };

if (ONLY.has('accept')) {
  // Non-boss, non-dummy enemies the route fights, by the main hero's level at the fight.
  const byLevel = new Map();
  for (const s of route) for (const f of s.fights) for (const x of f.enemies || B.ENCOUNTERS[s.k].enemies) {
    const d = B.ENEMIES[x]; if (!d || d.boss || B.enemyKind.isDummy(d)) continue;
    if (!byLevel.has(f.mainLevel)) byLevel.set(f.mainLevel, new Set()); byLevel.get(f.mainLevel).add(x);
  }
  const levels = [...byLevel.keys()].sort((a, b) => a - b);
  B.ENCOUNTERS.__path = { name: 'sim', place: 'sim', type: 'solo', size: 1, level: 1, enemies: [] };
  console.log('\n== accept: alone vs 2 enemies of own level, worst spec of the class >= ' + Math.round(ACCEPT * 100) + '% ==');
  for (let L = 2; L <= 20; L++) {
    const from = levels.filter(x => x <= L).pop(); if (from === undefined) continue;
    const mobs = [...byLevel.get(from)];
    B.ENCOUNTERS.__path.level = L;
    for (const cls of CLS) {
      const rows = specsOf(cls, L, true).map(spec => {
        const rs = mobs.map(m => rate('__path', [m, m], () => [hero(cls, L, spec)]));
        return { spec, win: rs.reduce((a, r) => a + r.win, 0) / rs.length, lost: rs.reduce((a, r) => a + r.lost, 0) / rs.length, secs: Math.round(rs.reduce((a, r) => a + r.secs, 0) / rs.length * 10) / 10, err: (rs.find(r => r.err) || {}).err || '' };
      });
      const worst = rows.reduce((a, r) => r.win < a.win ? r : a);
      report.accept.push({ L, cls, mobs, rows });
      console.log(`L${String(L).padEnd(3)} ${cls.padEnd(8)} | ${rows.map(r => r.spec + ' ' + pct(r.win)).join(' ')} | worst ${worst.spec} ${pct(worst.win)} ${worst.win >= ACCEPT ? 'ok' : 'LOW'} | ${mobs.join(',')}${worst.err ? ' | ERROR ' + worst.err : ''}`);
    }
  }
}

if (ONLY.has('path')) {
  console.log('\n== path: quest fights on the route ==');
  for (const s of route) for (const f of s.fights) {
    const en = f.enemies || B.ENCOUNTERS[s.k].enemies;
    if (en.some(x => B.enemyKind.isDummy(B.ENEMIES[x]))) continue;
    for (const cls of CLS) for (const spec of specsOf(cls, f.mainLevel, ALLSPECS)) {
      const r = rate(s.k, f.enemies, () => s.size === 1 ? [hero(cls, f.mainLevel, spec)] : [hero(cls, f.mainLevel, spec), freeComp(cls, s.compLevel)]);
      const flag = r.err ? 'ERROR' : r.hang ? 'HANG' : r.other.length ? 'ODD' : r.win < 0.5 ? 'HARD' : r.win >= 1 && r.lost < 0.15 ? 'EASY' : '';
      report.path.push({ k: s.k, size: s.size, encLevel: s.encLevel, L: f.mainLevel, Lc: s.compLevel, enemies: en.join(','), cls, spec, ...r, flag });
      console.log([s.k, 'size ' + s.size, 'q' + s.encLevel, 'L' + f.mainLevel + '/' + s.compLevel, cls + ':' + spec, en.join(','), pct(r.win), 'lost ' + pct(r.lost), flag, r.err].filter(Boolean).join(' | '));
    }
  }
}
if (ONLY.has('walk')) {
  const QD = require('../src/generated/quest-data.json'), HEALERS = new Set(['priest', 'druid', 'paladin']);
  const goods = kind => Object.values(QD.items).filter(i => i.buy && i.restores === kind).sort((a, b) => (a.requiredLevel || 1) - (b.requiredLevel || 1));
  const GOODS = { health: goods('health'), mana: goods('mana') };
  const probe = (cls, L) => B.createBattle({ encounter: route[0].k, level: L, main: cls, seed: 1, party: [JSON.parse(JSON.stringify(hero(cls, L, DD[cls])))] }).heroes[0];
  const walk = (cls, policy, run) => {
    let seed = run * 7919 + 13; const rnd = () => { seed = seed * 16807 % 2147483647; return seed / 2147483647; };
    const full = policy === 'before', food = ['rush', 'warn', 'wait'].includes(policy), waits = policy.endsWith('wait') || policy === 'warn', bag = {}, o = { fights: 0, deaths: 0, stuck: 0, food: 0, water: 0, spent: 0, money: 0, wait: 0, hurt: 0, broke: 0, level: 1 };
    let xp = 0, share = { hp: 1, mana: 1 }, meal = { health: null, mana: null }, stats = {};
    if (food) B.recovery.starter(RACE[cls] || 'human', cls).forEach(([id, n]) => { bag[id] = n; });
    const L = () => Math.min(20, B.levelOf(xp)), at = l => stats[l] = stats[l] || probe(cls, l);
    const slot = kind => Object.keys(bag).map(id => QD.items[id]).filter(i => i.restores === kind && bag[i.id] > 0 && (i.requiredLevel || 1) <= L()).sort((a, b) => b.meal[0] - a.meal[0])[0];
    const pass = secs => {
      const h = at(L()), spi = h.classic.stats.spi, m = { level: L(), hp: share.hp * h.maxHp, maxHp: h.maxHp, mana: share.mana * h.maxMana, maxMana: h.maxMana, unit: h.manaUnit || 1, meal, hpTick: B.classic.spiritHealthPerTick(cls, spi), manaTick: B.classic.spiritManaPerTick(cls, spi) };
      B.recovery.pass([m], secs, (x, kind) => {
        const own = cls === 'mage' && B.recovery.conjured(L(), kind, L()); if (own) return { id: 'mage', count: 1, ...own };
        const i = food && slot(kind); return i ? { id: i.id, amount: i.meal[0], secs: i.meal[1], level: i.requiredLevel || 1, count: bag[i.id] } : null;
      }, id => { if (id === 'mage') return; bag[id]--; o[QD.items[id].restores === 'health' ? 'food' : 'water']++; });
      share = { hp: m.hp / m.maxHp, mana: m.maxMana ? m.mana / m.maxMana : 1 };
    };
    const low = () => policy === 'warn' ? weak() : share.hp < 1 || share.mana < 1, weak = () => share.hp < B.RESTAT.hp || share.mana < B.RESTAT.mana;
    const oneFight = (k, enemies, gap) => {
      for (let t = 0; t < 6; t++) {
        if (!full) { pass(gap); for (let g = 0; waits && low() && g < 300; g++) { pass(2); o.wait += 2; } if (weak()) o.hurt++; }
        const l = L(), e = B.ENCOUNTERS[k], old = e.enemies, h = at(l); let st; e.enemies = enemies;
        try { st = B.createBattle({ encounter: k, level: l, main: cls, seed: 1 + Math.floor(rnd() * 1e9), party: [JSON.parse(JSON.stringify(hero(cls, l, DD[cls])))], carry: full ? undefined : [{ hp: Math.max(1, share.hp * h.maxHp), mana: share.mana * h.maxMana }] }); let g = 0; while (!st.over && g++ < GUARD) B.step(st); } finally { e.enemies = old; }
        const m = st.heroes[0], c = { hp: Math.max(0, m.hp), maxHp: m.maxHp, mana: m.mana, maxMana: m.maxMana }; o.fights++; meal = { health: null, mana: null };
        B.partyAid([m], [c]); share = { hp: c.hp / c.maxHp, mana: c.maxMana ? c.mana / c.maxMana : 1 }; if (!full) pass(0);
        if (st.result !== 'win') { o.deaths++; continue; }
        for (const x of enemies) { o.money += B.rollEnemyCoins(x, rnd); for (const [id, n] of B.rollEnemyLoot(x, rnd)) { const i = QD.items[id]; if (!i) continue; if (food && i.meal) bag[id] = (bag[id] || 0) + n; else o.money += (i.price || 0) * n; } }
        return;
      }
      o.stuck++;
    };
    const gain = x => { const was = L(); xp += x; if (L() > was) share = { hp: 1, mana: 1 }; };
    for (const s of route) {
      if (L() >= 20) break; const e = B.ENCOUNTERS[s.k], solo = e.size === 1 && e.type !== 'dungeon', q = QD.quests[s.k], mine = enc => gain(B.xpShares(enc, [{ cls: 'me', level: B.levelOf(xp), main: true, fights: true }])[0].xp);
      if (food) for (const kind of ['health', 'mana']) {
        if (kind === 'health' ? HEALERS.has(cls) || cls === 'mage' && L() >= 6 : !at(L()).maxMana || cls === 'mage' && L() >= 4) continue;
        const i = GOODS[kind].filter(x => (x.requiredLevel || 1) <= L()).slice(-(+process.env.TIER || 1))[0], have = () => Object.keys(bag).reduce((a, id) => a + (QD.items[id].restores === kind && (QD.items[id].requiredLevel || 1) <= L() ? bag[id] : 0), 0);
        while (have() < 10 && o.money >= i.buy[1]) { o.money -= i.buy[1]; o.spent += i.buy[1]; bag[i.id] = (bag[i.id] || 0) + i.buy[0]; }
        if (!have()) o.broke++;
      }
      const real = list => solo && !list.some(x => B.enemyKind.isDummy(B.ENEMIES[x])); let gap = 20;
      if (s.goalFights) { const left = s.goalFights.flatMap(f => f.enemies); while (left.length) { const n = solo ? 1 + Math.floor(rnd() * 2) : 5, en = left.splice(0, n); if (real(en)) { oneFight(s.k, en, gap); gap = 5; } mine(Object.assign({}, e, { xpMult: 0.12 * en.length })); } }
      else if (e.type !== 'talk' && e.enemies.length && real(e.enemies)) oneFight(s.k, e.enemies, gap);
      mine(e); o.money += q && q.money || 0;
    }
    o.level = L(); return o;
  };
  console.log('\n== walk: solo fights to level 20, health and mana carried over; ' + N + ' runs ==');
  report.walk = [];
  for (const cls of CLS) for (const policy of ['before', 'rush', 'warn', 'wait', 'nofood', 'nofoodwait']) {
    const rs = Array.from({ length: N }, (_, i) => walk(cls, policy, i + 1)), row = { cls, policy }; for (const k of Object.keys(rs[0])) row[k] = Math.round(rs.reduce((a, r) => a + r[k], 0) / N * 10) / 10;
    row.wait = Math.round(row.wait / row.fights * 10) / 10; report.walk.push(row);
    console.log(cls.padEnd(8) + policy.padEnd(11) + Object.keys(row).slice(2).map(k => k + ' ' + row[k]).join(' | '));
  }
}
if (jsonOut) fs.writeFileSync(jsonOut, JSON.stringify(report, null, 1));
