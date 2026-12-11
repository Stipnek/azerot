'use strict';
// Behaviour tests (abilities, talents, AI) were written with synthetic solo fights under the solo enemy curve before SLOT-01 PR 2 (2026-12-11).
// The retune made solo enemies hit 1.5-2x harder, which changes who survives and which ability the AI picks in those scenarios.
// These tests check mechanics, not balance: they keep the scenarios as designed by pinning the earlier attack values. Balance: scripts/sim_campaign.cjs.
module.exports = function legacySoloCurve(B) {
  Object.assign(B.SOLO_ENEMY_CURVE, {
    atk: [1.20, 2.20, 2.30, 2.30, 2.30, 2.30, 2.20, 2.20, 2.20, 2.20, 2.00, 1.90, 1.90, 1.90],
    high: [[15, 1.00, 1.30], [17, 1.00, 1.50], [20, 1.00, 1.75]] });
  return B;
};
