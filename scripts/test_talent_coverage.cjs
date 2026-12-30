'use strict';
// Owner 2026-12-30: every Classic talent works; one stays closed only while its ability is missing from the game or waits for the owner's
// adaptation, and the player reads why. Numbers: Wowhead Classic tooltips. Range talents lengthen the enemy's run (APPROACH, 160).
const assert = require('node:assert/strict');
const B = require('./lib_engine_load.cjs')();
let n = 0; const ok = (name, f) => { f(); n++; console.log('ok', name); };
const near = (a, b, m) => assert.ok(Math.abs(a - b) < 1e-6, (m || '') + ' ' + a + ' != ' + b);
B.ENCOUNTERS.__tc = { name: 'tc', place: 'tc', type: 'solo', size: 1, level: 30, enemies: ['riverpawRunt'] };
const battle = (party, seed, enemies) => { B.ENCOUNTERS.__tc.level = party[0].level; B.ENCOUNTERS.__tc.enemies = enemies || ['riverpawRunt']; return B.createBattle({ encounter: '__tc', level: party[0].level, main: party[0].cls, seed: seed || 7, party }); };
const bow = { ranged: { dmg: [6, 12], speed: 2.8, weaponType: 'bow', twoHand: false } };
const hero = (cls, spec, level, talents, extra) => Object.assign({ cls, spec, level, main: true, talents }, extra || {});

/* Waiting for the owner's adaptation: none left since 2026-12-30; never grow it silently. */
const CLOSED = {};
ok('only the listed talents are closed, each with a reason; every other has a text', () => {
  for (const cls in B.CLASSES) for (const spec in B.CLASSES[cls].specs) {
    const R = B.specTalents.rules(cls, spec); if (!R) continue;
    assert.deepEqual([...R.TREE.filter(x => x.unavailable).map(x => x.id)], CLOSED[cls + ':' + spec] || [], cls + ':' + spec);
    for (const x of R.TREE) assert.ok(x.unavailable ? x.note : x.text, cls + ':' + spec + ':' + x.id);
  }
});

ok('range talents: the enemy runs farther to the caster', () => {
  const run = p => { const st = battle([p]); for (let i = 0; i < 60 && !st.enemies[0].run; i++) B.step(st); return st.enemies[0].run; };
  for (const [cls, spec, full, extra] of [
    ['mage', 'fire', { impfireball: 5, flamethrowing: 2 }, 6], ['mage', 'frost', { impfrostbolt: 5, elemprecision: 3, frostbite: 3, impfrostnova: 2, permafrost: 2, arcticreach: 2 }, 6],
    ['warlock', 'aff', { impcorruption: 5, impdrainlife: 5, impagony: 3, amplify: 1, felconc: 1, grimreach: 2 }, 6], ['warlock', 'destro', { impshadowbolt: 5, bane: 5, shadowburn: 1, devastation: 5, destreach: 2 }, 6],
    ['hunter', 'mm', { efficiency: 5, lethalshots: 5, hawkeye: 3 }, 6]]) {
    const x = cls === 'hunter' ? { weapons: bow, race: 'dwarf' } : cls === 'warlock' ? { pet: 'imp' } : {};
    const st = battle([hero(cls, spec, 40, full, x)]); near(st.heroes[0].reach, extra / 30, cls + ':' + spec + ' reach');
    if (cls === 'hunter') continue; /* the pet holds the enemy at the start */
    near(run(hero(cls, spec, 40, full, x)) - run(hero(cls, spec, 40, {}, x)), extra / 8, cls + ':' + spec + ' seconds of running');
  }
});

ok('Iron Will, Unbreakable Will, Unyielding Faith: the enemy\'s control fails with the Classic chance; other mechanics do not', () => {
  const S = B.enemySkills.DATA.spells;
  const share = (p, id) => { let hit = 0; const N = 1500; const st = battle([p], 11, ['riverpawRunt']), h = st.heroes[0], e = st.enemies[0];
    for (let i = 0; i < N; i++) { h.effects = h.effects.filter(f => f.kind !== 'stun' && f.kind !== 'fsilence'); h.dr = {}; h.hp = h.maxHp; h.missProbe = 0; B.enemySkills.apply(st, e, Object.assign({}, S[id], { effects: S[id].effects.filter(x => ['stun', 'fear', 'silence'].includes(x.type)) }), h, id); if (h.effects.some(f => f.kind === 'stun' || f.kind === 'fsilence')) hit++; }
    return hit / N; };
  const cases = [['warrior', 'prot', { shieldspec: 5, ironwill: 5 }, 8646, 0.85], ['priest', 'disc', { unbreakable: 5 }, 8646, 0.85], ['priest', 'disc', { unbreakable: 5 }, 7399, 0.85],
    ['priest', 'disc', { unbreakable: 5 }, 6726, 0.85], ['paladin', 'holy', { divintellect: 5, spiritualfocus: 5, unyieldingfaith: 2 }, 7399, 0.90], ['warrior', 'prot', { shieldspec: 5, ironwill: 5 }, 7399, 1], ['priest', 'disc', { unbreakable: 5 }, 700, 1]];
  for (const [cls, spec, T, id, k] of cases) { const a = share(hero(cls, spec, 30, T), id), b = share(hero(cls, spec, 30, {}), id); assert.ok(Math.abs(a / b - k) < 0.035, cls + ' ' + id + ': ' + a + ' / ' + b); }
});

ok('Furor and Improved Enrage: a healer who turns bear gets 10 rage, Enrage adds 10 at once', () => {
  const T = { furor: 5, impenrage: 2 };
  const go = talents => { const st = battle([hero('druid', 'resto', 30, talents, { prep: { backup: 'tank' } }), { cls: 'warrior', spec: 'prot', level: 30 }]), h = st.heroes[0]; st.heroes[1].hp = 0; h.inTurn = false; assert.ok(B.druidBackup(st, h), 'turned bear'); return h.rage; };
  near(go(T), 10, 'Furor 5/5'); near(go({}), 0, 'without it');
  const enrage = talents => { const st = battle([hero('druid', 'resto', 30, talents, { prep: { backup: 'tank' } }), { cls: 'warrior', spec: 'prot', level: 30 }]), h = st.heroes[0]; st.heroes[1].hp = 0; B.druidBackup(st, h);
    for (let i = 0; i < 40; i++) { B.step(st); if (h.effects.some(f => f.kind === 'ragegen')) return h.rage; } return NaN; };
  const more = enrage(T) - enrage({ furor: 5, impmotw: 5 }); assert.ok(Math.abs(more - 10) < 0.5, 'Improved Enrage 2/2: ' + more); /* the blow of the same turn differs a little with the attributes of Mark of the Wild */
});

ok('Improved Kick: 2 s of silence after the lock', () => {
  const secs = T => { for (let s = 1; s < 40; s++) { const st = battle([hero('rogue', 'combat', 40, T)], s, ['murlocOracle']); for (let i = 0; i < 80; i++) { B.step(st); const f = st.enemies[0].effects.find(x => x.kind === 'silence'); if (f) return f.sec; } } return 0; };
  const a = secs({ impgouge: 3, impsinister: 2, precision: 5, deflection: 5, impkick: 2 }), b = secs({}); assert.ok(b > 0 && a - b > 1.5, a + ' vs ' + b);
});

ok('Aftermath: Destruction spells sometimes halve the run for 5 s', () => {
  let seen = null;
  for (let s = 1; s < 60 && !seen; s++) { const st = battle([hero('warlock', 'destro', 30, { impshadowbolt: 5, aftermath: 5 }, { pet: 'imp' })], s); for (let i = 0; i < 60 && !seen; i++) { B.step(st); seen = st.enemies[0].effects.find(x => x.name === 'Последствия'); } }
  assert.ok(seen && seen.slowPct === 50 && seen.move && seen.amt === 0);
});

/* The ten talents adapted by the owner on 2026-12-30 («Адаптации Classic»). */
const lone = (p, seed, enemies) => battle([p], seed, enemies);
ok('Improved Mana Burn: 5% a rank, the mana of the rank, half of it as damage; nobody without mana', () => {
  const T = { unbreakable: 5, wanddiscipline: 0 }; delete T.wanddiscipline;
  const burn = (rank, enemies) => { let n = 0, hits = 0; for (let s = 1; s <= 30; s++) { const st = lone(hero('priest', 'disc', 40, {}), s, enemies), h = st.heroes[0], e = st.enemies[0]; h.wt = Object.assign({}, h.wt, { impmanaburn: rank }); e.maxHp = e.hp = 1e7; if (e.maxMana) e.mana = e.maxMana = 1e6; h.maxHp = h.hp = 1e7;
    for (let i = 0; i < 200; i++) { h.mana = h.maxMana; const m = e.mana; const ev = B.step(st) || []; const list = st.events.concat(Array.isArray(ev) ? ev : []); st.events.length = 0;
      const x = [...new Set(list)].filter(v => v.t === 'dmg' && v.src === h.id && !v.dot && v.amt > 0); hits += x.filter(v => v.fx !== 'Сожжение маны' && !v.auto).length; const b = x.filter(v => v.fx === 'Сожжение маны'); n += b.length;
      if (b.length && m - e.mana > 300) assert.ok(m - e.mana >= 440 && m - e.mana <= 480 * b.length, 'mana of rank 3: ' + (m - e.mana)); } } return { n, hits }; };
  const caster = burn(2, ['murlocOracle']), none = burn(2, ['riverpawRunt']); assert.equal(burn(0, ['murlocOracle']).n, 0);
  assert.ok(caster.hits > 200 && Math.abs(caster.n / caster.hits - 0.10) < 0.05, caster.n + ' of ' + caster.hits); assert.equal(none.n, 0, 'no mana, no burn');
});
ok('Master of Deception: an equal enemy notices 15% of the rogues, 5/5 — nobody', () => {
  const seen = T => { let n = 0; for (let s = 1; s <= 600; s++) if (!lone(hero('rogue', 'subt', 30, T), s).heroes[0].effects.some(f => f.kind === 'hidden')) n++; return n / 600; };
  assert.ok(Math.abs(seen({}) - 0.15) < 0.05, 'without: ' + seen({})); assert.ok(Math.abs(seen({ deception: 3 }) - 0.06) < 0.035); assert.equal(seen({ deception: 5 }), 0);
});
ok('Sprint: the rogue catches a fleeing enemy once a fight; Improved Sprint breaks roots 50/100%', () => {
  const st = lone(hero('rogue', 'combat', 30, {})), h = st.heroes[0], e = st.enemies[0]; h.effects = []; e.maxHp = e.hp = 1e7; h.maxHp = h.hp = 1e7; e.foe.flee = 'running'; e.foe.fledAt = 1e9; e.near = h.id;
  assert.ok(B.enemySkills.outOfReach(h, e, {}, 'phys')); let i = 0; while (!h.effects.some(f => f.kind === 'sprint') && i++ < 40) B.step(st);
  const f = h.effects.find(x => x.kind === 'sprint'); assert.ok(f && f.sec > 13 && f.sec <= 15, 'Sprint 15 s'); assert.ok(!B.enemySkills.outOfReach(h, e, {}, 'phys')); assert.ok(h.longUsed.sprint);
  const free = rank => { let n = 0; for (let s = 1; s <= 200; s++) { const b = lone(hero('rogue', 'combat', 30, {}), s), r = b.heroes[0], x = b.enemies[0]; x.maxHp = x.hp = 1e7; r.maxHp = r.hp = 1e7; r.effects = [{ kind: 'root', sec: 1e4, src: x.id, name: 'сеть' }]; r.wt = Object.assign({}, r.wt, { impsprint: rank });
    for (let k = 0; k < 8; k++) B.step(b); if (!r.effects.some(q => q.name === 'сеть')) n++; } return n / 200; };
  assert.equal(free(0), 0); assert.ok(Math.abs(free(1) - 0.5) < 0.12, 'rank 1: ' + free(1)); assert.equal(free(2), 1);
});
ok('hunter pet: Improved Eyes of the Beast +2.5% hit a rank, Bestial Swiftness — no delay on a new target', () => {
  const pet = T => { const st = battle([hero('hunter', 'bm', 40, T, { pet: 'wolf', weapons: bow })]); return st.pets[0]; };
  near(pet({ impmonkey: 0, endurance: 5, impeyes: 2 }).hitBonus, 0.05); assert.ok(!pet({}).hitBonus && !pet({}).dash); assert.ok(pet({ endurance: 5, thickhide: 3, impeyes: 2, bestialswift: 1 }).dash);
  const wait = dash => { const st = battle([hero('hunter', 'bm', 40, {}, { pet: 'wolf', weapons: bow })], 7, ['riverpawRunt', 'riverpawRunt']), p = st.pets[0]; p.dash = dash; p.swingIn = 1.9; p.foeId = 'e-old'; p.pw = 0; p.maxPw = 0; p.skills = []; const n = st.events.length; let k = 0; st.heroes[0].hp = st.heroes[0].maxHp = 1e7;
    const auto = () => st.events.some(v => v.t === 'auto' && v.src === p.id); st.events.length = 0; while (!auto() && k++ < 20) B.step(st); return k; };
  assert.ok(wait(true) < wait(false), wait(true) + ' < ' + wait(false));
});
ok('Scorpid Sting: a strong melee enemy hits weaker by 2 attack power a point; the talent takes health once', () => {
  const go = T => { const st = battle([hero('hunter', 'mm', 40, T, { weapons: bow, pet: 'wolf' })]), h = st.heroes[0], e = st.enemies[0]; e.boss = true; e.maxHp = e.hp = 1e6; h.maxHp = h.hp = 1e7; let i = 0; while (!e.effects.some(f => f.kind === 'scorpid') && i++ < 200) { h.mana = h.maxMana; B.step(st); } return { e, f: e.effects.find(f => f.kind === 'scorpid') }; };
  const a = go({}), b = go({ efficiency: 5, lethalshots: 5, hawkeye: 3, imparcane: 2, mortalshots: 5, impscorpid: 3 }); assert.equal(a.f.ap, 58, 'rank 2 (level 32): 29 strength'); assert.equal(a.e.maxHp, 1e6);
  assert.equal(1e6 - b.e.maxHp, 90, '30% of 29 — 9 stamina, 90 health');
});
ok('Feign Death: an enemy sees through it with the Classic spell miss, 2/4% less with the talent', () => {
  const share = rank => { let n = 0, all = 0; for (let s = 1; s <= 1500; s++) { const st = battle([hero('hunter', 'surv', 30, {}, { weapons: bow, pet: 'wolf' })], s), h = st.heroes[0], e = st.enemies[0]; h.wt = Object.assign({}, h.wt, { impfeign: rank }); e.maxHp = e.hp = 1e6; h.maxHp = 1e5; h.hp = 3e4; e.threat[h.id] = 1e6; e.aggro = h.id; let i = 0;
    while (i++ < 6 && !(h.cd.feign > 0)) B.step(st); if (!(h.cd.feign > 0)) continue; all++; if (e.threat[h.id] > 5e5) n++; } return { p: n / all, all }; };
  const a = share(0), b = share(2); assert.ok(a.all > 1000, 'feigned ' + a.all); assert.ok(a.p > 0.02 && a.p < 0.07, 'without ' + a.p); assert.ok(b.p < a.p - 0.015, 'with ' + b.p);
});
ok('Improved Subjugate Demon: the demon attacks and casts 2% faster a rank', () => {
  const act = (pet, haste, t) => { const st = lone(hero('warlock', 'demo', 40, {}, { pet })), p = st.pets[0], e = st.enemies[0]; e.maxHp = e.hp = 1e8; p.hp = p.maxHp = 1e8; st.heroes[0].hp = st.heroes[0].maxHp = 1e8; p.haste = haste; let n = 0; st.events.length = 0; for (let i = 0; i < 1500; i++) { p.pw = p.maxPw; B.step(st); n += st.events.filter(v => v.src === p.id && v.t === t && (t === 'auto' || v.skill === 'pfireball')).length; st.events.length = 0; } return n; };
  const a = act('voidwalker', 0.10, 'auto') / act('voidwalker', 0, 'auto'), b = act('imp', 0.10, 'skill') / act('imp', 0, 'skill'); assert.ok(Math.abs(a - 1.1) < 0.02, 'swings ' + a); assert.ok(Math.abs(b - 1.1) < 0.03, 'casts ' + b);
});
ok('Firestone and Spellstone: one in hand — against casters and for Affliction the Spellstone; the ranks and the talents of Classic', () => {
  const lock = (spec, level, T, enemies, w) => { const st = lone(hero('warlock', spec, level, {}, { pet: 'imp' }), 7, enemies); return st; };
  const kinds = st => st.heroes[0].effects.filter(f => f.kind === 'stone').map(f => f.name);
  assert.deepEqual([...kinds(lock('destro', 27))], []); assert.deepEqual([...kinds(lock('destro', 40))], ['Создание камня огня']); assert.deepEqual([...kinds(lock('aff', 40))], ['Создание камня чар']); assert.deepEqual([...kinds(lock('destro', 40, {}, ['murlocOracle']))], ['Создание камня чар']);
  const st = lock('destro', 40), h = st.heroes[0], bare = B.createBattle; const book = h.spellBook; assert.ok(book.searing.d.ref > 0);
  const plain = lock('aff', 40).heroes[0].spellBook; near((book.searing.d.ref - plain.searing.d.ref) / (14 * 1.5 / 3.5), (book.searing.d.ref - plain.searing.d.ref) / 6); assert.ok(Math.abs(book.searing.d.ref - plain.searing.d.ref - 6) < 0.7, 'Searing Pain +14 at 42.9%: ' + (book.searing.d.ref - plain.searing.d.ref)); near(book.shadowbolt.d.ref, plain.shadowbolt.d.ref, 'shadow is the same');
  const s2 = lock('aff', 40), u = s2.heroes[0], e = s2.enemies[0]; assert.equal(u.spellstone, 400);
  u.effects.push({ kind: 'dot', magic: true, src: e.id, name: 'чары', sec: 60, dur: 60, mult: 0 }); let i = 0; while (u.spellstone && i++ < 20) B.step(s2); const sh = u.effects.find(f => f.kind === 'shield' && f.school === 'magic'); assert.ok(sh && !u.effects.some(f => f.name === 'чары'), 'magic removed, shield up'); near(sh.amt, 400);
});
console.log('Talent coverage tests passed: ' + n);
