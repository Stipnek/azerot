  function float(id, text, cls) {
    const t = toks[id]; if (!t) return;
    const c = center(t);
    const s = document.createElement('span');
    s.textContent = text; s.className = 'ffct ' + (cls || '');
    s.style.left = (c.x + (Math.random() * 30 - 15)) + 'px'; s.style.top = (c.y - 6) + 'px';
    $('fx').appendChild(s);
    setTimeout(function () { s.remove(); }, 1050);
  }
  /* Эффекты умений (владелец 2026-12-23, п. 7 плана): рисует src/core/spell-fx.js на двух канвасах — под фигурками (#fx-under) и над
     ними, под цифрами (#fx-over). Здесь — только связь с боем: где стоит фигурка, какой рецепт у события, когда долетело. Время
     эффектов идёт со скоростью боя (x1–x8). «Уменьшить движение» — эффектов нет, цифры сразу. */
  const createSpellFx = __AZEROT_CORE_SPELL_FX__;
  const SPELL_ART = __AZEROT_DATA_SPELL_ART__; /* рисунки из клиента Classic */
  const spellFx = reduced ? null : createSpellFx(fxUnit, SPELL_ART);
  const weaponBlows = __AZEROT_CORE_WEAPON_BLOWS__();
  let fxSeen = {}, fxAt = {}, fxStage = null, fxRaf = 0, fxPrev = 0, fxTurn = [];
  /* Где фигурка сейчас: один замер на кадр; ушедшая со сцены — на последнем месте. */
  function fxUnit(id) {
    if (fxSeen[id]) return fxSeen[id];
    const t = toks[id], p = t && place(t); fxStage = fxStage || stageRect();
    if (p && p.r) fxAt[id] = { id: id, x: p.x, y: p.y, r: p.r };
    return (fxSeen[id] = fxAt[id] || { id: id, x: fxStage.width / 2, y: fxStage.height / 2, r: 30 });
  }
  function fxCanvas(id) {
    const c = $(id), d = Math.min(2, window.devicePixelRatio || 1), w = Math.round(fxStage.width * d), h = Math.round(fxStage.height * d), g = c.getContext('2d');
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } else { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h); }
    g.setTransform(d, 0, 0, d, 0, 0); return g;
  }
  function fxShake() { const k = spellFx.shake * 26, v = k > 0 ? Math.round((Math.random() - 0.5) * k) + 'px ' + Math.round((Math.random() - 0.5) * k) + 'px' : ''; ['scene', 'tokens'].forEach(function (id) { $(id).style.translate = v; }); }
  function fxFrame(now) {
    fxRaf = 0; fxSeen = {}; if (beat) placesNow(now); fxStage = stageRect();
    const live = st && !$('battle').hidden; if (!live) spellFx.clear();
    const dt = Math.max(0, Math.min(0.1, (now - fxPrev) / 1000)) * speed; fxPrev = now;
    spellFx.step(dt); fxShake();
    [['fx-under', 'under'], ['fx-over', 'over']].forEach(function (c) { const el = $(c[0]), any = spellFx.any(c[1]); if (!any && !el.painted || any && el.painted && c[1] === 'under' && spellFx.slow('under') && now - el.painted < 30) return; spellFx.draw(fxCanvas(c[0]), c[1]); el.painted = any ? now || 1 : 0; }); /* пустой холст не трогать: браузер не складывает его заново; земля под фигурками — 30 раз в секунду */
    if (spellFx.load()) fxRaf = requestAnimationFrame(fxFrame);
  }
  /* own === false — не про своего героя: рисуется бледнее. Перед каждым рисованием: свежие места фигурок, меньше частиц в большом бою, кадры идут, пока есть что рисовать. */
  function fxDo(fn, own) {
    if (!spellFx || !st) return 0;
    spellFx.soft = own === false;
    fxSeen = {}; fxStage = null;
    const crowd = st.heroes.concat(st.pets, st.enemies).filter(function (u) { return u.hp > 0; }).length > 6; spellFx.density = crowd ? 0.6 : 1; spellFx.k = crowd ? 0.85 : 1; const many = function (cls) { return st.heroes.filter(function (h) { return h.cls === cls; }).length; }; spellFx.mages = many('mage'); spellFx.warlocks = many('warlock');
    const out = fn(spellFx); if (!fxRaf) { fxPrev = performance.now(); fxRaf = requestAnimationFrame(fxFrame); } return out;
  }
  function fxClear() { if (spellFx) { spellFx.clear(); fxAt = {}; fxDo(function () {}); } }
  function fxCast(actor, key, ms) { if (key) fxDo(function (fx) { fx.cast(actor.id, key, ms / 1000 * speed); }, isMine(actor.id)); }
  function fxSelf(id, key) { if (toks[id]) fxDo(function (fx) { fx.launch(key, id, [id]); fx.land(key, id, id); }, isMine(id)); }
  /* Кто не может действовать или идти: звёзды оглушения, череп страха, лёд, корни, пузырь изгнания горят, пока держит сам эффект (владелец
     2026-12-31: «все стоят, а как будто зависло»). Овца видна по лицу фигурки (155). Зовётся с каждой перерисовкой фигурок (130). */
  const FROSTY = {}, GUARDS = { divine: 1, protection: 1, iceblock: 1, arcpower: 1, barrier: 1, manashield: 1, wordshield: 1, renew: 1, bark: 1, tigerfury: 1, faerie: 1, swarm: 1, huntersmark: 1, dazed: 1, deter: 1, shell: 1, adrenaline: 1, coldblood: 1, rage: 1, deathwish: 1, reckless: 1, retaliation: 1 }; ['frostbolt', 'cone', 'blizzard', 'frostarmor', 'icearmor'].forEach(function (k) { FROSTY[B.SKILLS[k].name] = true; });
  function heldLook(f, u) {
    const foe = f.spell && spellFx.foeSign(f.spell); if (foe) return [foe]; /* заклинание врага: знак клиента */
    if (f.kind === 'divine') return ['divine']; if (f.kind === 'bop') return ['protection']; /* баблы и щиты — всё время, что действуют */
    if (f.kind === 'iceblock') return ['iceblock']; if (f.kind === 'arcpow' || f.kind === 'pi') return ['arcpower']; if (f.kind === 'shield' && f.src === u.id && u.cls === 'mage') { if (f.barrier) return ['barrier']; if (f.drain) return ['manashield']; }
    if (f.kind === 'dot' && (f.ignite || f.skill === 'flamestrike' || f.skill === 'immolate')) return ['burning']; if (f.kind === 'slow' && f.slowPct && FROSTY[f.name]) return ['chill'];
    if (f.kind === 'dot' && (f.skill === 'corruption' || f.skill === 'siphon')) return ['corruption']; if (f.kind === 'shield' && f.name === B.SKILLS.psacrifice.name) return ['divine']; if (f.kind === 'stun' && f.name === B.SKILLS.pseduction.name) return ['seduction'];
    const skill = function (k) { return f.name === B.SKILLS[k].name; }; /* друид */ if (f.kind === 'dot' && f.skill === 'insectswarm') return ['swarm']; if (f.kind === 'faeriefire') return ['faerie']; if (f.kind === 'tfury') return ['tigerfury'];
    if (f.kind === 'stun' && skill('hibernate')) return ['sleep']; if (f.kind === 'wall' && skill('barkskin')) return ['bark']; if (f.kind === 'root' && skill('bearcharge')) return ['charged'];
    /* воин */ if (f.kind === 'ragegen' || f.kind === 'berserkrage') return ['rage']; if (f.kind === 'deathwish' || f.kind === 'retaliation' || f.kind === 'reckless') return [f.kind];
    /* разбойник */ if (f.kind === 'adrenaline') return ['adrenaline']; if (f.kind === 'coldblood' && f.only) return ['coldblood']; if (f.kind === 'stun' && (skill('sap') || skill('gouge'))) return ['repentance']; if (f.kind === 'stun' && skill('blind')) return ['scattered'];
    /* охотник и питомец */ if (f.kind === 'hmark') return ['huntersmark']; if (f.kind === 'deter') return ['deter']; if (f.shell) return ['shell']; if (f.kind === 'stun' && (skill('freezetrap') || skill('wyvern') || skill('scatter'))) return [skill('freezetrap') ? 'iceblock' : skill('wyvern') ? 'sleep' : 'scattered'];
    if (f.kind === 'slow' && skill('steady')) return ['dazed']; if (f.kind === 'root' && (skill('counterattack') || f.name === 'Удержание')) return ['charged']; if (f.kind === 'dot' && (f.skill === 'immotrap' || f.skill === 'explotrap')) return ['burning'];
    if (f.kind === 'mc') return ['mindcontrol']; if (f.kind === 'silence' && f.name === B.SKILLS.psilence.name) return ['silence']; if (f.kind === 'stun' && f.shackle) return ['shackle']; if (f.kind === 'hot' && f.name === B.SKILLS.renew.name) return ['renew'];
    if (f.kind === 'shield' && /^h/.test(f.src || '') && (B.byId(st, f.src) || {}).cls === 'priest') return ['wordshield'];
    if (f.kind === 'stun' && f.wake && /^h/.test(f.src || '') && (B.byId(st, f.src) || {}).cls === 'paladin') return ['repentance'];
    const spell = f.spell && B.enemySkills.DATA.spells[f.spell], ice = f.frozen || f.freeze || spell && spell.school === 'frost';
    if (f.kind === 'root') return [ice ? 'frozen' : 'roots'];
    if (f.kind !== 'stun' || f.poly || f.pacify) return null;
    return f.banish ? ['banish'] : f.fear || f.turn ? ['fear'] : ice ? ['frozen'] : ['stun'];
  }
  let fxHeld = false;
  function heldFx() {
    if (!spellFx) return; const list = [];
    st.heroes.concat(st.pets, st.enemies).forEach(function (u) {
      if (hpOf(u) <= 0 || u.ghost || !toks[u.id]) return; const had = {};
      efsOf(u).forEach(function (f) { const l = heldLook(f, u); if (l && !had[l[0]]) { had[l[0]] = true; list.push([u.id, l[0], l[1], GUARDS[l[0]] && !isMine(u.id) && u.id !== aimId]); } });
    });
    const lit = {}, floor = { pconsecrate: 'ground', flamestrike: 'flames' }; st.enemies.forEach(function (e) { if (hpOf(e) > 0) efsOf(e).forEach(function (f) { const look = floor[f.skill], key = look + f.src; if (look && !lit[key]) { lit[key] = true; list.push([f.src, look, null, !isMine(f.src)]); } }); }); /* освящённая и пылающая земля — пока действует */
    st.heroes.concat(st.pets).forEach(function (u) { if (hpOf(u) > 0) efsOf(u).forEach(function (f) { const key = 'well' + f.src; if (f.kind === 'hot' && f.name === B.SKILLS.lightwell.name && toks[f.src] && !lit[key]) { lit[key] = true; list.push([f.src, 'lightwell', null, !isMine(f.src)]); } }); }); /* Колодец Света стоит рядом со жрецом, пока лечит */
    if (!list.length && !fxHeld) return; fxHeld = list.length > 0;
    fxDo(function (fx) { fx.held(list, 0.3 + 0.4 * speed); }); /* знак спутника так же ярок, как свой */
  }
  /* Аура паладина: вспышка на полу, как в Classic при смене ауры: узор раскрывается и гаснет. В бою она повторяется каждые AURA_TURN мс, пока аура действует (владелец 2027-01-02).
     Кадры оригинала лежат столбиком, страница сама сдвигает его; холст боя для этого не рисует. Только под самим паладином, а не под всем отрядом: бой 5 на 5 должен читаться. Зовёт paintTokens (130). */
  const AURA_TURN = 4000;
  function auraLook(u, t, efs) {
    const f = spellFx && u.cls === 'paladin' ? efs.find(function (x) { return (x.kind === 'aura' || x.kind === 'resaura') && x.src === u.id && SPELL_ART.auras[x.aura]; }) : null, name = f ? SPELL_ART.auras[f.aura] : spellFx && u.shadowform && SPELL_ART.art.shadowform ? 'shadowform' : ''; if ((t.aura || '') === name) return;
    t.aura = name; const old = t.el.querySelector('.floor-aura'); if (old) old.remove(); if (!name) return;
    const a = SPELL_ART.art[name], box = document.createElement('div'), i = document.createElement('img'), part = function (v) { return (-100 * v).toFixed(1) + '%'; }; box.className = 'floor-aura' + (isMine(u.id) ? ' own' : ''); box.dataset.aura = f ? f.aura : name;
    /* Сосредоточенность в клиенте вдвое уже прочих и вся пряталась за фигуркой: не уже 2,3 ярда */
    box.style.setProperty('--yards', Math.max(2.3, a.w / a.yard).toFixed(3)); box.style.aspectRatio = a.w + '/' + a.h; box.style.transform = 'translate(' + part(a.x / a.w) + ',' + part(a.y / a.h) + ')';
    i.alt = ''; i.src = a.src; box.appendChild(i); t.el.insertBefore(box, t.el.firstChild);
    if (!f) { box.classList.add('cloak'); i.animate([{ transform: 'translateY(0)', easing: 'steps(' + a.n + ')' }, { transform: 'translateY(-100%)' }], { duration: a.n / a.fps * 1000, iterations: Infinity }); return; } /* дымка Облика Тьмы идёт по кругу, пока жрец в Облике */
    i.animate([{ transform: 'translateY(0)', easing: 'steps(' + a.n + ')' }, { transform: 'translateY(-100%)', offset: a.n / a.fps * 1000 / AURA_TURN }, { transform: 'translateY(-100%)' }], { duration: AURA_TURN, iterations: Infinity });
  }
  /* Рецепт заклинания врага: Classic (cs + номер, script-05/165) — по данным заклинания, прежние умения — по смыслу. */
  const FX_ENEMY = { bolt: 'wrath', curse: 'weakness', molten: 'immolate', heal: 'htouch', smash: 'slam', crush: 'slam' };
  function fxFoeKey(id) { const n = /^cs(\d+)$/.exec(id || ''), sp = n && B.enemySkills.DATA.spells[n[1]]; return sp && spellFx ? spellFx.foe(n[1], sp) : FX_ENEMY[id] || null; }
  /* Рецепт удара без умения: вблизи — росчерк, лук — стрела, ружьё — пуля, жезл и бес — выстрел цвета школы. */
  function fxAutoKey(actor) {
    const a = actor.side === 'hero' ? presentationAuto(actor) : null;
    if (actor.side === 'enemy' ? isMelee(actor) : actor.pet ? !RANGED_PETS[actor.spec] : !(a && a.ranged) || (B.casterStaff && B.casterStaff(actor))) return 'swing';
    if (a && a.ranged && a.type === 'phys') return actor.classic && actor.classic.ranged && actor.classic.ranged.kind === 'gun' ? 'gunshot' : 'autoshot';
    if (actor.pet) return 'pfireball'; /* бес */
    const school = actor.side === 'enemy' ? 'nature' : B.creatureSchools.schoolOf(actor, {}); return spellFx && spellFx.skills['wand_' + school] ? 'wand_' + school : 'wand_arcane';
  }
  /* Цвет тика ДоТа и ХоТа — по имени эффекта: умение героя или заклинание врага Classic. */
  let fxTones = null;
  function fxTone(e) {
    if (!fxTones) {
      fxTones = { 'Глубокие раны': 'blood', 'Глубокая рана': 'blood', 'Воспламенение': 'fire' };
      const put = function (name, key) { const s = spellFx.skills[key]; if (name && s && s.tone && !fxTones[name]) fxTones[name] = s.tone; }, D = B.enemySkills.DATA.spells;
      Object.keys(B.SKILLS).forEach(function (id) { put(B.SKILLS[id].name, id); }); Object.keys(D).forEach(function (id) { put(D[id].nameRu, spellFx.foe(id, D[id])); });
    }
    return fxTones[e.fx] || (e.t === 'heal' ? 'nature' : 'blood');
  }
  /* Полоска здоровья и смерть ждут, пока снаряд долетит: до этого фигурка показывает прежнее здоровье (hpOf, 130). */
  let hpHeld = {};
  function hpHold(e) { const t = toks[e.tgt]; if ((e.t !== 'dmg' && e.t !== 'heal') || !e.amt || !t || t.hpShown === undefined) return; const h = hpHeld[e.tgt] || (hpHeld[e.tgt] = { hp: t.hpShown, n: 0 }); h.n++; }
  function hpLand(e) { const h = hpHeld[e.tgt]; if ((e.t !== 'dmg' && e.t !== 'heal') || !e.amt || !h) return; if (--h.n <= 0) delete hpHeld[e.tgt]; else h.hp = Math.max(0, h.hp + (e.t === 'dmg' ? -e.amt : e.amt)); }
  function hitFx(e, moved) { /* moved — круг цели уже двигает сцена удара (blowScenes) */
    if (!st) return;
    const tgt = B.byId(st, e.tgt); if (!tgt || !toks[e.tgt]) return;
    const own = isMine(e.src, e.tgt), mate = !own && tgt.side === 'hero' && e.amt > 0; /* в полную силу — удары своего героя и всё по нему (владелец 2026-12-25); урон и лечение спутников — мельче и бледнее (2027-01-02: «урона по нам, по группе, тоже не показан»); чужие удары по врагам — в журнале */
    if (e.t === 'dmg') {
      const shown = e.immune ? 'Иммунитет' : e.blocked && !e.amt && !e.absorbed ? 'Блок' : e.miss ? 'Промах' : e.dodge ? 'Уклонение' : e.parry ? 'Парирование' : (e.amt ? ((tgt.side === 'hero' ? '−' : '') + Math.round(e.amt) + (e.absorbed ? ' (щит ' + Math.round(e.absorbed) + ')' : '')) : ('щит ' + Math.round(e.absorbed)));
      if (own || mate) float(e.tgt, mate ? '−' + Math.round(e.amt) : shown, (mate ? 'mate ' : '') + (tgt.side === 'hero' && e.amt ? 'hurt' : '') + (e.crit ? ' crit' : '') + (e.dot ? ' tick' : '') + (tgt.side === 'enemy' && !e.auto && e.amt ? ' skill' : ''));
      if (!e.dot && e.amt) { setPose(e.tgt, 'hit', 340); if (hpOf(tgt) > 0) voice(tgt, 'hurt', e.crit); /* 175 */ }
      if (e.dot) fxDo(function (fx) { fx.tick(e.tgt, fxTone(e)); }, own); else if (e.amt && e.fx === B.SKILLS.instantpoison.name) venomFx(e, 'instantpoison', own);
      if (own && !reduced && !moved && !e.dot && !e.dodge && !e.miss) toks[e.tgt].tc.animate([{ transform: 'translateX(0)', filter: 'brightness(1)' }, { transform: 'translateX(-5px)', filter: 'brightness(2) saturate(.3)' }, { transform: 'translateX(5px)' }, { transform: 'translateX(0)', filter: 'brightness(1)' }], { duration: 260 });
    } else if (e.t === 'debuff' && e.poison) venomFx(e, e.poison, own);
    else if (e.t === 'heal' && (e.amt > 0 || own && e.over > 0)) { /* число — всё лечение, как в Classic: здоровый герой тоже видит, что его лечат */
      if (own || mate) float(e.tgt, '+' + Math.round(e.amt + (e.over || 0)), (mate ? 'mate ' : '') + 'heal' + (e.crit ? ' crit' : '') + (e.hot ? ' tick' : ''));
      if (e.hot) fxDo(function (fx) { fx.tick(e.tgt, fxTone(e)); }, own);
    }
  }
  /* Яд с оружия разбойника сработал: зелёная вспышка клиента на том, кого он отравил. */
  function venomFx(e, id, own) { spellSound('moment:venom', 'impact', 0, [e.src, e.tgt]); fxDo(function (fx) { fx.land(id, e.tgt, e.tgt); }, own); }
  function fxLater(ms, fn) { const mySt = st; setTimeout(function () { if (st === mySt && st) fn(); }, Math.max(0, ms)); }
  /* Удары по оружию, блок, уворот и парирование (src/core/weapon-blows.js, владелец 2027-01-01). Исход известен до попадания: уклонение и щит
     начинаются раньше удара. Белый удар рисует сцена вместо общего росчерка; умение рисует свой рецепт, а цель от него уклоняется и закрывается
     так же. Крит своего героя — оружием из света, чужой — весомым следом. На x4 и x8 сцен нет (владелец 2026-12-31): остаётся прежний росчерк.
     at — через сколько мс попадание. Возвращает цели, у которых есть сцена: { id: вид }. */
  /* До первого удара: золотое оружие героя и щиты рисуются по одному, пока бойцы ещё стоят (владелец 2027-01-01: «в начале аж залагало»). */
  function blowsWarm() {
    st.heroes.forEach(function (h) { if (spellFx && efsOf(h).some(function (f) { return f.kind === 'bshout' && f.src === h.id; })) { spellFx.warm(['battleshout']); fxLater(700 / speed, function () { fxDo(function (fx) { fx.launch('battleshout', h.id, [h.id]); }, isMine(h.id)); spellSound('moment:battleshout', 'cast', 0, h.id); }); } }); /* Боевой крик начала боя: волна по полу от того, чей крик остался на отряде. Её рисунок грузится первым, иначе не успевает */
    if (spellFx) st.heroes.forEach(function (h) { spellFx.warm(h.skills || []); }), st.pets.forEach(function (p) { spellFx.warm(p.skills || []); }), st.enemies.forEach(function (e) { spellFx.warm((e.eskills || []).map(function (s) { return fxFoeKey(s.id); })); });
    const me = spellFx && meHero(); if (!me) return; const auto = fxAutoKey(me), w = auto === 'swing' ? [heldWeapon(me), heldWeapon(me, true)].filter(Boolean).map(function (k) { return 'blow:' + k; }) : /shot$/.test(auto) ? [autoSound(me, auto)] : [];
    const jobs = w.reduce(function (a, k) { return a.concat(weaponBlows.warm(weaponBlows.weapon(me, k))); }, weaponBlows.warm(null)), next = function () { const job = jobs.shift(); if (job) { job(); setTimeout(next, 30); } }; setTimeout(next, 30);
  }
  const BLOWS_TILL = 4; /* с этой скорости короткие сцены пропускаются */
  function blowScenes(actor, key, own, at, heard, mine) {
    const made = {}; if (!spellFx || speed >= BLOWS_TILL) return made;
    const white = key === 'swing' || key === 'autoshot' || key === 'gunshot', by = {}; own.forEach(function (e) { if (e.t === 'dmg' && !e.dot && !e.immune) (by[e.tgt] = by[e.tgt] || []).push(e); });
    const w = white ? weaponBlows.weapon(actor, /^foe:/.test(heard) ? (key === 'swing' ? blowKey(actor) : foeShot(actor)) : heard) : null, hero = actor === meHero(), lead = at / 1000 * speed;
    Object.keys(by).forEach(function (id) {
      const es = by[id], has = function (k) { return es.some(function (e) { return e[k]; }); }, hit = es.some(function (e) { return !e.miss && !e.dodge && !e.parry && !e.blocked; }), dry = hit && !es.some(function (e) { return e.amt; }) && has('absorbed');
      const crit = es.some(function (e) { return e.crit && !e.blocked; }), type = dry ? 'absorb' : hit ? (!white ? null : crit && hero ? 'light' : 'blow') : has('blocked') ? 'block' : has('parry') ? 'parry' : has('dodge') ? 'dodge' : white && has('miss') ? 'miss' : null; if (!type) return;
      const t = toks[id], now = performance.now(), guard = type === 'block' || type === 'parry'; if (guard && t.guard === type && now < t.guardTill) { made[id] = type; return; } /* двое ударили разом: щит и клинки одни, а не стопкой */
      if (guard) { t.guard = type; t.guardTill = now + at + 300 / speed; }
      fxDo(function (fx) {
        const a = fxUnit(actor.id), u = Object.assign({}, fxUnit(id)), tgt = B.byId(st, id), img = type === 'dodge' ? toks[id].tc.querySelector('.az-crw img, .az-icon-img, img') : null;
        const s = weaponBlows.scene({ type: type, w: w, v: type === 'blow' ? (crit ? 'Б' : weaponBlows.roll('blow', Math.random())) : weaponBlows.KIT[type] ? weaponBlows.roll(type, Math.random()) : null, crit: crit, shine: mine && !crit, lead: lead,
          dir: Math.atan2(u.y - a.y, u.x - a.x), from: [a.x - u.x, a.y - u.y], side: u.x < fxStage.width / 2 ? 1 : -1, r: u.r, size: mine ? (crit ? 1 : 0.9) : 0.72, simple: tgt.side === 'enemy', seed: Math.floor(Math.random() * 90), face: img && img.complete && img.naturalWidth ? img : null });
        s.still = type === 'dodge'; /* след остаётся на месте, откуда цель ушла */
        fx.play(s, id); if (s.foe) blowMove(id, s.foe, at, type === 'dodge'); if (s.actor) blowMove(actor.id, s.actor, at);
      }, mine);
      made[id] = type; $('fx-over').dataset.blow = [type, w || '-', actor.id, id, mine ? 'own' : 'other'].join(' ');
    });
    return made;
  }
  /* Кадры сцены — движением круга: выпад и «Сближение» двигают фигурку целиком (.tok) и не мешают. far — уходит далеко: место перемеряется (goes). */
  function blowMove(id, list, at, far) {
    const t = toks[id], k = t && t.tc.offsetWidth / 64, from = list[0][0], span = list[list.length - 1][0] - from, ms = span * 1000 / speed; if (!t || !t.tc.animate) return;
    const delay = Math.max(0, at + from * 1000 / speed); if (far) goes(t, delay + ms);
    const any = function (i, home) { return list.some(function (p) { return p[i] !== home; }); }, size = (any(4, 1) || any(5, 1)) && !/ (grown|enraged)\b/.test(t.el.className), shine = any(6, 0); /* «Аватара» и Звериный гнев держат свой размер */
    t.tc.animate(list.map(function (p) {
      const f = { offset: (p[0] - from) / span, translate: (p[1] * k).toFixed(1) + 'px ' + (p[2] * k).toFixed(1) + 'px', rotate: p[3].toFixed(3) + 'rad' };
      if (size) f.scale = p[4].toFixed(3) + ' ' + p[5].toFixed(3); if (shine) f.filter = 'brightness(' + (1 + p[6]).toFixed(2) + ')'; return f;
    }), { duration: ms, delay: delay });
  }
  /* Смерть от оружия: чем ударили последним, так фигурка и погибла; магия, яд и кровь — просто легла. Куски лежат вместо лица до конца боя, а если
     бойца подняли, собираются обратно. Бой этого не ждёт. На x4, x8 и при «уменьшить движение» — прежняя серая фигурка на боку. */
  const MOTES = { arcane: '#ff9df3', moon: '#d5e4ff' }; /* цвет искр, на которые распадается добитый; Свет — золотой */
  /* Школа эффекта по времени — по имени: умение героя или заклинание врага; чего нет в школах (кровь), то по цвету. */
  let tickSchools = null;
  function tickTone(e) {
    if (!tickSchools) { const C = B.creatureSchools.SKILL_SCHOOL, D = B.enemySkills.DATA.spells; tickSchools = { 'Воспламенение': 'fire' }; Object.keys(C).forEach(function (k) { tickSchools[B.SKILLS[k].name] = C[k]; }); Object.keys(D).forEach(function (k) { const n = D[k].nameRu; if (n && !tickSchools[n]) tickSchools[n] = D[k].school; }); }
    return tickSchools[e.fx] || fxTone(e);
  }
  function magicBlow(tone) { return { w: weaponBlows.magic(tone), c: MOTES[tone] || '#ffeb95', dir: -Math.PI / 2 }; }
  function lastTick(e) { const t = toks[e.tgt]; if (spellFx && t && e.t === 'dmg' && e.amt) t.blow = magicBlow(tickTone(e)); } /* добил эффект по времени: горение, порча */
  /* Школа того, что ударило: умение — по таблице боя, заклинание врага и жезл — по своему имени, остальное — по цвету рисунка. */
  function blowTone(key, r) { const foe = /^foe:(.+)/.exec(key || ''), sp = foe && B.enemySkills.DATA.spells[foe[1]]; return sp ? sp.school : B.creatureSchools.SKILL_SCHOOL[key] || (/^wand_(.+)/.exec(key || '') || [])[1] || r.hit || r.pal; }
  function lastBlow(e, actor, r, key) {
    const t = toks[e.tgt]; if (!t || e.dot) { lastTick(e); return; } const shot = r.missile === 'arrow' || r.missile === 'bullet', phys = (r.hit || r.pal || 'phys') === 'phys' || r.hit === 'blood' || r.quiet && !r.missile;
    const w = shot && r.pal !== 'arcane' ? weaponBlows.weapon(actor, r.missile === 'bullet' ? 'shot:gun' : 'shot:bow') : r.melee && phys ? weaponBlows.weapon(actor, 'blow:' + heldWeapon(actor)) : 'spell', a = place(toks[actor.id]), b = place(t);
    t.blow = w === 'spell' ? magicBlow(blowTone(key, r)) : { w: w }; t.blow.dir = Math.atan2(b.y - a.y, b.x - a.x);
  }
  /* Кружок целиком — картинкой: рамка, лицо и значок спека с их мест на экране. */
  function tokFace(t, d) {
    const c = document.createElement('canvas'), k = t.tc.offsetWidth / 64, box = t.tc.getBoundingClientRect(), z = box.width / 64 || 1, g = c.getContext('2d'), css = getComputedStyle(t.tc); c.width = c.height = Math.ceil(80 * k * d); g.scale(c.width / 80, c.width / 80); g.translate(40, 40);
    const round = function (x, y, r, fill) { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fillStyle = fill; g.fill(); }, rim = parseFloat(css.borderTopWidth) / k;
    round(0, 0, 32, css.borderTopColor); round(0, 0, 32 - rim, '#211a12'); let any = false;
    t.tc.querySelectorAll('img').forEach(function (img) {
      if (!img.complete || !img.naturalWidth) return; any = true; const b = (img.closest('.az-crw, .az-class-face, .az-spec-face') || img).getBoundingClientRect(), x = (b.left + b.width / 2 - box.left - box.width / 2) / z, y = (b.top + b.height / 2 - box.top - box.height / 2) / z, r = b.width / 2 / z, s = Math.min(img.naturalWidth, img.naturalHeight) / 1.1;
      const edge = img.closest('.az-class-face, .az-spec-face'); if (edge) round(x, y, r, getComputedStyle(edge).borderTopColor); const q = r - (edge ? 2 : 0); g.save(); g.beginPath(); g.arc(x, y, q, 0, Math.PI * 2); g.clip(); g.drawImage(img, (img.naturalWidth - s) / 2, (img.naturalHeight - s) / 2, s, s, x - q, y - q, q * 2, q * 2); g.restore();
    });
    if (!any) { g.font = '36px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.fillText(t.tc.textContent.replace(/[★!]/g, '').trim(), 0, 2); }
    return c;
  }
  function deathLook(u, dead) { /* зовёт paintTokens (130), до смены класса dead */
    const t = toks[u.id]; if (t.fallen === dead) return; const first = t.fallen === undefined; t.fallen = dead; if (dead ? first : !t.remains) return; if (dead) voice(u, 'death'); /* 175 */
    const calm = !spellFx || reduced || speed >= BLOWS_TILL; if (!dead) { riseLook(u, t, calm); return; } if (calm || u.ghost || t.tc.classList.contains('spr') || !t.tc.offsetWidth) return; /* место уже занято другим: павшего не видно */
    if (t.remains) dropRemains(t); const d = Math.min(2, window.devicePixelRatio || 1), b = t.blow || { w: 'spell', dir: -Math.PI / 2 }, c = document.createElement('canvas'), mine = isMine(u.id) || u.id === aimId, at = fxDo(function () { return fxUnit(u.id); }, mine);
    const look = weaponBlows.remains({ w: b.w, c: b.c, v: weaponBlows.roll(b.w, Math.random()), dir: b.dir, side: at.x < fxStage.width / 2 ? 1 : -1, face: tokFace(t, d) });
    c.className = 'remains'; c.width = c.height = Math.ceil(weaponBlows.SPAN * t.tc.offsetWidth / 64 * d); c.style.width = c.style.height = (weaponBlows.SPAN / 64 * 100) + '%'; c.dataset.look = b.w + ' ' + look.v;
    t.tc.getAnimations().forEach(function (a) { a.cancel(); }); t.tc.appendChild(c); t.tc.classList.add('broken'); t.remains = { el: c, look: look }; playRemains(t, 0, 1);
    fxDo(function (fx) { fx.play(weaponBlows.scene({ type: 'death', w: b.w, c: b.c, lead: 0, r: at.r, size: mine ? 1 : .72, seed: Math.floor(Math.random() * 90) }), u.id); if (b.w === 'fire') fx.state(u.id, 'burning', .8); }, mine); /* горит пламенем клиента */
  }
  /* Куски едут: вперёд — смерть, назад — встаёт. Последний кадр ставит таймер, даже если страница спала. */
  function playRemains(t, from, to, done) {
    const m = t.remains, span = weaponBlows.DIE * 1000 / speed, start = performance.now(); m.look.paint(m.el, from);
    const tick = function (now) { if (t.remains !== m || m.run !== tick) return; const k = Math.max(0, Math.min(1, (now - start) / span)); m.look.paint(m.el, from + (to - from) * k); if (k < 1) requestAnimationFrame(tick); }; m.run = tick; requestAnimationFrame(tick);
    setTimeout(function () { if (t.remains !== m || m.run !== tick) return; m.run = null; m.look.paint(m.el, to); if (done) done(); }, span + 20);
  }
  function dropRemains(t) { t.remains.el.remove(); t.remains = null; t.tc.classList.remove('broken'); }
  function riseLook(u, t, calm) { t.blow = null; if (calm) { dropRemains(t); return; } playRemains(t, 1, 0, function () { dropRemains(t); }); }
  /* Одно действие бойца: выпад, если бьёт вблизи, выпуск, и к попаданию — рисунок на целях, цифры и здоровье. Возвращает мс до попадания. */
  function playAction(actor, key, effects, chan, heard) {
    const land = function () { if (heard && (chan || !(r && (r.beam || r.rain)))) soundLand(heard, chan, effects); effects.forEach(function (e) { hpLand(e); if (e.t === 'dmg' && e.amt) lastBlow(e, actor, r, key); hitFx(e, !!scenes[e.tgt]); }); updateTokens(); };
    let scenes = {}, r = spellFx && spellFx.skills[key]; if (!r) { land(); return 0; }
    if (r.missile === 'arrow' && r.pal === 'phys' && actor.side === 'enemy' && foeShot(actor) === 'shot:gun') r = spellFx.skills[key = 'gunshot']; /* враг с ружьём стреляет пулей */
    const mine = isMine(actor.id) || effects.some(function (e) { return isMine(null, e.tgt); });
    const own = effects.filter(function (e) { return (!e.src || e.src === actor.id) && toks[e.tgt]; }), ids = function (a) { return a.map(function (e) { return e.tgt; }).filter(function (id, i, l) { return l.indexOf(id) === i; }); };
    const foes = ids(own.filter(function (e) { return B.byId(st, e.tgt).side !== actor.side; })), pals = ids(own.filter(function (e) { return B.byId(st, e.tgt).side === actor.side; }));
    let tgts = r.either ? (foes.length ? foes : pals) : r.me || r.ally ? pals : foes; /* either — Шок Света: врага бьёт, своего лечит */
    const blessed = r.ally && r.me ? st.heroes.filter(function (h) { return toks[h.id] && hpOf(h) > 0 && h.effects.some(function (f) { return f.kind === 'bless' && f.bless === key && f.src === actor.id; }); }) : []; /* благословение отряду: вспышка на каждом, кто его получил */
    if (blessed.length) tgts = blessed.map(function (h) { return h.id; });
    if (!tgts.length && r.me) tgts = [actor.id];
    if (!tgts.length && r.area) tgts = (actor.side === 'hero' ? st.enemies : st.heroes.concat(st.pets)).filter(function (u) { return hpOf(u) > 0 && !u.ghost && toks[u.id]; }).map(function (u) { return u.id; });
    if ((r.beam || r.rain) && !tgts.length) tgts = fxTurn.filter(function (e) { return e.t === 'chan' && e.id === actor.id && toks[e.on]; }).map(function (e) { return e.on; }); /* начало канала: урон придёт первым тиком */
    $('fx-over').dataset.play = key + ' ' + actor.id + ' ' + tgts.join(',');
    const D = Math.min(760, 600 / speed * 0.72), run = r.melee && tgts.length ? (r.stay ? 260 / speed : D * 0.45) : 0; let at = run;
    const spot = run && lunge(actor, tgts, run, r.stay ? 420 / speed : 0, r.stay ? 300 / speed : D * 0.55, r.spin);
    if (r.beam || r.rain) fxDo(function (fx) { fx.channel(key, actor.id, tgts, 1.5); }, mine);
    else if (!chan || r.missile) {
      const go = function () { fxDo(function (fx) { if (r.stay && spot) fxSeen[actor.id] = Object.assign({}, fxUnit(actor.id), spot); if (light) fx.stopCast(actor.id); else fx.launch(key, actor.id, tgts); }, mine); }; /* spot — место у врагов, куда добежал */
      at = Math.max(run, 0) + spellFx.travel(key) / speed * 1000;
      if (!chan) scenes = blowScenes(actor, key, own, at, heard, mine);
      const light = r.missile && tgts.length && tgts.every(function (id) { return scenes[id] === 'light'; }); /* стрела и пуля крита — из света, их рисует сцена */
      if (r.stay) fxLater(run, go); else go();
    }
    if (heard && !soundEvents(heard)) { /* приём врага без своего звука: вблизи — обычный удар, Выстрел и Бросок — его лук, ружьё (175) */
      if (r.melee) heard = blowKey(actor); else if (r.missile === 'arrow' || r.missile === 'bullet') heard = foeShot(actor) || heard;
    }
    if (heard) {
      const long = chan || r.beam || r.rain || r.chan;
      if (!chan) soundLaunch(actor.id, heard, r.missile ? at : 0, effects.some(function (e) { return e.crit; }));
      if (long && (soundEvents(heard) || {}).channel) soundHold(actor.id, heard, 'channel', 1500 / speed); /* канал тянется от тика к тику */
    }
    fxLater(at, function () {
      const good = function (e) { return !e.miss && !e.dodge && !e.parry && !e.immune && e.t !== 'immune'; };
      fxDo(function (fx) {
        tgts.forEach(function (id) { const es = own.filter(function (e) { return e.tgt === id; }); if (es.length ? es.some(good) : r.me) fx.land(key, actor.id, id, { many: tgts.length, crit: es.some(function (e) { return e.crit; }), pow: chan && !r.missile ? 0.5 : 0, drawn: scenes[id] === 'light' || scenes[id] === 'blow' || (scenes[id] === 'block' || scenes[id] === 'absorb') && r.quiet }); });
        if (!r.me && !r.ally) pals.forEach(function (id) { if (own.some(function (e) { return e.tgt === id && e.t === 'heal' && e.amt > 0; })) fx.land('echo_heal', actor.id, id); });
      }, mine);
      land();
    });
    return at;
  }
  /* Выпад фигурки к целям: дойти, при удержании (вихрь, гром, освящение) постоять, вернуться. */
  /* Доля пути выпада героя: не дальше касания кружков, чтобы не закрывать врага и питомцев (155). */
  function strikeShare(dist, touch) { return Math.max(.15, Math.min(.62, 1 - touch / (dist || 1))); }
  function lunge(actor, tgts, go, hold, back, spin) {
    const t = toks[actor.id], a = center(t), all = go + hold + back, own = actor.side === 'hero' && !actor.pet; let bx = 0, by = 0;
    tgts.forEach(function (id) { const c = center(toks[id]); bx += c.x / tgts.length; by += c.y / tgts.length; });
    const part = hold ? 0.8 : own ? strikeShare(Math.hypot(bx - a.x, by - a.y), (t.tc.offsetWidth + toks[tgts[0]].tc.offsetWidth) / 2) : 0.62, dx = (bx - a.x) * part, dy = t.tc.classList.contains('spr') ? 0 : (by - a.y) * part;
    const size = actor.pet ? ' scale(.62)' : '', near = 'translate(calc(-50% + ' + dx + 'px), calc(-100% + ' + dy + 'px))' + size, home = 'translate(-50%, -100%)' + size; /* размер питомца (.tok.pet, styles.css) */
    goes(t, all); t.el.animate([{ transform: home, easing: 'ease-in' }, { transform: near, offset: go / all }, { transform: near, offset: (go + hold) / all, easing: 'ease-out' }, { transform: home }], { duration: all });
    if (spin) t.tc.animate([{ rotate: '0deg' }, { rotate: '720deg' }], { duration: hold, delay: go });
    return { x: a.x + dx, y: a.y + dy };
  }

  /* Утер поднимает весь отряд (05/237): пока все лежат, свет стекается к павшим и звучит начало «Искупления»; потом столбы света, и бойцы встают. */
  function partyRise(e) {
    const ids = st.heroes.filter(function (u) { return !u.dummy && toks[u.id]; }).map(function (u) { return u.id; }), up = e.t === 'rise';
    if (up) { soundRelease(e.id); spellSound('ultraise', 'cast'); spellSound('ultraise', 'impact'); } else soundHold(e.id, 'ultraise', 'precast', e.sec * 1000 / speed, true);
    if (reduced) return;
    $('fx-over').dataset.play = (up ? 'ultraise ' : 'ultgather ') + e.id + ' ' + ids.join(',');
    fxDo(function (fx) { ids.forEach(function (id) { fx.land(up ? 'ultraise' : 'ultgather', e.id, id); }); });
    if (up) ids.forEach(function (id) {
      const t = toks[id], lie = t.remains || t.tc.classList.contains('spr') ? '0deg' : '80deg', time = { duration: 900 / speed, easing: 'ease-out' };
      t.el.animate([{ opacity: 0.35 }, { opacity: 1, offset: 0.35 }, { opacity: 1 }], time);
      t.tc.animate([{ rotate: lie, translate: '0 0' }, { rotate: '0deg', translate: '0 -16px', offset: 0.55 }, { rotate: '0deg', translate: '0 0' }], time);
    });
  }

  function animateStep(evs) {
    evs.forEach(function (e) { if (e.t === 'rising' || e.t === 'rise') partyRise(e); if (e.t === 'pull') voice(B.byId(st, e.id), 'aggro'); if (e.t === 'revive' && e.spell) { spellSound('foe:' + e.spell, 'impact'); if (!reduced) fxSelf(e.id, fxFoeKey('cs' + e.spell)); } /* Вайтмейн подняла Могрейна: свет воскрешения клиента на нём */ if (e.t === 'oom') lackSpeech(B.byId(st, e.id)); if (e.stone) spellSound('moment:soulstone', 'cast'); /* редкий миг: слышен в полную силу, в шуме не пропадает */ });
    evs.forEach(function (e) { const own = e.t === 'chan' && spellFx && spellFx.skills[e.skill]; if (own && own.swirl) fxDo(function (fx) { fx.channel(e.skill, e.id, [], e.left); }, isMine(e.id)); /* вихрь Прилива сил — весь канал */
      if (e.t === 'chanEnd') { soundRelease(e.id); fxDo(function (fx) { fx.stopChannel(e.id); }); } });
    evs.forEach(function (e) { if (e.t === 'castEnd' && toks[e.id]) { soundRelease(e.id); castBarOff(toks[e.id]); if (isMine(e.id)) setTimeout(function () { float(e.id, 'Прервано', 'immune'); }, Math.min(500, 380 / speed)); } }); /* каст героя сбит (castCut, 130) */
    evs.forEach(function (e) { if (e.t === 'immune' && toks[e.tgt] && (e.tgt === aimId || isMine(e.src, e.tgt))) setTimeout(function () { float(e.tgt, 'Иммунитет', 'immune'); }, Math.min(500, 380 / speed)); }); /* владелец 2026-12-05: контроль на босса не лёг */
    evs.forEach(function (e) { if (e.t === 'locked' && toks[e.tgt] && (e.tgt === aimId || isMine(e.src, e.tgt))) setTimeout(function () { float(e.tgt, 'Прервано', 'immune'); }, Math.min(500, 380 / speed)); }); /* враг Classic: блок школы (script-05/165, владелец 2026-12-19 В6) */
    if (!reduced) evs.forEach(function (e) { if (e.t === 'enrage') st.enemies.forEach(function (x) { if (hpOf(x) > 0) fxSelf(x.id, 'bearenrage'); }); if (e.t === 'item' && toks[e.id]) fxSelf(e.id, 'echo_heal'); }); /* ярость врагов; выпитое зелье */
    const actIdx = evs.findIndex(function (e) { return e.t === 'act'; });
    const pre = actIdx === -1 ? evs : evs.slice(0, actIdx);
    pre.forEach(function (e) { lastTick(e); if (e.t === 'dmg' || e.t === 'heal') hitFx(e); });
    if (actIdx === -1) return;
    const after = evs.slice(actIdx + 1);
    const actor = B.byId(st, evs[actIdx].id);
    if (!actor || !toks[actor.id]) return;
    if (actor.ghost) { after.forEach(function (e) { if (e.t === 'dmg' || e.t === 'heal') hitFx(e); }); return; }
    const chanTick = after.find(function (e) { return e.chan && B.SKILLS[e.chan]; });
    const sk = after.find(function (e) { return e.t === 'skill'; }) || (chanTick ? { t: 'skill', skill: chanTick.chan } : null); /* тик канала в ходе героя по секундам (170) — с иконкой канала */
    const es = after.find(function (e) { return e.t === 'eskill'; });
    after.filter(function (e) { return e.t === 'eskill' && e.id === 'retreat' && e.ids; }).forEach(function (e) { e.ids.forEach(retreatStep); });
    after.filter(function (e) { return e.t === 'regroup'; }).forEach(function (e) { retreatStep(e.id); }); /* враг вернулся к танку (владелец 2026-12-09) */
    const effects = after.filter(function (e) { return e.t === 'dmg' || (e.t === 'heal' && (e.amt > 0 || e.over > 0)) || e.t === 'buff' || e.t === 'debuff'; });
    const heard = sk ? sk.skill : es ? soundFoeKey(es.id) : null; /* звук — и при «уменьшить движение» */
    const quiet = after.find(function (e) { return e.t === 'trigger' && e.src === actor.id; }), proc = quiet && soundEvents('foe:' + quiet.spell) ? 'foe:' + quiet.spell : null; /* эффект удара врага, который виден только по звуку (foeProcs, 165) */
    if (reduced) { const key = heard || (effects.some(function (e) { return e.t === 'dmg' && !e.dot; }) ? autoSound(actor, fxAutoKey(actor)) : null); effects.forEach(hitFx); if (key) { if (!chanTick) soundLaunch(actor.id, key, 0); soundLand(key, !!chanTick, effects); } if (proc) { soundLaunch(actor.id, proc, 0); soundLand(proc, false, [quiet]); } return; }
    after.forEach(function (e) { if (e.t === 'immune' && toks[e.tgt]) effects.push(e); }); /* контроль долетает и до босса, которого не берёт */
    if (after.some(function (e) { return e.t === 'yell'; })) fxSelf(actor.id, 'demoshout');
    const late = effects.filter(function (e) { return e.dot || e.hot; }); late.forEach(function (e) { lastTick(e); hitFx(e); }); /* тики чужих эффектов внутри действия — сразу */
    const autoFx = effects.filter(function (e) { return e.auto && !e.dot; }), skFx = effects.filter(function (e) { return !e.auto && late.indexOf(e) === -1; });
    autoFx.concat(skFx).forEach(hpHold);
    const key = sk ? sk.skill : es ? fxFoeKey(es.id) : null;
    if (actor.side === 'hero' && SPR[actor.cls] && (key || autoFx.length)) setPose(actor.id, SPR[actor.cls][key] ? key : 'heroic', 400 / speed);
    const auto = fxAutoKey(actor), wait = autoFx.length ? playAction(actor, auto, autoFx, false, autoSound(actor, auto)) : 0;
    if (key) fxLater(wait, function () { playAction(actor, key, skFx, !!chanTick, heard); });
    else if (skFx.length) playAction(actor, auto, skFx, false, procSound(actor, skFx) || autoSound(actor, auto));
    else if (proc) fxLater(wait, function () { soundLaunch(actor.id, proc, 0); soundLand(proc, false, [quiet]); });
  }

  /* Owner 2026-11-28: the «Сближение» is visible — the enemy token goes toward the heroes (a third of the way, at most 48 px) and stays there.
     Live battle (owner 2026-12-25): it walks for as long as the enemy really runs — share is the part of the way behind him after the next
     secs seconds, so a slowed enemy goes slower and a rooted one stands. The separate CSS translate property leaves transform to the lunges. */
  function approachStep(actor, share, secs, back) {
    const t = toks[actor.id]; if (!t || !t.el) return;
    const foes = st.heroes.filter(function (h) { return h.hp > 0 && toks[h.id]; }); if (!foes.length) return;
    const prev = t.el.dataset.approach ? t.el.dataset.approach.split(',').map(Number) : [0, 0];
    if (!t.walk && back) { const far = leaveRoom(actor, prev[0]); t.walk = { from: [far, 0], by: [prev[0] - far, prev[1]] }; } /* the hero runs from him (170): he is left behind by the same way */
    if (!t.walk) {
      const a = center(t); let bx = 0, by = 0;
      foes.forEach(function (h) { const c = center(toks[h.id]); bx += c.x; by += c.y; });
      const dx = (bx / foes.length - a.x) / 3, dy = (by / foes.length - a.y) / 3, len = Math.hypot(dx, dy) || 1, k = Math.min(1, 48 / len, dx ? walkRoom(actor, prev[0]) / Math.abs(dx) : 1);
      t.walk = { from: prev, by: [dx * k, dy * k] };
    }
    const to = [0, 1].map(function (i) { return t.walk.from[i] + t.walk.by[i] * share; }); t.el.dataset.approach = to.join(',');
    if (share >= 1) t.walk = null;
    const css = function (p) { return p[0].toFixed(1) + 'px ' + p[1].toFixed(1) + 'px'; };
    goes(t, reduced ? 0 : secs / speed * 1000); t.el.style.translate = css(to);
    if (!reduced && t.el.animate) t.el.animate([{ translate: css(prev) }, { translate: css(to) }], { duration: secs / speed * 1000 });
  }
  /* Широкий экран: враги стоят в один ряд — подходящий останавливается перед живым соседом, а не поверх него. */
  const FOE_GAP = 10; /* от удара фигура вздрагивает на 5 px в обе стороны: двое рядом не задевают друг друга */
  function walkRoom(actor, from) {
    if (PORTRAIT_MQ.matches || actor.side !== 'enemy') return Infinity;
    const el = toks[actor.id].el, x = el.offsetLeft + from, wide = toks[actor.id].tc.offsetWidth; let room = Infinity;
    st.enemies.forEach(function (o) {
      const t = toks[o.id]; if (o === actor || o.ghost || hpOf(o) <= 0 || !t || !t.tc) return;
      const at = t.el.offsetLeft + stepOf(t)[0]; /* где сосед стоит, а не куда идёт: он может вернуться на место */
      if (at < x) room = Math.min(room, Math.max(0, x - at - (wide + t.tc.offsetWidth) / 2 - FOE_GAP));
    });
    return room;
  }
  /* Широкий экран: в тесном ряду второй стоит на своём месте, и отстать ему неоткуда — он отходит за место вправо, до 48 px от того, где
     стоял, но не на соседа и не за край (владелец 2026-12-28: «кустует одного и он не отодвигается»). */
  function leaveRoom(actor, from) {
    if (PORTRAIT_MQ.matches || actor.side !== 'enemy') return 0;
    const t = toks[actor.id], x = t.el.offsetLeft, box = t.el.offsetParent; let room = box ? box.clientWidth - x - t.el.offsetWidth : 0;
    st.enemies.forEach(function (o) {
      const n = toks[o.id]; if (o === actor || o.ghost || hpOf(o) <= 0 || !n || !n.tc || n.el.offsetLeft <= x) return;
      room = Math.min(room, n.el.offsetLeft + Math.min(0, stepOf(n)[0]) - x - (t.tc.offsetWidth + n.tc.offsetWidth) / 2 - FOE_GAP);
    });
    return Math.max(0, Math.min(room, 48 + from));
  }
  function stepOf(t) { return t.el.dataset.approach ? t.el.dataset.approach.split(',').map(Number) : [0, 0]; }
  /* Сосед слева вернулся на место (страх, танк) или появился: кто подошёл поверх него, отступает ровно настолько, чтобы встать рядом. */
  function giveRoom() {
    if (PORTRAIT_MQ.matches) return;
    let edge = -Infinity;
    st.enemies.filter(function (e) { return !e.ghost && hpOf(e) > 0 && toks[e.id] && toks[e.id].tc; }).map(function (e) { return toks[e.id]; }).sort(function (a, b) { return a.el.offsetLeft - b.el.offsetLeft; }).forEach(function (t, i, row) {
      const next = row[i + 1], most = next ? Math.max(0, next.el.offsetLeft + Math.min(0, stepOf(next)[0]) - t.el.offsetLeft - (t.tc.offsetWidth + next.tc.offsetWidth) / 2 - FOE_GAP) : Infinity; /* отставший за своё место (leaveRoom) уступает появившемуся справа */
      const half = t.tc.offsetWidth / 2, home = t.el.offsetLeft, now = stepOf(t), least = Math.min(0, edge + half - home), css = function (p) { return p[0].toFixed(1) + 'px ' + p[1].toFixed(1) + 'px'; };
      const fit = function (p) { return p[0] < least ? [least, p[1] * least / p[0]] : p[0] > most ? [most, p[1]] : p; }, to = fit(now);
      if (t.walk) { const end = fit([t.walk.from[0] + t.walk.by[0], t.walk.from[1] + t.walk.by[1]]), from = fit(t.walk.from); t.walk = { from: from, by: [end[0] - from[0], end[1] - from[1]] }; }
      if (to !== now) {
        const ms = reduced ? 0 : Math.min(700, 600 / speed);
        t.el.dataset.approach = to.join(','); goes(t, ms); t.el.style.translate = css(to);
        if (ms && t.el.animate) t.el.animate([{ translate: css(now) }, { translate: css(to) }], { duration: ms, easing: 'ease-out' });
      }
      edge = home + to[0] + half + FOE_GAP;
    });
  }
  /* Step 3в: Blink and a feared enemy open the gap at once — the enemy tokens it left go back to their place. */
  function retreatStep(id) {
    const t = toks[id]; if (t) t.walk = null; if (!t || !t.el || !t.el.dataset.approach) return;
    const prev = t.el.dataset.approach.split(',').map(Number), css = function (p) { return Math.round(p[0]) + 'px ' + Math.round(p[1]) + 'px'; };
    delete t.el.dataset.approach; goes(t, reduced ? 0 : Math.min(700, 600 / speed)); giveRoom();
    if (reduced || !t.el.animate) { t.el.style.translate = ''; return; }
    t.el.animate([{ translate: css(prev) }, { translate: '0px 0px' }], { duration: Math.min(700, 600 / speed), easing: 'ease-out' }).onfinish = function () { t.el.style.translate = ''; };
  }
  /* Журнал боя — весь бой с секундами: в бою открывается кнопкой «Журнал» и идёт дальше сам (владелец 2026-12-25), после боя — в окне
     итогов (210). logAt — секунда показанного (часы боя, 170). */
  const LOG_LIVE = 100; /* строк на экране в бою: длинный список замедлял каждый кадр */
  let logAt = 0, logShown = 0;
  function addLine(text, cls) { lines.push({ text: text, cls: cls, at: logAt }); }
  function logTime(s) { return Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0'); }
  function logHtml(list, time) { return list.map(function (l) { return '<p class="' + l.cls + '">' + (time ? '<time>' + logTime(l.at) + '</time> ' : '') + esc(l.text) + '</p>'; }).join(''); }
  function renderLog() {
    const el = $('log'), fresh = lines.slice(Math.max(logShown, lines.length - LOG_LIVE)); if (!fresh.length) return;
    logShown = lines.length;
    const open = el.classList.contains('open'), low = open && el.scrollHeight - el.scrollTop - el.clientHeight < 24; /* отмотал вверх — журнал не дёргает вниз */
    el.insertAdjacentHTML('beforeend', logHtml(fresh)); for (let extra = el.childElementCount - LOG_LIVE; extra > 0; extra--) el.firstElementChild.remove();
    if (low) el.scrollTop = el.scrollHeight;
  }
  function logClear() { lines = []; logAt = logShown = 0; $('log').innerHTML = ''; logOpen(false); }
  function logOpen(on) { $('log').classList.toggle('open', on); $('logbtn').setAttribute('aria-expanded', String(on)); if (on) $('log').scrollTop = $('log').scrollHeight; }
