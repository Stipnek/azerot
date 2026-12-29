  /* Облик медведя — по цепочке заданий друида, как в Classic (владелец 2026-12-28: «просто так не давать»): «Лунная поляна» → «Дух Великого Медведя» →
     «Возвращение в Дарнасс» → «Тело и дух». Заклинание «Телепортация: Лунная поляна» дает первое из них, когда его берут (SrcSpell 19027), облик — сдача
     последнего (19179). hero.bear: 1 — медведь был до цепочки: герой с 10 уровня его не теряет; 0 — новый герой. Спутников замок не касается. */
  const BEAR_CHAIN = ['td_moonglade', 'mg_greatbear', 'mg_back', 'ds_lunaclaw'], QUEST_SKILLS = { td_moonglade: 1, ds_lunaclaw: 1 }; /* задания, которые учат умению */
  function cleanBear(h, level) { return h.bear === 1 || h.bear !== 0 && level >= B.druidClassic.FERAL.bearLevel ? 1 : 0; }
  function bearKnown() { return !S.hero || S.hero.cls !== 'druid' || S.hero.bear !== 0 || qDone('ds_lunaclaw'); }
  /* Какой облик «Силы зверя» открыт своему герою: до 20 уровня это всегда медведь (кошка бьется медведем), с 20 — и кошка от учителя. */
  function beastOpen(form) { return bearKnown() || form === 'cat' && hLevel('me') >= CAT_FORM_LEVEL; }
  function bearQuest() { return BEAR_CHAIN.find(function (k) { return !qDone(k); }); }
  /* Замок в книге умений: приемы медведя, которые уже положены по уровню, ждут задания. */
  function bearLockBook(list) {
    const F = B.druidClassic.FERAL;
    list.forEach(function (e) { if (e.available && F.bear.indexOf(e.id) !== -1 && F.cat.indexOf(e.id) === -1) { e.available = false; e.meta = 'задание'; e.short = ''; e.quest = bearQuest(); } });
  }
  function questLockHint(k) { return '<p class="hint">Откроется по заданию «' + esc(encOf(k).name) + '»</p><button type="button" class="btn" data-skill-quest="' + k + '">К заданию</button>'; }
  /* Касание замка: карточка задания на карте. */
  function skillQuestOpen(k) {
    const q = QUESTS[qIdx(k)]; if (!q || !qVisible(qIdx(k)) || S.walk || S.trip) return;
    document.querySelectorAll('dialog[open]').forEach(function (d) { d.close(); }); const pick = $('az-specpick'); if (pick) pick.hidden = true;
    showWorld('map'); S.view = qZone(q); S.rare = null; S.hub = null; S.qsel = k; S.qopen = true; renderMap();
  }
  document.addEventListener('click', function (ev) {
    const t = ev.target.closest && ev.target.closest('[data-skill-quest]'); if (!t) return;
    ev.preventDefault(); ev.stopPropagation(); skillQuestOpen(t.dataset.skillQuest);
  }, true);
  /* Задание учит умению: change меняет его ход, новое умение показывает то же окно, что и новый уровень. */
  function questTeaches(k, change) {
    const before = QUEST_SKILLS[k] && learnedSkillIds(); change(); if (!before) return;
    const fresh = learnedSkillIds().filter(function (a) { return !before.some(function (b) { return b.id === a.id; }); }), up = $('lvup'); if (!fresh.length) return;
    fresh.forEach(function (a) { bookNew[a.id] = 1; });
    if (up && up.classList.contains('on')) up._fresh = (up._fresh || []).concat(fresh); else setTimeout(function () { newSkillFx(fresh); }, 250);
  }
