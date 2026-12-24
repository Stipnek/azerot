  /* Внешность героя (владелец 2026-12-24: «выбрать, как выглядит герой, и потом менять, когда надоест»). Картинки — галерея классических
     комплектов (script-08): раса, класс, пол, пять образов; figure — вырезанная фигура (scripts/build_hero_looks.py). Только вид: на бой и вещи не влияет.
     hero.gender — пол, выбранный при создании; hero.look — '<пол>-<номер образа>'. Герой без пола (созданный раньше) листает все десять.
     Файл стоит до загрузки сохранений (060): cleanChar зовёт cleanLook сразу, списки должны быть уже объявлены. */
  var heroFigures;
  const LOOK_GENDERS=['male','female'],LOOK_SETS=['Классика 1','Классика 2','T1','T2','T3'];
  function heroLooks(h){
    if(!heroFigures){
      const data=document.getElementById('looks-look-data');if(!data)return []; /* страница ещё грузится: галерея стоит после этого скрипта */
      heroFigures={};
      JSON.parse(data.textContent).assets.forEach(a=>{const set=LOOK_SETS.indexOf(a.set);if(a.figure&&set>=0)heroFigures[[a.race,a.cls,a.gender,set+1].join('-')]=a.figure;});
    }
    const out=[];
    LOOK_GENDERS.filter(g=>!h.gender||h.gender===g).forEach(g=>LOOK_SETS.forEach((_,n)=>{const src=heroFigures[[h.race,h.cls,g,n+1].join('-')];if(src)out.push({id:g+'-'+(n+1),src,title:(g==='male'?'Герой':'Героиня')+', образ '+(n+1)});}));
    return out;
  }
  function heroLookAt(h,looks){return Math.max(0,looks.findIndex(l=>l.id===h.look));}
  function setHeroLook(h,look){h.look=look.id;}
  /* Фигура героя со стрелками: одна для окна экипировки (360), создания и выбора героя (250). change(образ, сторона) — нажата стрелка; без change — только фигура. */
  function heroLookBox(h,change,label){
    const looks=heroLooks(h),at=heroLookAt(h,looks),box=document.createElement('div');box.className='az-look';
    if(!looks.length)return box;
    const turn=change&&looks.length>1;
    box.innerHTML='<img alt="'+esc(looks[at].title)+'" src="'+esc(looks[at].src)+'" decoding="async">'+(turn?'<span class="az-look-n" role="status">'+(label?'<span>'+label+' </span>':'')+(at+1)+' / '+looks.length+'</span>':'');
    if(turn)[[-1,'prev','Предыдущая внешность'],[1,'next','Следующая внешность']].forEach(([step,cls,name])=>{const b=document.createElement('button');b.type='button';b.className='az-look-btn '+cls;b.setAttribute('aria-label',name);b.onclick=()=>change(looks[(at+step+looks.length)%looks.length],cls);box.append(b);});
    return box;
  }
  /* Поля сохранения: незнакомое значение отбрасывается, старое сохранение остаётся без полей. */
  function cleanLook(h){const out={};if(LOOK_GENDERS.includes(h.gender))out.gender=h.gender;const m=/^(male|female)-[1-5]$/.exec(h.look||'');if(m&&(!out.gender||m[1]===out.gender))out.look=h.look;return out;}
