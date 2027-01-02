import sys,math
from concurrent.futures import ProcessPoolExecutor as P
# wing, x, y, floor z, distance (server places of the bosses and halls)
B={'gy':[('thalnos','gy',1820,1416,-7,14),('yard','gy',1795,1310,18,34),('vishas','gy',1785,1120,7,14)],
   'lib':[('doan','lib',148,-428,18,16),('loksey','lib',121,-259,18,18),('hall','lib',262,-370,20,24)],
   'arm':[('herod','arm',1965,-431,6,24),('armory','arm',1875,-395,18,24),('gate','arm',1776,-395,8,24)],
   'cath':[('nave','cath',1130,1399,30,36),('yard2','cath',1030,1399,27,30),('front','cath',920,1399,18,34)]}
def go(L):
    import shot;shot.shots(L);return 1
def cam(s,x,y,z,r,ang,w,h,fov,up=6,look=3): a=math.radians(ang);return dict(s=s,w=w,h=h,fov=fov,eye=(x+r*math.cos(a),y+r*math.sin(a),z+up),at=(x,y,z+look),fd=0.008)
if __name__=='__main__':
    L=[[(f'try/{n}-{a}.png',cam(s,x,y,z,r,a,400,225,62)) for n,s,x,y,z,r in v for a in (0,90,180,270)] for v in B.values()]
    with P(4) as e:list(e.map(go,L))
    from PIL import Image,ImageDraw
    N=[t for v in B.values() for t in v];W=Image.new('RGB',(1600,228*len(N)));D=ImageDraw.Draw(W)
    for i,t in enumerate(N):
        for j,a in enumerate((0,90,180,270)):W.paste(Image.open(f'try/{t[0]}-{a}.png'),(j*400,i*228));D.text((j*400+5,i*228+5),f'{t[0]} {a}',fill='yellow')
    W.save('try.png')
