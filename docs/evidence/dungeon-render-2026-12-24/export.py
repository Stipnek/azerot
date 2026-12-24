import struct,json,io,sys
from concurrent.futures import ThreadPoolExecutor as T
from PIL import Image
from get import get
from info import chunks
O='out/'
r=dict(chunks(get(108631)));tex=set();col=lambda b:[b[2],b[1],b[0],b[3]]
mats=[]
for i in range(len(r['MOMT'])//64):
    m=struct.unpack_from('<16I',r['MOMT'],i*64);mats.append({'flags':m[0],'blend':m[2],'tex':m[3]});tex.add(m[3])
groups=[]
for n in range(26):
    d=dict(chunks(get(108632+n)));b=d['MOGP'];c={}
    for t,x in chunks(b,68): c.setdefault(t,x)
    g={'v':struct.unpack('<%df'%(len(c['MOVT'])//4),c['MOVT']),'uv':struct.unpack('<%df'%(len(c['MOTV'])//4),c['MOTV']),'i':struct.unpack('<%dH'%(len(c['MOVI'])//2),c['MOVI']),'c':list(c['MOCV']),
       'b':[]}
    for k in range(len(c['MOBA'])//24):
        s,cnt,mn,mx,fl,mat=struct.unpack_from('<IHHHBB',c['MOBA'],k*24+12);
        if fl&2: mat=struct.unpack_from('<H',c['MOBA'],k*24+10)[0]
        g['b'].append([s,cnt,mat])
    g['v']=[round(x,3) for x in g['v']];g['uv']=[round(x,4) for x in g['uv']];groups.append(g)
ids=struct.unpack('<%dI'%(len(r['MODI'])//4),r['MODI']);dood=[]
for i in range(len(r['MODD'])//40):
    a=struct.unpack_from('<I8f4B',r['MODD'],i*40);dood.append({'m':ids[a[0]&0xffffff],'p':a[1:4],'q':a[4:8],'s':a[8],'c':[a[11],a[10],a[9],a[12]]})
models={}
def m2(f):
    d=get(f);C=dict(chunks(d)) if d[:4]=='12DM'.encode() or d[:4]==b'MD21' else None
    if C is None: C={}; 
    i=0;C={}
    while i+8<=len(d):
        t=d[i:i+4].decode('latin1');n=struct.unpack_from('<I',d,i+4)[0];C[t]=d[i+8:i+8+n];i+=8+n
    h=C['MD21'];nv,ov=struct.unpack_from('<2I',h,60);u=lambda o:struct.unpack_from('<2I',h,o)
    sk=get(struct.unpack_from('<I',C['SFID'],0)[0]);tx=struct.unpack('<%dI'%(len(C.get('TXID',b''))//4),C.get('TXID',b''))
    V=[struct.unpack_from('<3f4B4B3f4f',h,ov+48*k) for k in range(nv)]
    a=struct.unpack_from('<11I',sk,4);lut=struct.unpack_from('<%dH'%a[0],sk,a[1]);tri=struct.unpack_from('<%dH'%a[2],sk,a[3])
    nm,om=u(112);nt,ot=u(128) # renderflags, texture lookup
    fl=[struct.unpack_from('<2H',h,om+4*k) for k in range(nm)];tl=struct.unpack_from('<%dH'%nt,h,ot)
    out=[]
    for k in range(a[8]):
        q=struct.unpack_from('<BbHHHhHHHHHHH',sk,a[9]+24*k);sm=struct.unpack_from('<10H',sk,a[7]+48*q[3]);st=sm[4]+(sm[1]<<16);out.append({'i':[lut[x] for x in tri[st:st+sm[5]]],'t':tx[tl[q[9]]] if tx and q[9]<len(tl) and tl[q[9]]<len(tx) else 0,'f':fl[q[6]][0],'blend':fl[q[6]][1],'layer':q[7]})
    return f,{'v':[round(x,4) for w in V for x in w[:3]],'n':[round(x,3) for w in V for x in w[11:14]],'uv':[round(x,4) for w in V for x in w[14:16]],'b':out}
use=sorted({x['m'] for x in dood})
def safe(f):
    try: return m2(f)
    except Exception as e: print('M2',f,repr(e));return f,None
with T(4) as e:
    for f,m in e.map(safe,use):
        if m: models[f]=m;tex|={b['t'] for b in m['b'] if b['t']};print(f,len(m['v'])//3,[(b['t'],b['blend'],b['f']) for b in m['b']],sum(x['m']==f for x in dood))
def png(t):
    try: im=Image.open(io.BytesIO(get(t))).convert('RGBA');im.save(f'{O}{t}.png');return t,im.size
    except Exception as x: return t,repr(x)
with T(4) as e: print(list(e.map(png,tex)))
L=[struct.unpack_from('<4B4B10f',r['MOLT'],i*48) for i in range(97)]
json.dump({'mats':mats,'groups':groups,'dood':dood,'models':models,'lights':[{'c':[x[6],x[5],x[4]],'p':x[8:11],'i':x[11]} for x in L]},open(O+'scene.json','w'))
print(L[:3])
