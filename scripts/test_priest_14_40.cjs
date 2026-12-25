'use strict';
// Priest trainer additions (owner 2026-12-10, Classic 1.12): Cure Disease 14, Dispel Magic 18, Shackle Undead 20, Abolish Disease 32, Greater Heal 40.
// Enemies have no diseases or magic debuffs yet: dispels are checked on synthetic debuffs (class-rules id PRIDISPEL, like the paladin's PAL1).
const assert = require('node:assert/strict');
const B = require('./lib_engine_load.cjs')();
const { green } = require('./lib_green_outfit.cjs');
let n = 0; const ok = (name, f) => { B.setTestCap(60); try { f(); } finally { B.setTestCap(0); } n++; console.log('ok', name); };
const enc = (level, enemies) => { B.ENCOUNTERS.__p40 = { name: 'p40', place: 'p40', type: 'solo', size: 1, level, enemies }; return '__p40'; };
const battle = (party, level, enemies, seed) => B.createBattle({ encounter: enc(level, enemies), level, main: party[0].cls, seed: seed || 17, party: green(party) });
const skillsOf = (st, id, max) => { const out = []; let g = 0; while (!st.over && g++ < (max || 400)) for (const x of B.step(st)) if (x.t === 'skill' && x.src === id) out.push(x.skill); return out; };
const NEW = { curedisease: 14, dispelmagic: 18, shackle: 20, abolishdisease: 32, greatheal: 40 };

ok('trainer levels as Classic, all three specs', () => {
  for (const spec of ['holy', 'disc', 'shadow']) for (const [id, lv] of Object.entries(NEW)) {
    assert.equal(B.ABILITY_UNLOCKS['priest:' + spec][id], lv, spec + ' ' + id);
    assert.ok(!battle([{ cls: 'priest', spec, level: lv - 1 }], lv - 1, ['looter']).heroes[0].skills.includes(id), spec + ' ' + id + ' before');
    assert.ok(battle([{ cls: 'priest', spec, level: lv }], lv, ['looter']).heroes[0].skills.includes(id), spec + ' ' + id + ' at');
  }
});
const party = (lv, spec) => [{ cls: 'warrior', spec: 'prot', level: lv }, { cls: 'priest', spec: spec || 'holy', level: lv }];
ok('Cure Disease removes an enemy disease from an ally; Abolish Disease (32) also blocks new diseases for 3 turns', () => {
  const st = battle(party(20), 20, ['looter'], 3), w = st.heroes[0], p = st.heroes[1];
  st.enemies[0].maxHp = st.enemies[0].hp = 1e6;
  w.effects.push({ kind: 'dot', disease: true, mult: 0.01, turns: 99, src: st.enemies[0].id, name: 'Чума' });
  assert.ok(skillsOf(st, p.id, 30).includes('curedisease')); assert.ok(!w.effects.some(f => f.disease));
  const s2 = battle(party(32), 32, ['looter'], 3), w2 = s2.heroes[0], p2 = s2.heroes[1]; s2.enemies[0].maxHp = s2.enemies[0].hp = 1e6;
  w2.effects.push({ kind: 'dot', disease: true, mult: 0.01, turns: 99, src: s2.enemies[0].id, name: 'Чума' });
  let g = 0, used = false; while (!used && g++ < 120 / B.TURN_SEC) for (const x of B.step(s2)) if (x.t === 'skill' && x.src === p2.id && x.skill === 'abolishdisease') used = true;
  assert.ok(used && !w2.effects.some(f => f.disease)); assert.ok(w2.effects.some(f => f.kind === 'abolish'));
  B.addEffect(w2, { kind: 'dot', disease: true, mult: 0.01, turns: 9, src: s2.enemies[0].id, name: 'Чума-2' });
  assert.ok(!w2.effects.some(f => f.disease), 'a new disease does not stick under Abolish Disease');
});
ok('Dispel Magic (18) removes an enemy magic debuff; own effects are never dispelled', () => {
  const st = battle(party(18), 18, ['looter'], 5), w = st.heroes[0], p = st.heroes[1]; st.enemies[0].maxHp = st.enemies[0].hp = 1e6;
  w.effects.push({ kind: 'weak', magic: true, amt: 0.1, turns: 99, src: st.enemies[0].id, name: 'Проклятие' }, { kind: 'buffx', magic: true, turns: 99, src: p.id, name: 'Своё' });
  assert.ok(skillsOf(st, p.id, 30).includes('dispelmagic'));
  assert.ok(!w.effects.some(f => f.name === 'Проклятие')); assert.ok(w.effects.some(f => f.name === 'Своё'));
  const s17 = battle(party(17), 17, ['looter'], 5); s17.enemies[0].maxHp = s17.enemies[0].hp = 1e6;
  s17.heroes[0].effects.push({ kind: 'weak', magic: true, amt: 0.1, turns: 99, src: s17.enemies[0].id, name: 'Проклятие' });
  assert.ok(!skillsOf(s17, s17.heroes[1].id, 30).includes('dispelmagic'));
});
ok('Shackle Undead (20): a second undead (not a boss, not the focus) skips turns; damage breaks it; the tank holds Thunder Clap meanwhile', () => {
  let cast = 0, skips = 0, beast = 0;
  for (let s = 1; s <= 8; s++) {
    /* Э7 mage 1.12: a Fire mage opens with Flamestrike, whose burn on every enemy breaks a later shackle at once (damage breaks it) — the
       CC-on-a-burning-target question goes to the mage part 2 with Polymorph (PLAN «Висящие хвосты»); the shackle itself is checked with a Frost mage. */
    const st = battle([{ cls: 'mage', spec: 'frost', level: 30 }, { cls: 'warrior', spec: 'prot', level: 30 }, { cls: 'priest', spec: 'holy', level: 30 }], 30, ['skeletalHorror', 'skeletalHorror', 'skeletalHorror'], s), p = st.heroes[2];
    st.enemies.forEach(e => { e.maxHp = e.hp = e.hp * 2; });
    let g = 0; while (!st.over && g++ < 4000) { const held = new Set(st.enemies.filter(e => e.effects.some(f => f.shackle)).map(e => e.id)); for (const x of B.step(st)) { if (x.t === 'skill' && x.src === p.id && x.skill === 'shackle') cast++; if (x.t === 'eskill' && x.id === 'stun' && held.has(x.src)) skips++; if (x.t === 'skill' && x.skill === 'thunder' && held.size && st.enemies.some(e => held.has(e.id) && e.hp > 0 && e.effects.some(f => f.shackle))) assert.fail('Thunder Clap with a shackled enemy'); } }
    const s2 = battle([{ cls: 'mage', spec: 'fire', level: 30 }, { cls: 'warrior', spec: 'prot', level: 30 }, { cls: 'priest', spec: 'holy', level: 30 }], 30, ['starvingDireWolf', 'starvingDireWolf', 'starvingDireWolf'], s);
    beast += skillsOf(s2, s2.heroes[2].id).filter(x => x === 'shackle').length;
  }
  assert.ok(cast >= 8, 'cast ' + cast); assert.ok(skips >= cast, 'skipped turns ' + skips); assert.equal(beast, 0, 'never on beasts');
  const st = battle(party(30), 30, ['skeletalHorror', 'skeletalHorror'], 2), e = st.enemies[1];
  B.addEffect(e, { kind: 'stun', brk: true, shackle: true, turns: 3, src: st.heroes[1].id, name: 'Сковывание нежити' });
  B.creatureSchools.damage(st, st.heroes[0], e, 0.1, { weapon: true });
  assert.ok(!e.effects.some(f => f.shackle), 'damage breaks the shackle');
});
/* Owner 2026-12-13 («как в WoW»): the priest casts the cheapest heal that covers the wound, so small top-ups (Lesser Heal) are the most
   frequent; Greater Heal takes the big wounds, urgent or not. */
ok('Greater Heal (40): under heavy hits it takes the big wounds — more often than Flash Heal; not before 40', () => {
  const count = (lv) => { const c = {}; for (let s = 1; s <= 6; s++) { const st = battle(party(lv), lv, ['starvingDireWolf', 'starvingDireWolf', 'starvingDireWolf'], s), p = st.heroes[1];
    st.enemies.forEach(e => { e.maxHp = e.hp = e.maxHp * 6; e.atk *= 5; /* the wolves act by Classic since Duskwood went Classic (2026-12-22): a white swing every attack time, no old burst skills — three wolves ×5 make the heavy, spread hits (×3 until the short turns of 2026-12-25: the priest now answers a wound every 2 s, not every 6 s, and it stays smaller); ×5 two wolves gave Flash Heal the edge (urgent wounds) */ }); let g = 0; while (!st.over && g++ < 600 / B.TURN_SEC) for (const x of B.step(st)) if (x.src === p.id && x.t === 'skill') c[x.skill] = (c[x.skill] || 0) + 1; } return c; };
  const a = count(40), b = count(39);
  assert.ok((a.greatheal || 0) >= 5 && a.greatheal > (a.flashheal || 0), JSON.stringify(a)); assert.equal(b.greatheal || 0, 0);
});
ok('while a Shackle holds, no hero hits an area (Classic): mage, paladin, druid, hunter', () => {
  for (const [cls, spec, skills] of [['mage', 'arcane', ['arcexplosion', 'blizzard', 'flamestrike']], ['mage', 'frost', ['cone', 'frostnova', 'blizzard']], ['mage', 'fire', ['blastwave', 'flamestrike', 'blizzard']], ['paladin', 'prot', ['pconsecrate']], ['druid', 'balance', ['hurricane']], ['hunter', 'mm', ['multishot']]]) {
    let aoe = 0;
    for (let s = 1; s <= 4; s++) {
      const st = battle([{ cls, spec, level: 30 }, { cls: 'warrior', spec: 'prot', level: 30 }], 30, ['skeletalHorror', 'skeletalHorror', 'skeletalHorror'], s), h = st.heroes[0];
      st.enemies.forEach(e => { e.maxHp = e.hp = 1e6; }); const e = st.enemies[2];
      let g = 0; while (!st.over && g++ < 240 / B.TURN_SEC) { e.hp = e.maxHp; if (!e.effects.some(f => f.brk)) e.effects.push({ kind: 'stun', brk: true, shackle: true, turns: 99, src: 'hX', name: 'Сковывание нежити' }); for (const x of B.step(st)) if (x.t === 'skill' && x.src === h.id && skills.includes(x.skill)) aoe++; }
    }
    assert.equal(aoe, 0, cls + ' ' + spec);
  }
});
ok('owner 2026-12-10: control only with 2-3 enemies; with 4+ no Shackle or Mind Control while four are up — the party hits the area', () => {
  let cc = 0, aoe = 0;
  for (let s = 1; s <= 6; s++) {
    for (const mob of ['skeletalHorror', 'looter']) {
      const st = battle([{ cls: 'mage', spec: 'arcane', level: 30 }, { cls: 'warrior', spec: 'prot', level: 30 }, { cls: 'priest', spec: 'holy', level: 30 }], 30, [mob, mob, mob, mob], s);
      st.enemies.forEach(e => { e.maxHp = e.hp = e.hp * 2; }); let g = 0;
      while (!st.over && g++ < 4000) { const up = st.enemies.filter(e => e.hp > 0).length; let now = up; for (const x of B.step(st)) { if (x.t === 'death' && st.enemies.some(e => e.id === x.id)) now--; /* a kill earlier in the same turn leaves three up */ if (now >= 4 && x.t === 'skill' && (x.skill === 'shackle' || x.skill === 'mindcontrol')) cc++; if (now >= 4 && x.t === 'skill' && ['arcexplosion', 'blizzard', 'flamestrike'].includes(x.skill)) aoe++; /* Э7 mage 1.12: Arcane Explosion only with enemies in melee with the mage; Blizzard on 3+ */ } }
    }
  }
  assert.equal(cc, 0); assert.ok(aoe >= 6, 'area ' + aoe);
});
console.log('priest 14-40 passed:', n);
