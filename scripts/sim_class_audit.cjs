'use strict';
// Class audit REPORT (not a regression gate): every specialization alone, in a party and in the dungeons, on the way 1-35.
// Run: node scripts/sim_class_audit.cjs [N=10] [--only solo,two,party,dungeon,pairs,bad] [--cls druid,mage] [--levels 5,10,15,20,25,30,35] [--json out.json]   (a worker per processor core)
// Everybody is dressed (scripts/lib_sim_party.cjs): the hero in the full green set of the level, companions in green outfits;
//   --gear quest: the poor case - the hero in what quests and vendors gave (scripts/lib_reference_gear.cjs), green companions. --rarity 0-4: the companions' outfit.
//   --without blink,scorch: the hero does not know these abilities, the seeds are the same: is the ability worth its use.
//   solo    - the hero alone in the solo quest fights of the level (quest level within one of it, up to 6, one enemy as the game starts them).
//   two     - two at once (a pull), only the ordinary enemies the quest wants five of or more, of the hero's level.
//   party   - the group quests of the level (within two, up to 4), a party of the quest's size: the hero in its role, a Protection warrior, Holy priest, fire mage, rogue, hunter.
//   dungeon - the whole Deadmines at 19, 21 and 24 and the Stockade at 25, 27 and 30 with the same party of five. No food of the bag is modelled.
//   pairs   - every tank with every healer in the same dungeons (fire mage as the hero, companions of the tavern).
//             --at 0|1|2: which of the three levels of the dungeon for `pairs` (1) and `bad` (2).
//   bad     - the hero in the set of another specialization of its class (a healer in the bear's leather, a tank in cloth), in the role of its own specialization; `own` - its own set.
// For every fighter: how often it died, the share of the fight when it ran out of mana (first below 10%), what the mana went to (measured at the spending itself, the talents counted in),
//   and the abilities of its kit nobody saw. `tank` - the tank lived to the end of the fight. A dungeon room is one fight.
// Seeds: s*7919+13.
const { Worker, isMainThread, parentPort, workerData } = require('node:worker_threads');
const args = isMainThread ? process.argv.slice(2) : workerData.args, opt = (k, d) => args.includes(k) ? args[args.indexOf(k) + 1] : d;
const N = +(args[0] && /^\d+$/.test(args[0]) ? args[0] : 10), ONLY = opt('--only', 'solo,two,party,dungeon,pairs,bad').split(','), LEVELS = opt('--levels', '5,10,15,20,25,30,35').split(',').map(Number);
const B = require('./lib_engine_load.cjs')(), G = require('./fixtures/quest-graph.json');
const SIM = require('./lib_sim_party.cjs')(B), POOR = opt('--gear', 'green') === 'quest', GEAR = POOR ? require('./lib_reference_gear.cjs')(B) : SIM.green;
const CLS = opt('--cls', Object.keys(B.CLASSES).join()).split(','), RARITY = +opt('--rarity', 1), WITHOUT = opt('--without', '').split(','), OOM = 0.1, GUARD = 60000;
const DUNGEON_LEVELS = { deadmines: [19, 21, 24], stockade: [25, 27, 30], gnomeregan: [29, 32, 35] };
const seedOf = s => s * 7919 + 13;

// One measured fight: B.step to the end, the numbers of every hero go to `out[index]`.
function measure(st, out, fight) {
  st.heroes[0].skills = st.heroes[0].skills.filter(s => !WITHOUT.includes(s));
  const watch = st.heroes.map((h, i) => {
    const o = out[i] = out[i] || { key: h.cls + ':' + h.spec, role: h.role, fights: 0, died: 0, first: 0, oom: 0, oomAt: 0, mana: {}, casts: {}, kit: {}, left: 0, dmg: 0, heal: 0 };
    h.skills.forEach(s => { o.kit[s] = 1; });
    let mana = h.mana; const w = { h, o, oomSec: null, dead: false, pend: [] };
    if (h.maxMana) Object.defineProperty(h, 'mana', { enumerable: true, configurable: true, get: () => mana, set: v => { if (v < mana - 1e-9) w.pend.push([mana - v, st.events.length]); mana = v; } });
    return w;
  });
  let guard = 0, someoneDied = false;
  while (!st.over && guard++ < GUARD) {
    const ev = B.step(st);
    for (const w of watch) {
      for (const [n, at] of w.pend) { // the event of the ability follows its payment; mana lost in the turn of somebody else was burnt or drained
        const next = ev.slice(at).find(x => x.t === 'skill' && x.src === w.h.id), id = st.current !== w.h.id ? 'enemy' : next ? next.skill : 'other';
        w.o.mana[id] = (w.o.mana[id] || 0) + n / w.h.maxMana;
      }
      w.pend.length = 0;
      if (w.oomSec === null && w.h.maxMana && w.h.hp > 0 && w.h.mana < OOM * w.h.maxMana) w.oomSec = st.sec || 0;
      if (!w.dead && w.h.hp <= 0) { w.dead = true; w.o.died++; if (!someoneDied) { w.o.first++; someoneDied = true; } }
    }
    for (const x of ev) if (x.t === 'skill') { const w = watch.find(y => y.h.id === x.src); if (w) w.o.casts[x.skill] = (w.o.casts[x.skill] || 0) + 1; }
  }
  if (!st.over) throw new Error('no end in ' + GUARD + ' steps');
  const secs = Math.max(1, st.sec || 0);
  for (const w of watch) { w.o.fights++; if (w.h.maxMana) w.o.left += w.h.mana / w.h.maxMana; w.o.dmg += (st.pets || []).reduce((a, p) => a + (p.owner === w.h.id && p.stats ? p.stats.dmg : 0), w.h.stats.dmg) / secs; /* the pet's too */ w.o.heal += w.h.stats.heal / secs; if (w.oomSec !== null) { w.o.oom++; w.o.oomAt += Math.min(1, w.oomSec / secs); } }
  fight.n++; fight.win += st.result === 'win'; fight.secs += secs;
  const tanks = watch.filter(w => w.h.role === 'tank'); if (tanks.length) { fight.tankFights++; fight.tank += tanks.some(w => w.h.hp > 0); }
  return st;
}
const blank = () => ({ n: 0, win: 0, secs: 0, tank: 0, tankFights: 0 });
function quest(key, enemies, party, fight, out, level) {
  const e = B.ENCOUNTERS[key], saved = e.enemies; e.enemies = enemies;
  try { for (let s = 0; s < N; s++) measure(B.createBattle({ encounter: key, level, main: party[0].cls, seed: seedOf(s), party: JSON.parse(JSON.stringify(party)) }), out, fight); } finally { e.enemies = saved; }
}
function dungeon(dk, party, L, fight, out) { // B.simulateRun with every room measured
  const rooms = {}, state = { cleared: 0, rooms: 0 }, runs = Math.max(4, N);
  for (let s = 0; s < runs; s++) {
    const run = B.newRun(dk, JSON.parse(JSON.stringify(party)), party[0].cls, L, seedOf(s));
    while (run.state === 'room' || run.state === 'between') {
      if (run.state === 'between') { const d = B.autoDecide(run); if (d === 'rest') B.restRun(run); else if (d === 'exit') { run.state = 'exit'; break; } run.state = 'room'; continue; }
      const key = B.roomKey(run), st = measure(B.startRoom(run), out, fight); rooms[key] = rooms[key] || [0, 0]; rooms[key][0]++; rooms[key][1] += st.result !== 'win'; B.endRoom(run, st);
    }
    state.cleared += run.state === 'cleared'; state.rooms += run.kills;
  }
  return { cleared: state.cleared / runs, rooms: state.rooms / runs, lostAt: rooms };
}
const pick = (list, n) => list.length <= n ? list : Array.from({ length: n }, (_, i) => list[Math.floor(i * list.length / n)]);
const real = list => list.length && !list.some(x => B.enemyKind.isDummy(B.ENEMIES[x]));
function fightsOf(L, solo) {
  const all = [], seen = new Set();
  for (const q of G.quests) {
    const e = B.ENCOUNTERS[q.k]; if (!e || q.intro || e.type === 'talk' || e.type === 'dungeon' || (e.size === 1) !== solo || Math.abs(e.level - L) > (solo ? 1 : 2)) continue;
    const en = !q.goals ? e.enemies.slice() : solo ? [q.goals[0].enemy] : B.questFoes.group(e, e.enemies, q.goals.map(g => [g.enemy]), q.goals.map(g => g.foes), kinds => kinds[0]);
    if (!real(en) || seen.has(en.join())) continue; seen.add(en.join()); all.push({ k: q.k, en, size: e.size, level: e.level, many: !!q.goals && q.goals[0].foes >= 5 && Math.abs(B.foeLevel(e, en[0]) - L) <= 1 }); // many: an ordinary enemy of the hero's level, so two of them can come
  }
  return all.sort((a, b) => a.level - b.level || (a.k < b.k ? -1 : 1));
}
const OTHER = { tank: ['heal', 'dd'], heal: ['tank', 'dd'], dd: ['heal', 'tank'] };
// The set of another role of the class: what a player wears who took «the best for the bear» and heals.
const wrongSpec = (cls, spec) => { const S = B.CLASSES[cls].specs; for (const r of OTHER[S[spec].role]) { const o = Object.keys(S).find(k => S[k].role === r); if (o) return o; } return null; };

function job(j) {
  const { kind, cls, spec, L } = j, row = Object.assign({}, j, { fight: blank(), who: [], lost: [] });
  if (kind === 'solo' || kind === 'two') {
    for (const f of pick(fightsOf(L, true).filter(f => kind === 'solo' || f.many), 6)) { const one = blank(), en = kind === 'two' ? [f.en[0], f.en[0]] : f.en;
      quest(f.k, en, [SIM.hero(cls, spec, L, GEAR)], one, row.who, L); for (const k in one) row.fight[k] += one[k]; if (one.win < one.n) row.lost.push(`${en.join('+')} ${Math.round(one.win / one.n * 100)}%`); }
  } else if (kind === 'party') {
    for (const f of pick(fightsOf(L, false), 4)) { const one = blank(), party = SIM.party(cls, spec, L, f.size, GEAR, RARITY), out = [];
      quest(f.k, f.en, party, one, out, L); add(row.who, out); for (const k in one) row.fight[k] += one[k]; if (one.win < one.n) row.lost.push(`${f.k} ${Math.round(one.win / one.n * 100)}%`); }
  } else if (kind === 'dungeon') row.run = dungeon(j.dk, SIM.party(cls, spec, L, 5, GEAR, RARITY), L, row.fight, row.who);
  else if (kind === 'pairs') {
    const [tc, ts] = j.tank, party = [SIM.hero('mage', 'fire', L, GEAR), SIM.companion(tc, ts, L, RARITY), SIM.companion(cls, spec, L, RARITY), SIM.companion('rogue', 'combat', L, RARITY), SIM.companion('hunter', 'mm', L, RARITY)];
    row.run = dungeon(j.dk, party, L, row.fight, row.who);
  } else if (kind === 'bad') row.run = dungeon(j.dk, SIM.party(cls, spec, L, 5, j.wear ? SIM.wornAs(GEAR, j.wear) : GEAR, RARITY), L, row.fight, row.who);
  return row;
}
function add(to, from) { // the same fighter over fights with parties of different sizes
  for (const o of from) { let t = to.find(x => x.key === o.key); if (!t) { to.push(o); continue; } for (const k of ['fights', 'died', 'first', 'oom', 'oomAt', 'left', 'dmg', 'heal']) t[k] += o[k]; for (const m of ['mana', 'casts', 'kit']) for (const [k, v] of Object.entries(o[m])) t[m][k] = (t[m][k] || 0) + v; }
}
if (!isMainThread) parentPort.on('message', j => parentPort.postMessage(job(j)));
else main();

async function main() {
  const jobs = [], specs = CLS.flatMap(cls => Object.keys(B.CLASSES[cls].specs).map(spec => [cls, spec])), on = k => ONLY.includes(k), byRole = r => Object.entries(B.CLASSES).flatMap(([c, x]) => Object.keys(x.specs).filter(s => x.specs[s].role === r).map(s => [c, s]));
  for (const [cls, spec] of specs) {
    for (const L of LEVELS) { if (L < SIM.S10 && spec !== B.CLASSES[cls].def) continue; for (const kind of ['solo', 'two', 'party']) if (on(kind)) jobs.push({ kind, cls, spec, L }); }
    for (const [dk, ls] of Object.entries(DUNGEON_LEVELS)) {
      if (on('dungeon')) for (const L of ls) jobs.push({ kind: 'dungeon', dk, cls, spec, L });
      if (on('pairs') && B.CLASSES[cls].specs[spec].role === 'heal') for (const tank of byRole('tank')) jobs.push({ kind: 'pairs', dk, cls, spec, L: ls[+opt('--at', 1)], tank });
      const wear = wrongSpec(cls, spec); if (on('bad') && wear) for (const w of [null, wear]) jobs.push({ kind: 'bad', dk, cls, spec, L: ls[+opt('--at', 2)], wear: w });
    }
  }
  const rows = [], queue = jobs.map((j, i) => Object.assign(j, { i })), t0 = Date.now();
  await Promise.all(Array.from({ length: Math.min(queue.length, require('node:os').availableParallelism()) }, () => new Promise((done, fail) => {
    const w = new Worker(__filename, { workerData: { args } }), next = () => { const j = queue.shift(); if (j) w.postMessage(j); else w.terminate().then(done); };
    w.on('error', fail); w.on('message', r => { rows[r.i] = r; next(); }); next();
  })));
  print(rows); console.log(`\n${rows.length} rows, N=${N}, ${Math.round((Date.now() - t0) / 1000)} s`);
  if (opt('--json')) require('node:fs').writeFileSync(opt('--json'), JSON.stringify({ N, rows }));
}
const pct = x => Math.round(x * 100) + '%';
const manaOf = o => { const all = Object.values(o.mana).reduce((a, x) => a + x, 0); return all ? Object.entries(o.mana).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, v]) => `${k} ${pct(v / all)}`).join(', ') : ''; };
const oomOf = o => o.oom ? `${pct(o.oom / o.fights)} @${pct(o.oomAt / o.oom)}` : '-';
function print(rows) {
  for (const kind of ['solo', 'two', 'party']) { const mine = rows.filter(r => r.kind === kind); if (!mine.length) continue;
    console.log(`\n## ${kind}: win${kind === 'party' ? ' / tank alive / hero died' : ' / out of mana (fights @share of the fight)'}\n`); console.log('| spec | ' + LEVELS.join(' | ') + ' |'); console.log('|---' + '|---'.repeat(LEVELS.length) + '|');
    for (const key of new Set(mine.map(r => r.cls + ':' + r.spec))) console.log(`| ${key} | ` + LEVELS.map(L => { const r = mine.find(x => x.cls + ':' + x.spec === key && x.L === L), h = r && r.who[0]; return !r || !r.fight.n ? '-' : `${pct(r.fight.win / r.fight.n)} / ${kind === 'party' ? pct(r.fight.tank / Math.max(1, r.fight.tankFights)) + ' / ' + pct(h.died / h.fights) : oomOf(h)}`; }).join(' | ') + ' |');
    const lost = {}; for (const r of mine) for (const x of r.lost) { const [k, w] = x.split(' '), key = `${r.L} ${k}`; (lost[key] = lost[key] || []).push(`${r.cls}:${r.spec} ${w}`); }
    if (Object.keys(lost).length) console.log('\nLost, wins by spec:'); for (const [k, v] of Object.entries(lost)) console.log(`- ${k}: ${v.join(', ')}`); }
  for (const kind of ['dungeon', 'pairs', 'bad']) { const mine = rows.filter(r => r.kind === kind); if (!mine.length) continue;
    console.log(`\n## ${kind}\n\n| run | cleared | rooms | tank alive | hero died | first to die | healer out of mana | healer's mana | hero's damage/s | lost at |\n|---|---|---|---|---|---|---|---|---|---|`);
    for (const r of mine) { const heal = r.who.find(o => o.role === 'heal'), first = r.who.slice().sort((a, b) => b.first - a.first)[0], lost = Object.entries(r.run.lostAt).filter(x => x[1][1]).sort((a, b) => b[1][1] - a[1][1]).slice(0, 2).map(([k, v]) => `${k} ${v[1]}/${v[0]}`).join(', ');
      console.log(`| ${r.dk} ${r.L} ${r.cls}:${r.spec}${r.tank ? ' + ' + r.tank.join(':') : ''}${r.wear ? ' in ' + r.wear : kind === 'bad' ? ' own' : ''} | ${pct(r.run.cleared)} | ${r.run.rooms.toFixed(1)} | ${pct(r.fight.tank / Math.max(1, r.fight.tankFights))} | ${pct(r.who[0].died / r.who[0].fights)} | ${first.first ? first.key + ' ' + pct(first.first / first.fights) : '-'} | ${heal ? oomOf(heal) : '-'} | ${heal ? manaOf(heal) : ''} | ${(r.who[0].dmg / r.who[0].fights).toFixed(1)} | ${lost} |`); } }
  // Abilities nobody saw: in the kit in at least 40 fights, never in a `skill` event.
  const seen = {}; for (const r of rows) for (const o of r.who) { const s = seen[o.key] = seen[o.key] || { fights: {}, casts: {} }; for (const k in o.kit) s.fights[k] = (s.fights[k] || 0) + o.fights; for (const k in o.casts) s.casts[k] = (s.casts[k] || 0) + o.casts[k]; }
  console.log('\n## Never used (no `skill` event; the kit held it in 40 fights or more)\n'); for (const [key, s] of Object.entries(seen)) { const no = Object.keys(s.fights).filter(k => s.fights[k] >= 40 && !s.casts[k]); if (no.length) console.log(`- ${key}: ${no.map(k => `${k} (${s.fights[k]})`).join(', ')}`); }
}
