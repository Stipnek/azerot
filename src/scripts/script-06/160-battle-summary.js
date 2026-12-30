  /* SLICE1_SUMMARY_BEGIN: шаг 3, сектор 6 (В96) — итоги боя: игрок видит, почему выиграл или проиграл. Из событий боя, по каждому герою
     и питомцу: урон, лечение и полученный урон по умениям (источникам) с числом применений; умения без урона и лечения — иконками ×N;
     гибели по порядку — кто, от чего (иконка умения врага), сколько, на какой секунде боя. Суммы совпадают с h.stats. Только показ. */
  [['bd-attack', 'Атака', 'ability_meleedamage'], ['bd-dmg', 'Урон', 'inv_sword_04'], ['bd-heal', 'Лечение', 'spell_holy_heal'], ['bd-taken', 'Получено', 'inv_shield_06'],
   ['bd-dot', 'Урон со временем', 'spell_shadow_curse'], ['bd-hot', 'Лечение со временем', 'spell_nature_rejuvenation'], ['bd-other', 'Прочее', 'inv_misc_gear_01']].forEach(function (a) {
    if (!AZ_ASSET_REGISTRY.assets['effect:' + a[0]]) AZ_ASSET_REGISTRY.assets['effect:' + a[0]] = { name: a[1], icon: a[2], url: 'https://wow.zamimg.com/images/wow/icons/large/' + a[2] + '.jpg', category: 'passive', verified: false };
  });
  let bdDeaths = [], bdLast = {}, bdTab = 'dmg';
  function bdIcon(key, name) { return wowIcon({ name: name, azIconKey: 'effect:' + key }); }
  function bdFx(name, fallback) {
    const ic = cardEffIcon({ name: name });
    return /az-card-emo/.test(ic) ? bdIcon(fallback, name) : ic;
  }
  function bdUnit(id) { const h = bd[id] = bd[id] || { dmg: {}, heal: {}, taken: {}, uses: {} }; return h; }
  function bdAdd(map, key, amt, icon, extra) { const r = map[key] = map[key] || { v: 0, n: 0, icon: icon }; r.v += amt; r.n++; if (extra) Object.assign(r, extra); return r; }
  function trackBd(evs) {
    let cur = null, skd = null;
    evs.forEach(function (e) {
      if (e.t === 'act') { cur = e.id; skd = null; }
      else if (e.t === 'auto') {
        skd = { name: e.name, icon: autoEventIcon(e, st) };
        const u = B.byId(st, e.src); if (u && u.side === 'hero') { const r = bdUnit(e.src).uses[e.name] = bdUnit(e.src).uses[e.name] || { n: 0, icon: skd.icon }; r.n++; }
      }
      else if (e.t === 'skill') {
        const d = B.SKILLS[e.skill] || { name: e.name || e.skill, icon: e.icon };
        skd = { name: d.name, icon: wowIcon(d) || bdIcon('bd-other', d.name) };
        if (e.src) { const r = bdUnit(e.src).uses[d.name] = bdUnit(e.src).uses[d.name] || { n: 0, icon: skd.icon }; r.n++; }
      }
      else if (e.t === 'eskill') { if (e.src === cur) skd = { name: e.name, icon: cardEffIcon({ name: e.name, icon: e.icon, id: e.id }) }; } /* как на карточке врага (сектор 5): WoW-иконка, если есть, иначе значок способности */
      else if ((e.t === 'dmg' || e.t === 'heal') && e.amt > 0) {
        const src = B.byId(st, e.src), tgt = B.byId(st, e.tgt), kind = e.t, per = e.dot || e.hot;
        let name, icon;
        if (e.chan && B.SKILLS[e.chan]) { name = B.SKILLS[e.chan].name; icon = wowIcon(B.SKILLS[e.chan]) || bdIcon('bd-other', name); } /* тик канала (130) */
        else if (per && !e.fx && e.src === cur && skd) { name = skd.name; icon = skd.icon; } /* первый тик «Обновления» идёт вместе с умением */
        else if (per) { name = e.fx || (kind === 'dmg' ? 'Урон со временем' : 'Лечение со временем'); icon = bdFx(name, kind === 'dmg' ? 'bd-dot' : 'bd-hot'); }
        else if (e.src === cur && skd) { name = skd.name; icon = skd.icon; }
        else if (e.src === cur || (src && src.side === 'enemy')) { name = 'Атака'; icon = bdIcon('bd-attack', name); }
        else { name = 'Прочее'; icon = bdIcon('bd-other', name); }
        if (src && src.side === 'hero') bdAdd(bdUnit(e.src)[kind], name, e.amt, icon);
        if (kind === 'dmg' && tgt && tgt.side === 'hero') {
          const by = src ? src.name : '';
          bdAdd(bdUnit(e.tgt).taken, by + '|' + name, e.amt, icon, { by: by, nm: name });
          bdLast[e.tgt] = { by: by, nm: name, icon: icon, amt: e.amt, foe: !!src && src.side === 'enemy' };
        }
      }
      else if (e.t === 'death') {
        const u = B.byId(st, e.id);
        if (u && u.side === 'hero' && !u.dummy && !bdDeaths.some(function (d) { return d.id === e.id; })) bdDeaths.push(Object.assign({ id: e.id, at: Math.round(e.at || 0) }, bdLast[e.id] || {}));
      }
    });
  }
  function bdUnits() { return st.heroes.filter(function (h) { return !h.dummy; }).concat((st.pets || []).filter(function (p) { return p.stats; })); }
  function bdTotal(u, kind) { return kind === 'taken' ? (u.stats.taken || 0) : (u.stats[kind] || 0); }
  function bdFace(u) { return u.pet ? '<span class="az-sum-pet">' + wowIcon(presentationAuto(u)) + '</span>' : unitBadge(u); }
  function bdColor(u) { const o = u.pet ? B.byId(st, u.owner) : u; return 'var(--c-' + (o && o.cls || 'warrior') + ')'; }
  function bdFirst(u) { return esc(String(u.name).trim().split(/\s+/)[0]); }
  function bdHtml(hid, kind) {
    const h = bd[hid] || { dmg: {}, heal: {}, taken: {}, uses: {} }, m = h[kind] || {};
    const rows = Object.keys(m).map(function (k) { return Object.assign({ k: k }, m[k]); }).sort(function (a, b) { return b.v - a.v; });
    const tot = rows.reduce(function (a, r) { return a + r.v; }, 0);
    let out = rows.map(function (r) {
      const casts = kind === 'taken' ? r.n : ((h.uses[r.k] || {}).n || 0);
      const label = kind === 'taken' ? '<span>' + esc(r.nm) + '<small>' + esc(r.by) + '</small></span>' : '<span>' + esc(r.k) + '</span>';
      return '<div class="brow"><span class="nm"><b class="az-sum-ic">' + r.icon + '</b>' + label + '</span>' + (casts ? '<em>×' + casts + '</em>' : '') + '<i>' + Math.round(r.v) + ' · ' + Math.round(r.v / tot * 100) + '%</i></div>';
    }).join('');
    if (kind !== 'taken') {
      const quiet = Object.keys(h.uses).filter(function (n) { return !h.dmg[n] && !h.heal[n]; });
      if (quiet.length) out += '<div class="az-sum-uses">' + quiet.map(function (n) { return '<span class="az-sum-use" title="' + esc(n) + '">' + h.uses[n].icon + '<i>×' + h.uses[n].n + '</i></span>'; }).join('') + '</div>';
    }
    return out || '<div class="brow"><span>—</span></div>';
  }
  function bdDeathsHtml() {
    if (!bdDeaths.length) return '';
    return '<ol class="az-sum-deaths">' + bdDeaths.map(function (d, i) {
      const u = B.byId(st, d.id); if (!u) return '';
      return '<li' + (i === 0 ? ' class="first"' : '') + '><span class="az-sum-dead">' + bdFace(u) + '</span><b>' + bdFirst(u) + '</b><span class="az-sum-arrow" aria-label="от">←</span>' +
        (d.icon ? '<b class="az-sum-ic">' + d.icon + '</b><span class="az-sum-by">' + esc(d.nm || '') + '<small>' + esc(d.by || '') + (d.amt ? ' · ' + Math.round(d.amt) : '') + '</small></span>' : '<span class="az-sum-by">—</span>') +
        '<span class="az-sum-turn">' + secTxt(d.at) + '</span></li>';
    }).join('') + '</ol>';
  }
  function bdMeterHtml() {
    const kind = bdTab, rows = bdUnits().filter(function (u) { return bdTotal(u, kind) > 0; }).sort(function (a, b) { return bdTotal(b, kind) - bdTotal(a, kind); });
    const tabs = [['dmg', 'Урон'], ['heal', 'Лечение'], ['taken', 'Получено']].map(function (t) {
      return '<button type="button" class="ui-tab az-sum-tab" data-bdtab="' + t[0] + '" aria-pressed="' + (t[0] === kind) + '">' + bdIcon('bd-' + t[0], t[1]) + '<span>' + t[1] + '</span></button>';
    }).join('');
    const top = rows.length ? bdTotal(rows[0], kind) : 1;
    const list = rows.map(function (u) {
      const v = bdTotal(u, kind);
      return '<div class="mrow ui-bar" data-bd="' + u.id + '" data-k="' + kind + '" role="button" tabindex="0" aria-expanded="false" style="--cc: ' + bdColor(u) + '"><div class="mfill" style="width: ' + (v / top * 100) + '%"></div><div class="mtxt"><span>' + bdFace(u) + ' <span title="' + esc(u.name) + '">' + bdFirst(u) + '</span></span><span>' + Math.round(v) + '</span></div></div><div class="bd" hidden>' + bdHtml(u.id, kind) + '</div>';
    }).join('');
    return '<div class="az-sum-tabs" role="group" aria-label="Итоги">' + tabs + '</div><div class="meter az-sum-meter">' + (list || '<p class="hint">—</p>') + '</div>';
  }
  /* Что дали расходники отряду: одной строкой, только из боя (h.given, B: 235); на ком свиток — если не на герое. */
  function givenHtml(state) {
    const list = state.heroes.reduce(function (a, h) { return a.concat((h.given || []).map(function (g) { return Object.assign({ on: h.isMain ? '' : h.name }, g); })); }, []); if (!list.length) return '';
    return '<p class="res-given">Расходники: ' + list.map(function (g) {
      const got = [g.hp ? '+' + g.hp + ' здоровья' : '', g.mana ? '+' + g.mana + ' маны' : '', g.dmg ? 'взрыв ' + g.dmg + ' урона' : '', g.stats || ''].filter(Boolean).join(', ');
      return '«' + esc(g.name) + '»' + (g.on ? ' → ' + esc(g.on) : '') + (g.n > 1 ? ' ×' + g.n : '') + (got ? ' <b>' + esc(got) + '</b>' : '');
    }).join(' · ') + '</p>';
  }
  /* SLICE1_SUMMARY_END */
