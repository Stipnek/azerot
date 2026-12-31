'use strict';
// Parts of talents that worked differently from Classic or not at all (docs/evidence/talents-vs-classic-2026-12-30): each beside the text of Classic.
const assert = require('node:assert/strict');
const B = require('./lib_engine_load.cjs')(), hit = B.creatureSchools.damage;
const ok = (name, fn) => { fn(); console.log('ok ' + name); };
const near = (a, b, d, m) => assert.ok(Math.abs(a - b) <= (d || 1e-9), `${m || ''}: ${a} against ${b}`);
B.ENCOUNTERS.__tp = { name: 'tp', place: 'tp', type: 'solo', size: 1, level: 60, enemies: ['murlocTidecaller'] };
B.setTestCap(60);
/* the points below that the tree asks for, then the talent itself */
const deep = (cls, spec, id, rank) => { const R = B.specTalents.rules(cls, spec), n = R.TREE.find(x => x.id === id), t = {}; for (const x of R.TREE) if (x.tier < n.tier && !x.req && !x.closed) t[x.id] = x.max; if (rank) t[id] = rank; const v = R.validate(t, 60); assert.ok(v.ok, JSON.stringify(v.errors)); return t; };
const fight = (cls, spec, talents, more) => B.createBattle({ encounter: '__tp', level: 60, main: cls, seed: 7, party: [Object.assign({ cls, spec, level: 60, main: true, talents: talents || {} }, more)] });
const fx = (u, kind) => u.effects.find(f => f.kind === kind);

ok('Anticipation: Defense +2 a rank — 0.04% a point to dodge, parry, block, the miss and the crit of the enemy', () => {
  for (const [cls, spec] of [['warrior', 'prot'], ['paladin', 'prot']]) {
    const a = fight(cls, spec, deep(cls, spec, 'anticipation', 0)).heroes[0], b = fight(cls, spec, deep(cls, spec, 'anticipation', 5)).heroes[0], add = 10 * B.classic.DEFENSE_POINT;
    near(add, 0.004); assert.equal(((b.classic.gear || {}).defense || 0) - ((a.classic.gear || {}).defense || 0), 10);
    for (const k of ['dodgeBase', 'blockBonus', 'critCut']) near((b[k] || 0) - (a[k] || 0), add, 1e-9, cls + ' ' + k);
  }
});
ok('Enrage: 12 seconds and no more than 12 swings', () => {
  const st = fight('warrior', 'fury', {}), h = st.heroes[0], e = st.enemies[0]; e.hp = e.maxHp = 1e7;
  h.effects.push({ kind: 'wtenrage', amt: .25, sec: 12, swings: 12, src: h.id, name: 'x' });
  st.test = true; st.series = []; for (let i = 0; i < 11; i++) hit(st, h, e, 1, { auto: true }); assert.ok(fx(h, 'wtenrage'), 'eleven swings');
  hit(st, h, e, 1, { auto: true }); assert.ok(!fx(h, 'wtenrage'), 'the twelfth is the last');
});
ok('Shield Slam: half of the blows take a magic effect off the enemy, never one of the party', () => {
  let gone = 0; const N = 400, st = fight('warrior', 'prot', {}), h = st.heroes[0], e = st.enemies[0]; e.hp = e.maxHp = 1e7; st.test = true; st.series = [];
  for (let i = 0; i < N; i++) { e.effects = [{ kind: 'buffed', magic: true, src: e.id, name: 'a', sec: 9 }, { kind: 'mine', magic: true, src: h.id, name: 'b', sec: 9 }]; hit(st, h, e, 1, { skill: 'shieldslam', weapon: true }); if (!fx(e, 'buffed')) gone++; assert.ok(fx(e, 'mine')); }
  assert.ok(gone > N * .42 && gone < N * .58, gone + ' of ' + N);
});
ok('Mace Specialization of the rogue: also +1 weapon skill a rank, with a mace only', () => {
  const arm = (kind, r) => { const st = fight('rogue', 'combat', deep('rogue', 'combat', 'macespec', r), { weapons: { main: { dmg: [10, 20], speed: 2, weaponType: kind } } }); return ((st.heroes[0].classic || {}).main || {}); };
  const mace = arm('mace', 5), none = arm('mace', 0), sword = arm('sword', 5);
  if (mace.kind === 'mace') assert.equal((mace.skill || 0) - (none.skill || 0), 5); if (sword.kind === 'sword') assert.equal(sword.skill || 0, (arm('sword', 0).skill || 0));
  assert.equal(mace.kind, 'mace', 'the hero holds a mace');
});
ok('Bestial Wrath: roots, sleep and fear do not take the pet; Death Wish: fear does not take the warrior, sleep does', () => {
  const S = B.enemySkills.DATA.spells, ROOT = 113, SLEEP = 700, FEAR = 7399, held = (st, u, id) => { st.rnd = () => .5; u.effects = u.effects.filter(f => f.kind === 'bwrath' || f.kind === 'deathwish'); const n = u.effects.length; B.enemySkills.apply(st, st.enemies[0], S[id], u, id); return u.effects.length > n; };
  const st = fight('hunter', 'bm', {}, { pet: 'wolf' }), p = st.pets[0];
  for (const id of [ROOT, SLEEP, FEAR]) assert.ok(held(st, p, id), S[id].name + ' takes a calm pet');
  p.effects.push({ kind: 'bwrath', amt: .5, sec: 18 }); for (const id of [ROOT, SLEEP, FEAR]) assert.ok(!held(st, p, id), S[id].name + ' does not take an enraged one');
  const w = fight('warrior', 'fury'), h = w.heroes[0]; assert.ok(held(w, h, FEAR)); h.effects = [{ kind: 'deathwish', sec: 30 }]; assert.ok(!held(w, h, FEAR)); assert.ok(held(w, h, SLEEP));
});
ok('Setup: a combo point also after a fully resisted spell', () => {
  const count = r => { const st = fight('rogue', 'combat'), h = st.heroes[0], e = st.enemies[0]; h.wt = { setup: r }; h.spellMiss = 1; let c = 0; for (let i = 0; i < 200; i++) { h.cp = 0; hit(st, e, h, 1, { flat: 5, type: 'magic', school: 'fire' }); h.hp = h.maxHp; if (h.cp) c++; } return c; };
  assert.equal(count(0), 0); const c = count(3); assert.ok(c > 60 && c < 120, c + ' of 200 at 45%');
});
ok('Improved Slam: the cast is 0.1 s shorter a rank, so the white blow waits less; the damage is the same', () => {
  const wait = r => { const st = fight('warrior', 'fury', {}), h = st.heroes[0]; h.wt = { impslam: r }; h.inTurn = true; h.clock = 0; h.swingAt = 0; h.rage = 100; try { B.use(st, h, 'slam'); } catch (x) { assert.ok(x.castHold); } return h.swingAt; };
  near(wait(0), 1.5); near(wait(3), 1.2); near(wait(5), 1);
});
ok('Surefooted: 15% to resist a root', () => {
  const S = B.enemySkills.DATA.spells, st = fight('hunter', 'surv'), h = st.heroes[0]; h.shrug = { root: .15 }; h.spellMiss = -1; let held = 0;
  assert.equal(B.specTalents.rules('hunter', 'surv').TREE.find(n => n.id === 'surefooted').max, 3);
  for (let i = 0; i < 1000; i++) { h.effects = []; B.enemySkills.apply(st, st.enemies[0], S[113], h, 113); if (h.effects.length) held++; }
  assert.ok(held > 810 && held < 890, held + ' of 1000');
});
ok('One-Handed and Two-Handed Weapon Specialization: only with a weapon of their own kind', () => {
  const blow = (cls, spec, tal, two, extra) => { const st = fight(cls, spec, {}, Object.assign({ weapons: { main: { dmg: [300, 300], speed: 3, weaponType: 'sword', twoHand: two } } }, extra)), h = st.heroes[0], e = st.enemies[0]; Object.assign(extra ? h.tal : (h.wt = {}), tal); e.hp = e.maxHp = 1e7; e.effects = []; st.test = true; st.series = []; st.rnd = () => .5; return hit(st, h, e, 1, { auto: true, secs: 3, noCrit: true }); };
  const arms = { proto: 'arms', integratedArms: true };
  const more = (cls, spec, id, r, two, extra) => blow(cls, spec, { [id]: r }, two, extra) / blow(cls, spec, {}, two, extra);
  near(more('warrior', 'arms', 'twohand', 5, true, arms), 1.05, .01, 'arms, two hands'); near(more('warrior', 'arms', 'twohand', 5, false, arms), 1, 1e-9, 'arms, one hand');
  near(more('warrior', 'prot', 'onehand', 5, false), 1.1, .01, 'prot, one hand'); near(more('warrior', 'prot', 'onehand', 5, true), 1, 1e-9, 'prot, two hands');
  near(more('paladin', 'ret', 'twohand', 3, true), 1.06, .01, 'ret, two hands'); near(more('paladin', 'ret', 'twohand', 3, false), 1, 1e-9, 'ret, one hand'); near(more('paladin', 'prot', 'onehand', 5, true), 1, 1e-9, 'paladin tank, two hands');
});
B.setTestCap(0);
ok('Divine Fury: Smite, Holy Fire, Heal and Greater Heal are cast 0.1 s faster a rank, Flash Heal is not; no power for it', () => {
  const at = r => fight('priest', 'holy', deep('priest', 'holy', 'divinefury', r)).heroes[0], a = at(0), b = at(5);
  for (const s of ['smiteh', 'holyfire', 'pheal', 'greatheal']) near(B.castSeconds(a, s) - B.castSeconds(b, s), .5, 1e-9, s);
  near(B.castSeconds(a, 'flashheal'), B.castSeconds(b, 'flashheal')); near(a.healPow, b.healPow);
});
ok('Spiritual Guidance: 5% of spirit a rank to spells and heals, counted again when spirit grows', () => {
  const kit = { statBonuses: { spirit: 200 } }, at = r => fight('priest', 'holy', deep('priest', 'holy', 'spiritualguidance', r), kit).heroes[0], a = at(0), b = at(5);
  const spi = b.classic.stats.spi, add = Math.floor(.25 * spi), top = B.classicSpells('priest', 'heal', 60, { dmg: add, heal: add }); assert.ok(spi > 200);
  near(b.healBase, top.heal.ref, 1e-6); near(b.atkBase, top.dmg.ref, 1e-6); assert.ok(b.spellBook.greatheal.h.ref > a.spellBook.greatheal.h.ref);
  near(b.healPow / a.healPow, b.healBase / a.healBase, 1e-9); near(a.spellBook.greatheal.cost, b.spellBook.greatheal.cost);
});
ok('Shadow Focus: Shadow spells are resisted 2% less a rank, Holy ones never', () => {
  const lost = (r, skill) => { const st = fight('priest', 'shadow', deep('priest', 'shadow', 'shadowfocus', r)), h = st.heroes[0], e = st.enemies[0]; e.level = 63; let n = 0, c = 0;
    e.hp = e.maxHp = 1e9; for (let i = 0; i < 12000; i++) { st.events = []; h.effects = []; h.mana = h.maxMana; h.hp = h.maxHp; h.cd = { mindblast: 9 }; h.skills = [skill]; e.effects = []; h.tm = 1000; e.tm = 0; B.step(st); if (st.events.some(x => x.t === 'skill' && x.src === h.id && x.skill === skill)) { c++; if (st.events.some(x => x.t === 'dmg' && x.src === h.id && x.miss)) n++; } } assert.ok(c > 900, c + ' casts'); return n / c; };
  const a = lost(0, 'swp'), b = lost(5, 'swp'); near(a - b, .1, .03, a + ' ' + b);
});
ok('Spirit of Redemption: a fallen priest heals for 10 seconds, each spell in its own cast time, and stays dead', () => {
  B.ENCOUNTERS.__tq = { name: 'tq', place: 'tq', type: 'dungeon', size: 5, level: 60, enemies: ['murlocTidecaller'] };
  const run = r => { const st = B.createBattle({ encounter: '__tq', level: 60, main: 'warrior', seed: 7, party: [{ cls: 'warrior', spec: 'prot', level: 60, main: true }, { cls: 'priest', spec: 'holy', level: 60 }] }), w = st.heroes[0], p = st.heroes[1], e = st.enemies[0];
    p.spiritRedemption = !!r; w.maxHp = 1e6; w.hp = 3e5; e.hp = e.maxHp = 1e8; p.hp = 1; hit(st, e, p, 1, { flat: 1e5, type: 'magic', school: 'shadow', noMiss: true }); if (p.hp > 0) hit(st, e, p, 1, { flat: 1e5 }); assert.equal(p.hp, 0);
    const heals = []; for (let i = 0; i < 400 && !st.over; i++) { B.step(st); w.hp = Math.max(w.hp, 1e5); for (const x of st.events) if (x.t === 'heal' && x.src === p.id) heals.push(x.at); } assert.equal(p.hp, 0); return heals; };
  assert.equal(run(0).length, 0); const h = run(1); assert.ok(h.length >= 3 && h.length <= 7, h.join()); assert.ok(h[h.length - 1] <= 10.5, h.join()); for (let i = 1; i < h.length; i++) assert.ok(h[i] - h[i - 1] >= 1.2, h.join());
});
ok('Improved Concentration Aura: allies under it resist Silence, 5% a rank', () => {
  const st = B.createBattle({ encounter: '__tq', level: 60, main: 'priest', seed: 7, party: [{ cls: 'priest', spec: 'holy', level: 60, main: true }, { cls: 'paladin', spec: 'holy', level: 60 }] }), h = st.heroes[0], p = st.heroes[1];
  const id = Object.keys(B.enemySkills.DATA.spells).find(k => B.enemySkills.DATA.spells[k].effects.some(x => x.type === 'silence')), S = B.enemySkills.DATA.spells[id]; assert.ok(id); h.shrug = null; h.spellMiss = -1;
  assert.ok(h.effects.some(f => f.kind === 'aura' && f.aura === 'concaura'), 'the aura is on'); const held = r => { p.wt = { impconc: r }; let n = 0; for (let i = 0; i < 1000; i++) { st.events = []; B.enemySkills.apply(st, st.enemies[0], S, h, id); if (st.events.some(x => x.t === 'immune' && x.tgt === h.id)) n++; } return n; };
  assert.equal(held(0), 0); const n = held(3); assert.ok(n > 110 && n < 190, n + ' of 1000');
});
ok('Vindication: 3 times a minute of blows (9452, ppmRate 3 of VMaNGOS), not a share of the blows', () => {
  const st = fight('paladin', 'ret', {}), h = st.heroes[0], e = st.enemies[0]; e.hp = e.maxHp = 1e9; h.wt = { vindication: 3 }; let n = 0; const secs = 2, N = 6000; st.test = true; st.series = [];
  for (let i = 0; i < N; i++) { e.effects = []; hit(st, h, e, 1, { auto: true, secs, noDodge: true }); if (fx(e, 'vind')) { n++; near(fx(e, 'vind').amt, 0.09); } }
  const landed = n / (N * secs / 60); assert.ok(landed > 2.2 && landed < 3.2, landed + ' a minute');
});
ok('Shadowform: Shadow damage only; Power Infusion: spells, not weapons; Precision of the paladin: weapons, not spells', () => {
  const mean = (cls, spec, set, opt) => { const st = fight(cls, spec, {}), h = st.heroes[0], e = st.enemies[0]; e.hp = e.maxHp = 1e9; h.crit = h.spellCrit = 0; h.effects = []; h.wt = {}; h.shadowform = false; set(h); st.test = !(opt.auto || opt.school === 'holy'); st.series = []; let a = 0; for (let i = 0; i < 4000; i++) { e.effects = []; a += hit(st, h, e, 1, Object.assign({ flat: 1000, noCrit: true }, opt)); } return a / 4000; };
  const no = () => {}, sf = h => { h.shadowform = true; }, pi = h => { h.effects = [{ kind: 'pi', sec: 1e9, src: h.id, name: 'x' }]; }, pr = h => { h.meleeHit = 0.03; };
  const magic = school => ({ type: 'magic', school }), up = (cls, spec, set, opt) => mean(cls, spec, set, opt) / mean(cls, spec, no, opt);
  near(up('priest', 'shadow', sf, magic('shadow')), 1.15, .001); near(up('priest', 'shadow', sf, magic('fire')), 1, .001);
  near(up('mage', 'fire', pi, magic('fire')), 1.2, .001); near(up('warrior', 'arms', pi, { type: 'phys' }), 1, .001);
  near(up('paladin', 'prot', pr, magic('holy')), 1, .001, 'Precision, a spell'); assert.ok(up('paladin', 'prot', pr, { type: 'phys', auto: true, secs: 2 }) > 1.015);
});
ok('An interrupt: Martyrdom 10% a rank to stand, Improved Concentration Aura 5% a rank', () => {
  const st = B.createBattle({ encounter: '__tq', level: 60, main: 'priest', seed: 7, party: [{ cls: 'priest', spec: 'holy', level: 60, main: true }, { cls: 'paladin', spec: 'holy', level: 60 }] }), h = st.heroes[0], p = st.heroes[1]; h.shrug = null; h.spellMiss = -1;
  const id = Object.keys(B.enemySkills.DATA.spells).find(k => B.enemySkills.DATA.spells[k].effects.some(x => x.type === 'interrupt')), D = B.enemySkills.DATA.spells[id], S = Object.assign({}, D, { effects: D.effects.filter(x => x.type === 'interrupt') });
  const held = (ward, aura) => { p.wt = { impconc: aura }; let n = 0; for (let i = 0; i < 1000; i++) { h.effects = h.effects.filter(f => f.kind !== 'focused'); if (ward) h.effects.push({ kind: 'focused', ward, sec: 6, src: h.id, name: 'x' }); h.cd = {}; h.chan = null; h.casting = { skill: 'pheal', left: 9, sec: 9 }; st.events = []; B.enemySkills.apply(st, st.enemies[0], S, h, id); if (st.events.some(x => x.t === 'immune' && x.tgt === h.id)) n++; } return n; };
  assert.equal(held(0, 0), 0); let n = held(.2, 0); assert.ok(n > 150 && n < 250, 'Martyrdom ' + n); n = held(0, 3); assert.ok(n > 110 && n < 190, 'aura ' + n);
});
ok('Deep Wounds: 20/40/60% of the mean blow of the weapon over 12 seconds', () => {
  const total = r => { const st = fight('warrior', 'arms', {}), h = st.heroes[0], e = st.enemies[0]; e.hp = e.maxHp = 1e9; e.atk = 0; h.tal = {}; h.skills = [];
    const blow = B.classic.weaponHit(h.classic.main, h.classic.ap, false), mean = (blow.min + blow.max) / 2; e.effects = [{ kind: 'dot', bleed: true, mult: [0, .2, .4, .6][r], flat: mean, sec: 12, dur: 12, every: 3, src: h.id, name: 'Глубокие раны' }];
    let sum = 0; for (let i = 0; i < 120; i++) { h.hp = h.maxHp; B.step(st); for (const x of st.events) if (x.t === 'dmg' && x.dot) sum += x.amt; } return sum / mean; };
  for (const [r, want] of [[1, .2], [3, .6]]) { const got = total(r); assert.ok(got > want * .85 && got < want * 1.15, r + ': ' + got); }
});
ok('Amplify Curse: Curse of Exhaustion slows by 20% more and takes the charge', () => {
  const st = B.createBattle({ encounter: '__tp', level: 60, main: 'warlock', seed: 7, party: [{ cls: 'warlock', spec: 'aff', level: 60, main: true, talents: deep('warlock', 'aff', 'amplify', 1) }] }), h = st.heroes[0], e = st.enemies[0]; e.hp = e.maxHp = 1e9; h.spellMiss = 0; h.skills = ['exhaustion', 'amplify'];
  const slow = on => { for (let i = 0; i < 40; i++) { e.effects = []; e.aggro = h.id; e.threat[h.id] = 1e9; e.near = null; e.approach = 3; h.cd = {}; h.mana = h.maxMana; h.amplNow = on; h.casting = h.chan = null; B.step(st); const f = e.effects.find(x => x.kind === 'slow'); if (f) return [f.slowPct, h.amplNow]; } };
  const a = slow(false), b = slow(true); assert.ok(a && b, 'the curse is cast'); assert.equal(b[0] - a[0], 20); assert.equal(b[1], false);
});
ok('Stealth at the start: an equal enemy notices 15% of rogues, cats and elves in Shadowmeld; the talent takes it to nobody; the noticed one is struck at once', () => {
  const N = 600, seen = (cls, spec, tal, more, pal) => { let n = 0, hurt = 0; for (let s = 1; s <= N; s++) {
    const party = [Object.assign({ cls, spec, level: 60, main: true, talents: tal }, more)]; if (pal) party.push({ cls: 'warrior', spec: 'prot', level: 60 });
    const st = B.createBattle({ encounter: pal ? '__tq' : '__tp', level: 60, main: cls, seed: s, party }), h = st.heroes[0]; if (!st.spotted) { assert.ok(fx(h, 'hidden'), cls + ' starts hidden'); continue; }
    n++; assert.ok(!fx(h, 'hidden')); assert.equal(st.enemies[0].aggro, h.id, 'the enemy goes for the hero'); B.step(st); assert.ok(st.events.some(x => x.t === 'eskill' && x.id === 'spotted')); if (st.events.some(x => x.t === 'dmg' && x.tgt === h.id)) hurt++; } return [n, hurt]; };
  for (const [cls, spec, id, more] of [['rogue', 'combat', null, {}], ['rogue', 'subt', 'deception', {}], ['druid', 'cat', 'feralinstinct', {}]]) {
    const [n, hurt] = seen(cls, spec, {}, more); assert.ok(n > N * .1 && n < N * .2, cls + ' ' + n); assert.equal(hurt, n, 'struck each time');
    if (id) assert.equal(seen(cls, spec, deep(cls, spec, id, 5), more)[0], 0, id);
  }
  const [m, hurt] = seen('mage', 'frost', {}, { race: 'nelf' }, true); assert.ok(m > N * .1 && m < N * .2, 'elf ' + m); assert.equal(hurt, 0, 'the elf stands far');
});
ok('What stays an adaptation says what it is in Classic', () => {
  let n = 0; for (const [cls, spec] of Object.keys(B.CLASSES).flatMap(c => Object.keys(B.CLASSES[c].specs).map(s => [c, s]))) { const R = B.specTalents.rules(cls, spec); if (R) for (const x of R.TREE) if (x.classic) { n++; assert.ok(!/[.]$/.test(x.classic), x.id); } }
  assert.ok(n >= 8, String(n));
});
console.log('Talent parts passed.');
