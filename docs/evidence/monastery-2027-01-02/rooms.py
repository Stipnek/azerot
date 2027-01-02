from concurrent.futures import ProcessPoolExecutor as P
import math,sys
def go(a):
    import shot;shot.shots(a)
def cam(s,x,y,z,r,ang,up=7,look=3,fov=70,gain=2.2):
    a=math.radians(ang);return dict(s=s,w=400,h=225,fov=fov,eye=(x+r*math.cos(a),y+r*math.sin(a),z+up),at=(x,y,z+look),fd=.006,gain=gain,fog=0x0a1210 if s=='gy' else 0x05070c)
B=[('chamber','gy',1756,1136,7,16),('vishas','gy',1787,1124,7,13),('yard','gy',1780,1270,18,28),('alley','gy',1800,1325,18,26),('crypt','gy',1781,1415,0,14),('thalnos','gy',1820,1417,-8,14),('grave','gy',1750,1310,18,20),('grave2','gy',1849,1344,18,20),
 ('gate','lib',222,-229,19,18),('kennel','lib',183,-268,19,18),('loksey','lib',121,-259,18,18),('gallery','lib',250,-318,19,18),('reading','lib',262,-378,20,16),('stacks','lib',225,-425,19,20),('doan','lib',148,-428,18,18)]
if __name__=='__main__':
    J=[[(f'try/{n}-{a}.png',cam(s,x,y,z,r,a)) for a in range(0,360,60)] for n,s,x,y,z,r in B]
    with P(4) as e:list(e.map(go,J))
    from PIL import Image,ImageDraw
    for part in (0,1):
        N=B[part*8:part*8+8];W=Image.new('RGB',(6*330,186*len(N)));D=ImageDraw.Draw(W)
        for i,t in enumerate(N):
            for j,a in enumerate(range(0,360,60)):W.paste(Image.open(f'try/{t[0]}-{a}.png').resize((330,186)),(j*330,i*186));D.text((j*330+4,i*186+4),f'{t[0]} {a}',fill='yellow')
        W.save(f'rooms{part}.png')
