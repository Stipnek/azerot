  /* Выбор до боя по классам (владелец 2026-12-08, 2026-12-23): жрец — Контроль над разумом, воин — стиль, друид — облик и подстраховка, паладин — аура. Блоки под героем в
     «Отряде» (prepPanels, 180); сохраняется в hero.prep[боец]. Без выбора бой идёт как раньше. Что выбор меняет в бою — script-05: 225, 060, 221, 227. */
  function prepOf(k) { const p = S.hero && S.hero.prep && S.hero.prep[k]; return p && typeof p === 'object' ? p : {}; }
  function setPrep(k, id, v) { if (!S.hero) return; const all = Object.assign({}, S.hero.prep); all[k] = Object.assign({}, all[k]); all[k][id] = v; S.hero.prep = all; save(); }
  function choicePanel(k, id, title, opts, on, hint, cols) { return '<div class="az-spec az-spec-party" data-prep="' + id + '"><div class="az-spec-head"><p class="sect" style="margin:0">' + title + '</p></div>' + prepCards(title, 'data-cprep="' + id + '" data-v', k, opts, on, cols) + (hint ? '<p class="hint">' + esc(hint) + '</p>' : '') + '</div>'; }
  function trainerLevel(list, s) { const r = list.find(function (x) { return x[0] === s; }); return r ? r[1] : 0; }
  function mcPanel(k) {
    if (clsOf(k) !== 'priest') return '';
    const sk = B.SKILLS.mindcontrol, from = trainerLevel(B.PRIEST_TRAINER, 'mindcontrol'), open = hLevel(k) >= from, on = prepOf(k).mc !== false;
    return choicePanel(k, 'mc', sk.name, [{ id: 'on', name: 'Включён', icon: prepIcon(wowIcon(sk)), open: open, from: from }, { id: 'off', name: 'Выключен', icon: prepIcon(wowIcon(sk)), open: open, from: from }], open ? (on ? 'on' : 'off') : '');
  }
  /* Стиль воина. Спутник одет в комплект нужного стиля; главный герой надевает лучшее оружие и щит из своей сумки. */
  const STYLE_NAMES = { two: 'Двуручное', shield: 'Щит', dual: 'Два оружия' }, STYLE_ICONS = { two: 'styleTwo', shield: 'styleShield', dual: 'fight' };
  function heroStyle() { const off = gearItemIn(S.hero, 'offhand'), main = gearItemIn(S.hero, 'mainhand'); return off && off.shield ? 'shield' : off && off.weaponType && main ? 'dual' : main && main.twoHand ? 'two' : ''; }
  /* Почему стиль закрыт: щит в сумке есть — не хватает одноручного оружия к нему. */
  function styleLack(style) { return style === 'shield' && gearItems.some(function (i) { return i.shield && inventoryCount(S.hero.items, i.id) > 0 && canEquipQuestGear(S.hero, i) && !((i.requiredLevel || 0) > hLevel('me')); }) ? 'нужно одноручное оружие' : 'нет в сумке'; }
  function styleItems(style) { /* [основная рука, левая рука] или null — надеть нечего */
    const h = S.hero, dps = function (i) { return (i.dmg[0] + i.dmg[1]) / 2 / i.speed; };
    const own = gearItems.filter(function (i) { return inventoryCount(h.items, i.id) > 0 && canEquipQuestGear(h, i) && !((i.requiredLevel || 0) > hLevel('me')); });
    const arms = own.filter(function (i) { return i.weaponType && !i.shield && Array.isArray(i.dmg) && i.speed > 0; }).sort(function (a, b) { return dps(b) - dps(a); }), can = function (i, key) { return gearKeyAllowed(h, i, key); };
    if (style === 'two') { const w = arms.find(function (i) { return i.twoHand && can(i, 'mainhand'); }); return w ? [w] : null; }
    const main = arms.find(function (i) { return !i.twoHand && can(i, 'mainhand'); }); if (!main) return null;
    const off = style === 'shield' ? own.filter(function (i) { return i.shield; }).sort(function (a, b) { return (b.armorFlat || 0) - (a.armorFlat || 0); })[0]
      : arms.find(function (i) { return !i.twoHand && can(i, 'offhand') && inventoryCount(h.items, i.id) > (i === main ? 1 : 0); });
    return off ? [main, off] : null;
  }
  function styleOf(k) { return k === 'me' ? heroStyle() : B.warriorStyle(specKey(k), hLevel(k), prepOf(k).style); }
  function stylePanel(k) {
    if (clsOf(k) !== 'warrior') return '';
    const dual = B.CLASSIC_OUTFITS.dualWield.warrior, lv = hLevel(k), on = styleOf(k), me = k === 'me'; let bare = false;
    const opts = Object.keys(STYLE_NAMES).map(function (s) {
      const late = s === 'dual' && lv < dual, no = me && !late && s !== on && !styleItems(s); bare = bare || no;
      return { id: s, name: STYLE_NAMES[s], icon: prepIcon(gameIcon(STYLE_ICONS[s])), open: !late && !no, from: dual, note: no ? styleLack(s) : '' };
    });
    return choicePanel(k, 'style', 'Стиль боя', opts, on);
  }
  function backupPanel(k) {
    if (clsOf(k) !== 'druid') return '';
    const lv = hLevel(k), role = (B.CLASSES.druid.specs[specKey(k)] || {}).role, on = prepOf(k).backup, F = B.DRUID_BACKUP;
    const opts = [['tank', 'Танк'], ['heal', 'Лекарь']].filter(function (x) { return x[0] !== role; }).map(function (x) { return { id: x[0], name: x[1], icon: prepIcon(gameIcon(x[0])), open: lv >= F[x[0]] && !(x[0] === 'tank' && k === 'me' && !bearKnown()), from: F[x[0]], note: x[0] === 'tank' && k === 'me' && lv >= F.tank && !bearKnown() ? 'задание' : '' }; }); /* владелец 2026-12-23: две кнопки, без «Нет»; повторное нажатие снимает выбор */
    const now = opts.some(function (o) { return o.id === on && o.open; }) ? on : 'none';
    return choicePanel(k, 'backup', 'Подстраховка', opts, now);
  }
  /* Облик друида (владелец 2027-01-01: «3 кнопки сделать, и игрок сам выберет, как драться, авто убрать; у хила 2 кнопки»). Баланс — свои заклинания, медведь или кошка в любом
     бою; лекарь — медведь или кошка, только в одиночку (в отряде он лечит), повторное нажатие снимает выбор. Спутник-лекарь один не дерётся — ему выбирать нечего. В бою — druidPick (05/221). */
  function formPick(k) { const on = prepOf(k).form, F = B.druidClassic.FERAL, lv = hLevel(k); return clsOf(k) !== 'druid' || FERAL_FORMS[specKey(k)] || armsLoadout(k).neutralTraining ? undefined : on === 'cat' && lv >= F.catLevel || on === 'bear' && lv >= F.bearLevel && (k !== 'me' || bearKnown()) ? on : undefined; }
  function formPanel(k) {
    if (clsOf(k) !== 'druid' || FERAL_FORMS[specKey(k)] || armsLoadout(k).neutralTraining) return '';
    const heal = fightRole(k) === 'heal', F = B.druidClassic.FERAL, lv = hLevel(k), quest = k === 'me' && !bearKnown(), owl = (armsLoadout(k).talents || {}).moonkin; if (heal && k !== 'me') return '';
    const opts = [{ id: 'bear', name: FERAL_FORMS.bear, icon: prepIcon(wowIcon(B.SKILLS.bearform)), open: lv >= F.bearLevel && !quest, from: F.bearLevel, note: quest && lv >= F.bearLevel ? 'задание' : '' }, { id: 'cat', name: FERAL_FORMS.cat, icon: prepIcon(wowIcon(B.SKILLS.catform)), open: lv >= F.catLevel, from: F.catLevel }];
    if (!heal) opts.unshift({ id: 'own', name: owl ? 'Совух' : 'Заклинания', icon: prepIcon(wowIcon(B.SKILLS[owl ? 'moonkin' : 'wrath'])), open: true });
    return choicePanel(k, 'form', 'Облик в бою', opts, formPick(k) || (heal ? '' : 'own'), heal ? 'Только в одиночку: в отряде лечит' : '');
  }
  /* Аура паладина (владелец 2026-12-23): одна на отряд, как в Classic; без выбора — по специализации. */
  function auraKnown(k) { const T = armsLoadout(k).talents, P = B.paladinClassic; return P.auraKnown(hLevel(k), T || {}).filter(function (id) { return hLevel(k) >= SPEC_LEVEL || id !== 'sanctaura'; }); }
  function auraOf(k) {
    const known = auraKnown(k), pick = prepOf(k).aura, pref = B.paladinClassic.AURA_PREF[hLevel(k) < SPEC_LEVEL ? '' : specKey(k)] || ['devotion', 'retaura', 'concaura'];
    return known.indexOf(pick) !== -1 ? pick : pref.find(function (id) { return known.indexOf(id) !== -1; });
  }
  function auraPanel(k) {
    if (clsOf(k) !== 'paladin') return '';
    const P = B.paladinClassic, known = auraKnown(k), on = auraOf(k), wt = armsLoadout(k).talents || {};
    const opts = P.AURA_IDS.filter(function (id) { return id !== 'sanctaura' || known.indexOf(id) !== -1; }).map(function (id) { return { id: id, name: B.SKILLS[id].name.replace(/^Аура /, '').replace(/^./, function (c) { return c.toUpperCase(); }), icon: prepIcon(wowIcon(B.SKILLS[id])), open: known.indexOf(id) !== -1, from: P.AURA_LEVEL[id] }; });
    return choicePanel(k, 'aura', 'Аура', opts, on, P.auraDesc(on, P.auraValue({ level: hLevel(k), wt: wt }, on)) + '.', 2 /* «Сосредоточенности» в треть ширины не входит */);
  }
  function classChoices(k) { return auraPanel(k) + mcPanel(k) + stylePanel(k) + formPanel(k) + backupPanel(k); }
  function prepArg(k) { const p = prepOf(k), c = clsOf(k); return c === 'priest' ? { mc: p.mc !== false } : c === 'warrior' ? { style: styleOf(k) } : c === 'druid' ? { backup: p.backup, ...(formPick(k) ? { form: formPick(k) } : {}), ...(k === 'me' && !bearKnown() ? { nobear: true } : {}) } : c === 'paladin' ? { aura: p.aura } : undefined; }
  function pickPrep(k, id, v) {
    if (id === 'style' && k === 'me') { const it = styleItems(v); if (!it) return; delete S.hero.gear.offhand; equipGear(S.hero, it[0], 'mainhand'); if (it[1]) equipGear(S.hero, it[1], 'offhand'); save(); if (typeof renderHero === 'function') renderHero(); return; }
    setPrep(k, id, id === 'mc' ? v === 'on' : id === 'gear' && v === gearRoleOf(specKey('me')) ? 'now' /* роль, которой играет: дальше — вслед за специализацией */ : (id === 'backup' || id === 'form') && prepOf(k)[id] === v ? 'none' : v);
  }
  /* Карточка задания: нежить и демоны — цели Экзорцизма и Гнева небес паладина. */
  function undeadNote(e) { return (e.enemies || []).some(function (x) { return B.ENEMIES[x] && B.ENEMIES[x].creature === 'undead'; }) ? '<p class="hint" data-undead>Нежить: паладин сильнее</p>' : ''; }
