  tavernServices();
  /* Владелец, 27 ноября: на широком экране без выбранного задания журнал сжимался до двух строк, а под ним стояла плашка «Приключения в Азероте».
     Теперь журнал занимает всю правую колонку, пока задание не выбрано; плашка не показывается. Телефон не затронут. */
  (function () {
    if (document.getElementById('az-desk-journal')) return;
    const st = document.createElement('style'); st.id = 'az-desk-journal';
    st.textContent = '@media (min-width:1000px) and (min-height:600px){body.navon #w-map:has(#qsheet[hidden]) .journal{grid-row:1 / 3}body.navon #w-map .az-desktop-guide{display:none!important}}';
    document.head.append(st);
  })(); mountFreeDeadmines();
  S.chars.forEach(fixHeroPlace);if(S.enc&&!QUESTS.some(q=>q.k===S.enc))S.enc='kobold_camp';
