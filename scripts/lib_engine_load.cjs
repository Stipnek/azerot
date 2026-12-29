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
  // Same modules as MODULES in scripts/core_sources.py (pure-JS path, no world maps or generated data).
  for (const [marker, file] of [['__AZEROT_CORE_ABILITY_PROGRESSION__', 'ability-progression.js'], ['__AZEROT_CORE_TALENTS__', 'talents.js']]) {
    if (!text.includes(marker)) continue;
    if (text.split(marker).length !== 2) throw new Error('Duplicate core module marker');
    const payload = fs.readFileSync(path.join(root, 'src/core', file), 'utf8');
    if (!payload.trim() || payload.toLowerCase().includes('</script') || payload.includes('__AZEROT_CORE_')) throw new Error('Unsafe or recursive core module source');
    text = text.replace(marker, () => payload);
  }
  if (text.includes('__AZEROT_CORE_')) throw new Error('Unresolved core module marker');
  return text;
}
// Same rules as read_source in scripts/split_script_sources.py: a script is src/scripts/script-NN.txt or a folder
// src/scripts/script-NN/ of NNN-<system>.js parts glued in name order without separators (docs/source-map.md).
const PART_NAME = /^([0-9]{3})-[a-z0-9]+(?:-[a-z0-9]+)*\.js$/;
function readSource(file) {
  const folder = file.replace(/\.txt$/, '');
  if (folder !== file && fs.existsSync(folder) && fs.statSync(folder).isDirectory()) {
    if (fs.existsSync(file)) throw new Error('Two sources for one script: ' + file + ' and ' + folder);
    const names = fs.readdirSync(folder).sort();
    if (!names.length) throw new Error('Empty source folder: ' + folder);
    const bad = names.filter(function (n) { return !PART_NAME.test(n) || !fs.statSync(path.join(folder, n)).isFile(); });
    if (bad.length) throw new Error('Unexpected entries in source folder ' + folder + ': ' + bad.join(', '));
    const numbers = names.map(function (n) { return PART_NAME.exec(n)[1]; });
    if (new Set(numbers).size !== numbers.length) throw new Error('Duplicate part numbers in ' + folder);
    return names.map(function (n) {
      const data = fs.readFileSync(path.join(folder, n), 'utf8');
      if (!data.trim() || !data.endsWith('\n')) throw new Error('Source part must be nonempty and end with a newline: ' + n);
      return data;
    }).join('');
  }
  return fs.readFileSync(file, 'utf8');
}
function engineSource(sourcePath) {
  // Since 2026-12-03 the base is the source: edits are made in the script source itself (check_source_edits.py rejects manifests).
  return inlineCore(readSource(path.resolve(sourcePath || 'src/scripts/script-05.txt')));
}
module.exports = function loadEngine(sourcePath) {
  const m = { exports: {} };
  /* As a function of this context, not runInNewContext: there every Math or Object of the engine goes through the sandbox, and the battles take a third longer. */
  vm.runInThisContext('(function (module) {' + engineSource(sourcePath) + '\n})', { filename: 'engine.js' })(m);
  return m.exports;
};
module.exports.source = engineSource;
// One module of src/core/ by itself: load.core('summon').
module.exports.core = function (name) { return vm.runInThisContext(fs.readFileSync(path.resolve(__dirname, '../src/core', name + '.js'), 'utf8')); };
module.exports.inlineCore = inlineCore;
module.exports.readSource = readSource;
