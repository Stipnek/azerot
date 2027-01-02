import sys,os,base64
T=sys.argv[1]
def im(k,mark=-1,caps=None,n=9):
    o=''
    for i in range(n):
        p=f'{T}/{k}_{i}.png'
        if not os.path.exists(p):break
        o+=f'<figure class="{"m" if i==mark else ""}"><img src="data:image/png;base64,{base64.b64encode(open(p,"rb").read()).decode()}">'+(f'<figcaption>{caps[i]}</figcaption>' if caps else '')+'</figure>'
    return o
def card(title,who,src,body,note=''):return f'<section><h3>{title}</h3>'+(f'<p class="w">{who}</p>' if who else '')+f'<div class="r">{body}</div>'+(f'<p class="n">{note}</p>' if note else '')+f'<p class="s">{src}</p></section>'
aura=['вспыхнула','растёт','<b>застывший кадр для боя</b>','гаснет','он же, вид сверху'];
def au(k):
    c=aura;return im(k,2,c)+im(k+'_top',0,[c[4]])
b=['начало','','<b>ярче всего</b>','','гаснет']
h='<h1>Паладин: оригиналы из клиента WoW Classic</h1><p class="lead">Все картинки — модели и текстуры из файлов игры, ничего не дорисовано. Сборка 1.13.0.28211, самая старая Classic на wago.tools. Связь «заклинание → модель» та же и в 1.15.9.71313.</p>'
h+='<h2>1. Ауры: рисунок на полу (в Classic — вспышка 1,4–1,9 с)</h2>'
h+=card('А. Благочестие','заклинание 465','DevotionAura_Base.m2 · файл 165948 · текстуры 165642, 165625, 137243',au('devotion'))
h+=card('Б. Воздаяние','заклинание 7294','RetributionAuraRed_Base.m2 · файл 166708 · текстуры 165642, 165625, 137243',au('retribution'),'Узор тот же, что у Благочестия, цвет другой. Так в Classic.')
h+=card('В. Сосредоточенность','заклинание 19746','MightAura_Impact_Base.m2 · файл 166557 · текстуры 166752, 166234, 165636',au('concentration'))
h+=card('Г. Святость и три сопротивления: тьме, льду, огню','заклинания 20218, 19876, 19888, 19891','ResistanceAura_Base.m2 · файл 166701 · текстуры 165626, 165628, 124242',au('resistance'),'У всех четырёх в Classic один рисунок и один цвет.')
h+='<h2>2. Печати: короткая вспышка 2,8 с, потом ничего</h2>'
h+=card('Д. Все печати одинаковые','праведности 20154, повиновения 20375, воина Света 21082, справедливости 20164, Света 20165, мудрости 20166','InnerFire_Base.m2 · файл 166417 · текстуры 165841, 166418, 167217, 166873, 166749',im('seal',-1,['вспышка у ног','кольцо знаков','поднимается','уходит вверх','гаснет']))
h+='<h2>3. Правосудие: удар по врагу 0,9 с</h2>'
h+=card('Е. Вспышка на враге','заклинание 20271','Holy_ImpactDD_Low_Chest.m2 · файл 166326 · текстуры 166246, 166717, 166977, 166976, 165971',im('judge',-1,['','','','','','искры']),'Одинаковая для любой печати. Летящей печати в Classic нет: сразу вспышка на цели.')
h+=card('Ж. Свет в руках паладина в тот же миг','заклинание 20271','Holy_Precast_Low_Hand.m2 · файл 166336 · текстуры 167218, 166230, 166225',im('judgecast'),'Крупнее остальных в 3 раза. У нас рук у фигурки нет, можно не брать.')
h+='<h2>4. Благословения: вспышка 1,9 с</h2>'
for l,t,w,k,m,f,x in(('З','Могущества','19740','might','SealOfMight',166774,'166722, 166725, 166752, 124242, 165636'),('И','Мудрости и Королей','19742, 20217','wisdom','SealOfWisdom',166781,'165439, 166726, 166752, 137243, 165636'),('К','Спасения и Света','1038, 19977','salvation','SealOfSalvation',166779,'165439, 166725, 166752, 166275, 165636'),('Л','Свободы, Жертвенности и Неприкосновенности','1044, 6940, 20911','fury','SealOfFury',166772,'165439, 166726, 166752, 166668, 165636'),('М','Защиты (перед баблом)','1022','protection','SealOfProtection',166776,'166711, 166725, 166752, 167218, 165636')):
    h+=card(f'{l}. {t}',f'заклинани{"я" if "," in w else "е"} {w}',f'{m}_Impact_Base.m2 · файл {f} · текстуры {x}',im(k,2,b))
h+=card('Н. Свобода: кольцо у ног, пока действует','заклинание 1044','MovementImmunity_Base.m2 · файл 166594 · текстуры 166961, 186195',im('freedomring'))
h+='<h2>5. Баблы: видны всё время действия</h2>'
bb=['появился','раскрылся','<b>держится</b>','<b>держится</b>','гаснет']
h+=card('О. Божественный щит и Божественная защита','заклинания 642, 498 — в Classic одинаковые','DivineShield_Low_Base.m2 · файл 165961 · текстуры 166230, 166963, 166226, 166232, 166850, 166855',im('dshield',-1,bb),'В файле три части: появление 0,7 с, удержание по кругу, исчезновение 1,1 с.')
h+=card('П. Благословение защиты','заклинание 1022','BlessingofProtection_Base.m2 · файл 165700 · текстуры 201177, 166846, 166232, 166961',im('bopbubble',-1,bb))
h+='<h2>Чего в Classic нет</h2><ul><li><b>Постоянного рисунка ауры.</b> Только вспышка. Держать её весь бой — наша переделка: берём кадр оригинала и не гасим.</li><li><b>Своего вида у каждой ауры:</b> 7 аур, 4 рисунка.</li><li><b>Своего вида у каждой печати:</b> один на все.</li><li><b>Своего вида у каждого благословения:</b> 9 благословений, 5 цветов.</li><li><b>Своего вида у правосудия каждой печати</b> и постоянного следа правосудия на враге (20184–20186, 21183): у этих заклинаний эффекта нет.</li><li><b>Снимков или видео для сверки:</b> подходящих не открылось. YouTube из этой среды закрыт, проверить ролик не смог; самый похожий по названию — «WOW CLASSIC: All Classes, Sets &amp; Animations», youtube.com/watch?v=o1gbOAleIJ4, паладин около 20:35. Снимок щита на вики — из позднего дополнения, не Classic.</li></ul>'
h+='<p class="s">Таблицы wago.tools: SpellXSpellVisual → SpellVisualEvent → SpellVisualKitEffect (тип 2) → SpellVisualKitModelAttach → SpellVisualEffectName → файл модели. Файл: wago.tools/api/casc/НОМЕР?version=1.13.0.28211. Частицы случайные, поэтому их точные места в каждой вспышке свои. Рисунки — Blizzard Entertainment.</p>'
css='body{margin:0;background:#14110e;color:#eee3cf;font:17px Inter,"DejaVu Sans",sans-serif;width:1080px;padding:28px;box-sizing:border-box}h1{font-size:34px;margin:0 0 8px;color:#ffd98a}h2{font-size:25px;margin:30px 0 10px;color:#ffd98a}h3{font-size:21px;margin:0}section{background:#1e1914;border-radius:10px;padding:14px 16px;margin:10px 0}p{margin:5px 0;line-height:1.4}.w{color:#cdbfa5}.n{color:#ffcf7d}.s{color:#a89a84;font-size:15px}.r{display:flex;gap:6px;margin:10px 0}figure{margin:0;flex:0 1 196px;min-width:0}figure img{width:100%;display:block;border-radius:6px;box-sizing:border-box;border:2px solid transparent}.m img{border-color:#ffc94d}figcaption{font-size:14px;text-align:center;color:#d8cbb4;min-height:18px;margin-top:3px}li{margin:6px 0;line-height:1.4}'
open(sys.argv[2],'w').write(f'<!doctype html><meta charset=utf-8><style>{css}</style>{h}')
