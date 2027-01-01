  /* ===== Ульты именных легенд (владелец 2026-12-30): раз за бой, с первой звезды, только у восьми героев HERO_NAMES_LEG (script-06/010); обычный
     герой, поднятый до легендарного повторами, ульты не имеет. partyArg передаёт legend: true. Само умение — наше (в Classic героев-спутников нет),
     звери и их числа — Classic; «Воскрешение» — ульта Утера в Warcraft III, «Большая охота» — имя наше. Применяет сам герой в свой ход; мана не тратится, занимает общую перезарядку. «Воскрешение» читается 10 с, как «Искупление» Classic: удары задерживают, оглушение и немота сбивают,
     сбитое не потрачено — Утер начинает заново (решение владельца 2026-12-30).
     Каждая: when(st, h) — цель или повод (null — ещё рано), run(st, h, что вернул when). */
  const ULTIMATE = Object.freeze({
    fallSec: 1, /* секунд после гибели, прежде чем Утер поднимает: смерть успевает случиться на экране */
    raise: 0.5, /* Утер: доля здоровья и маны поднятого — наше: 65–500 здоровья «Искупления» Classic вне боя хватает, а в бою это один удар */
    riseSec: 1.5, /* Утер: секунд от гибели последнего до подъёма всего отряда — смерть видно на экране */
    beastDmg: 0.75, beasts: Object.freeze(['st_tiger', 'st_shadowmaw', 'st_lashtail']) /* звери заданий Экспедиции Эрнестуэя в Тернистой долине: тигр, пантера, ящер */,
    storm: 2.5, stormWait: 4, stormBoss: Object.freeze({ pack: 4, wait: 25, slow: 0.25, secs: 5 }), /* slow, secs — «Окоченение» Classic (6136): между ударами +25% времени, 5 с */
    /* Джайна: во сколько раз буря сильнее «Снежной бури» её уровня; секунд боя танку, чтобы собрать врагов */
    stars: 2, starsHurt: 0.7, /* Тиранда: во сколько раз звезда сильнее «Звёздных осколков»; пока кто-то ниже этой доли здоровья — лечит */
    /* Инфернал (1122, 22703, 19483, 20153 — spell_template VMaNGOS 1.12): каст 2 с, при падении 200 урона огнём и оглушение 2 с, затем 25 огнём всем вокруг раз в 2 с.
       Урон — для 50 уровня существа 89; на уровне боя — во столько же раз меньше, во сколько меньше его удар. */
    infernal: Object.freeze({ cast: 2, fall: 200, stun: 2, burn: 25, every: 2, level: 50 }),
    /* Магни: «Avatar» Classic (19135): урон и броня +50% на 15 с, рост больше; получаемый урон — как у «Глухой обороны» (871): −75%. */
    avatar: Object.freeze({ secs: 15, dealt: 1.5, armor: 0.5, taken: 0.25, hurt: 0.7 }),
    shade: Object.freeze({ blow: 4, wait: 4 }), /* Матиас: удар — «Внезапный удар» (Ambush) его уровня, во столько раз сильнее и всегда крит */
    treants: 3 /* Фандрал: древни-союзники (5806; «Summon Treant Allies» 20702 зовёт двух, они служат, пока их не отпустят) */
  });
  /* Звуки ульт — SPELL, MIX и LATER в scripts/build_classic_spell_sounds.py: заклинания Classic; у «Аватары» — звук воина из более поздней версии (владелец 2026-12-31). */
  Object.assign(SKILLS, {
    ultraise: { name: 'Воскрешение', icon: '✨', cd: 0, cast: CLASSIC_SPELLS.redemption.ranks[0].cast, text: 'Павший союзник встает с половиной здоровья и маны. А если пал весь отряд, встают все, раз за поход.' },
    ulthunt: { name: 'Большая охота', icon: '🐅', cd: 0, text: 'Тигр, пантера и ящер из Тернистой долины дерутся за отряд до конца боя.' },
    ultstorm: { name: 'Ледяная буря', icon: '🌨️', cd: 0, rankOf: 'blizzard', text: 'Бьет всех в 2,5 раза сильнее «Снежной бури» и держит врагов замороженными. Боссы лишь бьют реже.' },
    ultstars: { name: 'Звездопад', icon: '🌠', cd: 0, rankOf: 'starshards', text: 'Звезды 6 секунд падают на всех врагов.' },
    ultinfernal: { name: 'Инфернал', icon: '☄️', cd: 0, cast: ULTIMATE.infernal.cast, text: 'Инфернал падает с неба, оглушает врагов, потом дерется за отряд и обжигает всех вокруг.' },
    ultavatar: { name: 'Аватара', icon: '🗿', cd: 0, text: 'На 15 с урон и броня +50%, а получаемый урон меньше на 75%.' },
    ultshade: { name: 'Удар из тени', icon: '🗡️', cd: 0, text: 'Исчезает и бьет самого крепкого врага вчетверо сильнее «Внезапного удара», всегда крит.' },
    ultgrove: { name: 'Сила природы', icon: '🌳', cd: 0, text: 'Три древня дерутся за отряд до конца боя.' }
  });
  /* Сколько именных легенд берут в подземелье или рейд: одна на пятёрку (владелец 2027-01-01: «одной легендой на инст», 10 человек — 2, 25 — 5, 40 — 8). */
  function legendLimit(size) { return Math.max(1, Math.floor(size / 5)); }
  Object.assign(SKILL_SCHOOL, { ultstorm: 'frost', ultstars: 'arcane', ultinfernal: 'shadow' });
  SKILL_SCHOOL.ultraise = 'holy'; /* немота и прерывание врага (165) сбивают каст, как любое заклинание Света */
  const ULTIMATES = {
    'paladin:holy': { skill: 'ultraise', when: function (st) { return ultFallen(st); }, run: ultRaise,
      say: 'Как только в бою пал союзник: танк, потом ты, потом лекарь, потом остальные. Читает 10 секунд и в это время не лечит; оглушение и немота сбивают заклинание, тогда начинает заново. Если пал весь отряд вместе с ним, через полторы секунды встают все: в подземелье раз за поход, на задании раз за бой.', classic: 'Искупление паладина поднимает павшего только вне боя.' },
    'hunter:mm': { skill: 'ulthunt', when: function (st) { return alive(st.enemies).length ? true : null; }, run: ultHunt,
      say: 'В начале боя.', classic: 'Хеминг Эрнестуэй — охотник на крупную дичь: его экспедиция в Тернистой долине дает задания на тигров, пантер и ящеров.' },
    'mage:frost': { skill: 'ultstorm', when: function (st) { return stormTime(st) || null; }, run: ultStorm,
      say: 'Когда танк собрал двух и больше врагов. На боссе ждет его подмогу, но не дольше 25 секунд. Удары укорачивают бурю, оглушение и немота обрывают.', classic: '«Снежная буря» мага: канал 8 секунд, бьет всех в области; без талантов врагов не держит.' },
    'priest:holy': { skill: 'ultstars', when: function (st) { return ultPack(st) && !alive(st.heroes).some(function (u) { return !u.dummy && pct(u) < ULTIMATE.starsHurt; }) || null; }, run: ultStars,
      say: 'Против двух и больше врагов или босса, пока никого не надо лечить. Удары по ней укорачивают звездопад, оглушение и немота обрывают.', classic: '«Звездные осколки» жрицы ночных эльфов: тайная магия по одной цели 6 секунд.' },
    'warlock:destro': { skill: 'ultinfernal', when: function (st) { return alive(st.enemies).length ? true : null; }, run: ultInfernal,
      say: 'В начале боя. Читает 2 секунды; оглушение и немота сбивают заклинание, тогда начинает заново.', classic: '«Инфернал» чернокнижника с 50 уровня: падает, оглушает врагов на 2 секунды и служит 5 минут, раз в час.' },
    'warrior:prot': { skill: 'ultavatar', when: function (st, h) { return alive(st.enemies).length && (pct(h) < ULTIMATE.avatar.hurt || alive(st.enemies).some(function (e) { return e.boss && e.aggro === h.id; })) || null; }, run: ultAvatar,
      say: 'Когда у него меньше 70% здоровья или его бьет босс.', classic: '«Аватара» есть у существ: урон и броня +50% на 15 секунд.' },
    'rogue:subt': { skill: 'ultshade', when: function (st, h) { return st.sec >= ULTIMATE.shade.wait && alive(st.enemies).filter(function (e) { return !heldOff(e) && !foeOutOfReach(h, e, {}, 'phys'); }).sort(function (a, b) { return !!b.boss - !!a.boss || b.hp - a.hp; })[0] || null; }, run: ultShade,
      say: 'Когда танк уже держит врагов: по боссу или самому крепкому.', classic: '«Исчезновение» и «Внезапный удар» разбойника — два разных умения.' },
    'druid:balance': { skill: 'ultgrove', when: function (st) { return alive(st.enemies).length ? true : null; }, run: ultGrove,
      say: 'В начале боя.', classic: '«Призыв древней-союзников» есть у существ: двое дерутся за призвавшего.' }
  };
  function ultimateOf(cls, spec) { return ULTIMATES[cls + ':' + spec] || null; }
  function ultimateUse(st, h) {
    const u = h.legend && !h.ultUsed && ultimateOf(h.cls, h.spec), mine = u && h.casting && h.casting.skill === u.skill;
    if (!u || h.hp <= 0 || stunned(h) || h.cd[u.skill] > 0 || mine && !h.castReady) return;
    const what = u.when(st, h); if (!what) { if (mine) castDrop(h); return; }
    if (h.casting && !mine) castDrop(h); if (h.chan) chanStop(st, h); /* лекарь читает заклинание за заклинанием: ради ульты бросает начатое, как игрок */
    if (h.clock >= TURN_SEC - 1e-9) return;
    try { if (!use(st, h, u.skill)) return; } catch (x) { if (x !== CAST_HOLD) throw x; log(st, h.name + ' читает «' + SKILLS[u.skill].name + '»', 'info'); return; } /* каст кончится в другом ходу; сбитый — начнёт заново */
    h.ultUsed = true; u.run(st, h, what);
  }
  function ultFallen(st) {
    const rank = function (u) { return u.role === 'tank' ? 0 : u.isMain ? 1 : u.role === 'heal' ? 2 : 3; };
    st.heroes.forEach(function (u) { u.fallen = u.hp > 0 ? 0 : (u.fallen || 0) + 1; }); /* ходов Утера с гибели */
    return st.heroes.filter(function (u) { return u.fallen > ULTIMATE.fallSec / TURN_SEC && !u.dummy; }).sort(function (a, b) { return rank(a) - rank(b); })[0] || null;
  }
  /* Буря против босса: пока рядом с ним меньше pack врагов, ждёт подмогу до bossWait — иначе её нечем заморозить (замер на Ван Клифе). */
  function stormTime(st) {
    const l = alive(st.enemies), N = ULTIMATE.stormBoss; if (st.sec < ULTIMATE.stormWait || !ultPack(st)) return false;
    return !l.some(function (e) { return e.boss; }) || l.length >= N.pack || st.sec >= N.wait;
  }
  function ultRaise(st, h, u) {
    raiseHero(st, u, Math.round(u.maxHp * ULTIMATE.raise), Math.round((u.maxMana || 0) * ULTIMATE.raise));
    emit(st, { t: 'buff', tgt: u.id }); /* свет на поднятом */
    log(st, h.name + ': «' + SKILLS.ultraise.name + '» — ' + u.name + ' снова в бою', 'good');
  }
  /* Гибель всего отряда (владелец 2027-01-01: «поднимает всю пати, если она умирает, один раз за заход», «защита от вайпа»): бой не проигран, враги
     остаются какими были. Тратится отдельно от Воскрешения одного; в подземелье — на весь поход (massRaiseUsed: usedOf, 180, и запись похода). */
  function ultRising(st) {
    if (st.riseAt !== undefined) return true;
    const h = st.heroes.find(function (u) { return u.legend && !u.massRaiseUsed && (ultimateOf(u.cls, u.spec) || {}).skill === 'ultraise'; }); if (!h) return false;
    h.massRaiseUsed = true; st.riseBy = h.id; st.riseAt = battleSec(st) + ULTIMATE.riseSec; return true;
  }
  /* Ход бойца, пока отряд лежит: ждёт; в свою секунду все встают. */
  function ultRiseWait(st) {
    if (st.riseAt === undefined) return false; if (battleSec(st) < st.riseAt) return true;
    const by = byId(st, st.riseBy); delete st.riseAt;
    st.heroes.forEach(function (u) { if (u.hp > 0 || u.dummy) return; if (u.casting) castDrop(u); raiseHero(st, u, Math.round(u.maxHp * ULTIMATE.raise), Math.round((u.maxMana || 0) * ULTIMATE.raise)); });
    emit(st, { t: 'skill', src: by.id, skill: 'ultraise' }); st.heroes.forEach(function (u) { if (!u.dummy) emit(st, { t: 'buff', tgt: u.id }); });
    log(st, by.name + ': «' + SKILLS.ultraise.name + '» — весь отряд снова в бою', 'good');
    st.enemies.forEach(function (e) { if (e.hp > 0) refreshAggro(st, e); }); return true;
  }
  /* Звери — тела питомца охотника уровня хозяина (createPet, 090; у всех семейств тело одно, модификаторы — кошки), с Укусом и Когтями, без Рыка: врагов держит танк.
     called — позванный: не питомец хозяина (hunterPet, 228) — его не лечат и не воскрешают. */
  function ultHunt(st, h) {
    ULTIMATE.beasts.forEach(function (key) {
      const p = createPet(st, h, 'cat'); p.called = key; p.name = ENEMIES[key].name; p.skills = p.skills.filter(function (s) { return s === 'pbite' || s === 'pclaw'; }); delete p.prowl; p.petDmg = ULTIMATE.beastDmg;
    });
    emit(st, { t: 'call', src: h.id }); log(st, h.name + ': «' + SKILLS.ulthunt.name + '» — тигр, пантера и ящер вступают в бой', 'good');
  }
  function ultPack(st) { const l = alive(st.enemies).filter(function (e) { return !heldOff(e); }); return l.length >= 2 || l.some(function (e) { return e.boss; }); }
  /* Канал по всем врагам: доля ранга своего заклинания Classic, усиленная power; each — что ещё тик делает с врагом. Контроль, который снимает урон, буря не трогает. */
  function ultRain(st, h, skill, power, each) {
    const like = SKILLS[skill].rankOf, part = CLASSIC_SPELL_PARTS[like].d;
    channel(st, h, skill, function (f) {
      const l = alive(st.enemies).filter(function (e) { return !heldOff(e); }); if (!l.length) return false;
      l.forEach(function (e) { damage(st, h, e, part * f * power, { type: 'magic', skill: like, noCrit: true, periodic: true }); if (each && e.hp > 0) each(e); });
    });
  }
  function ultStorm(st, h) {
    log(st, h.name + ': «' + SKILLS.ultstorm.name + '» замораживает врагов', 'good');
    ultRain(st, h, 'ultstorm', ULTIMATE.storm, function (e) {
      if (e.boss) { const N = ULTIMATE.stormBoss; addEffect(e, { kind: 'atkslow', amt: N.slow, sec: N.secs, magic: true, src: h.id, name: 'Окоченение', icon: '❄️' }); return; }
      addEffect(e, { kind: 'stun', frozen: true, sec: castSeconds(h, 'ultstorm') / chanTicks(h, 'ultstorm') + TURN_SEC, src: h.id, name: SKILLS.ultstorm.name, icon: SKILLS.ultstorm.icon }); emit(st, { t: 'debuff', tgt: e.id });
    }); /* держит от тика до тика: оборвалась буря — враги свободны */
  }
  function ultStars(st, h) { log(st, h.name + ': «' + SKILLS.ultstars.name + '» — звёзды падают на всех врагов', 'good'); ultRain(st, h, 'ultstars', ULTIMATE.stars); }
  /* Инфернал — существо 89 Classic на уровне хозяина (CLASSIC.creatureInFight: здоровье, броня и удар), без умений питомцев; служит до конца боя (Classic — 5 минут). */
  function ultInfernal(st, h) {
    const N = ULTIMATE.infernal, k = CLASSIC.creatureInFight('infernal', h.level).perTurn / CLASSIC.creatureInFight('infernal', N.level).perTurn;
    callCreature(st, h, 'infernal', SKILLS.ultinfernal.name, SKILLS.ultinfernal.icon).burn = { amt: N.burn * k, every: N.every, left: N.every };
    emit(st, { t: 'call', src: h.id }); log(st, h.name + ': «' + SKILLS.ultinfernal.name + '» падает на врагов', 'good');
    alive(st.enemies).forEach(function (e) {
      if (heldOff(e)) return; damage(st, h, e, 1, { type: 'magic', skill: 'ultinfernal', flat: N.fall * k, school: 'fire', noCrit: true });
      if (e.hp > 0 && !stunImmune(e)) { addEffect(e, { kind: 'stun', sec: stunSecs(e, N.stun, 'control'), src: h.id, name: SKILLS.ultinfernal.name, icon: SKILLS.ultinfernal.icon }); emit(st, { t: 'debuff', tgt: e.id }); }
    });
  }
  function ultAvatar(st, h) {
    const N = ULTIMATE.avatar, s = SKILLS.ultavatar, base = { sec: N.secs, src: h.id, name: s.name, icon: s.icon };
    addEffect(h, Object.assign({ kind: 'avatar', amt: N.dealt }, base)); addEffect(h, Object.assign({ kind: 'armorup', amt: N.armor }, base)); addEffect(h, Object.assign({ kind: 'wall', mult: N.taken }, base));
    emit(st, { t: 'buff', tgt: h.id }); log(st, h.name + ': «' + s.name + '»', 'good');
  }
  /* Исчез (угрозы нет), ударил из незаметности и снова не на виду, пока не ударит. */
  function ultShade(st, h, t) {
    const before = t.hp; heroHide(h, 'vanish'); log(st, h.name + ': «' + SKILLS.ultshade.name + '» — ' + t.name, 'good');
    damage(st, h, t, ULTIMATE.shade.blow, { type: 'phys', skill: 'ambush', critBonus: 1, noMiss: true, noDodge: true });
    st.enemies.forEach(function (e) { if (e.threat) e.threat[h.id] = 0; }); if (t.hp < before) heroHide(h, 'vanish'); alive(st.enemies).forEach(function (e) { refreshAggro(st, e); });
  }
  /* Существо Classic на уровне хозяина вместо тела питомца: здоровье, броня и удар — CLASSIC.creatureInFight, без умений питомцев. */
  function callCreature(st, h, key, name, icon) {
    const c = CLASSIC.creatureInFight(key, h.level), p = createPet(st, h, 'voidwalker');
    return Object.assign(p, { called: key, name: name, icon: icon, skills: [], maxHp: c.health, hp: c.health, armorValue: c.armor, atk: c.perTurn, attackTime: c.attackTime, spellSpread: (c.maxDamage - c.minDamage) / (c.maxDamage + c.minDamage) });
  }
  function ultGrove(st, h) {
    for (let i = 0; i < ULTIMATE.treants; i++) callCreature(st, h, 'treant', 'Древень', SKILLS.ultgrove.icon);
    emit(st, { t: 'call', src: h.id }); log(st, h.name + ': «' + SKILLS.ultgrove.name + '» — три древня вступают в бой', 'good');
  }
  function calledBurn(st, p) {
    const b = p.burn; if (p.hp <= 0 || stunned(p)) return; b.left -= TURN_SEC; if (b.left > 1e-9) return; b.left += b.every;
    alive(st.enemies).forEach(function (e) { if (!heldOff(e)) damage(st, p, e, 1, { type: 'magic', flat: b.amt, school: 'fire', noCrit: true, periodic: true }); });
  }
