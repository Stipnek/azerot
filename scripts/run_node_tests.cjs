'use strict';
// Every scripts/test_*.cjs, several at once (they do not depend on each other); the output of a test is printed whole when it ends. Exit 1 when any fails.
// node scripts/run_node_tests.cjs [part of a name | --without part of a name]
const { spawn } = require('node:child_process'), fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const LONG = 'test_class_rules.cjs', without = process.argv[2] === '--without', only = process.argv[without ? 3 : 2] || ''; // the longest one starts first
const queue = fs.readdirSync(__dirname).filter(f => /^test_.*\.cjs$/.test(f) && f.includes(only) !== without).sort((a, b) => (b === LONG) - (a === LONG) || (a < b ? -1 : 1));
const total = queue.length, failed = [], start = Date.now();
if (!total || without && !only) { console.error('No tests match ' + only); process.exit(1); }
function next() {
  const f = queue.shift(); if (!f) return Promise.resolve();
  return new Promise(done => {
    const t = Date.now(), out = [], p = spawn(process.execPath, [path.join(__dirname, f)], { cwd: path.join(__dirname, '..') });
    p.stdout.on('data', d => out.push(d)); p.stderr.on('data', d => out.push(d));
    p.on('error', e => out.push(Buffer.from(String(e))));
    p.on('close', code => { if (code !== 0) failed.push(f); console.log('::group::' + f + (code === 0 ? '' : ' FAILED') + ' (' + ((Date.now() - t) / 1000).toFixed(1) + ' s)\n' + Buffer.concat(out).toString().trimEnd() + '\n::endgroup::'); done(); });
  }).then(next);
}
Promise.all(Array.from({ length: os.availableParallelism() }, next)).then(() => {
  failed.forEach(f => console.log('::error::' + f + ' failed'));
  console.log((total - failed.length) + ' of ' + total + ' Node tests passed in ' + Math.round((Date.now() - start) / 1000) + ' s');
  process.exit(failed.length ? 1 : 0);
});
