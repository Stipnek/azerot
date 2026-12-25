  function questFight() {
    const e = encOf(S.enc), bp = battleParty();
    if (!bp.length) { $('jmsg').textContent = 'Отряд пуст. Добавь героев во вкладке «Отряд».'; return; }
    if (e.type === 'talk') return;
    if (bp.length > e.size) { $('jmsg').textContent = 'На это задание идёт до ' + e.size + ' героев, а в отряде ' + bp.length + '. Нажми «Сменить состав».'; return; }
    goDo(S.enc);
  }

  /* ---------- battle ---------- */
  let bd = {};
  let playing = false, cdHide = null, barUid = null;
  let st = null, timer = null, speed = 1, paused = false, cardPause = null, toks = {}, lines = [], logIdx = 0, shownFoes = 0, saidLow = {};
  const GROUND = 72;
  const PORTRAIT_MQ = window.matchMedia ? window.matchMedia('(orientation: portrait)') : { matches: false };
  /* Телефон: ряды снизу вверх — передний ряд героев (стоит на плашке действия), задний, враги, второй ряд врагов. Расстояния — в единицах боя
     (--u, styles.css #stage), по высоте фигурки с полосами и эффектами, чтобы соседние ряды не налезали; нет места — сжимаются поровну. */
  const HERO_P = [[50, 0], [22, 0], [78, 0], [36, 1], [64, 1]];
  const FOE_P = [[50, 0], [24, 0], [76, 0], [37, 1], [63, 1]];
  const FOE_P_BOSS = [[50, 0], [18, 0], [82, 0], [30, 1], [70, 1]];
  function portraitRows() {
    const f = $('tokens').getBoundingClientRect(), u = $('now').offsetHeight && parseFloat(getComputedStyle($('now')).columnGap) / .6; /* --u в пикселях: просвет плашки — .6 */
    if (!u || !f.height) return { hero: [72, 62], foe: [46, 36] };
    const front = $('now').getBoundingClientRect().top - f.top - 1.9 * u, boss = st.enemies.some(function (e) { return e.boss; });
    const rows = [st.heroes.length > 3 ? 13.3 : 9.5, 14.8, st.enemies.length > 3 ? 11.4 : 0], sum = rows[0] + rows[1] + rows[2];
    const room = front - 8 - Math.max(48, 6 * u) - (boss ? 20.5 + 15.7 : 13.8 + 13.3) * u; /* сверху — кнопки, очередь ходов и рамка босса, под ними фигурка врага с полосами */
    const k = Math.max(.6, Math.min(1, room / sum / u)) * u, pc = function (y) { return y / f.height * 100; };
    return { hero: [pc(front), pc(front - rows[0] * k)], foe: [pc(front - (rows[0] + rows[1]) * k), pc(front - (rows[0] + rows[1] + (rows[2] || 11.4)) * k)] };
  }
  function heroPos(i) { if (!PORTRAIT_MQ.matches) return [HERO_X[Math.min(4, i)], GROUND]; const p = HERO_P[Math.min(4, i)]; return [p[0], portraitRows().hero[p[1]]]; }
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
  function stageRect() { return $('stage').getBoundingClientRect(); }
  function center(el) { const f = stageRect(), r = el.getBoundingClientRect(); return { x: r.left - f.left + r.width / 2, y: r.top - f.top + r.height / 2 }; }
  function topPoint(el) { const f = stageRect(), r = el.getBoundingClientRect(); return { x: r.left - f.left + r.width / 2, y: r.top - f.top - 3 }; }
  function colorName(u) { return '<span style="color: ' + (u.side === 'hero' ? 'var(--c-' + u.cls + ')' : '#ff8b7a') + '">' + esc(u.name) + '</span>'; }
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
  Object.entries({ btn: 'btnUp', 'btn-down': 'btnDown', 'btn-off': 'btnOff', 'tab-on': 'helpTabOn', 'tab-off': 'helpTabOff', close: 'close', bar: 'barBorder', win: 'winBorder', panel: 'panelBorder', select: 'selectBorder', check: 'checkBox', mark: 'checkMark', thumb: 'sliderThumb', plate: 'winTitle', 'item-name': 'itemName', line: 'breakLine', 'slot-empty': 'mfSlot', stone: 'stone', quest: 'questWin', 'quest-book': 'questBook', 'quest-take': 'questTake', 'quest-turn': 'questTurn',
    'bag-head': 'bagHead', 'bag-row': 'bagRow', 'bag-foot': 'bagFoot', 'bag-empty': 'bagEmpty', 'bag-icon': 'bagIcon', slot: 'itemBorder', stats: 'statBox', 'look-prev': 'lookPrev', 'look-next': 'lookNext', gender: 'gender' }).forEach(function (v) { document.documentElement.style.setProperty('--ui-' + v[0], 'url("' + ELITE_FRAME[v[1]] + '")'); });
  const CON_COLOR = { red: '#ff2020', orange: '#ff8040', yellow: '#ffff00', green: '#40c040', grey: '#808080' };
  function tokHtml(u, p) {
    const foe = u.side === 'enemy';
    const spr = false;
    return '<div class="tok' + (foe ? ' foe' : ' hero') + (u.pet ? ' pet' : '') + (spr ? ' hasspr' : '') + (u.boss ? ' boss' : '') + '" id="t-' + u.id + '" data-id="' + u.id + '" style="left: ' + p[0] + '%; top: ' + p[1] + '%;' + (foe ? '' : ' --tc: var(--c-' + (u.pet ? u.ownerCls : u.cls) + ');') + '">' +
      '<div class="bfs"></div><div class="bars"><div class="hp"><i></i><b></b></div>' + (u.maxMana ? '<div class="mp"><i></i></div>' : '') + (u.maxRage ? '<div class="mp rage" role="meter" aria-label="Ярость" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" title="Ярость 0 / 100 — накапливается от ударов, расходуется умениями"><i></i></div>' : '') + (u.maxEnergy ? '<div class="mp energy" role="meter" aria-label="Энергия" aria-valuemin="0" aria-valuemax="100" aria-valuenow="100" title="Энергия 100 / 100 — тратится на умения"><i></i></div>' : '') + (u.maxCp ? '<div class="cpp"></div>' : '') + '</div>' +
      '<div class="tc' + (spr ? ' spr' : '') + '"' + (spr ? ' data-pose="idle"' : '') + (spr && u.race && RACES[u.race] ? ' style="--rx: ' + RACES[u.race].rx + '; --ry: ' + RACES[u.race].ry + '"' : '') + ' role="button" aria-label="' + esc(u.name) + '">' + (spr ? sprHtml(u.cls) : unitBadge(u)) + (u.isMain ? '<span class="crown" aria-hidden="true">★</span>' : '') + '<span class="warnb" aria-hidden="true">!</span></div><div class="shadow"></div>' + (((u.side === 'hero' && !u.pet) || u.foe) && !u.dummy ? '<div class="cb" hidden><span class="cb-ic" aria-hidden="true"></span><div class="az-spec-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100"><i></i><b></b></div></div>' : '') + '</div>';
  }
  function bindTok(u) {
    if (u.ghost) return;
    const el = $('t-' + u.id);
    toks[u.id] = { el: el, cb: el.querySelector('.cb'), tc: el.querySelector('.tc'), hp: el.querySelector('.hp i'), sh: el.querySelector('.hp b'), mp: el.querySelector('.mp:not(.rage):not(.energy) i'), ep: el.querySelector('.energy i'), rp: el.querySelector('.rage i'), cp: el.querySelector('.cpp'), bf: el.querySelector('.bfs') };
  }
  /* Полоса каста под героем (владелец 2026-12-13, карточка Г, вид — полоса смены спека): обычный каст — жёлтая, заполняется за показ
     каста (castFill); канал — зелёная, тает по мере тиков, видна и в ходы врагов (B.chanState, castBarSync из updateTokens).
     У врага Classic (script-05/165) — та же полоса над ним, на секунды каста заклинания (castFillFoe); иконка — из события умения. */
  function castBarSet(t, skill, chan, pct, name, left, ms, icon) {
    const d = B.SKILLS[skill] || {}, ic = t.cb.querySelector('.cb-ic'), bar = t.cb.querySelector('.az-spec-bar'), fill = bar.querySelector('i');
    if (t.cbSkill !== skill) { ic.innerHTML = icon !== undefined ? icon : wowIcon(d); t.cbSkill = skill; }
    t.cb.hidden = false; t.cb.classList.toggle('chan', !!chan);
    t.cb.style.setProperty('--cb-ms', (ms || 300) + 'ms');
    const lb = bar.querySelector('b'); lb.innerHTML = '<span>' + esc(name) + '</span>' + (left ? '<span>' + esc(left) + '</span>' : ''); bar.setAttribute('aria-label', name + (left ? ' ' + left : '')); bar.setAttribute('aria-valuenow', String(Math.round(pct)));
    fill.style.width = pct + '%';
  }
  function castBarHide(t) { if (t.cb && !t.cb.hidden) { t.cb.hidden = true; t.cbSkill = null; } }
  function castBarSync(u) {
    const t = toks[u.id]; if (!t || !t.cb || t.casting) return;
    if (t.castOn) { if (u.hp > 0) return; t.castOn = false; } /* каст идёт и в чужие ходы (170) */
    const c = u.hp > 0 && B.chanState(u);
    if (!c) { castBarHide(t); return; }
    castBarSet(t, c.skill, true, c.left / c.dur * 100, c.name, secTxt(Math.round(c.left * 10) / 10).replace('.', ','), 450);
  }
  function castFill(u, skill, ms) {
    const t = toks[u.id]; if (!t || !t.cb || reduced) return;
    const chan = B.isChannel(u, skill), sec = B.castSeconds(u, skill), name = (B.SKILLS[skill] || {}).name || '';
    if (!(sec > 0)) return;
    t.casting = true;
    if (chan) castBarSet(t, skill, true, 100, name, secTxt(sec).replace('.', ','), 0);
    else { castBarSet(t, skill, false, 0, name, '', 0); void t.cb.offsetWidth; castBarSet(t, skill, false, 100, name, '', ms); }
    clearTimeout(t.castT); t.castT = setTimeout(function () { t.casting = false; }, ms);
  }
  /* Ход, в котором каст кончится, начался: полоса с нынешнего места доходит до конца ровно к своей секунде (раньше длительность была прикидкой:
     чужие ходы шли быстрее, и заклинание срабатывало при полупустой полосе; владелец 2026-12-25). */
  function castBarFinish(t, ms) {
    if (reduced || !t.castOn || !t.cb || t.cb.hidden) return;
    const fill = t.cb.querySelector('.az-spec-bar i'), all = fill.parentElement.getBoundingClientRect().width, now = all ? fill.getBoundingClientRect().width / all * 100 : 0;
    t.cb.style.setProperty('--cb-ms', '0ms'); fill.style.width = now + '%'; void fill.offsetWidth;
    t.cb.style.setProperty('--cb-ms', Math.max(0, ms) + 'ms'); fill.style.width = '100%';
  }
  /* Каст сбит, брошен или кончился: полосы больше нет. */
  function castBarOff(t) { t.castOn = false; t.casting = false; castBarHide(t); }
  function castSettle(u) { const t = u && toks[u.id]; if (t && t.castOn && !u.casting && !(u.foe && u.foe.cast)) castBarOff(t); }
  function castFillFoe(u, ev, ms) {
    const t = toks[u.id]; if (!t || !t.cb || reduced) return;
    t.casting = true;
    castBarSet(t, ev.id, false, 0, ev.name || '', '', 0, foeActIcon(ev)); void t.cb.offsetWidth; castBarSet(t, ev.id, false, 100, ev.name || '', '', ms, foeActIcon(ev));
    clearTimeout(t.castT); t.castT = setTimeout(function () { t.casting = false; if (!t.castOn) castBarHide(t); }, ms);
  }
  function foeSlots() { return st.enemies.some(function (e) { return e.boss; }) ? FOE_X_BOSS : FOE_X; }
  function petPos(hs, p) { const i = Math.max(0, hs.findIndex(function (h) { return h.id === p.owner; })), q = heroPos(i); return PORTRAIT_MQ.matches ? [q[0] + (q[0] < 50 ? -1 : 1) * (q[0] === 36 || q[0] === 64 ? 22 : 12), q[1] - 1] : [q[0], q[1] + 9]; }
  /* Двое врагов без босса встают поровну по сторонам — места 1 и 2 (на телефоне слева и справа), а не «посередине и слева» (владелец
     2026-12-23). Место 0 свободно: туда встаёт первый подтянутый или призванный. */
  function spreadPair() {
    if (st.enemies.length !== 2 || st.enemies.some(function (e) { return e.boss || e.ghost || e.slot != null; })) return;
    st.enemies.forEach(function (e, i) { e.slot = i + 1; }); st.foePair = true;
  }
  function buildTokens() {
    spreadPair();
    toks = {}; hpHeld = {}; fxClear(); soundClear(); soundWarm();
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
    drawAggro();
    Object.keys(toks).forEach(function (id) { const t = toks[id], foe = t.backOf; if (foe) { t.backOf = null; goBehind(id, foe, 0); } }); /* место за спиной — заново под новый размер */
  }
  if (PORTRAIT_MQ.addEventListener) PORTRAIT_MQ.addEventListener('change', relayout);
  /* owner 2026-12-05 (пулл): подтянутый враг встаёт на первое место без живого врага, труп с этого места убирается. */
  function foeSlotOf(e, i) { return e.slot != null ? e.slot : Math.min(4, i); }
  function placePulled(e) {
    const used = {}; st.enemies.forEach(function (o, i) { if (o !== e && o.hp > 0 && !o.ghost) used[foeSlotOf(o, i)] = true; });
    let s = 0; while (s < 4 && used[s]) s++;
    e.slot = s;
    st.enemies.forEach(function (o, i) { if (o !== e && o.hp <= 0 && foeSlotOf(o, i) === s && toks[o.id]) toks[o.id].el.hidden = true; });
  }
  function renderPull() {
    const b = document.getElementById('pull'); if (!b) return; /* 9-я ячейка панели умений, есть только в одиночных заданиях на убийство */
    const k = st && !st.test && !st.over ? questPullKey(st) : null;
    b.classList.toggle('unusable', !k); b.setAttribute('aria-disabled', k ? 'false' : 'true');
    b.title = k ? 'Пулл: подтянуть ещё врага (' + B.ENEMIES[k].name + ')' : st && st.questPull === 'group' && st.enemies.filter(function (e) { return e.hp > 0 && !e.ghost; }).length < 5 ? 'Пулл: все нужные враги уже в бою' : 'Пулл: на поле уже 5 врагов';
  }
  function doPull() {
    const k = questPullKey(st); if (!k) return;
    const e = B.pullEnemy(st, k); if (!e) return;
    placePulled(e); syncFoes(); updateTokens();
    while (logIdx < st.log.length) { const l = st.log[logIdx++]; addLine(l.text, l.cls); }
    renderLog(); renderOrder(); renderEnrage(); renderPull(); drawAggro();
  }
  function syncFoes() {
    if (st.enemies.length <= shownFoes) return;
    st.enemies.slice(shownFoes).forEach(function (e, j) {
      if ((st.foePair || e.totem) && e.slot == null) placePulled(e);
      const idx = foeSlotOf(e, shownFoes + j);
      $('tokens').insertAdjacentHTML('beforeend', tokHtml(e, foePos(idx)));
      bindTok(e);
      if (!reduced) toks[e.id].el.animate([{ opacity: 0, transform: 'translate(-50%, -100%) scale(.4)' }, { opacity: 1, transform: 'translate(-50%, -100%) scale(1)' }], { duration: 450, easing: 'ease-out' });
    });
    shownFoes = st.enemies.length;
    relayout(); /* с четвёртым врагом ряды стоят иначе (portraitRows) */
  }

  /* ХП на экране: в ходе, который идёт по своим секундам (170, turnPlay), — ХП на момент показанного события (hpView);
     иначе — ХП расчёта. hpSeen — последнее показанное ХП расчёта, с него начинается hpView следующего хода. */
  let hpView = null, hpSeen = {};
  /* Цвет здоровья по доле, как HealthBar_OnValueChanged 1.12: зелёный — жёлтый на половине — красный. */
  function hpColor(v) { return v > .5 ? 'rgb(' + Math.round((1 - v) * 510) + ',255,0)' : 'rgb(255,' + Math.round(Math.max(0, v) * 510) + ',0)'; }
  function hpOf(u) { if (hpHeld[u.id]) return hpHeld[u.id].hp; return hpView && hpView[u.id] !== undefined ? hpView[u.id] : u.hp; }
  function updateTokens() {
    syncFoes();
    st.heroes.concat(st.pets, st.enemies).forEach(function (u) {
      const t = toks[u.id]; if (!t) return;
      const hp = t.hpShown = hpOf(u); if (!hpView) hpSeen[u.id] = u.hp;
      const p = Math.max(0, hp / u.maxHp * 100);
      t.hp.style.width = p + '%'; t.hp.style.setProperty('--hp-color', hpColor(p / 100));
      t.el.classList.toggle('low', p > 0 && p <= 20);
      const sh = u.effects.find(function (f) { return f.kind === 'shield'; });
      t.sh.style.left = p + '%'; t.sh.style.width = (sh ? Math.min(100 - p, sh.amt / u.maxHp * 100) : 0) + '%';
      if (t.mp) t.mp.style.width = Math.max(0, u.mana / u.maxMana * 100) + '%';
      if (t.rp) { const value = Math.max(0, Math.min(u.maxRage, Number.isFinite(u.rage) ? u.rage : 0)); t.rp.parentElement.hidden = !u.maxRage; /* друид вне облика */ t.rp.style.width = (u.maxRage ? value / u.maxRage * 100 : 0) + '%'; t.rp.parentElement.setAttribute('aria-valuenow', Number(value.toFixed(2))); t.rp.parentElement.title = 'Ярость ' + Math.floor(value) + ' / ' + u.maxRage + ' — накапливается от ударов, расходуется умениями'; }
      if (t.ep) { const value = Math.max(0, Math.min(u.maxEnergy, Number.isFinite(u.energy) ? u.energy : 0)); t.ep.parentElement.hidden = !u.maxEnergy; t.ep.style.width = (u.maxEnergy ? value / u.maxEnergy * 100 : 0) + '%'; t.ep.parentElement.setAttribute('aria-valuenow', Number(value.toFixed(2))); t.ep.parentElement.title = 'Энергия ' + Math.floor(value) + ' / ' + u.maxEnergy + ' — тратится на умения'; }
      if (t.cp) t.cp.textContent = '●'.repeat(u.cp) + '○'.repeat(u.maxCp - u.cp);
      t.el.classList.toggle('dead', hp <= 0);
      if (hp <= 0 && t.tc.dataset.pose && t.tc.dataset.pose !== 'dead') setPose(u.id, 'dead');
      t.el.classList.remove('act'); /* живой бой: «чей ход» нет */
      if (t.cb) castBarSync(u);
      stealthLook(u); formLook(u); /* 155 */
      const efs = hp > 0 ? u.effects : [];
      /* владелец 2026-12-05: значки эффектов над фигурками — иконки WoW, как в карточке (cardEffIcon, 230-battle-cards.js); нет иконки — прежний значок */
      const auras = effAuras(efs); /* эффекты одного заклинания — один значок (230) */
      const shown = auras.slice(0, 3).map(function (g) { const f = g[0]; return '<span class="bf">' + cardEffIcon(f) + (B.effTimeText(f) ? '<i>' + B.effTimeText(f).replace(/\s*мин/, 'м').replace(/\s*с$/, '') + '</i>' : '') + '</span>'; }).join(''); /* коротко, «2м» и «10», — подписи соседних значков не налезают */
      const bfHtml = shown + (auras.length > 3 ? '<span class="bf">+' + (auras.length - 3) + '</span>' : '');
      if (t.bfHtml !== bfHtml) { t.bf.innerHTML = bfHtml; t.bfHtml = bfHtml; } /* не пересоздавать картинки иконок без изменений */
      if (u.side === 'enemy') t.el.classList.toggle('warn', hp > 0 && u.eskills.some(function (s) { return !s.cond && (u.cd[s.id] || 0) <= 1; }));
      if (u.side === 'hero' && !u.pet && !u.dummy && hp > 0 && hp / u.maxHp < 0.25 && !saidLow[u.id]) { saidLow[u.id] = true; say(u, 'low'); }
    });
    updateBoss();
    drawAggro();
  }
  function updateBoss() {
    const boss = st.enemies.find(function (e) { return e.boss && hpOf(e) > 0; }) || st.enemies.find(function (e) { return e.boss; });
    const el = $('bossbar');
    if (!boss) { el.classList.remove('on'); return; }
    el.classList.add('on');
    if (!el.firstChild || !el.querySelector('.wtf')) el.innerHTML = '<div class="wtf" role="group" aria-label="Босс"><div class="wtf-por" id="bn-por"></div><div class="wtf-name"><span id="bn-n"></span></div><div class="wtf-hp"><i id="bb-i"></i><span id="bb-p"></span><span class="bt" id="bb-t"></span></div><div class="wtf-mp"><i id="bb-m"></i></div><img class="wtf-img" src="' + ELITE_FRAME.frame + '" alt="" aria-hidden="true" draggable="false"><span class="wtf-lv" id="bn-l"></span></div>';
    /* id врага ('e' + номер) повторяется от боя к бою — сверяем ещё и тип, иначе портрет оставался от прошлого босса */
    if (el.dataset.boss !== boss.key + ':' + boss.id) { el.dataset.boss = boss.key + ':' + boss.id; $('bn-por').innerHTML = unitBadge(boss); }
    $('bn-n').textContent = boss.name;
    /* как в 1.12 (TargetFrame): враг на 10+ уровней выше — череп вместо уровня */
    const skull = boss.level >= S.level + 10;
    $('bn-l').classList.toggle('skull', skull); $('bn-l').innerHTML = skull ? '' : '<b>' + esc(String(boss.level)) + '</b>'; $('bn-l').style.color = CON_COLOR[B.levelColor(S.level, boss.level)];
    $('bn-l').style.backgroundImage = skull ? 'url("' + ELITE_FRAME.skull + '")' : '';
    const hp = hpOf(boss); /* как полоски фигурок: на момент показанного удара */
    $('bb-i').style.width = Math.max(0, hp / boss.maxHp * 100) + '%'; $('bb-i').style.setProperty('--hp-color', hpColor(hp / boss.maxHp));
    $('bb-m').style.width = boss.maxMana ? Math.max(0, boss.mana / boss.maxMana * 100) + '%' : '0%';
    $('bb-t').textContent = boss.dummyInf ? '∞' : (hp > 0 ? hp + ' / ' + boss.maxHp : 'Повержен');
    const ph = boss.phases.filter(function (p) { return !boss.flags[p.flag]; });
    $('bb-p').innerHTML = ph.map(function (p) { return '<u style="left: ' + (p.at * 100) + '%" title="' + esc(p.name) + '"></u>'; }).join('');
  }

  function drawAggro() {
    const svg = $('aggro'), f = stageRect();
    svg.setAttribute('viewBox', '0 0 ' + f.width + ' ' + f.height);
    let out = '<defs><marker id="ah" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M1 1L9 5L1 9z" fill="#ff5a4a"/></marker></defs>';
    if (!st.over) st.enemies.forEach(function (e) {
      if (e.ghost || e.hp <= 0 || !e.aggro || !toks[e.id] || !toks[e.aggro]) return;
      const tg = B.byId(st, e.aggro); if (!tg || tg.hp <= 0) return;
      const a = topPoint(toks[e.id].el), b = topPoint(toks[e.aggro].el);
      const lift = Math.max(24, f.height * 0.2 + Math.abs(a.x - b.x) * 0.08);
      const cx = (a.x + b.x) / 2, cy = Math.min(a.y, b.y) - lift;
      const taunted = e.effects.some(function (x) { return x.kind === 'taunt'; });
      out += '<path d="M' + a.x + ' ' + a.y + ' Q' + cx + ' ' + cy + ' ' + b.x + ' ' + b.y + '" fill="none" stroke="#ff5a4a" stroke-width="' + (taunted ? 3 : 2) + '" stroke-dasharray="' + (taunted ? '0' : '6 5') + '" stroke-opacity=".9" marker-end="url(#ah)"/>';
    });
    svg.innerHTML = out;
  }

  function renderOrder() {
    $('order').innerHTML = ''; if (st) return; /* живой бой: очереди ходов нет */
    $('order').innerHTML = B.turnOrder(st, 9).filter(function (id) { const u = B.byId(st, id); return u && !u.ghost; }).slice(0, 8).map(function (id, i) {
      const u = B.byId(st, id);
      return '<span class="chip' + (u.side === 'enemy' ? ' e' : '') + (i === 0 ? ' first' : '') + '" title="' + esc(u.name) + '">' + unitBadge(u) + '</span>';
    }).join('');
  }
  /* Ярость считается в действиях всех бойцов (160); на экране — примерные секунды: каждый живой действует раз в ход. */
  function enrageSecs(n) { return Math.max(1, Math.round(n * B.TURN_SEC / Math.max(1, st.heroes.concat(st.pets || [], st.enemies).filter(function (u) { return u.hp > 0; }).length))); }
  function renderEnrage() {
    const el = $('enr');
    if (!st || !st.enrage || st.over) { el.textContent = ''; el.className = 'enr'; return; }
    const n = enrageSecs(B.enrageIn(st));
    if (!st.enrageStacks) { el.className = 'enr' + (n <= 30 ? ' hot' : ''); el.textContent = 'Ярость врагов через ≈' + secTxt(n); }
    else { el.className = 'enr bad'; el.textContent = 'Враги в ярости: урон +' + Math.round(st.enrageStacks * st.enrage.step * 100) + '%, ещё рост через ≈' + secTxt(n); }
  }
