'use strict';
// Э7 (owner 2026-12-23): the druid on Classic 1.12, part 1 — trainer list and ranks to 60, the Balance and Restoration trees, Moonkin Form,
// one AI in seconds for Balance, Restoration and the druid below 10; bear and cat stay on the old rules until part 2.
// Expected numbers come from the Classic tooltips and the talent snapshot (scripts/data), not from the AI.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { green } = require('./lib_green_outfit.cjs');
const B = require('./lib_engine_load.cjs')();
const D = B.druidClassic, C = B.classic, SP = B.CLASSIC_SPELLS;
let n = 0; const ok = (name, f) => { f(); n++; console.log('ok', name); };
const near = (a, b, m, e) => assert.ok(Math.abs(a - b) < (e || 1e-6), m + ': ' + a + ' vs ' + b);
const plainOf = x => JSON.parse(JSON.stringify(x));
const data = f => JSON.parse(fs.readFileSync(path.join(__dirname, 'data', f), 'utf8'));
const snap = data('classic-druid-talents.json');
const tips = Object.assign({}, data('classic-spell-tooltips.json').spells, data('classic-class-spell-tooltips.json').spells, data('classic-quest-spell-tooltips.json').spells);
snap.talents.forEach(t => t.ranks.forEach(r => { tips[String(r.spell)] = tips[String(r.spell)] || { text: r.text }; }));
B.ENCOUNTERS.__dr = { name: 'dr', place: 'dr', type: 'solo', size: 1, level: 20, enemies: ['riverpawRunt'] };
const battle = (party, seed, enemies) => { Object.assign(B.ENCOUNTERS.__dr, { level: party[0].level, size: party.length, enemies: enemies || ['riverpawRunt'] }); return B.createBattle({ encounter: '__dr', level: party[0].level, main: party[0].cls, seed: seed || 7, party }); };
const lineOf = (spec, level) => { const T = level >= 10 && B.specTalents.rules('druid', spec); return T ? T.line(level) : undefined; };
const druid = (level, spec, x) => Object.assign({ cls: 'druid', spec: spec || 'balance', level, main: true, race: 'nelf', talents: lineOf(spec || 'balance', level) }, x || {});
const mate = (cls, spec, level) => ({ cls, spec, level, race: 'human' });
const ROUND = B.ROUND_SEC / B.TURN_SEC; /* круг 6 с — три хода по 2 с (короткие ходы, владелец 2026-12-25) */
const turn = (st, h, prep) => { const ev = []; for (let i = 0; i < ROUND && !st.over; i++) { if (prep) prep(); [...st.heroes, ...st.enemies].forEach(x => { x.tm = x === h ? 2000 : 0; }); ev.push(...B.step(st)); } return ev; };
const used = (ev, h) => ev.filter(e => e.t === 'skill' && (!h || e.src === h.id)).map(e => e.skill);
const tank = (st, hp) => st.enemies.forEach(e => { e.hp = e.maxHp = hp || 1e6; });
const rank = (k, l) => C.spellRank(SP[k].ranks, l);
const eff = (x, kind) => x.effects.find(f => f.kind === kind);
const melee = (st, h) => st.enemies.forEach(e => { e.approach = 0; e.near = h.id; e.aggro = h.id; e.threat[h.id] = 1e9; });
const pulled = st => { const t = st.heroes.find(x => x.role === 'tank'); if (t) st.enemies.forEach(e => { e.threat[t.id] = 100; }); }; /* the tank has hit them: damage dealers do not wait (120 waitsForTank) */
const always = st => { st.rnd = () => 0.5; }; /* spells land, no crits, no procs */

ok('trainer list: Classic levels, the same for every spec and the druid below 10; talents and Rebirth are not in it', () => {
  const want = { wrath: 1, htouch: 1, motw: 1, moonfire: 4, rejuv: 4, thorns: 6, entangle: 8, bearform: 10, roar: 10, maul: 10, demoroar: 10, regrowth: 12, bearenrage: 12, curepoison: 14, bash: 14, swipe: 16, faeriefire: 18, hibernate: 18, starfire: 20, catform: 20, prowl: 20, claw: 20, rip: 20, shred: 22, decurse: 24, rake: 24, tigersfury: 24, abolishpoison: 26, challroar: 28, cower: 28, tranq: 30, ravage: 32, bite: 32, pounce: 36, regen: 36, hurricane: 40, innervate: 40, direbear: 40, barkskin: 44 };
  assert.deepEqual(Object.fromEntries(plainOf(D.TRAINER)), want);
  for (const s of ['bear', 'cat', 'balance', 'resto']) { assert.deepEqual([...B.CLASSES.druid.specs[s].skills], Object.keys(want), s); assert.deepEqual(plainOf(B.CLASSES.druid.specs[s].passives || []), [], s + ': no invented passives'); }
  const tr = data('classic-class-trainers.json'), first = {}; for (const [t, l] of Object.entries(tr.trainers.druid)) first[tr.teach[t] || t] = l; /* spell -> trainer level */
  for (const k in want) if (!['wrath', 'htouch', 'motw', 'curepoison', 'bearform', 'roar', 'maul'].includes(k)) assert.equal(first[SP[k].ranks[0].spell], want[k], k + ' at its trainer level'); /* Wrath and Healing Touch are known from 1, Mark of the Wild too; Cure Poison is the class quest at 14 */
  for (const t of ['natgrasp', 'insectswarm', 'natswift', 'swiftmend', 'moonkin', 'bearcharge', 'feralfire']) assert.ok(!(t in want) && B.SKILLS[t].name, t);
});

ok('ranks: the numbers of every rank are the ones in the Classic tooltip', () => {
  let rows = 0; const has = (r, v, m) => assert.ok(new RegExp('\\b' + v + '\\b').test(tips[String(r.spell)].text), m + ' ' + r.rank + ': ' + v + ' in ' + tips[String(r.spell)].text);
  const want = { motw: ['armor', 'stats', 'resist'], thorns: ['thorns'], faeriefire: ['armor', 'secs'], hibernate: ['secs'], barkskin: ['reduce', 'secs'], natgrasp: ['chance', 'secs'], insectswarm: ['miss'], moonkin: ['itemArmor', 'crit'], innervate: ['pct', 'secs'], swiftmend: ['rejuv', 'regrowth'] };
  for (const k in want) for (const r of SP[k].ranks) { if (!tips[String(r.spell)]) continue; rows++; want[k].forEach(f => { if (r[f]) has(r, r[f], k + ' ' + f); }); }
  assert.ok(rows > 25, 'ranks with a tooltip: ' + rows);
  assert.equal(rank('innervate', 40).cd, 360); assert.equal(rank('tranq', 30).cd, 300); assert.equal(rank('natswift', 40).cd, 180); assert.equal(rank('swiftmend', 40).cd, 15); assert.equal(rank('hurricane', 40).cd, 60);
});

ok('talent trees: the 1.12 snapshot (47 talents in three trees), all live, bear and cat share Feral Combat — tiers, ranks, prerequisites; the companion line is legal at every level', () => {
  assert.equal(snap.talents.length, 47); const ids = {};
  for (const spec of ['balance', 'resto', 'bear', 'cat']) {
    const T = B.specTalents.rules('druid', spec), rows = snap.talents.filter(t => t.tree === (spec === 'bear' || spec === 'cat' ? 'feral' : spec)); assert.equal(T.TREE.length, rows.length, spec + ' size');
    rows.forEach(t => { const nd = T.TREE.find(x => x.en === t.name); assert.ok(nd, t.name); assert.equal(nd.tier, t.tier, t.name); assert.equal(nd.max, t.ranks.length, t.name); assert.equal(nd.ru, t.ru, t.name); ids[t.id] = nd.id; });
    rows.forEach(t => assert.equal(T.TREE.find(x => ids[t.id] === x.id).req || null, t.prereq.length ? ids[t.prereq[0].talent] : null, t.name + ' prerequisite'));
    const room = T.TREE.filter(x => !x.unavailable).reduce((a, x) => a + x.max, 0), full = T.line(60); let spent = 0;
    for (let l = 10; l <= 60; l++) { const v = T.validate(T.line(l), l); assert.ok(v.ok, spec + ' line at ' + l + ': ' + v.errors); const s = Object.values(T.line(l)).reduce((a, b) => a + b, 0); assert.equal(s, Math.min(l - 9, 51, room), spec + ' spends every point at ' + l); spent = s; }
    assert.ok(spent && full);
  }
});

ok('Mark of the Wild on the whole party and Thorns on the tank (without one — on the druid), free and for the whole fight; two druids do not add up', () => {
  const st = battle([druid(30, 'resto'), mate('warrior', 'prot', 30), mate('mage', 'frost', 30)]), k = D.mark(st.heroes[0]);
  const imp = 1 + 0.07 * 5; assert.deepEqual(plainOf(k), { armor: Math.round(150 * imp), stats: Math.round(6 * imp), resist: Math.round(5 * imp) }, 'rank 4 with Improved Mark 5/5');
  for (const h of st.heroes) assert.ok(eff(h, 'motw') && eff(h, 'motw').permanent, h.cls);
  assert.ok(st.heroes[1].effects.some(f => f.kind === 'reflect' && f.flat === 9 && f.meleeOnly) && !st.heroes[0].effects.some(f => f.kind === 'reflect'), 'Thorns on the tank');
  assert.ok(battle([druid(30)]).heroes[0].effects.some(f => f.kind === 'reflect' && f.flat === 9), 'alone: on the druid');
  const a = battle([mate('warrior', 'prot', 30), mate('priest', 'holy', 30)]).heroes[0], b = battle([mate('warrior', 'prot', 30), Object.assign(mate('druid', 'resto', 30), { race: 'nelf' })]).heroes[0];
  assert.equal(b.classic.stats.sta - a.classic.stats.sta, k.stats); assert.equal(b.maxHp - a.maxHp, C.health('warrior', 30, b.classic.stats.sta) - C.health('warrior', 30, a.classic.stats.sta) + 0, 'health from the attribute');
  const two = battle([druid(30, 'resto'), Object.assign(mate('druid', 'balance', 30), { race: 'nelf' })]); two.heroes.forEach(h => assert.equal(h.effects.filter(f => f.kind === 'motw').length, 1));
});

ok('Moonkin Form (talent, 31 points at 40): from the start, item armor +360%, party spell crit +3%, only Balance spells; it drops free of cost to heal when the party has no healer', () => {
  assert.ok(!battle([druid(39)]).heroes[0].form);
  const st = battle([druid(40, 'balance')]), h = st.heroes[0], r = rank('moonkin', 40);
  assert.equal(h.form, 'moonkin'); assert.equal(eff(h, 'form').armor, Math.round(h.classic.itemArmor * r.itemArmor / 100)); near(eff(h, 'spellcrit').amt, 0.03, 'aura');
  tank(st); always(st); st.enemies.forEach(e => { e.atk = 1e-9; }); /* a harmless enemy: alone against a strong one the druid turns into a bear */ const armor = h.armorValue; h.hp = Math.round(h.maxHp * 0.9);
  for (let i = 0; i < 4; i++) { h.mana = h.maxMana; h.hp = Math.round(h.maxHp * 0.9); used(turn(st, h), h).forEach(s => assert.ok(D.CONFIG.moonkin.includes(s), 'in the form: ' + s)); }
  h.mana = h.maxMana * 0.5; h.hp = Math.round(h.maxHp * 0.2); const m0 = h.mana, ev = used(turn(st, h), h);
  assert.ok(ev.some(s => s === 'htouch' || s === 'regrowth') && !h.form && m0 > h.mana, 'out of the form to heal: ' + ev); assert.equal(h.armorValue, armor - Math.round(h.classic.itemArmor * r.itemArmor / 100)); assert.ok(!eff(h, 'spellcrit'));
  h.effects = h.effects.filter(f => f.kind !== 'hot'); h.hp = h.maxHp; h.mana = h.maxMana; h.cd = {}; assert.ok(used(turn(st, h), h).includes('moonkin') && h.form === 'moonkin', 'back in the form when everyone is well');
  const g = battle([druid(40, 'balance'), mate('priest', 'holy', 40)]), d = g.heroes[0]; tank(g); d.hp = Math.round(d.maxHp * 0.2); turn(g, d); assert.equal(d.form, 'moonkin', 'with a healer the form stays');
});

ok('healer: the forecast decides — Rejuvenation on a light wound, Regrowth or Healing Touch on a deep one, Swiftmend and Nature\'s Swiftness when it is urgent', () => {
  const mk = (level, hp) => { const st = battle([druid(level, 'resto'), mate('warrior', 'arms', level)]); tank(st); always(st); st.enemies.forEach(e => { e.atk = 0; e.aggro = null; }); const [h, w] = st.heroes; w.hp = Math.round(w.maxHp * hp); return { st, h, w }; };
  const a = mk(20, 0.47); assert.equal(used(turn(a.st, a.h), a.h)[0], 'rejuv'); const f = eff(a.w, 'hot'), r = rank('rejuv', 20); assert.equal(f.sec <= r.dur, true); near(f.perSec, a.h.healPow / a.h.healBase * a.h.spellBook.rejuv.o.ref / r.dur, 'the whole rank over 12 s', 1e-3);
  const b = mk(20, 0.3); assert.ok(['regrowth', 'htouch'].includes(used(turn(b.st, b.h), b.h)[0]));
  const c = mk(49, 0.1); c.w.effects.push({ kind: 'hot', perSec: 20, sec: 10, src: c.h.id, skill: 'rejuv', name: 'Омоложение' }); const ev = turn(c.st, c.h); assert.equal(used(ev, c.h)[0], 'swiftmend');
  const heal = ev.find(e => e.t === 'heal' && e.src === c.h.id && e.tgt === c.w.id); assert.ok(heal.amt >= 240 && heal.amt <= 361, '12 s of the eaten Rejuvenation: ' + heal.amt);
  const d = mk(40, 0.1); d.h.cd.swiftmend = 9; const u = used(turn(d.st, d.h), d.h); assert.deepEqual([...u].slice(0, 2), ['natswift', 'htouch']); assert.ok(!eff(d.h, 'natswift'), 'spent');
});

ok('Tranquility: three in trouble — a 10 s channel healing the party every 2 s; once per fight', () => {
  const st = battle([druid(40, 'resto'), mate('warrior', 'arms', 40), mate('mage', 'frost', 40), mate('rogue', 'combat', 40)]); tank(st); always(st); st.enemies.forEach(e => { e.atk = 0; });
  const h = st.heroes[0]; st.heroes.slice(1).forEach(x => { x.hp = Math.round(x.maxHp * 0.35); }); const ev = turn(st, h);
  assert.ok(ev.some(e => e.t === 'chan' && e.skill === 'tranq' && e.dur === 10), 'channel'); assert.ok(h.longUsed.tranq); assert.ok(ev.filter(e => e.t === 'heal' && e.src === h.id).length >= 3);
});

ok('Hurricane is a channel by ticks: three foes, the whole rank over 10 s, attacks slowed by 25% while it lasts', () => {
  const st = battle([druid(40)], 7, ['riverpawRunt', 'riverpawRunt', 'riverpawRunt']); tank(st); always(st); st.enemies.forEach(e => { e.approach = 2; e.near = null; }); const h = st.heroes[0]; h.cd = {}; h.effects = h.effects.filter(f => f.kind !== 'natgrasp'); st.enemies.forEach(e => { e.effects.push({ kind: 'faeriefire', amt: 0, sec: 40, name: 'x', src: h.id }); });
  const ev = turn(st, h); assert.ok(ev.some(e => e.t === 'chan' && e.skill === 'hurricane' && e.dur === 10), 'channel: ' + used(ev, h));
  const ticks = ev.filter(e => e.t === 'dmg' && e.src === h.id && !e.auto); assert.ok(ticks.length % 3 === 0 && ticks.length >= 9 && ticks.length <= 18, 'ticks in the turn: ' + ticks.length); near(eff(st.enemies[0], 'atkslow').amt, 0.25, 'slow');
});

ok('Entangling Roots on an enemy in melee: root and damage of the rank, the druid steps back; a direct hit may free it (damage / (25 x level - 150)), ticks do not; a boss is not rooted', () => {
  const st = battle([druid(20)]); tank(st); always(st); const h = st.heroes[0], e = st.enemies[0]; e.atk = 1e-9; /* harmless: no bear */ melee(st, h); st.events = []; h.clock = 0;
  const ev = turn(st, h); assert.ok(used(ev, h).includes('entangle')); assert.ok(ev.some(x => x.t === 'eskill' && x.id === 'retreat')); const dot = e.effects.find(f => f.kind === 'dot' && f.skill === 'entangle'); assert.equal(dot.dur, 15);
  e.effects = e.effects.filter(f => f.kind !== 'root').concat({ kind: 'root', brkHit: true, sec: 15, src: h.id, name: 'Гнев деревьев' }); turn(st, e); assert.ok(eff(e, 'root'), 'its ticks do not free the enemy'); B.creatureSchools.damage(st, h, e, 1, { type: 'magic', flat: 30 * e.level, noMiss: true, pure: true }); assert.ok(!eff(e, 'root'), 'a heavy direct hit does');
});

ok('the staff reaches only an enemy who stands close (owner 2026-12-28): nobody is beaten on his way to the druid or held aside, the blow is ready when he comes', () => {
  let blows = 0;
  for (const [cls, spec] of [['druid', 'balance'], ['mage', 'frost'], ['priest', 'holy']]) for (let seed = 1; seed <= 12; seed++) {
    const st = battle([{ cls, spec, level: 9, main: true }], seed, ['riverpawRunt', 'riverpawRunt']), h = st.heroes[0]; let far = 0, came = false;
    for (let i = 0; i < 160 && !st.over; i++) {
      h.mana = 0; h.hp = h.maxHp; st.enemies.forEach(e => { e.hp = e.maxHp; }); st.events.length = 0;
      const away = st.enemies.filter(e => e.approach === undefined || e.approach > 0).map(e => e.id); B.step(st);
      const hit = st.events.filter(x => x.t === 'dmg' && x.src === h.id && x.auto); blows += hit.length;
      hit.forEach(x => { const e = st.enemies.find(y => y.id === x.tgt); if (away.includes(e.id) && e.approach !== 0) far++; });
      if (!came && st.enemies.some(e => e.approach === 0)) came = i;
    }
    assert.equal(far, 0, cls + ': blows from afar'); assert.ok(came > 0, cls + ': the enemies came');
  }
  assert.ok(blows > 100, 'close enemies are beaten: ' + blows);
});
ok('two enemies, one held by the roots (owner 2026-12-28): the druid steps out of its reach and it hits no more; the free one follows and hits on', () => {
  const st = battle([druid(20)], 7, ['riverpawRunt', 'riverpawRunt']); tank(st); always(st); const h = st.heroes[0], [a, b] = st.enemies; st.enemies.forEach(e => { e.near = h.id; e.approach = 0; e.walked = true; e.aggro = h.id; e.threat[h.id] = 1e9; e.effects = []; });
  h.cd.entangle = 99; h.cd.natgrasp = 99; h.effects = h.effects.filter(f => f.kind !== 'natgrasp'); a.effects.push({ kind: 'root', sec: 15, src: h.id, name: 'Гнев деревьев' }); let ran = null; const hits = { [a.id]: 0, [b.id]: 0 };
  for (let i = 0; i < 12 * 2 * 3 && !st.over; i++) { h.hp = h.maxHp; const gone = a.approach > 0, held = eff(a, 'root'); B.step(st); ran = ran || st.events.find(x => x.t === 'eskill' && x.id === 'retreat'); if (gone && held) st.events.forEach(x => { if (x.t === 'dmg' && x.tgt === h.id && x.src in hits) hits[x.src]++; }); }
  assert.ok(ran && ran.secs <= 1.5, 'a short step, not the whole range: ' + (ran && ran.secs)); assert.equal(hits[a.id], 0, 'the held one hits the druid from afar'); assert.ok(hits[b.id] > 0, 'the free one hits on');
});

ok('two enemies (owner 2026-12-28, the second time): the druid never beats the one he rooted while the other is free, leaves it every time, Thorns do not free it', () => {
  B.ENCOUNTERS.__two = { name: 'two', place: 'z', type: 'solo', size: 1, level: 14, enemies: ['riverpawRunt', 'riverpawRunt'] }; let roots = 0, left = 0, blows = 0, most = 0, late = 0;
  for (let seed = 1; seed <= 60; seed++) {
    const st = B.createBattle({ encounter: '__two', level: 14, seed, party: green([{ cls: 'druid', spec: 'balance', level: 14, main: true }]) }), h = st.heroes[0], R = {}; let g = 0;
    while (!st.over && g++ < 4000) {
      const was = st.enemies.filter(e => e.hp > 0 && eff(e, 'root')).map(e => e.id), free = st.enemies.filter(e => e.hp > 0 && !eff(e, 'root')).length; st.events.length = 0; B.step(st);
      for (const e of st.enemies) {
        const r = e.hp > 0 && eff(e, 'root'); if (!r) { delete R[e.id]; continue; } if (!R[e.id]) { R[e.id] = { hits: 0, sec: r.sec }; roots++; continue; }
        const q = R[e.id]; if (st.events.some(x => x.t === 'dmg' && x.src === e.id && x.tgt === h.id)) { q.hits++; if (q.gone) late++; } most = Math.max(most, q.hits); if (e.approach > 0 && !q.gone) { q.gone = true; left++; }
      }
      if (free && !h.beast) blows += st.events.filter(x => x.t === 'dmg' && x.src === h.id && x.auto && was.includes(x.tgt)).length;
    }
  }
  assert.ok(roots > 100 && left > roots * .95, 'left ' + left + ' of ' + roots); assert.equal(blows, 0, 'staff blows at the held one'); assert.equal(late, 0, 'blows of the held one from afar'); assert.ok(most <= 1, 'blows before the step: ' + most);
});

ok('Hibernate: two or three enemies, a beast that is not the target; damage wakes it', () => {
  const st = battle([druid(20)], 7, ['riverpawRunt', 'prowler']); tank(st); always(st); const h = st.heroes[0]; st.enemies.forEach(e => { e.approach = 2; e.near = null; }); st.enemies[1].hp = st.enemies[1].maxHp = 2e6;
  assert.ok(used(turn(st, h), h).includes('hibernate')); const s = st.enemies[1].effects.find(f => f.sleep); assert.ok(s && s.brk && s.sec === 20);
  const g = battle([druid(20)], 7, ['riverpawRunt', 'riverpawRunt']); tank(g); assert.ok(!used(turn(g, g.heroes[0]), g.heroes[0]).includes('hibernate'), 'humanoids do not sleep');
});

ok('Innervate from 40: +400% spirit regeneration, also while casting; Barkskin: physical damage only', () => {
  const st = battle([druid(44, 'resto')]); tank(st); const h = st.heroes[0]; h.mana = h.maxMana * 0.1; h.hp = h.maxHp; st.enemies.forEach(e => { e.atk = 0; }); assert.ok(used(turn(st, h), h).includes('innervate')); const f = eff(h, 'innervate'); near(f.pct, 4, 'pct'); assert.ok(f.sec > 14); assert.ok(h.longUsed.innervate);
  const b = battle([druid(44, 'balance', { talents: {} })]); /* without the form: no Barkskin in Moonkin Form */ const d = b.heroes[0]; b.enemies.forEach(e => { e.atk = 1e-9; }); melee(b, d); d.hp = Math.round(d.maxHp * 0.45); assert.ok(used(turn(b, d), d).includes('barkskin')); const w = eff(d, 'wall'); near(w.mult, 0.8, 'reduction'); assert.ok(w.phys); near(B.castSeconds(d, 'starfire') - 3.5, 1, 'casts 1 s longer');
});

ok('talents: costs, cast time, damage, crit and pushback of the snapshot', () => {
  const h = battle([druid(60)]).heroes[0]; h.effects = []; h.form = null; const base = s => { const t = h.wt; h.wt = {}; const c = D.manaCost(h, s); h.wt = t; return c; };
  h.wt = { moonglow: 3 }; near(D.manaCost(h, 'wrath') / base('wrath'), 0.91, 'Moonglow'); h.wt = { natshape: 3 }; near(D.manaCost(h, 'moonkin') / base('moonkin'), 0.7, 'Natural Shapeshifter'); h.wt = { tranqspirit: 5 }; near(D.manaCost(h, 'htouch') / base('htouch'), 0.9, 'Tranquil Spirit');
  h.effects = [{ kind: 'clearcast', src: h.id, sec: 15 }]; assert.equal(D.manaCost(h, 'starfire'), 0, 'Clearcasting'); h.effects = [];
  h.wt = { impwrath: 5, impstarfire: 5, imphtouch: 5 }; near(B.castSeconds(h, 'wrath'), 1.5, 'Wrath'); near(B.castSeconds(h, 'starfire'), 3, 'Starfire'); near(B.castSeconds(h, 'htouch'), 3, 'Healing Touch');
  h.effects = [{ kind: 'natgrace', src: h.id, sec: 15 }]; near(B.castSeconds(h, 'starfire'), 2.5, "Nature's Grace"); h.effects = [{ kind: 'natswift', src: h.id }]; assert.equal(B.castSeconds(h, 'htouch'), 0, "Nature's Swiftness"); assert.equal(B.castSeconds(h, 'starfire'), 3, 'arcane is not nature'); h.effects = [];
  h.wt = { moonfury: 5, impmoonfire: 5, vengeance: 5, natweapons: 5 }; near(D.dmgMul(h, { skill: 'moonfire' }), 1.21, 'Moonfury and Improved Moonfire'); near(D.dmgMul(h, { skill: 'starfire' }), 1.1, 'Moonfury'); near(D.dmgMul(h, { auto: true }), 1.1, 'Natural Weapons'); near(1.5 * D.critMul(h, { skill: 'starfire' }), 2, 'Vengeance');
  h.wt = { natfocus: 5, improots: 3 }; near(D.keepChance(h, 'htouch'), 0.7, "Nature's Focus"); assert.equal(D.keepChance(h, 'entangle'), 1);
});

ok('group manners: a healer does not outpace the tank, cures poison and curse; the druid below 10 is the same caster for every spec', () => {
  const st = battle([druid(26, 'resto'), mate('warrior', 'prot', 26)]); tank(st); const [h, w] = st.heroes; w.effects.push({ kind: 'dot', poison: true, dmg: 1, sec: 20, src: 'e1', name: 'Яд' }); assert.equal(used(turn(st, h), h)[0], 'abolishpoison'); assert.ok(!w.effects.some(f => f.poison) && eff(w, 'abolishpoison'));
  w.effects.push({ kind: 'weak', curse: true, sec: 20, src: 'e1', name: 'Проклятие' }); h.cd = {}; assert.ok(used(turn(st, h), h).includes('decurse'));
  for (const spec of ['bear', 'cat', 'balance', 'resto']) { const x = battle([druid(9, spec, { neutralTraining: true })]).heroes[0]; assert.ok(D.uses(x), spec); assert.deepEqual(plainOf(x.skills), Object.keys(Object.fromEntries(plainOf(D.TRAINER).filter(r => r[1] <= 9))), spec); }
});

ok('Feral ranks: the numbers of every bear and cat rank are the ones in the Classic tooltip', () => {
  let rows = 0; const want = { maul: ['bonus'], swipe: ['hit'], bearenrage: ['gain', 'cut', 'cutDire'], bash: ['stun'], regen: ['perSec', 'heal', 'secs'], claw: ['bonus'], shred: ['pct'], ravage: ['pct'], rake: ['hit'], tigersfury: ['dmg', 'secs'], feralfire: ['armor', 'secs'], pounce: ['stun', 'over', 'dur'], catform: [], bearform: ['itemArmor'], direbear: ['itemArmor'] };
  for (const k in want) for (const r of SP[k].ranks) { const text = tips[String(r.spell)] && tips[String(r.spell)].text; assert.ok(text, k + ' ' + r.rank + ' has a tooltip'); rows++; want[k].forEach(f => { assert.ok(r[f] > 0, k + ' ' + f); assert.ok(new RegExp('\\b' + r[f] + '\\b').test(text), k + ' ' + r.rank + ' ' + f + ' ' + r[f] + ' in ' + text); }); }
  for (const k of ['shred', 'ravage']) for (const r of SP[k].ranks) assert.ok(tips[String(r.spell)].text.includes(r.pct + '% damage plus ' + Math.floor(r.bonus * r.pct / 100)), k + ' ' + r.rank + ': the bonus is inside the percent');
  for (const r of SP.bite.ranks) { rows++; r.points.forEach((p, i) => assert.ok(tips[String(r.spell)].text.includes(p[0] + '-' + p[1]), 'Ferocious Bite ' + r.rank + ', ' + (i + 1) + ' points')); }
  assert.ok(rows > 45, 'ranks: ' + rows);
});

ok('forms by level: a caster below 10, the cat spec is a bear until 20, Dire Bear from 40; the form gives attack power, health, item armor and threat, and takes them back', () => {
  for (const [spec, l, form, res] of [['bear', 10, 'bearform', 'rage'], ['cat', 10, 'bearform', 'rage'], ['cat', 19, 'bearform', 'rage'], ['cat', 20, 'catform', 'energy'], ['bear', 39, 'bearform', 'rage'], ['bear', 40, 'direbear', 'rage']]) {
    const h = battle([druid(l, spec)]).heroes[0]; assert.equal(h.form, form, spec + ' ' + l); assert.equal(h.resource, res); assert.equal(h.classic.form, form === 'catform' ? 'cat' : 'bear'); assert.ok(h.maxMana > 0, 'mana stays'); assert.equal(h.energy || 0, res === 'energy' ? 100 : 0);
  }
  const dressed = (spec, x) => battle(green([druid(40, spec, x)])), bear = dressed('bear', { talents: {} }).heroes[0], off = dressed('balance', { talents: {} }).heroes[0], r = rank('direbear', 40), s = bear.classic.stats;
  assert.ok(bear.classic.itemArmor > 0); assert.equal(bear.classic.ap, 2 * s.str - 20 + C.rankAmount(r.ap, 40), 'bear attack power'); assert.equal(eff(bear, 'form').mods.hp, C.rankAmount(r.health, 40)); assert.equal(eff(bear, 'form').armor, Math.round(bear.classic.itemArmor * r.itemArmor / 100)); near(bear.threatMult / off.threatMult, 3 * 1.3, 'threat of the bear (x3 — every tank of the game)');
  const cat = dressed('cat', { talents: {} }).heroes[0]; near(cat.threatMult / off.threatMult, 0.71, 'threat of the cat'); assert.equal(eff(cat, 'form').armor, 0); assert.equal(eff(cat, 'form').mods.hp, 0); assert.equal(cat.classic.ap, 2 * cat.classic.stats.str + cat.classic.stats.agi - 20 + C.rankAmount(rank('catform', 40).ap, 40));
  const st = dressed('bear'), h = st.heroes[0], keep = [h.maxHp, h.armorValue, h.crit, h.threatMult, h.classic.ap], m = eff(h, 'form').mods; D.formOff(st, h); assert.equal(h.form, null); assert.equal(h.resource, 'mana'); assert.deepEqual([h.maxHp, h.armorValue, h.classic.ap], [keep[0] - m.hp, keep[1] - m.armor, keep[4] - m.ap]); assert.ok(m.hp > 0 && m.armor > 0 && m.ap > 0); assert.ok(!eff(h, 'leaderpack'), 'Leader of the Pack leaves with the form');
});

ok('Feral talents: Heart of the Wild, Predatory Strikes, Thick Hide, Sharpened Claws, Feline Swiftness, Feral Instinct, Leader of the Pack', () => {
  const S = { str: 100, agi: 50, sta: 80, int: 30, spi: 30 }, m = (k, T) => D.formMods(k, 40, S, 1000, T), z = m('cat', {}), b = m('bear', {});
  assert.equal(m('cat', { predatory: 3 }).ap - z.ap, 60, 'attack power 150% of the level'); assert.equal(m('cat', { heart: 5 }).ap - z.ap, 40, '+20% strength'); assert.equal(m('cat', { heart: 5 }).hp, z.hp); assert.ok(m('bear', { heart: 5 }).hp > b.hp && m('bear', { heart: 5 }).ap === b.ap, 'stamina of the bear');
  near(m('cat', { sharpclaws: 3 }).crit, 0.06, 'crit'); near(m('cat', { felineswift: 2 }).dodge, 0.04, 'dodge'); assert.equal(m('bear', { felineswift: 2 }).dodge, 0); near(m('bear', { feralinstinct: 5 }).threat, 1.45, 'threat +30% and +15%'); near(m('cat', { feralinstinct: 5 }).threat, 0.71, 'not for the cat');
  const a = battle(green([druid(40, 'bear', { talents: {} })])).heroes[0], t = battle(green([druid(40, 'bear', { talents: { ferocity: 5, thickhide: 5 } })])).heroes[0]; near(t.armorValue - a.armorValue, a.classic.itemArmor * 0.1 * (1 + rank('direbear', 40).itemArmor / 100), 'Thick Hide counts for the form too', 1.5);
  const st = battle([druid(40, 'cat'), mate('warrior', 'arms', 40)]), no = battle([druid(40, 'cat', { talents: {} }), mate('warrior', 'arms', 40)]); near(st.heroes[1].crit - no.heroes[1].crit, 0.03, 'Leader of the Pack');
  const h = st.heroes[0]; h.wt = { ferocity: 5, impshred: 2 }; near(B.SKILLS.shred.energy - 12, 48, 'shred'); assert.equal(D.energyCost(h, 'shred'), 48); assert.equal(D.energyCost(h, 'claw'), 40); assert.equal(D.energyCost(h, 'rake'), 35);
});

ok('bear tank: Growl on the enemy that hits another, Challenging Roar on three; Enrage for rage, Demoralizing Roar on the attackers, Swipe on three, Maul on one', () => {
  const mk = (n, level) => { const st = battle([druid(level || 30, 'bear'), mate('priest', 'holy', level || 30)], 7, Array(n).fill('riverpawRunt')); tank(st); always(st); const h = st.heroes[0]; st.enemies.forEach(e => { e.approach = 0; e.near = h.id; e.atk = 0.01; }); return { st, h, p: st.heroes[1] }; };
  const a = mk(1); a.st.enemies[0].aggro = a.p.id; a.st.enemies[0].threat[a.p.id] = 1e6; assert.ok(used(turn(a.st, a.h), a.h).includes('roar')); assert.equal(a.st.enemies[0].aggro, a.h.id);
  const b = mk(3); assert.ok(used(turn(b.st, b.h, () => { b.h.rage = Math.max(15, b.h.rage); /* its price */ if (!b.h.longUsed) b.st.enemies.forEach(e => { e.aggro = b.p.id; }); }), b.h).includes('challroar')); assert.ok(b.st.enemies.every(e => e.aggro === b.h.id)); assert.ok(b.h.longUsed.challroar, 'once per fight');
  const c = mk(3); melee(c.st, c.h); c.h.rage = 0; const u = used(turn(c.st, c.h), c.h); assert.ok(u.includes('bearenrage') && eff(c.h, 'ragegen') && eff(c.h, 'armorpct').amt === -0.27, 'Enrage: ' + u);
  c.h.rage = 100; const v = used(turn(c.st, c.h), c.h); assert.ok(v.includes('demoroar') || u.includes('demoroar')); const f = eff(c.st.enemies[0], 'demo'); assert.equal(f.ap, C.rankAmount(rank('demoroar', 30).ap, 30)); assert.ok(v.includes('swipe'), 'Swipe on three: ' + v);
  const d = mk(1); melee(d.st, d.h); d.h.rage = 100; d.h.cd = { demoroar: 9, feralfire: 9 }; assert.ok(used(turn(d.st, d.h), d.h).includes('maul'));
});

ok('bear in need: Bash on the attacker (4 s at rank 3, a boss too), Frenzied Regeneration turns rage into health', () => {
  const st = battle([druid(60, 'bear', { talents: {} })]); tank(st); always(st); const h = st.heroes[0], e = st.enemies[0]; melee(st, h); e.atk = 0.01; h.cd = { regen: 99 }; h.rage = 100; h.hp = h.maxHp * 0.55;
  assert.ok(used(turn(st, h), h).includes('bash')); assert.equal(eff(e, 'stun').sec <= 4, true); assert.equal(rank('bash', 60).stun, 4);
  e.effects = []; h.cd = { bash: 99 }; h.rage = 100; h.hp = Math.round(h.maxHp * 0.45); const r0 = h.hp, ev = turn(st, h); assert.ok(used(ev, h).includes('regen')); assert.ok(h.hp > r0 + 100, 'health from rage'); assert.ok(h.rage < 100 && eff(h, 'furyregen'));
  const b = battle([druid(60, 'bear', { talents: {} })]); tank(b); b.enemies[0].boss = true; melee(b, b.heroes[0]); b.heroes[0].cd = { regen: 99 }; b.heroes[0].rage = 100; b.heroes[0].hp = b.heroes[0].maxHp * 0.55; assert.ok(used(turn(b, b.heroes[0]), b.heroes[0]).includes('bash'), 'a boss is stunned as well');
});

ok('Feral Charge interrupts an enemy caster for 4 s', () => {
  const st = battle([druid(30, 'bear')], 7, ['murlocTidecaller']); tank(st); always(st); const h = st.heroes[0]; h.rage = 50; assert.ok(used(turn(st, h), h).includes('bearcharge')); const f = eff(st.enemies[0], 'silence'); assert.ok(f && f.sec <= 4);
});

ok('cat opens from Prowl: Tiger\'s Fury and Shred, Ravage from 32, Pounce when alone from 36; enemies do not choose it; Shred and Ravage only from behind', () => {
  const open = (l, party) => { const st = battle([druid(l, 'cat')].concat(party || [])); tank(st); st.enemies.forEach(e => { e.atk = 1e-9; }); pulled(st); always(st); const h = st.heroes[0]; assert.ok(eff(h, 'hidden'), 'hidden at ' + l); const ev = turn(st, h); assert.ok(!eff(h, 'hidden'), 'the first blow opens it'); return { st, h, u: used(ev, h), ev }; };
  assert.deepEqual([...open(24).u].slice(0, 2), ['tigersfury', 'shred']); assert.ok(open(32).u.includes('ravage')); const p = open(36); assert.ok(p.u[0] === 'pounce' && eff(p.st.enemies[0], 'stun') && p.st.enemies[0].effects.some(f => f.bleed && f.skill === 'pounce')); assert.ok(p.u.includes('shred'), 'behind the stunned one');
  assert.ok(open(36, [mate('warrior', 'prot', 36)]).u.includes('ravage'), 'in a party: Ravage');
  const st = battle([druid(30, 'cat')]); tank(st); st.enemies.forEach(e => { e.atk = 1e-9; }); always(st); const h = st.heroes[0], e = st.enemies[0]; h.effects = h.effects.filter(f => f.kind !== 'hidden'); melee(st, h);
  for (let i = 0; i < 6; i++) { h.energy = 100; h.hp = h.maxHp; assert.ok(!used(turn(st, h), h).some(s => s === 'shred' || s === 'ravage'), 'face to face'); } assert.ok(!B.rogueClassic.behind(h, e));
  const g = battle([druid(30, 'cat'), mate('warrior', 'prot', 30)]); tank(g); always(g); const k = g.heroes[0]; k.effects = k.effects.filter(f => f.kind !== 'hidden'); melee(g, g.heroes[1]); k.energy = 100; assert.ok(used(turn(g, k), k).includes('shred'), 'the enemy hits the tank');
});

ok('cat combo points and energy: Claw and Rake give one, five go into Ferocious Bite with all the spare energy; Rip bleeds, but not the bleed-immune', () => {
  const st = battle([druid(40, 'cat', { talents: {} })]); tank(st); st.enemies.forEach(e => { e.atk = 1e-9; }); always(st); const h = st.heroes[0], e = st.enemies[0]; h.effects = h.effects.filter(f => f.kind !== 'hidden'); melee(st, h); e.atk = 1e-9;
  h.energy = 40; let u = used(turn(st, h), h); assert.ok(u.includes('rake') && h.cp >= 1 && h.cpTgt === e.id, 'Rake: ' + u); assert.ok(e.effects.some(f => f.bleed && f.skill === 'rake'));
  h.cp = 5; h.energy = 100; e.effects.push({ kind: 'dot', bleed: true, skill: 'rip', src: h.id, sec: 60, flat: 1, dur: 60, name: 'x' }); const ev = turn(st, h); u = used(ev, h); assert.equal(u[0], 'bite'); const hit = ev.find(x => x.t === 'dmg' && x.src === h.id && !x.auto && !x.dot); assert.ok(hit.amt > 100, 'bite ' + hit.amt);
  const r = battle([druid(20, 'cat')]); tank(r); always(r); const c = r.heroes[0]; c.effects = c.effects.filter(f => f.kind !== 'hidden'); melee(r, c); r.enemies[0].atk = 1e-9; c.cp = 5; c.cpTgt = r.enemies[0].id; c.energy = 100; assert.equal(used(turn(r, c), c)[0], 'rip'); const f = r.enemies[0].effects.find(x => x.skill === 'rip'); near(f.flat, rank('rip', 20).points[4] + c.classic.ap * 0.24, 'Rip: 5 points and 24% attack power', 1);
  const s = battle([druid(30, 'cat')], 7, ['shredder']); tank(s); always(s); const k = s.heroes[0]; k.effects = k.effects.filter(x => x.kind !== 'hidden'); melee(s, k); s.enemies[0].atk = 1e-9; for (let i = 0; i < 6; i++) { k.energy = 100; k.hp = k.maxHp; assert.ok(!used(turn(s, k), k).some(x => x === 'rip' || x === 'rake'), 'a construct does not bleed'); }
});

ok('the form is held all battle: it leaves to heal only when nobody else heals and the mana covers the heal and the way back', () => {
  for (const spec of ['bear', 'cat']) {
    const st = battle([druid(30, spec)]); tank(st); st.enemies.forEach(e => { e.atk = 1e-9; }); always(st); const h = st.heroes[0]; h.effects = h.effects.filter(f => f.kind !== 'hidden'); melee(st, h); st.enemies[0].atk = 1e-9; h.mana = h.maxMana; h.hp = Math.round(h.maxHp * 0.2); h.cd = { regen: 99 };
    let u = used(turn(st, h), h); if (!h.form) u = u.concat(used(turn(st, h), h)); assert.ok(u.some(s => s === 'htouch' || s === 'regrowth'), spec + ' heals itself: ' + u); assert.ok(u.includes(spec === 'cat' ? 'catform' : 'bearform') && h.form, 'and returns');
    h.mana = 0; h.hp = Math.round(h.maxHp * 0.2); h.drTurn += 9; turn(st, h); assert.ok(h.form, 'without mana it stays');
    const g = battle([druid(30, spec), mate('priest', 'holy', 30)]); tank(g); g.heroes[0].hp = Math.round(g.heroes[0].maxHp * 0.2); const v = used(turn(g, g.heroes[0]), g.heroes[0]); assert.ok(!v.includes('htouch') && !v.includes('regrowth') && g.heroes[0].form, 'with a healer it stays: ' + v);
  }
});

ok('alone against a crowd a caster druid turns into a bear at three, the cat and the bear keep the form the player chose (owner 2027-01-01); the numbers are those of the form', () => {
  const beasts = (party, foes, s) => { const st = battle(party, s || 7, Array(foes).fill('riverpawRunt')), h = st.heroes[0]; h.hp = h.maxHp *= 20; tank(st); st.enemies.forEach(e => { e.atk = 1e-9; }); /* only the number counts here */ const seen = [], human = { ap: h.classic.ap, hp: h.maxHp, armor: h.armorValue, form: h.form }; let g = 0;
    while (g++ < 6 * ROUND) { h.mana = h.maxMana; for (const x of B.step(st)) if (x.t === 'skill' && x.src === h.id) { seen.push(x.skill); if (x.skill === 'bearform' && !h.gained) h.gained = { ap: h.classic.ap - human.ap, hp: h.maxHp - human.hp, armor: h.armorValue - human.armor }; } } return { h, seen, human }; };
  for (const foes of [1, 2, 3, 4]) { const r = beasts([druid(30, 'cat')], foes); assert.ok(!r.seen.includes('bearform') && r.h.beast === 'cat' && r.h.form, 'a cat against ' + foes + ': ' + r.seen); }
  { const st = battle([druid(30, 'cat')], 7, Array(3).fill('riverpawRunt')), h = st.heroes[0]; while (!st.over) { st.enemies.forEach(e => { e.atk = 1e5; }); B.step(st); assert.equal(h.beast, 'cat', 'deadly blows too'); } assert.equal(st.result, 'lose'); }
  for (const [spec, from] of [['balance', 3], ['resto', 3]]) {
    const less = beasts([druid(30, spec)], from - 1); assert.ok(!less.seen.includes('bearform'), spec + ' x' + (from - 1) + ': ' + less.seen);
    const r = beasts([druid(30, spec)], from); assert.equal(r.seen.filter(x => x === 'bearform').length, 1, spec + ': ' + r.seen); assert.equal(r.h.beast, 'bear', spec);
    { near(r.h.gained.armor, Math.round(r.h.classic.itemArmor * 1.8), 'armor of the items +180%', 1); const b = SP.bearform.ranks[0]; near(r.h.gained.ap, C.rankAmount(b.ap, 30), 'attack power', 1); near(r.h.gained.hp, C.rankAmount(b.health, 30), 'health', 1); }
  }
  assert.ok(!beasts([druid(30, 'balance'), mate('warrior', 'prot', 30)], 3).seen.includes('bearform'), 'in a party the roles stay');
  assert.ok(!beasts([druid(9, 'balance')], 3).seen.includes('bearform'), 'the form comes at 10');
});

ok('alone a caster becomes a bear when the blows are too strong for it (owner 2026-12-28): a risk over the health and the damage of both sides, checked all fight', () => {
  const run = (spec, foes, tune) => { const st = battle([druid(30, spec)], 7, Array(foes).fill('riverpawRunt')), h = st.heroes[0]; h.hp = h.maxHp = 1000;
    for (let i = 0; i < 400 && !st.over && (st.sec || 0) < 20; i++) { h.mana = h.maxMana; tune(st, h); if (B.step(st).some(x => x.t === 'skill' && x.src === h.id && x.skill === 'bearform')) return st.sec || 0; } return null; };
  const foe = (hp, atk) => (st, h) => { h.hp = h.maxHp; st.enemies.forEach(e => { e.hp = e.maxHp = hp; e.atk = atk; }); };
  for (const spec of ['balance', 'resto']) {
    assert.equal(run(spec, 2, foe(500, 10)), null, spec + ': two ordinary enemies, stays a caster'); assert.notEqual(run(spec, 2, foe(500, 200)), null, spec + ': two that hit hard');
    assert.equal(run(spec, 1, foe(500, 30)), null, spec + ': one ordinary enemy'); assert.notEqual(run(spec, 1, foe(3000, 90)), null, spec + ': one elite');
    const late = run(spec, 2, (st, h) => { const low = (st.sec || 0) > 6; foe(500, low ? 20 : 10)(st, h); if (low) h.hp = 80; }); assert.ok(late > 5, spec + ': turns when its health is running out: ' + late);
  }
  assert.equal(run('cat', 1, foe(3000, 90)), null, 'the cat stays a cat against one elite');
  for (let seed = 1; seed <= 12; seed++) { const st = battle([druid(30, 'balance')], seed, ['riverpawRunt', 'riverpawRunt']), h = st.heroes[0]; let was = null; h.hp = h.maxHp = 1000; /* the change of form is always an action paid with mana, never a gift at the end of a cast */
    for (let i = 0; i < 600 && !h.form && !st.over; i++) { foe(500, i > 60 + seed ? 200 : 10)(st, h); h.mana = h.maxMana; was = B.step(st); }
    assert.ok(h.form && was.some(x => x.t === 'skill' && x.src === h.id && x.skill === 'bearform') && h.mana < h.maxMana, 'seed ' + seed); }
});

ok('the healer starts with Rejuvenation on the tank, a big heal comes when the tank is really low, fighters wait while the mana is short (owner 2026-12-30)', () => {
  const first = (hp, mana) => { const st = battle([druid(18, 'resto'), mate('warrior', 'prot', 18), mate('rogue', 'combat', 18)]); always(st); const [h, w, r] = st.heroes; h.mana = h.maxMana * mana; w.hp = Math.round(w.maxHp * hp[0]); r.hp = Math.round(r.maxHp * hp[1]);
    st.enemies.forEach(e => { e.atk = 0; e.aggro = w.id; }); const ev = turn(st, h); return { did: used(ev, h).concat(ev.filter(x => x.t === 'cast' && x.id === h.id).map(x => x.skill)), w, r, h }; };
  const hurt = first([0.7, 1], 1); assert.equal(hurt.did[0], 'rejuv'); assert.ok(eff(hurt.w, 'hot') || hurt.w.effects.some(f => f.kind === 'hot'));
  assert.ok(['htouch', 'regrowth'].includes(first([0.2, 0.1], 1).did[0]), 'the tank is low');
  const short = first([1, 0.15], 0.15); assert.ok(short.h.mana >= 0.13 * short.h.maxMana, 'one heal is affordable'); assert.ok(!short.did.some(s => ['htouch', 'regrowth', 'rejuv'].includes(s)), 'the last mana is for the tank');
  assert.ok(['htouch', 'regrowth'].includes(first([1, 0.15], 1).did[0]), 'with mana a dying fighter is healed');
});

console.log(n + ' tests passed');
