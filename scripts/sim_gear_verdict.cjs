'use strict';
// What the arrow of the gear (gearVerdict, script-06/020) says against what the thing really does in a fight. A report, not a gate.
// Run: node scripts/sim_gear_verdict.cjs --out rows.jsonl [--fights 1000] [--part 0/3] [--swaps 10] [--set 1] [--specs warrior:arms,...] [--levels 10,20,30,40] [--cells mainhand,...]
//      --weapons: only the hands and the bow of those who hit with them, by turns: the same damage a second with another speed, a two-hander against two hands, a dagger, any
//      node scripts/sim_gear_verdict.cjs --read a.jsonl,b.jsonl   the table of the arrows: right, wrong, missed
// A hero (class, specialization, talents of the level) in a random set of real things of his level: a part of the reference set, a part of what drops, a quarter of the cells
//   empty. One thing is swapped (or put into an empty cell) and the same fights (seeds) are fought before and after: enemies of the solo quests within two levels, 1-2 of them
//   or as many more as leave the hero no more than about 80% of wins (hunters and warlocks with a pet lose nothing against two).
// The value of a fight: won — 1 + the share of health left, lost — the share of the enemies' health taken off (0..1); effect — the average difference, se — its error, win — in points of wins.
// Fights are fought alone, with full health and mana: what helps between the fights (spirit) and what a group needs of a tank or a healer is not seen.
const fs = require('node:fs'), vm = require('node:vm'), L = require('./lib_engine_load.cjs');
const args = process.argv.slice(2), opt = (k, d) => args.includes('--' + k) ? args[args.indexOf('--' + k) + 1] : d;

function game() {
  const B = L(), source = L.source('src/scripts/script-06.txt'), cut = (a, b) => { const i = source.indexOf(a), j = source.indexOf(b, i); if (i < 0 || j <= i) throw new Error('anchor ' + a); return source.slice(i, j); };
  const c = { B, S: { hero: null, money: 0 }, esc: String, vendorSavePending: false, me: null, specKey: () => c.me.spec, armsLoadout: () => ({}), prepArg: () => undefined, liveBuffs: () => [] };
  const RACE = { druid: 'nelf', hunter: 'dwarf' }, PET = { hunter: 'wolf', warlock: 'imp' };
  /* the hero as the game builds him (partyHeroes, script-06/110; talents of the level) */
  c.unit = function () {
    const h = c.S.hero, spec = c.me.spec, u = { cls: h.cls, spec, level: h.level, main: true, key: 'me', race: RACE[h.cls] || 'human', pet: PET[h.cls], statBonuses: vm.runInContext("equipmentStats('me')", c), weapon: vm.runInContext("equippedWeapon('me')", c), weapons: vm.runInContext("equippedWeapons('me')", c) };
    if (h.cls === 'warrior' && spec === 'arms') Object.assign(u, { proto: 'arms', integratedArms: true, talents: B.armsIntegrated.line(h.level) });
    else { const rules = B.specTalents.rules(h.cls, spec); if (rules) u.talents = rules.line(h.level); }
    return u;
  };
  c.partyHeroes = () => B.createBattle({ main: c.S.hero.cls, encounter: 'test', level: c.S.hero.level, seed: 1, preview: true, party: [c.unit()] }).heroes;
  vm.createContext(c); vm.runInContext(cut('  const gearItems=', '  function hasMorbentsBane('), c);
  return { B, c, run: s => vm.runInContext(s, c) };
}
const lcg = seed => { let r = seed % 2147483646 + 1; const f = () => { r = r * 16807 % 2147483647; return r / 2147483647; }; f(); f(); f(); return f; };

function fights(G, count, set, group) { /* group: who else fights */
  const { B, c } = G, QUESTS = Object.keys(B.ENCOUNTERS).filter(k => { const e = B.ENCOUNTERS[k]; return e.size === 1 && !/^(rare_|tutorial|test)/.test(k) && (e.enemies || []).length && !e.enemies.some(x => B.ENEMIES[x].boss || B.enemyKind.isDummy(B.ENEMIES[x])); });
  return function (gear, pack, runs) { /* the value and the win of every seed */
    const h = c.S.hero, own = h.gear; h.gear = gear; const u = JSON.stringify(c.unit()); h.gear = own;
    const near = QUESTS.filter(k => Math.abs(B.ENCOUNTERS[k].level - h.level) <= 2), out = [];
    for (let s = 0; s < (runs || count); s++) {
      const seed = (s + set * 100000) * 7919 + 13, rnd = lcg(seed), k = near[Math.floor(rnd() * near.length)], e = B.ENCOUNTERS[k], saved = e.enemies, n = pack + (rnd() < 0.5 ? 0 : 1); e.enemies = Array.from({ length: n }, () => saved[Math.floor(rnd() * saved.length)]);
      try {
        const st = B.createBattle({ encounter: k, level: h.level, main: h.cls, seed, party: [JSON.parse(u)].concat(group || []) }), all = st.enemies.reduce((a, x) => a + x.maxHp, 0), first = st.enemies.slice(); let g = 0;
        while (!st.over && g++ < 20000) B.step(st);
        const m = st.heroes[0], win = st.result === 'win'; out.push([win ? 1 + Math.max(0, m.hp) / m.maxHp : Math.max(0, 1 - first.reduce((a, x) => a + Math.max(0, x.hp), 0) / all), win ? 1 : 0]);
      } finally { e.enemies = saved; }
    }
    return out;
  };
}

function measure() {
  const G = game(), { B, c, run } = G, R = require('./lib_reference_gear.cjs')(B), N = +opt('fights', 1000), swaps = +opt('swaps', 10), set = +opt('set', 1), [part, parts] = opt('part', '0/1').split('/').map(Number);
  const hands = args.includes('--weapons'), dps = i => i && i.dmg ? (i.dmg[0] + i.dmg[1]) / 2 / i.speed : 0;
  const specs = opt('specs', '') ? opt('specs').split(',') : Object.keys(B.CLASSES).flatMap(k => Object.keys(B.CLASSES[k].specs).map(s => k + ':' + s)).filter(x => !hands || /warrior|rogue|paladin|hunter/.test(x)), levels = opt('levels', '10,20,30,40').split(',').map(Number), cells = opt('cells', '') ? opt('cells').split(',') : null;
  /* every thing of random properties with two of them */
  for (const [id, list] of Object.entries(B.WORLD_LOOT.random)) for (const at of [0.3, 0.8]) { const r = B.WORLD_LOOT.lists[list]; if (r) run('suffixItem')(r[Math.floor(r.length * at)][0] * run('SUFFIX_ID') + Number(id)); }
  const play = fights(G, N, set), items = run('gearItems').filter(i => i.slot && i.classic !== false && (i.requiredLevel || 0) > 0), out = opt('out'); let no = 0;
  for (const level of levels) for (const sp of specs) {
    if (no++ % parts !== part) continue;
    const [cls, spec] = sp.split(':'), rnd = lcg(set * 1000003 + level * 131 + sp.split('').reduce((a, x) => a * 31 + x.charCodeAt(0) & 0xffffff, 7)), pick = a => a[Math.floor(rnd() * a.length)];
    c.me = { spec }; c.S.hero = { id: sp, cls, level, items: {}, gear: {} };
    const hero = c.S.hero, fit = (key, lo) => items.filter(i => (i.requiredLevel || 0) <= level && (i.requiredLevel || 0) >= lo && run('canEquipQuestGear')(hero, i) && run('gearEquipKeys')(hero, i).includes(key));
    const ref = Object.fromEntries(R.set(cls, spec, level).map(r => [r.key, r.id]));
    for (let worn = 0; worn < 2; worn++) { /* two sets of the worn */
      hero.items = {}; hero.gear = {}; const keys = run('GEAR_SLOT_KEYS').slice();
      for (const key of keys) { const r = rnd(); let i = r < 0.25 && key !== 'mainhand' ? null : r < 0.65 && ref[key] ? items.find(x => x.id === ref[key]) : pick(fit(key, level - 10)); if (key === 'offhand' && hero.gear.mainhand && run('gearItems').find(x => x.id === hero.gear.mainhand).twoHand) i = null;
        if (hands && key === 'mainhand') { const w = fit(key, level - 10).filter(x => !!x.twoHand === !worn); if (w.length) i = pick(w); } /* the first set with a two-hander, the second with two hands */
        if (hands && key === 'offhand' && worn) { const w = fit(key, level - 10).filter(x => dps(x)); if (w.length) i = pick(w); }
        if (hands && key === 'ranged' && cls === 'hunter' && !i) i = pick(fit(key, level - 10));
        if (i) { hero.items[i.id] = (hero.items[i.id] || 0) + 1; if (!run('equipGear')(hero, i, key)) hero.items[i.id]--; } }
      let pack = 1; while (pack < 6 && play(hero.gear, pack, 60).filter(x => x[1]).length > 48) pack++; /* no more than 80% of wins: an easy fight does not see the gear */
      const base = play(hero.gear, pack), seen = new Set(); /* the same thing is not measured twice (--weapons) */
      for (let n = 0; n < swaps / 2; n++) {
        const weapon = n % 2 === 0, bow = hands && cls === 'hunter' && (spec !== 'surv' || n % 2), kind = hands ? [['speed', 'hands', 'speed', 'dagger', 'speed', 'any'], ['speed', 'any']][+bow][n % (bow ? 2 : 6)] : '', key = hands ? bow ? 'ranged' : kind === 'any' ? pick(['mainhand', 'offhand']) : 'mainhand' : cells ? pick(cells) : weapon ? pick(['mainhand', 'mainhand', 'offhand', 'ranged']) : pick(keys.filter(k => !['mainhand', 'offhand', 'ranged'].includes(k))), was = items.find(i => i.id === hero.gear[key]), near = share => i => was && Math.abs(dps(i) / (dps(was) || 1) - 1) <= share; let list = fit(key, level - 10).filter(i => i.id !== hero.gear[key] && !(hands && seen.has(key + i.id)));
        if (kind === 'speed') list = list.filter(i => near(0.08)(i) && Math.abs(i.speed - was.speed) >= 0.5 && !!i.twoHand === !!was.twoHand); /* the same damage a second */
        if (kind === 'hands' && key === 'mainhand') list = list.filter(i => near(0.4)(i) && !!i.twoHand !== !!was.twoHand);
        if (kind === 'dagger' && key === 'mainhand') list = list.filter(i => near(0.4)(i) && (i.weaponType === 'dagger') !== (was.weaponType === 'dagger'));
        if (!list.length) continue;
        const item = pick(list); seen.add(key + item.id); const key2 = key, trial = { cls, level, items: Object.assign({}, hero.items, { [item.id]: (hero.items[item.id] || 0) + 1 }), gear: Object.assign({}, hero.gear) };
        if (!run('equipGear')(trial, item, key2)) continue;
        const v = run('gearVerdict')(hero, item, key), force = gear => { const g = hero.gear, b = hero.items; hero.gear = gear; hero.items = trial.items; try { return run('heroForce')(c.partyHeroes()[0]); } finally { hero.gear = g; hero.items = b; } };
        const then = (() => { const b = hero.items; hero.items = trial.items; try { return play(trial.gear, pack); } finally { hero.items = b; } })(), d = then.map((x, s) => x[0] - base[s][0]), mean = d.reduce((a, x) => a + x, 0) / N, se = Math.sqrt(d.reduce((a, x) => a + (x - mean) ** 2, 0) / N / N);
        fs.appendFileSync(out, JSON.stringify({ sp, level, set, worn, pack, kind, key, id: item.id, name: item.name, old: hero.gear[key] || null, gear: Object.assign({}, hero.gear), is: v.is, now: force(hero.gear), then: force(trial.gear), won: base.reduce((a, x) => a + x[1], 0) / N, win: then.reduce((a, x, s) => a + x[1] - base[s][1], 0) / N * 100, effect: mean, se }) + '\n');
      }
    }
  }
}
/* The arrows over the measured things: the verdict written when they were measured and the verdict of the rule in the source now. */
function report(files) {
  const G = game(), { c, run } = G, rows = files.flatMap(f => fs.readFileSync(f, 'utf8').trim().split('\n').map(x => JSON.parse(x))), id = x => { run('suffixItem')(x); return x; };
  for (const r of rows) {
    const [cls, spec] = r.sp.split(':'); c.me = { spec }; const h = c.S.hero = { id: r.sp, cls, level: r.level, items: {}, gear: r.gear }; for (const x of Object.values(r.gear)) h.items[id(x)] = 2; id(r.id);
    r.after = run('gearVerdict')(h, run('gearItems').find(i => i.id === r.id), r.key).is; r.real = r.effect > Math.max(2 * r.se, SEEN) ? 0 : r.effect < -Math.max(2 * r.se, SEEN) ? 2 : 1;
  }
  const lost = r => Object.keys(r.now).some(k => r.then[k] < r.now[k] - 1e-9), before = r => r.is === 'better' ? 'better' : r.is === 'worse' && lost(r) ? 'worse' : ''; /* no arrow on what changes nothing */
  const line = (name, list, say) => { const n = (is, real) => list.filter(r => say(r) === is && r.real === real).length, all = real => list.filter(r => r.real === real).length, pc = (a, b) => b ? Math.round(100 * a / b) + '%' : '-';
    console.log(name.padEnd(24) + ['better', 'worse', ''].map(is => (is === 'better' ? '▲ ' : is ? '▼ ' : '– ') + [0, 1, 2].map(x => n(is, x)).join('/')).join('   ') + '   ▲ of the helpful ' + pc(n('better', 0), all(0)) + ', ▼ of the harmful ' + pc(n('worse', 2), all(2))); };
  console.log(rows.length + ' swaps; helpful / not seen / harmful: ' + [0, 1, 2].map(x => rows.filter(r => r.real === x).length).join(' / ') + '; median error ' + rows.map(r => r.se).sort((a, b) => a - b)[rows.length >> 1].toFixed(4));
  const groups = [['all', () => true], ['empty cells', r => !r.old], ['weapons', r => ['mainhand', 'offhand', 'ranged'].includes(r.key)], ['the same damage a second', r => r.kind === 'speed'], ['two-hander and two hands', r => r.kind === 'hands'], ['armour and rings', r => !['mainhand', 'offhand', 'ranged'].includes(r.key)]].concat([...new Set(rows.map(r => r.sp.split(':')[0]))].sort().map(k => [k, r => r.sp.startsWith(k + ':')]));
  for (const [name, f] of groups) { if (!rows.some(f)) continue; line(name + ', before', rows.filter(f), before); line(name + ', now', rows.filter(f), r => r.after); }
  const none = rows.filter(r => Object.keys(r.now).every(k => Math.abs(r.then[k] - r.now[k]) < 1e-9)); console.log('nothing changes in the forecast of the day of the measurement: ' + none.length + ', ▲ before ' + none.filter(r => r.is === 'better').length + ', now ' + none.filter(r => r.after === 'better').length);
  for (const r of rows) if (r.after === 'better' && r.real === 2 || r.after === 'worse' && r.real === 0) console.log('wrong ' + (r.after === 'better' ? '▲' : '▼') + ' ' + [r.sp, r.level, r.key, r.name, 'effect ' + r.effect.toFixed(3) + ' ± ' + r.se.toFixed(3), 'wins ' + r.win.toFixed(0)].join(' · '));
}
const SEEN = 0.01; /* a smaller difference is not called help or harm: 1% of health left, or of wins by a hair */
module.exports = { game, fights };
if (require.main === module) { if (opt('read')) report(opt('read').split(',')); else measure(); }
