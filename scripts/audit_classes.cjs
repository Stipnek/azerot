'use strict';
// Class audit REPORT (owner 2026-12-23, docs/archive/class-audit-prompt-2026-12-23.md at afea7c6): measures every specialization and every talent; changes nothing.
// Run: node scripts/audit_classes.cjs <class> [--part play|talents] [--n 12] [--levels 10,14,20,30,40,60] --out file.json   (one process per class)
// play: heroes in the green Classic set of their level (lib_class_probe member) in six fights; per fight: win, seconds, HP lost, damage and healing per second by
//   source, casts, share of white hits, share of turns without an action, mana left, first second below 10% mana.
// talents: the companion line of the level 60 without the talent and with its full rank, same seeds; «same» = every event of every fight is identical.
const fs = require('node:fs');
const P = require('./lib_class_probe.cjs'), { B } = P;
const args = process.argv.slice(2), opt = (k, d) => args.includes(k) ? args[args.indexOf(k) + 1] : d;
const cls = args[0], N = +opt('--n', 12), PART = opt('--part', 'play'), LEVELS = opt('--levels', '10,14,20,30,40,60').split(',').map(Number);
if (LEVELS.some(L => L > 30) || PART === 'talents') B.setTestCap(60);
const specs = Object.keys(B.CLASSES[cls].specs);
let seq = 0;
function fights(mk, L, enemies, n, at, mul, seen) {
  const key = '__audit' + seq++; B.ENCOUNTERS[key] = { name: 'audit', place: 'audit', type: 'solo', size: 1, level: L, enemies };
  const o = { n: 0, win: 0, secs: 0, lost: 0, dmg: {}, heal: {}, casts: {}, auto: 0, turns: 0, idle: 0, manaEnd: 0, dry: 0, over: 0, hang: 0, party: 0 };
  for (let s = 0; s < n; s++) {
    const party = mk(), st = B.createBattle({ encounter: key, level: L, main: party[0].cls, seed: s * 7919 + 13, party: JSON.parse(JSON.stringify(party)) });
    if (mul && mul !== 1) st.enemies.forEach(e => { e.maxHp = Math.round(e.maxHp * mul); e.hp = e.maxHp; });
    const h = st.heroes[at], own = new Set([h.id]); let last = null, g = 0, dry = null, acted = true, t = 0;
    while (!st.over && g++ < 9000) for (const x of B.step(st)) {
      if (seen) seen.push(JSON.stringify(x));
      if (x.at) t = Math.max(t, x.at);
      (st.pets || []).forEach(p => { if (p.owner === h.id || p.ownerId === h.id) own.add(p.id); });
      if (x.t === 'turn' && x.id === h.id) { if (!acted) o.idle++; o.turns++; acted = false; }
      if (x.t === 'skill' && x.src === h.id) { o.casts[x.skill] = (o.casts[x.skill] || 0) + 1; last = x.skill; acted = true; }
      if (x.t === 'auto' && x.src === h.id) { o.auto++; acted = true; }
      if (x.t === 'dmg' && own.has(x.src) && x.src !== x.tgt) { const k = x.src !== h.id ? 'питомец' : x.auto ? 'белый удар' : x.dot ? 'тик: ' + (x.fx || x.name || '?') : (x.fx && x.fx !== (B.SKILLS[last] || {}).name ? x.fx : (B.SKILLS[last] || {}).name || '?'); o.dmg[k] = (o.dmg[k] || 0) + x.amt; if (x.dot || x.chan) acted = true; }
      if (x.t === 'heal' && x.src === h.id) { const k = x.fx || (B.SKILLS[last] || {}).name || '?'; o.heal[k] = (o.heal[k] || 0) + x.amt; o.over += x.over || 0; }
      if (dry === null && h.maxMana > 0 && h.mana / h.maxMana < 0.1) dry = t;
    }
    o.n++; o.secs += t; o.win += st.result === 'win'; o.hang += !st.over; o.lost += st.result === 'win' ? 1 - Math.max(0, h.hp) / h.maxHp : 1;
    o.party += st.heroes.filter(x => x.hp <= 0).length; if (h.maxMana > 0) { o.manaEnd += h.mana / h.maxMana; if (dry !== null) o.dry++; }
  }
  delete B.ENCOUNTERS[key];
  for (const k of ['win', 'lost', 'manaEnd', 'dry', 'party']) o[k] = +(o[k] / o.n).toFixed(3);
  const secs = o.secs; o.secs = +(secs / o.n).toFixed(1); o.idle = +(o.idle / Math.max(1, o.turns)).toFixed(3);
  for (const k of ['dmg', 'heal']) { const sum = Object.values(o[k]).reduce((a, b) => a + b, 0); o[k + 'ps'] = +(sum / secs).toFixed(1); for (const s of Object.keys(o[k])) o[k][s] = +(o[k][s] / (sum || 1)).toFixed(3); }
  return o;
}
function roleParty(spec, L, me) {
  const sp = B.CLASSES[cls].specs[spec], tank = P.member('warrior', 'prot', L, 'companion'), heal = P.member('priest', 'holy', L, 'companion'), dd = P.member('mage', 'fire', L, 'main');
  const party = sp.role === 'tank' ? [dd, me, heal] : sp.role === 'heal' ? [dd, tank, me] : [me, tank, heal]; return { party, at: party.indexOf(me) };
}
const out = { cls, part: PART, n: N, specs: {} };
if (PART === 'play') for (const spec of specs) for (const L of LEVELS) {
  const mob = P.mobFor(L), me = P.member(cls, spec, L, 'main'), comp = P.member(cls, spec, L, 'companion'), rp = roleParty(spec, L, comp), r = {};
  r.one = fights(() => [me], L, [mob], N, 0); r.two = fights(() => [me], L, [mob, mob], N, 0); r.three = fights(() => [me], L, [mob, mob, mob], N, 0);
  r.boss = fights(() => rp.party, L, [mob], Math.ceil(N / 2), rp.at, 25); r.pack = fights(() => rp.party, L, [mob, mob, mob], Math.ceil(N / 2), rp.at, 4);
  const h = B.createBattle({ encounter: (B.ENCOUNTERS.__k = { name: 'k', place: 'k', type: 'solo', size: 1, level: L, enemies: [mob] }, '__k'), level: L, main: cls, seed: 1, party: [JSON.parse(JSON.stringify(me))] }).heroes[0];
  (out.specs[spec] = out.specs[spec] || {})[L] = { hp: h.maxHp, mana: h.maxMana, skills: h.skills, talents: h.talents || me.talents || null, fights: r };
}
else for (const spec of specs) {
  const L = 60, R = cls === 'warrior' && spec === 'arms' ? B.armsIntegrated : B.specTalents.rules(cls, spec), tree = R.TREE || [], line = R.line(L), res = out.specs[spec] = {};
  const mob = P.mobFor(30), me0 = P.member(cls, spec, L, 'main');
  const run = talents => { const seen = [], me = Object.assign({}, me0, { talents }), rp = roleParty(spec, L, me), o = {};
    if (rp.party[0] !== me) rp.party[0] = Object.assign({}, rp.party[0]);
    o.two = fights(() => [me], L, [mob, mob], N, 0, 2, seen); o.caster = fights(() => [me], L, ['murlocTidecaller', mob], N, 0, 2, seen); o.boss = fights(() => rp.party, L, [mob], Math.ceil(N / 3), rp.at, 25, seen); o.pack = fights(() => rp.party, L, [mob, mob, mob], Math.ceil(N / 3), rp.at, 5, seen);
    return { o, seen: seen.join('\n') }; };
  for (const t of tree) {
    const off = Object.assign({}, line); delete off[t.id]; const on = Object.assign({}, off, { [t.id]: t.max });
    if (t.unavailable) { res[t.id] = { ru: t.ru, max: t.max, unavailable: true, note: t.note, text: t.text }; continue; }
    try { const a = run(off), b = run(on), d = {}; for (const k of Object.keys(a.o)) d[k] = { dps: [a.o[k].dmgps, b.o[k].dmgps], hps: [a.o[k].healps, b.o[k].healps], win: [a.o[k].win, b.o[k].win], lost: [a.o[k].lost, b.o[k].lost] };
      res[t.id] = { ru: t.ru, max: t.max, text: t.text || '', note: t.note || '', line: line[t.id] || 0, same: a.seen === b.seen, d }; } catch (e) { res[t.id] = { ru: t.ru, error: String(e.stack).slice(0, 300) }; }
  }
}
fs.writeFileSync(opt('--out', '/dev/stdout'), JSON.stringify(out));
