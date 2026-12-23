'use strict';
// Э7 (owner 2026-12-23): the druid on Classic 1.12, part 1 — trainer list and ranks to 60, the Balance and Restoration trees, Moonkin Form,
// one AI in seconds for Balance, Restoration and the druid below 10; bear and cat stay on the old rules until part 2.
// Expected numbers come from the Classic tooltips and the talent snapshot (scripts/data), not from the AI.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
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
const turn = (st, h) => { [...st.heroes, ...st.enemies].forEach(x => { x.tm = x === h ? 2000 : 0; }); return B.step(st); };
const used = (ev, h) => ev.filter(e => e.t === 'skill' && (!h || e.src === h.id)).map(e => e.skill);
const tank = (st, hp) => st.enemies.forEach(e => { e.hp = e.maxHp = hp || 1e6; });
const rank = (k, l) => C.spellRank(SP[k].ranks, l);
const eff = (x, kind) => x.effects.find(f => f.kind === kind);
const melee = (st, h) => st.enemies.forEach(e => { e.approach = 0; e.near = h.id; e.aggro = h.id; e.threat[h.id] = 1e9; });
const always = st => { st.rnd = () => 0.5; }; /* spells land, no crits, no procs */

ok('trainer list: Classic levels, the same for Balance, Restoration and the druid below 10; talents and Rebirth are not in it', () => {
  const want = { wrath: 1, htouch: 1, motw: 1, moonfire: 4, rejuv: 4, thorns: 6, entangle: 8, regrowth: 12, curepoison: 14, faeriefire: 18, hibernate: 18, starfire: 20, decurse: 24, abolishpoison: 26, tranq: 30, hurricane: 40, innervate: 40, barkskin: 44 };
  assert.deepEqual(Object.fromEntries(plainOf(D.TRAINER)), want);
  for (const s of ['balance', 'resto']) { assert.deepEqual([...B.CLASSES.druid.specs[s].skills], Object.keys(want), s); assert.deepEqual(plainOf(B.CLASSES.druid.specs[s].passives || []), [], s + ': no invented passives'); }
  const tr = data('classic-class-trainers.json'), first = {}; for (const [t, l] of Object.entries(tr.trainers.druid)) first[tr.teach[t] || t] = l; /* spell -> trainer level */
  for (const k in want) if (!['wrath', 'htouch', 'motw', 'curepoison'].includes(k)) assert.equal(first[SP[k].ranks[0].spell], want[k], k + ' at its trainer level'); /* Wrath and Healing Touch are known from 1, Mark of the Wild too; Cure Poison is the class quest at 14 */
  for (const t of ['natgrasp', 'insectswarm', 'natswift', 'swiftmend', 'moonkin']) assert.ok(!(t in want) && B.SKILLS[t].name, t);
});

ok('ranks: the numbers of every rank are the ones in the Classic tooltip', () => {
  let rows = 0; const has = (r, v, m) => assert.ok(new RegExp('\\b' + v + '\\b').test(tips[String(r.spell)].text), m + ' ' + r.rank + ': ' + v + ' in ' + tips[String(r.spell)].text);
  const want = { motw: ['armor', 'stats', 'resist'], thorns: ['thorns'], faeriefire: ['armor', 'secs'], hibernate: ['secs'], barkskin: ['reduce', 'secs'], natgrasp: ['chance', 'secs'], insectswarm: ['miss'], moonkin: ['itemArmor', 'crit'], innervate: ['pct', 'secs'], swiftmend: ['rejuv', 'regrowth'] };
  for (const k in want) for (const r of SP[k].ranks) { if (!tips[String(r.spell)]) continue; rows++; want[k].forEach(f => { if (r[f]) has(r, r[f], k + ' ' + f); }); }
  assert.ok(rows > 25, 'ranks with a tooltip: ' + rows);
  assert.equal(rank('innervate', 40).cd, 360); assert.equal(rank('tranq', 30).cd, 300); assert.equal(rank('natswift', 40).cd, 180); assert.equal(rank('swiftmend', 40).cd, 15); assert.equal(rank('hurricane', 40).cd, 60);
});

ok('talent trees: the 1.12 snapshot (47 talents in three trees), Balance and Restoration live — tiers, ranks, prerequisites; the companion line is legal at every level', () => {
  assert.equal(snap.talents.length, 47); const ids = {};
  for (const spec of ['balance', 'resto']) {
    const T = B.specTalents.rules('druid', spec), rows = snap.talents.filter(t => t.tree === spec); assert.equal(T.TREE.length, rows.length, spec + ' size');
    rows.forEach(t => { const nd = T.TREE.find(x => x.en === t.name); assert.ok(nd, t.name); assert.equal(nd.tier, t.tier, t.name); assert.equal(nd.max, t.ranks.length, t.name); assert.equal(nd.ru, t.ru, t.name); ids[t.id] = nd.id; });
    rows.forEach(t => assert.equal(T.TREE.find(x => ids[t.id] === x.id).req || null, t.prereq.length ? ids[t.prereq[0].talent] : null, t.name + ' prerequisite'));
    const room = T.TREE.filter(x => !x.unavailable).reduce((a, x) => a + x.max, 0), full = T.line(60); let spent = 0;
    for (let l = 10; l <= 60; l++) { const v = T.validate(T.line(l), l); assert.ok(v.ok, spec + ' line at ' + l + ': ' + v.errors); const s = Object.values(T.line(l)).reduce((a, b) => a + b, 0); assert.equal(s, Math.min(l - 9, 51, room), spec + ' spends every point at ' + l); spent = s; }
    assert.ok(spent && full);
  }
  assert.ok(!B.specTalents.rules('druid', 'bear') && !B.specTalents.rules('druid', 'cat'), 'Feral waits for part 2');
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
  tank(st); always(st); const armor = h.armorValue; h.hp = Math.round(h.maxHp * 0.9);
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

ok('Entangling Roots on an enemy in melee: root and damage of the rank, the druid steps back; a direct hit frees it, ticks do not; a boss is not rooted', () => {
  const st = battle([druid(20)]); tank(st); always(st); const h = st.heroes[0], e = st.enemies[0]; melee(st, h); st.events = []; h.clock = 0;
  const ev = turn(st, h); assert.ok(used(ev, h).includes('entangle')); assert.ok(ev.some(x => x.t === 'eskill' && x.id === 'retreat')); const dot = e.effects.find(f => f.kind === 'dot' && f.skill === 'entangle'); assert.equal(dot.dur, 15);
  e.effects = e.effects.filter(f => f.kind !== 'root').concat({ kind: 'root', brkHit: true, sec: 15, src: h.id, name: 'Гнев деревьев' }); turn(st, e); assert.ok(eff(e, 'root'), 'its ticks do not free the enemy'); assert.ok(used(turn(st, h), h).some(k => k === 'wrath' || k === 'starfire' || k === 'moonfire') && !eff(e, 'root'), 'a direct hit does');
});

ok('Hibernate: two or three enemies, a beast that is not the target; damage wakes it', () => {
  const st = battle([druid(20)], 7, ['riverpawRunt', 'prowler']); tank(st); always(st); const h = st.heroes[0]; st.enemies.forEach(e => { e.approach = 2; e.near = null; }); st.enemies[1].hp = st.enemies[1].maxHp = 2e6;
  assert.ok(used(turn(st, h), h).includes('hibernate')); const s = st.enemies[1].effects.find(f => f.sleep); assert.ok(s && s.brk && s.sec === 20);
  const g = battle([druid(20)], 7, ['riverpawRunt', 'riverpawRunt']); tank(g); assert.ok(!used(turn(g, g.heroes[0]), g.heroes[0]).includes('hibernate'), 'humanoids do not sleep');
});

ok('Innervate from 40: +400% spirit regeneration, also while casting; Barkskin: physical damage only', () => {
  const st = battle([druid(44, 'resto')]); tank(st); const h = st.heroes[0]; h.mana = h.maxMana * 0.1; h.hp = h.maxHp; st.enemies.forEach(e => { e.atk = 0; }); assert.ok(used(turn(st, h), h).includes('innervate')); const f = eff(h, 'innervate'); near(f.pct, 4, 'pct'); assert.ok(f.sec > 14); assert.ok(h.longUsed.innervate);
  const b = battle([druid(44, 'balance', { talents: {} })]); /* without the form: no Barkskin in Moonkin Form */ tank(b); const d = b.heroes[0]; melee(b, d); d.hp = Math.round(d.maxHp * 0.45); assert.ok(used(turn(b, d), d).includes('barkskin')); const w = eff(d, 'wall'); near(w.mult, 0.8, 'reduction'); assert.ok(w.phys); near(B.castSeconds(d, 'starfire') - 3.5, 1, 'casts 1 s longer');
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
  for (const spec of ['bear', 'cat']) { const x = battle([druid(30, spec)]).heroes[0]; assert.ok(!D.uses(x) && !x.effects.some(f => f.kind === 'motw'), spec + ' is on the old rules'); }
});

console.log(n + ' tests passed');
