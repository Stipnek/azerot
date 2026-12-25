'use strict';
// Owner 2026-12-23 («первый вариант тоже нужен раз он был в классик»): a parry speeds up the next swing of the one who parried —
// Classic 1.12, VMaNGOS Unit::DealMeleeDamage (VICTIMSTATE_PARRY). White swings of a turn are one sum, so the won seconds go into the next one.
const assert = require('node:assert/strict');
const B = require('./lib_engine_load.cjs')();
const { green } = require('./lib_green_outfit.cjs');
let n = 0; const ok = (name, f) => { f(); n++; console.log('ok', name); };
const core = require('node:fs').readFileSync(require('node:path').join(__dirname, '../src/scripts/script-05/120-battle-core.js'), 'utf8');
const src = core.slice(core.indexOf('  const PARRY_HASTE ='), core.indexOf("  /* A hero's physical blow on Classic numbers"));
const make = sec => new Function('battleSec', 'swingSlowOf', 'rogueHaste', src + '\nreturn parryHaste;')(() => sec, () => 1, () => 1);
const hero = (main, off, more) => ({ classic: Object.assign({ main: { speed: main }, off: off ? { speed: off } : null }, more) });
const gain = (sec, h) => { make(sec)({}, h); return h.parryGain; };
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, a + ' ' + b);

ok('more than 60% of the swing left: minus 40% of the swing time', () => near(gain(0.5, hero(2, 0)).main, 0.8));
ok('20–60% left: 20% stays', () => near(gain(1, hero(2, 0)).main, 0.6));
ok('less than 20% left: nothing changes', () => near(gain(1.8, hero(2, 0)).main, 0));
ok('two weapons: the hand that swings sooner', () => { const g = gain(1.5, hero(3, 2)); near(g.off, 0.1); near(g.main, 0); });
ok('two parries of one swing do not hasten it twice', () => { const h = hero(2, 0); gain(0.5, h); near(gain(0.5, h).main, 0.8 + 0.3); });
ok('a shooting hunter, a druid in form and a hero without a weapon get nothing', () => {
  for (const h of [hero(2, 0, { shoots: true }), hero(2, 0, { form: 'bear' }), hero(2, 0, { main: null }), {}]) assert.equal(gain(0.5, h), undefined);
});
ok('in a fight the won seconds are spent by the next white swings and make them stronger', () => {
  const run = give => {
    let dmg = 0;
    for (let seed = 1; seed <= 40; seed++) {
      const st = B.createBattle({ encounter: 'kobold_camp', level: 20, seed, main: 'warrior', party: green([{ cls: 'warrior', spec: 'prot', level: 20, race: 'human', main: true }]) }), h = st.heroes[0];
      st.enemies.forEach(e => { e.maxHp = e.hp = 1e7; }); h.maxHp = h.hp = 1e7; h.parryBase = 0;
      for (let g = 0, turns = 0; turns < 18 && g < 600; g++) {
        if (give) h.parryGain = { main: B.autoSwingSec(h) / 2, off: 0, all: { main: 0, off: 0 } };
        const ev = B.step(st), auto = ev.some(x => x.t === 'auto' && x.src === h.id);
        if (auto) { turns++; if (give) assert.equal(h.parryGain.main, 0, 'spent'); }
        ev.forEach(x => { if (x.t === 'dmg' && x.src === h.id && x.auto) dmg += x.amt; });
      }
    }
    return dmg;
  };
  const k = run(true) / run(false);
  assert.ok(k > 1.35 && k < 1.65, 'half a swing more for each swing: +50%, got ' + k);
});
console.log(n + ' tests passed');
