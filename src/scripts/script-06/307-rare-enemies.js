  /* Редкие враги на карте (план 2.4): метка стоит, пока враг на месте (src/core/rare-spawns.js), её окно — то же, что у задания (#jd), дорога и бой — те же.
     Данные — B.rares (scripts/build_rare_enemies.py). hero.rares = { враг: мс победы }. S.rare — чьё окно открыто: { key, n — номер места }.
     Дракон вокруг портрета — рамка цели Classic, как в бою (130): редкий — серебряный, редкий элитный — золотой (владелец 2026-12-27).
     Портрет — враг того же вида (look): свой портрет только у того, для кого похожего врага в игре нет. */
  Object.keys(B.rares).forEach(function (key) { ENEMY_WOW_ICON[key] = ENEMY_WOW_ICON[key] || ENEMY_WOW_ICON[B.rares[key].look]; B.ENCOUNTERS[key].place = ZONES[B.rares[key].zone].name; });
  Object.keys(B.rareMinions).forEach(function (key) { ENEMY_WOW_ICON[key] = ENEMY_WOW_ICON[B.rareMinions[key].look]; });
  function cleanRares(killed) { return B.rareSpawns.clean(killed, B.rares, Date.now()); }
  function rareSpot(key) { return B.rareSpawns.spot(key, B.rares[key], S.hero.rares = S.hero.rares || {}, Date.now()); }
  function rarePoint(key, n) { const p = B.rares[key].spots[n]; return { z: B.rares[key].zone, x: p[0], y: p[1], name: B.ENEMIES[key].name }; }
  /* Кто сейчас на карте зоны; на обучении редких нет. */
  function raresHere(z) {
    if (!S.hero || S.hero.onboarding && !qDone('tutorial_team')) return [];
    return Object.keys(B.rares).filter(function (key) { return B.rares[key].zone === z && rareSpot(key) !== -1; });
  }
  function rareMarks() {
    return raresHere(S.mapZ).map(function (key) {
      const n = rareSpot(key), p = rarePoint(key, n), e = B.ENCOUNTERS[key];
      return '<button type="button" class="qn rare' + (e.elite ? ' grp' : '') + (p.x < 22 ? ' lft' : p.x > 78 ? ' rgt' : '') + '" data-rare="' + key + '" style="left: ' + p.x + '%; top: ' + p.y + '%" aria-pressed="' + !!(S.rare && S.qopen && S.rare.key === key) + '" aria-label="Редкий враг: ' + esc(e.name) + ', ' + e.level + ' ур.">'
        + '<span class="mk" aria-hidden="true">' + unitBadge({ side: 'enemy', key: key }) + '<span class="rare-dragon' + (B.rares[key].elite ? ' elite' : '') + '"></span>' + (e.elite ? '<span class="grpb">' + gameIcon('group') + '</span>' : '') + '</span><span class="nmx">' + esc(e.name) + '</span></button>';
    }).join('');
  }
  /* Метка не ложится на задание, службу и другую метку: сдвигается от своего места на столько пикселей, сколько нужно на карте без увеличения. */
  function rarePlace() {
    const map = $('map'), marks = Array.from(map.querySelectorAll('.qn.rare')); if (!marks.length || !map.clientWidth) return;
    const zoom = MAP_ZOOMS[mapZoomLv] || 1, w = map.clientWidth / zoom, h = map.clientHeight / zoom;
    const at = function (el) { const by = el.classList.contains('by') ? el.offsetWidth * (el.classList.contains('rgt') ? -.95 : .95) : 0; /* .by — рядом со значком таверны */ return { x: parseFloat(el.style.left) / 100 * w + by, y: parseFloat(el.style.top) / 100 * h, r: Math.max(el.offsetWidth, el.offsetHeight) / 2 }; };
    const taken = Array.from(map.querySelectorAll('.qn:not(.rare), .az-gather, .inn')).map(at);
    marks.forEach(function (el) {
      const p = at(el), free = function (x, y) { return x >= p.r && y >= p.r && x <= w - p.r && y <= h - p.r && taken.every(function (t) { return Math.hypot(t.x - x, t.y - y) >= t.r + p.r; }); };
      for (let d = 0; d <= 160; d += 4) {
        const turn = Array.from({ length: d ? 16 : 1 }, function (_, i) { const a = i * Math.PI / 8; return [Math.round(Math.cos(a) * d), Math.round(Math.sin(a) * d)]; }).find(function (s) { return free(p.x + s[0], p.y + s[1]); });
        if (!turn) continue;
        el.style.marginLeft = turn[0] + 'px'; el.style.marginTop = turn[1] + 'px'; p.x += turn[0]; p.y += turn[1]; break;
      }
      taken.push(p);
    });
  }
  function rareOpen(key) { S.rare = { key: key, n: rareSpot(key) }; S.hub = null; S.qopen = true; renderMap(); }
  /* Своя добыча врага: вещи, которые можно надеть, с заметным шансом; остальное — общая добыча мира. */
  function rareLoot(key) {
    return tableLootList([B.WORLD_LOOT.creatures[key] || {}], true).map(function (l) { return { item: questLootItem(l.id), chance: l.chance }; })
      .filter(function (l) { return l.item && l.item.slot && l.chance >= .1; }).sort(function (a, b) { return b.chance - a.chance; });
  }
  /* Кто этот враг (владелец 2026-12-27: «странная инфа у редких… что-то интересное писать»): вид, здоровье, свита и умения Classic — из боя с ним, место — ближайшее
     на карте, через сколько вернётся после победы — respawn. Текст умения — что делает, без «каждые N с»: точные числа — в карточке врага в бою. */
  const rareFacts = {};
  function rareFact(key) {
    if (rareFacts[key]) return rareFacts[key];
    const e = B.ENCOUNTERS[key], foes = B.createBattle({ party: [{ cls: 'warrior', level: e.level }], main: 'warrior', encounter: key, level: e.level, seed: 1 }).enemies, me = foes.find(function (x) { return x.key === key; });
    return rareFacts[key] = { hp: me.maxHp, type: me.creature && me.creature !== 'none' ? B.creatureSchools.TYPES[me.creature] : '', with: foes.filter(function (x) { return x !== me; }).map(function (x) { return x.name; }),
      skills: me.eskills.map(function (s) {
        const low = /При здоровье не выше (\d+)%/.exec(s.text), what = s.text.split('. ')[0].replace(/^Вместо удара: /, '').replace(/; произнесение .*$/, '').replace(/[.\s]+$/, '');
        return { name: s.name, icon: cardEffIcon(s), text: what && what[0].toUpperCase() + what.slice(1) + (low && what.indexOf('При здоровье') !== 0 ? ' — когда здоровья меньше ' + low[1] + '%' : '') };
      }) };
  }
  function rarePlaceName(r) {
    const p = rarePoint(r.key, r.n), near = Object.keys(PLACES).filter(function (k) { return PLACES[k].z === p.z && !PLACES[k].svc && !/›/.test(PLACES[k].label || ''); }).sort(function (a, b) { return pdist(PLACES[a], p) - pdist(PLACES[b], p); })[0];
    return near ? PLACES[near].name : ZONES[p.z].name;
  }
  function rareBack(key) {
    const t = B.rares[key].respawn.map(function (s) { return String(Math.round(s / 360) / 10).replace('.', ','); }); return t[0] === t[1] ? t[0] + ' ч' : t.join('–') + ' ч';
  }
  function rareJournal() {
    const key = S.rare.key, e = B.ENCOUNTERS[key], coins = B.WORLD_LOOT.coins[key], xp = B.xpFor(hLevel('me'), e), loot = rareLoot(key), f = rareFact(key);
    S.enc = key;
    $('jd').innerHTML = '<h3>' + esc(e.name) + '</h3><p class="q-sub"><span>Уровень ' + lvBadge(e.level, e.elite) + (f.type ? ' · ' + f.type : '') + ' · Редкий враг' + (e.size === 1 ? '' : ', до ' + e.size + ' героев') + '</span></p>'
      + '<div class="q-body"><div class="rare-who"><span class="rare-face">' + unitBadge({ side: 'enemy', key: key }) + '</span><p>Рядом: <b>' + esc(rarePlaceName(S.rare)) + '</b><br>Здоровье: <b>' + f.hp + '</b>' + (f.with.length ? '<br>С ним: <b>' + esc(f.with.join(', ')) + '</b>' : '') + '<br>После победы вернётся через ' + rareBack(key) + '</p></div>' + (e.size === 1 ? '' : '<p class="qw" id="q-who"><i>' + gameIcon('group') + '</i> Пойдут: ' + fightersText(battleParty()) + '</p>')
      + undeadNote(e)
      + (f.skills.length ? '<section aria-label="Чем опасен"><h4>Чем опасен</h4><ul class="rare-skills">' + f.skills.map(function (s) { return '<li><span class="ui-slot">' + s.icon + '</span><p><b>' + esc(s.name) + '</b>' + (s.text ? '<br>' + esc(s.text) : '') + '</p></li>'; }).join('') + '</ul></section>' : '')
      + '<section class="az-quest-rewards" aria-label="Что даст победа"><h4>За победу</h4><p>' + (xp ? xp + ' опыта' : 'опыта нет') + (coins ? ', от ' + moneyHtml(coins[0]) + ' до ' + moneyHtml(coins[1]) : '') + '</p>'
      + (loot.length ? '<p>Может выпасть:</p><div class="ui-items">' + loot.map(function (l) { return questLootRow(S.hero, l.item, 1, null).outerHTML; }).join('') + '</div>' : '') + '</section></div>'
      + '<div class="row">' + (e.size === 1 ? '' : '<button class="btn" id="rare-party">Сменить состав</button>') + '<button class="go" id="rare-fight">Напасть</button></div>';
    $('jmsg').textContent = ''; $('jmsg').classList.remove('ok'); $('runopts').hidden = true;
    fitQuestTitle();
  }
  /* По дорогам до ближайшей к врагу точки дороги, оттуда напрямик (владелец 2026-12-27), не заходя в место на конце этой дороги (2026-12-31); кто уже ближе — сразу напрямик. */
  function rareGo() {
    const r = S.rare; if (!r || !elwynnGatherFree() || S.trip) return;
    if (!battleParty().length) { pickParty(); return; }
    if (rareSpot(r.key) !== r.n) { S.qopen = false; renderMap(); tvToast(esc(B.ENEMIES[r.key].name) + ': уже ушёл.'); return; }
    const p = rarePoint(r.key, r.n), road = nearRoad(p.z, p);
    const go = function (calm) {
      const way = pointLine(p);
      walkTo(Object.assign({ way: way }, p), function (stopped) {
        if (stopped) { (sneakOn() ? sneakMeet : ambush)(function () { go(true); }); return; }
        S.enc = r.key; startBattle();
      }, calm || way.length < 3 ? 0 : roadAmbush());
    };
    if (heroZone() === p.z && (!road || pointLine(p).length < 3)) { go(); return; }
    /* другая зона, полёт или камень: до места, где герой окажется в зоне врага */
    const len = function (k) { const w = worldWay(k); return w ? w.len : Infinity; }, near = !road ? ZONES[p.z].entry : len(road.a) <= len(road.b) ? road.a : road.b, trip = bestWay(near), leg = trip && trip.legs[trip.legs.length - 1];
    if (trip && !leg) { autoTravel(); go(); } else travel(leg ? leg.to : near, function () { go(); }, p.name);
  }
  /* Победа над редким врагом: опыт за убийство, как за врага задания, и время возрождения. */
  function rareWon(state) {
    if (!S.hero || !B.rares[state.encounter] || state.result !== 'win') return;
    B.rareSpawns.kill(S.hero.rares = S.hero.rares || {}, state.encounter, Date.now());
    state.restXp = giveXp(B.ENCOUNTERS[state.encounter]).rest; syncLevel(); save();
  }
  /* Враг пришёл или ушёл, пока карта открыта. */
  setInterval(function () {
    if (document.hidden || !mapShown() || S.qopen || !elwynnGatherFree()) return;
    const shown = Array.from($('map').querySelectorAll('.qn.rare'), function (el) { return el.dataset.rare; }).join();
    if (shown !== raresHere(S.mapZ).join()) renderMap();
  }, 30000);
