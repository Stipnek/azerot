  function effNote(f) {
    if (f.desc) return f.desc;
    const pc = function (x) { return Math.round(x * 100) + '%'; };
    switch (f.kind) {
      case 'dot': return f.ramp ? 'урон по времени, растёт со временем' : 'урон по времени';
      case 'hot': return 'лечение по времени';
      case 'wall': return 'получает на ' + pc(1 - f.mult) + ' меньше ' + (f.phys ? 'физического ' : '') + 'урона' + (f.slower ? ', читает дольше на ' + f.slower + ' с, бьёт реже' : '');
      case 'expose': return 'броня ниже на ' + Math.round(f.amt || 0);
      case 'mhaste': return 'белые удары чаще на ' + pc(f.amt || 0);
      case 'bflurry': return 'каждый удар задевает второго врага';
      case 'adrenaline': return 'энергия восстанавливается вдвое быстрее';
      case 'remorse': return 'шанс крита следующего удара +' + pc(f.amt || 0);
      case 'taunt': return 'бьёт того, кто спровоцировал';
      case 'shield': return 'поглощает урон';
      case 'flate': return 'скоро оглушит, если не снять';
      case 'fpulse': return 'жжёт всех, кто вплотную';
      case 'spellreflect': return 'отражает заклинания (' + pc(f.chance || 1) + ')';
      case 'spellcrit': return 'шанс крита заклинаний +' + pc(f.amt || 0); /* друид 1.12 (script-05/223) */
      case 'natgrace': return 'следующее заклинание читается на 0,5 с быстрее';
      case 'natswift': return 'следующее заклинание природы — мгновенно';
      case 'natgrasp': return 'ударивший с шансом ' + pc(f.chance || 0) + ' опутан Гневом деревьев';
      case 'faeriefire': return 'броня ниже на ' + Math.round(f.amt || 0);
      case 'innervate': return 'мана от духа +' + pc(f.pct || 0) + ', и при чтении';
      case 'abolishpoison': return 'яды не действуют';
      case 'castslow': return 'заклинания читаются на ' + pc(-(f.amt || 0)) + ' дольше';
      case 'enrage': return 'урон врагов растёт';
      case 'slow': return 'скорость ниже на ' + pc(f.amt || 0.1) + ', ходит реже';
      case 'stun': return f.poly ? 'овца: не действует, пока не ударят' : f.pacify ? 'овца: не бьёт и не читает заклинаний, пока не ударят' : f.banish ? 'изгнан: не действует и не получает урона' : f.sec !== undefined ? (f.fear ? 'в страхе' : 'оглушён') + ': не действует' : 'не действует';
      case 'silence': return 'не использует умения, бьёт только обычным ударом';
      case 'weak': return 'наносит на 15% меньше урона';
      case 'weakened': return 'на эту цель нельзя наложить «Слово силы: Щит»';
      case 'vuln': return 'получает на ' + pc((f.amt || 0.05) * (f.stacks || 1)) + ' больше магического урона';
      case 'healred': return 'получаемое лечение ниже на ' + pc(Math.min(0.9, (f.amt || 0.25) * (f.stacks || 1)));
      case 'deathwish': return 'наносит на 20% больше урона, броня и сопротивления ниже на 20%';
      case 'btheal': return 'следующие ' + (f.charges || 0) + ' ударов лечат по ' + (f.amt || 0) + ' здоровья';
      case 'retaliation': return 'отвечает ударом оружия на удары ближнего боя (ещё ' + (f.charges || 0) + ')';
      case 'laststand': return 'здоровье и максимум +' + (f.amt || 0) + ', потом теряются';
      case 'ragegen': return '+' + (f.per || 1) + ' ярости в секунду';
      case 'favor': return 'следующее лечение гарантированно критует';
      case 'howl': return 'наносит на 8% больше урона';
      case 'pi': return 'наносит и лечит на 20% больше';
      case 'arcpow': return 'урон заклинаний выше на ' + (f.pct || 30) + '%, цена маны выше на ' + (f.pct || 30) + '%';
      case 'clearcast': return 'следующее заклинание не тратит ману';
      case 'firevuln': return 'получает на ' + 3 * (f.stacks || 1) + '% больше урона от огня';
      case 'wchill': return 'шанс крита льдом по цели выше на ' + 2 * (f.stacks || 1) + '%';
      case 'iceblock': return 'неуязвим, не действует';
      case 'arcint': return '+' + (f.amt || 0) + ' к интеллекту';
      case 'seal': return 'удары с шансом 30% добавляют урон Святым светом';
      case 'vemb': return 'союзники лечатся на 10% от урона жреца';
      case 'reflect': return 'бьёт по ударившему врагу (' + pc(f.amt || 0.3) + ' атаки)';
      case 'armorup': return 'броня выше на ' + pc(f.amt || 0.1);
      case 'veng': return 'урон выше на ' + pc(0.05 * (f.stacks || 1));
      case 'trance': return 'следующая «Стрела Тьмы» читается мгновенно';
      case 'isb': return 'получает на ' + pc(f.amt || 0.04) + ' больше урона Тьмой (ещё ' + (f.charges || 0) + ' ударов)';
      case 'cweak': return 'каждый удар слабее на ' + Math.round(f.flat || 0);
      case 'cschool': return 'сопротивления ниже на ' + Math.round(f.resist || 0) + ', урон от этих школ выше на ' + (f.pct || 0) + '%';
      case 'miss': return 'промахивается по ' + pc(f.amt || 0.3) + ' ударов';
      case 'bwrath': return 'наносит на 50% больше урона';
      case 'dodge': return 'шанс уклониться от удара врага +' + pc(f.amt || 0.35);
      case 'avatar': return 'физический урон +' + pc((f.amt || 1) - 1);
      case 'coldblood': return 'следующий Коварный удар, Удар в спину, Внезапный удар или Потрошение — критический';
      case 'hidden': return 'враги не выбирают его целью, пока есть другие цели';
      case 'fstance': return [[f.dealt, 'наносит'], [f.taken, 'получает']].filter(function (x) { return x[0] !== 1; }).map(function (x) { return x[1] + ' на ' + pc(Math.abs(x[0] - 1)) + (x[0] > 1 ? ' больше' : ' меньше') + ' урона'; }).join(', ');
      case 'fopener': return 'первый удар сильнее на ' + pc(f.amt || 0);
      case 'dmgup': return 'каждый удар сильнее на ' + Math.round(f.amt || 0); /* умения врагов Classic (script-05/165) */
      case 'takenflat': return (f.school ? 'каждое заклинание по цели (' + B.creatureSchools.SCHOOLS[f.school].toLowerCase() + ')' : 'каждый физический удар по цели') + ' сильнее на ' + Math.round((f.amt || 0) * (f.stacks || 1));
      case 'apflat': return 'сила атаки ' + Math.round(f.amt || 0);
      case 'fresist': return 'сопротивление +' + Math.round(f.amt || 0);
      case 'statloss': return ({ str: 'сила', agi: 'ловкость', sta: 'выносливость', int: 'интеллект', spi: 'дух', all: 'все характеристики' })[f.stat] + ' −' + (f.pct ? pc(f.pct) : Math.round(f.amt || 0));
      case 'herocharm': return 'подчинён врагом: бьёт своих';
      case 'fparry': return 'парирует удары вплотную на ' + pc(f.amt || 0) + ' чаще';
      case 'fcrit': return 'шанс крита +' + Math.round((f.amt || 0) * 100) + '%';
      case 'fimmune': return 'невосприимчивость: ' + ((f.schools || []).indexOf('phys') !== -1 ? ['любой урон'] : f.schools || []).map(function (x) { return ({ fire: 'огонь', frost: 'лёд', nature: 'природа', shadow: 'Тьма', arcane: 'тайная магия', holy: 'свет' })[x] || x; }).join(', ');
      default: return '';
    }
  }
  function openCard(id) {
    const u = B.byId(st, id); if (!u || u.dummy) return;
    battleHeroCard(u);
  }
  /* SLICE1_HERO_CARD_BEGIN: шаг 3, сектор 5 (В37–В38) — карточка героя в бою: имя, класс · спек · уровень, полосы ХП и ресурса, активные эффекты
     (иконки WoW по умению, давшему эффект), кнопка «Умения» — книга героя (openBook из сектора 2). Карточка ставит бой на паузу (cardPause),
     книга открывается поверх карточки, пауза держится, пока открыта карточка. Только показ, движок не менялся. */
  [['retaura', 'Аура воздаяния', 'spell_holy_auraoflight'], ['weakened', 'Ослабленная душа', 'spell_holy_ashestoashes'], ['wtenrage', 'Исступление', 'spell_shadow_unholyfrenzy'],
   ['bloodcraze', 'Кровавое бешенство', 'spell_shadow_summonimp'], ['manashield', 'Мана-щит', 'spell_shadow_detectlesserinvisibility'], ['stealth', 'Скрытность', 'ability_stealth'],
   ['exposearmor', 'Снятая броня', 'ability_warrior_riposte'], ['firevuln', 'Уязвимость к огню', 'spell_fire_soulburn'],
   /* Э7: эффекты мага 1.12 — имена ruRU и иконки Classic (Wowhead, spell 12579, 12654, 12355, 12494, 12536, 12484) */
   ['wchill', 'Зимняя стужа', 'spell_frost_chillingblast'], ['ignite', 'Воспламенение', 'spell_fire_incinerate'], ['impact', 'Сотрясение', 'spell_fire_meteorstorm'],
   ['frostbite', 'Обморожение', 'spell_frost_frostarmor'], ['clearcast', 'Ясность мысли', 'spell_shadow_manaburn'], ['chilled', 'Окоченение', 'spell_frost_icestorm'],
   ['forbear', 'Воздержанность', 'spell_holy_removecurse'],
   /* Эффекты талантов и срабатываний — иконки заклинаний Classic (Wowhead): 24907, 24932, 16922, 20050, 20233, 14143, 6150, 19615, 19229, 19185, 19407, 18093, 17941, 5530 */
   ['moonkinaura', 'Аура лунного совуха', 'spell_nature_moonglow'], ['packleader', 'Вожак стаи', 'spell_nature_unyeildingstamina'], ['starfirestun', 'Улучшенный звездный огонь', 'spell_arcane_starfire'],
   ['vengeance', 'Отмщение', 'ability_racial_avatar'], ['implay', 'Улучшенное возложение рук', 'spell_holy_layonhands'], ['remorseless', 'Беспощадные атаки', 'ability_fiegndead'],
   ['quickshots', 'Скорострельность', 'ability_warrior_innerrage'], ['petfrenzy', 'Эффект бешенства', 'inv_misc_monsterclaw_03'], ['impwingclip', 'Улучшенная подрезка крыльев', 'ability_rogue_trip'],
   ['entrapment', 'Удержание', 'spell_nature_stranglevines'], ['impconcussive', 'Улучшенный контузящий выстрел', 'spell_frost_stun'], ['pyroclasm', 'Огнесдвиг', 'spell_fire_volcano'],
   ['isb', 'Тень', 'spell_shadow_shadowbolt'], ['aftermath', 'Последствия', 'spell_fire_fire'], ['manaburn', 'Сожжение маны', 'spell_shadow_manaburn'], ['spellstone', 'Камень чар', 'inv_misc_gem_sapphire_01'], ['redoubt', 'Непоколебимость', 'ability_defend'], ['shadowtrance', 'Транс Тьмы', 'spell_shadow_twilight'], ['macestun', 'Специализация на дробящем оружии', 'spell_frost_stun'], ['flee', 'Убегает', 'ability_rogue_sprint'],
   /* владелец 2026-12-09, вариант №1: «Ярость» Брака и Хоггера (эффект enrage, 160-enemy-ai.js) */
   ['enrage', 'Ярость', 'ability_racial_bloodrage']].forEach(function (a) {
    if (!AZ_ASSET_REGISTRY.assets['effect:' + a[0]]) AZ_ASSET_REGISTRY.assets['effect:' + a[0]] = { name: a[1], icon: a[2], url: 'https://wow.zamimg.com/images/wow/icons/large/' + a[2] + '.jpg', category: 'passive', verified: false };
  });
  let cardEffIcons = null;
  /* Эффекты одного заклинания одного заклинателя — одна аура, как в WoW (Демонический доспех: броня и сопротивление Тьме — один значок
     и одна строка, владелец 2026-12-20). Порядок — по первому эффекту ауры. */
  function effAuras(efs) {
    const out = [], at = {};
    efs.forEach(function (f) { const k = !f.src ? null : f.spell ? f.src + ':' + f.spell : f.name ? [f.src, f.name, !!f.gear, Math.round(f.sec * 10), f.turns].join(':') : null; /* у умений героев номера заклинания нет: одно имя и один срок («Аватара» — урон, броня и защита) */ if (k && at[k]) at[k].push(f); else { const g = [f]; if (k) at[k] = g; out.push(g); } });
    return out;
  }
  function cardEffIcon(f) {
    const framed = function (img) { return '<span class="az-skill-icon az-skill-loaded" title="' + esc(f.name || '') + '">' + img + '</span>'; }; /* в той же рамке, что и умения: значки одного размера */
    if (f.kind === 'drink') return framed(mealIcon(f.meal, 'mana')); /* вода (186) */
    const own = f.item && consumableItem(f.item); if (own) return framed('<img src="' + esc(azItemIconSrc(own.icon)) + '" alt="" decoding="async">'); /* вещь из ячейки (184) */
    const ck = creatureSpellKey(f); if (ck) return wowIcon({ name: f.name, icon: f.icon, azIconKey: ck });
    if (!cardEffIcons) {
      cardEffIcons = {};
      const add = function (d) { if (d && d.name && azKey(d) && !cardEffIcons[d.name]) cardEffIcons[d.name] = d; };
      Object.keys(B.SKILLS).forEach(function (id) { add(B.SKILLS[id]); });
      Object.keys(B.RACES).forEach(function (r) { B.RACES[r].passives.forEach(add); });
      /* эффект назван не как умение, которое его повесило */
      [['Щит', 'skill:pws'], ['Горение', 'skill:fireball'], ['Корни', 'skill:entangle']].forEach(function (a) { cardEffIcons[a[0]] = { name: a[0], azIconKey: a[1] }; });
      Object.keys(AZ_ASSET_REGISTRY.assets).forEach(function (key) { const a = AZ_ASSET_REGISTRY.assets[key]; if (/^(skill|effect|passive|racepassive):/.test(key) && a.name && !cardEffIcons[a.name]) cardEffIcons[a.name] = { name: a.name, azIconKey: key }; });
    }
    const kind = AZ_ASSET_REGISTRY.assets['effect:' + f.kind]; if (kind && kind.name === f.name) return wowIcon({ name: f.name, icon: f.icon, azIconKey: 'effect:' + f.kind }); /* «Исступление» воина, а не медведя: имя одно, вид эффекта разный */
    const nm = String(f.name || ''), d = cardEffIcons[nm] || cardEffIcons[nm.replace(/\s*×\d+$/, '').replace(/:.*$/, '').trim()];
    return d ? wowIcon({ name: f.name || d.name, icon: f.icon || d.icon, azIconKey: azKey(d) }) : '<span class="az-card-emo">' + gameIcon('unknown') + '</span>';
  }
  function cardKey(u) {
    if (!u || u.pet || u.dummy || u.side !== 'hero') return null;
    if (u.key) return u.key;
    if (S.hero && u.isMain) return 'me';
    return battleParty()[st.heroes.indexOf(u)] || null;
  }
  function cardBar(kind, v, max, label, inf) {
    if (inf) return '<div class="ui-bar az-card-bar ' + kind + '" role="meter" aria-label="' + label + '"><i style="width:100%"></i><span>∞</span></div>';
    const now = Math.max(0, Math.min(max, Number.isFinite(v) ? v : 0));
    return '<div class="ui-bar az-card-bar ' + kind + '" role="meter" aria-label="' + label + '" aria-valuemin="0" aria-valuemax="' + max + '" aria-valuenow="' + Math.floor(now) + '"><i style="width:' + (max ? now / max * 100 : 0) + '%' + (kind.indexOf('hp') === 0 ? ';--hp-color:' + hpColor(max ? now / max : 0) : '') + '"></i><span>' + Math.floor(now) + ' / ' + max + '</span></div>';
  }
  /* Сопротивления как в окне персонажа WoW 1.12 (владелец 2026-12-05): пять иконок Classic с числом; иммунитет — «∞». only — только ненулевые (карточки). */
  const RES_SPRITE = { fire: 0, nature: 1, arcane: 2, frost: 3, shadow: 4 };
  function resistIconsHtml(resist, immune, only, sel) {
    const C = B.creatureSchools; if (!C) return '';
    const list = C.RESIST_SCHOOLS.filter(function (s) { return !only || (resist && resist[s] > 0) || (immune && immune[s]); });
    if (!list.length) return '';
    return '<div class="az-res-row' + (only ? ' az-res-only' : '') + '">' + list.map(function (s) {
      const v = immune && immune[s] ? '∞' : (resist && resist[s]) || 0;
      return '<button type="button" class="az-res' + (sel === s ? ' on' : '') + '" data-res="' + s + '" aria-label="' + esc('Сопротивление: ' + C.SCHOOLS[s] + ' ' + v) + '"><i style="background-position:0 ' + (RES_SPRITE[s] * 12.87).toFixed(2) + '%"></i><b' + (v && v !== '∞' ? ' class="up"' : '') + '>' + v + '</b></button>';
    }).join('') + '</div>';
  }
  /* Перезарядка способности врага хранится в раундах по 6 с (120), показ — в секундах; «раз за бой» (99) — без отсчёта. */
  function foeCdLeft(u, id) { return Math.ceil(Math.min(99, (u.cd[id] || 0) * B.ROUND_SEC) - 1e-6); }
  function battleHeroCard(u) {
    const foe = u.side === 'enemy', k = cardKey(u), owner = u.pet ? B.byId(st, u.owner) : null, c = !foe && B.CLASSES[u.cls], tgt = foe && u.aggro && B.byId(st, u.aggro);
    const sub = foe ? u.level + ' ур.' + (u.creature && u.creature !== 'none' && B.creatureSchools ? ' · ' + B.creatureSchools.TYPES[u.creature] : '') + (u.boss ? ' · босс' : '')  : u.pet ? 'Питомец' + (owner ? ' · ' + owner.name : '') : (c ? c.name : '') + ' · ' + (u.neutralTraining ? 'без специализации' : u.specName) + ' · ' + u.level + ' ур.';
    const resRow = foe ? resistIconsHtml(u.resist, u.immune, true) : resistIconsHtml(u.resist, null, true);
    const face = u.pet || !c ? '<span class="az-card-emo">' + unitFace(u) + '</span>' : classBadge(u.cls, u.neutralTraining ? '' : u.spec, isSheep(u) ? SHEEP : null);
    /* враг: его способности — иконка (с секундами до готовности), название, коротко что делает */
    const esk = foe ? (u.eskills || []).map(function (s) {
      const left = foeCdLeft(u, s.id);
      return '<li' + (left ? ' class="az-card-cd"' : '') + '><span class="az-card-ei">' + cardEffIcon({ name: s.name, icon: s.icon, id: s.id }) + (left ? '<i>' + left + '</i>' : '') + '</span><span class="az-card-en"><b>' + esc(s.name) + '</b>' + (s.text ? '<small>' + esc(s.text) + '</small>' : '') + '</span></li>';
    }).join('') : '';
    const sh = u.effects.find(function (f) { return f.kind === 'shield'; });
    const hp = hpOf(u); /* ХП — на момент показанного удара, как на полоске над фигуркой, а не на конец посчитанного хода (владелец 2026-12-24) */
    const efs = hp > 0 ? u.effects : [];
    const own = u.side === 'enemy' ? null : ownAuras(u, efs), auras = own ? own.bad.concat(own.good) : foeAuras(u, efs); /* у своих вредное первым, в рамке своего вида и с его названием, как в подсказке 1.12 (130) */
    const eff = auras.map(function (a) {
      const g = a.g, f = a.f, turns = B.effTimeText(f); /* секунды */
      const note = [AURA_KIND_RU[a.kind]].concat(g.map(function (x) { return x.kind === 'shield' ? (x.desc ? x.desc + ' · ' : '') + 'поглотит ещё ' + x.amt : effNote(x); })).filter(Boolean).join(' · ');
      return '<li><span class="az-card-ei' + a.cls + '">' + cardEffIcon(f) + (turns ? '<i>' + turns.replace(/\s*мин/, 'м') + '</i>' : '') + '</span><span class="az-card-en"><b>' + esc(f.name || f.kind) + '</b>' + (note ? '<small>' + esc(note) + '</small>' : '') + '</span></li>';
    }).join('');
    showCard(true, '<div class="az-card-h">' + face + '<div><h3>' + esc(u.name) + (u.isMain ? ' ★' : '') + '</h3><div class="sb">' + esc(sub) + '</div>' + resRow + '</div></div>' +
      '<div class="az-card-bars">' + cardBar('hp' + (hp <= 0 ? ' dead' : ''), hp, u.maxHp, 'Здоровье', u.dummyInf) +
      (sh ? '<div class="az-card-shield" style="width:' + Math.min(100, sh.amt / u.maxHp * 100) + '%" aria-hidden="true"></div>' : '') +
      (u.maxMana ? cardBar('mana', u.mana, u.maxMana, 'Мана') : '') + (u.maxRage ? cardBar('rage', u.rage, u.maxRage, 'Ярость') : '') + (u.maxEnergy ? cardBar('energy', u.energy, u.maxEnergy, 'Энергия') : '') +
      (u.maxCp ? '<div class="az-card-cp" role="meter" aria-label="Очки комбо" aria-valuemin="0" aria-valuemax="' + u.maxCp + '" aria-valuenow="' + u.cp + '">' + '<i class="on"></i>'.repeat(u.cp) + '<i></i>'.repeat(Math.max(0, u.maxCp - u.cp)) + '</div>' : '') + '</div>' +
      (tgt ? '<div class="az-card-tgt">Цель: <b>' + esc(tgt.name) + '</b></div>' : '') +
      (!foe && u.cls === 'warrior' && B.hasShield(u) ? '<div class="az-card-tgt">Значение блока: <b>' + B.blockValue(u) + '</b></div>' : '') + /* Э4б: владелец 2026-12-15 «да» — блок щита + Сила / 20 − 1, строкой в стиле «Цель» */
      (eff || esk ? '<div class="az-card-list">' + (eff ? '<ul class="az-card-eff">' + eff + '</ul>' : '') + (esk ? '<ul class="az-card-eff az-card-esk">' + esk + '</ul>' : '') + '</div>' : '') +
      (k && B.CLASSES[clsOf(k)] ? '<button type="button" class="btn az-card-book" data-book="' + esc(k) + '"><img alt="" src="https://wow.zamimg.com/images/wow/icons/large/inv_misc_book_09.jpg" width="28" height="28">Умения</button>' : ''));
  }
  /* Окно карточки одно на героя, врага и умение; пока открыто, бой на паузе. */
  function showCard(hero, html) {
    $('card').classList.toggle('az-hero-card', hero);
    $('card').innerHTML = '<button class="ui-close" id="cardx" aria-label="Закрыть">×</button>' + html; $('card').hidden = false; fightOver();
    if (cardPause === null) { cardPause = paused; paused = true; clearTimeout(timer); $('pause').textContent = 'Продолжить'; }
    $('cardx').addEventListener('click', closeCard);
  }
  /* SLICE1_HERO_CARD_END */
  /* Нажатие на умение в панели: описание и пауза боя (как у карточки героя). */
  function openSkill(sid) {
    if (!st || st.over) return;
    const u = (barUid && B.byId(st, barUid)) || (st.current && B.byId(st, st.current)); if (!u || u.side !== 'hero') return;
    if (sid === 'racial') sid = u.racial;
    let d, left;
    if (u.side === 'hero' && sid === 'auto') { const A = presentationAuto(u); d = { name: A.name, icon: A.icon, azIconKey: azKey(A), cd: 0, text: 'Автоатака. ' + B.autoAttackText(u.cls, u.spec, A) }; left = 0; }
    else if (u.side === 'hero' && String(sid).indexOf('passive') === 0) { const ps = integratedUnitPassives(u).concat(u.racePassives || [])[Number(String(sid).split(':')[1]) || 0]; d = { name: ps.name, icon: ps.icon, azIconKey: azKey(ps), cd: 0, text: ps.text }; left = 0; }
    else if (u.side === 'hero') { d = B.SKILLS[sid]; left = Math.ceil((u.cd[sid] || 0) * B.TURN_SEC - 1e-6); }
    else if (sid === 'atk') { d = { name: 'Атака', id: 'atk', cd: 0, text: 'Обычный удар по цели, которую враг выбрал.' }; left = 0; }
    else { d = (u.eskills || []).find(function (x) { return x.id === sid; }); left = u.cd[sid] || 0; }
    if (!d) return;
    const heroSk = u.side === 'hero' && B.SKILLS[sid] === d; /* перезарядка умения героя — секунды Classic (skillCdTxt), у врага — круги по 6 с (cdTxt) */
    const chg = u.charging && u.charging[sid], cdLine = String(sid).indexOf('passive') === 0 ? 'пассивно' : chg ? fightChargeRule(sid) + ', заряжается: ' + chg.have + ' из ' + chg.need + ' боёв' : ((heroSk ? skillHasCd(sid) : d.cd) ? (fightChargeRule(sid) || (heroSk ? skillCdTxt(sid) : cdTxt(d.cd))) + (left ? (left >= 99 || (!heroSk && d.cd >= 99) ? ', использовано' : ', ещё ' + secTxt(left)) : ', готово') : 'без перезарядки');
    showCard(false, '<div class="az-card-h"><span class="az-card-ei">' + (u.side === 'enemy' ? foeActIcon(d) : wowIcon(d)) + '</span><div><h3>' + esc(d.name) + '</h3><div class="sb">' + esc(u.name) + (u.side === 'hero' ? ' · ' + esc(u.specName) : '') + '</div></div></div>' +
      '<p class="skd">' + esc(u.neutralTraining ? neutralTrainingText(sid,d.text) : d.text) + '</p><div class="m">' + cdLine + (d.mana ? ', мана ' + d.mana + (u.maxMana ? ' (сейчас ' + Math.round(u.mana) + ')' : '') : '') + (u.maxRage && d.rage !== undefined ? ', ярость ' + integratedRageText(u,sid) + ' (сейчас ' + Math.floor(u.rage) + ')' + (!B.canPayRage(u, sid) ? ' — недостаточно ярости' : '') : '') + (u.maxEnergy && d.energy !== undefined ? ', энергия ' + d.energy + ' (сейчас ' + Math.floor(u.energy) + ')' + (!B.canPayEnergy(u, sid) ? ' — недостаточно энергии' : '') : '') + '</div>' + (u.maxEnergy ? '<p class="m">Энергия: ' + Math.floor(u.energy) + ' / ' + u.maxEnergy + '. Восстанавливается ' + B.ENERGY_CFG.regen * 2 / B.TURN_SEC + ' за 2 с.</p>' : ''));
  }
  $('skillbar').addEventListener('click', function (ev) {
    const a = ev.target.closest('.ab[data-sk]'); if (a) openSkill(a.dataset.sk);
  });
  function closeCard() {
    $('card').hidden = true; fightOver();
    if (cardPause === null) return;
    paused = cardPause; cardPause = null;
    $('pause').textContent = paused ? 'Продолжить' : 'Пауза';
    if (!paused && st && !st.over) schedule(200);
  }
  /* владелец 2026-12-05: карточку в бою закрывает тап вне окна (крестик остаётся); тап по фигурке или умению открывает другую карточку, книга умений (dialog) поверх карточки её не закрывает */
  document.addEventListener('click', function (ev) {
    const t = ev.target;
    if ($('card').hidden || !(t instanceof Element) || !document.contains(t) || $('card').contains(t) || t.closest('dialog, .tok, #skillbar .ab[data-sk], #pause')) return;
    closeCard();
  });
  $('tokens').addEventListener('click', function (ev) {
    const t = ev.target.closest('.tok'); if (!t || !st) return;
    openCard(t.dataset.id);
  });
  $('logbtn').addEventListener('click', function () { logOpen(!$('log').classList.contains('open')); });
  $('log').addEventListener('click', function () { logOpen(false); });
  $('result').addEventListener('click', function (ev) { const b = ev.target.closest('[data-fight-more]'); if (b) fightSheet(b.dataset.fightMore, b);
    const q = ev.target.closest('.res-quest'); if (q) q.classList.toggle('open'); });
  $('fightsheet').addEventListener('click', function (ev) { if (ev.target.id === 'fightsheet' || ev.target.closest('#fightsheetclose')) fightSheetClose(); });
  document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape' && !$('fightsheet').hidden) { ev.preventDefault(); fightSheetClose(); } });

  $('pause').addEventListener('click', function () {
    if (!st || st.over) return;
    if (cardPause !== null) { closeCard(); return; }
    paused = !paused;
    $('pause').textContent = paused ? 'Продолжить' : 'Пауза';
    if (!paused) schedule(200); else clearTimeout(timer);
  });
  /* Скорость для тестов (владелец 2026-12-19: «тесты x32 или выше, главное быстро»): адрес с ?testspeed=N — бой всегда на скорости N (до 256),
     кнопки x1–x8 её не меняют. Игроку этот адрес не показывается. */
  const TEST_ADDRESS = new URLSearchParams(location.search), TEST_SPEED = Math.min(256, Math.max(0, Number(TEST_ADDRESS.get('testspeed')) || 0));
  /* Владелец 2026-12-24: «засады на тестах должны быть выключены». На тестовой скорости случайных нападений (дорога 280, сбор 290) нет; проверка самих засад просит их адресом &ambush=1, тест на обычной скорости выключает их ?ambush=0. */
  const RANDOM_AMBUSH = TEST_ADDRESS.has('ambush') ? TEST_ADDRESS.get('ambush') === '1' : !TEST_SPEED;
  if (TEST_SPEED) speed = TEST_SPEED;
  window.AZEROT_TEST_SPEED = TEST_ADDRESS.has('testentry') ? 256 : TEST_SPEED; /* заставка входа в мир (script-03 enter) на тестовой скорости короче в N раз; ?testentry=1 — только она и первый экран (src/entry/screen.js), бой на обычной скорости */
  /* Скорость боя запоминается (владелец 2026-12-24): S.speed в сохранении, каждый бой начинается на ней (beginBattle 180). */
  /* x1 — секунда боя за секунду (владелец 2026-12-25), x2–x8 — ускорение. */
  function speedApply() { speed = TEST_SPEED || S.speed; document.querySelectorAll('[data-speed]').forEach(function (x) { x.setAttribute('aria-pressed', String(Number(x.dataset.speed) === S.speed)); }); }
  document.querySelectorAll('[data-speed]').forEach(function (b) {
    b.addEventListener('click', function () {
      S.speed = Number(b.dataset.speed); save(); speedApply();
    });
  });
  function toggleBd(row) {
    const box = row.nextElementSibling; if (!box || !box.classList.contains('bd')) return;
    const open = box.hidden; box.hidden = !open; row.setAttribute('aria-expanded', String(open));
  }
  $('fightsheet').addEventListener('click', function (ev) { const t = ev.target.closest('[data-bdtab]'); if (t && $('az-sum')) { bdTab = t.dataset.bdtab; MOTION.patch($('az-sum'), bdMeterHtml(), '.mrow'); return; } const r = ev.target.closest('.mrow[data-bd]'); if (r) toggleBd(r); });
  $('fightsheet').addEventListener('keydown', function (ev) { if (ev.key !== 'Enter' && ev.key !== ' ') return; const r = ev.target.closest('.mrow[data-bd]'); if (r) { ev.preventDefault(); toggleBd(r); } });
  $('skillbar').addEventListener('click', function (ev) { if (ev.target.closest('#pull') && st && !st.over) doPull(); });
  $('skillbar').addEventListener('keydown', function (ev) { if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.closest('#pull') && st && !st.over) { ev.preventDefault(); doPull(); } });
  $('quit').addEventListener('click', function () { if (st && st.test && !st.over) { st.over = true; st.result = 'test'; log0Stop(); finish(); } else toPrep(); });
  function log0Stop() { try { addLine('Проба остановлена', 'good'); } catch (e) {} }
  window.addEventListener('resize', function () { relayout(); }); /* ряды фигурок, линии и фон боя по новому размеру (130) */

  /* Рисованные задники боёв (сгенерированы 14 ноября), векторные сцены — фолбэк */
