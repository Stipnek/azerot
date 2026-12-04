  function syncLevel() {
    if (S.hero && S.main) {
      if (!S.specs.me || !B.CLASSES[S.main].specs[S.specs.me]) S.specs.me = B.CLASSES[S.main].def;
      S.level = hLevel('me');
      const auto = S.hero.autoSpec15;
      /* Шаг 3б: случайного спека больше нет — на 10 игрок выбирает его в окне (specPickShow: после «Нового уровня» и при входе в мир). */
      if (!ARMS_HERO_MODE && S.level < SPEC_LEVEL && !S.allSpecs) S.specs.me = startSpec(S.main);
    }
    applyDailyLevels();
  }
  const DAY = 24 * 60 * 60 * 1000; /* перезарядка ежедневных заданий: 24 часа (решение 16 ноября) */
  function applyDailyLevels() {
    const w = Math.max(2, Math.min(17, S.level + 1)), b = Math.max(3, Math.min(18, S.level + 2));
    ['dw1', 'dw2', 'dw3', 'daily_gather'].forEach(function (k) { if (B.ENCOUNTERS[k]) B.ENCOUNTERS[k].level = w; });
    if (B.ENCOUNTERS.daily_boss) B.ENCOUNTERS.daily_boss.level = b;
    if (B.DUNGEONS.waves) B.DUNGEONS.waves.level = w;
    const m = Math.max(2, Math.min(17, S.level));
    ['mc1', 'mc2', 'mc3'].forEach(function (k) { if (B.ENCOUNTERS[k]) B.ENCOUNTERS[k].level = m; });
    if (B.DUNGEONS.murlocs) B.DUNGEONS.murlocs.level = m;
  }

  const $ = function (id) { return document.getElementById(id); };
  const esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  const RN = B.ROLE_NAMES;
  const LV_WORD = { red: 'очень опасно', orange: 'опасно', yellow: 'по уровню', green: 'легко', grey: 'слишком легко' };

  function lvBadge(lvl, elite) {
    const col = B.levelColor(S.level, lvl);
    return '<span class="lv lv-' + col + '" title="' + LV_WORD[col] + '">' + lvl + (elite ? ' элита' : '') + '</span>';
  }

  function encOf(key) {
    if (typeof key === 'string' && key.indexOf('dungeon:') === 0) {
      const d = B.DUNGEONS[key.slice(8)]; if (!d) return null;
      return { name: d.name, place: d.place, type: 'dungeon', size: d.size, level: d.level, elite: d.elite !== false, daily: !!d.daily, xp: d.rooms.reduce(function (a, r) { return a + B.ENCOUNTERS[r].xp; }, 0), text: d.text, tip: d.tip, rooms: d.rooms, rests: d.rests };
    }
    return B.ENCOUNTERS[key] && !B.ENCOUNTERS[key].room ? B.ENCOUNTERS[key] : null;
  }
  function isDungeon(key) { return typeof key === 'string' && key.indexOf('dungeon:') === 0; }
  const LS_CLEARED = 'azeroth-ab-cleared-v1';
  function isCleared(dk) { try { return !!JSON.parse(localStorage.getItem(LS_CLEARED) || '{}')[dk]; } catch (e) { return false; } }
  function setCleared(dk) { try { const o = JSON.parse(localStorage.getItem(LS_CLEARED) || '{}'); o[dk] = true; localStorage.setItem(LS_CLEARED, JSON.stringify(o)); } catch (e) {} }
  function autoAllowed() { return isDungeon(S.enc) && S.testClear === true; }
  function dungeonLine(e) { return (e.daily ? 'Волны: ' : 'Боссы: ') + e.rooms.map(function (r) { return esc(B.ENCOUNTERS[r].name); }).join(', ') + '.' + (e.rests ? ' Отдыхов за забег: ' + e.rests + '.' : ''); }
  function updateRunOpts() {
    const box = $('runopts');
    if (!isDungeon(S.enc)) { box.hidden = true; return; }
    box.hidden = false;
    const ok = autoAllowed();
    $('chk-auto').checked = S.auto && ok; $('chk-auto').disabled = !ok;
    $('chk-test').checked = S.testClear;
    $('skipbtn').disabled = !ok; $('skipbtn').hidden = !ok; ($('chk-auto').closest('label') || $('chk-auto')).hidden = !ok; $('runnote').hidden = !ok; if (!ok) S.auto = false;
    $('runnote').textContent = ok ? 'Авто выбирает после каждого босса: дальше, отдых или выйти. Пропуск сразу даёт итог забега.' : 'Автопробег и пропуск доступны только для тестирования.';
  }

  function foeLine(e) {
    const f = B.lvlFactor(e.level), seen = {}, parts = [];
    e.enemies.forEach(function (key) {
      if (seen[key]) { seen[key].n++; return; }
      seen[key] = { n: 1, d: B.ENEMIES[key] };
      parts.push(key);
    });
    return 'Враги ' + e.level + ' ур.: ' + parts.map(function (key) {
      const x = seen[key];
      return esc(x.d.name) + (x.n > 1 ? ' ×' + x.n : '') + ' (' + Math.round(x.d.hp * f * (B.enemyCurve ? B.enemyCurve(e.level, 'hp', e.size === 1 && e.type !== 'dungeon') : 1)) + ' ХП, удар ~' + Math.round(x.d.atk * f * (B.enemyCurve ? B.enemyCurve(e.level, 'atk', e.size === 1 && e.type !== 'dungeon') : 1)) + ')';
    }).join(', ') + '.';
  }

