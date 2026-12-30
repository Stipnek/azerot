  function syncLevel() {
    if (S.hero && S.main) {
      if (!S.specs.me || !B.CLASSES[S.main].specs[S.specs.me]) S.specs.me = B.CLASSES[S.main].def;
      S.level = hLevel('me');
    }
  }

  const $ = function (id) { return document.getElementById(id); };
  const esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  const RN = B.ROLE_NAMES;
  const LV_WORD = { red: 'очень опасно', orange: 'опасно', yellow: 'по уровню', green: 'легко', grey: 'слишком легко' }, LV_NEAR = ['yellow', 'green', 'orange', 'red', 'grey']; /* от самого подходящего герою */

  function lvBadge(lvl, elite) {
    const col = B.levelColor(S.level, lvl);
    return '<span class="lv lv-' + col + '" title="' + LV_WORD[col] + '">' + lvl + (elite ? ' элита' : '') + '</span>';
  }

  function encOf(key) {
    if (typeof key === 'string' && key.indexOf('dungeon:') === 0) {
      const d = B.DUNGEONS[key.slice(8)]; if (!d) return null;
      return { name: d.name, place: d.place, type: 'dungeon', size: d.size, level: d.level, elite: d.elite !== false, xp: d.rooms.reduce(function (a, r) { return a + B.ENCOUNTERS[r].xp; }, 0), text: d.text, rooms: d.rooms };
    }
    return B.ENCOUNTERS[key] && !B.ENCOUNTERS[key].room ? B.ENCOUNTERS[key] : null;
  }
  function isDungeon(key) { return typeof key === 'string' && key.indexOf('dungeon:') === 0; }
  const LS_CLEARED = 'azeroth-ab-cleared-v1';
  function setCleared(dk) { try { const o = JSON.parse(localStorage.getItem(LS_CLEARED) || '{}'); o[dk] = true; localStorage.setItem(LS_CLEARED, JSON.stringify(o)); } catch (e) {} }
  function wasCleared(dk) { try { return JSON.parse(localStorage.getItem(LS_CLEARED) || '{}')[dk] === true; } catch (e) { return false; } } /* хоть раз пройдено на этом устройстве: «Авто» у входа (225) */
  function autoAllowed() { return isDungeon(S.enc) && S.testClear === true; }
  function updateRunOpts() {
    const box = $('runopts');
    box.hidden = !autoAllowed(); /* пропуск — только для проверок, галочка — «Ещё» → «Тест» (renderMore, 350) */
  }


