from concurrent.futures import ProcessPoolExecutor as P
import math
def go(a):
    import shot;shot.shots([a])
def c(s,e,at,fov=62,gain=2): return dict(s=s,w=1120,h=560,fov=fov,eye=e,at=at,fd=0.006,gain=gain,fog=0x0a1210 if s=='gy' else 0x05070c)
L=[('w-gy.png',c('gy',(1795,1262,25),(1795,1330,24),55,2.6)),('w-gy2.png',c('gy',(1795,1236,27),(1795,1330,26),50,2.6)),
('w-lib.png',c('lib',(131.5,-428,25),(160,-428,22),62)),('w-arm.png',c('arm',(1944,-431,24),(1975,-431,14),66)),('w-arm2.png',c('arm',(1986,-431,16),(1955,-431,14),66)),('w-cath.png',c('cath',(1092,1399,36),(1140,1399,34),56)),('w-cath2.png',c('cath',(1080,1399,37),(1140,1399,35),50))]
if __name__=='__main__':
    with P(4) as e:list(e.map(go,L))
    from PIL import Image
    W=Image.new('RGB',(1120,4*280))
    for i,(n,_) in enumerate(L):W.paste(Image.open(n).resize((560,280)),(i%2*560,i//2*280))
    W.save('fin.png')
