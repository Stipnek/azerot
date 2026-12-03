'use strict';
// Load a game script as build_game.py assembles it: the source file plus inlined core modules and generated data.
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
function inlineCore(text, root = path.resolve(__dirname, '..')) {
  if (text.includes('__AZEROT_CORE_WORLD_MAPS__') || text.includes('__AZEROT_DATA_')) {
    const code = 'import sys; from pathlib import Path; root = Path(sys.argv[1]).resolve(); sys.path.insert(0, str(root / "scripts")); from core_sources import inline_core; sys.stdout.buffer.write(inline_core(sys.stdin.buffer.read(), root))';
    const result = spawnSync('python3', ['-c', code, root], { input: text, encoding: 'utf8', maxBuffer: 128 * 1024 * 1024 });
    if (result.error) throw result.error;
    if (result.status !== 0) throw new Error((result.stderr || '').trim() || 'Production core inliner failed');
    return result.stdout;
  }
  const marker = '__AZEROT_CORE_ABILITY_PROGRESSION__';
  if (text.includes(marker)) {
    if (text.split(marker).length !== 2) throw new Error('Duplicate core module marker');
    const payload = fs.readFileSync(path.join(root, 'src/core/ability-progression.js'), 'utf8');
    if (!payload.trim() || payload.toLowerCase().includes('</script') || payload.includes('__AZEROT_CORE_')) throw new Error('Unsafe or recursive core module source');
    text = text.replace(marker, () => payload);
  }
  if (text.includes('__AZEROT_CORE_')) throw new Error('Unresolved core module marker');
  return text;
}
function engineSource(sourcePath) {
  // Since 2026-12-03 the base is the source: edits are made in src/scripts/script-NN.txt (check_source_edits.py rejects manifests).
  return inlineCore(fs.readFileSync(path.resolve(sourcePath || 'src/scripts/script-05.txt'), 'utf8'));
}
module.exports = function loadEngine(sourcePath) {
  const m = { exports: {} };
  vm.runInNewContext(engineSource(sourcePath), { module: m, console, Math, JSON, Object, Array, Number, String, Set, Map, Date });
  return m.exports;
};
module.exports.source = engineSource;
module.exports.inlineCore = inlineCore;
