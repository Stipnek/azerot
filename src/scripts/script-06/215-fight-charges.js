  /* Владелец 2026-12-06: Возложение рук, Божественная защита и Божественный щит — не каждый бой, а заряжаются боями (B.FIGHT_CHARGE: 5 / 2 / 2); с 2027-01-01 и ульты легенд (5).
     Запись персонажа fightCharges[ключ героя][умение] = боёв с последнего применения; нет записи — заряжено. Считается каждый законченный бой (не учебный), победа или поражение,
     комната подземелья и засада — тоже. На вкладке «Отряд» строки про заряд нет: сроки — в книге умений (владелец 2026-12-30). Только объявления функций: cleanChar зовёт cleanFightCharges при загрузке, раньше этого участка. */
  function fightChargeCfg() { return B.FIGHT_CHARGE || {}; }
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
        const ult = h.legend && (B.ultimate(h.cls, h.spec) || {}).skill === id; if (!ult && h.skills.indexOf(id) === -1) return;
        const ch = h.charging && h.charging[id], used = !ch && (ult ? !!h.ultUsed : h.cd && h.cd[id] > 0);
        const v = used ? 0 : Math.min(cfg[id], (ch ? ch.have : cfg[id]) + 1);
        if (v >= cfg[id]) delete rec[id]; else rec[id] = v;
      });
      if (Object.keys(rec).length) all[h.pkey] = rec; else delete all[h.pkey];
    });
    S.hero.fightCharges = all;
    return JSON.stringify(all) !== before;
  }
  function fightChargeText(k, id) { const c = fightCharge(k, id); return !c || c.have >= c.need ? '' : 'заряжается: ' + c.have + ' из ' + c.need + ' боёв'; }
  function fightChargeRule(id) { const n = fightChargeCfg()[id]; return n ? 'раз в ' + n + (n < 5 ? ' боя' : ' боёв') : ''; }
  function fightChargeStyle() {
    if (document.getElementById('az-charge-css')) return;
    const s = document.createElement('style'); s.id = 'az-charge-css';
    s.textContent = '.ab.charging .sw{background:conic-gradient(rgba(0,0,0,.72) var(--p),transparent 0)!important}.ab.charged{box-shadow:0 0 0 2px #f0c75e,0 0 8px #f0c75e99}.az-book-tile.charging .az-book-ic{position:relative}.az-book-tile .az-book-ic>i.az-ch{position:absolute;inset:0;border-radius:inherit;background:conic-gradient(rgba(0,0,0,.72) var(--p),transparent 0)}';
    document.head.append(s);
  }
