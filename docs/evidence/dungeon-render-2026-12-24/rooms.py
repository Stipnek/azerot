# комнаты Тюрьмы: камера «от входа вглубь» (in) и «из глубины ко входу» (out), телефон и ПК
import math,sys,os
import shot
CELL={'targorr':((-160,0),(-1,0),-26.2),'ward':((-168,-135.5),(-15,-27.6),-34.5),'kam':((-143,72),(-14,5.2),-35.2),'thredd':((-90.4,134),(6.6,13),-34.5),'bruegal':((-150,-43.4),(-14,1),-35.2)}
HALL={'hall':((-68,0),(-150,0),-26.2),'north':((-131,-40),(-141,-88),-35.2),'south':((-131,40),(-116,88),-35.2),'hamhock':((-117,92),(-96,118),-35.1)}
def views(small=1):
    out=[]
    for n,(c,a,z) in CELL.items():
        L=math.hypot(*a);a=(a[0]/L,a[1]/L);s=(-a[1],a[0])
        for t,b,side in (('in',-13,3),('in2',-13,-5),('out',12.5,5),('out2',12.5,-5)):
            e=(c[0]+a[0]*b+s[0]*side,c[1]+a[1]*b+s[1]*side);d=-1 if b>0 else 1
            at=(c[0]+a[0]*6*d-s[0]*side*.5,c[1]+a[1]*6*d-s[1]*side*.5)
            out.append((n,t,(*e,z+5.2),(*at,z+2)))
    for n,(e,at,z) in HALL.items(): out.append((n,'fwd',(*e,z+5.2),(*at,z+1.5)));out.append((n,'back',(*at,z+5.2),(*e,z+1.5)))
    return out
if __name__=='__main__':
    from PIL import Image,ImageDraw
    os.makedirs('try',exist_ok=True);V=views();L=[]
    for n,t,e,a in V:
        L.append((f'try/{n}-{t}-pc.png',dict(w=480,h=270,fov=58,eye=e,at=a)));L.append((f'try/{n}-{t}-ph.png',dict(w=180,h=400,fov=75,eye=e,at=a)))
    from concurrent.futures import ProcessPoolExecutor as P
    shot.shots(L)
    W=Image.new('RGB',(4*670,7*405));k=0;D=ImageDraw.Draw(W)
    for n,t,_,_ in V:
        x,y=k%4*670,k//4*405;W.paste(Image.open(f'try/{n}-{t}-pc.png'),(x,y));W.paste(Image.open(f'try/{n}-{t}-ph.png'),(x+484,y));D.text((x+8,y+280),n+' '+t,fill='yellow');k+=1
    W.save('try.png')
