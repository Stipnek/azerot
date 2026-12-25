# Бухта: рельеф карты 36 (MCNK) со смешанными текстурами слоёв (MCLY/MCAL) и вода (MH2O) -> out/ter.json, out/ter-<n>.png
import struct,json,io
import numpy as np
from PIL import Image
from get import get
def ch(d,i=0):
    while i+8<=len(d):
        t=d[i:i+4][::-1].decode('latin1');n=struct.unpack_from('<I',d,i+4)[0];yield t,d[i+8:i+8+n];i+=8+n
C=33.333333;U=C/8;O=(-60,-820);RAD=210;N=512
def alpha(b,fl,big):
    if fl&0x200:
        o=[];i=0
        while len(o)<4096:
            c=b[i];n=c&127
            if c&128: o+=[b[i+1]]*n;i+=2
            else: o+=b[i+1:i+1+n];i+=1+n
        a=np.array(o[:4096],float)
    elif big: a=np.frombuffer(b[:4096],np.uint8).astype(float)
    else:
        x=np.frombuffer(b[:2048],np.uint8);a=np.stack([x&15,x>>4],1).reshape(-1).astype(float)*17
    a=a.reshape(64,64);return np.asarray(Image.fromarray(a.astype(np.uint8)).resize((N,N),Image.BICUBIC)).astype(float)/255
w=dict(ch(get(780605)));big=bool(struct.unpack_from('<I',w['MPHD'])[0]&0x84);T={};out=[];wat=[]
def tex(i):
    if i not in T: T[i]=np.tile(np.asarray(Image.open(io.BytesIO(get(i))).convert('RGB').resize((N//8*2,N//8*2),Image.LANCZOS)),(4,4,1)).astype(float)
    return T[i]
for tx,ty in ((33,31),(33,32),(32,32),(34,32),(34,31),(32,31)):
    ids=struct.unpack_from('<8I',w['MAID'],(ty*64+tx)*32);root=[(t,c) for t,c in ch(get(ids[0]))];tc=dict((t,c) for t,c in ch(get(ids[3])) if t!='MCNK');tm=[c for t,c in ch(get(ids[3])) if t=='MCNK']
    did=struct.unpack('<%dI'%(len(tc['MDID'])//4),tc['MDID']) if 'MDID' in tc else ()
    m=[c for t,c in root if t=='MCNK']
    for k,c in enumerate(m):
        p=struct.unpack_from('<3f',c,104);cx,cy=p[0]-C/2,p[1]-C/2
        if abs(cx-O[0])>RAD or abs(cy-O[1])>RAD: continue
        s=dict(ch(c[128:]));h=struct.unpack('<145f',s['MCVT']);nr=np.frombuffer(s['MCNR'][:435],np.int8)/127;hole=struct.unpack_from('<H',c,60)[0]
        if max(h)+p[2]<-45: continue
        V=[];X=[];uv=[];j=0
        for r in range(17):
            o=r%2
            for q in range(9-o): V+=[round(p[0]-r*U/2,3),round(p[1]-(q+o/2)*U,3),round(p[2]+h[j],3)];uv+=[(q+o/2)/8,r/16];j+=1
        for r in range(8):
            for q in range(8):
                if hole>>(r//2*4+q//2)&1: continue
                a=r*17+q;e=a+9;X+=[a,e,a+1,a+1,e,a+18,a+18,e,a+17,a+17,e,a]
        ly=dict(ch(tm[k]));im=np.zeros((N,N,3))+90
        for i in range(len(ly.get('MCLY',b''))//16):
            t,fl,of,_=struct.unpack_from('<4I',ly['MCLY'],i*16);z=tex(did[t])
            if not i: im=z
            else: a=alpha(ly['MCAL'][of:],fl,big)[...,None];im=im*(1-a)+z*a
        n=len(out);Image.fromarray(im.clip(0,255).astype(np.uint8)).save(f'out/ter-{n}.png')
        col=[b/127 for b in s['MCCV']] if 'MCCV' in s else None
        out.append(dict(v=V,i=X,uv=uv,n=[round(float(x),3) for x in nr],c=col,hole=hole))
    for t,b in root:
        if t!='MH2O': continue
        for k in range(256):
            oi,nl,_=struct.unpack_from('<3I',b,k*12)
            for l in range(nl):
                lt,lv,mn,mx,xo,yo,ww,hh,ex,ov=struct.unpack_from('<2H2f4B2I',b,oi+24*l);p=struct.unpack_from('<3f',m[k],104);wat.append([p[0]-yo*U,p[1]-xo*U,hh*U,ww*U,mn,lt])
json.dump(dict(chunks=out,water=wat),open('out/ter.json','w'));print(len(out),len(wat),sorted({(round(x[4],1),x[5]) for x in wat}),len(T),big,sum(1 for x in out if x['hole']))
