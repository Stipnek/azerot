  function heroAct(st, h) {
    if (h.cls === 'warrior' && !h.pet && !h.dummy) return warriorTurn(st, h);
    if (h.cls === 'priest' && !h.pet && !h.dummy) return priestTurn(st, h); /* шаг 4: один ИИ жреца (225-priest-classic.js) */
    if (h.cls === 'paladin' && !h.pet && !h.dummy) return paladinTurn(st, h); /* паладин 1.12: один ИИ на все спеки (227-paladin-classic.js) */
    return heroActCore(st, h);
  }
  /* Шаг 3в (владелец 2026-12-03/04, «как в WoW»): кайт дальников на модели дистанции (DISTANCE, 160-enemy-ai.js). Если враг вплотную к дальнику
     и ничем не удержан, дальник своим ходом его удерживает или отходит: маг — Кольцо льда (корни 2 хода всем) или Скачок (отход сразу),
     охотник — Подрезать крылья (замедление), чернокнижник — Страх (обычный враг убегает на 2 хода), друид — Опутывающие корни (обычный враг
     на 2 хода). Удержанного врага дальник покидает бесплатно в начале своего хода (distanceTurn); подойти снова враг может только освободившись. */
  function frostNova(st, h) {
    use(st, h, 'frostnova');
    alive(st.enemies).forEach(function (e) { damage(st, h, e, 0.3, { type: 'magic' }); if (e.hp > 0) { e.tm = Math.max(0, e.tm - 400); addEffect(e, { kind: 'root', turns: 2, src: h.id, name: SKILLS.frostnova.name, icon: SKILLS.frostnova.icon }); } });
    emit(st, { t: 'debuff', tgt: alive(st.enemies).map(function (e) { return e.id; })[0] });
    log(st, h.name + ': «Кольцо льда» сковывает врагов', 'skill');
  }
  function kiteTurn(st, h, sk) {
    if (h.pet || h.dummy || !rangedHero(h)) return false;
    const close = alive(st.enemies).filter(function (e) { return !e.boss && e.near === h.id && e.aggro === h.id && !(e.approach > 0) && !heldByHeroes(e); }) /* владелец 2026-12-05: босса не кайтят — не тратить на него то, что не работает */.sort(function (a, b) { return b.atk - a.atk; });
    if (!close.length) return false;
    const e = close[0];
    if (h.cls === 'mage') {
      if (sk('frostnova') && !shackleUp(st)) { frostNova(st, h); return true; }
      if (sk('blink')) { use(st, h, 'blink'); close.forEach(function (x) { x.near = null; }); emit(st, { t: 'eskill', src: h.id, id: 'retreat', name: 'Отход', icon: '↩️', ids: close.map(function (x) { return x.id; }) }); log(st, h.name + ': «Скачок» — прочь от врагов', 'skill'); return true; }
      return false;
    }
    if (h.cls === 'hunter' && sk('wingclip')) { use(st, h, 'wingclip'); damage(st, h, e, 0.8); if (e.hp > 0) addEffect(e, { kind: 'slow', amt: 0.30, turns: 3, src: h.id, name: SKILLS.wingclip.name, icon: SKILLS.wingclip.icon }); return true; }
    if (h.cls === 'warlock' && sk('fear') && !e.boss && pct(e) > 0.3) { use(st, h, 'fear'); addEffect(e, { kind: 'stun', fear: true, turns: 2, src: h.id, name: SKILLS.fear.name, icon: SKILLS.fear.icon }); emit(st, { t: 'debuff', tgt: e.id }); log(st, e.name + ' в страхе убегает', 'skill'); return true; }
    if (h.cls === 'druid' && sk('entangle') && !e.boss && pct(e) > 0.3) { use(st, h, 'entangle'); addEffect(e, { kind: 'dot', mult: 0.7, turns: 3, src: h.id, skill: 'entangle', name: 'Опутывающие корни', icon: '🌿' }); addEffect(e, { kind: 'stun', turns: 2, src: h.id, name: 'Корни', icon: '🌿' }); emit(st, { t: 'debuff', tgt: e.id }); return true; }
    return false;
  }
  /* Подлечивание не-лекарем (владелец 2026-12-05: «если он не хил, но может хилить … видит, что кто-то проседает, накидывает на него хил,
     чтобы сохранить команду»). Как в Classic, Свет небес у паладина и Целительное прикосновение у друида — с 1 уровня в любом спеке.
     Сила лечения не-лекаря — от силы лечения спека-лекаря ×0,7 (как самолечение жреца Тьмы); жрец подлечивает в priestTurn. */
  /* Владелец 2026-12-09/10: лекарь просчитывает урон до своего следующего хода. Очередь ходов (turnOrder) — до хода лекаря: каждый враг,
     который успеет ходить (не оглушён, не подходит), бьёт свою цель на оценку удара (атака, слабость, броня, стойка, разница уровней, ×margin
     на разброс и криты); тики вражеских DoT на героях. Лечить нужно, если по прогнозу союзник окажется ниже HEAL_AI.pct ХП (щит учтён);
     иначе лекарь бьёт или контролит (жрец, паладин, друид). Порог 50% — вариант по умолчанию (владелец 2026-12-10, «да»). */
  const HEAL_AI = { pct: 0.5, margin: 1.15, look: 24, dpsMana: 0.5 }; /* dpsMana: в отряде лекарь бьёт, только пока маны не меньше половины — остальное бережёт на лечение */
  function enemyHitGuess(st, e, t) {
    const phys = (e.type || 'phys') !== 'magic';
    let a = e.atk * HEAL_AI.margin;
    const wk = e.effects.find(function (f) { return f.kind === 'weak'; }); if (wk) a *= 1 - (wk.amt || 0.15);
    if (phys && e.effects.some(function (f) { return f.kind === 'disarm'; })) a *= 0.6;
    if (phys) a *= 1 - Math.min(0.75, Math.max(0, (t.armorValue ? CLASSIC.armorReduction(armorAfterSunder(t), unitLevel(e)) : 0) + (t.armor || 0))); /* броня Classic, как в damage() */
    if (t.stanceTaken) a *= t.stanceTaken;
    return a;
  }
  function healForecast(st, h) {
    const inc = {}, add = function (id, v) { inc[id] = (inc[id] || 0) + v; };
    const order = turnOrder(st, HEAL_AI.look);
    for (let i = 0; i < order.length; i++) {
      const u = byId(st, order[i]); if (u === h) break; if (!u || u.hp <= 0) continue;
      if (u.side === 'enemy') {
        if (u.effects.some(function (f) { return f.kind === 'stun'; }) || u.approach > 0) continue;
        const t = u.aggro ? byId(st, u.aggro) : null; if (!t || t.hp <= 0 || t.side !== 'hero') continue;
        add(t.id, enemyHitGuess(st, u, t));
      } else u.effects.forEach(function (f) { const src = f.kind === 'dot' && f.src ? byId(st, f.src) : null; if (src && src.side === 'enemy') add(u.id, src.atk * (f.mult || 0.3)); });
    }
    return inc;
  }
  /* Доля ХП союзника к следующему ходу лекаря по прогнозу (щит поглощает). */
  function healAfter(x, inc) { const sh = x.effects.reduce(function (a, f) { return a + (f.kind === 'shield' ? f.amt || 0 : 0); }, 0); return (x.hp + sh - Math.max(0, (inc[x.id] || 0))) / x.maxHp; }
  function healNeedy(st, h, list) { const inc = healForecast(st, h); return list.filter(function (x) { return x.hp > 0 && healAfter(x, inc) < HEAL_AI.pct; }).sort(function (a, b) { return healAfter(a, inc) - healAfter(b, inc); }).map(function (x) { return { x: x, after: healAfter(x, inc), inc: inc[x.id] || 0 }; }); }
  const OFF_HEAL = { pct: 0.4, ddHeal: 0.7, spec: { paladin: 'holy', druid: 'resto' }, mul: { holylight: 2.2, htouch: 1.8 } };
  function offHealSetup(st, opts) {
    st.heroes.forEach(function (h, i) {
      if (h.pet || h.dummy || h.role === 'heal' || h.healPow || !OFF_HEAL.spec[h.cls]) return;
      if (!h.skills.some(function (s) { return OFF_HEAL.mul[s]; })) return;
      const p = opts.party[i] || {};
      h.healPow = heroStats(h.cls, OFF_HEAL.spec[h.cls], h.level, p.statBonuses).rawHeal * OFF_HEAL.ddHeal * (h.primaryMultiplier || 1);
    });
  }
  function offHealAct(st, h, ready) {
    if (h.role === 'heal' || !h.healPow || h.pet || h.dummy || h.cls === 'paladin') return false; /* паладин подлечивает в paladinTurn */
    if (h.cls === 'druid' && h.spec === 'bear' && alive(st.heroes).some(function (a) { return a.role === 'heal' && !a.pet && !a.dummy; })) return false; /* Classic: лечение — вне облика медведя; при лекаре в отряде танк не выходит из облика (владелец 2026-12-13: танк держит врагов своими умениями) */
    const x = alive(st.heroes).filter(function (a) { return !a.dummy && !a.pet; }).sort(function (a, b) { return pct(a) - pct(b); })[0];
    if (!x || pct(x) >= OFF_HEAL.pct) return false;
    const id = Object.keys(OFF_HEAL.mul).find(function (s) { return ready(s); }); if (!id) return false;
    if (!use(st, h, id)) return false;
    heal(st, h, x, h.healPow * OFF_HEAL.mul[id]); return true;
  }
  function heroActCore(st, h) {
    if (h.neutralTraining) return neutralTrainingAct(st,h);
    const foes = alive(st.enemies);
    if (!foes.length) return;
    const multi = foes.length >= 2 && !shackleUp(st); /* площадь — не по оковам */
    const low = lowestAlly(st);
    const t = focusEnemy(st);
    let dt = null; /* цель дота (dotTarget, мультидот) */
    const sk = function (s) {
      if (h.skills.indexOf(s) === -1 || h.cd[s]) return false;
      const c = manaCostOf(h, s);
      if (c && h.maxMana && h.mana < c) { h.oomHit = true; return false; }
      return canPayRage(h, s) && canPayEnergy(h, s);
    };
    if (kiteTurn(st, h, sk)) return;
    if (offHealAct(st, h, sk)) return;

    switch (h.ai) {
      case 'warrior_prot': {
        const T = h.wt || {};
        const looseE = foes.filter(function(e){return e.aggro && e.aggro !== h.id;}).sort(function(a,b){return b.atk-a.atk;})[0];
        const stunE = foes.filter(function(e){return !e.boss && !e.effects.some(function(f){return f.kind==='stun';});}).sort(function(a,b){return b.atk-a.atk;})[0];
        if (sk('wall') && pct(h)<0.4) { if(!use(st,h,'wall'))return;mitig(h,'wall',0.5,3+(T.impwall||0));return; }
        if (sk('taunt') && looseE) { if(!use(st,h,'taunt'))return;doTaunt(st,h,'taunt',looseE);if(T.imptaunt)cdCut(h,'taunt',T.imptaunt);return; }
        if (sk('concussion') && stunE && pct(h)<0.6) { if(!use(st,h,'concussion'))return;addEffect(stunE,{kind:'stun',turns:2,src:h.id,name:'Оглушающий удар',icon:'💫'});emit(st,{t:'debuff',tgt:stunE.id});return; }
        if (multi && h.lastMainRageSkill === 'thunder' && sk('shieldslam')) { if(!use(st,h,'shieldslam'))return;damage(st,h,tankTarget(st,h),1.4,{threatBonus:2,weapon:true,skill:'shieldslam'});return; }
        if (sk('thunder') && multi) { if(!use(st,h,'thunder'))return;aoe(st,h,0.55,{threatBonus:1.5});alive(st.enemies).forEach(function(e){addEffect(e,{kind:'slow',amt:0.10,turns:3,src:h.id,name:'Удар грома',icon:'⚡'});});return; }
        if (sk('shieldslam')) { if(!use(st,h,'shieldslam'))return;damage(st,h,tankTarget(st,h),1.4,{threatBonus:2,weapon:true,skill:'shieldslam'});return; }
        if (h.revengeReady>0 && sk('revenge')) { if(!use(st,h,'revenge'))return;const rt=tankTarget(st,h);damage(st,h,rt,PROT_CFG.revengeMultiplier,{threatBonus:2,weapon:true,skill:'revenge'});if(T.imprevenge&&rt.hp>0&&!rt.boss&&st.rnd()<0.15*T.imprevenge){addEffect(rt,{kind:'stun',turns:2,src:h.id,name:'Улучшенный реванш',icon:'💫'});emit(st,{t:'debuff',tgt:rt.id});}return; }
        if (sk('shieldblock') && !hasEff(h,'sblock') && foes.some(function(e){return e.aggro===h.id;}) && h.rage >= RAGE_COST.shieldblock + (h.skills.indexOf('shieldslam') !== -1 ? RAGE_COST.shieldslam : 0)) { if(!use(st,h,'shieldblock'))return;addEffect(h,{kind:'sblock',charges:1+(T.impshieldblock||0),turns:SHIELD_BLOCK.turns,src:h.id,name:'Блок щитом',icon:'🛡️'});emit(st,{t:'buff',tgt:h.id});return; }
        if (sk('heroicstrike') && h.rage >= RAGE_COST.heroicstrike+PROT_CFG.reserve) { if(!use(st,h,'heroicstrike'))return;damage(st,h,tankTarget(st,h),PROT_CFG.heroicMultiplier,{threatBonus:1.5,weapon:true,skill:'heroicstrike'});return; }
        return;
      }
      case 'warrior_armsproto': armsProtoAct(st, h, t, foes, multi, sk); return;
      case 'warrior_arms': {
        const rendOn = t.effects.some(function (f) { return f.bleed && f.name === 'Кровопускание'; });
        if (sk('execute') && pct(t) < 0.2) { if (!use(st, h, 'execute')) return; damage(st, h, t, 3 * (1 + Math.max(0, h.lastRageSpent - 15) / 85)); return; }
        if (sk('mortal')) { if (!use(st, h, 'mortal')) return; damage(st, h, t, 1.8); if (t.hp > 0) addEffect(t, { kind: 'healred', amt: 0.25, stacks: 1, turns: 3, src: h.id, name: 'Смертельный удар', icon: '💀' }); return; }
        if (sk('cleave') && multi && h.rage >= RAGE_COST.cleave + RAGE_COST.mortal) { if (!use(st, h, 'cleave')) return; damage(st, h, t, 0.8); const o = alive(st.enemies).find(function (e) { return e !== t; }); if (o) damage(st, h, o, 0.8); return; }
        if (sk('rend') && !rendOn && !bleedImmune(t)) { if (!use(st, h, 'rend')) return; addEffect(t, { kind: 'dot', bleed: true, mult: 0.12, turns: 6, src: h.id, name: 'Кровопускание', icon: '🩸' }); emit(st, { t: 'debuff', tgt: t.id }); return; }
        if (sk('slam') && h.rage >= RAGE_COST.slam + 30) { if (!use(st, h, 'slam')) return; damage(st, h, t, 1.0); return; }
        if (sk('heroicstrike') && h.rage >= RAGE_COST.heroicstrike + (h.skills.indexOf('mortal') !== -1 ? RAGE_COST.mortal : 15)) { if (!use(st, h, 'heroicstrike')) return; damage(st, h, t, PROT_CFG.heroicMultiplier); return; }
        return;
      }
      case 'warrior_fury': {
        const howlOn = function (e) { return e.effects.some(function (f) { return f.kind === 'slow' && f.name === 'Пронзительный вой'; }); };
        if (sk('execute') && pct(t) < 0.2) { if (!use(st, h, 'execute')) return; damage(st, h, t, 3 * (1 + Math.max(0, h.lastRageSpent - 15) / 85), { weapon: true, skill: 'execute' }); return; }
        if (sk('deathwish') && h.rage >= RAGE_COST.deathwish + (h.skills.indexOf('bloodthirst') !== -1 ? RAGE_COST.bloodthirst : 0) && !hasEff(h, 'deathwish') && pct(h) >= 0.4) { if (!use(st, h, 'deathwish')) return; addEffect(h, { kind: 'deathwish', turns: 3, src: h.id, name: 'Жажда смерти', icon: '🔥' }); emit(st, { t: 'buff', tgt: h.id }); return; }
        if (sk('piercinghowl') && foes.filter(function (e) { return !e.boss && !howlOn(e); }).length >= 2) { if (!use(st, h, 'piercinghowl')) return; foes.forEach(function (e) { addEffect(e, { kind: 'slow', amt: 0.20, turns: 3, src: h.id, name: 'Пронзительный вой', icon: '📣' }); }); emit(st, { t: 'debuff', tgt: t.id }); return; }
        if (multi && sk('whirlwind')) { if (!use(st, h, 'whirlwind')) return; aoe(st, h, 0.6, { weapon: true, skill: 'whirlwind' }); return; }
        if (sk('bloodthirst')) { if (!use(st, h, 'bloodthirst')) return; damage(st, h, t, 1.6, { weapon: true, skill: 'bloodthirst' }); addEffect(h, { kind: 'btheal', charges: 3, turns: 4, src: h.id, name: 'Кровожадность', icon: '🩸' }); return; }
        if (sk('cleave') && multi && h.rage >= RAGE_COST.cleave + 20) { if (!use(st, h, 'cleave')) return; damage(st, h, t, 0.8, { weapon: true, skill: 'cleave' }); const o = alive(st.enemies).find(function (e) { return e !== t; }); if (o) damage(st, h, o, 0.8, { weapon: true, skill: 'cleave' }); return; }
        if (sk('slam') && h.rage >= RAGE_COST.slam + 30) { if (!use(st, h, 'slam')) return; damage(st, h, t, 1.0, { weapon: true, skill: 'slam' }); return; }
        if (sk('heroicstrike') && h.rage >= RAGE_COST.heroicstrike + (h.skills.indexOf('bloodthirst') !== -1 ? RAGE_COST.bloodthirst : 15)) { if (!use(st, h, 'heroicstrike')) return; damage(st, h, t, PROT_CFG.heroicMultiplier, { weapon: true, skill: 'heroicstrike' }); return; }
        return;
      }
      case 'paladin_holy':
        if (sk('holylight') && low && pct(low) < 0.4) { use(st, h, 'holylight'); heal(st, h, low, h.healPow * 2.2); return; }
        if (sk('divinefavor') && low && pct(low) < 0.6 && !hasEff(h, 'favor')) { use(st, h, 'divinefavor'); addEffect(h, { kind: 'favor', turns: 4, src: h.id, name: 'Божественное одобрение', icon: '🙌' }); emit(st, { t: 'buff', tgt: h.id }); return; }
        const stunT = foes.filter(function (e) { return !e.boss && !e.effects.some(function (f) { return f.kind === 'stun'; }); }).sort(function (a, b) { return b.atk - a.atk; })[0];
        if (sk('hoj') && stunT && low && pct(low) < 0.9) { use(st, h, 'hoj'); addEffect(stunT, { kind: 'stun', turns: 2, src: h.id, name: 'Молот правосудия', icon: '💫' }); emit(st, { t: 'debuff', tgt: stunT.id }); return; }
        if (sk('hshock')) {
          use(st, h, 'hshock');
          if (low && pct(low) < 0.9) heal(st, h, low, h.healPow * 1.1);
          else damage(st, h, t, 1.4, { type: 'magic' });
          return;
        }
        return;
      case 'paladin_prot': {
        const looseE = foes.filter(function (e) { return e.aggro && e.aggro !== h.id; }).sort(function (a, b) { return b.atk - a.atk; })[0];
        if (sk('holyshield') && pct(h) < 0.65 && !h.effects.some(function (f) { return f.kind === 'reflect' && !f.permanent; })) { use(st, h, 'holyshield'); mitig(h, 'holyshield', 0.7, 3); addEffect(h, { kind: 'reflect', amt: 0.3, turns: 3, src: h.id, name: 'Святой щит', icon: '🔰' }); return; }
        if (sk('pjudgement')) { const jt = tankTarget(st, h); use(st, h, 'pjudgement'); damage(st, h, jt, 1.0, { type: 'magic', threatBonus: 1.5 }); if (jt.hp > 0) addEffect(jt, { kind: 'weak', turns: 3, src: h.id, name: 'Правосудие', icon: '⚖️' }); return; }
        const stunT = foes.filter(function (e) { return !e.boss && !e.effects.some(function (f) { return f.kind === 'stun'; }); }).sort(function (a, b) { return b.atk - a.atk; })[0];
        if (sk('hoj') && stunT) { use(st, h, 'hoj'); addEffect(stunT, { kind: 'stun', turns: 2, src: h.id, name: 'Молот правосудия', icon: '💫' }); emit(st, { t: 'debuff', tgt: stunT.id }); return; }
        if (sk('pconsecrate') && !shackleUp(st)) { use(st, h, 'pconsecrate'); aoe(st, h, 0.5, { threatBonus: 1.5 }); return; }
        return;
      }
      case 'paladin_ret': {
        if (sk('hammer') && pct(t) < 0.2) { use(st, h, 'hammer'); damage(st, h, t, 2.8); return; }
        if (sk('seal') && !hasEff(h, 'seal')) { use(st, h, 'seal'); addEffect(h, { kind: 'seal', turns: 4, src: h.id, name: 'Печать повиновения', icon: '📜' }); emit(st, { t: 'buff', tgt: h.id }); return; }
        if (sk('judgement')) { const sl = h.effects.find(function (f) { return f.kind === 'seal'; }); use(st, h, 'judgement'); if (sl) { h.effects = h.effects.filter(function (f) { return f !== sl; }); damage(st, h, t, 1.6 * 1.6, { type: 'magic' }); } else damage(st, h, t, 1.6, { type: 'magic' }); return; }
        const stunR = foes.filter(function (e) { return !e.boss && !e.effects.some(function (f) { return f.kind === 'stun'; }); }).sort(function (a, b) { return b.atk - a.atk; })[0];
        if (sk('hoj') && stunR) { use(st, h, 'hoj'); addEffect(stunR, { kind: 'stun', turns: 2, src: h.id, name: 'Молот правосудия', icon: '💫' }); emit(st, { t: 'debuff', tgt: stunR.id }); return; }
        if (sk('crusader')) { use(st, h, 'crusader'); damage(st, h, t, 1.0); return; }
        return;
      }
      case 'druid_bear': {
        const looseB = foes.filter(function (e) { return e.aggro && e.aggro !== h.id; }).sort(function (a, b) { return b.atk - a.atk; })[0];
        if (sk('regen') && pct(h) < 0.45) { if (!use(st, h, 'regen')) return; heal(st, h, h, h.maxHp * 0.01 * h.lastRageSpent, { noCrit: true }); return; }
        if (sk('roar') && looseB) { if (!use(st, h, 'roar')) return; doTaunt(st, h, 'roar', looseB); return; }
        if (multi && h.lastMainRageSkill !== 'swipe' && sk('swipe')) { if (!use(st, h, 'swipe')) return; aoe(st, h, 0.5, { threatBonus: 1.5 }); return; } /* не хватает ярости на Размах — Трёпка, а не ожидание */
        if (sk('maul')) { if (!use(st, h, 'maul')) return; damage(st, h, tankTarget(st, h), 1.4, { threatBonus: 1.3 }); return; }
        return;
      }
      case 'druid_resto': {
        const stunD = foes.filter(function (e) { return !e.boss && !e.effects.some(function (f) { return f.kind === 'stun'; }); }).sort(function (a, b) { return b.atk - a.atk; })[0];
        if (sk('innervate')) {
          const mt = alive(st.heroes).filter(function (x) { return x.maxMana; }).sort(function (a, b) { return a.mana / a.maxMana - b.mana / b.maxMana; })[0];
          if (mt && mt.mana / mt.maxMana < (mt === h ? 0.4 : 0.5)) { use(st, h, 'innervate'); mt.mana = Math.min(mt.maxMana, mt.mana + mt.maxMana * (mt === h ? 0.2 : 0.5)); emit(st, { t: 'buff', tgt: mt.id }); return; }
        }
        /* Владелец 2026-12-09/10: лечит, если по прогнозу до следующего хода друида кто-то окажется ниже 50% ХП (healNeedy), иначе контролит. */
        const need = healNeedy(st, h, alive(st.heroes).filter(function (x) { return !x.dummy; })), nx = need.length ? need[0] : null;
        if (nx && sk('rejuv') && nx.after >= 0.4 && !hasEff(nx.x, 'hot', h.id)) { use(st, h, 'rejuv'); hot(st, h, nx.x, 'rejuv', h.healPow * 0.5, 3); emit(st, { t: 'buff', tgt: nx.x.id }); return; }
        if (nx && sk('regrowth')) { use(st, h, 'regrowth'); heal(st, h, nx.x, h.healPow * 0.85); hot(st, h, nx.x, 'regrowth', h.healPow * 0.25, 2); return; }
        if (nx && sk('rejuv') && !hasEff(nx.x, 'hot', h.id)) { use(st, h, 'rejuv'); hot(st, h, nx.x, 'rejuv', h.healPow * 0.5, 3); emit(st, { t: 'buff', tgt: nx.x.id }); return; }
        if (sk('entangle') && stunD && !nx) { use(st, h, 'entangle'); addEffect(stunD, { kind: 'dot', mult: 0.7, turns: 3, src: h.id, skill: 'entangle', name: 'Опутывающие корни', icon: '🌿' }); addEffect(stunD, { kind: 'stun', turns: 2, src: h.id, name: 'Корни', icon: '🌿' }); emit(st, { t: 'debuff', tgt: stunD.id }); return; }
        /* Атакующих заклинаний у друида-лекаря нет (бьёт он только автоатакой, она идёт и так): свободный ход — подпитка, как раньше. */
        if (sk('regrowth') && low && pct(low) < 0.8) { use(st, h, 'regrowth'); heal(st, h, low, h.healPow * 0.85); hot(st, h, low, 'regrowth', h.healPow * 0.25, 2); return; }
        if (sk('rejuv')) { const tank = mostTargeted(st), tg = [low, tank].find(function (x) { return x && pct(x) < 0.9 && !hasEff(x, 'hot', h.id); }); if (tg) { use(st, h, 'rejuv'); hot(st, h, tg, 'rejuv', h.healPow * 0.5, 3); emit(st, { t: 'buff', tgt: tg.id }); return; } }
        return;
      }
      case 'druid_balance':
        { const mt = dotTarget(st, h, SKILLS.moonfire.name, 3); if (sk('moonfire') && mt) { use(st, h, 'moonfire'); damage(st, h, mt, 0.35); if (mt.hp > 0) dot(st, h, mt, 'moonfire', 0.4); return; } }
        if (sk('hurricane') && multi) { use(st, h, 'hurricane'); channel(st, h, 'hurricane', function (f) { aoe(st, h, 0.65 * f); }); return; } /* канал по тикам (130) */
        if (sk('starfire')) { use(st, h, 'starfire'); damage(st, h, t, 1.8); return; }
        if (sk('wrath')) { use(st, h, 'wrath'); damage(st, h, t, 1.0); return; }
        return;
      case 'priest_holy': {
        const hurt85 = alive(st.heroes).filter(function (x) { return pct(x) < 0.85; }).length;
        if (sk('prayer') && hurt85 >= 2) { use(st, h, 'prayer'); alive(st.heroes).forEach(function (x) { heal(st, h, x, h.healPow * 0.65); }); return; }
        if (sk('holynova') && !shackleUp(st) && (hurt85 >= 2 || (multi && hurt85 >= 1))) { use(st, h, 'holynova'); alive(st.heroes).forEach(function (x) { heal(st, h, x, h.healPow * 0.4); }); alive(st.enemies).forEach(function (e) { damage(st, h, e, 0.5, { type: 'magic' }); }); return; }
        if (sk('renew') && low && pct(low) < 0.85 && !hasEff(low, 'hot', h.id)) { use(st, h, 'renew'); hot(st, h, low, 'renew', h.healPow * 0.45, 3); heal(st, h, low, h.healPow * 0.45, { hot: true }); return; }
        if (sk('holyfire') && (!low || pct(low) >= 0.7) && !t.effects.some(function (f) { return f.kind === 'dot' && f.name === 'Священный огонь'; })) { use(st, h, 'holyfire'); damage(st, h, t, 2.0, { type: 'magic' }); if (t.hp > 0) addEffect(t, { kind: 'dot', mult: 0.8, turns: 3, src: h.id, skill: 'holyfire', name: 'Священный огонь', icon: '🔥' }); return; }
        return;
      }
      case 'priest_disc': {
        const tank = mostTargeted(st) || low;
        const fearN = foes.filter(function (e) { return !e.boss && !e.effects.some(function (f) { return f.kind === 'stun'; }); });
        if (sk('pscream') && fearN.length && low && pct(low) < 0.6) { use(st, h, 'pscream'); fearN.forEach(function (e) { addEffect(e, { kind: 'stun', turns: 2, src: h.id, name: 'Ментальный крик', icon: '😱' }); }); emit(st, { t: 'debuff', tgt: fearN[0].id }); return; }
        if (sk('pws') && tank && !hasEff(tank, 'shield') && !hasEff(tank, 'weakened')) { use(st, h, 'pws'); addEffect(tank, { kind: 'shield', amt: absorbOf(h, 'pws', Math.round(h.healPow * 1.9 * (h.impwps ? 1.15 : 1))), turns: 3, src: h.id, name: 'Щит', icon: '🔵' }); addEffect(tank, { kind: 'weakened', turns: 3, src: h.id, name: 'Ослабленная душа', icon: '💤' }); emit(st, { t: 'buff', tgt: tank.id }); return; }
        if (sk('powerinf')) { const al = alive(st.heroes).filter(function (x) { return x !== h && x.role === 'dd'; }).sort(function (a, b) { return b.atk - a.atk; })[0] || alive(st.heroes).filter(function (x) { return x !== h; })[0]; if (al && !hasEff(al, 'pi')) { use(st, h, 'powerinf'); addEffect(al, { kind: 'pi', turns: 3, src: h.id, name: 'Придание сил', icon: '🌠' }); emit(st, { t: 'buff', tgt: al.id }); return; } }
        if (sk('smiteh')) { use(st, h, 'smiteh'); damage(st, h, t, 1.2); return; }
        return;
      }
      case 'priest_shadow':
        if (sk('swp') && !t.effects.some(function (f) { return f.kind === 'dot' && f.src === h.id && f.name === 'Слово Тьмы: Боль'; })) { use(st, h, 'swp'); dot(st, h, t, 'swp', 0.5); emit(st, { t: 'debuff', tgt: t.id }); return; }
        if (sk('vampembrace') && !hasEff(h, 'vemb')) { use(st, h, 'vampembrace'); addEffect(h, { kind: 'vemb', turns: 4, src: h.id, name: 'Объятия вампира', icon: '🧛' }); emit(st, { t: 'buff', tgt: h.id }); return; }
        if (sk('mindblast')) { use(st, h, 'mindblast'); damage(st, h, t, 1.7); return; }
        if (sk('mindflay')) { use(st, h, 'mindflay'); channel(st, h, 'mindflay', function (f) { if (t.hp <= 0) return false; damage(st, h, t, 1.2 * f); }); return; }
        return;
      case 'mage_fire': {
        const vf = t.effects.find(function (f) { return f.kind === 'vuln'; });
        if (sk('combustion') && !hasEff(h, 'combust') && pct(t) > 0.3) { use(st, h, 'combustion'); addEffect(h, { kind: 'combust', turns: 3, src: h.id, name: 'Возгорание', icon: '🌋' }); emit(st, { t: 'buff', tgt: h.id }); return; }
        if (sk('fireblast')) { use(st, h, 'fireblast'); damage(st, h, t, 1.6, { type: 'magic' }); return; }
        if (sk('scorch') && (!vf || vf.stacks < 3 || vf.turns <= 1)) { use(st, h, 'scorch'); damage(st, h, t, 0.8, { type: 'magic' }); if (t.hp > 0) { const v = t.effects.find(function (f) { return f.kind === 'vuln'; }); if (v) { v.stacks = Math.min(5, v.stacks + 1); v.turns = 4; } else addEffect(t, { kind: 'vuln', amt: 0.05, stacks: 1, turns: 4, src: h.id, name: 'Уязвимость к магии', icon: '☄️' }); } return; }
        if (sk('fireball')) { use(st, h, 'fireball'); damage(st, h, t, 1.3, { type: 'magic' }); if (t.hp > 0) addEffect(t, { kind: 'dot', mult: 0.3, turns: 3, src: h.id, skill: 'fireball', name: 'Горение', icon: '🔥' }); return; }
        return;
      }
      case 'mage_arcane': {
        if (sk('arcpower') && !hasEff(h, 'arcpow') && pct(t) > 0.3) { use(st, h, 'arcpower'); addEffect(h, { kind: 'arcpow', turns: 3, src: h.id, name: 'Чародейская мощь', icon: '⚡' }); emit(st, { t: 'buff', tgt: h.id }); return; }
        if (sk('pom') && !h.effects.some(function (f) { return f.kind === 'pom'; }) && (sk('missiles') || (sk('arcexplosion') && multi))) { use(st, h, 'pom'); addEffect(h, { kind: 'pom', turns: 4, src: h.id, name: 'Присутствие разума', icon: '🧠' }); emit(st, { t: 'buff', tgt: h.id }); return; }
        if (sk('arcexplosion') && multi) { use(st, h, 'arcexplosion'); aoe(st, h, 0.9, { type: 'magic' }); return; }
        if (sk('missiles')) { use(st, h, 'missiles'); channel(st, h, 'missiles', function (f) { if (t.hp <= 0) return false; damage(st, h, t, 2.0 * f, { type: 'magic' }); }); return; }
        if (sk('arcexplosion') && !shackleUp(st)) { use(st, h, 'arcexplosion'); aoe(st, h, 0.9, { type: 'magic' }); return; }
        return;
      }
      case 'mage_frost': {
        if (sk('icebarrier') && pct(h) < 0.9 && !hasEff(h, 'shield')) { use(st, h, 'icebarrier'); addEffect(h, { kind: 'shield', amt: h.spellBook && h.spellBook.icebarrier && h.spellBook.icebarrier.a ? Math.round(h.spellBook.icebarrier.a.ref * h.atk / h.atkBase) : Math.round(h.maxHp * 0.35), turns: 3, src: h.id, name: 'Ледяная преграда', icon: '🛡️' }); emit(st, { t: 'buff', tgt: h.id }); return; }
        if (sk('frostnova') && multi) { frostNova(st, h); return; }
        if (sk('cone') && multi) { use(st, h, 'cone'); aoe(st, h, 0.6, { type: 'magic' }); alive(st.enemies).forEach(function (e) { addEffect(e, { kind: 'slow', amt: 0.3, turns: 3, src: h.id, name: 'Конус холода', icon: '❄️' }); }); return; }
        if (sk('frostbolt')) { use(st, h, 'frostbolt'); damage(st, h, t, 1.2, { type: 'magic' }); if (t.hp > 0) addEffect(t, { kind: 'slow', amt: 0.2, turns: 3, src: h.id, name: 'Ледяная стрела', icon: '🧊' }); return; }
        return;
      }
      case 'hunter_mm': {
        if (sk('rapidfire') && !hasEff(h, 'haste', h.id) && pct(t) > 0.3) { use(st, h, 'rapidfire'); addEffect(h, { kind: 'haste', amt: 0.40, turns: 3, src: h.id, name: 'Быстрая стрельба', icon: '⏩' }); emit(st, { t: 'buff', tgt: h.id }); return; }
        if (sk('multishot') && multi) { use(st, h, 'multishot'); foes.slice().sort(function (a, b) { return a === t ? -1 : b === t ? 1 : 0; }).slice(0, 3).forEach(function (e) { damage(st, h, e, 0.8); }); return; }
        if (sk('aimed')) { use(st, h, 'aimed'); damage(st, h, t, 2.2); return; }
        if (sk('arcshot')) { use(st, h, 'arcshot'); damage(st, h, t, 1.2, { type: 'magic' }); return; }
        if (sk('steady')) { use(st, h, 'steady'); damage(st, h, t, 1.0); if (t.hp > 0) addEffect(t, { kind: 'slow', amt: 0.2, turns: 2, src: h.id, name: 'Оглушающий выстрел', icon: '💫' }); return; }
        return;
      }
      case 'hunter_bm': {
        const pet = (st.pets || []).find(function (p) { return p.owner === h.id && p.hp > 0; });
        if (sk('bwrath') && pet && !pet.effects.some(function (f) { return f.kind === 'bwrath'; })) { use(st, h, 'bwrath'); addEffect(pet, { kind: 'bwrath', turns: 3, src: h.id, name: 'Звериный гнев', icon: '😤' }); emit(st, { t: 'buff', tgt: pet.id }); return; }
        if (sk('intimidation') && pet && !t.boss && !t.effects.some(function (f) { return f.kind === 'stun'; })) { use(st, h, 'intimidation'); addEffect(t, { kind: 'stun', turns: 2, src: pet.id, name: 'Устрашение', icon: '💢' }); emit(st, { t: 'debuff', tgt: t.id }); log(st, pet.name + ' оглушает ' + t.name, 'skill'); return; }
        if (sk('scorpid') && !t.effects.some(function (f) { return f.kind === 'miss'; })) { use(st, h, 'scorpid'); damage(st, h, t, 0.5); if (t.hp > 0) { addEffect(t, { kind: 'miss', amt: 0.30, turns: 3, src: h.id, name: 'Укус скорпида', icon: '🦂' }); emit(st, { t: 'debuff', tgt: t.id }); } return; }
        if (sk('arcshot')) { use(st, h, 'arcshot'); damage(st, h, t, 1.2, { type: 'magic' }); return; }
        if (sk('steady')) { use(st, h, 'steady'); damage(st, h, t, 1.0); if (t.hp > 0) addEffect(t, { kind: 'slow', amt: 0.2, turns: 2, src: h.id, name: 'Оглушающий выстрел', icon: '💫' }); return; }
        return;
      }
      case 'hunter_surv': {
        const myDot = function (nm) { return t.effects.some(function (f) { return f.kind === 'dot' && f.name === nm && f.src === h.id; }); };
        if (sk('immotrap') && (multi || pct(t) > 0.5)) { use(st, h, 'immotrap'); foes.forEach(function (e) { addEffect(e, { kind: 'dot', mult: 0.35, turns: 3, src: h.id, skill: 'immotrap', name: 'Огненная ловушка', icon: '🔥' }); }); emit(st, { t: 'debuff', tgt: t.id }); return; }
        if (sk('serpent') && (dt = dotTarget(st, h, 'Укус змеи', 5))) { use(st, h, 'serpent'); damage(st, h, dt, 0.4); if (dt.hp > 0) { addEffect(dt, { kind: 'dot', mult: 0.3, turns: 5, src: h.id, skill: 'serpent', name: 'Укус змеи', icon: '🐍' }); emit(st, { t: 'debuff', tgt: dt.id }); } return; }
        if (sk('wingclip') && !t.boss && !t.effects.some(function (f) { return f.kind === 'slow' && f.src === h.id; })) { use(st, h, 'wingclip'); damage(st, h, t, 0.8); if (t.hp > 0) addEffect(t, { kind: 'slow', amt: 0.30, turns: 3, src: h.id, name: 'Подрезать крылья', icon: '🪽' }); return; }
        if (sk('raptor')) { use(st, h, 'raptor'); damage(st, h, t, 1.5); return; }
        if (sk('steady')) { use(st, h, 'steady'); damage(st, h, t, 1.0); if (t.hp > 0) addEffect(t, { kind: 'slow', amt: 0.2, turns: 2, src: h.id, name: 'Оглушающий выстрел', icon: '💫' }); return; }
        return;
      }
      case 'rogue_combat': {
        const rk = function () { if (h.pids && h.pids.indexOf('ruthless') !== -1 && st.rnd() < 0.6) h.cp = 1; };
        if (h.cp >= 4 && energyBlocked(h, 'sliceanddice') && !h.effects.some(function (f) { return f.kind === 'haste' && f.name === 'Мясорубка'; })) return;
        if (sk('sliceanddice') && h.cp >= 4 && !h.effects.some(function (f) { return f.kind === 'haste' && f.name === 'Мясорубка'; })) { const n = h.cp; if (!use(st, h, 'sliceanddice')) return; h.cp = 0; addEffect(h, { kind: 'haste', amt: 0.30, turns: 2 + n, src: h.id, name: 'Мясорубка', icon: '🌀' }); emit(st, { t: 'buff', tgt: h.id }); return; }
        if (sk('eviscerate') && (h.cp >= 5 || (h.cp >= 3 && pct(t) < 0.25))) { const n = h.cp; if (!use(st, h, 'eviscerate')) return; h.cp = 0; damage(st, h, t, 0.5 + 0.4 * n); rk(); return; }
        if (h.cp >= 5 && energyBlocked(h, 'eviscerate')) return;
        if (sk('flurry') && multi) { if (!use(st, h, 'flurry')) return; h.cp = Math.min(h.maxCp, h.cp + 1); addEffect(h, { kind: 'haste', amt: 0.25, turns: 3, src: h.id, name: 'Шквал клинков', icon: '🌪️' }); [t].concat(foes.filter(function (e) { return e !== t; })).slice(0, 2).forEach(function (e) { damage(st, h, e, 0.9); }); return; }
        if (!sk('sinister')) return;
        if (!use(st, h, 'sinister')) return; h.cp = Math.min(h.maxCp, h.cp + 1); damage(st, h, t, 1.3); return;
      }
      case 'rogue_assn': {
        const rk = function () { if (h.pids && h.pids.indexOf('ruthless') !== -1 && st.rnd() < 0.6) h.cp = 1; };
        const rup = t.effects.some(function (f) { return f.kind === 'dot' && f.name === 'Разрыв' && f.src === h.id; });
        const pz = t.effects.find(function (f) { return f.kind === 'dot' && f.name === 'Смертельный яд' && f.src === h.id; });
        if (sk('coldblood') && !h.effects.some(function (f) { return f.kind === 'coldblood'; }) && pct(t) > 0.3) { if (!use(st, h, 'coldblood')) return; addEffect(h, { kind: 'coldblood', turns: 99, src: h.id, name: 'Холодная кровь', icon: '🥶' }); emit(st, { t: 'buff', tgt: h.id }); return; }
        const ruptureNow = h.cp >= 3 && !rup && !bleedImmune(t) && pct(t) > 0.4, evisNow = h.skills.indexOf('eviscerate') !== -1 && (h.cp >= 5 || (rup && h.cp >= 4) || (h.cp >= 2 && pct(t) < 0.25));
        if (ruptureNow && energyBlocked(h, 'rupture')) return;
        if (!ruptureNow && evisNow && energyBlocked(h, 'eviscerate')) return;
        if (!ruptureNow && evisNow && sk('eviscerate')) { const n = h.cp; if (!use(st, h, 'eviscerate')) return; h.cp = 0; damage(st, h, t, 0.5 + 0.4 * n); rk(); return; }
        if (sk('rupture') && !bleedImmune(t) && (ruptureNow || (h.cp >= 5 && h.skills.indexOf('eviscerate') === -1))) { const n = h.cp; if (!use(st, h, 'rupture')) return; h.cp = 0; addEffect(t, { kind: 'dot', mult: 0.25, turns: 3 + n, src: h.id, bleed: true, name: 'Разрыв', icon: '💉' }); emit(st, { t: 'debuff', tgt: t.id }); rk(); return; }
        if (sk('deadlypoison') && (!pz || pz.stacks < 5 || pz.turns <= 1)) { if (!use(st, h, 'deadlypoison')) return; if (pz) { pz.stacks = Math.min(5, pz.stacks + 1); pz.turns = 4; pz.mult = 0.12 * pz.stacks; } else addEffect(t, { kind: 'dot', mult: 0.12, stacks: 1, turns: 4, src: h.id, name: 'Смертельный яд', icon: '☠️' }); emit(st, { t: 'debuff', tgt: t.id }); return; }
        if (!sk('backstab')) return;
        if (!use(st, h, 'backstab')) return; h.cp = Math.min(h.maxCp, h.cp + 1); damage(st, h, t, 1.5); return;
      }
      case 'rogue_subt': {
        const hid = h.effects.some(function (f) { return f.kind === 'hidden'; });
        const pid = function (id) { return h.pids && h.pids.indexOf(id) !== -1; };
        if (hid && sk('ambush')) { if (!use(st, h, 'ambush')) return; h.cp = Math.min(h.maxCp, h.cp + 2 + (pid('initiative') ? 1 : 0)); damage(st, h, t, 3.0 * (pid('opportunity') ? 1.2 : 1)); return; }
        if (h.cp >= 3 && energyBlocked(h, 'eviscerate')) return;
        if (sk('eviscerate') && h.cp >= 3) { const n = h.cp; if (!use(st, h, 'eviscerate')) return; h.cp = 0; damage(st, h, t, 0.5 + 0.4 * n); return; }
        if (!hid && sk('vanish')) { if (!use(st, h, 'vanish')) return; foes.forEach(function (e) { if (e.threat) e.threat[h.id] = 0; }); addEffect(h, { kind: 'hidden', turns: 999, src: h.id, name: 'Скрытность', icon: '🥷' }); emit(st, { t: 'buff', tgt: h.id }); return; }
        if (!hid && sk('preparation') && !sk('vanish')) { if (!use(st, h, 'preparation')) return; Object.keys(h.cd).forEach(function (k) { if (k !== 'preparation') h.cd[k] = 0; }); return; }
        if (!hid && sk('sinister')) { if (!use(st, h, 'sinister')) return; h.cp = Math.min(h.maxCp, h.cp + 1); damage(st, h, t, 1.3); return; }
        return;
      }
      case 'druid_cat': {
        const ripOn = t.effects.some(function (f) { return f.bleed && f.name === 'Разорвать'; });
        const rakeOn = t.effects.some(function (f) { return f.bleed && f.name === 'Глубокая рана'; });
        if (h.cp >= 3 && (ripOn || h.cp >= 4 || pct(t) < 0.4) && energyBlocked(h, 'bite')) return;
        if (h.cp >= 3 && sk('bite') && (ripOn || h.cp >= 4 || pct(t) < 0.4)) { const n = h.cp; if (!use(st, h, 'bite')) return; h.cp = 0; damage(st, h, t, 0.8 + 0.7 * n); return; }
        if (sk('rip') && h.cp >= 3 && !ripOn && !bleedImmune(t)) { const n = h.cp; if (!use(st, h, 'rip')) return; h.cp = 0; addEffect(t, { kind: 'dot', bleed: true, mult: 0.10 * n, turns: 6, src: h.id, name: 'Разорвать', icon: '🦷' }); emit(st, { t: 'debuff', tgt: t.id }); return; }
        if (sk('rake') && !rakeOn && !bleedImmune(t)) { if (!use(st, h, 'rake')) return; h.cp = Math.min(h.maxCp, h.cp + 1); damage(st, h, t, 0.4); if (t.hp > 0) { addEffect(t, { kind: 'dot', bleed: true, mult: 0.35, turns: 4, src: h.id, name: 'Глубокая рана', icon: '🥀' }); emit(st, { t: 'debuff', tgt: t.id }); } return; }
        if (sk('shred')) { if (!use(st, h, 'shred')) return; h.cp = Math.min(h.maxCp, h.cp + 1); damage(st, h, t, 1.5); return; }
        return;
      }
      case 'warlock_aff': {
        const myDot = function (nm) { return t.effects.some(function (f) { return f.kind === 'dot' && f.name === nm && f.src === h.id; }); };
        if (sk('deathcoil') && ((low && pct(low) < 0.6) || pct(h) < 0.6)) { use(st, h, 'deathcoil'); const dd = damage(st, h, t, 1.0, { type: 'magic' }); if (dd) heal(st, h, h, dd, { noCrit: true }); if (!t.boss && t.hp > 0) { addEffect(t, { kind: 'stun', turns: 2, src: h.id, name: 'Лик смерти', icon: '😱' }); emit(st, { t: 'debuff', tgt: t.id }); } return; }
        if (sk('corruption') && (dt = dotTarget(st, h, 'Порча', 5))) { use(st, h, 'corruption'); addEffect(dt, { kind: 'dot', mult: 0.3, turns: 5, src: h.id, skill: 'corruption', name: 'Порча', icon: '☠️' }); emit(st, { t: 'debuff', tgt: dt.id }); return; }
        if (sk('agony') && (dt = dotTarget(st, h, 'Проклятие агонии', 4))) { use(st, h, 'agony'); addEffect(dt, { kind: 'dot', ramp: [0.2, 0.3, 0.4, 0.5], turns: 4, src: h.id, skill: 'agony', name: 'Проклятие агонии', icon: '🥀' }); emit(st, { t: 'debuff', tgt: dt.id }); return; }
        if (!sk('shadowbolt')) return;
        const nfb = h.effects.find(function (f) { return f.kind === 'nfb'; }); if (nfb) h.effects = h.effects.filter(function (f) { return f !== nfb; });
        use(st, h, 'shadowbolt'); damage(st, h, t, 1.3 * (nfb ? 1.6 : 1), { type: 'magic' }); return;
      }
      case 'warlock_demo': {
        const myDot = function (nm) { return t.effects.some(function (f) { return f.kind === 'dot' && f.name === nm && f.src === h.id; }); };
        const mine = (st.pets || []).filter(function (p) { return p.owner === h.id && !p.gone; }), dead = mine.find(function (p) { return p.hp <= 0; }), live = mine.find(function (p) { return p.hp > 0; });
        if (sk('feldom') && dead) { use(st, h, 'feldom'); dead.hp = dead.maxHp; dead.dead = false; dead.effects = []; dead.cd = {}; emit(st, { t: 'revive', id: dead.id }); log(st, dead.name + ' возвращается по Господству Скверны', 'good'); return; }
        if (sk('demonarmor') && pct(h) < 0.85 && !h.effects.some(function (f) { return f.kind === 'hot' && f.name === 'Демонический доспех'; })) { use(st, h, 'demonarmor'); hot(st, h, h, 'demonarmor', h.maxHp * 0.03, 4); emit(st, { t: 'buff', tgt: h.id }); return; }
        if (sk('feldom') && live && !live.effects.some(function (f) { return f.kind === 'feldom'; })) { use(st, h, 'feldom'); addEffect(live, { kind: 'feldom', turns: 3, src: h.id, name: 'Господство Скверны', icon: '👿' }); emit(st, { t: 'buff', tgt: live.id }); return; }
        if (sk('corruption') && (dt = dotTarget(st, h, 'Порча', 5))) { use(st, h, 'corruption'); addEffect(dt, { kind: 'dot', mult: 0.3, turns: 5, src: h.id, skill: 'corruption', name: 'Порча', icon: '☠️' }); emit(st, { t: 'debuff', tgt: dt.id }); return; }
        if (!sk('shadowbolt')) return;
        use(st, h, 'shadowbolt'); damage(st, h, t, 1.3, { type: 'magic' }); return;
      }
      case 'warlock_destro': {
        const imo = t.effects.find(function (f) { return f.kind === 'dot' && f.name === 'Жертвенный огонь' && f.src === h.id; });
        { const it = dotTarget(st, h, 'Жертвенный огонь', 5); if (sk('immolate') && it) { use(st, h, 'immolate'); damage(st, h, it, 0.7, { type: 'magic' }); if (it.hp > 0) { addEffect(it, { kind: 'dot', mult: 0.25, turns: 5, src: h.id, skill: 'immolate', name: 'Жертвенный огонь', icon: '🕯️' }); emit(st, { t: 'debuff', tgt: it.id }); } return; } }
        if (sk('conflag') && imo) { use(st, h, 'conflag'); t.effects = t.effects.filter(function (f) { return f !== imo; }); damage(st, h, t, 2.2, { type: 'magic' }); return; }
        if (sk('shadowburn')) { use(st, h, 'shadowburn'); damage(st, h, t, 1.8, { type: 'magic' }); return; }
        if (!sk('searing')) return;
        use(st, h, 'searing'); damage(st, h, t, 1.1, { type: 'magic', critBonus: 0.10 }); return;
      }
    }
  }

