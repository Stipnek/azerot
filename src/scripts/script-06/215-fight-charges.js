  /* Владелец 2026-12-06: Возложение рук, Божественная защита и Божественный щит — не каждый бой, а заряжаются боями (B.paladinClassic.FIGHT_CHARGE: 5 / 2 / 2).
     Запись персонажа fightCharges[ключ героя][умение] = боёв с последнего применения; нет записи — заряжено. Считается каждый законченный бой (не учебный), победа или поражение,
     комната подземелья и засада — тоже. Только объявления функций: cleanChar зовёт cleanFightCharges при загрузке, раньше этого участка. */
  function fightChargeCfg() { return (B.paladinClassic && B.paladinClassic.FIGHT_CHARGE) || {}; }
  function cleanFightCharges(raw) {
    const cfg = fightChargeCfg(), out = {};
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
    Object.keys(raw).slice(0, 200).forEach(function (k) {
      const r = raw[k]; if (k.length > 40 || !r || typeof r !== 'object' || Array.isArray(r)) return;
      const o = {}; Object.keys(cfg).forEach(function (id) { const v = r[id]; if (Number.isInteger(v) && v >= 0 && v < cfg[id]) o[id] = v; });
      if (Object.keys(o).length) out[k] = o;
    });
    return out;
  }
  function fightCharge(k, id) {
    const need = fightChargeCfg()[id]; if (!need) return null;
    const v = S.hero && S.hero.fightCharges && S.hero.fightCharges[k] ? S.hero.fightCharges[k][id] : undefined;
    return { have: Number.isInteger(v) ? Math.max(0, Math.min(v, need)) : need, need: need };
  }
  function fightChargesArg(k) {
    const out = {}; Object.keys(fightChargeCfg()).forEach(function (id) { const c = fightCharge(k, id); if (c && c.have < c.need) out[id] = c; });
    return Object.keys(out).length ? out : undefined;
  }
  function settleFightCharges(st) {
    if (!st || st.test || !S.hero || !Array.isArray(st.heroes)) return false;
    const cfg = fightChargeCfg(), all = cleanFightCharges(S.hero.fightCharges), before = JSON.stringify(all);
    st.heroes.forEach(function (h) {
      if (h.pkey === undefined || h.pet || !Array.isArray(h.skills)) return;
      const rec = all[h.pkey] || {};
      Object.keys(cfg).forEach(function (id) {
        if (h.skills.indexOf(id) === -1) return;
        const ch = h.charging && h.charging[id], used = !ch && h.cd && h.cd[id] > 0;
        const v = used ? 0 : Math.min(cfg[id], (ch ? ch.have : cfg[id]) + 1);
        if (v >= cfg[id]) delete rec[id]; else rec[id] = v;
      });
      if (Object.keys(rec).length) all[h.pkey] = rec; else delete all[h.pkey];
    });
    S.hero.fightCharges = all;
    return JSON.stringify(all) !== before;
  }
  /* Иконка с сектором заряда: тёмный сектор светлеет с каждым боем, заряжено — золотая рамка. */
  function fightChargeIcon(k, id, small) {
    const d = B.SKILLS[id], c = fightCharge(k, id); if (!d || !c) return '';
    const ready = c.have >= c.need, p = ready ? 0 : (1 - c.have / c.need) * 100;
    return '<span class="az-charge' + (ready ? ' ready' : '') + (small ? ' sm' : '') + '" title="' + esc(d.name + (ready ? ': заряжено' : ': заряжается, ' + c.have + ' из ' + c.need + ' боёв')) + '"><span class="az-charge-ic" aria-hidden="true">' + wowIcon(d) + '<i style="--p:' + p + '%"></i></span><b>' + (ready ? 'готово' : c.have + '/' + c.need) + '</b></span>';
  }
  function fightChargeText(k, id) { const c = fightCharge(k, id); return !c ? '' : c.have >= c.need ? 'заряжено' : 'заряжается: ' + c.have + ' из ' + c.need + ' боёв'; }
  function fightChargeRule(id) { const n = fightChargeCfg()[id]; return n ? 'раз в ' + n + (n < 5 ? ' боя' : ' боёв') : ''; }
  function fightChargeStyle() {
    if (document.getElementById('az-charge-css')) return;
    const s = document.createElement('style'); s.id = 'az-charge-css';
    s.textContent = '.az-charges{display:flex;flex-wrap:wrap;gap:8px 14px;align-items:center;margin:6px 0}.az-charges>small{flex-basis:100%;opacity:.8}.az-charge{display:inline-flex;align-items:center;gap:6px;font-size:13px}.az-charge-ic{position:relative;display:inline-grid;width:34px;height:34px;border-radius:5px;overflow:hidden;border:1px solid #6d5a3a}.az-charge-ic img,.az-charge-ic .wi{width:100%;height:100%}.az-charge-ic>.az-skill-icon{position:absolute;inset:0;width:100%;height:100%;min-width:0;font-size:inherit;border-radius:0;box-shadow:none}.az-charge-ic i{position:absolute;inset:0;background:conic-gradient(rgba(0,0,0,.72) var(--p),transparent 0)}.az-charge.ready .az-charge-ic{border:2px solid #f0c75e;box-shadow:0 0 8px #f0c75e99}.az-charge.ready b{color:#3c8a2e}.az-charge.sm .az-charge-ic{width:26px;height:26px}' +
      '.ab.charging .sw{background:conic-gradient(rgba(0,0,0,.72) var(--p),transparent 0)!important}.ab.charged{box-shadow:0 0 0 2px #f0c75e,0 0 8px #f0c75e99}.az-book-tile.charging .az-book-ic{position:relative}.az-book-tile .az-book-ic>i.az-ch{position:absolute;inset:0;border-radius:inherit;background:conic-gradient(rgba(0,0,0,.72) var(--p),transparent 0)}';
    document.head.append(s);
  }
  /* Отряд перед боем: у кого есть заряжаемые умения — их состояние. */
  function renderFightCharges() {
    const slots = $('slots'); if (!slots || !S.hero) return;
    let box = document.getElementById('az-charges');
    const rows = S.party.map(function (k) {
      const cls = clsOf(k), lv = hLevel(k), ids = Object.keys(fightChargeCfg()).filter(function (id) { return cls === 'paladin' && B.abilityProgression.active(cls, specKey(k), lv).indexOf(id) !== -1; });
      return ids.length ? '<span class="az-charge-who">' + esc(heroName(k) || B.CLASSES[cls].name) + ':</span>' + ids.map(function (id) { return fightChargeIcon(k, id, true); }).join('') : '';
    }).filter(Boolean);
    if (!rows.length) { if (box) box.remove(); return; }
    fightChargeStyle();
    if (!box) { box = document.createElement('div'); box.id = 'az-charges'; box.className = 'az-charges'; slots.after(box); }
    box.innerHTML = rows.join('') + '<small>Возложение рук заряжается 5 боёв, Божественная защита и щит — 2. Заряжено — можно рисковать.</small>';
  }
