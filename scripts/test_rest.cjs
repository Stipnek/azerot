'use strict';
// Rested experience (PLAN 1.4): src/core/rest.js in the built engine. Classic: 5% of a level in 8 hours in a tavern or a city, a quarter of it elsewhere with the game closed,
// at most a level and a half, only the experience of kills is doubled, all of it leaves the pool. Sources: docs/evidence/tavern-rest-2026-12-26/README.md.
const assert = require('node:assert/strict'), fs = require('node:fs');
const B = require('./lib_engine_load.cjs')(), R = B.rest, H = 3600000, T = 1.7e12;
let n = 0; const ok = (name, fn) => { fn(); n++; console.log('ok ' + name); };
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, a + ' is not ' + b);
ok('a tavern gives 5% of the level in 8 hours, another place a quarter of it', () => {
  near(R.pass({ at: T, xp: 0 }, T + 8 * H, true, 10000).xp, 500); near(R.pass({ at: T, xp: 0 }, T + 32 * H, false, 10000).xp, 500);
});
ok('many small steps in a tavern give the same as one long', () => {
  const r = { at: T, xp: 0 }; for (let i = 1; i <= 480; i++) R.pass(r, T + i * 60000, true, 10000); near(r.xp, 500); assert.equal(r.at, T + 8 * H);
});
ok('playing outside a tavern gives nothing', () => { const r = { at: T, xp: 40 }; for (let i = 1; i <= 480; i++) R.pass(r, T + i * 60000, false, 10000); assert.equal(r.xp, 40); });
ok('a level and a half at most: 240 hours; a pool above the cap is not cut', () => {
  assert.equal(R.pass({ at: T, xp: 0 }, T + 239 * H, true, 10000).xp < 15000, true); assert.equal(R.pass({ at: T, xp: 0 }, T + 5000 * H, true, 10000).xp, 15000);
  assert.equal(R.pass({ at: T, xp: 16000 }, T + H, true, 10000).xp, 16000);
});
ok('the clock: back gives and takes nothing, forward and back does not double', () => {
  const r = { at: T, xp: 100 }; R.pass(r, T - 50 * H, true, 10000); assert.deepEqual(r, { at: T - 50 * H, xp: 100 }); R.pass(r, T - 42 * H, true, 10000); near(r.xp, 600);
  const f = { at: T, xp: 0 }; R.pass(f, T + 1e6 * H, true, 10000); R.pass(f, T, true, 10000); assert.equal(f.xp, 15000); assert.equal(f.at, T);
});
ok('a kill: the bonus equals the experience, the pool loses both (98 + 98 = 196); the end of the pool gives what is left', () => {
  const r = { at: T, xp: 5000 }; assert.equal(R.spend(r, 98), 98); assert.equal(r.xp, 4804);
  const e = { at: T, xp: 101.5 }; assert.equal(R.spend(e, 98), 50); assert.ok(e.xp >= 0 && e.xp < 2); assert.equal(R.spend(e, 98), 0); assert.equal(R.spend({ at: T, xp: 500 }, 0), 0);
});
ok('the last level has no rest', () => assert.equal(R.pass({ at: T, xp: 700 }, T + 8 * H, true, 0).xp, 0));
ok('an old or a broken save starts from zero, now', () => {
  for (const bad of [undefined, null, 5, 'x', [], {}, { at: NaN, xp: Infinity }, { at: '1', xp: -3 }]) assert.deepEqual({ ...R.clean(bad, T) }, { at: T, xp: 0 }); assert.deepEqual({ ...R.clean({ at: T - 5, xp: 7.5, extra: 1 }, T) }, { at: T - 5, xp: 7.5 });
});
ok('only kills are doubled: goals of a quest, rooms, ambushes; not quests, not places', () => {
  assert.ok(B.killXp({ kills: [{ level: 5 }] }) && B.killXp({ room: true }), 'an ambush is a room (script-06/300)'); for (const D of Object.values(B.DUNGEONS)) for (const r of D.rooms) assert.ok(B.killXp(B.ENCOUNTERS[r]), r);
  const WORLD = JSON.parse(fs.readFileSync(__dirname + '/../src/generated/quest-data.json', 'utf8'));
  for (const k of Object.keys(WORLD.quests)) if (B.ENCOUNTERS[k]) assert.ok(!B.killXp(B.ENCOUNTERS[k]), k); assert.ok(!B.killXp({ explore: 5 }) && !B.killXp(null));
  const at = kind => Object.keys(WORLD.places).filter(k => WORLD.places[k].rest === kind).sort().join();
  assert.equal(at('inn'), 'ds_auberdine,dun_kharanos,dw_town,goldshire,hb_southshore,lakeshire,lm_thelsamar,sentinel,st_booty,td_dolanaar,tg_brill,wt_inn'); assert.equal(at('city'), 'dun_ironforge,ew_stockade,ew_stormwind,td_darnassus');
});
console.log(n + ' rest rules passed');
