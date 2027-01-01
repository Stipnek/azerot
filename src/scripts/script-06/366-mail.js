  /* Почта между своими героями (владелец 2026-12-26) и письма аукциона (365): «Город» → «Почта» — письма героя (hero.mail) и отправка. Правила — src/core/mail.js (MAIL, 060), решения —
     docs/evidence/mail-2026-12-26/README.md. Письмо пишется прямо получателю в том же сохранении: отправка и получение — одна запись (tradeSave, 360). */
  /* В Classic ящик стоит у каждой таверны и в городах: поле rest места; на земле Орды — не наш. */
  function mailTowns() { return Object.keys(PLACES).filter(function (k) { return PLACES[k].rest && ZONES[PLACES[k].z].side !== 'horde'; }); }
  function mailOthers() { return recentChars().filter(function (h) { return h !== S.hero; }); }
  /* Красный счётчик писем на кнопке «Город» и у пункта «Почта». */
  function mailBadge() {
    const n = S.hero && S.hero.mail ? S.hero.mail.length : 0, town = $('az-services-toggle');
    const item = Array.from(document.querySelectorAll('#az-services-menu .az-svc-action')).find(function (b) { return b.querySelector('strong').textContent === 'Почта'; });
    [town, item].forEach(function (b) {
      if (!b) return;
      const old = b.querySelector('.cnt'); if (old ? old.textContent === String(n) : !n) return;
      if (old) old.remove(); if (n) b.insertAdjacentHTML('beforeend', '<span class="cnt" aria-hidden="true">' + n + '</span>');
      if (n) b.setAttribute('aria-label', (b === town ? 'Город' : 'Почта') + ', писем: ' + n); else b.removeAttribute('aria-label');
    });
  }
  document.addEventListener('az-services', mailBadge);

  const MAIL_COINS = [['gold', 'Золото', 10000], ['silver', 'Серебро', 100], ['copper', 'Медь', 1]], MAIL_WHY = { money: 'Не хватает денег', stones: 'Не хватает камней', item: 'Не хватает вещей' };
  let mailDialog = null, mailTab = 'in', mailDraft = mailBlank(''), mailGot = []; /* mailGot — вещи, только что взятые из писем */
  function mailBlank(to) { return { to: to, gold: '', silver: '', copper: '', stones: '', id: 0, n: '' }; }
  function mailNumber(text) { return /^\d*$/.test(text) ? +text : NaN; }
  function mailItem() { return tradeBag(S.hero).find(function (i) { return i.id === mailDraft.id; }) || null; }
  function mailParcel() {
    const d = mailDraft, item = mailItem();
    return { money: MAIL_COINS.reduce(function (a, c) { return a + mailNumber(d[c[0]]) * c[2]; }, 0), stones: mailNumber(d.stones), id: item ? item.id : 0, n: item ? mailNumber(d.n) || NaN : 0 }; /* вещь выбрана, а число стёрли — отправлять рано */
  }
  function mailWhy() {
    const item = mailItem();
    return mailOthers().some(function (h) { return h.id === mailDraft.to; }) ? MAIL.why(mailParcel(), { money: S.money, stones: tavOf().st, free: item ? tradePart(S.hero, item) : 0 }) : 'to';
  }
  /* Как ящик Classic: под письма всегда семь ячеек (INBOXITEMS_TO_DISPLAY), пустые видны; писем больше — список прокручивается (владелец 2026-12-27). */
  /* Темы писем аукциона — слова клиента Classic (GlobalStrings, AUCTION_*_MAIL_SUBJECT). */
  const MAIL_CELLS = 7, MAIL_AUCTION = { won: 'Вы выиграли торги', sold: 'Аукцион состоялся', back: 'Аукцион не состоялся', outbid: 'Ваша ставка перебита' };
  function mailLetterHtml(l) {
    const item = l.n ? suffixItem(l.id) : null, about = item || (l.lot ? suffixItem(l.lot) : null), sums = (l.money ? '<span>' + moneyHtml(l.money) + '</span>' : '') + (l.stones ? '<span>' + stonesHtml(l.stones) + '</span>' : '');
    return '<div class="ui-panel mail-cell mail-letter" data-mail-letter="' + l.no + '" role="group" aria-label="Письмо: ' + esc(l.from) + '"><span class="ui-slot">' + (item ? azItemIconHtml(item) + (l.n > 1 ? '<small>' + l.n + '</small>' : '') : gameIcon('mail')) + '</span>' +
      '<span class="mail-text">' + (about ? '<b style="color:' + esc(about.color) + '">' + esc(about.name) + '</b>' : '') + (sums ? '<span class="mail-sums">' + sums + '</span>' : '') + '<small>' + esc(MAIL_AUCTION[l.kind] || l.from) + '</small></span>' +
      '<button type="button" class="btn" data-mail-take="' + l.no + '">Взять</button></div>';
  }
  function mailInHtml() {
    const box = S.hero.mail || [];
    return (mailGot.length ? '<div class="ui-items">' + lootStacks(mailGot).map(function (g) { return lootRowHtml(g.item, g.count); }).join('') + '</div>' : '') + box.slice().reverse().map(mailLetterHtml).join('') +
      '<div class="ui-panel mail-cell" aria-hidden="true"><span class="ui-slot"></span></div>'.repeat(Math.max(0, MAIL_CELLS - box.length));
  }
  function mailSendHtml() {
    const hero = S.hero, d = mailDraft, others = mailOthers(), item = mailItem(), part = item ? tradePart(hero, item) : 0;
    if (!others.length) return '<p class="mail-empty">Письма ходят между вашими героями.<br>Других героев пока нет</p>';
    const field = function (key, label, icon) { return '<label class="mail-field"><input inputmode="numeric" autocomplete="off" maxlength="7" placeholder="0" data-mail-field="' + key + '" aria-label="' + label + '" value="' + esc(d[key]) + '">' + icon + '</label>'; };
    const all = function (key, label) { return '<button type="button" class="btn" data-mail-all="' + key + '" aria-label="' + label + '">Всё</button>'; };
    const coin = function (c) { return moneyHtml(c).match(/<img[^>]*>/)[0]; };
    const bag = tradeBag(hero).sort(function (a, b) { return (b.kind === 'gear') - (a.kind === 'gear'); });
    return '<div class="mail-form"><select data-mail-to aria-label="Кому">' + others.map(function (h) { return '<option value="' + esc(h.id) + '"' + (h.id === d.to ? ' selected' : '') + '>' + esc(h.name) + ' · ' + esc(B.CLASSES[h.cls].name) + ', ' + h.level + ' ур.</option>'; }).join('') + '</select>' +
      '<div class="mail-line mail-coins" role="group" aria-label="Деньги">' + MAIL_COINS.map(function (c) { return field(c[0], c[1], coin(c[2])); }).join('') + all('money', 'Все деньги') + '</div>' +
      '<div class="mail-line" role="group" aria-label="Камни призыва">' + field('stones', 'Камни призыва', gameIcon('stone')) + all('stones', 'Все камни') + '</div>' +
      (item ? '<div class="mail-line mail-item" role="group" aria-label="Вещь"><span class="ui-slot">' + azItemIconHtml(item) + '</span><b style="color:' + esc(item.color) + '">' + esc(item.name) + '</b>' + (part > 1 ? field('n', 'Сколько штук', '<span>/ ' + part + '</span>') : '') + '</div>' : '') + '</div>' +
      '<div class="mail-bag" role="group" aria-label="Сумка">' + (bag.map(function (i) {
        const n = tradeFree(hero, i); return '<button type="button" class="ui-card mail-thing" data-mail-item="' + i.id + '" aria-pressed="' + (i.id === d.id) + '" aria-label="' + esc(i.name) + (n > 1 ? ', ' + n + ' шт.' : '') + '"><span class="ui-slot">' + azItemIconHtml(i) + (n > 1 ? '<small>' + n + '</small>' : '') + '</span><b style="color:' + esc(i.color) + '">' + esc(i.name) + '</b></button>';
      }).join('') || '<p class="mail-empty">Пусто</p>') + '</div>';
  }
  /* Кнопка и строка внизу: при наборе чисел меняются только они, поле под пальцем остаётся. */
  function mailFoot(say) {
    const d = mailDialog, box = S.hero.mail || [], act = d.querySelector('[data-mail-act]'), why = mailTab === 'send' ? mailWhy() : '';
    act.hidden = mailTab === 'send' ? !mailOthers().length : box.length < 2; act.disabled = !!why; act.dataset.mailAct = mailTab;
    MOTION.patch(act, mailTab === 'send' ? 'Отправить <span>' + moneyHtml(MAIL.COST) + '</span>' : 'Взять всё');
    d.querySelector('.mail-say').textContent = vendorSavePending ? 'Не сохранено' : say || MAIL_WHY[why] || '';
    MOTION.patch(d.querySelector('.mail-purse'), '<span>' + moneyHtml(S.money) + '</span><span>' + stonesHtml(tavOf().st) + '</span>');
  }
  function mailDraw(say) {
    const d = mailDialog, body = d.querySelector('.mail-body'), bag = body.querySelector('.mail-bag'), top = [body.scrollTop, bag ? bag.scrollTop : 0], others = mailOthers(), n = (S.hero.mail || []).length;
    if (!others.some(function (h) { return h.id === mailDraft.to; })) mailDraft.to = others.length ? others[0].id : '';
    if (!mailItem()) { mailDraft.id = 0; mailDraft.n = ''; }
    body.classList.toggle('mail-send', mailTab === 'send' && others.length > 0); body.classList.toggle('mail-box', mailTab === 'in'); MOTION.patch(body, mailTab === 'send' ? mailSendHtml() : mailInHtml(), '.mail-letter');
    body.scrollTop = top[0]; if (body.querySelector('.mail-bag')) body.querySelector('.mail-bag').scrollTop = top[1];
    d.querySelectorAll('[data-mail-tab]').forEach(function (b) { const on = b.dataset.mailTab === mailTab; b.setAttribute('aria-selected', String(on)); b.textContent = b.dataset.mailTab === 'send' ? 'Отправить' : 'Входящие' + (n ? ' · ' + n : ''); });
    mailFoot(say); mailBadge();
  }
  function mailSend() {
    if (!retryVendorSave() || mailWhy()) { mailDraw(); return; }
    const hero = S.hero, p = mailParcel(), to = mailOthers().find(function (h) { return h.id === mailDraft.to; });
    S.money -= p.money + MAIL.COST; tavOf().st -= p.stones; if (p.n) takeInventoryItem(hero, p.id, p.n);
    to.mail = MAIL.put(to.mail, hero.name, p);
    mailDraft = mailBlank(to.id); tradeSave(); mailDraw('Отправлено');
  }
  /* Взять письма: no — одно, без него — все. */
  function mailTake(no) {
    if (!retryVendorSave()) { mailDraw(); return; }
    const hero = S.hero, letters = (hero.mail || []).filter(function (l) { return !no || l.no === no; }); if (!letters.length) { mailDraw(); return; }
    mailGot = []; let coins = 0;
    letters.forEach(function (l) {
      if (l.n && !addInventoryItem(hero, l.id, l.n)) return; /* вещь не легла в сумку — письмо остаётся целым */
      S.money += l.money; tavOf().st += l.stones; coins += l.money + l.stones; if (l.n) mailGot.push({ item: suffixItem(l.id), count: l.n });
      hero.mail = MAIL.drop(hero.mail, l.no);
    });
    tradeSave();
    if (coins) spellSound('mail', 'coin'); if (mailGot.length) spellSound('mail', 'item'); /* как в Classic: монеты и вещь в сумку; письма разом звучат один раз */
    mailDraw(); mailDialog.querySelector('.mail-body').scrollTop = 0;
  }
  function mailAll(key) {
    if (key === 'stones') { mailDraft.stones = String(tavOf().st || ''); return; }
    const parts = moneyParts(Math.max(0, S.money - MAIL.COST)); MAIL_COINS.forEach(function (c, i) { mailDraft[c[0]] = String(parts[i] || ''); });
  }
  function mailWindow() {
    const d = document.createElement('dialog'); d.id = 'mail'; d.className = 'ui-win'; d.setAttribute('aria-label', 'Почта');
    d.innerHTML = '<strong class="ui-title">Почта</strong><button type="button" class="ui-close" data-mail-close aria-label="Закрыть"></button><div class="mail-in"><div class="mail-tabs" role="tablist">' +
      ['in', 'send'].map(function (k) { return '<button type="button" class="ui-tab" role="tab" data-mail-tab="' + k + '"></button>'; }).join('') + '</div><div class="mail-body"></div>' +
      '<div class="mail-foot"><span class="mail-say" role="status"></span><span class="mail-purse"></span><button type="button" class="btn" data-mail-act="in"></button></div></div>';
    document.body.append(d);
    d.addEventListener('click', function (ev) {
      const at = function (x) { const b = ev.target.closest('[data-mail-' + x + ']'); return b && !b.disabled ? b : null; }, tab = at('tab'), take = at('take'), item = at('item'), all = at('all'), act = at('act');
      if (at('close')) d.close();
      else if (tab) { mailTab = tab.dataset.mailTab; mailGot = []; mailDraw(); d.querySelector('.mail-body').scrollTop = 0; MOTION.turn(d.querySelector('.mail-body')); }
      else if (take) mailTake(+take.dataset.mailTake);
      else if (all) { mailAll(all.dataset.mailAll); mailDraw(); d.querySelector('[data-mail-all="' + all.dataset.mailAll + '"]').focus({ preventScroll: true }); }
      else if (item) {
        const id = +item.dataset.mailItem, on = id !== mailDraft.id; mailDraft.id = on ? id : 0; mailDraft.n = on ? String(tradePart(S.hero, mailItem())) : '';
        mailDraw(); d.querySelector('[data-mail-item="' + id + '"]').focus({ preventScroll: true });
      }
      else if (act) { if (act.dataset.mailAct === 'send') mailSend(); else mailTake(0); }
    });
    d.addEventListener('input', function (ev) {
      const e = ev.target, key = e.dataset.mailField; if (!key) return;
      const text = e.value.replace(/\D/g, ''); if (text !== e.value) e.value = text;
      mailDraft[key] = text; mailFoot();
    });
    d.addEventListener('change', function (ev) { if (ev.target.matches('[data-mail-to]')) { mailDraft.to = ev.target.value; mailFoot(); } });
    return d;
  }
  function mailOpen() { townOpen('Почта', mailShow); }
  function mailShow() {
    mailDialog = mailDialog || mailWindow(); mailDraft = mailBlank(mailDraft.to); mailGot = []; mailTab = S.hero.mail ? 'in' : 'send';
    soundReady('mail');
    if (!mailDialog.open) { navIn(mailDialog, true); windowSound(mailDialog, 'bagOpen', 'sheetClose'); mailDialog.showModal(); } mailDraw();
  }
