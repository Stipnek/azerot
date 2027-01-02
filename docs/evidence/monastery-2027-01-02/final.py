# Комнаты Кладбища и Библиотеки: <папка вывода>/<комната>-{phone,pc}.webp
from concurrent.futures import ProcessPoolExecutor as P
import math,sys
from rooms import cam
R={'smg_chamber':('gy',1756,1136,7,16,60),'smg_vishas':('gy',1787,1124,7,13,180),'smg_yard':('gy',1780,1270,18,28,60),'smg_alley':('gy',1800,1325,18,26,240),'smg_crypt':('gy',1781,1415,0,12,300),'smg_thalnos':('gy',1820,1417,-8,14,180),'smg_fallen':('gy',1849,1344,18,20,180),
 'sml_gate':('lib',222,-229,19,18,0),'sml_kennel':('lib',183,-268,19,18,60),'sml_loksey':('lib',121,-259,18,11,60),'sml_gallery':('lib',250,-318,19,18,300),'sml_reading':('lib',262,-378,20,16,60),'sml_stacks':('lib',225,-425,19,20,0),'sml_doan':('lib',148,-428,18,18,180)}
def go(a):
    import shot;shot.shots(a)
if __name__=='__main__':
    only=sys.argv[1:];J=[]
    for k,(s,x,y,z,r,a) in R.items():
        if only and k not in only: continue
        for n,w,h,f in (('phone',412,915,80),('pc',1280,720,66)):
            J.append([(f'try/{k}-{n}.png',dict(cam(s,x,y,z,r,a,fov=f),w=w*2,h=h*2))])
    with P(4) as e:list(e.map(go,J))
