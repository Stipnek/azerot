(function questFoesCore() {
  /* Кто стоит в начале боя группового задания с целями (владелец 2026-12-26: «можно сделать 3 на 5, если легко»). Список боя (enc.enemies файла зоны) —
     место как в Classic: цели задания и их соседи. Враги цели берутся из того, что ещё нужно; соседи (в целях их нет) стоят в каждом бою.
     Обычное задание добирает врагов цели до GROUP, элитное — столько, сколько их в списке: остальных игрок подтягивает «Пуллом». */
  const GROUP = 5;
  /* goals: у каждой цели виды врагов, которые к ней подходят. */
  function neighbours(list, goals) { return list.filter(function (k) { return !goals.some(function (kinds) { return kinds.indexOf(k) !== -1; }); }); }
  /* left: сколько врагов каждой цели ещё нужно; pick(kinds): вид на этот раз. Нужно меньше, чем врагов цели в списке, — таких же стоит столько же, как в списке
     (владелец 2026-12-26: «просто добавь таких же врагов»); именной враг в списке один и двойников не получает. */
  function group(enc, list, goals, left, pick) {
    const near = neighbours(list, goals), own = list.length - near.length, most = enc.elite ? Math.max(1, own) : GROUP - near.length, open = goals.filter(function (kinds, i) { return left[i] > 0; }), out = [];
    goals.forEach(function (kinds, i) { for (let n = left[i]; n > 0 && out.length < most; n--) out.push(pick(kinds)); });
    if (!out.length) return [];
    for (let i = 0; out.length < Math.min(own, most); i++) out.push(pick(open[i % open.length]));
    return out.concat(near);
  }
  return Object.freeze({ GROUP: GROUP, neighbours: neighbours, group: group });
})()
