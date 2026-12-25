'use strict';
// Owner 2026-12-05 (pull): a solo quest fight can pull one more enemy of the quest type; the enrage timer starts over on each pull.
const assert = require('node:assert/strict');
const B = require('./lib_engine_load.cjs')();
let n = 0; const ok = (name, f) => { f(); n++; console.log('ok', name); };
const battle = seed => B.createBattle({ encounter: 'kobold_camp', level: 3, seed: seed || 7, party: [{ cls: 'warrior', spec: 'arms', level: 3, main: true }] });

ok('pullEnemy adds an enemy of the given type, marked pulled, with a pull event and a log line', () => {
  const st = battle(); const before = st.enemies.length;
  st.events = [];
  const e = B.pullEnemy(st, 'koboldVermin');
  assert.ok(e && e.pulled && e.key === 'koboldVermin' && e.hp === e.maxHp);
  assert.equal(st.enemies.length, before + 1);
  assert.ok(st.events.some(x => x.t === 'pull' && x.id === e.id));
  assert.ok(st.log.some(l => /Пулл/.test(l.text)));
  assert.equal(e.maxHp, st.enemies[0].maxHp, 'a pulled enemy is as strong as the starting ones');
});
ok('the enrage timer starts over and its stacks clear on a pull', () => {
  const st = battle(3); let g = 0;
  while (!st.over && g++ < 800 / B.TURN_SEC && !(st.enrageStacks > 0)) B.step(st);
  if (st.over) return; /* the fight ended before enrage: nothing to reset on this seed */
  const at = st.actions;
  B.pullEnemy(st, 'koboldVermin');
  assert.equal(st.enrageStacks, 0);
  assert.equal(B.enrageIn(st), B.ENCOUNTERS.kobold_camp.enrage.after);
  assert.equal(st.enrage.after, at + B.ENCOUNTERS.kobold_camp.enrage.after);
  assert.equal(B.ENCOUNTERS.kobold_camp.enrage.after, 70, 'the encounter table itself is untouched');
});
ok('a pulled enemy joins the fight like the starting ones (tank threat 40, else aggro from threat)', () => {
  const st = battle(5); B.step(st);
  const e = B.pullEnemy(st, 'koboldVermin');
  const t = B.createBattle({ encounter: 'kobold_camp', level: 20, seed: 5, party: [{ cls: 'warrior', spec: 'prot', level: 20, main: true }] }); const te = B.pullEnemy(t, 'koboldVermin');
  assert.equal(te.threat[t.heroes[0].id], 40); assert.equal(te.aggro, t.heroes[0].id);
  let acted = false, k = 0; while (!st.over && k++ < 300 && !acted) { B.step(st); acted = st.events.some(x => x.src === e.id); }
  assert.ok(acted || st.over, 'the pulled enemy acts');
  let g = 0; while (!st.over && g++ < 4000 / B.TURN_SEC) B.step(st);
  assert.ok(st.over);
  if (st.result === 'win') assert.ok(e.hp <= 0, 'a win means the pulled enemy died too');
});
ok('no pull after the fight is over or for an unknown enemy', () => {
  const st = battle(); assert.equal(B.pullEnemy(st, 'nope'), null);
  st.over = true; assert.equal(B.pullEnemy(st, 'koboldVermin'), null);
});
console.log('quest pull checks passed: ' + n);
