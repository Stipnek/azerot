'use strict';
// Test scenarios (STAT-01 Э3): heroes fight in the green Classic set of their level — the engine's `outfit: 1`, the same full set of
// real Classic items a green companion wears (companionOutfit, src/scripts/script-05/060-primary-stats.js; items in
// docs/evidence/classic-outfits.md). Since Э2 a hero without items has Classic base stats and no weapon, so a naked hero against
// Classic creatures loses or panics every fight and an ability check measures nothing.
// A member that already brings its own items (statBonuses, weapons) or an outfit is kept as it is.
const GREEN = 1;
function dress(p) { return p.outfit !== undefined || p.statBonuses || p.weapons ? p : Object.assign({}, p, { outfit: GREEN }); }
function green(party) { return party.map(dress); }
module.exports = { GREEN, dress, green };
