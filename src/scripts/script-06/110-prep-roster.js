  /* Характеристики героя по ключу: уровень, рабочий спек и сила таверны (как в бою). */
  function previewStats(k) {
    const keys = S.hero ? S.party.slice() : battleParty().slice();
    if (keys.indexOf(k) === -1) keys.push(k);
    return partyHeroes(keys)[keys.indexOf(k)];
  }
  function partyHeroes(keys) {
    const party = keys.map(function (key) { const g = tavRec(key); return {
      ...armsLoadout(key), cls: clsOf(key), spec: specKey(key), level: hLevel(key), main: S.hero ? key === 'me' : key === S.main,
      race: key === 'me' ? S.hero && S.hero.race : g && g.race,
      statBonuses:equipmentStats(key), weapon:equippedWeapon(key), weapons:equippedWeapons(key), outfit:companionRarity(key), stars:g?g.k:undefined, rb: tavBonus(g), pet: petFor(key), prep: prepArg(key), consumables: key === 'me' && S.hero ? { buffs: liveBuffs().map(function (b) { const i = consumableItem(b.id); return { id: i.id, name: i.name, use: i.consumable }; }) } : undefined /* стиль воина меняет комплект (182) */
    }; });
    return B.createBattle({ party: party, main: S.main, encounter: 'test', level: S.level, seed: 1, preview: true /* расчёт для экрана, не бой */ }).heroes;
  }
  function kStats(k) {
    const h = previewStats(k);
    return { hp: h.maxHp, atk: Math.round(h.atk), heal: Math.round(h.healPow), mana: h.maxMana, energy: h.energy || 0, maxEnergy: h.maxEnergy || 0,
      role: h.role, primary: h.primary, primaryMultiplier: h.primaryMultiplier, unit: h };
  }

  function kPower(k) { const x = kStats(k); return x.hp / 10 + (x.role === 'heal' ? x.heal : x.atk); }
  function unitPower(h) { return h.maxHp / 10 + (h.role === 'heal' ? h.healPow : h.atk); } /* то же для готового бойца (partyHeroes) */
  const PT_ROLES = [['all', 'Все'], ['tank', 'Танки'], ['heal', 'Лекари'], ['dd', 'Бойцы']];
  const PT_SORT = [['rar', 'Редкость'], ['lvl', 'Уровень'], ['pow', 'Рейтинг'], ['stars', 'Звёзды'], ['name', 'Имя'], ['new', 'Новые']];
  function rosterTile(k) {
    const c = B.CLASSES[clsOf(k)], g = tavRec(k), on = S.party.indexOf(k) !== -1;
    const rc = g ? RAR[g.r].c : 'var(--line)';
    return '<button class="rt ui-card ui-rare' + (on ? ' on' : '') + (S.ptSel === k ? ' sel' : '') + '" data-sel="' + k + '" style="--rc:' + rc + '" aria-label="' + esc(heroName(k) + ', ' + c.name + ', ' + hLevel(k) + ' уровень' + (on ? ', в отряде' : '')) + '">' +
      '<span class="ri" aria-hidden="true">' + classBadge(clsOf(k), badgeSpec(k)) + '</span><span class="rn" style="color:' + (g ? RAR[g.r].c : 'inherit') + '">' + esc(heroName(k) || c.name) + '</span>' +
      '<span class="rl">' + esc(B.specOf(clsOf(k), specKey(k)).name) + ' · ' + hLevel(k) + '</span>' + (g ? '<span class="rs" aria-hidden="true">' + '★'.repeat(g.k) + '</span>' : '') + '</button>';
  }
  function heroCard(k) {
    const ck = clsOf(k), c = B.CLASSES[ck]; if (!c) return '';
    const g = tavRec(k), me = k === 'me', sk = specKey(k), sp = B.specOf(ck, sk), x = kStats(k), on = S.party.indexOf(k) !== -1;
    const pr = S.hero && S.hero.hxp ? B.levelProgress(S.hero.hxp[k] || 0) : null;
    const race = me ? S.hero.race : (g && g.race);
    const rc = g ? RAR[g.r].c : (me ? 'var(--gold)' : 'var(--line)');
    let h = '<button type="button" class="pt-model ui-card ui-rare" data-book="' + esc(k) + '" style="--rc:' + rc + '" aria-haspopup="dialog" aria-label="' + esc('Книга умений: ' + (heroName(k) || c.name)) + '" title="Книга умений">' + classBadge(ck, badgeSpec(k)) + '</button><div class="pt-info">';
    h += '<span class="nm" style="color:' + (g ? RAR[g.r].c : 'inherit') + '">' + esc(heroName(k) || c.name) + (me ? ' <small>(вы)</small>' : '') + '</span>';
    h += '<span class="ln">' + esc((race ? raceName(race) + ' · ' : '') + c.name + ' · ' + (x.unit.neutralTraining ? 'без специализации' : RN[sp.role] + ' · ' + sp.name)) + '</span>';
    if (g) h += '<span class="ln"><span class="it"><span class="ts">' + starsTxt(g.k) + '</span> ' + RAR[g.r].n + '</span> · <span class="it">+' + Math.round(tavBonus(g) * 100) + '% к комплекту</span></span>';
    h += '<span class="ln">' + ['Ур. ' + hLevel(k), 'ХП ' + x.hp, x.role === 'heal' ? 'Лечение ' + x.heal : 'Атака ' + x.atk, B.PRIMARY_NAMES[x.primary.key] + ' ' + Math.round(x.primary.values[x.primary.key] * x.primaryMultiplier)].concat(x.mana ? ['Мана ' + x.mana] : [], x.maxEnergy ? ['Энергия ' + x.energy + ' / ' + x.maxEnergy] : []).map(function (t) { return '<span class="it">' + esc(t) + '</span>'; }).join(' · ') + '</span>'; /* владелец 2026-12-05: строки не обрезаются многоточием, переносятся целыми пунктами */
    if (pr && pr.need) h += '<span class="xpb" title="Опыт ' + pr.cur + ' / ' + pr.need + '"><i style="width:' + Math.round(pr.cur / pr.need * 100) + '%"></i></span>';
    if (S.hero) h += vitalsHtml('card', k);
    h += '<div class="pt-acts">';
    if (!me && on) h += '<button type="button" class="btn" data-replace="' + k + '">Заменить</button>';
    h += '</div>';
    const ks = Object.keys(c.specs);
    const canSpec = me ? (canSpecialize(k) && ks.length > 1) : (!g && S.allSpecs && canSpecialize(k) && ks.length > 1);
    if (me && specSwitchAllowed()) h += specSelectorHtml('party');
    else if (canSpec) h += '<div class="pt-acts" role="group" aria-label="Специализация">' + ks.map(function (s2) { return '<button class="sp" data-cls="' + k + '" data-spec="' + s2 + '" aria-pressed="' + (sk === s2) + '">' + classBadge(ck,s2) + esc(c.specs[s2].name) + '</button>'; }).join('') + '</div>';
    if (S.hero) { specSelectorStyle(); h += prepPanels(k); } /* питомец и ловушка — подготовка к бою (180) */
    return h + '</div>';
  }
  function renderPrep() {
    $('lv-val').textContent = S.level;
    if (!S.hero) { $('roster').innerHTML = ''; return; }
    compFilter();
    const cap = maxSize();
    if (!S.ptSel || S.party.indexOf(S.ptSel) === -1) S.ptSel = 'me';
    $('count').textContent = S.party.length + ' из ' + cap;
    $('count').classList.toggle('over', S.party.length > cap);
    /* слоты */
    const n = Math.max(LIMIT, S.party.length);
    let sh = '';
    for (let i = 0; i < n; i++) {
      const k = S.party[i];
      if (k) {
        const cc = B.CLASSES[clsOf(k)], me = k === 'me', g = tavRec(k);
        sh += '<div class="slot-cell"><button type="button" class="slot ui-card' + (me ? ' mine' : '') + (S.ptSel === k ? ' sel' : '') + (i >= cap ? ' over' : '') + '" data-sel="' + k + '" style="--cc: var(--c-' + clsOf(k) + ')' + '' + '" aria-label="' + esc((me ? 'Вы: ' : 'Карточка спутника: ') + heroName(k) + ', ' + cc.name + ', ' + hLevel(k) + ' уровень') + '"><span class="si" aria-hidden="true">' + classBadge(clsOf(k), badgeSpec(k)) + '</span><span class="sn">' + esc(heroName(k)) + '</span>' + (me ? '<span class="you">вы</span>' : '') + '<span class="sl">' + esc(cc.name) + '\u00a0' + hLevel(k) + '</span>' + vitalsHtml('mini', k) + '</button>' + (me ? '' : '<button type="button" class="ui-close" data-leave="' + k + '" aria-label="' + esc('Убрать из отряда: ' + heroName(k)) + '" title="Убрать из отряда"></button>') + '</div>';
      } else if (i < cap) sh += '<button type="button" class="slot ui-card empty" data-empty-slot="'+i+'" aria-label="Добавить спутника"><span class="si">+</span><span class="sl">Добавить</span></button>';
      else sh += '<div class="slot ui-card lock" aria-hidden="true"><span class="si">' + gameIcon('lock') + '</span><span class="sl">лимит</span></div>';
    }
    $('slots').innerHTML = sh; if (typeof renderFightCharges === 'function') renderFightCharges();
    $('pt-card').innerHTML = heroCard(S.ptSel); vitalsRefresh($('prep'));
    /* фильтры */
    const F = S.ptF || (S.ptF = { role: 'all', cls: 'all', sort: 'rar' });
    $('pt-flt').innerHTML = PT_ROLES.map(function (r) { return '<button class="ui-tab" data-flt="' + r[0] + '" aria-pressed="' + (F.role === r[0]) + '">' + r[1] + '</button>'; }).join('') +
      '<select id="pt-cls" aria-label="Класс"><option value="all">Все классы</option>' + Object.keys(B.CLASSES).map(function (k) { return '<option value="' + k + '"' + (F.cls === k ? ' selected' : '') + '>' + esc(B.CLASSES[k].name) + '</option>'; }).join('') + '</select>' +
      '<select id="pt-sort" aria-label="Сортировка">' + PT_SORT.map(function (o) { return '<option value="' + o[0] + '"' + (F.sort === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>';
    /* сетка ростера */
    let ks = rosterKeys().filter(function (k) { if (!clsOf(k)) return false; if (F.cls !== 'all' && clsOf(k) !== F.cls) return false; if (F.role !== 'all' && B.specOf(clsOf(k), specKey(k)).role !== F.role) return false; return true; });
    const rr = function (k) { const g = tavRec(k); return g ? tavTier(g) : 0; };
    const sorters = { rar: function (a, b) { return rr(b) - rr(a) || hLevel(b) - hLevel(a); }, lvl: function (a, b) { return hLevel(b) - hLevel(a) || rr(b) - rr(a); }, pow: function (a, b) { return kPower(b) - kPower(a); }, new: function (a, b) { return ((tavRec(b) || {}).t || 0) - ((tavRec(a) || {}).t || 0); } };
    ks.sort(sorters[F.sort] || sorters.rar);
    const per = Math.max(1,ks.length), pages = 1;
    S.rosPage = Math.max(0, Math.min(pages - 1, S.rosPage || 0));
    const pg = ks.slice(S.rosPage * per, S.rosPage * per + per);
    const total = rosterKeys().length;
    const mobileScroll=$('roster').scrollLeft,mobileFk=JSON.stringify(F);
    $('roster').innerHTML = catalogHTML(F);
    $('roster').scrollLeft=$('roster').dataset.filter===mobileFk?mobileScroll:0;$('roster').dataset.filter=mobileFk;
    $('ros-pager').innerHTML = '';
    /* подсказка по составу */
    const roles = { tank: 0, heal: 0, dd: 0 };
    S.party.forEach(function (k) { roles[B.specOf(clsOf(k), specKey(k)).role]++; });
    let hint = 'Танков ' + roles.tank + ', лекарей ' + roles.heal + ', бойцов ' + roles.dd + '. ';
    if (!roles.tank) hint += 'Без танка враги бьют тех, кто наносит больше урона.';
    else if (!roles.heal) hint += 'Без лекаря урон никто не восполнит.';
    $('comp').textContent = hint;
    updateRunOpts();
    if (S.party.length > cap) $('msg').textContent = 'На это задание идёт ' + (cap === 1 ? 'только 1 герой' : 'до ' + cap + ' героев') + '. Сейчас в отряде ' + S.party.length + ': убери лишних.';
    $('pick').hidden = !S.pick;
    if (S.pick) $('pick-t').textContent = (S.pick.own ? 'Состав только для «' : 'Состав для «') + encOf(S.enc).name + '»: до ' + cap + ' героев.' + (S.pick.own ? ' Сам отряд не изменится.' : '');
    /* лента не требует расчёта страниц */
  }

  $('prep').addEventListener('change', function (ev) {
    const F = S.ptF || (S.ptF = { role: 'all', cls: 'all', sort: 'rar' });
    if (ev.target.id === 'pt-cls') { F.cls = ev.target.value; S.rosPage = 0; renderPrep(); }
    if (ev.target.id === 'pt-sort') { F.sort = ev.target.value; S.rosPage = 0; renderPrep(); }
  });
