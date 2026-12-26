  /* Смерть, как в Classic (владелец 2026-12-26: «серая карта, бежишь духом к трупу автоматически и ресаешься»): погиб весь отряд и героя некому
     воскресить — дух сам бежит от кладбища к телу и встаёт там с половиной здоровья и маны (B.RETURN). Какое кладбище, скорость и путь — src/core/spirit.js
     (B.spirit). hero.spirit = { z, x, y, at } — где лежит тело, пока герой — дух; место героя (zone, pos) в это время — место духа, поэтому перезагрузка
     посреди пути ничего не теряет. «Ещё раз» в итогах — тот же бой сразу: герой уже у тела.
     В подземелье («да, как в классик») тело — у входа: там отряд встаёт, и поход идёт дальше с той же комнаты (hero.dungeon, src/core/dungeon-run.js). */
  function cleanSpirit(s) { return B.spirit.clean(s, ZONE_KEYS); }
  function spiritText() { return S.hero.dungeon ? 'Дух сам добежит от кладбища ко входу в подземелье. Отряд встанет там с половиной здоровья и маны и продолжит с этой же комнаты.' : 'Дух сам добежит от кладбища к телу и встанет там с половиной здоровья и маны.'; }
  /* Ближайшее к точке p место зоны z; road — только стоящее на дороге. */
  function spiritPlace(z, p, road) {
    return Object.keys(PLACES).filter(function (k) { return PLACES[k].z === z && (!road || ROADS.some(function (r) { return r[0] === k || r[1] === k; })); }).sort(function (a, b) { return pdist(PLACES[a], p) - pdist(PLACES[b], p); })[0] || ZONES[z].entry;
  }
  /* Бой проигран: тело остаётся здесь, дух — на кладбище. Нет кладбища в данных — герой встаёт на месте. */
  function spiritLeave() {
    const c = S.hero, z = heroZone(), p = mePos(), at = c.at && PLACES[c.at] && PLACES[c.at].z === z ? c.at : null, yard = B.spirit.yard(z, at || spiritPlace(z, p), p);
    if (!yard) return;
    c.spirit = { z: z, x: p.x, y: p.y, at: at }; c.zone = yard.z; c.pos = { x: yard.x, y: yard.y }; c.at = null;
  }
  /* Герой снова у тела, живой; время вне боя идёт отсюда. */
  function spiritBack() {
    const c = S.hero, s = c.spirit; c.spirit = null; c.zone = s.z; c.pos = { x: s.x, y: s.y }; c.at = s.at; c.vitals.at = Date.now(); S.view = s.z; S.trip = null;
  }
  /* Дорога духа. after — что сказать или сделать, когда он встал (засада, сопровождение: 220). */
  function spiritRun(after) {
    if (!S.hero || !S.hero.spirit) return;
    S.trip = { skip: false, goal: '' }; spiritStep(after);
  }
  function spiritStep(after) {
    const s = S.hero.spirit, z = heroZone(), end = spiritPlace(s.z, s, true), leg = z === s.z ? null : (worldRoute(end) || [])[0], goal = leg ? spot(leg.from) : s;
    if (z !== s.z && !leg) { spiritRise(after); return; }
    S.view = z; window.AzerothAudio.world(soundPlace(), 'spirit'); /* музыка духа, фон зоны */
    walkTo({ x: goal.x, y: goal.y, way: B.spirit.way(roadLine(spiritPlace(z, mePos(), true), leg ? leg.from : end), mePos(), goal), caption: S.hero.dungeon ? 'Дух бежит ко входу' : 'Дух бежит к телу', still: reduced }, function () {
      if (!leg) { spiritRise(after); return; }
      standAt(leg.to); spiritStep(after); /* тело за границей зоны: кладбище Альтерака — в Южнобережье */
    });
  }
  function spiritRise(after) {
    spiritBack(); const units = vitalsUnits(), mana = units.some(function (m) { return m.key === 'me' && m.maxMana; });
    vitalsAte = {}; vitalsPass(units, 0); save(); showWorld('map'); mapZoomStep(0);
    tvToast('Вы снова живы<br>' + Math.round(B.RETURN.hp * 100) + '% здоровья' + (mana ? ' и маны' : ''));
    if (after) after();
    dungeonResume();
  }
  function spiritBodyHtml() {
    const c = S.hero, s = c.spirit; if (!s || s.z !== S.mapZ) return '';
    return '<div class="me corpse" style="left: ' + s.x + '%; top: ' + s.y + '%; --cc: var(--c-' + c.cls + ')" aria-hidden="true">' + classBadge(c.cls, effectiveSpec(c)) + '</div>';
  }
  /* Поход после гибели отряда. Запись живёт от гибели до победы в этой комнате, выхода или ухода из боя; сохранение без неё — как раньше. */
  function cleanDungeon(r) { return B.dungeonRun.clean(r, B.DUNGEONS, B.ENEMIES, B.SKILLS); }
  /* Отряд снова в подземелье: run — тот же поход, здоровье и мана — из hero.vitals. */
  function dungeonBack() {
    const rec = S.hero.dungeon; S.enc = 'dungeon:' + rec.dk; S.pick = null; S.amb = null;
    if (S.hero.spirit) spiritBack();
    const units = vitalsUnits(); vitalsEntered = 1; /* раны — от гибели, а не от спешки: совет о еде (210) не нужен */
    run = B.dungeonRun.resume(newDungeonRun(), rec, function (key) { const m = units.find(function (u) { return u.key === key; }); return { hp: Math.max(1, Math.round(m.hp)), maxHp: m.maxHp, unit: m.unit, mana: Math.round(m.mana), maxMana: m.maxMana }; });
    run.dmLootReady = true; save();
  }
  /* Экран между комнатами: сюда приводит дух и сюда же — вход в игру, закрытую на нём. */
  function dungeonResume() {
    if (run || !S.hero || !S.hero.dungeon) return;
    dungeonBack(); runScreen(); resultShow('Отряд снова в подземелье', ...tailHtml());
  }
  /* После отдыха: запись и здоровье — как стали. */
  function dungeonKeep() {
    if (!S.hero || !S.hero.dungeon) return;
    S.hero.dungeon = B.dungeonRun.keep(run); const units = vitalsUnits();
    run.party.forEach(function (p, i) { const m = units.find(function (u) { return u.key === p.key; }), c = run.carry[i]; m.hp = c.hp / c.maxHp * m.maxHp; m.mana = c.maxMana ? c.mana / c.maxMana * m.maxMana : 0; });
    vitalsKeep(units); save();
  }
