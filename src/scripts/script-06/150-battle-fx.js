  function float(id, text, cls) {
    const t = toks[id]; if (!t) return;
    const c = center(t.tc);
    const s = document.createElement('span');
    s.textContent = text; s.className = 'ffct ' + (cls || '');
    s.style.left = (c.x + (Math.random() * 30 - 15)) + 'px'; s.style.top = (c.y - 6) + 'px';
    $('fx').appendChild(s);
    setTimeout(function () { s.remove(); }, 1050);
  }
  function glow(id, col, ms) {
    const t = toks[id]; if (!t || reduced) return;
    const tc = t.tc;
    if (tc.classList.contains('spr')) {
      const pz = tc.dataset.pose || 'idle';
      tc.querySelectorAll(pz === 'idle' ? '.spi.idle, .spi.idle2' : '.spi.' + pz).forEach(function (im) { im.animate([{ filter: 'drop-shadow(0 0 3px ' + col + ') drop-shadow(0 0 10px ' + col + ')' }, { filter: 'drop-shadow(0 0 0 transparent)' }], { duration: ms }); });
    } else {
      tc.animate([{ boxShadow: '0 0 0 3px ' + col + ', 0 0 18px 4px ' + col }, { boxShadow: '0 5px 0 rgba(0,0,0,.35)' }], { duration: ms });
    }
  }
  /* SLICE1_SCHOOL_FX_BEGIN — шаг 3, сектор 4 (В34–В36): вспышка цвета школы на цели (простые CSS-вспышки, рисованные — потом).
     Школа — только для показа: движок знает лишь «физ./магия», поэтому школа берётся по умению (как в WoW Classic), автоатака — физическая.
     Цвета школ — как в журнале боя WoW. Тики ДоТ/ХоТ без вспышки (только мелкие числа). */
  const FX_SCHOOL_COLOR = { phys: '#fff4d6', holy: '#ffe680', fire: '#ff8000', nature: '#4dff4d', frost: '#80ffff', shadow: '#8080ff', arcane: '#ff80ff' };
  const FX_SCHOOL = (function () {
    const m = {}, put = function (school, ids) { ids.split(' ').forEach(function (id) { m[id] = school; }); };
    put('holy', 'flash hshock holylight consecrate pconsecrate layhands righteous crusader seal holyshield rf hoj judgement pjudgement hammer divinefavor smiteh holyfire renew prayer holynova lesserheal pws powerinf');
    put('nature', 'rejuv regrowth htouch tranq wrath entangle hurricane innervate motw thorns curepoison faeriefire hibernate abolishpoison barkskin natgrasp insectswarm natswift swiftmend moonkin regen serpent wyvern instantpoison deadlypoison cripplingpoison mindpoison woundpoison');
    put('arcane', 'moonfire starfire decurse arcexplosion counterspell arcpower pom missiles blink evocation arcint magearmor arcshot volley polymorph manashield amplifymagic dampenmagic removecurse slowfall detectmagic conjurewater conjurefood manaagate manajade manacitrine manaruby');
    put('fire', 'fireball scorch fireblast combustion flamestrike pyroblast blastwave fireward immotrap explotrap searing immolate conflag rainfire hellfire soulfire pfireball pfireshield');
    put('frost', 'frostbolt icebarrier cone blizzard frostnova iceblock coldsnap frostarmor icearmor frostward freezetrap frosttrap');
    put('shadow', 'mindflay swp mindblast vampembrace pscream shadowbolt agony deathcoil shadowburn corruption drainlife drainsoul siphon doom weakness elements cshadow howl fear lifetap darkpact amplify healthfunnel demonskin demonarmor feldom ptorment psuffering pconsume plash pseduction pspelllock ptainted');
    return m;
  })();
  const FX_ENEMY_SCHOOL = { bolt: 'nature', curse: 'shadow', molten: 'fire', heal: 'nature' }, FX_ENEMY_AI = { hexer: 'shadow', mystic: 'nature' };
  const fxSchool = new WeakMap();
  function schoolOf(actor, sk, es) {
    if (sk) return FX_SCHOOL[sk.skill] || 'phys';
    if (es && FX_ENEMY_SCHOOL[es.id]) return FX_ENEMY_SCHOOL[es.id];
    return actor && FX_ENEMY_AI[actor.ai] || 'phys';
  }
  function schoolFx(e) {
    const school = fxSchool.get(e), t = toks[e.tgt]; if (!school || !t || reduced) return;
    const c = center(t.tc), w = Math.max(28, t.tc.offsetWidth || 0), s = document.createElement('span');
    s.className = 'az-sfx az-sfx-' + school + (e.t === 'heal' ? ' az-sfx-heal' : '') + (e.crit ? ' az-sfx-crit' : '');
    s.style.cssText = 'left:' + c.x + 'px;top:' + c.y + 'px;width:' + w + 'px;height:' + w + 'px;--sc:' + FX_SCHOOL_COLOR[school];
    $('fx').prepend(s); /* под числами */
    setTimeout(function () { s.remove(); }, 620);
  }
  /* SLICE1_SCHOOL_FX_END */
  function hitFx(e) {
    if (!st) return;
    const tgt = B.byId(st, e.tgt); if (!tgt || !toks[e.tgt]) return;
    if (e.t === 'dmg') {
      const shown = e.immune ? 'Иммунитет' : e.blocked && !e.amt && !e.absorbed ? 'Блок' : e.miss ? 'Промах' : e.dodge ? 'Уклонение' : e.parry ? 'Парирование' : (e.amt ? ((tgt.side === 'hero' ? '−' : '') + Math.round(e.amt) + (e.absorbed ? ' (щит ' + Math.round(e.absorbed) + ')' : '')) : ('щит ' + Math.round(e.absorbed)));
      float(e.tgt, shown, (tgt.side === 'hero' && e.amt ? 'hurt' : '') + (e.crit ? ' crit' : '') + (e.dot ? ' tick' : '') + (tgt.side === 'enemy' && !e.auto && e.amt ? ' skill' : ''));
      if (!e.dot && e.amt) setPose(e.tgt, 'hit', 340);
      if (!e.dot && !e.miss && !e.dodge && !e.parry && (e.amt || e.absorbed)) schoolFx(e);
      if (!reduced && !e.dot && !e.dodge && !e.miss) toks[e.tgt].tc.animate([{ transform: 'translateX(0)', filter: 'brightness(1)' }, { transform: 'translateX(-5px)', filter: 'brightness(2) saturate(.3)' }, { transform: 'translateX(5px)' }, { transform: 'translateX(0)', filter: 'brightness(1)' }], { duration: 260 });
    } else if (e.t === 'heal' && e.amt > 0) {
      float(e.tgt, '+' + Math.round(e.amt), 'heal' + (e.crit ? ' crit' : '') + (e.hot ? ' tick' : ''));
      if (!e.hot) { glow(e.tgt, '#6dff7a', 500); schoolFx(e); }
    } else if ((e.t === 'buff' || e.t === 'debuff') && !reduced) {
      const col = e.t === 'buff' ? '#6aa6ff' : '#b46bff';
      glow(e.tgt, col, 550);
    }
  }
  function projectile(fromId, toId, icon, dur) {
    const a = center(toks[fromId].tc), b = center(toks[toId].tc);
    const p = document.createElement('span');
    p.className = 'proj'; if (String(icon).indexOf('<span class="az-skill-icon"') === 0) p.innerHTML = icon; else p.textContent = icon; p.style.left = a.x + 'px'; p.style.top = a.y + 'px';
    $('fx').appendChild(p);
    const dx = b.x - a.x, dy = b.y - a.y;
    p.animate([
      { transform: 'translate(-50%, -50%) scale(.7)' },
      { transform: 'translate(calc(-50% + ' + dx / 2 + 'px), calc(-50% + ' + (dy / 2 - 24) + 'px)) scale(1.15)' },
      { transform: 'translate(calc(-50% + ' + dx + 'px), calc(-50% + ' + dy + 'px)) scale(.9)' }
    ], { duration: dur, easing: 'ease-in' });
    setTimeout(function () { p.remove(); }, dur);
  }
  function ring(id, color) {
    if (!toks[id]) return;
    const c = center(toks[id].tc), r = document.createElement('span');
    r.className = 'ring'; r.style.left = c.x + 'px'; r.style.top = c.y + 'px'; r.style.borderColor = color;
    $('fx').appendChild(r);
    r.animate([{ transform: 'scale(.4)', opacity: 1 }, { transform: 'scale(2.6)', opacity: 0 }], { duration: 600, easing: 'ease-out' });
    setTimeout(function () { r.remove(); }, 600);
  }

  function animateStep(evs) {
    evs.forEach(function (e) { if (e.t === 'immune' && toks[e.tgt]) setTimeout(function () { float(e.tgt, 'Иммунитет', 'immune'); }, Math.min(500, 380 / speed)); }); /* владелец 2026-12-05: контроль на босса не лёг */
    evs.forEach(function (e) { if (e.t === 'locked' && toks[e.tgt]) setTimeout(function () { float(e.tgt, 'Прервано', 'immune'); }, Math.min(500, 380 / speed)); }); /* враг Classic: блок школы (script-05/165, владелец 2026-12-19 В6) */
    const actIdx = evs.findIndex(function (e) { return e.t === 'act'; });
    const pre = actIdx === -1 ? evs : evs.slice(0, actIdx);
    pre.forEach(function (e) { if (e.t === 'dmg' || e.t === 'heal') hitFx(e); });
    if (actIdx === -1) return;
    const after = evs.slice(actIdx + 1);
    const actor = B.byId(st, evs[actIdx].id);
    if (!actor || !toks[actor.id]) return;
    if (actor.ghost) { after.forEach(function (e) { if (e.t === 'dmg' || e.t === 'heal') hitFx(e); }); return; }
    const chanTick = after.find(function (e) { return e.chan && B.SKILLS[e.chan]; });
    const sk = after.find(function (e) { return e.t === 'skill'; }) || (chanTick ? { t: 'skill', skill: chanTick.chan } : null); /* тик канала в ходе героя по секундам (170) — с иконкой канала */
    const es = after.find(function (e) { return e.t === 'eskill'; });
    if (es && es.id === 'approach' && actor.side === 'enemy') approachStep(actor);
    after.filter(function (e) { return e.t === 'eskill' && e.id === 'retreat' && e.ids; }).forEach(function (e) { e.ids.forEach(retreatStep); });
    after.filter(function (e) { return e.t === 'regroup'; }).forEach(function (e) { retreatStep(e.id); }); /* враг вернулся к танку (владелец 2026-12-09) */
    const icon = sk ? wowIcon(B.SKILLS[sk.skill]) : (es && es.icon ? foeActIcon(es) : (actor.side === 'hero' ? '✦' : '✸'));
    const effects = after.filter(function (e) { return e.t === 'dmg' || (e.t === 'heal' && e.amt > 0) || e.t === 'buff' || e.t === 'debuff'; });
    effects.forEach(function (e) { if (e.t === 'dmg' || e.t === 'heal') fxSchool.set(e, e.auto ? 'phys' : schoolOf(actor, sk, es)); });
    const D = Math.min(760, 600 / speed * 0.72);
    if (sk && (sk.skill === 'taunt' || sk.skill === 'roar' || sk.skill === 'reckoning')) ring(actor.id, '#ffd75e');
    if (after.some(function (e) { return e.t === 'yell'; })) ring(actor.id, '#ff9a1f');
    const autoFx = effects.filter(function (e) { return e.auto; }), skFx = effects.filter(function (e) { return !e.auto; });
    const autoEv = after.find(function (e) { return e.t === 'auto'; });
    if (reduced) { effects.forEach(hitFx); return; }
    const targets = [];
    effects.forEach(function (e) { if (e.tgt !== actor.id && targets.indexOf(e.tgt) === -1 && toks[e.tgt]) targets.push(e.tgt); });
    const dmgTargets = targets.filter(function (id) { return effects.some(function (e) { return e.t === 'dmg' && e.tgt === id; }); });
    const hitAt = D * 0.45;
    if (actor.side === 'hero' && SPR[actor.cls]) {
      const sp = SPR[actor.cls];
      const pose = (sk && sp[sk.skill]) ? sk.skill : (dmgTargets.length ? 'heroic' : null);
      if (pose) setPose(actor.id, pose, D * 0.9);
    }
    const backEv = after.find(function (e) { return e.back && toks[e.back]; });
    if (backEv) effects.filter(function (e) { return e.t === 'dmg' && e.tgt === backEv.back && !e.auto && (e.amt || e.absorbed); }).slice(0, 1).forEach(function (e) { setTimeout(function () { if (st) backSlash(e.tgt, e.crit); }, hitAt * 0.8); }); /* удар со спины (155) */
    if ((isMelee(actor) || (autoEv && B.casterStaff && B.casterStaff(actor))) && dmgTargets.length) {
      const a = center(toks[actor.id].tc);
      let bx = 0, by = 0;
      dmgTargets.forEach(function (id) { const c = center(toks[id].tc); bx += c.x; by += c.y; });
      bx /= dmgTargets.length; by /= dmgTargets.length;
      const dx = (bx - a.x) * 0.62, dy = toks[actor.id].tc.classList.contains('spr') ? 0 : (by - a.y) * 0.62;
      toks[actor.id].el.animate([
        { transform: 'translate(-50%, -100%)' },
        { transform: 'translate(calc(-50% + ' + dx + 'px), calc(-100% + ' + dy + 'px))', offset: 0.45 },
        { transform: 'translate(-50%, -100%)' }
      ], { duration: D, easing: 'ease-in-out' });
      if (dmgTargets.length > 1) setTimeout(function () { ring(actor.id, '#ffffff'); }, hitAt * 0.8);
    } else {
      if (autoFx.length && autoEv) autoFx.forEach(function (e) { if (toks[e.tgt]) projectile(actor.id, e.tgt, autoEventIcon(autoEv,st), hitAt * 0.55); });
      skFx.map(function (e) { return e.tgt; }).filter(function (id, i, a) { return a.indexOf(id) === i && id !== actor.id && toks[id]; }).forEach(function (id) { setTimeout(function () { if (st) projectile(actor.id, id, icon, hitAt); }, autoFx.length ? hitAt * 0.6 : 0); });
    }
    if (effects.some(function (e) { return e.tgt === actor.id; })) toks[actor.id].tc.animate([{ boxShadow: '0 0 0 3px #6dff7a, 0 0 16px 3px #6dff7a' }, { boxShadow: '0 5px 0 rgba(0,0,0,.35)' }], { duration: 500, delay: hitAt * 0.6 });
    if (autoFx.length) { setTimeout(function () { if (st) autoFx.forEach(hitFx); }, hitAt * 0.55); setTimeout(function () { if (st) skFx.forEach(hitFx); }, hitAt * 1.6); }
    else setTimeout(function () { if (st) effects.forEach(hitFx); }, hitAt);
  }

  /* Owner 2026-11-28: the PLAY-19 «Сближение» turn is visible — the enemy token steps toward the heroes (a third of the way, at most
     48 px) and stays there; it uses the separate CSS translate property, so later attack lunges (transform) still play. */
  function approachStep(actor) {
    const t = toks[actor.id]; if (!t || !t.el) return;
    const foes = st.heroes.filter(function (h) { return h.hp > 0 && toks[h.id]; }); if (!foes.length) return;
    const a = center(t.tc); let bx = 0, by = 0;
    foes.forEach(function (h) { const c = center(toks[h.id].tc); bx += c.x; by += c.y; });
    let dx = (bx / foes.length - a.x) / 3, dy = (by / foes.length - a.y) / 3; const len = Math.hypot(dx, dy) || 1;
    if (len > 48) { dx *= 48 / len; dy *= 48 / len; }
    const prev = t.el.dataset.approach ? t.el.dataset.approach.split(',').map(Number) : [0, 0];
    const to = [prev[0] + dx, prev[1] + dy]; t.el.dataset.approach = to.join(',');
    const css = function (p) { return Math.round(p[0]) + 'px ' + Math.round(p[1]) + 'px'; };
    if (reduced || !t.el.animate) { t.el.style.translate = css(to); return; }
    t.el.animate([{ translate: css(prev) }, { translate: css(to) }], { duration: Math.min(700, 600 / speed), easing: 'ease-out' }).onfinish = function () { t.el.style.translate = css(to); };
  }
  /* Step 3в: a ranged hero's retreat («Отход», Blink) opens the gap again — the enemy tokens it left go back to their place. */
  function retreatStep(id) {
    const t = toks[id]; if (!t || !t.el || !t.el.dataset.approach) return;
    const prev = t.el.dataset.approach.split(',').map(Number), css = function (p) { return Math.round(p[0]) + 'px ' + Math.round(p[1]) + 'px'; };
    delete t.el.dataset.approach;
    if (reduced || !t.el.animate) { t.el.style.translate = ''; return; }
    t.el.animate([{ translate: css(prev) }, { translate: '0px 0px' }], { duration: Math.min(700, 600 / speed), easing: 'ease-out' }).onfinish = function () { t.el.style.translate = ''; };
  }
  function addLine(text, cls) { lines.push({ text: text, cls: cls }); if (lines.length > 14) lines.shift(); }
  function renderLog() { $('log').innerHTML = lines.map(function (l) { return '<p class="' + l.cls + '">' + esc(l.text) + '</p>'; }).join(''); }

