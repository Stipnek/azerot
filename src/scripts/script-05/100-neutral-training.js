  const NEUTRAL_BASE_SPEC = Object.freeze({warrior:'arms',paladin:'ret',druid:'balance',priest:'shadow',mage:'fire',hunter:'mm',rogue:'combat',warlock:'aff'});
  function isNeutralTraining(p) {
    /* Друид-спутник «Силы зверя» до 10 ур.: обликов ещё нет (Classic) — дерётся заклинателем, как любой друид без спека. */
    if (!p || (p.neutralTraining !== true && !(p.cls === 'druid' && (p.spec === 'bear' || p.spec === 'cat') && Number.isInteger(p.level) && p.level >= 1 && p.level < 10))) return false;
    if (!Number.isInteger(p.level) || p.level < 1 || p.level > ownLevelCap()) throw new RangeError('Neutral training requires an explicit own level');
    if (p.level >= TALENT_CFG.specLevel) return false; /* шаг 3б: учебный набор до 10 */
    if (p.proto || p.integratedArms) throw new Error('Neutral training cannot use a specialization prototype');
    return true;
  }
  function applyNeutralTraining(h, p) {
    if (!isNeutralTraining(p)) return;
    const key = NEUTRAL_BASE_SPEC[p.cls], base = CLASSES[p.cls].specs[key];
    const hs = heroStats(p.cls,key,h.level,p.statBonuses), rb = p.outfit !== undefined && p.outfit !== null ? 0 : p.rb || 0;
    Object.assign(h, {neutralTraining:true,spec:null,ai:'neutral_training',specName:'без специализации',role:'training',
      maxHp:Math.round(hs.hp*(1+rb)),atk:hs.rawAtk*(1+rb),armor:hs.armor,
      spd:base.spd,crit:base.crit,threatMult:1,type:base.type,healPow:0,
      fury:false,shadowform:false,pids:[],skills:api.neutralTraining.active(p.cls,h.level),primary:hs.primary,
      primaryMultiplier:1+rb,resource:hs.resource,maxEnergy:hs.resource==='energy'?ENERGY_CFG.max:0,
      energy:hs.resource==='energy'?ENERGY_CFG.start:0,maxRage:hs.resource==='rage'?RAGE_CFG.max:0,
      rage:RAGE_CFG.start,maxMana:Math.round(hs.mana*(1+rb)),mana:Math.round(hs.mana*(1+rb)),maxCp:p.cls==='rogue'?5:0,cp:0});
    h.hp=h.maxHp;
    const shape=TRAINING_SHAPE[p.cls]||{};h.autoMul=shape.auto||1;
  }
  /* PLAY-11/12 (владелец, 27 ноября, вариант А): в учебном наборе (1–14) у бойцов ближнего боя основной урон — автоатака (55–65%), умения слабее;
     у кастеров главный урон — заклинание (75–85%), автоатака — слабый удар посохом вблизи вместо жезла. auto — множитель автоатаки.
     Подобрано scripts/sim_campaign.cjs и scripts/sim_early.cjs. Таблица открыта как Battle.neutralTraining.shape для симуляторов. */
  const TRAINING_SHAPE = {warrior:{auto:3},paladin:{auto:3},rogue:{auto:1},hunter:{auto:3},druid:{auto:1},priest:{auto:1},mage:{auto:1},warlock:{auto:1}}; /* владелец 2026-12-13: учебного набора нет — множители умений ×0,5/×1,2 убраны, заклинания по рангам Classic; auto у героев Classic не действует (белые удары Classic); множитель питомца снят в Э7 К2 (тело Classic, 090) */
  const TRAINING_STAFF = { name: AUTO_NAME.melee, icon: '🪵', type: 'phys' };
  /* Bug hunt 2026-11-28, finding 1.2: effects that last the whole fight (Classic buffs, class tools) carry permanent: true and a
     player text (desc). The battle view shows no turn counter for them, the hero tab lists them with their level, the battle view names them
     at battle start. permanentEffects() is the single source for those texts. */
  function toolEffects(cls, spec) {
    const t = CLASS_TOOLS[cls + ':' + spec], out = []; if (!t) return out;
    const pc = function (x) { return Math.round(x * 100) + '%'; };
    if (t.rf) out.push({ id: 'rf', kind: 'rf', name: 'Праведное неистовство', icon: '🔥', level: t.level, desc: 'Угроза от урона ×1,6: враги охотнее бьют паладина.' });
    if (t.reflect) out.push({ id: 'retaura', kind: 'reflect', name: 'Аура воздаяния', icon: '✨', level: t.level, desc: 'Враг, ударивший паладина, получает ' + pc(t.reflect) + ' его атаки уроном Света.' });
    if (t.seal) out.push({ id: 'sealright', kind: 'seal', name: 'Печать праведности', icon: '⚖️', level: t.level, desc: 'Удары с шансом 30% добавляют 70% атаки уроном Света.' });
    if (t.shield) out.push({ id: 'manashield', kind: 'shield', name: 'Мана-щит', icon: '🔷', level: t.level, desc: 'В начале боя щит на ' + pc(t.shield) + ' максимума ХП' });
    return out;
  }
  function permanentEffects(cls, spec, training, level, poisons) { const extra = cls === 'warrior' ? WARRIOR_PERMANENT.concat(warriorStanceList(spec, training, level)) : cls === 'priest' ? PRIEST_PERMANENT.slice() : cls === 'paladin' ? PALADIN_PERMANENT.concat(paladinAuraList(spec, training, level, null, poisons && poisons.aura /* выбор до боя */)) : cls === 'warlock' ? warlockPermanent(level) : cls === 'mage' ? magePermanent(training ? null : spec, level) : cls === 'rogue' ? roguePermanent(level, poisons) : cls === 'druid' ? druidPermanent(spec, level) : []; return training ? extra : toolEffects(cls, spec).concat(extra); }
