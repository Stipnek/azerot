  /* Секунда боя (владелец 2026-12-18, бой в реальном времени): каждое событие получает отметку at — секунды от начала боя на общей шкале.
     Расчёт боя не меняется: часы только читают шкалу готовности (nextActor, 120) и часы хода героя (130) и ничего не тратят из rnd().
     Шкала: за тик готовности боец получает effSpd очков, ход — TM очков. Ход любого бойца — это CLASSIC.TURN_SECONDS (2 с) его времени
     (у героя часы хода, у врага perTurn и секундные эффекты считают те же 2 с), поэтому тик = 2 с × HERO_SPEED / TM = 0,2 с: герой без
     ускорения ходит ровно раз в 2 с. Враг со скоростью 95 ходит раз в 2,11 с, ускоренный боец — чаще; его 2 с хода растягиваются или
     сжимаются на его настоящий промежуток (secRate = HERO_SPEED / effSpd в начале хода).
     Начало хода — с точностью до доли тика: перебор очков сверх TM (u.tm − TM) набран за (u.tm − TM) / effSpd тика до нынешнего. */
  const BATTLE_TICK_SEC = CLASSIC.TURN_SECONDS * HERO_SPEED / TM;
  /* Шаг шкалы (nextActor): прошедшие тики. */
  function battleTicks(st, ticks) { st.ticks = (st.ticks || 0) + ticks; }
  /* Начало хода бойца u (step, до u.tm −= TM): с него идут события хода. */
  function battleTurnAt(st, u) {
    const sp = effSpd(u), over = Math.max(0, u.tm - TM);
    u.secBase = ((st.ticks || 0) - (sp > 0 ? over / sp : 0)) * BATTLE_TICK_SEC;
    u.secRate = sp > 0 ? HERO_SPEED / sp : 1;
    st.clockUnit = u; st.sec = u.secBase;
  }
  /* Секунда боя для времени local часов хода героя h (130: h.clock). Для одного бойца время не идёт назад: ускорение, набранное между
     ходами, может сдвинуть начало хода раньше, чем кончился каст прошлого. */
  function heroSecAhead(h, local) { return (h.secBase || 0) + local * (h.secRate || 1); } /* без отметки: конец каста и канала наперёд */
  function heroSec(h, local) {
    let v = heroSecAhead(h, local);
    if (v < (h.secLast || 0)) v = h.secLast;
    h.secLast = v;
    return v;
  }
  /* Секунда нынешнего события: тик канала (secHold, chanRun), действие героя в его ход (h.effAt — момент действия в часах хода) или
     начало хода бойца. */
  function battleSec(st) {
    if (st.secHold !== undefined) return st.secHold;
    const u = st.clockUnit;
    if (u && clocked(u)) st.sec = heroSec(u, u.effAt || 0);
    return st.sec || 0;
  }
  function battleStamp(st) { return Math.round(battleSec(st) * 1000) / 1000; }
  /* Тики канала героя h (chanRun, 130): события тика — в момент local его часов хода; battleRelease возвращает прежний момент. */
  function battleHold(st, h, local) { st.secHold = heroSec(h, local); }
  function battleRelease(st, prev) { if (prev === undefined) delete st.secHold; else st.secHold = prev; }
