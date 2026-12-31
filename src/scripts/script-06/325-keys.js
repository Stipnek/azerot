  /* Клавиши, как в WoW 1.12 (владелец 2026-12-24): C — герой, B — сумка (на компьютере она на «Герое»), P — умения, N — таланты, M — карта, ещё раз M —
     карта мира, Esc — закрыть окно. Клавиша — по месту на клавиатуре (ev.code), поэтому работает и в русской раскладке. */
  const TAB_KEYS = { KeyC: 'hero', KeyB: 'hero', KeyP: 'book', KeyM: 'map' };
  const SHEET_CLOSE = { wmsheet: 'wmclose', tavsheet: 'tavclose', polysheet: 'polyclose', autosheet: 'autoclose', qsheet: 'qclose' };
  function openSheet() { return Object.keys(SHEET_CLOSE).find(function (id) { return $(id) && !$(id).hidden; }); }
  document.addEventListener('keydown', function (ev) {
    if (ev.ctrlKey || ev.metaKey || ev.altKey || ev.repeat || ev.defaultPrevented || $('bnav').hidden || $('bnav').inert || !$('pop').hidden) return;
    if (ev.target.closest && ev.target.closest('input:not([type=checkbox]):not([type=range]), select, textarea')) return;
    const dlg = document.querySelector('dialog[open]'), sheet = openSheet();
    if (dlg) { if (ev.code === 'KeyN' && dlg === talentDlg) dlg.close(); return; }
    if (ev.key === 'Escape') { if (sheet) $(SHEET_CLOSE[sheet]).click(); else if (!$('tabwin').hidden) $('tabwin-x').click(); return; }
    if (sheet && sheet !== 'qsheet') { if (ev.code === 'KeyM' && sheet === 'wmsheet') $('wmclose').click(); return; }
    if (ev.code === 'KeyN') { if (S.hero && !S.walk && !S.amb && talentTrees().some(talentLive)) openTalentWindow(talentTrees().find(talentLive).id, null); return; }
    const tab = TAB_KEYS[ev.code]; if (!tab) return;
    const world = tab === 'map' && S.tab === 'map' && $('mapui').querySelector('.wmb');
    (world || $('bnav').querySelector('[data-tab="' + tab + '"]')).click();
  });
  if (matchMedia('(hover: hover)').matches) [['hero', 'C'], ['book', 'P'], ['map', 'M']].forEach(function (t) { $('bnav').querySelector('[data-tab="' + t[0] + '"]').title = 'Клавиша ' + t[1]; });
