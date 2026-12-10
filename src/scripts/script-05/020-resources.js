  const MANA_CFG = { pool: 100, regen: 3.5, oomBack: 0.3 };
  const MANA_COST = { hshock: 9, judgement: 5, flash: 6, holylight: 12, consecrate: 8, layhands: 0, lesserheal: 6, entangle: 8, divinefavor: 3, hoj: 6, holyfire: 6, pws: 8, renew: 6, prayer: 17, smiteh: 4, holynova: 12, powerinf: 10, pscream: 14, rejuv: 6, regrowth: 9, htouch: 16, tranq: 24 };
  // Mini-WoW mana costs, not original Classic spell costs.
  Object.assign(MANA_COST, {
    holyshield: 8, pconsecrate: 10, pjudgement: 7, seal: 5, crusader: 4, hammer: 8,
    /* Паладин 1.12 (227-paladin-classic.js): ауры и Праведное неистовство бесплатны (весь бой), благословения — цена одного на первом ходу. */
    devotion: 0, retaura: 0, concaura: 0, sanctaura: 0, shadowaura: 0, frostaura: 0, fireaura: 0, rf: 0,
    bmight: 4, bwisdom: 4, bsalv: 4, blight: 4, bkings: 6, bsanct: 6, bprot: 6, bfreedom: 4, bsacrifice: 4,
    sealcrusader: 4, sealjustice: 4, seallight: 4, sealwisdom: 4, divprot: 4, divshield: 6, purify: 4, cleanse: 5, exorcism: 7, turnundead: 6, holywrath: 14, repentance: 5,
    innervate: 0, wrath: 6, moonfire: 8, starfire: 10, hurricane: 16,
    mindblast: 9, swp: 8, mindflay: 7, vampembrace: 6,
    pwf: 5, fade: 3, pheal: 11, flashheal: 9, greatheal: 14, shackle: 5, mindcontrol: 15, curedisease: 4, abolishdisease: 5, dispelmagic: 4, innerfocus: 0, divinespirit: 6, psilence: 5, lightwell: 15, desperate: 0, starshards: 8, elunegrace: 0,
    fireball: 8, scorch: 5, fireblast: 7, combustion: 10,
    missiles: 9, arcexplosion: 12, arcpower: 10, pom: 6,
    frostbolt: 7, frostnova: 9, blink: 7, fear: 6, icebarrier: 10, cone: 11,
    arcshot: 7, aimed: 10, steady: 5, multishot: 12, rapidfire: 8,
    scorpid: 6, intimidation: 8, bwrath: 10, raptor: 6, wingclip: 5, immotrap: 10, serpent: 7,
    shadowbolt: 8, corruption: 8, agony: 7, deathcoil: 12, demonarmor: 7, feldom: 6,
    searing: 6, immolate: 9, conflag: 10, shadowburn: 10
  });
  Object.keys(MANA_COST).forEach(function (k) { SKILLS[k].mana = MANA_COST[k]; });

  // v29: base Classic costs; Execute/Regeneration have explicit project adaptations.
  const PROT_CFG = Object.freeze({ heroicMultiplier: 1, revengeMultiplier: 1.2, reserve: 20, revengeTurns: 2, blockChance: 0.05, blockReduction: 0.30 });
  const RAGE_COST = Object.freeze({ charge: 0, heroicstrike: 15, revenge: 5, shieldslam: 20, taunt: 0, thunder: 20, wall: 0,
    mortal: 30, slam: 15, rend: 10, cleave: 20, execute: 15, bloodthirst: 30,
    whirlwind: 25, deathwish: 10, maul: 15, swipe: 20, roar: 0, regen: 1, shieldblock: 10, concussion: 15, laststand: 0, piercinghowl: 10,
    hamstring: 10, bloodrage: 0, sunder: 15, overpower: 5, demoshout: 10, mockingblow: 10, disarm: 20, retaliation: 0, intimshout: 25, challshout: 5, shieldbash: 10, intercept: 10, berserkerrage: 0, pummel: 10, recklessness: 0 });
  Object.keys(RAGE_COST).forEach(function (k) { SKILLS[k].rage = RAGE_COST[k]; });
  SKILLS.execute.text = 'Цель ниже 20% ХП. От 15 ярости, тратит всю: 300–600% атаки по остатку ярости.';
  SKILLS.regen.text = 'При ХП ниже 45%: до 30 ярости в здоровье, 1% максимума ХП за единицу.';
  function rageCostText(skill) {
    if (skill === 'execute') return 'от 15, весь запас';
    if (skill === 'regen') return '1–30';
    return String(RAGE_COST[skill] || 0);
  }
  function canPayRage(h, skill) {
    if (h && h.integratedArms && skill === 'sweeping') return !!h.maxRage && Number.isFinite(h.rage) && h.rage >= ARMS_PROTO.sweeping.rage;
    if (!Object.prototype.hasOwnProperty.call(RAGE_COST, skill)) return true;
    return !!h.maxRage && Number.isFinite(h.rage) && h.rage + 1e-9 >= (h.proto ? protoRageNeed(h, skill) : h.wt ? talentRageNeed(h, skill) : RAGE_COST[skill]);
  }
  function rageCost(h, skill) {
    if (!canPayRage(h, skill)) return null;
    if (h && h.integratedArms && skill === 'sweeping') return ARMS_PROTO.sweeping.rage;
    if (skill === 'execute') return h.rage;
    if (skill === 'regen') return Math.min(30, h.rage);
    return (h.proto ? protoRageNeed(h, skill) : h.wt ? talentRageNeed(h, skill) : RAGE_COST[skill]) || 0;
  }

  // v32: Classic energy costs. Deadly Poison is a free weapon coating in Classic; Ferocious Bite does not convert extra energy here.
  const ENERGY_COST = Object.freeze({ sinister: 45, backstab: 60, eviscerate: 35, sliceanddice: 25, rupture: 25,
    flurry: 25, ambush: 60, coldblood: 0, vanish: 0, preparation: 0, deadlypoison: 0,
    shred: 60, rake: 40, rip: 30, bite: 35 });
  Object.keys(ENERGY_COST).forEach(function (k) { SKILLS[k].energy = ENERGY_COST[k]; });
  function canPayEnergy(h, skill) {
    if (!Object.prototype.hasOwnProperty.call(ENERGY_COST, skill)) return true;
    return !!h.maxEnergy && Number.isFinite(h.energy) && h.energy + 1e-9 >= ENERGY_COST[skill];
  }
  function energyBlocked(h, skill) {
    return h.skills.indexOf(skill) !== -1 && !h.cd[skill] && !canPayEnergy(h, skill);
  }

