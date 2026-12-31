  /* ===== Питомцы (чернокнижник и охотник): отдельное тело в бою, слот отряда не занимает =====
     Э7, шаг К2: тело питомца — Classic 1.12 на уровне хозяина (CLASSIC.pet, src/core/classic-stats.js: pet_levelstats MaNGOS Zero —
     бес 416, демон Бездны 1860, суккуб 1863, охотник Скверны 417, питомец охотника — запись 1): здоровье, мана, броня (+2 × ловкость),
     сила атаки и удары за ход (6 с / время атаки 2,0 с), крит и уклонение 5% как у существа. Заклинания — ранги Classic уровня питомца
     (CLASSIC.petSpellRank, src/generated/classic-pets.json); ниже уровня первого ранга заклинания у питомца нет. Ход питомца — те же 6 с:
     мгновенное заклинание занимает 1,5 с общей перезарядки и не прерывает ударов, каст забирает свои секунды у ударов; перезарядка Classic
     в ходах — вверх (12 с = 2 хода). Тип: imp — заклинатель (Огненная стрела, ближнего боя нет: держится на расстоянии), остальные — ближний бой. */
  const PETS = {
    imp: { name: 'Бес', icon: '👿', type: 'magic', skills: ['pfireball', 'pfireshield', 'pbloodpact'], auto: { name: 'Огненная стрела', icon: '🔥' } },
    voidwalker: { name: 'Демон Бездны', icon: '👹', type: 'phys', skills: ['ptorment', 'psuffering', 'pconsume', 'psacrifice'], auto: { name: AUTO_NAME.melee, icon: '🖐️' } },
    felhunter: { name: 'Охотник Скверны', icon: '🐕', type: 'phys', skills: ['ptainted', 'pspelllock'], auto: { name: AUTO_NAME.melee, icon: '🦷' } },
    succubus: { name: 'Суккуб', icon: '😈', type: 'phys', skills: ['pseduction', 'plash'], auto: { name: AUTO_NAME.melee, icon: '〰️' } },
    /* Питомцы охотника (владелец 2026-12-17, PET-01): четыре семейства 1.12 с умениями своей линии навыков Classic (Рывок и Пикирование —
       только скорость бега, в автобое без дела). Тело одно (pet_levelstats 1), модификаторы семейства — classic-pets.json, mods. */
    turtle: { name: 'Черепаха', icon: '🐢', type: 'phys', hunter: true, skills: ['pgrowl', 'pbite', 'pshell'], auto: { name: AUTO_NAME.melee, icon: '🦷' } },
    cat: { name: 'Кошка', icon: '🐈', type: 'phys', hunter: true, skills: ['pgrowl', 'pbite', 'pclaw', 'pprowl'], auto: { name: AUTO_NAME.melee, icon: '🦷' } },
    wolf: { name: 'Волк', icon: '🐺', type: 'phys', hunter: true, skills: ['pgrowl', 'pbite', 'phowl'], auto: { name: AUTO_NAME.melee, icon: '🦷' } },
    owl: { name: 'Сова', icon: '🦉', type: 'phys', hunter: true, skills: ['pgrowl', 'pclaw', 'pscreech'], auto: { name: AUTO_NAME.melee, icon: '🦷' } },
  };
  const PET_GCD = 1.5;
  /* Уровень, с которого питомец есть: классовый квест Classic, дающий призыв (quest_template; бес 1, демон Бездны 10, суккуб 20,
     охотник Скверны 30, приручение охотника 10). Выбор демона ограничен им (владелец 2026-12-16), квесты на демонов — потом (PLAN). */
  Object.keys(PETS).forEach(function (k) { PETS[k].level = CLASSIC.petSummonLevel(k); });
  function petCd(skill) { const r = CLASSIC.petSpellRank(skill, CLASSIC.MAX_LEVEL); return Math.ceil(r.cd / CLASSIC.TURN_SECONDS); } /* перезарядка у всех рангов одна */
  Object.assign(SKILLS, {
    pfireball: { name: 'Огненная стрела', icon: '🔥', cd: petCd('pfireball'), text: 'Огонь: урон ранга Classic, каст 2 с, пока есть мана' },
    pfireshield: { name: 'Огненный щит', icon: '🛡️', cd: petCd('pfireshield'), text: 'На хозяине 3 мин: каждый удар ближнего боя по нему наносит ударившему урон огнём ранга (с 14 ур.)' },
    pbloodpact: { name: 'Кровавый договор', icon: '🩸', cd: petCd('pbloodpact'), text: 'Отряд: +выносливость ранга Classic, пока бес жив; без маны и хода (с 4 ур.)' },
    ptorment: { name: 'Мучение', icon: '😡', cd: petCd('ptorment'), text: 'Угроза ранга Classic по врагу, что бьёт не танка; без урона (с 10 ур.)' },
    psuffering: { name: 'Страдание', icon: '😖', cd: petCd('psuffering'), text: 'Угроза ранга Classic по всем врагам, что бьют не танка; без урона (с 24 ур.)' },
    pconsume: { name: 'Поглощение теней', icon: '🌑', cd: petCd('pconsume'), text: 'Канал 10 с: лечит себя на ранг Classic; в бою — когда меньше половины ХП (с 18 ур.)' },
    psacrifice: { name: 'Жертвоприношение', icon: '🛡️', cd: petCd('psacrifice'), text: 'Демон гибнет, хозяину — щит ранга Classic на 30 с; под щитом урон не сбивает заклинания (с 16 ур.)' },
    pspelllock: { name: 'Запрет чар', icon: '🚫', cd: petCd('pspelllock'), text: 'Немота на 3 с (с 36 ур.)' },
    ptainted: { name: 'Порченая кровь', icon: '🩸', cd: petCd('ptainted'), text: 'На себя на 1 мин: ударивший вплотную теряет силу атаки ранга на 10 с, до 5 раз (с 32 ур.)' },
    pseduction: { name: 'Соблазн', icon: '💋', cd: petCd('pseduction'), text: 'Гуманоид не действует 15 с, урон снимает (с 26 ур.)' },
    plash: { name: 'Плеть боли', icon: '〰️', cd: petCd('plash'), text: 'Урон тьмой ранга Classic (с 20 ур.)' },
    pbite: { name: 'Укус', icon: '🦷', cd: petCd('pbite'), text: 'Урон ранга Classic, 35 ед. концентрации' },
    pgrowl: { name: 'Рык', icon: '🐾', cd: petCd('pgrowl'), text: 'Угроза ранга Classic по врагу, что бьёт не танка; без урона, 15 ед. концентрации' },
    phowl: { name: 'Неистовый вой', icon: '📢', cd: petCd('phowl'), text: 'Отряд: следующий физический удар +урон ранга, 10 с (с 10 ур.)' },
    pclaw: { name: 'Когти', icon: '🐾', cd: petCd('pclaw'), text: 'Урон ранга Classic, 25 ед. концентрации, без перезарядки' },
    pprowl: { name: 'Крадущийся зверь', icon: '🐈', cd: petCd('pprowl'), text: 'До боя: первая атака из незаметности +20/35/50% урона по рангу (с 30 ур.)' },
    pshell: { name: 'Панцирный щит', icon: '🐢', cd: petCd('pshell'), text: 'Получаемый урон −50%, атаки на 43% реже, 12 с; когда меньше половины ХП (с 20 ур.)' },
    pscreech: { name: 'Визг', icon: '🦉', cd: petCd('pscreech'), text: 'Урон ранга цели и −сила атаки ранга врагам вплотную к сове на 4 с (с 8 ур.)' },
  });
  /* ===== Расовые способности: пассивки Classic 1.12 (числа — RACE_BONUS, 060, и RACE_RESIST, 205; скорость огонька — core/spirit.js) и одна активная с перезарядкой =====
     Чему в игре нет места: Дипломатия и Внимательность людей, Поиск сокровищ дворфов, Инженерное дело гномов, пассивная часть Слияния с тенью (docs/PLAN.md, «Адаптации Classic»). */
  const RACES = {
    human: { name: 'Человек', passives: [
      { id: 'humanspirit', name: 'Человеческий дух', icon: '🙏', text: '+5% к духу' },
      { id: 'swordspec', name: 'Специализация на владении мечами', icon: '⚔️', text: '+5 к навыку мечей и двуручных мечей: реже промах, чаще крит' },
      { id: 'macespec', name: 'Специализация на ударном оружии', icon: '🔨', text: '+5 к навыку одноручного и двуручного дробящего оружия: реже промах, чаще крит' }], active: 'r_emfh' },
    dwarf: { name: 'Дварф', passives: [
      { id: 'frostresistance', name: 'Сопротивление магии льда', icon: '❄️', text: '+10 к сопротивлению магии льда' },
      { id: 'gunspec', name: 'Специализация по стрелковому оружию', icon: '🔫', text: '+5 к навыку огнестрельного оружия: реже промах, чаще крит' }], active: 'r_stoneform' },
    gnome: { name: 'Гном', passives: [
      { id: 'expansivemind', name: 'Пытливый ум', icon: '🧠', text: '+5% к интеллекту' },
      { id: 'arcaneresistance', name: 'Сопротивление тайной магии', icon: '🔮', text: '+10 к сопротивлению тайной магии' }], active: 'r_escape' },
    nelf: { name: 'Ночной эльф', passives: [
      { id: 'quickness', name: 'Расторопность', icon: '🍃', text: '+1% к уклонению' },
      { id: 'natureresistance', name: 'Сопротивление силам природы', icon: '🌿', text: '+10 к сопротивлению силам природы' },
      { id: 'wispspirit', name: 'Дух огонька', icon: '✨', text: 'После смерти — огонёк: бежит к телу на 50% быстрее' }], active: 'r_meld' },
  };
  Object.assign(SKILLS, {
    r_emfh: { name: 'Каждый за себя', icon: '🛡️', cd: 10, text: 'Снимает все эффекты замедления движения и все эффекты, вызывающие потерю контроля над персонажем.' },
    r_stoneform: { name: 'Каменная форма', icon: '🗿', cd: 30, text: 'Снимает яды, болезни и кровотечения и не пускает новые, +10% к броне на 8 с' },
    r_escape: { name: 'Мастер побега', icon: '🪢', cd: 10, text: 'Снимает замедление и обездвиживание' },
    r_meld: { name: 'Слияние с тенью', icon: '👤', cd: 2, text: 'Начинает бой незаметным: до первого действия враги выбирают других' },
  });
  /* Слияние с тенью (20580, Classic): незаметность вне боя, пока эльф стоит на месте; в бою не применяется. Стоящий эльф начинает бой
     невидимым и открывается первым же своим ходом. Танк не прячется — он встречает врага; без видимого союзника прятаться не за кем
     (враги пришли к самому эльфу). У разбойника и кошки — своя незаметность (222). */
  function meldSetup(st) {
    const can = function (h) { return h.racial === 'r_meld' && h.role !== 'tank' && !h.seen && !heroHidden(h); };
    if (!alive(st.heroes).some(function (h) { return !h.dummy && !can(h) && !heroHidden(h); })) return;
    alive(st.heroes).forEach(function (h) { if (!h.dummy && can(h)) addEffect(h, { kind: 'hidden', meld: true, turns: 999, permanent: true, desc: 'Враги не выбирают его целью, пока он не начал действовать', src: h.id, name: SKILLS.r_meld.name, icon: SKILLS.r_meld.icon }); });
  }
  const STONEFORM = Object.freeze({ armor: 0.10, secs: 8 }); /* 20594: время действия — SpellDuration 31, вместе с невосприимчивостью */
  function fromFoe(f) { return String(f.src || '').charAt(0) !== 'h'; }
  function stoneEnds(f) { return !!(f.poison || f.disease || f.bleed) && fromFoe(f); }
  /* Что снимает Мастер побега (20589, SPELL_EFFECT_DISPEL_MECHANIC: корни и замедление): snare — заклинание с механикой замедления (Замедляющий яд). */
  function escapeEnds(f) { return (f.kind === 'root' || f.kind === 'slow' || f.snare) && fromFoe(f); }
  /* Стоит ли тратить на это действие: корни мешают лишь тому, кто не достаёт до врага; медленные удары — тому, кто бьёт оружием. */
  function escapeWorth(h, f) { return escapeEnds(f) && (f.kind === 'root' ? !f.inMelee : f.kind !== 'atkslow' || h.type !== 'magic') && !(f.sec <= GCD.base); }
  function racialAct(st, h) {
    const r = h.racial; if (!r || h.cd[r]) return;
    if (r === 'r_meld') { h.effects = h.effects.filter(function (f) { return !f.meld; }); return; } /* любое действие снимает Слияние с тенью */
    if (!alive(st.enemies).length) return;
    const drop = function (ends) { h.effects = h.effects.filter(function (f) { return !ends(f); }); emit(st, { t: 'buff', tgt: h.id }); };
    if (r === 'r_emfh') {
      /* «Каждый за себя» — не Classic: оставлено людям решением владельца 2026-12-31 (docs/PLAN.md). */
      const isRacialControl = function (f) { return ['stun', 'root', 'slow', 'silence'].indexOf(f.kind) !== -1; };
      if (h.effects.some(isRacialControl)) { h.cd[r] = SKILLS[r].cd * ROUND_TURNS; emit(st, { t: 'skill', src: h.id, skill: r }); drop(isRacialControl); }
      return;
    }
    /* Остальные — обычные умения Classic: ждут конца каста и общей перезарядки, занимают время хода (use). Оглушённому, превращённому и напуганному
       недоступны (Spell::CheckCasterAuras); Каменная форма — кроме случая, когда само оглушение она и снимает (яд). */
    const held = h.effects.filter(function (f) { return f.kind === 'stun'; });
    if (h.chan || h.casting && h.castReady !== r || turnLeft(h) <= 1e-9 || stunned(h) && !(r === 'r_stoneform' && held.length && held.every(stoneEnds))) return;
    if (r === 'r_stoneform') {
      const at = h.clock || 0;
      if (!h.effects.some(function (f) { return stoneEnds(f) && !(f.sec <= GCD.base); }) || !use(st, h, r)) return;
      drop(stoneEnds); addEffect(h, { kind: 'armorup', stone: true, /* 8 с — с нажатия, общая перезарядка идёт внутри */ amt: STONEFORM.armor, sec: STONEFORM.secs - ((h.clock || 0) - at), src: h.id, name: SKILLS[r].name, icon: SKILLS[r].icon });
    } else if (r === 'r_escape' && (h.castReady === r || h.effects.some(function (f) { return escapeWorth(h, f); }))) {
      try { if (!use(st, h, r)) return; } catch (x) { if (x !== CAST_HOLD) throw x; return; } /* чтение 0,5 с — ход целиком */
      drop(escapeEnds);
    }
  }
  /* Пассивки, срабатывающие от критического удара героя */
  /* Шквал воина (12966…12970): после крита 3 следующих белых удара быстрее, 15 с. Белые удары хода приходят одним событием, поэтому их
     число считается по одному: каждый удар тратит заряд, а свой крит возвращает все три. Ответ — во сколько раз больше ударов за secs. */
  const FLURRY = Object.freeze({ swings: 3, secs: 15 });
  function flurrySwings(st, h, secs) {
    const c = h.classic; if (!h.flurryAmt || !c || c.form || !(secs > 0)) return 1;
    const every = mainSpeed(h) * swingSlowOf(h) / (c.off ? 2 : 1); let left = hasEff(h, 'flurry') ? h.flurryLeft || 0 : 0, t = 0, n = 0;
    while (t < secs) {
      const step = every / (left > 0 ? 1 + h.flurryAmt : 1); n += Math.min(1, (secs - t) / step); t += step;
      left = st.rnd() < (h.crit || 0) ? FLURRY.swings : Math.max(0, left - 1);
    }
    h.flurryLeft = left; if (!left) h.effects = h.effects.filter(function (f) { return f.kind !== 'flurry'; });
    return n * every / secs;
  }
  function onCrit(st, src, tgt, type) {
    const has = function (id) { return src.pids.indexOf(id) !== -1; };
    if (has('deepwounds') && tgt.hp > 0) addEffect(tgt, { kind: 'dot', mult: 0.35, turns: 3, src: src.id, bleed: true, name: 'Глубокие раны', icon: '🩸' });
    if (has('flurry')) { src.flurryLeft = FLURRY.swings; addEffect(src, { kind: 'flurry', sec: FLURRY.secs, desc: 'Белые удары на ' + Math.round((src.flurryAmt || 0.30) * 100) + '% чаще: следующие 3 удара', src: src.id, name: 'Шквал', icon: '🌪️' }); }
    if (has('vengeance')) { const v = src.effects.find(function (f) { return f.kind === 'veng'; }); if (v) { v.stacks = Math.min(3, v.stacks + 1); v.turns = 3; } else addEffect(src, { kind: 'veng', stacks: 1, turns: 3, src: src.id, name: 'Месть', icon: '😠' }); }
    if (has('primalfury') && src.maxCp) src.cp = Math.min(src.maxCp, src.cp + 1);
  }
  function targetsOf(st) { let hs = alive(st.heroes); const own = hs.filter(function (h) { return !heroCharm(h); }); if (own.length || st.petTargets && alive(st.pets || []).length) hs = own; /* подчинённого врагом героя враги не бьют (165) */ const vis = hs.filter(function (h) { return !h.effects.some(function (f) { return f.kind === 'hidden'; }); }); if (vis.length) hs = vis; return hs.concat(st.petTargets ? alive(st.pets || []) : []); }
  /* Тело питомца на уровне хозяина (CLASSIC.pet). atk — средний урон ближнего боя за ход, как у врага; разброс — от мин. до макс. удара. */
  function createPet(st, owner, key) {
    const d = PETS[key]; if (!d) return null;
    const pb = protoPetBonus(st, owner), b = CLASSIC.pet(key, owner.level), focus = !!d.hunter;
    const maxHp = Math.round(b.health * (1 + pb));
    const p = { id: 'p' + (st.uid++), side: 'hero', pet: true, owner: owner.id, ownerCls: owner.cls, level: owner.level, cls: 'pet', spec: key, ai: 'pet_' + key, name: d.name, specName: 'питомец', icon: d.icon, role: 'dd',
      maxHp, hp: maxHp, atk: b.perTurn * (1 + pb), spellSpread: (b.maxDamage - b.minDamage) / (b.maxDamage + b.minDamage), armor: 0, armorValue: b.armor, healSpread: 0 /* тики Поглощения теней ровные, как в Classic */, dodgeBase: CLASSIC.CREATURE_AVOIDANCE.dodge / 100,
      spd: HERO_SPEED, crit: CLASSIC.CREATURE_AVOIDANCE.crit / 100, threatMult: 1, type: d.type, healPow: 0, attackTime: b.attackTime, body: b,
      pwType: focus ? 'focus' : 'mana', maxPw: focus ? CLASSIC.PET_REGEN.focusMax : b.mana, pw: focus ? CLASSIC.PET_REGEN.focusMax : b.mana, baseMana: b.mana,
      skills: d.skills.filter(function (s) { return CLASSIC.petSpellRank(s, owner.level); }), cd: {}, effects: [], tm: st.rnd() * TM_ROLL, isMain: false, maxMana: 0, mana: 0, oom: false, oomHit: false, maxCp: 0, cp: 0, stats: { dmg: 0, heal: 0, taken: 0 }, dead: false };
    const pr = d.skills.indexOf('pprowl') !== -1 && CLASSIC.petSpellRank('pprowl', owner.level); if (pr) p.prowl = pr.pct; /* Крадущийся зверь включён до боя (24450…) */
    st.pets.push(p);
    return p;
  }
  function petsTick(st, owner) {
    (st.pets || []).forEach(function (p) {
      if (p.owner !== owner.id || p.gone) return;
      if (p.hp > 0) { p.dead = false; return; }
      if (p.dead) return;
      /* Classic 1.12: погибшего питомца охотника возвращает Воскрешение питомца (982, 228), демона — призыв чернокнижника в бою (229). */
      p.dead = true; delete p.channel; if (owner.soulLink) warlockUnlink(owner, p); log(st, p.name + ' погиб', 'info'); /* Связку души рвёт и kill (120) — сразу; здесь — для смерти мимо kill */
    });
  }
  function petRoll(st, r, lv) { const lo = CLASSIC.rankAmount(r.min, lv), hi = CLASSIC.rankAmount(r.max, lv); return lo + st.rnd() * (hi - lo); }
  function petCost(p, r) { return r.costPct ? Math.round(p.baseMana * r.costPct / 100) : r.cost; }
  /* Ход питомца: 6 с. Сначала запас маны или концентрации за ход (CLASSIC.petManaPerTurn / petFocusPerTurn), затем заклинания по приоритету,
     пока хватает секунд хода (каст или 1,5 с общей перезарядки), затем удары ближнего боя за секунды, не занятые кастом. */
  function petAct(st, p) {
    const foes = alive(st.enemies); if (!foes.length) return;
    const owner = byId(st, p.owner), lv = p.level, d = PETS[p.spec];
    p.pw = Math.min(p.maxPw, p.pw + (p.pwType === 'focus' ? CLASSIC.petFocusPerTurn() * (p.focusMul || 1) : CLASSIC.petManaPerTurn(p.body.stats.spi))); /* focusMul — Звериная дисциплина охотника (228) */
    if (p.debt === undefined) { const lead = p.spec === 'imp' && CLASSIC.petSpellRank('pfireball', lv); p.debt = lead ? Math.max(0, lead.cast - ((p.castCut && p.castCut.pfireball) || 0)) : 0; } /* бес: огненная стрела прилетает в конце каста */
    /* Оглушение, страх и овца врага: питомец стоит, замах тем временем подходит, канал сорван; кончились посреди хода — действует с этого места, как герой (130). */
    const T = CLASSIC.TURN_SECONDS, held = stunned(p) ? 1 : stunCover(p);
    if (held > 0) delete p.channel;
    if (held >= 1) {
      p.debt = Math.max(0, p.debt - T); p.castDebt = Math.max(0, (p.castDebt || 0) - T); p.swingIn = Math.max(0, (p.swingIn || 0) - T);
      const why = p.effects.find(function (f) { return f.kind === 'stun' && (f.fear || f.pacify); }), what = !why ? 'Оглушён' : why.fear ? 'В страхе' : 'Овца';
      emit(st, { t: 'eskill', src: p.id, id: 'stun', name: what, icon: !why ? '💫' : why.fear ? '😱' : '🐑' }); lostLog(st, p, what.toLowerCase()); return;
    }
    p.lostWhy = null;
    if (held > 0) p.swingIn = Math.max(p.swingIn || 0, held * T);
    let left = Math.min(T - p.debt, (1 - held) * T), casting = Math.max(0, p.castDebt || 0); p.debt = p.castDebt = 0;
    const settle = function () { p.debt = Math.max(0, -left); p.castDebt = Math.max(0, casting - CLASSIC.TURN_SECONDS); };
    const rankOf = function (s) { return p.skills.indexOf(s) !== -1 && !p.cd[s] ? CLASSIC.petSpellRank(s, lv) : null; };
    /* Таланты чернокнижника на демона (229, warlockClassicSetup): skillMul — сила умения, castCut и cdCut — секунды каста и перезарядки. */
    const M = function (s) { return (p.skillMul && p.skillMul[s]) || 1; };
    const usep = function (s, r) {
      const cast = r ? Math.max(0, r.cast - ((p.castCut && p.castCut[s]) || 0)) : 0, t = Math.max(PET_GCD, cast) / (1 + (p.haste || 0)); if (left <= 1e-9) return false; /* haste — Улучшенное порабощение демона (229) */
      if (r) { const c = petCost(p, r); if (p.pw < c) return false; p.pw -= c; }
      left -= t; if (cast) casting += cast / (1 + (p.haste || 0));
      const cut = p.cdCut && p.cdCut[s]; p.cd[s] = cut && r && r.cd ? Math.ceil(Math.max(0, r.cd - cut) / CLASSIC.TURN_SECONDS) : SKILLS[s].cd; emit(st, { t: 'skill', src: p.id, skill: s }); return true;
    };
    const target = function () { return focusEnemy(st) || alive(st.enemies)[0]; };
    /* Модификатор урона семейства (1.12) — на любой урон питомца; Крадущийся зверь — +% к первой атаке боя. */
    const fam = (1 + (p.body.mods ? p.body.mods.dmg : 0) / 100) * (d.hunter ? CLASSIC.HUNTER_PET_HAPPY : 1); /* счастливый питомец охотника — ×1,25 ко всему урону (warcraft.wiki.gg «Happiness»), белые удары — в теле (classic-stats.js) */
    const prowl = function () { const m = p.prowl ? 1 + p.prowl / 100 : 1; delete p.prowl; return m; };
    const spell = function (s, r, t, type) { if (t && t.hp > 0) damage(st, p, t, 1, { type: type, skill: s, flat: petRoll(st, r, lv) * fam * prowl() * M(s) }); };
    const free = function (e) { return !e.boss && !e.effects.some(function (f) { return f.kind === 'stun' || f.kind === 'silence'; }); };
    /* Угроза питомца (Мучение, Страдание демона Бездны; Рык питомца охотника) — число ранга Classic, не принудительный таунт. Владелец 2026-12-17:
       в отряде с танком питомец не срывает агро с танка (как в Classic, где в группе их выключают) — берёт только врагов, что бьют не танка;
       без танка питомец и есть танк. Первым — враг, что бьёт хозяина, затем сильнейший. */
    const onTank = function (e) { const a = e.aggro && byId(st, e.aggro); return !!(a && a.role === 'tank' && !a.pet && a.hp > 0); };
    const loose = foes.filter(function (e) { return e.aggro !== p.id && !onTank(e) && !e.mcAgg; }); /* mcAgg — врага держит подконтрольный (225) */
    const taunt = function (s, r, list) { if (usep(s, r)) list.forEach(function (e) { addThreat(e, p, r.threat * M(s)); refreshAggro(st, e); emit(st, { t: 'debuff', tgt: e.id }); }); };
    const pick = function (list) { return list.filter(function (e) { return owner && e.aggro === owner.id; })[0] || list.slice().sort(function (a, b) { return b.atk - a.atk; })[0]; };
    switch (p.spec) {
      case 'imp': {
        let r = rankOf('pfireshield');
        if (r && owner && owner.hp > 0 && !owner.effects.some(function (f) { return f.kind === 'reflect' && f.src === p.id; }) && usep('pfireshield', r)) {
          addEffect(owner, { kind: 'reflect', flat: CLASSIC.rankAmount(r.min, lv) * M('pfireshield'), dtype: 'magic', school: 'fire', meleeOnly: true, sec: r.secs, src: p.id, name: SKILLS.pfireshield.name, icon: SKILLS.pfireshield.icon }); emit(st, { t: 'buff', tgt: owner.id });
        }
        r = rankOf('pfireball');
        while (r && alive(st.enemies).length && usep('pfireball', r)) spell('pfireball', r, target(), 'magic');
        settle(); return; /* бес не бьёт вплотную: держится на расстоянии и кастует (Classic) */
      }
      case 'voidwalker': {
        const gift = rankOf('psacrifice'); if (gift && warlockGive(st, owner, p, gift)) return; /* демон отдан: щит хозяину (229) */
        /* Поглощение теней (владелец 2026-12-16, вариант 2): в Classic — только вне боя; у нас и в бою, когда здоровья меньше половины.
           Числа ранга Classic: канал 10 с, тик раз в 2 с, мана один раз в начале; канал идёт через ходы, урон его не сбивает. */
        const cs = rankOf('pconsume');
        if (!p.channel && cs && p.hp < p.maxHp * 0.5 && p.pw >= petCost(p, cs)) { p.pw -= petCost(p, cs); p.cd.pconsume = SKILLS.pconsume.cd; p.channel = { ticks: Math.round(cs.secs / cs.period), tick: cs.tick, period: cs.period }; emit(st, { t: 'skill', src: p.id, skill: 'pconsume' }); }
        if (p.channel) {
          const c = p.channel, had = left; c.secs = (c.secs || 0) + left; /* тик — раз в period секунд, хотя ход короче */
          const n = Math.min(c.ticks, Math.floor(c.secs / c.period + 1e-9));
          for (let i = 0; i < n; i++) heal(st, p, p, c.tick * M('pconsume'), { hot: true, noCrit: true, fx: SKILLS.pconsume.name });
          c.ticks -= n; c.secs -= n * c.period; left = c.ticks > 0 ? 0 : Math.min(had, c.secs); casting += had - left;
          if (c.ticks > 0) { settle(); return; } /* весь ход в канале */
          delete p.channel;
        }
        /* Мучение и Страдание — по правилу угрозы питомца (onTank, loose выше). */
        const su = rankOf('psuffering');
        if (su && loose.length >= 2) taunt('psuffering', su, loose);
        const r = rankOf('ptorment'), left2 = loose.filter(function (e) { return e.aggro !== p.id; });
        const t = pick(left2);
        if (r && t) taunt('ptorment', r, [t]);
        break;
      }
      case 'felhunter': {
        const r = rankOf('pspelllock'), w = foes.filter(free).sort(function (a, b) { return b.atk - a.atk; })[0];
        if (r && w && usep('pspelllock', r)) { addEffect(w, { kind: 'silence', sec: r.silence, src: p.id, name: SKILLS.pspelllock.name, icon: SKILLS.pspelllock.icon }); emit(st, { t: 'debuff', tgt: w.id }); }
        const tb = rankOf('ptainted');
        if (tb && !p.effects.some(function (f) { return f.kind === 'tainted'; }) && usep('ptainted', tb)) { addEffect(p, { kind: 'tainted', ap: CLASSIC.rankAmount(tb.ap, lv), apSecs: tb.apSecs, stacks: tb.stacks, sec: tb.secs, src: p.id, name: SKILLS.ptainted.name, icon: SKILLS.ptainted.icon }); emit(st, { t: 'buff', tgt: p.id }); }
        break;
      }
      case 'succubus': {
        const t = target(), r = rankOf('pseduction');
        const w = r && foes.length > 1 ? foes.filter(function (e) { return e !== t && free(e) && creatureOf(e) === 'humanoid' && !heroDotted(e); }).sort(function (a, b) { return b.atk - a.atk; })[0] : null; /* только гуманоиды; не цель отряда и без ДоТов героев (Х28) — урон снимает */
        if (w && usep('pseduction', r)) { addEffect(w, { kind: 'stun', sec: r.secs * M('pseduction'), brk: true, src: p.id, name: SKILLS.pseduction.name, icon: SKILLS.pseduction.icon }); emit(st, { t: 'debuff', tgt: w.id }); }
        const l = rankOf('plash');
        if (l && usep('plash', l)) spell('plash', l, target(), 'magic');
        break;
      }
      default: { /* питомец охотника: порядок — Рык, защита/поддержка семейства, Укус (перезарядка), Когти/Визг, пока есть концентрация */
        if (!d.hunter) break;
        const g = rankOf('pgrowl'), gt = g ? pick(loose) : null; /* Рык (2649…): то же правило, что у Мучения */
        if (gt) taunt('pgrowl', g, [gt]);
        const sh = rankOf('pshell'); /* Панцирный щит (26064): −50% получаемого урона, атаки на 43% реже, 12 с */
        if (sh && p.hp < p.maxHp * 0.5 && !p.effects.some(function (f) { return f.shell; }) && usep('pshell', sh)) { addEffect(p, { kind: 'wall', mult: 1 - sh.taken / 100, shell: 1 + sh.slower / 100, sec: sh.secs, src: p.id, name: SKILLS.pshell.name, icon: SKILLS.pshell.icon }); emit(st, { t: 'buff', tgt: p.id }); }
        const h = rankOf('phowl');
        if (h && owner && owner.hp > 0 && !owner.effects.some(function (f) { return f.kind === 'howl'; }) && usep('phowl', h)) alive(st.heroes).forEach(function (x) { if (!x.dummy) addEffect(x, { kind: 'howl', amt: Math.round(petRoll(st, h, lv)), sec: h.secs, src: p.id, name: SKILLS.phowl.name, icon: SKILLS.phowl.icon }); });
        const b = rankOf('pbite');
        if (b && usep('pbite', b)) spell('pbite', b, target(), 'phys');
        const sc = rankOf('pscreech'); /* Визг (24423…): урон цели и −сила атаки всем врагам вплотную к сове, 4 с; не складывается */
        if (sc && usep('pscreech', sc)) { const t = target(); spell('pscreech', sc, t, 'phys'); foes.filter(function (e) { return e.hp > 0 && (e === t || e.aggro === p.id || e.near === p.id); }).forEach(function (e) { e.effects = e.effects.filter(function (f) { return !(f.kind === 'taint' && f.screech); }); addEffect(e, { kind: 'taint', screech: true, ap: sc.ap, stacks: 1, sec: sc.secs, src: p.id, name: SKILLS.pscreech.name, icon: SKILLS.pscreech.icon }); }); }
        const c = rankOf('pclaw'); /* Когти (16827…): без перезарядки — пока есть концентрация и секунды хода */
        while (c && alive(st.enemies).length && usep('pclaw', c)) spell('pclaw', c, target(), 'phys');
        break;
      }
    }
    settle();
    const sh = p.effects.find(function (f) { return f.shell; }), every = p.attackTime * (sh ? sh.shell : 1) / (1 + (p.haste || 0)); /* Панцирный щит: удары реже; haste — чаще */
    const next = target(); if (p.dash && next && p.foeId && p.foeId !== next.id) p.swingIn = 0; /* Звериная стремительность (228): на новую цель питомец бросается сразу */
    p.foeId = next ? next.id : null;
    p.swingIn = (p.swingIn || 0) + Math.min(CLASSIC.TURN_SECONDS, casting);
    for (; p.swingIn < CLASSIC.TURN_SECONDS - 1e-9; p.swingIn += every) { const t = target(); if (!t || t.hp <= 0) break; swingMark(p, p.swingIn, 0); /* целый удар на своё время атаки */ emit(st, { t: 'auto', src: p.id, name: d.auto.name, icon: d.auto.icon }); damage(st, p, t, prowl(), { type: 'phys', auto: true, secs: p.attackTime }); }
    p.swingIn = Math.max(0, p.swingIn - CLASSIC.TURN_SECONDS);
  }
