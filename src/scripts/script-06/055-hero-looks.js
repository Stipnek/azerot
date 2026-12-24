  /* Внешность героя (владелец 2026-12-24: «выбрать, как выглядит герой, и потом менять, когда надоест»). Картинки — галерея классических
     комплектов (script-08): раса, класс, пол, пять образов; figure — вырезанная фигура (scripts/build_hero_looks.py). Только вид: на бой и вещи не влияет.
     hero.gender — пол, выбранный при создании; hero.look — '<пол>-<номер образа>'. Герой без пола (созданный раньше) листает все десять.
     Файл стоит до загрузки сохранений (060): cleanChar зовёт cleanLook сразу, списки должны быть уже объявлены. */
  var heroFigures;
  const LOOK_GENDERS=['male','female'],LOOK_SETS=['Классика 1','Классика 2','T1','T2','T3'];
  function heroLooks(h){
    if(!heroFigures){
      const data=document.getElementById('looks-look-data');heroFigures={};
      (data?JSON.parse(data.textContent).assets:[]).forEach(a=>{const set=LOOK_SETS.indexOf(a.set);if(a.figure&&set>=0)heroFigures[[a.race,a.cls,a.gender,set+1].join('-')]=a.figure;});
    }
    const out=[];
    LOOK_GENDERS.filter(g=>!h.gender||h.gender===g).forEach(g=>LOOK_SETS.forEach((_,n)=>{const src=heroFigures[[h.race,h.cls,g,n+1].join('-')];if(src)out.push({id:g+'-'+(n+1),src,title:(g==='male'?'Герой':'Героиня')+', образ '+(n+1)});}));
    return out;
  }
  function heroLookAt(h,looks){return Math.max(0,looks.findIndex(l=>l.id===h.look));}
  function setHeroLook(h,look){h.look=look.id;}
  /* Поля сохранения: незнакомое значение отбрасывается, старое сохранение остаётся без полей. */
  function cleanLook(h){const out={};if(LOOK_GENDERS.includes(h.gender))out.gender=h.gender;const m=/^(male|female)-[1-5]$/.exec(h.look||'');if(m&&(!out.gender||m[1]===out.gender))out.look=h.look;return out;}
