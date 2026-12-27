
  /* SLICE1_SKILL_BAR_BEGIN: шаг 3, сектор 3 (D6, В30–В33). Панель боя героя: 6 умений ротации + 2 плавающие ячейки, без автоатаки и пассивок.
     Плавающие ячейки (владелец 2026-12-05: «вместо 1 надо 2») показывают последние умения не из шестёрки в момент применения и держат их,
     затухая, пока их не вытеснит следующее; так видно, что ещё герой применяет из книги.
     Ротация показывает не меньше четырёх мест (владелец 2026-12-27: «4 или больше для ротации и 2 для показа ситуационных»): нет умения — место пустое.
     Основные — самые частые умения этого героя в этом спеке за последние бои (до 10, только настоящие бои, не полигон); у нового героя и
     после смены набора умений (спек, таланты, новое умение) — по симуляции сборки на полигоне. Пересчёт только после боя; новое умение
     вытесняет самое редкое из шести, только если применялось чаще на 20%, и встаёт на его место — остальные не двигаются.
     «Следующее» — золотая рамка: ход считается целиком до показа (B.step), поэтому подсвечивается то, что герой точно применит. */
  const BAR_SIZE = 6, BAR_SHOW = 4, BAR_FLOAT = 2, BAR_HIST = 10, BAR_SWAP = 1.2;
  let barMap = {}, barUse = {}, barSit = {};
  function barSkills(u) { return (u.skills || []).filter(function (id) { return B.SKILLS[id] && !(B.skillBook.entry(u.cls, id) || {}).passive && (u.cls !== 'druid' || !u.spec || B.druidClassic.specUses(u.spec, id, u.level)); }); } /* друид: на панели — умения своего облика, остальные — в книге */
  function barStore() { if (!S.hero) return null; if (!S.hero.skillBars || typeof S.hero.skillBars !== 'object' || Array.isArray(S.hero.skillBars)) S.hero.skillBars = {}; return S.hero.skillBars; }
  function barRank(ids, counts) { return ids.map(function (id, i) { return { id: id, n: counts[id] || 0, i: i }; }).sort(function (a, b) { return b.n - a.n || a.i - b.i; }).map(function (x) { return x.id; }); }
  function* barSimSteps(arg) { /* по шагу боя: просчёт целиком — больше секунды на телефоне */
    const counts = {}, role = B.specOf(arg.cls, arg.spec).role;
    const modes = role === 'tank' ? [{ mode: 'tank', count: 1 }] : role === 'heal' ? [{ mode: 'heal', count: 1 }] : [{ mode: 'dps', count: 1 }, { mode: 'dps', count: 3 }];
    for (let n = 0; n < modes.length; n++) {
      const m = modes[n]; let sim; try { sim = B.createBattle({ party: [Object.assign(JSON.parse(JSON.stringify(arg)), { main: true })], main: arg.cls, encounter: 'test', level: arg.level, seed: 4211 + n * 97, test: Object.assign({ level: arg.level, limit: 40, pattern: 'steady' }, m) }); } catch (e) { continue; }
      const me = sim.heroes[0]; let g = 0;
      while (!sim.over && g++ < 9000) { B.step(sim).forEach(function (e) { if (e.t === 'skill' && e.src === me.id) counts[e.skill] = (counts[e.skill] || 0) + 1; }); yield; }
    }
    return counts;
  }
  /* Просчёт заранее, пока открыто окно подземелья (220) и пока герой идёт к бою (280): по нескольку мс между кадрами. Зерно у просчёта своё, поэтому ответ тот же;
     не успел или сборка изменилась — бой досчитает сам. В сохранение заранее ничего не пишется. */
  let barJobs = {}, barWalk = 0;
  function barJob(arg) { const key = JSON.stringify(arg); return barJobs[key] || (barJobs[key] = { steps: barSimSteps(arg), counts: null }); }
  function barJobStep(job) { if (job.counts) return true; const r = job.steps.next(); if (r.done) job.counts = r.value; return r.done; }
  function barSim(arg) { const job = barJob(arg); while (!barJobStep(job)); return job.counts; }
  function barProbe(arg) { try { return B.createBattle({ party: [JSON.parse(JSON.stringify(arg))], main: arg.cls, encounter: 'test', level: arg.level, seed: 1 }).heroes[0]; } catch (e) { return null; } }
  function barAhead() {
    if (!S.hero) return;
    const keys = battleParty(), args = partyArg(), turn = ++barWalk; let i = 0, job = null;
    const slice = function () {
      if (turn !== barWalk || !S.hero) return;
      const until = performance.now() + 6;
      do {
        if (job) { if (barJobStep(job)) job = null; continue; }
        if (i >= keys.length) return;
        const u = barProbe(args[i]), own = u && (barStore()[keys[i]] || {})[u.spec || 'none'];
        if (u && !barFits(own, barSkills(u))) job = barJob(args[i]);
        i++;
      } while (performance.now() < until);
      setTimeout(slice, 10);
    };
    setTimeout(slice, 250); /* окно уже открылось */
  }
  function barSig(ids) { return ids.slice().sort().join(','); }
  function barFits(rec, ids) { return !!rec && rec.sig === barSig(ids) && Array.isArray(rec.bar); }
  function barEnsure(k, spec, u, arg) {
    const store = barStore(); if (!store) return null;
    const ids = barSkills(u);
    const mine = store[k] && typeof store[k] === 'object' ? store[k] : (store[k] = {});
    let rec = mine[spec];
    if (!barFits(rec, ids)) {
      rec = { sig: barSig(ids), bar: barRank(ids, barSim(arg)).slice(0, BAR_SIZE), hist: [] };
      mine[spec] = rec; save();
    }
    return rec;
  }
  function barUpdate(rec, ids, counts) {
    rec.hist.push(counts); while (rec.hist.length > BAR_HIST) rec.hist.shift();
    const tot = {}; rec.hist.forEach(function (h) { Object.keys(h).forEach(function (id) { tot[id] = (tot[id] || 0) + h[id]; }); });
    rec.bar = rec.bar.filter(function (id) { return ids.indexOf(id) !== -1; });
    barRank(ids, tot).forEach(function (id) { if (rec.bar.length < BAR_SIZE && rec.bar.indexOf(id) === -1) rec.bar.push(id); });
    barRank(ids, tot).filter(function (id) { return rec.bar.indexOf(id) === -1; }).forEach(function (id) {
      let w = -1; rec.bar.forEach(function (b, i) { if (w === -1 || (tot[b] || 0) < (tot[rec.bar[w]] || 0)) w = i; });
      if (w !== -1 && (tot[id] || 0) > 0 && (tot[id] || 0) > BAR_SWAP * (tot[rec.bar[w]] || 0)) rec.bar[w] = id;
    });
  }
  let barPre = null;
  function barPrepare() { /* до создания настоящего боя: симуляция сборки не должна касаться его состояния */
    barPre = null; barWalk++; if (!S.hero) return;
    const keys = battleParty(), args = partyArg();
    barPre = keys.map(function (k, i) {
      const probe = barProbe(args[i]); if (!probe) return null;
      const spec = probe.spec || 'none'; /* до специализации — учебный набор */
      const ready = k === 'me' || barFits((barStore()[k] || {})[spec], barSkills(probe)); /* на экране панель только своего героя: спутники не задерживают начало боя */
      return { k: k, spec: spec, probe: probe, arg: args[i], rec: ready ? barEnsure(k, spec, probe, args[i]) : null };
    });
    const later = {}; barPre.forEach(function (m) { if (m && !m.rec) { const key = JSON.stringify(m.arg); if (barJobs[key]) later[key] = barJobs[key]; } }); barJobs = later;
  }
  function barLate(m) { if (!m.rec) m.rec = barEnsure(m.k, m.spec, m.probe, m.arg); return m.rec; }
  /* Панели спутников нового состава — уже в бою, по 4 мс между кадрами: у просчёта свой бой и своё зерно, идущего он не касается. Не успел до конца боя — досчитает barFinish. */
  function barCompanions() {
    const wait = Object.keys(barMap).map(function (id) { return barMap[id]; }).filter(function (m) { return !m.rec; }), mine = st; if (!wait.length) return;
    const slice = function () {
      if (st !== mine) return;
      const until = performance.now() + 4;
      do { if (wait[0].rec || barJobStep(barJob(wait[0].arg))) barLate(wait.shift()); } while (wait.length && performance.now() < until);
      if (wait.length) setTimeout(slice, 24); else barJobs = {};
    };
    setTimeout(slice, 900); /* бой уже на экране */
  }
  function barBegin() {
    barMap = {}; barUse = {}; barSit = {};
    if (!S.hero || !st || !barPre) return;
    st.heroes.forEach(function (u, i) {
      const pre = barPre[i]; if (u.dummy || u.pet || !pre) return;
      barMap[u.id] = pre;
    });
    barCompanions();
  }
  function barCount(evs) {
    evs.forEach(function (e) {
      if (e.t !== 'skill' || !barMap[e.src]) return;
      const c = barUse[e.src] || (barUse[e.src] = {}); c[e.skill] = (c[e.skill] || 0) + 1;
      if (barMap[e.src].rec && barMap[e.src].rec.bar.indexOf(e.skill) === -1) barSit[e.src] = [{ id: e.skill, at: st.actions }].concat((barSit[e.src] || []).filter(function (x) { return x.id !== e.skill; })).slice(0, BAR_FLOAT);
    });
  }
  function barFinish() {
    if (!S.hero || !st || st.test) return;
    let changed = false;
    st.heroes.forEach(function (u) { const m = barMap[u.id]; if (!m) return; barUpdate(barLate(m), barSkills(u), barUse[u.id] || {}); changed = true; });
    if (changed) save();
  }
  function barIds(u) {
    const m = barMap[u.id]; if (!m || !m.rec) return u.skills;
    const out = m.rec.bar.filter(function (id) { return u.skills.indexOf(id) !== -1; });
    return out.concat((barSit[u.id] || []).map(function (x) { return x.id; }).filter(function (id) { return out.indexOf(id) === -1; }));
  }
  function barFade(u, el) {
    (barSit[u.id] || []).forEach(function (x) { const c = el.querySelector('.abrow .ab[data-sk="' + x.id + '"]'); if (c) { c.classList.add('sit'); c.style.setProperty('--sit-age', String(Math.min(1, Math.max(0, (st.actions - x.at) / (12 * B.ROUND_SEC / B.TURN_SEC))))); } });
  }
  function barDecorate(u, el) {
    const m = barMap[u.id]; if (!m) return;
    const row = el.querySelector('.abrow'); if (!row) return;
    const fl = barSit[u.id] || [];
    barFade(u, el);
    for (let i = fl.length; i < BAR_FLOAT; i++) row.insertAdjacentHTML('beforeend', '<div class="ab sit empty" aria-hidden="true"></div>');
    const first = row.querySelector('.ab.sit'), own = row.querySelectorAll('.ab:not(.sit)').length; if (!first) return;
    first.classList.add('sit1'); first.insertAdjacentHTML('beforebegin', '<div class="ab free" aria-hidden="true"></div>'.repeat(Math.max(0, BAR_SHOW - own)));
  }
  const PROC_INFO = { sweeping: ['skill:sweeping', 'Размашистые удары'], deepwounds: ['passive:warrior:arms:0', 'Глубокие раны'] };
  function barProcs(evs) {
    evs.forEach(function (e) {
      if (e.t !== 'proc' || !PROC_INFO[e.proc]) return;
      const p = PROC_INFO[e.proc], t = toks[e.src], u = B.byId(st, e.src); if (!t) return;
      if (u) addLine(u.name + ': сработало «' + p[1] + '»', 'info');
      if (!isMine(e.src)) return;
      const c = center(t), s = document.createElement('span');
      s.className = 'ffct az-proc'; s.innerHTML = wowIcon({ azIconKey: p[0], name: p[1] });
      s.style.left = c.x + 'px'; s.style.top = (c.y - 30) + 'px'; $('fx').appendChild(s);
      setTimeout(function () { s.remove(); }, 1100);
    });
  }
  /* SLICE1_SKILL_BAR_END */
  function cleanSkillBars(v) { /* сохранение: { ключ героя: { спек: { sig, bar: [≤6 умений], hist: [≤10 × {умение: число}] } } } */
    const out = {}; if (!v || typeof v !== 'object' || Array.isArray(v)) return out;
    Object.keys(v).slice(0, 200).forEach(function (k) {
      const per = v[k]; if (!per || typeof per !== 'object' || Array.isArray(per)) return;
      Object.keys(per).forEach(function (spec) {
        const r = per[spec]; if (!r || typeof r.sig !== 'string' || !Array.isArray(r.bar) || !Array.isArray(r.hist)) return;
        const bar = r.bar.filter(function (id, i, a) { return typeof id === 'string' && B.SKILLS[id] && a.indexOf(id) === i; }).slice(0, 6);
        const hist = r.hist.slice(-10).filter(function (h) { return h && typeof h === 'object' && !Array.isArray(h); }).map(function (h) { const o = {}; Object.keys(h).forEach(function (id) { const n = h[id]; if (B.SKILLS[id] && Number.isInteger(n) && n > 0 && n < 100000) o[id] = n; }); return o; });
        (out[k] || (out[k] = {}))[spec] = { sig: r.sig.slice(0, 2000), bar: bar, hist: hist };
      });
    });
    return out;
  }
  let barSoon = null; /* умение, которое герой сейчас применит, — золотая рамка (telegraphOn, 170) */
  function renderSkillBar() {
    if (st.over && playing) return; /* расчёт кончился раньше показа: панель гаснет с последним ударом */
    const u = meHero(), el = $('skillbar'); /* живой бой: панель всегда главного героя */
    if (st.over || !u || u.dummy) { el.innerHTML = ''; el.barKey = null; return; }
    barUid = u.id;
    let pr = '';
    let h = '<div class="wico" title="' + esc(u.name) + '" style="--tc: var(--c-' + u.cls + ')"><span aria-hidden="true">' + unitBadge(u) + '</span>' + (u.maxCp ? '<i>' + '●'.repeat(u.cp) + '○'.repeat(u.maxCp - u.cp) + '</i>' : '') + '</div>';
    const A = presentationAuto(u);
    if (!barMap[u.id]) h += '<div class="ab auto" data-sk="auto" title="' + esc(A.name) + '"><span aria-hidden="true">' + wowIcon(A) + '</span></div>';
    h += barIds(u).map(function (s) {
      const d = B.SKILLS[s], left = Math.ceil((u.cd[s] || 0) * B.TURN_SEC - 1e-6), nomana = d.mana && u.maxMana && u.mana < d.mana, norage = d.rage !== undefined && !B.canPayRage(u, s), noenergy = d.energy !== undefined && !B.canPayEnergy(u, s);
      /* владелец 2026-12-05: как панель WoW Classic — умение, которое сейчас нельзя применить (Рывок после начала боя, Реванш и Превосходство без условия), затемнено; не хватает ресурса — значок синеет */
      const chg = u.charging && u.charging[s], charged = !chg && !left && B.paladinClassic && B.paladinClassic.FIGHT_CHARGE[s]; if (chg || charged) fightChargeStyle(); /* владелец 2026-12-06: заряд боями */
      const unusable = (s === 'charge' && u.charged) || (s === 'revenge' && !(u.revengeReady > 0)) || (s === 'overpower' && !(u.overpowerReady > 0)), nores = !unusable && (nomana || norage || noenergy);
      return '<div class="ab' + (nomana ? ' nomana' : '') + (norage ? ' norage' : '') + (noenergy ? ' noenergy' : '') + (s === 'revenge' && !(u.revengeReady > 0) ? ' noproc' : '') + (chg ? ' charging' : '') + (charged ? ' charged' : '') + (unusable ? ' unusable' : '') + (nores ? ' nores' : '') + '" data-sk="' + s + '" title="' + esc(d.name + (chg ? ': заряжается, ' + chg.have + ' из ' + chg.need + ' боёв' : charged ? ': заряжено' : '') + (s === 'charge' && u.charged ? ': только в начале боя' : '') + (s === 'overpower' && !(u.overpowerReady > 0) ? ': после уклонения цели' : '') + (s === 'revenge' ? (u.revengeReady > 0 ? ': готов, осталось ' + Math.ceil(u.revengeReady * B.TURN_SEC) + ' с' : ': нужен блок, уклонение или парирование') : '') + (norage ? ': недостаточно ярости' : '') + (noenergy ? ': недостаточно энергии' : '') + (nomana ? ': недостаточно маны' : '') + (d.rage !== undefined ? ', ярость ' + integratedRageText(u,s) : '') + (d.energy !== undefined ? ', энергия ' + d.energy : '')) + '"><span aria-hidden="true">' + wowIcon(d) + '</span>' + (unusable || nores ? '<span class="az-tint" aria-hidden="true"></span>' : '') + '<span class="sw" style="--p: ' + (chg ? (1 - chg.have / chg.need) * 100 : left ? Math.min(100, left / ((d.cd || 1) * B.ROUND_SEC) * 100) : 0) + '%"></span><span class="cdn">' + (chg ? chg.have + '/' + chg.need : left || '') + '</span></div>';
    }).join('');
    const pss = integratedUnitPassives(u).concat(u.racePassive ? [u.racePassive] : []);
    if (barMap[u.id]) pr = ''; else if (!pss.length && !u.racial) pr = '<div class="pasrow" aria-hidden="true" style="visibility:hidden"><div class="pasbox"><div class="ab pass"><span>•</span></div></div></div>'; else pr = '<div class="pasrow"><div class="pasbox">' + pss.map(function (ps, i) { return '<div class="ab pass" data-sk="passive:' + i + '" title="' + esc(ps.name) + '"><span aria-hidden="true">' + wowIcon(ps) + '</span></div>'; }).join('') + (u.racial ? '<div class="ab pass racial' + ((u.cd[u.racial] || 0) ? ' oncd' : '') + '" data-sk="racial" title="' + esc(B.SKILLS[u.racial].name) + '"><span aria-hidden="true">' + wowIcon(B.SKILLS[u.racial]) + '</span></div>' : '') + '</div></div>';
    /* Панель зовут несколько раз в секунду, и чаще всего в ней ничего не изменилось: тогда меняется только затухание плавающих ячеек и гаснет вспышка применённого. */
    const key = [pr, h, barSoon, (barSit[u.id] || []).map(function (x) { return x.id; }), !!st.questPull].join('\n');
    if (el.barKey === key && el.querySelector('.abrow')) { el.querySelectorAll('.used').forEach(function (c) { c.classList.remove('used'); }); barFade(u, el); renderPull(); return; }
    el.barKey = key;
    const next = document.createElement('div'); next.innerHTML = pr + '<div class="abrow">' + h + '</div>';
    barDecorate(u, next); const rw = next.querySelector('.abrow'); if (st.questPull) { rw.classList.add('has-pull'); rw.insertAdjacentHTML('beforeend', '<div class="ab pullc" id="pull" role="button" tabindex="0"><span aria-hidden="true">' + wowIcon({ azIconKey: 'skill:roar', name: 'Пулл' }) + '</span><b class="pull-lb">Пулл</b><span class="az-tint"></span></div>'); }
    const soon = barSoon && rw.querySelector('.ab[data-sk="' + barSoon + '"]'); if (soon) soon.classList.add('pre');
    MOTION.patch(el, next); renderPull(); /* несколько раз в секунду: меняется только то, что изменилось, картинки и «Пулл» под пальцем остаются */
    const pe = el.querySelector('.pasrow');
    if (el.parentElement) { const pv = (PORTRAIT_MQ.matches && pe ? pe.offsetHeight + 6 : 0) + 'px'; if (el.parentElement.style.getPropertyValue('--pad') !== pv) { el.parentElement.style.setProperty('--pad', pv); relayout(); } }
  }

