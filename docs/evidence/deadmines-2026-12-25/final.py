import sys,math,shot
from sheet import L,R
def ring(n,k,r=None,h=3.6,lk=1.8,c=None):
    (x,y,z),r0=R[n];r=r or r0;a=k*math.pi/4
    if c: x,y=c
    return (x+r*math.cos(a),y+r*math.sin(a),z+h),(x-4*math.cos(a),y-4*math.sin(a),z+lk)
def B(x,y,z,k,r,h,up): a=k*math.pi/4;return (x+r*math.cos(a),y+r*math.sin(a),z+h),(x-2*math.cos(a),y-2*math.sin(a),z+up)
# комната: камера, цель
CAM={'dm_mine':((-56.5,-373.5,59.3),(-79,-392,57.3)),'dm_rhahk':B(-191.7,-453.2,54.6,2,18,5,1.5),'dm_johnson':ring('johnson',6),'dm_sneed':ring('sneed',2),'dm_gilnid':ring('gilnid',0),'dm_tunnel':ring('tunnel',7),
'dm_mast':B(-285,-535,49.5,2,14,4,1.5),'dm_deck':B(-85,-786,17.5,4,14,4,1.5),
'dm_smite':B(-22.8,-797.3,20.4,1,17,6,1.5),'dm_green':ring('green',0),'dm_cookie':ring('cookie',4,r=8),'vancleef':ring('vancleef',4)}
# телефон: своя цель, где главное стоит сбоку от середины кадра ПК
PHONE={'dm_mast':((-285,-521,53.5),(-288,-537,51)),'dm_deck':((-99,-786,21.5),(-83,-789.5,19)),'dm_tunnel':ring('tunnel',6),'dm_green':(ring('green',0)[0],(-79,-823,43.6))}
if __name__=='__main__':
    J=[]
    for n in sys.argv[1:]:
        e,a=CAM[n];f,b=PHONE.get(n,(e,a));J+=[(f'fin/{n}-pc.png',dict(w=2560,h=1440,fov=58,eye=e,at=a,**L)),(f'fin/{n}-phone.png',dict(w=824,h=1830,fov=68,eye=f,at=b,**L))]
    shot.shots(J)
