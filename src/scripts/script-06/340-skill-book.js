  /* SLICE1_BOOK_TAB_BEGIN: шаг 3, сектор 1 — вкладка «Умения» нижнего меню. Сектор 2 заменит список книгой умений. */
  /* SLICE1_SKILL_BOOK_BEGIN: шаг 3, сектор 2 — книга умений (D3, D7, В40–В42). Разделы (владелец 2026-12-05): Все, Активные, Пассивные, Расовые, Таланты; раздела «По ситуации» нет — в WoW такого не было.
     Строки умений берутся из того же skillsHtml, что и прежний список (уровни открытия, таланты, учебный набор совпадают); «Когда применяет» —
     Battle.skillBook рядом с ИИ (script-05). Книга своего героя — вкладка «Умения», спутника — по нажатию на героя в «Отряде». */
  const BOOK_TABS = [['all', 'Все'], ['main', 'Активные'], ['passive', 'Пассивные'], ['race', 'Расовые'], ['talents', 'Таланты']];
  const BOOK_ORDER = { main: 0, passive: 1, race: 2 }; /* «Все»: сначала активные, потом пассивные и расовые */
  const bookTab = {};
  function bookCost(cls, spec, id, brief) {
    const d = B.SKILLS[id] || {}, rt = B.resourceType(cls, spec || B.CLASSES[cls].def), beasts = cls === 'druid' /* у друида мана, ярость и энергия — по облику */, out = [];
    if (d.rage !== undefined && (rt === 'rage' || beasts)) out.push('ярость ' + B.rageCostText(id));
    if (d.energy !== undefined && (rt === 'energy' || beasts)) out.push('энергия ' + d.energy);
    if (d.mana !== undefined && (rt === 'mana' || beasts)) out.push('мана ' + d.mana);
    if (fightChargeRule(id)) out.push(fightChargeRule(id)); else if (!brief) out.push(skillCdTxt(id)); else if (skillHasCd(id)) out.push(skillCdTxt(id, true));
    return out.join(' · ');
  }
  function bookRowText(li) {
    const desc = li.querySelector('.az-training-description'); if (desc) return desc.textContent.trim();
    const parts = li.innerHTML.split('<br>'); if (parts.length < 2) return '';
    const tmp = document.createElement('div'); tmp.innerHTML = parts.slice(1).join(' '); return tmp.textContent.trim();
  }
  function bookIcon(li, d) {
    const own = li && li.querySelector('.sic, .az-training-icon');
    if (own) return own.innerHTML;
    const first = li && li.firstElementChild;
    if (first && first.matches('.az-skill-icon, img, .az-perm-icon, .az-icon')) return first.outerHTML;
    return d ? wowIcon(d) : '';
  }
  function bookEntries(k) {
    const cls = clsOf(k), c = B.CLASSES[cls], spec = specKey(k), sp = B.specOf(cls, spec), lv = hLevel(k), isMain = k === 'me';
    const neutral = armsLoadout(k).neutralTraining === true, bookSpec = neutral ? null : spec;
    const box = document.createElement('div'); box.innerHTML = skillsHtml(cls, sp, c, isMain, lv, poisonsFor(k) || prepArg(k));
    const list = [];
    const A = B.autoOf(cls, bookSpec) || sp.auto || B.AUTO_DEFAULT;
    const autoRow = Array.from(box.querySelectorAll('li')).find(function (li) { const s = li.querySelector('.scd'); return s && s.textContent === 'автоатака'; });
    list.push({ id: 'auto', tab: 'main', name: A.name, icon: wowIcon(A), available: true, meta: 'автоатака',
      text: autoRow ? bookRowText(autoRow) : 'По скорости оружия, ' + Math.round(B.AUTO_MULT * 100) + '% атаки' + (A.hits > 1 ? ', в ' + A.hits + ' удара' : '') + '.',
      when: '' });
    box.querySelectorAll('li[data-skill], li[data-integrated-skill], li[data-neutral-skill]').forEach(function (li) {
      const id = li.dataset.skill || li.dataset.integratedSkill || li.dataset.neutralSkill, d = B.SKILLS[id]; if (!d) return;
      const e = B.skillBook.entry(cls, id) || {}, available = li.dataset.available === 'true', t = li.textContent;
      const m = t.match(/Откроется на (\d+)|ряд с (\d+)|с (\d+) ур/), at = m ? Number(m[1] || m[2] || m[3]) : null;
      const talent = !!li.dataset.talentSkill || /талант/.test(t);
      const rk = B.spellParts(cls, id, lv); /* ранг Classic на уровне героя */
      list.push({ id: id, tab: e.passive ? 'passive' : 'main', name: (li.querySelector('b') || {}).textContent || d.name, icon: wowIcon(d), available: available,
        meta: (available ? (rk ? 'ранг ' + rk.rank + (talent ? ' · ' : '') : '') : 'с ' + at + ' ур.') + (talent ? (available ? 'талант' : ' · талант') : ''), talent: talent, short: available && !e.passive ? bookCost(cls, bookSpec, id, true) : '', unlock: at, cost: e.passive ? '' : bookCost(cls, bookSpec, id),
        text: bookRowText(li) || d.text, when: B.skillBook.when(cls, bookSpec, id, neutral), classic: e.classic || '', charge: available ? fightCharge(k, id) : null });
    });
    B.skillBook.outside(cls, lv).forEach(function (d) { /* вне боя: телепорт, походный облик, воскрешения */
      if (d.mine && !isMain) return; const taught = !d.quest || qState(d.quest) > 0, available = lv >= d.level && taught;
      list.push({ id: d.id, tab: 'main', name: d.name, icon: gameIcon(d.icon), available: available, meta: available ? (d.rank ? 'ранг ' + d.rank : 'вне боя') : lv >= d.level ? 'задание' : 'с ' + d.level + ' ур.', quest: lv >= d.level && !taught ? d.quest : '', unlock: d.level, text: d.text, when: d.when, classic: d.classic, outside: d.rank || 1 });
    });
    box.querySelectorAll('li.au, li[data-integrated-passive], li[data-permanent-effect], li[data-talent-passive]').forEach(function (li) {
      const b = li.querySelector('b'); if (!b) return;
      const name = b.textContent, off = /opacity/.test(li.getAttribute('style') || '');
      /* Умение, которое действует само весь бой (Знак дикой природы, доспехи, яды), уже есть в списке: одна карточка — ранг и «когда» оттуда, числа уровня отсюда (владелец 2026-12-27: «почему 2 раза?»). */
      const same = list.find(function (e) { return e.tab === 'passive' && e.name === name; }); if (same) { if (!off) same.text = bookRowText(li); return; }
      const lvl = (li.textContent.match(/с (\d+) ур\./) || [])[1]; /* владелец 2026-12-06: у закрытой пассивки (ауры паладина) уровень открытия брался как undefined */
      list.push({ id: 'p' + list.length, tab: 'passive', name: name, icon: bookIcon(li) || '✦', available: !off, meta: off ? (lvl ? 'с ' + lvl + ' ур.' : '') : 'пассивно', unlock: lvl ? Number(lvl) : null,
        text: bookRowText(li), when: '' });
    });
    if (isMain && !bearKnown()) bearLockBook(list);
    const ult = !isMain && (tavRec(k) || {}).br === 4 && B.ultimate(cls, spec); /* ульта именной легенды (05/237) */
    if (ult) { const d = B.SKILLS[ult.skill]; list.splice(1, 0, { id: ult.skill, tab: 'main', name: d.name, icon: wowIcon(d), available: true, meta: fightChargeRule(ult.skill), cost: '', text: d.text, when: ult.say, classic: ult.classic, charge: fightCharge(k, ult.skill) }); }
    const race = isMain ? S.hero && S.hero.race : (tavRec(k) || {}).race, rd = race && B.RACES[race];
    if (rd) {
      rd.passives.forEach(function (p) { list.push({ id: 'race-' + p.id, tab: 'race', name: p.name, icon: wowIcon(p), available: true, meta: 'пассивно · ' + rd.name, text: p.text, when: '' }); });
      if (rd.active) { const d = B.SKILLS[rd.active], e = B.skillBook.entry(cls, rd.active) || {};
        list.push({ id: rd.active, tab: 'race', name: d.name, icon: wowIcon(d), available: true, meta: rd.name, cost: bookCost(cls, bookSpec, rd.active), text: d.text, when: B.skillBook.when(cls, bookSpec, rd.active, neutral), classic: e.classic || '' }); }
    }
    return list;
  }
  /* Длинное слово в узкой плитке переносится по слогам, а не где придётся: «Кровопуска-ние». */
  function softWords(name) {
    return esc(name).replace(/[а-яё]{12,}/gi, function (w) { return w.replace(/([аеёиоуыэюя])(?=[бвгджзклмнпрстфхцчшщ][аеёиоуыэюя])/gi, '$1&shy;'); });
  }
  function bookHasTalents(k) {
    if (k !== 'me' || armsLoadout('me').neutralTraining === true || !$('battle').hidden) return false;
    const tree = talentTrees().find(function (t) { return talentLive(t); });
    return !!tree && talentState(tree).budget > 0;
  }
  function bookSpecHtml(k) {
    /* Владелец 2026-12-04: выбор специализации — в шапке вкладки «Умения» (те же карточки и каст, что в «Отряде»), не в «Герое». */
    if (k !== 'me' || !S.hero) return '';
    if (!canSpecialize('me')) return '<p class="hint" data-spec-later>Специализация — на ' + SPEC_LEVEL + ' уровне</p>';
    return specSelectorHtml('book');
  }
  function bookHtml(k, inTab) {
    const cls = clsOf(k), c = B.CLASSES[cls]; if (!c) return '';
    const neutral = armsLoadout(k).neutralTraining === true, sp = B.specOf(cls, specKey(k));
    const talents = bookHasTalents(k), tab = bookTab[k] || 'all', all = bookEntries(k);
    const tabs = BOOK_TABS.filter(function (t) { return t[0] !== 'talents' || talents; }).map(function (t) { const n = t[0] === 'talents' ? 0 : t[0] === 'all' ? all.length : all.filter(function (e) { return e.tab === t[0]; }).length;
      return '<button type="button" class="ui-tab" data-book-tab="' + t[0] + '"' + (t[0] === 'talents' ? ' data-tw-launch data-tree-view="' + esc(talentTrees().find(function (x) { return talentLive(x); }).id) + '" aria-haspopup="dialog"' : ' aria-pressed="' + (t[0] === tab) + '"') + '>' + t[1] + (n ? ' <small>' + n + '</small>' : '') + '</button>'; }).join('');
    const tiles = (function () {
      /* Сначала то, что герой уже умеет, потом закрытое — по уровню открытия (владелец 2026-12-27: «полученные скиллы не должны быть внизу»). */
      const rows = all.filter(function (e) { return tab === 'all' || e.tab === tab; }).map(function (e, i) { return [e, i]; }).sort(function (a, b) { const x = a[0], y = b[0];
        return !x.available - !y.available || (x.available ? 0 : (x.unlock || 99) - (y.unlock || 99)) || BOOK_ORDER[x.tab] - BOOK_ORDER[y.tab] || a[1] - b[1]; }).map(function (a) { return a[0]; });
      if (!rows.length) return '<p class="hint">Пока пусто.</p>';
      return '<ul class="az-book-grid">' + rows.map(function (e) {
        return (e.charge ? (fightChargeStyle(), '') : '') + '<li><button type="button" class="az-book-tile ui-card' + (e.charge && e.charge.have < e.charge.need ? ' charging' : '') + (e.available ? '' : ' az-book-locked') + (k === 'me' && e.available && bookNew[e.id] ? ' az-book-new' : '') + '" data-book-skill="' + esc(e.id) + '" aria-haspopup="dialog"><span class="az-book-ic" aria-hidden="true">' + e.icon + (e.charge && e.charge.have < e.charge.need ? '<i class="az-ch" style="--p:' + (1 - e.charge.have / e.charge.need) * 100 + '%"></i>' : '') + '</span><span class="az-book-nm"><b>' + softWords(e.name) + '</b><small>' + esc([e.meta, e.short, e.charge && e.charge.have < e.charge.need ? 'заряд ' + e.charge.have + '/' + e.charge.need : ''].filter(Boolean).join(' · ')) + '</small></span></button></li>';
      }).join('') + '</ul>';
    })();
    return '<section class="box az-skill-book" data-book-of="' + esc(k) + '"><div class="az-book-head">' + classBadge(cls, badgeSpec(k)) + '<div><b>' + esc(heroName(k) || c.name) + '</b><small>' + esc(c.name + ' · ' + (neutral ? 'без специализации' : sp.name) + ' · ' + hLevel(k) + ' ур.') + '</small></div></div>' +
      (inTab ? bookSpecHtml(k) : '') + '<div class="az-book-tabs" role="group" aria-label="Разделы книги">' + tabs + '</div>' + tiles + '</section>';
  }
  function bookCardHtml(k, id) {
    const e = bookEntries(k).find(function (x) { return x.id === id; }); if (!e) return '';
    return '<header class="az-book-card-h"><span class="az-book-ic" aria-hidden="true">' + e.icon + '</span><div><h2>' + esc(e.name) + '</h2><p class="hint">' + esc([e.available ? e.meta : '', e.cost].filter(Boolean).join(' · ')) + '</p></div></header>' +
      (e.available ? '' : e.quest ? questLockHint(e.quest) : '<p class="hint">' + (e.talent ? 'Талант · ряд с ' + e.unlock + ' ур.' : e.unlock ? 'Откроется на ' + e.unlock + ' уровне' : 'Недоступно') + '</p>') + (e.charge && fightChargeText(k, e.id) ? '<p class="hint">' + esc(fightChargeText(k, e.id)) + '</p>' : '') + '<h3>У нас</h3><p>' + esc(e.text || '') + '</p>' + (e.when ? '<h3>Когда применяет</h3><p>' + esc(e.when) + '</p>' : '') +
      (e.classic ? '<p class="az-book-classic"><small>В WoW Classic: ' + esc(e.classic) + '</small></p>' : '');
  }
  function bookDialog(id) {
    let d = document.getElementById(id);
    if (!d) { d = document.createElement('dialog'); d.id = id; d.className = 'az-sheet az-book-dlg ui-win'; d.innerHTML = '<button type="button" class="ui-close az-book-x" data-book-close>Закрыть</button><div class="az-book-body"></div>'; document.body.append(d);
      d.addEventListener('close', function () { const back = d.ret; d.ret = null; if (back && back.isConnected) back.focus({ preventScroll: true }); }); }
    return d;
  }
  /* Компьютер: описание — в панели справа от списка, окно не открывается. */
  let bookSide = null;
  function bookSideShow(id) {
    const box = $('w-book'), side = box.querySelector('.az-book-side'); if (!side) return;
    const tiles = [...box.querySelectorAll('[data-book-skill]')], on = tiles.find(function (b) { return b.dataset.bookSkill === id; }) || tiles[0];
    side.hidden = !on; if (!on) return;
    bookSide = on.dataset.bookSkill; side.innerHTML = bookCardHtml('me', bookSide);
    tiles.forEach(function (b) { if (b === on) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
  }
  function openBookCard(k, id, trigger) {
    const html = bookCardHtml(k, id); if (!html) return;
    if (k === 'me' && bookNew[id]) { delete bookNew[id]; if (trigger && trigger.classList) trigger.classList.remove('az-book-new'); }
    if (PC_VIEW.matches && trigger && trigger.closest('#w-book')) { bookSideShow(id); return; }
    const d = bookDialog('az-skill-card'); d.querySelector('.az-book-body').innerHTML = html; d.ret = trigger || null; if (!d.open) d.showModal(); d.querySelector('[data-book-close]').focus({ preventScroll: true });
  }
  function openBook(k, trigger) {
    if (!B.CLASSES[clsOf(k)]) return;
    const d = bookDialog('az-book-dlg'); MOTION.patch(d.querySelector('.az-book-body'), bookHtml(k)); d.ret = trigger || null; if (!d.open) { windowSound(d, 'bookOpen', 'bookClose'); d.showModal(); } d.querySelector('[data-book-close]').focus({ preventScroll: true });
  }
  function rerenderBook(root) {
    const k = root.dataset.bookOf;
    if (root.closest('#w-book')) renderBook(); else MOTION.patch(root.parentElement, bookHtml(k));
  }
  document.addEventListener('click', function (ev) {
    const close = ev.target.closest('[data-book-close]'); if (close) { close.closest('dialog').close(); return; }
    const opener = ev.target.closest('[data-book]'); if (opener) { ev.preventDefault(); openBook(opener.dataset.book, opener); return; }
    const root = ev.target.closest('[data-book-of]'); if (!root) return;
    const tab = ev.target.closest('[data-book-tab]:not([data-tree-view])'); /* «Таланты» — не вкладка, а кнопка окна талантов (ниже) */
    if (tab) { bookTab[root.dataset.bookOf] = tab.dataset.bookTab; const keep = window.scrollY; rerenderBook(root); window.scrollTo(0, keep); MOTION.turn(document.querySelector('[data-book-of="' + root.dataset.bookOf + '"] .az-book-grid')); const again = document.querySelector('[data-book-of="' + root.dataset.bookOf + '"] [data-book-tab="' + tab.dataset.bookTab + '"]'); if (again) again.focus({ preventScroll: true }); return; }
    const tile = ev.target.closest('[data-book-skill]'); if (tile) openBookCard(root.dataset.bookOf, tile.dataset.bookSkill, tile);
  });
  /* SLICE1_SKILL_BOOK_END */
  $('prep').addEventListener('click', function (ev) {
    const tree = ev.target.closest('[data-spec-switch="party"] [data-tree-view]');
    if (tree) { ev.preventDefault(); ev.stopPropagation(); openTalentWindow(tree.dataset.treeView, tree); }
  }, true);
  function renderBook() {
    const box = $('w-book'); if (!box) return;
    MOTION.patch(box, S.hero ? bookHtml('me', true) + (PC_VIEW.matches ? '<aside class="az-book-side ui-panel" aria-live="polite"></aside>' : '') : '');
    if (S.hero && PC_VIEW.matches) bookSideShow(bookSide);
  }
  if ($('w-book')) $('w-book').addEventListener('click', function (ev) {
    const tree = ev.target.closest('[data-tree-view]');
    if (tree) { ev.preventDefault(); openTalentWindow(tree.dataset.treeView, tree); }
  });
  /* SLICE1_BOOK_TAB_END */
  $('w-hero').addEventListener('click', function (ev) {
    const tree = ev.target.closest('[data-tree-view]');
    if (tree) { ev.preventDefault(); openTalentWindow(tree.dataset.treeView,tree); return; }
    const pb = ev.target.closest('[data-cpet]');
    if (pb && S.hero) { setPet('me', pb.dataset.cpet); renderHero(); return; }
    const b = ev.target.closest('[data-hspec]'); if (!b) return;
    if (!canSpecialize('me') || !B.CLASSES[S.main].specs[b.dataset.hspec]) return;
    S.specs.me = b.dataset.hspec; save(); renderHero();
  });
