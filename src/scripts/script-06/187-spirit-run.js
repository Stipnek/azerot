  /* Смерть, как в Classic (владелец 2026-12-26: «серая карта, бежишь духом к трупу автоматически и ресаешься»): погиб весь отряд и героя некому
     воскресить — дух сам бежит от кладбища к телу и встаёт там с половиной здоровья и маны (B.RETURN). Какое кладбище, скорость и путь — src/core/spirit.js
     (B.spirit). hero.spirit = { z, x, y, at } — где лежит тело, пока герой — дух; место героя (zone, pos) в это время — место духа, поэтому перезагрузка
     посреди пути ничего не теряет.
     В подземелье («да, как в классик») тело — у входа: там отряд встаёт, и поход идёт дальше с той же комнаты (hero.dungeon, src/core/dungeon-run.js). */
  function cleanSpirit(s) { return B.spirit.clean(s, ZONE_KEYS); }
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
    const c = S.hero, s = c.spirit; c.spirit = null; c.zone = s.z; c.pos = { x: s.x, y: s.y, road: 1 }; c.at = s.at; c.vitals.at = Date.now(); S.view = s.z; S.trip = null;
  }
  /* Камень души после гибели всего отряда (Classic: окно смерти предлагает «Воспользоваться камнем души» или отпустить дух): враги ушли, тот, на ком камень,
     встаёт на месте боя с числами ранга и поднимает остальных, как после любого боя (B.partyAid). Кнопка есть, только если так встаёт и сам герой.
     stoneUp — { who: здоровье отряда для hero.vitals, by: кто ставил камень } до выбора в итогах; закрытая страница — дух бежит. */
  let stoneUp = null;
  function stoneAid(part, fighters) {
    const u = fighters.find(function (h) { return h.soulstone && part.some(function (m) { return m.key === h.pkey; }); }); if (!u) return null;
    const by = fighters.find(function (h) { return h.id === u.soulstone.src; }), team = part.map(function (m) { return Object.assign({}, m, { meal: {} }); }), m = team.find(function (x) { return x.key === u.pkey; });
    m.hp = Math.min(m.maxHp, u.soulstone.hp); m.mana = m.maxMana ? Math.min(m.maxMana, u.soulstone.mana * m.unit) : 0;
    if (B.partyAid(team.map(function (x) { return x.hero; }), team).some(function (a) { return a.act === 'return' && team[a.target].key === 'me'; })) return null;
    return { units: team, by: by && by.pkey };
  }
  function stoneRise() {
    const s = stoneUp, c = S.hero; if (!s || !c.spirit) return; stoneUp = null;
    const rest = vitalsUnits().filter(function (m) { return !s.units.some(function (x) { return x.key === m.key; }); });
    spiritBack(); vitalsKeep(s.units.concat(rest));
    if (c.dungeon) c.dungeon.inside = 1;
    if (c.dungeon && s.by) { const cd = c.dungeon.cd; cd[s.by] = (cd[s.by] || []).filter(function (k) { return k !== 'soulstoneUsed'; }).concat('soulstoneUsed'); } /* раз за заход */
    spellSound('outside:soulstone', 'cast'); save(); toPrep(); tvToast('Камень души<br>Вы снова живы');
  }
  /* Кнопки итогов после гибели: с камнем — выбор, как в Classic; без него — на карту, где дух бежит сам. */
  function deathButtons() { return stoneUp ? '<button class="go" id="stonerise">Встать с камнем души</button><button class="btn" id="back">Бежать с кладбища</button>' : '<button class="btn" id="back">На карту</button>'; }
  /* Дорога духа. after — что сказать или сделать, когда он встал (засада, сопровождение: 220). */
  function spiritRun(after) {
    if (!S.hero || !S.hero.spirit) return;
    S.trip = { goal: '' }; spiritStep(after);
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
    dungeonBack(); runScreen(); const tail = tailHtml(); resultShow('Отряд снова в подземелье', '<p>' + esc(B.DUNGEONS[run.dk].name) + ' · ' + run.kills + ' из ' + run.rooms.length + '</p>' + (doorRepairs().length ? '<p class="hint" id="doorspoilt">' + esc(doorSpoilt()) + '</p>' : '') + tail[0], tail[1], (tail[2] || '') + (tail[3] || ''));
    doorButton();
  }
  /* Починка у входа после гибели отряда (владелец 2026-12-31): в Classic оттуда бегут к кузнецу и возвращаются, убитые враги мертвы; у нас вместо дороги —
     кнопка. Чинится всё надетое, цена торговца (repairList, 020). Внутри, между комнатами, её нет. */
  function doorRepairs() { if (run.inside) return []; const worn = Object.values(S.hero.gear || {}); return repairList(S.hero).filter(function (x) { return worn.indexOf(x.item.id) !== -1; }); }
  function doorSpoilt() { const gone = doorRepairs().filter(function (x) { return gearBroken(S.hero, x.item); }); return gone.length ? 'Сломано и не действует: ' + gone.map(function (x) { return x.item.name; }).join(', ') + '.' : 'Надетые вещи повреждены.'; }
  function doorButton() {
    const list = doorRepairs(), cost = list.reduce(function (sum, x) { return sum + x.price; }, 0), next = $('rnext'); if (!list.length || !next) return;
    const b = gearButton('', doorRepair); b.id = 'rrepair'; b.disabled = S.money < cost; b.innerHTML = (b.disabled ? 'Не хватает денег на починку: ' : 'Починить вещи за ') + moneyHtml(cost); next.before(b);
  }
  function doorRepair() {
    if (!run || run.state !== 'between' || dungeonGearDialog && dungeonGearDialog.open || !repairGear(S.hero, doorRepairs())) return;
    uiSound('repair');
    const saved = save() === true; renderHead(); $('rrepair').remove(); $('doorspoilt').textContent = saved ? 'Все надетые вещи починены.' : 'Не удалось сохранить. Не закрывайте игру.';
  }
  /* После отдыха: запись и здоровье — как стали. */
  function dungeonKeep() {
    if (!S.hero || !S.hero.dungeon) return;
    S.hero.dungeon = B.dungeonRun.keep(run); const units = vitalsUnits();
    run.party.forEach(function (p, i) { const m = units.find(function (u) { return u.key === p.key; }), c = run.carry[i]; m.hp = c.hp / c.maxHp * m.maxHp; m.mana = c.maxMana ? c.mana / c.maxMana * m.maxMana : 0; });
    vitalsKeep(units); save();
  }
