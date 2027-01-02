  function questFight() {
    const e = encOf(S.enc), bp = battleParty();
    if (!bp.length) { pickParty(); return; }
    if (e.type === 'talk') return;
    goDo(S.enc);
  }
  /* Состав для открытого задания — вкладка «Отряд» (renderPrep, 110). own — задание меньше полного отряда: на вкладке те, кто пойдёт, выбор только
     для этого задания, сам отряд не меняется (070). Иначе, как раньше, меняется отряд. Уйти со вкладки — то же, что «ОК». */
  function pickParty() { const go = battleParty().slice(), own = encOf(S.enc).size < LIMIT; S.pick = { prev: S.party.slice(), own: own }; if (own) S.party = go; showWorld('party'); }
  function pickEnd(keep) {
    const p = S.pick, keys = S.party; if (!p) return;
    S.pick = null; if (p.own || !keep) S.party = p.prev;
    if (p.own && keep) questPickSet(keys);
    save();
  }

  /* ---------- battle ---------- */
  let bd = {};
  let playing = false, barUid = null;
  let st = null, timer = null, speed = 1, paused = false, cardPause = null, toks = {}, lines = [], logIdx = 0, shownFoes = 0, saidLow = {};
  const GROUND = 72;
  const PORTRAIT_MQ = window.matchMedia ? window.matchMedia('(orientation: portrait)') : { matches: false };
  /* Телефон: ряды снизу вверх — передний ряд героев (стоит над полосой каста), задний, враги, второй ряд врагов. Расстояния — в единицах боя
     (--u, styles.css #stage), по высоте фигурки с полосами и эффектами, чтобы соседние ряды не налезали; нет места — сжимаются поровну. */
  /* Место героя: [слева %, доля пути от нижнего ряда к верхнему]. Танк впереди всех (владелец 2026-12-30), остальные — клином за ним, лекарь сзади;
     отряд без бойцов держится дальше от врага, а до троих — в нижнем ряду, как и один герой. */
  const HERO_P = [[50, 1], [18, .5], [82, .5], [37, 0], [63, 0]], HERO_P_FEW = [[50, .5], [22, 0], [78, 0]], HERO_P_FAR = [[50, .75]].concat(HERO_P.slice(1));
  const FOE_P = [[50, 0], [24, 0], [76, 0], [37, 1], [63, 1]];
  const FOE_P_BOSS = [[50, 0], [18, 0], [82, 0], [30, 1], [70, 1]];
  function portraitRows() {
    const f = $('tokens').getBoundingClientRect(), u = $('cast').offsetHeight && parseFloat(getComputedStyle($('cast')).columnGap) / .6; /* --u в пикселях: просвет полосы каста — .6 */
    if (!u || !f.height) return { hero: [72, 62], foe: [46, 36] };
    const front = $('cast').getBoundingClientRect().top - f.top - 1.9 * u, frame = st.enemies.some(framed), boss = st.enemies.some(function (e) { return e.boss; });
    const rows = [st.heroes.length > 3 ? 13.3 : 9.5, 14.8, st.enemies.length > 3 ? 11.4 : 0], sum = rows[0] + rows[1] + rows[2];
    const room = front - 8 - Math.max(48, 6 * u) - ((frame ? 20.5 : 13.8) + (boss ? 15.7 : 13.3)) * u; /* сверху — кнопки и рамка цели, под ними фигурка врага с полосами */
    const k = Math.max(.6, Math.min(1, room / sum / u)) * u, pc = function (y) { return y / f.height * 100; };
    return { hero: [pc(front), pc(front - rows[0] * k)], foe: [pc(front - (rows[0] + rows[1]) * k), pc(front - (rows[0] + rows[1] + (rows[2] || 11.4)) * k)] };
  }
  function heroPos(i) { if (!PORTRAIT_MQ.matches) return [HERO_X[Math.min(4, i)], GROUND]; const n = st.heroes.length, few = n < 4, far = !st.heroes.some(isMelee), p = (few ? HERO_P_FEW : far ? HERO_P_FAR : HERO_P)[Math.min(4, i)], rows = portraitRows().hero;
    const ahead = few && (n === 1 || far) ? 0 : p[1]; return [p[0], rows[0] + (rows[1] - rows[0]) * ahead]; }
  function foePos(i) { if (!PORTRAIT_MQ.matches) return [foeSlots()[Math.min(4, i)], GROUND]; const p = (st.enemies.some(function (e) { return e.boss; }) ? FOE_P_BOSS : FOE_P)[Math.min(4, i)]; return [p[0], portraitRows().foe[p[1]]]; }
  const HERO_X = [44, 36.5, 29, 21.5, 14];
  const FOE_X = [56, 63.5, 71, 78.5, 86];
  const FOE_X_BOSS = [58, 67.5, 77, 86, 95];
  const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const SAY = {
    warrior: { crit: ['Получай!', 'Вот это удар!'], low: ['Ещё стою!'], oom: [] },
    paladin: { crit: ['Свет со мной!'], low: ['Держись, Свет!'], oom: ['Силы на исходе...'] },
    druid: { crit: ['Сила леса!'], low: ['Природа, помоги!'], oom: ['Мана кончается!'] },
    priest: { crit: ['Свет карает!'], low: ['Молюсь о защите...'], oom: ['Мана на исходе!', 'Мне нечем лечить!'] },
    mage: { crit: ['Горите!', 'Идеально!'], low: ['Прикройте меня!'], oom: [] },
    hunter: { crit: ['Точно в цель!'], low: ['Меня ранили!'], oom: [] },
    warlock: { crit: ['Тьма голодна!'], low: ['Не сейчас...'], oom: [] },
    rogue: { crit: ['Сзади не ждал?', 'Чисто сработано!'], low: ['Пора уходить в тень...'], oom: [] },
  };

  /* Ближний боец: не лекарь и автоатака не дальняя (жезл, лук). Такие подбегают к цели, дальние стоят на месте. */
  /* PLAY-05: бес чернокнижника кидает огненные стрелы издалека; остальные питомцы — ближний бой. */
  const RANGED_PETS = { imp: true };
  function isMeleeHero(u) { if (u.pet) return !RANGED_PETS[u.spec]; return u.role !== 'heal' && !B.autoOf(u.cls, u.spec).ranged && !(B.casterStaff && B.casterStaff(u)); } /* bug hunt 1.1: casters keep range */
  function isMelee(u) { return u.side === 'enemy' ? u.ai !== 'mystic' : (u.role === 'tank' || isMeleeHero(u)); }
  function heroRank(h) { return h.role === 'tank' ? 0 : (isMeleeHero(h) ? 1 : (h.role === 'dd' ? 2 : 3)); }
  /* Замеры в бою: замер вперемешку с записью заставляет браузер заново считать всю страницу. Сцена меряется, когда меняется её размер (placesOff),
     фигурка — один раз, пока стоит; пока идёт (goes: выпад, «Сближение», за спину) или сцена дрожит — раз в кадр, в самом его начале, до записей (placesNow
     из такта боя, 170): весь кадр пользуется этим местом. beat — время этого кадра, 0 — бой не идёт. */
  let stageAt = null, beat = 0, beatWas = 0;
  function stageRect() { return stageAt || (stageAt = $('stage').getBoundingClientRect()); }
  function stageNow() { return (stageAt = $('stage').getBoundingClientRect()); } /* вместе с фигуркой: страница могла прокрутиться */
  function placesOff() { stageAt = null; Object.keys(toks).forEach(function (id) { toks[id].place = null; }); }
  function goes(t, ms) {
    t.place = ms && beat && (placeStill(t) || t.place && t.place.beat === beat) ? Object.assign({}, t.place, { still: false, beat: beat }) : null; /* движение только начинается: до следующего кадра фигурка там же */
    t.goes = Math.max(t.goes || 0, performance.now() + ms + 50);
  }
  function place(t) {
    const p = t.place; t.asked = beat; return p && (placeStill(t) || (beat ? p.beat === beat : performance.now() - p.at < 12)) ? p : placeTake(t, stageNow());
  }
  function placeTake(t, f) {
    const now = performance.now(), c = t.tc.getBoundingClientRect(), e = t.el.getBoundingClientRect();
    const x = c.left - f.left + c.width / 2, y = c.top - f.top + c.height / 2, was = t.place;
    /* Стоит — два замера подряд после конца движения на одном месте: на медленном телефоне движение кончается позже, чем по часам (goes), и цифры всплывали бы сбоку.
       Начатое с опозданием в это время ещё не тронулось или замерло на выпаде, поэтому и само движение должно кончиться (getAnimations). */
    const still = !$('tokens').style.translate && !!was && was.at >= (t.goes || 0) && was.at < now && was.beat !== beat && Math.abs(was.x - x) < .5 && Math.abs(was.y - y) < .5 && !(t.el.getAnimations && t.el.getAnimations().length);
    return (t.place = { at: now, beat: beat, still: still, x: x, y: y, r: c.width / 2, topX: e.left - f.left + e.width / 2, top: e.top - f.top - 3 });
  }
  function placeStill(t) { return !!t.place && t.place.still && t.place.at >= (t.goes || 0); }
  /* Идущая фигурка, чьё место спрашивали в прошлом кадре (над ней эффект или цифра): остальных мерить незачем. */
  function placesNow(frame) {
    if (beat === frame) return; beatWas = beat; beat = frame; let f = null;
    Object.keys(toks).forEach(function (id) { const t = toks[id]; if (t.asked === beatWas && !placeStill(t)) placeTake(t, f || (f = stageNow())); });
  }
  function center(t) { const p = place(t); return { x: p.x, y: p.y }; }
  function topPoint(t) { const p = place(t); return { x: p.topX, y: p.top }; }
  if (window.ResizeObserver) new ResizeObserver(placesOff).observe($('stage'));
  window.addEventListener('resize', placesOff);
  function say(u, kind) {
    if (!u || u.side !== 'hero') return;
    const a = (SAY[u.cls] || {})[kind]; if (!a || !a.length) return;
    addLine(u.name + ': «' + a[Math.floor(Math.random() * a.length)] + '»', 'say');
  }

const SPR = {};
  function sprHtml(cls) { const d = SPR[cls]; return Object.keys(d).map(function (k) { return '<img class="spi ' + k + '" src="' + d[k] + '" alt="" draggable="false">'; }).join(''); }
  function setPose(id, pose, ms) {
    const t = toks[id]; if (!t || !t.tc.classList.contains('spr')) return;
    clearTimeout(t.poseT);
    const u = B.byId(st, id);
    if (u && hpOf(u) <= 0) pose = 'dead';
    t.tc.dataset.pose = pose;
    if (ms && pose !== 'idle' && pose !== 'dead') t.poseT = setTimeout(function () { if (!st) return; const w = B.byId(st, id); t.tc.dataset.pose = (w && hpOf(w) <= 0) ? 'dead' : 'idle'; }, ms);
  }
  /* владелец 2026-12-05: «хп бар как в вов» — полоса босса наверху = рамка цели элиты WoW Classic (золотой дракон): имя, здоровье, мана, портрет в кольце, уровень в кружке цветом сложности. */
  const ELITE_FRAME = __AZEROT_DATA_ELITE_FRAME__;
  /* Текстура полос Classic (UI-StatusBar) и подложка имени — для CSS (владелец 2026-12-05). */
  document.documentElement.style.setProperty('--az-sb', 'url("' + ELITE_FRAME.bar + '")');
  document.documentElement.style.setProperty('--az-namebg', 'url("' + ELITE_FRAME.nameBg + '")');
  document.documentElement.style.setProperty('--az-res', 'url("' + ELITE_FRAME.resist + '")'); /* иконки сопротивлений окна персонажа 1.12 */
  /* Текстуры общих деталей интерфейса (src/styles.css, «ОБЩИЕ ДЕТАЛИ ИНТЕРФЕЙСА»; владелец 2026-12-24). */
  Object.entries({ btn: 'btnUp', 'btn-down': 'btnDown', 'btn-off': 'btnOff', 'tab-on': 'helpTabOn', 'tab-off': 'helpTabOff', close: 'close', bar: 'barBorder', 'cast-bar': 'castBar', win: 'winBorder', panel: 'panelBorder', select: 'selectBorder', check: 'checkBox', mark: 'checkMark', thumb: 'sliderThumb', plate: 'winTitle', 'item-name': 'itemName', line: 'breakLine', 'slot-empty': 'mfSlot', stone: 'stone', quest: 'questWin', 'quest-book': 'questBook', 'quest-take': 'questTake', 'quest-turn': 'questTurn',
    'bag-head': 'bagHead', 'bag-row': 'bagRow', 'bag-foot': 'bagFoot', 'bag-icon': 'bagIcon', slot: 'itemBorder', quality: 'itemQuality', stats: 'statBox', 'look-prev': 'lookPrev', 'look-next': 'lookNext', gender: 'gender', 'dragon-elite': 'frame', 'dragon-rare': 'frameRare' }).forEach(function (v) { document.documentElement.style.setProperty('--ui-' + v[0], 'url("' + ELITE_FRAME[v[1]] + '")'); });
  const CON_COLOR = { red: '#ff2020', orange: '#ff8040', yellow: '#ffff00', green: '#40c040', grey: '#808080' };
  function tokHtml(u, p) {
    const foe = u.side === 'enemy';
    const spr = false;
    return '<div class="tok' + (foe ? ' foe' : ' hero') + (u.pet ? ' pet' : '') + (spr ? ' hasspr' : '') + (u.boss ? ' boss' : '') + '" id="t-' + u.id + '" data-id="' + u.id + '" style="left: ' + p[0] + '%; top: ' + p[1] + '%;' + (foe ? '' : ' --tc: var(--c-' + (u.pet ? u.ownerCls : u.cls) + ');') + '">' +
      '<div class="bfs"></div>' + (foe ? '' : '<div class="bgs"></div>') + '<div class="bars"><div class="hp"><i></i><b></b></div>' + (u.maxMana ? '<div class="mp"><i></i></div>' : '') + (u.maxRage ? '<div class="mp rage" role="meter" aria-label="Ярость" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" title="Ярость 0 / 100 — накапливается от ударов, расходуется умениями"><i></i></div>' : '') + (u.maxEnergy ? '<div class="mp energy" role="meter" aria-label="Энергия" aria-valuemin="0" aria-valuemax="100" aria-valuenow="100" title="Энергия 100 / 100 — тратится на умения"><i></i></div>' : '') + (u.maxCp ? '<div class="cpp"></div>' : '') + '</div>' +
      '<div class="tc' + (spr ? ' spr' : '') + '"' + (spr ? ' data-pose="idle"' : '') + (spr && u.race && RACES[u.race] ? ' style="--rx: ' + RACES[u.race].rx + '; --ry: ' + RACES[u.race].ry + '"' : '') + ' role="button" aria-label="' + esc(u.name) + '">' + (spr ? sprHtml(u.cls) : unitBadge(u)) + (u.isMain ? '<span class="crown" aria-hidden="true">★</span>' : '') + '<span class="warnb" aria-hidden="true">!</span></div><div class="shadow"></div>' + (u.foe && !u.dummy || u.legend ? '<div class="cb' + (u.legend ? ' ult' : '') + '" hidden><span class="cb-ic" aria-hidden="true"></span><div class="az-spec-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100"><i></i><b></b></div></div>' : '') + '</div>';
  }
  function bindTok(u) {
    if (u.ghost) return;
    const el = $('t-' + u.id);
    toks[u.id] = { el: el, cb: u === meHero() ? $('cast') : el.querySelector('.cb'), tc: el.querySelector('.tc'), hp: el.querySelector('.hp i'), sh: el.querySelector('.hp b'), mp: el.querySelector('.mp:not(.rage):not(.energy) i'), ep: el.querySelector('.energy i'), rp: el.querySelector('.rage i'), cp: el.querySelector('.cpp'), bf: el.querySelector('.bfs'), bg: el.querySelector('.bgs') };
  }
  /* Полоса каста: своего героя — над панелью умений (#cast), как в 1.12, с портретом цели на конце (владелец 2026-12-25, вариант Б с целью
     из В), врага Classic — над ним; у спутников полос нет. Каст — жёлтая, заполняется; канал — зелёная, тает. Идёт по часам боя
     (castBarsAt из playBattle, 170): t.bar — { from, end } в секундах боя, поэтому паузу и скорость держит сама, а задержанный ударом
     каст отодвигает end. */
  /* Полоса боя (здоровье, мана, каст): всегда во всю ширину и сжимается до своей доли — без пересчёта раскладки на каждом кадре. */
  function fill(bar, share, from) { const v = 'translateX(' + (from || 0) + '%) scaleX(' + Math.round(share * 1e4) / 1e4 + ')'; if (bar.fillAt !== v) { bar.fillAt = v; bar.style.transform = v; } }
  /* Запись в страницу только того, что изменилось: бой рисуется несколько раз в секунду. */
  function putText(el, v) { if (el.textContent !== v) el.textContent = v; }
  function putHtml(el, v) { if (el.htmlAt !== v) { el.htmlAt = v; el.innerHTML = v; } }
  function meter(bar, value, max, title) {
    const box = bar.parentElement, now = String(Number(value.toFixed(2))); if (box.hidden === !!max) { box.hidden = !max; placesOff(); } /* друид вне облика */ fill(bar, max ? value / max : 0);
    if (box.getAttribute('aria-valuenow') !== now) box.setAttribute('aria-valuenow', now); if (box.title !== title) box.title = title;
  }
  function castBarStart(u, skill, from, end, chan, name, icon) {
    const t = toks[u.id], d = B.SKILLS[skill]; if (!t || !t.cb || !(end > from) || u.legend && skill !== (B.ultimate(u.cls, u.spec) || {}).skill) return; /* у легенды отряда — только каст ульты (05/237) */
    t.bar = { from: from, end: end, chan: chan, name: d ? d.name : name || '' };
    t.cb.querySelector('.cb-ic').innerHTML = icon !== undefined ? icon : wowIcon(d || {});
    if (u === meHero()) castFace(null);
    t.cb.hidden = false; t.cb.classList.toggle('chan', !!chan); castBarDraw(t, from);
  }
  /* Портрет того, на кого идёт каст. Расчёт выбирает цель, когда каст кончается: до этого у боевого заклинания — нынешняя цель героя
     (castGuess), у лечения — пусто; точная приходит с концом каста (target, 170). */
  function castFace(id) {
    const el = $('cast').querySelector('.cb-on'), u = id && B.byId(st, id), key = u && u.id !== meHero().id ? u.id : ''; if (el.dataset.on === key) return;
    el.dataset.on = key; el.classList.toggle('foe', !!key && u.side === 'enemy'); el.style.setProperty('--fc', key && u.side === 'hero' ? 'var(--c-' + u.cls + ')' : ''); el.innerHTML = key ? unitBadge(u) : '';
  }
  function castGuess(skill) {
    const r = spellFx && spellFx.skills[skill]; if (!r || r.me || r.ally) return null;
    const foes = st.enemies.filter(function (e) { return !e.ghost && hpOf(e) > 0; });
    return foes.some(function (e) { return e.id === aimId; }) ? aimId : foes.length === 1 ? foes[0].id : null;
  }
  function castBarDraw(t, now) {
    const b = t.bar, bar = t.cb.querySelector('.az-spec-bar'), left = Math.max(0, Math.min(1, (b.end - now) / (b.end - b.from))), pct = (b.chan ? left : 1 - left) * 100;
    const secs = b.chan ? secTxt(Math.round(Math.max(0, b.end - now) * 10) / 10).replace('.', ',') : '';
    fill(bar.querySelector('i'), pct / 100); if (b.pct !== Math.round(pct)) { b.pct = Math.round(pct); bar.setAttribute('aria-valuenow', String(b.pct)); }
    if (b.secs !== secs) { b.secs = secs; bar.querySelector('b').innerHTML = '<span>' + esc(b.name) + '</span>' + (secs ? '<span>' + esc(secs) + '</span>' : ''); bar.setAttribute('aria-label', b.name + (secs ? ' ' + secs : '')); }
  }
  function castBarsAt(now) { Object.keys(toks).forEach(function (id) { if (toks[id].bar) castBarDraw(toks[id], now); }); }
  /* Каст сбит, брошен или кончился: полосы больше нет. */
  function castBarOff(t) { t.bar = null; if (t.cb) t.cb.hidden = true; }
  /* Каст, начатый до секунды at, кончился; начатый позже — уже следующий. */
  function castBarDone(id, at) { const t = toks[id]; if (t && t.bar && !t.bar.chan && t.bar.from < at - 1e-6) castBarOff(t); }
  function foeSlots() { return st.enemies.some(function (e) { return e.boss; }) ? FOE_X_BOSS : FOE_X; }
  /* Звери ульты (05/237) — своим рядом перед отрядом: на телефоне между героями и врагами, на широком экране между местами героев. */
  function calledPos(p) { const i = st.pets.filter(function (x) { return x.called; }).indexOf(p), R = portraitRows(); return PORTRAIT_MQ.matches ? [[50, 24, 76, 37, 63, 11, 89][i % 7], (R.hero[1] + R.foe[0]) / 2] : [[40.2, 32.7, 25.2, 36.4, 29, 21.5, 17.7][i % 7], GROUND + 9]; }
  function petPos(hs, p) { if (p.called) return calledPos(p); const i = Math.max(0, hs.findIndex(function (h) { return h.id === p.owner; })), q = heroPos(i); return PORTRAIT_MQ.matches ? [q[0] + (q[0] < 50 ? -1 : 1) * (q[0] > 30 && q[0] < 70 && q[0] !== 50 ? 22 : 12), q[1] - 1] : [q[0], q[1] + 9]; }
  /* Двое врагов без босса встают поровну по сторонам — места 1 и 2 (на телефоне слева и справа), а не «посередине и слева» (владелец
     2026-12-23). Место 0 свободно: туда встаёт первый подтянутый или призванный. */
  function spreadPair() {
    if (st.enemies.length !== 2 || st.enemies.some(function (e) { return e.boss || e.ghost || e.slot != null; })) return;
    st.enemies.forEach(function (e, i) { e.slot = i + 1; }); st.foePair = true;
  }
  function buildTokens() {
    spreadPair();
    toks = {}; stageAt = null; beat = 0; hpHeld = {}; aimId = seen = null; tokDirty = false; $('cast').hidden = true; fxClear(); soundClear(); soundWarm(); blowsWarm();
    const hs = st.heroes.slice().sort(function (a, b) { return heroRank(a) - heroRank(b); });
    $('tokens').innerHTML = hs.map(function (h, i) { return tokHtml(h, heroPos(i)); }).join('') + st.pets.map(function (p) { return tokHtml(p, petPos(hs, p)); }).join('') + st.enemies.map(function (e, i) { return e.ghost ? '<div id="t-' + e.id + '" hidden><i class="tc"></i></div>' : tokHtml(e, foePos(foeSlotOf(e, i))); }).join('');
    st.heroes.concat(st.pets, st.enemies).forEach(bindTok);
    setTimeout(function () { if (st) relayout(); }, 80);
    sceneShow(); /* фон: карта зоны с местом боя в центре (240) */
    shownFoes = st.enemies.length;
  }
  function relayout() {
    if (!st || $('battle').hidden) return;
    sceneMapFit(); /* фон по новому размеру сцены (240) */
    const hs = st.heroes.slice().sort(function (a, b) { return heroRank(a) - heroRank(b); });
    hs.forEach(function (h, i) { const t = toks[h.id]; if (t) { const p = heroPos(i); t.el.style.left = p[0] + '%'; t.el.style.top = p[1] + '%'; } });
    st.pets.forEach(function (pt) { const t = toks[pt.id]; if (t) { const p = petPos(hs, pt); t.el.style.left = p[0] + '%'; t.el.style.top = p[1] + '%'; } });
    st.enemies.forEach(function (e, i) { const t = toks[e.id]; if (t) { const p = foePos(foeSlotOf(e, i)); t.el.style.left = p[0] + '%'; t.el.style.top = p[1] + '%'; } });
    placesOff(); drawAggro();
    Object.keys(toks).forEach(function (id) { const t = toks[id], foe = t.backOf; if (foe) { t.backOf = null; goBehind(id, foe, 0); } }); /* место за спиной — заново под новый размер */
  }
  if (PORTRAIT_MQ.addEventListener) PORTRAIT_MQ.addEventListener('change', relayout);
  /* owner 2026-12-05 (пулл): подтянутый враг встаёт на первое место без живого врага, труп с этого места убирается.
     Павший в эту же секунду (Герод, новобранцы его волн) сперва разваливается на глазах, смена выходит за ним. Возвращает, сколько ей ждать. */
  function foeSlotOf(e, i) { return e.slot != null ? e.slot : Math.min(4, i); }
  function placePulled(e) {
    const used = {}; st.enemies.forEach(function (o, i) { if (o !== e && o.hp > 0 && !o.ghost) used[foeSlotOf(o, i)] = true; });
    let s = 0, wait = 0; while (s < 4 && used[s]) s++;
    e.slot = s;
    st.enemies.forEach(function (o, i) {
      const t = o !== e && o.hp <= 0 && foeSlotOf(o, i) === s && toks[o.id]; if (!t || t.el.hidden) return;
      if (t.fallen || reduced) { t.el.hidden = true; return; }
      wait = 1200 / speed; setTimeout(function () { t.el.hidden = true; }, wait);
    });
    return wait;
  }
  function renderPull() {
    const b = document.getElementById('pull'); if (!b) return; /* 9-я ячейка панели умений, есть только в одиночных заданиях на убийство */
    const k = st && !st.test && !st.over ? questPullKey(st) : null;
    b.classList.toggle('unusable', !k); b.setAttribute('aria-disabled', k ? 'false' : 'true');
    b.title = k ? 'Пулл: подтянуть ещё врага (' + B.ENEMIES[k].name + ')' : st && st.questPull === 'group' && st.enemies.filter(function (e) { return e.hp > 0 && !e.ghost; }).length < 5 ? 'Пулл: все нужные враги уже в бою' : 'Пулл: на поле уже 5 врагов';
  }
  /* Новые строки расчёта: сам журнал хранит последние 80, st.logged — счёт всех. */
  function logTake() { const fresh = Math.min(st.log.length, (st.logged || 0) - logIdx); logIdx = st.logged || 0; return fresh > 0 ? st.log.slice(-fresh) : []; }
  function doPull() {
    const k = questPullKey(st); if (!k) return;
    const e = B.pullEnemy(st, k); if (!e) return;
    placePulled(e); syncFoes(); updateTokens();
    logTake().forEach(function (l) { addLine(l.text, l.cls); });
    renderLog(); renderEnrage(); renderPull(); drawAggro();
  }
  /* Питомец, появившийся посреди боя (звери ульты). */
  function syncPets() {
    const fresh = st.pets.filter(function (p) { return !toks[p.id]; }); if (!fresh.length) return;
    const hs = st.heroes.slice().sort(function (a, b) { return heroRank(a) - heroRank(b); });
    fresh.forEach(function (p) {
      $('tokens').insertAdjacentHTML('beforeend', tokHtml(p, petPos(hs, p))); bindTok(p);
      if (!reduced) toks[p.id].el.animate([{ opacity: 0, transform: 'translate(-50%, -100%) scale(.3)' }, { opacity: 1, transform: 'translate(-50%, -100%) scale(.62)' }], { duration: 450, easing: 'ease-out' });
    });
    placesOff();
  }
  function syncFoes() {
    if (st.enemies.length <= shownFoes) return;
    let wait = 0;
    st.enemies.slice(shownFoes).forEach(function (e, j) {
      if ((st.foePair || e.totem || shownFoes + j > 4) && e.slot == null) wait = Math.max(wait, placePulled(e));
      const idx = foeSlotOf(e, shownFoes + j);
      $('tokens').insertAdjacentHTML('beforeend', tokHtml(e, foePos(idx)));
      bindTok(e);
      if (!reduced) toks[e.id].el.animate([{ opacity: 0, transform: 'translate(-50%, -100%) scale(.4)' }, { opacity: 1, transform: 'translate(-50%, -100%) scale(1)' }], { duration: 450, delay: wait, fill: 'backwards', easing: 'ease-out' });
    });
    shownFoes = st.enemies.length;
    relayout(); giveRoom(); /* с четвёртым врагом ряды стоят иначе (portraitRows) */
  }

  /* Свой герой: за ним следит экран боя — его полоса каста и панель, цифры и вспышки в полную силу, стрелки от его врагов. */
  function meHero() { return st.heroes.find(function (h) { return h.isMain && !h.dummy; }) || st.heroes.find(function (h) { return !h.dummy; }) || st.heroes[0]; }
  /* Его ли это событие: бьёт он или его питомец, или цель — он сам. */
  function isMine(src, tgt) { const me = meHero(), u = src && B.byId(st, src); return !!me && (tgt === me.id || src === me.id || !!u && !!u.pet && u.owner === me.id); }
  /* Враг, которого бьёт свой герой, — красное кольцо, как у выбранной цели в 1.12; держится, пока враг жив или герой не сменил цель. */
  let aimId = null;
  function heroAim(id) { if (aimId === id) return; aimId = id; updateTokens(); }
  /* Эффекты и цели врагов на момент показанных событий: расчёт идёт впереди экрана (170). Павший в расчёте — с прежними, пока жив на экране. */
  let seen = null;
  function seenShot() {
    const s = { aggro: Object.assign({}, seen && seen.aggro), efs: Object.assign({}, seen && seen.efs) };
    st.heroes.concat(st.pets, st.enemies).forEach(function (u) { if (u.hp <= 0) return; s.aggro[u.id] = u.aggro; s.efs[u.id] = u.effects.map(function (f) { return Object.assign({}, f); }); });
    return s;
  }
  function efsOf(u) { return seen && seen.efs[u.id] || u.effects; }
  /* ХП на экране — на момент показанных событий (hpView, часы боя 170); вне показа — ХП расчёта. */
  let hpView = null;
  /* Цвет здоровья по доле, как HealthBar_OnValueChanged 1.12: зелёный — жёлтый на половине — красный. */
  function hpColor(v) { return v > .5 ? 'rgb(' + Math.round((1 - v) * 510) + ',255,0)' : 'rgb(255,' + Math.round(Math.max(0, v) * 510) + ',0)'; }
  function hpOf(u) { if (hpHeld[u.id]) return hpHeld[u.id].hp; return hpView && hpView[u.id] !== undefined ? hpView[u.id] : u.hp; }
  let tokDirty = false;
  function updateTokens() {
    if (!playing) { paintTokens(); return; }
    tokDirty = true; Object.keys(toks).forEach(function (id) { const u = B.byId(st, id); if (u) toks[id].hpShown = hpOf(u); });
  }
  /* Вид вредного эффекта, как в базе Classic (Dispel): им красится рамка — цвета DebuffTypeColor 1.12.1 (styles.css .bf.magic и другие). */
  function auraKind(g) { const has = function (k) { return g.some(function (f) { return f[k]; }); }; return ['magic', 'curse', 'disease', 'poison'].find(has) || 'plain'; }
  const AURA_KIND_RU = { magic: 'Магия', curse: 'Проклятие', disease: 'Болезнь', poison: 'Яд' };
  function byFoe(u, g) { const s = g[0].src && B.byId(st, g[0].src); return !!s && s.side !== u.side; }
  /* Эффекты одного заклинания — один значок (effAuras, 230). У врага первыми — от противника. */
  function foeAuras(u, efs) { return effAuras(efs).map(function (g) { return { g: g, f: g[0], cls: '', hit: byFoe(u, g) }; }).sort(function (a, b) { return b.hit - a.hit; }); }
  /* Свои: плохое — от врага; хорошее — сначала то, что скоро кончится, стойки и ауры без срока — последними. */
  function ownAuras(u, efs) {
    const all = effAuras(efs), left = function (g) { return Number.isFinite(g[0].sec) ? g[0].sec : 1e9; };
    return { bad: all.filter(function (g) { return byFoe(u, g); }).map(function (g) { const k = auraKind(g); return { g: g, f: g[0], kind: k, cls: ' bad ' + k }; }),
      good: all.filter(function (g) { return !byFoe(u, g); }).sort(function (a, b) { return left(a) - left(b); }).map(function (g) { return { g: g, f: g[0], cls: '' }; }) };
  }
  /* Ряд значков фигурки: bf — над полосками, bg — вредное у своих, под портретом; у полезного время только в последнюю минуту; картинки не пересоздаются без изменений: секунды идут отдельно, коротко («2м» и «10»), чтобы подписи соседей не налезали. */
  function auraRow(t, row, list, most) {
    const own = !!t.bg, times = [], html = list.slice(0, most).map(function (a) { const s = own && !a.kind && a.f.sec >= 60 ? '' : B.effTimeText(a.f); if (s) times.push(s.replace(/\s*мин/, 'м').replace(/\s*с$/, '')); return '<span class="bf' + a.cls + '">' + cardEffIcon(a.f) + (s ? '<i></i>' : '') + '</span>'; }).join('') + (list.length > most ? '<span class="bf">+' + (list.length - most) + '</span>' : '');
    const was = t[row + 'Html']; if (was !== html) { t[row].innerHTML = html; t[row + 'Html'] = html; t[row + 'Times'] = t[row].querySelectorAll('.bf > i'); }
    times.forEach(function (s, i) { putText(t[row + 'Times'][i], s); });
  }
  function paintTokens() {
    tokDirty = false; syncFoes(); syncPets(); vitalsLiveFight(); const me = meHero();
    st.heroes.concat(st.pets, st.enemies).forEach(function (u) {
      const t = toks[u.id]; if (!t) return;
      const hp = t.hpShown = hpOf(u);
      const p = Math.max(0, hp / u.maxHp * 100);
      fill(t.hp, p / 100); if (t.hpAt !== p) { t.hpAt = p; t.hp.style.setProperty('--hp-color', hpColor(p / 100)); }
      t.el.classList.toggle('low', p > 0 && p <= 20);
      const sh = efsOf(u).find(function (f) { return f.kind === 'shield'; });
      const share = sh ? Math.min(100 - p, sh.amt / u.maxHp * 100) / 100 : 0, when = performance.now(); if (share) t.shOn = when; const none = !(when - t.shOn < 400); if (t.shNone !== none) { t.shNone = none; t.sh.style.transition = none ? 'none' : ''; } /* щита нет: край пустой полосы переставляется без движения */
      fill(t.sh, share, p);
      if (t.mp) fill(t.mp, Math.max(0, u.mana / u.maxMana));
      if (t.rp) { const value = Math.max(0, Math.min(u.maxRage, Number.isFinite(u.rage) ? u.rage : 0)); meter(t.rp, value, u.maxRage, 'Ярость ' + Math.floor(value) + ' / ' + u.maxRage + ' — накапливается от ударов, расходуется умениями'); }
      if (t.ep) { const value = Math.max(0, Math.min(u.maxEnergy, Number.isFinite(u.energy) ? u.energy : 0)); meter(t.ep, value, u.maxEnergy, 'Энергия ' + Math.floor(value) + ' / ' + u.maxEnergy + ' — тратится на умения'); }
      if (t.cp) putText(t.cp, '●'.repeat(u.cp) + '○'.repeat(u.maxCp - u.cp));
      deathLook(u, hp <= 0); /* 150 */ t.el.classList.toggle('dead', hp <= 0);
      if (u.pet) t.el.classList.toggle('enraged', hp > 0 && u.effects.some(function (f) { return f.kind === 'bwrath'; })); /* Звериный гнев */
      if (u.legend) t.el.classList.toggle('grown', hp > 0 && u.effects.some(function (f) { return f.kind === 'avatar'; })); /* «Аватара» */
      if (u.shadowform) t.el.classList.toggle('shadowform', hp > 0); /* «Облик Тьмы»: дымка и лиловый свет, пока жрец жив */
      if (hp <= 0 && t.tc.dataset.pose && t.tc.dataset.pose !== 'dead') setPose(u.id, 'dead');
      t.el.classList.remove('act'); /* живой бой: «чей ход» нет */
      stealthLook(u); formLook(u); sheepLook(u); /* 155 */
      t.el.classList.toggle('aim', u.id === aimId && hp > 0);
      /* Значки — у врагов все до одного (владелец 2026-12-27) и у всего своего отряда (2026-12-30: «понятно, что хорошее, а что плохое повесили»):
         полезное над полосками, вредное под фигуркой, крупнее и в рамке цвета его вида (владелец 2026-12-31: «хорошее сверху, плохое снизу»; foeAuras, ownAuras). Иконки WoW, как в карточке (cardEffIcon, 230). */
      const efs = hp > 0 ? efsOf(u) : []; auraLook(u, t, efs); /* 150 */ fadeLook(u, t, efs); /* 155 */
      if (u.side === 'enemy') auraRow(t, 'bf', foeAuras(u, efs), 99);
      else { const own = ownAuras(u, efs); if (t.trick && hp > 0) own.good.unshift({ g: [t.trick], f: t.trick, cls: '' }); /* 155 */ auraRow(t, 'bf', u.pet || u.dummy ? [] : own.good, 3); auraRow(t, 'bg', own.bad, 99); }
      if (u.side === 'enemy') t.el.classList.toggle('warn', hp > 0 && u.eskills.some(function (s) { return !s.cond && (u.cd[s.id] || 0) <= 1; }));
      if (u.side === 'hero' && !u.pet && !u.dummy && hp > 0 && hp / u.maxHp < 0.25 && !saidLow[u.id]) { saidLow[u.id] = true; say(u, 'low'); }
    });
    heldFx(); /* 150 */ updateBoss(); if (!playing) drawAggro();
  }
  /* Рамка цели сверху: у босса и у редкого врага. Дракон — как TargetFrame_CheckClassification 1.12.1: редкий — серебряный, босс и редкий элитный — золотой. */
  function framed(e) { return e.boss || !!B.rares[e.key]; }
  function updateBoss() {
    const boss = st.enemies.find(function (e) { return framed(e) && hpOf(e) > 0; }) || st.enemies.find(framed);
    const el = $('bossbar');
    if (!boss) { el.classList.remove('on'); return; }
    el.classList.add('on');
    if (!el.firstChild || !el.querySelector('.wtf')) { delete el.dataset.boss; el.innerHTML = '<div class="wtf" role="group"><div class="wtf-por" id="bn-por"></div><div class="wtf-name"><span id="bn-n"></span></div><div class="wtf-hp"><i id="bb-i"></i><span id="bb-p"></span><span class="bt" id="bb-t"></span></div><div class="wtf-mp"><i id="bb-m"></i></div><img class="wtf-img" alt="" aria-hidden="true" draggable="false"><span class="wtf-lv" id="bn-l"></span></div>'; }
    /* id врага ('e' + номер) повторяется от боя к бою — сверяем ещё и тип, иначе портрет оставался от прошлого босса */
    const face = boss.key + ':' + boss.id + (isSheep(boss) ? ':sheep' : '');
    if (el.dataset.boss !== face) { el.dataset.boss = face; $('bn-por').innerHTML = unitFace(boss);
      el.querySelector('.wtf').setAttribute('aria-label', boss.boss ? 'Босс' : 'Редкий враг'); el.querySelector('.wtf-img').src = boss.boss || B.rares[boss.key].elite ? ELITE_FRAME.frame : ELITE_FRAME.frameRare; }
    putText($('bn-n'), boss.name);
    /* как в 1.12 (TargetFrame): враг на 10+ уровней выше — череп вместо уровня */
    const skull = boss.level >= S.level + 10;
    $('bn-l').classList.toggle('skull', skull); putHtml($('bn-l'), skull ? '' : '<b>' + esc(String(boss.level)) + '</b>'); $('bn-l').style.color = CON_COLOR[B.levelColor(S.level, boss.level)];
    $('bn-l').style.backgroundImage = skull ? 'url("' + ELITE_FRAME.skull + '")' : '';
    const hp = hpOf(boss); /* как полоски фигурок: на момент показанного удара */
    fill($('bb-i'), Math.max(0, hp / boss.maxHp)); $('bb-i').style.setProperty('--hp-color', hpColor(hp / boss.maxHp));
    fill($('bb-m'), boss.maxMana ? Math.max(0, boss.mana / boss.maxMana) : 0);
    putText($('bb-t'), boss.dummyInf ? '∞' : (hp > 0 ? hp + ' / ' + boss.maxHp : 'Повержен'));
    const ph = boss.phases.filter(function (p) { return !boss.flags[p.flag]; });
    putHtml($('bb-p'), ph.map(function (p) { return '<u style="left: ' + (p.at * 100) + '%" title="' + esc(p.name) + '"></u>'; }).join(''));
  }

  /* Стрелка — от каждого врага, который бьёт своего героя (владелец 2026-12-25); остальные цели — в карточке врага.
     Герой на поле один — бить больше некого, стрелок нет (владелец 2026-12-27). */
  function drawAggro() {
    const svg = $('aggro'), f = stageRect();
    svg.setAttribute('viewBox', '0 0 ' + f.width + ' ' + f.height);
    let out = '<defs><marker id="ah" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M1 1L9 5L1 9z" fill="#ff5a4a"/></marker></defs>';
    const me = meHero(), alone = st.heroes.concat(st.pets).filter(function (u) { return !u.dummy && hpOf(u) > 0; }).length < 2;
    if (!alone && me && hpOf(me) > 0 && toks[me.id] && (playing || !st.over)) st.enemies.forEach(function (e) {
      if (e.ghost || hpOf(e) <= 0 || !toks[e.id] || (seen && e.id in seen.aggro ? seen.aggro[e.id] : e.aggro) !== me.id) return;
      const a = topPoint(toks[e.id]), b = topPoint(toks[me.id]);
      const lift = Math.max(24, f.height * 0.2 + Math.abs(a.x - b.x) * 0.08);
      const cx = (a.x + b.x) / 2, cy = Math.min(a.y, b.y) - lift;
      const taunted = efsOf(e).some(function (x) { return x.kind === 'taunt'; });
      out += '<path d="M' + a.x + ' ' + a.y + ' Q' + cx + ' ' + cy + ' ' + b.x + ' ' + b.y + '" fill="none" stroke="#ff5a4a" stroke-width="' + (taunted ? 3 : 2) + '" stroke-dasharray="' + (taunted ? '0' : '6 5') + '" stroke-opacity=".9" marker-end="url(#ah)"/>';
    });
    if (svg.dataset.at !== out) { svg.dataset.at = out; svg.innerHTML = out; }
  }

  /* Ярость считается в действиях всех бойцов (160); на экране — примерные секунды. */
  function enrageSecs(n) { return Math.max(1, Math.round(n * B.TURN_SEC / Math.max(1, st.heroes.concat(st.pets || [], st.enemies).filter(function (u) { return u.hp > 0; }).length))); }
  function renderEnrage() {
    if (st && st.over && playing) return; /* расчёт кончился раньше показа */
    const el = $('enr');
    if (!st || !st.enrage || st.over) { el.textContent = ''; el.className = 'enr'; return; }
    const n = enrageSecs(B.enrageIn(st));
    if (!st.enrageStacks) { el.className = 'enr' + (n <= 30 ? ' hot' : ''); putText(el, 'Ярость врагов через ≈' + secTxt(n)); }
    else { el.className = 'enr bad'; putText(el, 'Враги в ярости: урон +' + Math.round(st.enrageStacks * st.enrage.step * 100) + '%, ещё рост через ≈' + secTxt(n)); }
  }
