  /* Звуки вне боя (владелец 2027-01-01: «вещи, добыча, торговец, починка»): окна, вещь в руке, монеты, кузнец. Таблицы ui и things —
     scripts/data/classic-spell-sounds.json; какой звук у какого окна — из кода интерфейса Classic (scripts/build_classic_spell_sounds.py, UI).
     Играет spellSound (175): та же громкость эффектов и та же галочка. Звучит то, что сделал игрок; автоматические покупки и переодевания молчат. */
  let thingKits = null; /* номер вещи → её набор звуков */
  function uiSound(name) { spellSound('ui:' + name, 'play'); }
  function thingSound(item, event) { /* взять (take) или положить (put) вещь: дерево, металл, ткань, кольцо… У вещи с суффиксом — набор основы */
    if (!thingKits) { thingKits = {}; Object.keys(SPELL_SOUND.things).forEach(function (g) { SPELL_SOUND.things[g].items.forEach(function (id) { thingKits[id] = g; }); }); }
    const kit = item && thingKits[item.baseId || item.id]; if (kit) spellSound('thing:' + kit, event); return true;
  }
  /* Окно d открывается: open сейчас, close — когда закроют. Звать там же, где showModal. */
  function windowSound(d, open, close) { if (open) uiSound(open); d.addEventListener('close', function () { uiSound(close); }, { once: true }); }
  window.AzerotWindowSound = windowSound; /* окно экипировки — script-16 */
  const TAB_SOUND = { hero: ['sheetOpen', 'sheetClose'], book: ['bookOpen', 'bookClose'], more: ['menuOpen', 'menuClose'] }; /* у отряда своего окна в Classic нет */
  function tabSound(was, now) { if (was === now || $('bnav').hidden) return; if (TAB_SOUND[now]) uiSound(TAB_SOUND[now][0]); else if (TAB_SOUND[was]) uiSound(TAB_SOUND[was][1]); }
  /* Добыча боя: монеты, за ними лучшая вещь. */
  function lootSound(coins, items) {
    const best = (items || []).slice().sort(function (a, b) { return lootRank(b.item) - lootRank(a.item); })[0]; if (coins) uiSound('coins');
    if (best) setTimeout(function () { thingSound(best.item, 'take'); }, coins ? 350 : 0);
  }
