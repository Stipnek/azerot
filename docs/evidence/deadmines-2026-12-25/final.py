import sys,math,shot
from sheet import L,R
def ring(n,k,r=None,h=3.6,lk=1.8,c=None):
    (x,y,z),r0=R[n];r=r or r0;a=k*math.pi/4
    if c: x,y=c
    return (x+r*math.cos(a),y+r*math.sin(a),z+h),(x-4*math.cos(a),y-4*math.sin(a),z+lk)
def B(x,y,z,k,r,h,up): a=k*math.pi/4;return (x+r*math.cos(a),y+r*math.sin(a),z+h),(x-2*math.cos(a),y-2*math.sin(a),z+up) if up else (x,y,z)
# комната: камера, цель. Пол занимает низ кадра на всю ширину: там стоят фигуры боя (ПК — 60–80% высоты, телефон — 45–85%).
CAM={'dm_mine':B(-65,-380,55.5,0,13,8,0),'dm_rhahk':B(-191.7,-453.2,54.6,2,18,5,1.5),'dm_johnson':ring('johnson',6),'dm_sneed':ring('sneed',2),'dm_gilnid':B(-205.7,-579,21,7,17,6,0),'dm_tunnel':B(-136,-595,17.5,1,10,7,0),
'dm_mast':B(-285,-530,49.5,0,13,7,0),'dm_deck':((-99,-784.5,21),(-84,-789,17.5)),
'dm_smite':B(-22.8,-797.3,20.4,4.5,7,5,0),'dm_green':ring('green',0),'dm_cookie':ring('cookie',4,r=8),
'vancleef':((-52,-820,46.5),(-75,-820,41))} # ван Клифа выводят на палубу: бой снаружи, его каюта позади (владелец 2026-12-31)
PHONE={'dm_gilnid':B(-205.7,-579,21,7,17,10,0),'dm_mast':((-275.8,-520.8,56.5),(-284,-534,49.5)),'dm_deck':((-99,-784.5,22),(-86,-785,16)),'dm_smite':((-22.8,-807.3,27.4),(-26,-797.3,20.4)),'dm_green':(ring('green',0)[0],(-79,-823,43.6))}
if __name__=='__main__':
    J=[]
    for n in sys.argv[1:]:
        e,a=CAM[n];f,b=PHONE.get(n,(e,a));J+=[(f'fin/{n}-pc.png',dict(w=2560,h=1440,fov=58,eye=e,at=a,**L)),(f'fin/{n}-phone.png',dict(w=824,h=1830,fov=68,eye=f,at=b,**L))]
    shot.shots(J)
