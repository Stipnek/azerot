'use strict';
// Weapon blows, block, dodge and parry (src/core/weapon-blows.js, approved demo docs/demos/battle-blows): every scene draws from its start to its end without
// broken coordinates, every movement starts and ends at home, the variants fall with the approved chances and every enemy has a weapon to strike with.
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const B = require('./lib_engine_load.cjs')();
let bad = '', drawn = 0;
const ctx = new Proxy({}, {
  get: (o, k) => k in o ? o[k] : (...a) => { a.forEach(v => { if (v === undefined || typeof v === 'number' && !Number.isFinite(v)) bad = String(k) + '(' + a.join(', ') + ')'; }); if (/^(arc|ellipse)$/.test(k) && a[2] < 0) bad = k + ' with a negative radius'; if (/^(fill|stroke|drawImage)$/.test(k)) drawn++; return { addColorStop() {} }; },
  set: (o, k, v) => { if (typeof v === 'number' && !Number.isFinite(v)) bad = String(k) + '=' + v; o[k] = v; return true; }
});
global.document = { createElement: () => ({ getContext: () => ctx }) };
const W = (0, eval)(fs.readFileSync(path.join(__dirname, '../src/core/weapon-blows.js'), 'utf8'))();

assert.deepEqual(W.KIT, { blow: { А: 70, Б: 30 }, dodge: { Б: 40, А: 35, В: 25 }, parry: { А: 50, Б: 30, В: 20 } }, 'the chances the owner approved 2027-01-01');
for (const name of Object.keys(W.KIT)) { const got = {}; for (let i = 0; i < 1000; i++) { const v = W.roll(name, (i + .5) / 1000); got[v] = (got[v] || 0) + 1; } for (const v in W.KIT[name]) assert.equal(got[v], W.KIT[name][v] * 10, name + ' ' + v); }

let n = 0;
const MAGIC = ['fire', 'frost', 'shadow', 'light'], weapons = Object.keys(W.KIND).filter(w => w !== 'spell' && !MAGIC.includes(w)), list = [{ type: 'absorb' }, { type: 'death', w: 'spell' }].concat(MAGIC.map(w => ({ type: 'death', w })));
for (const w of weapons) { for (const v of ['А', 'Б']) for (const crit of [false, true]) list.push({ type: 'blow', w, v, crit }); list.push({ type: 'light', w, crit: true }, { type: 'miss', w }, { type: 'death', w }); }
for (const simple of [false, true]) list.push({ type: 'block', simple });
for (const v of ['А', 'Б', 'В']) list.push({ type: 'dodge', v, face: {} }, { type: 'parry', v });
for (const o of list) for (const dir of [-Math.PI / 2, .7]) for (const side of [1, -1]) for (const lead of [.1, .3]) {
  const name = JSON.stringify(o), s = W.scene(Object.assign({ dir, side, lead, from: [30, 180], r: 28, size: .72, seed: 5 }, o)); bad = ''; drawn = 0;
  for (let t = -lead; t <= s.life - lead; t += 1 / 30) s.draw(ctx, t, { x: 200, y: 400 });
  assert.equal(bad, '', name + ': ' + bad); assert.ok(drawn > 3, name + ' is drawn'); assert.ok(s.life - lead <= (MAGIC.includes(o.w) ? .9 : .5), name + ' lasts half a second at most after the blow (the smoke and sparks of magic a little longer)');
  drawn = 0; s.draw(ctx, s.life - lead + .01, { x: 0, y: 0 }); assert.equal(drawn, 0, name + ': nothing is left behind');
  for (const moves of [s.foe, s.actor].filter(Boolean)) { assert.ok(moves.flat().every(Number.isFinite), name); assert.deepEqual(moves[moves.length - 1].slice(1), [0, 0, 0, 1, 1, 0], name + ' ends at home'); assert.ok(moves[0][0] >= -lead - 1e-9, name + ' never starts before the action'); assert.ok(moves.slice(1).every((p, i) => p[0] > moves[i][0]), name + ': time goes on'); }
  assert.equal(!!s.actor, o.type === 'parry', 'only a parry throws the attacker aside'); n++;
}
// The fallen: every death the owner approved is painted from whole to lying; k = 0 is the whole circle again, so the raised one comes together.
assert.deepEqual(Object.keys(W.DEATHS).sort(), Object.keys(W.KIND).sort(), 'every weapon has its deaths');
let fallen = 0; for (const w in W.DEATHS) { assert.equal(Object.values(W.DEATHS[w]).reduce((a, b) => a + b), 100, w); assert.ok(W.DEATHS[w][W.roll(w, .999)], w);
  for (const v in W.DEATHS[w]) { const look = W.remains({ w, v, dir: -1.3, side: 1, face: {} }), c = { width: 300, height: 300, getContext: () => ctx }; for (let k = 0; k <= 1.001; k += .1) { bad = ''; drawn = 0; look.paint(c, k); assert.equal(bad, '', w + v + ': ' + bad); assert.ok(drawn > 0, w + v); } fallen++; } }
assert.equal(fallen, 38); // magic: each school its own, nature, poison and blood just fall
assert.deepEqual(['fire', 'frost', 'shadow', 'fel', 'holy', 'arcane', 'moon', 'nature', 'poison', 'blood', undefined].map(W.magic), ['fire', 'frost', 'shadow', 'shadow', 'light', 'light', 'light', 'spell', 'spell', 'spell', 'spell']); assert.ok(W.DIE <= .5, 'a death lasts half a second at most');
// The dear pictures are painted before the fight: after warm() no crit of this weapon paints a big one.
let made = []; global.document = { createElement: () => { const c = { getContext: () => ctx }; made.push(c); return c; } };
for (const w of weapons) { const F = (0, eval)(fs.readFileSync(path.join(__dirname, '../src/core/weapon-blows.js'), 'utf8'))(); F.warm(w).forEach(f => f()); made = []; for (const t of [-.1, .05]) F.scene({ type: 'light', w, crit: true, dir: -1.5, from: [0, 200] }).draw(ctx, t, { x: 0, y: 0 }); assert.deepEqual(made.filter(c => c.width > 64), [], w + ': only small spots of light are left for the fight'); }
const kinds = {}, foe = key => Object.assign({ side: 'enemy', key }, B.ENEMIES[key]);
for (const key of Object.keys(B.ENEMIES)) { const w = W.weapon(foe(key), 'blow:fist'); assert.ok(['fist', 'claw', 'bite'].includes(w), key + ': ' + w); kinds[w] = (kinds[w] || 0) + 1; }
for (const [key, w] of [['timberWolf', 'bite'], ['lm_spider', 'bite'], ['lm_boar', 'bite'], ['hb_lion', 'claw'], ['lm_bear', 'claw'], ['st_raptor', 'claw'], ['nightbaneWorgen', 'claw'], ['bruegal', 'fist'], ['gnSentry', 'fist']]) assert.equal(W.weapon(foe(key), 'blow:fist'), w, key);
const sounds = JSON.parse(fs.readFileSync(path.join(__dirname, 'data/classic-battle-sounds.json'), 'utf8')).weapons;
for (const k of Object.keys(sounds)) if (k !== 'fist') assert.ok(W.KIND[W.weapon({ side: 'hero' }, 'blow:' + k)] && W.weapon({ side: 'hero' }, 'blow:' + k) !== 'fist', 'a weapon with a sound has a picture: ' + k);
for (const spec of Object.keys(B.PETS)) assert.ok(W.KIND[W.weapon({ pet: true, side: 'hero', spec }, 'blow:fist')], spec);
console.log('Weapon blows: ' + n + ' scenes of ' + weapons.length + ' weapons; enemies without a weapon: ' + JSON.stringify(kinds) + '.');
