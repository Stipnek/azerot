# Комнаты Оружейной и Собора: <папка вывода>/<комната>-{phone,pc}.webp
from concurrent.futures import ProcessPoolExecutor as P
import sys
from rooms import cam
R={'sma_barracks':('arm',1645,-383,18.8,14,0),'sma_parade':('arm',1717,-363,19,17,180),'sma_hall':('arm',1776,-395,8,15,60),'sma_cannon':('arm',1846,-403,19,12,310),'sma_racks':('arm',1803,-420,8,15,120),'sma_steps':('arm',1926,-425,18,12,90),'sma_herod':('arm',1965,-432,6,18,120),
 'smc_court':('cath',890,1370,19,20,60),'smc_fountain':('cath',926,1378,18.5,20,20),'smc_porch':('cath',1040,1400,27,16,180),'smc_leftnave':('cath',1096,1424,30,15,180),'smc_rightnave':('cath',1107,1376,30,15,180),'smc_sacristy':('cath',1136,1455,30,12,285),'smc_mograine':('cath',1150,1398,33,18,0),'smc_fairbanks':('cath',1157,1352,30,10,0)}
def go(a):
    import shot;shot.shots(a)
if __name__=='__main__':
    only=sys.argv[1:];J=[]
    for k,(s,x,y,z,r,a) in R.items():
        if only and k not in only: continue
        for n,w,h,f in (('phone',412,915,80),('pc',1280,720,66)):
            J.append([(f'try/{k}-{n}.png',dict(cam(s,x,y,z,r,a,fov=f),w=w*2,h=h*2))])
    with P(4) as e:list(e.map(go,J))
