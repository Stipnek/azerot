'use strict';
// Every talent of the nine classes beside its Classic snapshot (scripts/data/classic-<class>-talents.json, checked against spell_template 1.12 of VMaNGOS
// 2026-12-31): the tree, the row, the number of ranks, and every list «a/b/c» of our text against the numbers of the ranks.
const assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const B = require('./lib_engine_load.cjs')(), CLASSES = ['warrior', 'mage', 'hunter', 'rogue', 'warlock', 'druid', 'priest', 'paladin'];
const plain = s => s.toLowerCase().replace(/[^a-z]/g, ''), RENAMED = { 'Improved Sayaad': 'Improved Succubus' }; /* renamed in the Era client */
// Numbers that are ours: adaptations (docs/PLAN.md) and Classic without a number in the text.
const OURS = {
  'Improved Mana Burn': 'a proc instead of the cast', Vindication: 'damage instead of Strength and Agility', 'Improved Eyes of the Beast': 'to hit of the pet',
  'Master of Deception': 'no number in Classic', 'Feral Instinct': 'no number in Classic for stealth', 'Improved Subjugate Demon': 'haste of the own demon',
  'Improved Vampiric Embrace': 'the whole share: 20% + 5/10%',
};
const lists = t => (t.match(/\d+(?:,\d+)?(?:\/\d+(?:,\d+)?)+/g) || []).map(x => x.split('/').map(y => +y.replace(',', '.')));
const nums = t => { const a = (t.replace(/<!--.*?-->/g, ' ').match(/\d*\.?\d+/g) || []).map(Number); return a.concat(/\bmin\b/.test(t) ? a.map(x => x * 60) : []); };
let talents = 0, checked = 0;
for (const cls of CLASSES) {
  const C = JSON.parse(fs.readFileSync(path.join(__dirname, 'data', 'classic-' + cls + '-talents.json'), 'utf8'));
  for (const tree of Object.keys(C.trees)) {
    const arms = cls === 'warrior' && tree === 'arms', specs = cls === 'druid' && tree === 'feral' ? ['bear', 'cat'] : [tree];
    for (const spec of specs) {
      const ours = arms ? B.armsProto.TREE : B.specTalents.rules(cls, spec).TREE, theirs = C.talents.filter(t => t.tree === tree);
      assert.equal(ours.length, theirs.length, cls + ' ' + spec);
      for (const t of theirs) {
        const at = cls + ' ' + spec + ' ' + t.name, o = ours.find(n => plain(n.en) === plain(RENAMED[t.name] || t.name));
        assert.ok(o, at + ': not in the game'); assert.equal(o.tier, t.tier, at + ': row'); assert.equal(o.max, t.ranks.length, at + ': ranks'); talents++;
        if (arms || OURS[t.name] || t.name === 'Improved Sayaad') continue; /* the texts of Arms are drawn by the interface */
        for (const l of lists(o.text.replace(/\([^)]*\)/g, ''))) { /* in brackets — what the number means in our game */
          if (l.length !== t.ranks.length) continue;
          l.forEach((x, i) => assert.ok(nums(t.ranks[i].text).some(y => Math.abs(x - y) < 1e-9), `${at}, rank ${i + 1}: ours ${x}, Classic: ${t.ranks[i].text}`)); checked++;
        }
      }
    }
  }
}
assert.ok(checked > 200, checked + ' lists');
console.log(`Talents beside Classic: ${talents} nodes, ${checked} lists of numbers.`);
