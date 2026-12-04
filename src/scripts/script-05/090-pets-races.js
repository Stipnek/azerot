  /* ===== Питомцы (чернокнижник и охотник): отдельное тело в бою, слот отряда не занимает ===== */
  const PETS = {
    imp: { name: 'Бес', icon: '👿', hp: 0.45, atk: 0.9, armor: 0.05, res: 0.25, spd: 104, crit: 0.08, type: 'magic', skills: ['pfireball', 'pfireshield'], auto: { name: 'Огненный залп', icon: '🔥' } },
    voidwalker: { name: 'Демон Бездны', icon: '👹', hp: 1.2, atk: 0.45, armor: 0.30, res: 0.10, spd: 100, crit: 0.05, type: 'phys', skills: ['ptorment', 'pconsume'], auto: { name: 'Удар', icon: '🖐️' } },
    felhunter: { name: 'Охотник Скверны', icon: '🐕', hp: 0.8, atk: 0.75, armor: 0.10, res: 0.30, spd: 106, crit: 0.08, type: 'phys', skills: ['pspelllock', 'pfelbite'], auto: { name: 'Укус', icon: '🦷' } },
    succubus: { name: 'Суккуб', icon: '😈', hp: 0.75, atk: 0.85, armor: 0.08, res: 0.10, spd: 107, crit: 0.10, type: 'magic', skills: ['pseduction', 'plash'], auto: { name: 'Хлыст', icon: '〰️' } },
    wolf: { name: 'Волк', icon: '🐺', hp: 0.9, atk: 0.8, armor: 0.12, res: 0.05, spd: 108, crit: 0.10, type: 'phys', skills: ['pbite', 'phowl'], auto: { name: 'Укус', icon: '🦷' } },
  };
  const PET_AUTO = 0.3, PET_REVIVE = { turns: 3, hp: 0.5 };
  Object.assign(SKILLS, {
    pfireball: { name: 'Огненный шар', icon: '🔥', cd: 2, text: '130% урона цели' },
    pfireshield: { name: 'Огненный щит', icon: '🛡️', cd: 5, text: 'хозяин отражает огнём 30% своей атаки по каждому ударившему, 3 хода' },
    ptorment: { name: 'Мучение', icon: '😡', cd: 2, text: '100% урона и много угрозы' },
    pconsume: { name: 'Пожирание теней', icon: '🌑', cd: 5, text: 'лечит питомца на 30% ХП' },
    pspelllock: { name: 'Блокировка заклинаний', icon: '🚫', cd: 5, text: 'обычный враг не использует умения 2 хода' },
    pfelbite: { name: 'Укус', icon: '🦷', cd: 2, text: '130% урона цели' },
    pseduction: { name: 'Соблазнение', icon: '💋', cd: 6, text: 'обычный враг пропускает 2 хода' },
    plash: { name: 'Бич боли', icon: '〰️', cd: 2, text: '140% урона цели' },
    pbite: { name: 'Укус', icon: '🦷', cd: 2, text: '130% урона цели' },
    phowl: { name: 'Яростный вой', icon: '📢', cd: 6, text: '+8% урона всей группе на 3 хода' },
  });
  /* ===== Расовые способности: у мейна, одна пассивка и (у трёх рас) одна активная с перезарядкой ===== */
  const RACES = {
    human: { name: 'Человек', passive: { name: 'Человеческий дух', icon: '🙏', text: '+3% к наносимому урону и лечению' }, active: 'r_emfh' },
    dwarf: { name: 'Дварф', passive: { name: 'Сопротивление магии', icon: '⛰️', text: '+2% сопротивления магии' }, active: 'r_stoneform' },
    gnome: { name: 'Гном', passive: { name: 'Пытливый ум', icon: '🧠', text: '+2% к главной характеристике класса' }, active: 'r_escape' },
    nelf: { name: 'Ночной эльф', passive: { name: 'Проворство', icon: '🍃', text: '+2% к скорости' }, active: 'r_meld' },
  };
  Object.assign(SKILLS, {
    r_emfh: { name: 'Каждый за себя', icon: '🛡️', cd: 10, text: 'Снимает все эффекты замедления движения и все эффекты, вызывающие потерю контроля над персонажем.' },
    r_stoneform: { name: 'Каменная форма', icon: '🗿', cd: 8, text: 'снимает кровотечения и яды, +10% к броне на 3 хода' },
    r_escape: { name: 'Мастер побега', icon: '🪢', cd: 6, text: 'снимает замедление и обездвиживание' },
    r_meld: { name: 'Слияние с тенью', icon: '👤', cd: 10, text: '+35% к уклонению от ударов врагов на 3 хода' },
  });
  function racialAct(st, h) {
    const r = h.racial; if (!r || h.cd[r]) return;
    const foes = alive(st.enemies); if (!foes.length) return;
    const fromFoe = function (f) { const o = byId(st, f.src); return o && o.side === 'enemy'; };
    const go = function () { h.cd[r] = SKILLS[r].cd; emit(st, { t: 'skill', src: h.id, skill: r }); };
    if (r === 'r_emfh') {
      // WotLK exception: remove existing movement/control effects, never grant immunity.
      const isRacialControl = function (f) { return ['stun', 'root', 'slow', 'silence'].indexOf(f.kind) !== -1; };
      if (h.effects.some(isRacialControl)) { go(); h.effects = h.effects.filter(function (f) { return !isRacialControl(f); }); emit(st, { t: 'buff', tgt: h.id }); }
    } else if (r === 'r_stoneform') {
      if (h.effects.some(function (f) { return f.kind === 'dot' && fromFoe(f); }) || pct(h) < 0.55) { go(); h.effects = h.effects.filter(function (f) { return !(f.kind === 'dot' && fromFoe(f)); }); addEffect(h, { kind: 'armorup', amt: 0.10, turns: 3, src: h.id, name: 'Каменная форма', icon: '🗿' }); emit(st, { t: 'buff', tgt: h.id }); }
    } else if (r === 'r_escape') {
      if (h.effects.some(function (f) { return (f.kind === 'slow' || f.kind === 'root') && fromFoe(f); })) { go(); h.effects = h.effects.filter(function (f) { return !((f.kind === 'slow' || f.kind === 'root') && fromFoe(f)); }); emit(st, { t: 'buff', tgt: h.id }); }
    } else if (r === 'r_meld') {
      if (pct(h) < 0.7) { go(); addEffect(h, { kind: 'dodge', amt: 0.35, turns: 3, src: h.id, name: 'Слияние с тенью', icon: '👤' }); emit(st, { t: 'buff', tgt: h.id }); }
    }
  }
  /* Пассивки, срабатывающие от критического удара героя */
  function onCrit(st, src, tgt, type) {
    const has = function (id) { return src.pids.indexOf(id) !== -1; };
    if (has('deepwounds') && tgt.hp > 0) addEffect(tgt, { kind: 'dot', mult: 0.35, turns: 3, src: src.id, bleed: true, name: 'Глубокие раны', icon: '🩸' });
    if (has('flurry')) addEffect(src, { kind: 'haste', amt: src.flurryAmt || 0.30, turns: 2, src: src.id, name: 'Шквал', icon: '🌪️' });
    if (has('natgrace')) addEffect(src, { kind: 'haste', amt: 0.30, turns: 1, src: src.id, name: 'Благодать природы', icon: '🍃' });
    if (has('vengeance')) { const v = src.effects.find(function (f) { return f.kind === 'veng'; }); if (v) { v.stacks = Math.min(3, v.stacks + 1); v.turns = 3; } else addEffect(src, { kind: 'veng', stacks: 1, turns: 3, src: src.id, name: 'Месть', icon: '😠' }); }
    if (has('primalfury') && src.maxCp) src.cp = Math.min(src.maxCp, src.cp + 1);
    if (has('ignite') && type === 'magic' && tgt.hp > 0) addEffect(tgt, { kind: 'dot', mult: 0.2, turns: 3, src: src.id, name: 'Воспламенение', icon: '🔥' });
  }
  function targetsOf(st) { let hs = alive(st.heroes); const vis = hs.filter(function (h) { return !h.effects.some(function (f) { return f.kind === 'hidden'; }); }); if (vis.length) hs = vis; return hs.concat(st.petTargets ? alive(st.pets || []) : []); }
  function createPet(st, owner, key, spec, f, aura) {
    const d = PETS[key]; if (!d) return null;
    const pb = protoPetBonus(st, owner);
    const maxHp = Math.round(spec.hp * d.hp * f * (1 + (aura.hp || 0)) * (1 + pb));
    const p = { id: 'p' + (st.uid++), side: 'hero', pet: true, owner: owner.id, ownerCls: owner.cls, level: owner.level, cls: 'pet', spec: key, ai: 'pet_' + key, name: d.name, specName: 'питомец', icon: d.icon, role: 'dd',
      maxHp, hp: maxHp, atk: spec.atk * d.atk * f * ATKMUL * (1 + pb), armor: d.armor, res: d.res, spd: d.spd * (1 + (aura.spd || 0)), crit: d.crit + (aura.crit || 0), threatMult: 1, type: d.type, healPow: 0,
      skills: d.skills.slice(), cd: {}, effects: [], tm: st.rnd() * 150, isMain: false, maxMana: 0, mana: 0, oom: false, oomHit: false, maxCp: 0, cp: 0, stats: { dmg: 0, heal: 0, taken: 0 }, dead: false, reviveIn: 0 };
    st.pets.push(p);
    return p;
  }
  function petsTick(st, owner) {
    (st.pets || []).forEach(function (p) {
      if (p.owner !== owner.id || p.gone) return;
      if (p.hp > 0) { p.dead = false; return; }
      if (!p.dead) { p.dead = true; p.reviveIn = PET_REVIVE.turns; log(st, p.name + ' погиб и вернётся через ' + PET_REVIVE.turns + ' хода', 'info'); return; }
      p.reviveIn--;
      if (p.reviveIn <= 0) {
        p.hp = Math.round(p.maxHp * PET_REVIVE.hp); p.dead = false; p.effects = []; p.cd = {};
        emit(st, { t: 'revive', id: p.id }); log(st, p.name + ' возвращается в бой', 'good');
      }
    });
  }
  function petAct(st, p) {
    const foes = alive(st.enemies); if (!foes.length) return;
    const owner = byId(st, p.owner), t = focusEnemy(st);
    const sk = function (s) { return p.skills.indexOf(s) !== -1 && !p.cd[s]; };
    const usep = function (s) { p.cd[s] = SKILLS[s].cd; emit(st, { t: 'skill', src: p.id, skill: s }); };
    const weakest = foes.filter(function (e) { return !e.boss && !e.effects.some(function (f) { return f.kind === 'stun' || f.kind === 'silence'; }); }).sort(function (a, b) { return b.atk - a.atk; })[0];
    const d = PETS[p.spec];
    emit(st, { t: 'auto', src: p.id, name: d.auto.name, icon: d.auto.icon });
    damage(st, p, t, PET_AUTO, { type: d.type, auto: true, threatBonus: p.spec === 'voidwalker' ? 2 : 1 });
    if (!alive(st.enemies).length) return;
    const tt = focusEnemy(st);
    switch (p.spec) {
      case 'imp':
        if (sk('pfireshield') && owner && owner.hp > 0 && pct(owner) < 0.85 && !owner.effects.some(function (f) { return f.kind === 'reflect'; })) { usep('pfireshield'); addEffect(owner, { kind: 'reflect', amt: 0.3, turns: 3, src: p.id, name: 'Огненный щит', icon: '🔥' }); emit(st, { t: 'buff', tgt: owner.id }); return; }
        if (sk('pfireball')) { usep('pfireball'); damage(st, p, tt, 1.3, { type: 'magic' }); }
        return;
      case 'voidwalker':
        if (sk('pconsume') && pct(p) < 0.5) { usep('pconsume'); heal(st, p, p, p.maxHp * 0.3, { noCrit: true }); return; }
        if (sk('ptorment')) { usep('ptorment'); damage(st, p, tt, 1.0, { threatBonus: 3 }); }
        return;
      case 'felhunter':
        if (sk('pspelllock') && weakest) { usep('pspelllock'); addEffect(weakest, { kind: 'silence', turns: 2, src: p.id, name: 'Блокировка заклинаний', icon: '🚫' }); emit(st, { t: 'debuff', tgt: weakest.id }); return; }
        if (sk('pfelbite')) { usep('pfelbite'); damage(st, p, tt, 1.3); }
        return;
      case 'succubus':
        if (sk('pseduction') && weakest) { usep('pseduction'); addEffect(weakest, { kind: 'stun', turns: 2, src: p.id, name: 'Соблазнение', icon: '💋' }); emit(st, { t: 'debuff', tgt: weakest.id }); return; }
        if (sk('plash')) { usep('plash'); damage(st, p, tt, 1.4, { type: 'magic' }); }
        return;
      case 'wolf':
        if (sk('phowl') && owner && owner.hp > 0 && !owner.effects.some(function (f) { return f.kind === 'howl'; })) { usep('phowl'); alive(st.heroes).forEach(function (h) { addEffect(h, { kind: 'howl', turns: 3, src: p.id, name: 'Яростный вой', icon: '📢' }); }); return; }
        if (sk('pbite')) { usep('pbite'); damage(st, p, tt, 1.3); }
        return;
    }
  }

