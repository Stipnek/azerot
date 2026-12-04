'use strict';
/* Architecture stage 3 step 4: src/core/talents.js loaded directly (no source cutting). Classic rules of step 3b (owner 2026-12-03):
   first point at 10, one per level; a row opens after 5 points per row below; prerequisites need a full node; the engine's rules are
   rebuilt from the standalone core and must answer identically for every level. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const load = require('./lib_engine_load.cjs');
const factory = vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', 'src/core/talents.js'), 'utf8'));
const SKILLS = { strike: { name: 'Удар', icon: 'x', text: 't' } };
const core = factory(SKILLS, 60, { cap: 30 });
assert.deepEqual(Object.keys(core).sort(), ['TALENT_CFG', 'makeTalentRules', 'talentPoints', 'talentTierLevel', 'talentValidate']);
assert.ok(Object.isFrozen(core) && Object.isFrozen(core.TALENT_CFG));
assert.deepEqual([1, 9, 10, 11, 30, 60].map(core.talentPoints), [0, 0, 1, 2, 21, 51]);
assert.deepEqual([1, 2, 3, 7].map(core.talentTierLevel), [10, 15, 20, 40]);
const tree = [
  { id: 'a', tier: 1, max: 5, ru: 'А', text: 'a' }, { id: 'b', tier: 2, max: 3, ru: 'Б', text: 'b' },
  { id: 'c', tier: 3, max: 1, ru: 'В', active: 'strike', req: 'b', text: 'c' }, { id: 'z', tier: 1, max: 2, ru: 'Я', unavailable: true },
];
const v = (raw, l) => core.talentValidate(tree, raw, l);
assert.equal(v({}, 9).ok, true);
assert.equal(v({ a: 1 }, 9).ok, false, 'no points before 10');
assert.equal(v({ a: 5, b: 1 }, 15).ok, true, 'row 2 after 5 points');
assert.equal(v({ a: 4, b: 1 }, 15).ok, false, 'row 2 needs 5 below');
assert.equal(v({ a: 5, b: 3, c: 1 }, 18).ok, false, 'row 3 needs 10 below');
assert.equal(v({ a: 5, b: 2, c: 1 }, 30).ok, false, 'prerequisite needs a full node');
assert.equal(v({ z: 1 }, 30).ok, false, 'unavailable node');
assert.equal(v({ nope: 1 }, 30).ok, false, 'unknown node');
assert.equal(v([], 30).ok, false, 'array rejected');
assert.throws(() => core.makeTalentRules({ key: 'x', tree: [{ id: 'q', tier: 1, max: 1, ru: 'Q', active: 'missing' }], line: [] }), /unknown skill/);
assert.throws(() => core.makeTalentRules({ key: 'x', tree, line: ['a'] }), /too short/);
// Engine parity: rebuild every engine rule set from the standalone core and compare answers on levels 1..60.
const B = load(), E = B.specTalents, plain = x => JSON.parse(JSON.stringify(x));
const std = factory(B.SKILLS, 60, { cap: 30 });
assert.deepEqual(plain(std.TALENT_CFG), plain(E.CONFIG));
let checked = 0;
for (const [key, ER] of Object.entries(E.RULES)) {
  const SR = std.makeTalentRules({ key, tree: ER.TREE, line: ER.LINE, apply: ER.apply });
  assert.deepEqual(plain(SR.TREE), plain(ER.TREE)); assert.deepEqual(plain(SR.CONFIG), plain(ER.CONFIG));
  for (let l = 1; l <= 60; l++) {
    const a = ER.line(l);
    assert.deepEqual(plain(SR.line(l)), plain(a));
    assert.deepEqual(plain(SR.validate(a, l)), plain(ER.validate(a, l)));
    assert.deepEqual(plain(SR.slots(l, a)), plain(ER.slots(l, a)));
    assert.deepEqual(plain(SR.actives(a)), plain(ER.actives(a)));
    checked++;
  }
}
assert.ok(checked >= 120, checked);
console.log('Talents core passed: Classic rules on a synthetic tree and', checked, 'engine parity checks');
