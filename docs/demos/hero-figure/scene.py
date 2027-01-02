"""The trial of 2027-01-02: a night elf druid casts Wrath, Moonfire and Healing Touch. python3 scene.py FILES OUT [frame,frame]"""
import sys,json,os
from figure import *
from PIL import ImageFilter,ImageDraw,ImageFont
from multiprocessing import Pool
R=str(ROOT)+'/';ART=json.load(open(R+'scripts/data/classic-spell-art.json'))['art'];W,H,FPS=824,1100,30;OUT=sys.argv[2]
SH={};FONT='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
def sheet(n):
    if n not in SH:SH[n]=np.array(Image.open(R+'src/assets/spells/%s.webp'%n).convert('RGBA'),np.float32)/255.
    return SH[n]
def cell(n,i):
    a=ART[n];l,t,w,h,sx,sy=a['box'][i];o=np.zeros((a['h'],a['w'],3),np.float32)
    if w:c=sheet(n)[sy:sy+h,sx:sx+w];o[t:t+h,l:l+w]=c[...,:3]*c[...,3:]
    return o
def fx(pic,n,t,x,y,k,loop=False,rot=0,al=1.,far=None):
    """a picture of the game's own sheet, light added, at x,y; k: pixels a yard"""
    a=ART[n];q=t*a['fps'];N=a['n']
    if loop:i=int(q)%N;c=cell(n,i)
    else:
        if q<0 or q>=N-1:return
        i=int(q);c=cell(n,i)*(1-q+i)+cell(n,i+1)*(q-i)
    z=k/a['yard']
    if far is not None:Y=np.arange(a['h'])*z;c=c*np.clip(1-(Y-a['y']*z-far)/(12*z),0,1)[:,None,None]
    im=Image.fromarray((c*255).clip(0,255).astype(np.uint8)).resize((max(1,int(a['w']*z)),max(1,int(a['h']*z))),Image.BICUBIC);cx,cy=a['x']*z,a['y']*z
    if rot:
        m=int(max(im.size)*1.1);b=Image.new('RGB',(2*m,2*m));b.paste(im,(int(m-cx),int(m-cy)));im=b.rotate(rot,Image.BICUBIC);cx=cy=m
    c=np.asarray(im,np.float32)/255.*al;x0,y0=int(x-cx),int(y-cy);h,w=c.shape[:2];X0,Y0,X1,Y1=max(0,x0),max(0,y0),min(W,x0+w),min(H,y0+h)
    if X0<X1 and Y0<Y1:pic[Y0:Y1,X0:X1]+=c[Y0-y0:Y1-y0,X0-x0:X1-x0]
def put(pic,o,x0,y0):
    h,w=o.shape[:2];X0,Y0,X1,Y1=max(0,x0),max(0,y0),min(W,x0+w),min(H,y0+h);o=o[Y0-y0:Y1-y0,X0-x0:X1-x0]
    halo=np.asarray(Image.fromarray((o[...,3]*255).astype(np.uint8)).filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(2.2)),np.float32)[...,None]/255.*.75  # a dark edge: the figure reads on any map
    p=pic[Y0:Y1,X0:X1];p[:]=p*(1-halo);p[:]=p*(1-o[...,3:])+o[...,:3]
def shade(pic,x,y,rx,ry,a=.5):
    Y,X=np.mgrid[0:H,0:W];pic*=(1-a*np.exp(-(((X-x)/rx)**2+((Y-y)/ry)**2)*1.3))[...,None]
def ground(z=1.):
    m=Image.open(R+'src/assets/teldrassil.webp').convert('RGB');w,h=m.size;k=(900 if z==1 else 620);c=m.crop((int(w*.40),int(h*.36),int(w*.40)+int(k*W/H*.55),int(h*.36)+int(k*.55))).resize((W,H),Image.BICUBIC);return np.asarray(c,np.float32)/255.*.5
def track(t,L):  # [(start, animation, loop)] -> the pose now and what it came from
    i=max(k for k in range(len(L)) if L[k][0]<=t);return L[i],L[i-1] if i else None
ELF=[(-9,0,1),(.8,51,1),(2.8,53,0),(3.75,0,1),(5.,53,0),(5.95,0,1),(7.4,52,1),(9.9,54,0),(10.85,0,1)];BEAR=[(-5,0,1),(3.62,9,0),(4.25,0,1),(5.4,9,0),(6.05,0,1)]
def posed(b,t,L):
    a,p=track(t,L);u=(t-a[0])/.16;now=b.local(a[1],(t-a[0])*1000,a[2])
    return b.pose(b.local(p[1],(t-p[0])*1000,p[2]),now,u) if p and u<1 else b.pose(now)
BODY={}
def body(k):
    if k not in BODY:BODY[k]=Body(123040,{11:img(123045)}) if k=='bear' else elf(k=='helm')
    return BODY[k]
def caption(pic,big,small):
    im=Image.fromarray((pic.clip(0,1)*255).astype(np.uint8));d=ImageDraw.Draw(im)
    for t,y,z,c in((big,70,36,'#ffe9b0'),(small,118,23,'#d8d2c0')):
        if t:d.text((W/2,y),t,font=ImageFont.truetype(FONT,z),fill=c,anchor='mm',stroke_width=3,stroke_fill='black')
    return im
def fight(t,z,E,F,who='bare'):
    """z: size of the figures; E, F: where the elf and the bear stand"""
    pic=ground(z).copy();k=175*z;e,b=body(who),body('bear');hand=[];pal=None
    if .8<=t<3.1:pal=(.35,1.1,.25);amp=min(1,(t-.8)*3)*min(1,(3.1-t)/.3)
    elif 5<=t<5.7:pal=(.5,.45,1.2);amp=min(1,(5.7-t)/.5)
    elif 7.4<=t<10.3:pal=(.5,1.1,.3);amp=min(1,(t-7.4)*3)*min(1,(10.3-t)/.3)
    shade(pic,*E,105*z,30*z);shade(pic,*F,130*z,34*z);w,h=int(460*z),int(560*z)
    sb=Shot(int(560*z),int(420*z),k*.66,280*z,330*z,view(14,-128));BB=posed(b,t,BEAR);draw(sb,b,BB);put(pic,sb.out(),int(F[0]-280*z),int(F[1]-330*z));o=F[0]-280*z,F[1]-330*z;mid=sb.at(b.place(BB,34)[:3,3]) if 34 in b.att else sb.at([0,0,1.]);M=(mid[0]+o[0],mid[1]+o[1])
    s=Shot(w,h,k,230*z,490*z,view(14,132));B=posed(e,t,ELF);hands=[s.at(e.place(B,i)[:3,3]) for i in(21,22)]
    draw(s,e,B,[(x,y,95*z,tuple(c*amp for c in pal)) for x,y in hands] if pal else None);put(pic,s.out(),int(E[0]-230*z),int(E[1]-490*z));HN=[(x+E[0]-230*z,y+E[1]-490*z) for x,y in hands]
    for x,y in HN:
        if .8<=t<3.1:fx(pic,'wrath-hands',t-.8,x,y,k,True,0,amp)
        if 7.4<=t<9.9:fx(pic,'nature-hands',t-7.4,x,y,k,True,0,amp)
        fx(pic,'arcane-throw',t-5,x,y,k);fx(pic,'nature-throw',t-9.9,x,y,k)
    a,f=3.12,3.62
    if a<=t<f:
        u=(t-a)/(f-a);x0,y0=np.mean(HN,0);x,y=x0+(M[0]-x0)*u,y0+(M[1]-y0)*u;fx(pic,'green-bolt',t-a,x,y,k,True,-np.degrees(np.arctan2(M[0]-x0,y0-M[1])),1.,float(np.hypot(x-x0,y-y0)))
    fx(pic,'green-hit',t-f,*M,k);fx(pic,'moonfire',t-5.25,F[0],F[1],k*.8);fx(pic,'healing-touch',t-10.15,E[0],E[1],k)
    return pic
def frame(q):
    n,part,t=q
    if part=='turn':
        pic=ground().copy();yaw=180+t/3.2*360;k=175
        for x,who in((215,'bare'),(600,'helm')):
            e=body(who);shade(pic,x,830,115,32);s=Shot(460,640,k*1.1,230,540,view(12,yaw));draw(s,e,e.pose(e.local(0,t*1000)));put(pic,s.out(),x-230,830-540)
        im=caption(pic,'Ночной эльф, друид','модель и комплект «Ярость Бури» из клиента Classic')
    elif part=='cast':
        im=caption(fight(t,1.15,(225,960),(610,560)),'«Гнев»' if .8<=t<4.6 else '«Лунный огонь»' if 5<=t<7.1 else '«Целительное прикосновение»' if 7.4<=t else '','')
    else:im=caption(fight(t,.42,(290,760),(540,430)),'Размер как в бою на телефоне','')
    im.save('%s/%04d.jpg'%(OUT,n),quality=93)
if __name__=='__main__':
    os.makedirs(OUT,exist_ok=True);J=[('turn',i/FPS) for i in range(int(3.2*FPS))]+[('cast',i/FPS) for i in range(int(12.4*FPS))]+[('small',i/FPS) for i in range(int(12*FPS))];J=[(n,)+j for n,j in enumerate(J)]
    if len(sys.argv)>3:J=[J[int(i)] for i in sys.argv[3].split(',')]
    with Pool(4) as p:list(p.imap_unordered(frame,J,4))
