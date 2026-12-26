(function rareSpawnsCore() {
  /* Редкие враги на карте (план 2.4). Из Classic: места врага и время его возрождения (respawn: [от, до], секунды; время идёт и вне игры).
     Сколько он стоит на месте, пока его не убьют другие, в данных Classic нет — это наше правило, одно число SHARE: в каждом промежутке,
     равном долгому возрождению, враг стоит четверть времени подряд, в одном из своих мест; когда и где — от номера промежутка, у всех
     героев одинаково. После победы героя его нет всё время возрождения, потом — как обычно.
     killed: { враг: мс победы }; источники — docs/evidence/rare-enemies-2026-12-26/README.md. */
  const SHARE = 0.25;
  /* Число от 0 до 1 от имени врага и номера: одно и то же при каждом вопросе (FNV-1a и перемешивание). */
  function roll(key, n) {
    let h = 2166136261;
    const text = key + ':' + n;
    for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
    h = Math.imul(h ^ h >>> 16, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909);
    return ((h ^ h >>> 16) >>> 0) / 4294967296;
  }
  function backAt(key, rare, at) { return at + (rare.respawn[0] + roll(key, at) * (rare.respawn[1] - rare.respawn[0])) * 1000; }
  /* Поле героя: только известные враги и настоящее время победы; возродившихся не хранит. */
  function clean(killed, rares, now) {
    const out = {};
    if (killed && typeof killed === 'object') Object.keys(rares).forEach(function (key) {
      const at = Object.prototype.hasOwnProperty.call(killed, key) ? killed[key] : 0;
      if (Number.isFinite(at) && at > 0 && now < backAt(key, rares[key], Math.min(at, now))) out[key] = at;
    });
    return out;
  }
  /* Место врага сейчас — номер в rare.spots, или -1. Часы переведены назад (победа «в будущем») — возрождение считается заново от нынешнего времени. */
  function spot(key, rare, killed, now) {
    if (killed[key] > now) killed[key] = now;
    if (killed[key] && now < backAt(key, rare, killed[key])) return -1;
    const span = rare.respawn[1] * 1000, n = Math.floor(now / span), from = (n + roll(key, 'время ' + n) * (1 - SHARE)) * span;
    return now >= from && now < from + SHARE * span ? Math.floor(roll(key, 'место ' + n) * rare.spots.length) : -1;
  }
  function kill(killed, key, now) { killed[key] = now; }
  return Object.freeze({ SHARE: SHARE, roll: roll, clean: clean, spot: spot, kill: kill });
})()
