const assert=require('node:assert/strict');
// Static checks of the service menu («Город») in the script-17 source the game runs.
// Until 2026-12-03 this test checked the first services manifest, whose text was later replaced (architecture analysis T2).
const source=require('./lib_engine_load.cjs').source('src/scripts/script-17.txt');
new (require('node:vm').Script)(source);
assert(source.includes("bar.querySelector('#free-deadmines-entry')?.remove()"),'dungeon shortcut removed');
assert(source.includes(".az-svc-list').append(action)"),'existing service buttons are moved into the menu');
assert(!source.includes('cloneNode'),'buttons are not cloned');
assert(source.includes("if(!trigger){")&&source.includes("trigger.id='az-services-toggle'"),'one toggle button');
assert(source.includes('observer.disconnect()'),'observer paused while the menu is rebuilt');
assert(source.includes("trigger.setAttribute('aria-controls','az-services-menu')"),'toggle controls the menu dialog');
console.log('Service panel static checks passed: syntax, existing-node transfer, single toggle, observer pause, removed dungeon shortcut. Browser behavior remains to be verified.');
