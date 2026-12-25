
  /* SLICE1_SKILL_BAR_BEGIN: шаг 3, сектор 3 (D6, В30–В33). Панель боя героя: 6 умений ротации + 2 плавающие ячейки, без автоатаки и пассивок.
     Плавающие ячейки (владелец 2026-12-05: «вместо 1 надо 2») показывают последние умения не из шестёрки в момент применения и держат их,
     затухая, пока их не вытеснит следующее; так видно, что ещё герой применяет из книги.
     Основные — самые частые умения этого героя в этом спеке за последние бои (до 10, только настоящие бои, не полигон); у нового героя и
     после смены набора умений (спек, таланты, новое умение) — по симуляции сборки на полигоне. Пересчёт только после боя; новое умение
     вытесняет самое редкое из шести, только если применялось чаще на 20%, и встаёт на его место — остальные не двигаются.
     «Следующее» — золотая рамка: ход считается целиком до показа (B.step), поэтому подсвечивается то, что герой точно применит. */
  const BAR_SIZE = 6, BAR_FLOAT = 2, BAR_HIST = 10, BAR_SWAP = 1.2;
  let barMap = {}, barUse = {}, barSit = {};
  function barSkills(u) { return (u.skills || []).filter(function (id) { return B.SKILLS[id] && !(B.skillBook.entry(u.cls, id) || {}).passive && (u.cls !== 'druid' || !u.spec || B.druidClassic.specUses(u.spec, id, u.level)); }); } /* друид: на панели — умения своего облика, остальные — в книге */
  function barStore() { if (!S.hero) return null; if (!S.hero.skillBars || typeof S.hero.skillBars !== 'object' || Array.isArray(S.hero.skillBars)) S.hero.skillBars = {}; return S.hero.skillBars; }
  function barRank(ids, counts) { return ids.map(function (id, i) { return { id: id, n: counts[id] || 0, i: i }; }).sort(function (a, b) { return b.n - a.n || a.i - b.i; }).map(function (x) { return x.id; }); }
  function barSim(arg) {
    const counts = {}, role = B.specOf(arg.cls, arg.spec).role;
    const modes = role === 'tank' ? [{ mode: 'tank', count: 1 }] : role === 'heal' ? [{ mode: 'heal', count: 1 }] : [{ mode: 'dps', count: 1 }, { mode: 'dps', count: 3 }];
    modes.forEach(function (m, n) {
      let sim; try { sim = B.createBattle({ party: [Object.assign(JSON.parse(JSON.stringify(arg)), { main: true })], main: arg.cls, encounter: 'test', level: arg.level, seed: 4211 + n * 97, test: Object.assign({ level: arg.level, limit: 40, pattern: 'steady' }, m) }); } catch (e) { return; }
      const me = sim.heroes[0]; let g = 0;
      while (!sim.over && g++ < 3000) B.step(sim).forEach(function (e) { if (e.t === 'skill' && e.src === me.id) counts[e.skill] = (counts[e.skill] || 0) + 1; });
    });
    return counts;
  }
  function barEnsure(k, spec, u, arg) {
    const store = barStore(); if (!store) return null;
    const ids = barSkills(u), sig = ids.slice().sort().join(',');
    const mine = store[k] && typeof store[k] === 'object' ? store[k] : (store[k] = {});
    let rec = mine[spec];
    if (!rec || rec.sig !== sig || !Array.isArray(rec.bar)) {
      rec = { sig: sig, bar: barRank(ids, barSim(arg)).slice(0, BAR_SIZE), hist: [] };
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
    barPre = null; if (!S.hero) return;
    const keys = battleParty(), args = partyArg();
    barPre = keys.map(function (k, i) {
      let probe; try { probe = B.createBattle({ party: [JSON.parse(JSON.stringify(args[i]))], main: args[i].cls, encounter: 'test', level: args[i].level, seed: 1 }).heroes[0]; } catch (e) { return null; }
      const spec = probe.spec || 'none'; /* до специализации — учебный набор */
      return { k: k, spec: spec, rec: barEnsure(k, spec, probe, args[i]) };
    });
  }
  function barBegin() {
    barMap = {}; barUse = {}; barSit = {};
    if (!S.hero || !st || !barPre) return;
    st.heroes.forEach(function (u, i) {
      const pre = barPre[i]; if (u.dummy || u.pet || !pre || !pre.rec) return;
      barMap[u.id] = pre;
    });
  }
  function barCount(evs) {
    evs.forEach(function (e) {
      if (e.t !== 'skill' || !barMap[e.src]) return;
      const c = barUse[e.src] || (barUse[e.src] = {}); c[e.skill] = (c[e.skill] || 0) + 1;
      if (barMap[e.src].rec.bar.indexOf(e.skill) === -1) barSit[e.src] = [{ id: e.skill, at: st.actions }].concat((barSit[e.src] || []).filter(function (x) { return x.id !== e.skill; })).slice(0, BAR_FLOAT);
    });
  }
  function barFinish() {
    if (!S.hero || !st || st.test) return;
    let changed = false;
    st.heroes.forEach(function (u) { const m = barMap[u.id]; if (!m) return; barUpdate(m.rec, barSkills(u), barUse[u.id] || {}); changed = true; });
    if (changed) save();
  }
  function barIds(u) {
    const m = barMap[u.id]; if (!m) return u.skills;
    const out = m.rec.bar.filter(function (id) { return u.skills.indexOf(id) !== -1; });
    return out.concat((barSit[u.id] || []).map(function (x) { return x.id; }).filter(function (id) { return out.indexOf(id) === -1; }));
  }
  function barDecorate(u, el) {
    const m = barMap[u.id]; if (!m) return;
    const row = el.querySelector('.abrow'); if (!row) return;
    const fl = barSit[u.id] || [];
    fl.forEach(function (x) { const c = row.querySelector('.ab[data-sk="' + x.id + '"]'); if (c) { c.classList.add('sit'); c.style.setProperty('--sit-age', String(Math.min(1, Math.max(0, (st.actions - x.at) / 12)))); } });
    for (let i = fl.length; i < BAR_FLOAT; i++) row.insertAdjacentHTML('beforeend', '<div class="ab sit empty" aria-hidden="true"></div>');
    const first = row.querySelector('.ab.sit'); if (first) first.classList.add('sit1');
  }
  const PROC_INFO = { sweeping: ['skill:sweeping', 'Размашистые удары'], deepwounds: ['passive:warrior:arms:0', 'Глубокие раны'] };
  function barProcs(evs) {
    evs.forEach(function (e) {
      if (e.t !== 'proc' || !PROC_INFO[e.proc]) return;
      const p = PROC_INFO[e.proc], t = toks[e.src], u = B.byId(st, e.src); if (!t) return;
      const c = center(t.tc), s = document.createElement('span');
      s.className = 'ffct az-proc'; s.innerHTML = wowIcon({ azIconKey: p[0], name: p[1] });
      s.style.left = c.x + 'px'; s.style.top = (c.y - 30) + 'px'; $('fx').appendChild(s);
      setTimeout(function () { s.remove(); }, 1100);
      if (u) addLine(u.name + ': сработало «' + p[1] + '»', 'info');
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
  function renderSkillBar() {
    const cur = st.heroes.find(function (h) { return h.isMain && !h.dummy; }) || st.heroes[0]; /* живой бой: панель всегда главного героя */
    const el = $('skillbar');
    if (st.over) { el.innerHTML = ''; return; }
    /* Ход врага (или бой ещё не начался): панель остаётся та, что была, и гаснет. Пустая — до первого хода героя (враги ходят первыми) —
       рисуется панель главного героя, погашенная: его умения и «Пулл» видны с начала боя (разбор 2026-12-14, Б2; владелец 2026-12-05:
       «кнопка пула должна работать всегда»). */
    const idle = !cur || cur.side === 'enemy' || cur.dummy;
    if (idle && el.querySelector('.abrow')) { el.classList.add('idle'); return; }
    const u = idle ? st.heroes.find(function (h) { return h.isMain && !h.dummy; }) || st.heroes.find(function (h) { return !h.dummy && !h.pet; }) : cur;
    if (!u) { el.innerHTML = ''; return; }
    el.classList.toggle('idle', idle);
    barUid = u.id;
    let pr = '';
    let h = '<div class="wico" title="' + esc(u.name) + '" style="--tc: var(--c-' + (u.pet ? u.ownerCls : u.cls) + ')"><span aria-hidden="true">' + unitBadge(u) + '</span>' + (u.maxCp ? '<i>' + '●'.repeat(u.cp) + '○'.repeat(u.maxCp - u.cp) + '</i>' : '') + '</div>';
    if (u.side === 'hero') {
      const A = presentationAuto(u);
      if (!barMap[u.id]) h += '<div class="ab auto" data-sk="auto" title="' + esc(A.name) + '"><span aria-hidden="true">' + wowIcon(A) + '</span></div>';
      h += barIds(u).map(function (s) {
        const d = B.SKILLS[s], left = cdHide && cdHide.id === u.id && cdHide.sk === s ? 0 : Math.ceil((u.cd[s] || 0) * B.TURN_SEC - 1e-6), nomana = !(cdHide && cdHide.id === u.id && cdHide.sk === s) && d.mana && u.maxMana && u.mana < d.mana, norage = !(cdHide && cdHide.id === u.id && cdHide.sk === s) && d.rage !== undefined && !B.canPayRage(u, s), noenergy = !(cdHide && cdHide.id === u.id && cdHide.sk === s) && d.energy !== undefined && !B.canPayEnergy(u, s);
        /* владелец 2026-12-05: как панель WoW Classic — умение, которое сейчас нельзя применить (Рывок после начала боя, Реванш и Превосходство без условия), затемнено; не хватает ресурса — значок синеет */
        const chg = u.charging && u.charging[s], charged = !chg && !left && B.paladinClassic && B.paladinClassic.FIGHT_CHARGE[s]; if (chg || charged) fightChargeStyle(); /* владелец 2026-12-06: заряд боями */
        const unusable = (s === 'charge' && u.charged) || (s === 'revenge' && !(u.revengeReady > 0)) || (s === 'overpower' && !(u.overpowerReady > 0)), nores = !unusable && (nomana || norage || noenergy);
        return '<div class="ab' + (nomana ? ' nomana' : '') + (norage ? ' norage' : '') + (noenergy ? ' noenergy' : '') + (s === 'revenge' && !(u.revengeReady > 0) ? ' noproc' : '') + (chg ? ' charging' : '') + (charged ? ' charged' : '') + (unusable ? ' unusable' : '') + (nores ? ' nores' : '') + '" data-sk="' + s + '" title="' + esc(d.name + (chg ? ': заряжается, ' + chg.have + ' из ' + chg.need + ' боёв' : charged ? ': заряжено' : '') + (s === 'charge' && u.charged ? ': только в начале боя' : '') + (s === 'overpower' && !(u.overpowerReady > 0) ? ': после уклонения цели' : '') + (s === 'revenge' ? (u.revengeReady > 0 ? ': готов, осталось ' + u.revengeReady + ' х.' : ': нужен блок, уклонение или парирование') : '') + (norage ? ': недостаточно ярости' : '') + (noenergy ? ': недостаточно энергии' : '') + (nomana ? ': недостаточно маны' : '') + (d.rage !== undefined ? ', ярость ' + integratedRageText(u,s) : '') + (d.energy !== undefined ? ', энергия ' + d.energy : '')) + '"><span aria-hidden="true">' + wowIcon(d) + '</span>' + (unusable || nores ? '<span class="az-tint" aria-hidden="true"></span>' : '') + '<span class="sw" style="--p: ' + (chg ? (1 - chg.have / chg.need) * 100 : left ? left / (d.cd || 1) * 100 : 0) + '%"></span><span class="cdn">' + (chg ? chg.have + '/' + chg.need : left || '') + '</span></div>';
      }).join('');
      const pss = u.pet ? [] : integratedUnitPassives(u).concat(u.racePassive ? [u.racePassive] : []);
      if (barMap[u.id] || u.pet) pr = ''; else if (!pss.length && !u.racial) pr = '<div class="pasrow" aria-hidden="true" style="visibility:hidden"><div class="pasbox"><div class="ab pass"><span>•</span></div></div></div>'; else pr = '<div class="pasrow"><div class="pasbox">' + pss.map(function (ps, i) { return '<div class="ab pass" data-sk="passive:' + i + '" title="' + esc(ps.name) + '"><span aria-hidden="true">' + wowIcon(ps) + '</span></div>'; }).join('') + (u.racial ? '<div class="ab pass racial' + ((u.cd[u.racial] || 0) ? ' oncd' : '') + '" data-sk="racial" title="' + esc(B.SKILLS[u.racial].name) + '"><span aria-hidden="true">' + wowIcon(B.SKILLS[u.racial]) + '</span></div>' : '') + '</div></div>';
    } else {
      h += '<div class="ab auto foe" data-sk="atk" title="Атака"><span aria-hidden="true">' + foeActIcon({ id: 'atk', name: 'Атака' }) + '</span></div>';
      h += u.eskills.map(function (s) {
        const left = cdHide && cdHide.id === u.id && cdHide.sk === s.id ? 0 : foeCdLeft(u, s.id);
        return '<div class="ab" data-sk="' + s.id + '"><span aria-hidden="true">' + foeActIcon(s) + '</span><span class="sw" style="--p: ' + (left ? Math.min(100, left / ((s.cd || 1) * B.ROUND_SEC) * 100) : 0) + '%"></span><span class="cdn">' + (left || '') + '</span></div>';
      }).join('');
    }
    el.innerHTML = pr + '<div class="abrow">' + h + '</div>';
    if (u.side === 'hero') { barDecorate(u, el); const rw = el.querySelector('.abrow'); if (rw && st.questPull) { rw.classList.add('has-pull'); rw.insertAdjacentHTML('beforeend', '<div class="ab pullc" id="pull" role="button" tabindex="0"><span aria-hidden="true">' + wowIcon({ azIconKey: 'skill:roar', name: 'Пулл' }) + '</span><b class="pull-lb">Пулл</b><span class="az-tint"></span></div>'); renderPull(); } }
    const pe = el.querySelector('.pasrow');
    if (el.parentElement) { const pv = (PORTRAIT_MQ.matches && pe ? pe.offsetHeight + 6 : 0) + 'px'; if (el.parentElement.style.getPropertyValue('--pad') !== pv) { el.parentElement.style.setProperty('--pad', pv); relayout(); } }
  }

