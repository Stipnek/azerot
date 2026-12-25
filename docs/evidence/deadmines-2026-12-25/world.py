# Мёртвые копи: здания (WMO), предметы (M2) и расстановка из ADT -> out/scene.json в мировых координатах сервера
import struct,json,io,math,os
from concurrent.futures import ThreadPoolExecutor as T
from PIL import Image
from get import get
from info import chunks
O='out/';H=17066.666666666668
P=json.load(open('place.json'))
def rot(ax,a):
    c,s=math.cos(a),math.sin(a);return {'x':[[1,0,0],[0,c,-s],[0,s,c]],'y':[[c,0,s],[0,1,0],[-s,0,c]],'z':[[c,-s,0],[s,c,0],[0,0,1]]}[ax]
def mm(a,b): return [[sum(a[i][k]*b[k][j] for k in range(3)) for j in range(3)] for i in range(3)]
def place(p,r): # MODF/MDDF -> поворот и место в мире (x север, y запад, z вверх)
    m=mm(mm(rot('z',math.radians(r[1]+180)),rot('y',math.radians(r[0]))),rot('x',math.radians(r[2])))
    return m,[H-p[2],H-p[0],p[1]]
def quat(m):
    t=m[0][0]+m[1][1]+m[2][2];w=math.sqrt(max(0,1+t))/2;x=math.copysign(math.sqrt(max(0,1+m[0][0]-m[1][1]-m[2][2]))/2,m[2][1]-m[1][2]);y=math.copysign(math.sqrt(max(0,1-m[0][0]+m[1][1]-m[2][2]))/2,m[0][2]-m[2][0]);z=math.copysign(math.sqrt(max(0,1-m[0][0]-m[1][1]+m[2][2]))/2,m[1][0]-m[0][1]);return [x,y,z,w]
tex=set();F4=lambda b:struct.unpack('<%df'%(len(b)//4),b)
def wmo(f):
    r=dict(chunks(get(f)));n=struct.unpack_from('<I',r['MOHD'],4)[0];ids=struct.unpack_from('<%dI'%n,r['GFID']);mats=[]
    for i in range(len(r['MOMT'])//64):
        m=struct.unpack_from('<16I',r['MOMT'],i*64);mats.append({'flags':m[0],'shader':m[1],'blend':m[2],'tex':m[3]});tex.add(m[3])
    G=[]
    with T(4) as e: raw=list(e.map(get,ids))
    for d in raw:
        b=dict(chunks(d))['MOGP'];c={}
        for t,x in chunks(b,68): c.setdefault(t,x)
        fl=struct.unpack_from('<I',b,8)[0]
        if 'MOVT' not in c or 'MOBA' not in c: continue
        v=F4(c['MOVT']);g={'v':[round(x,3) for x in v],'n':[round(x,3) for x in F4(c['MONR'])],'uv':[round(x,4) for x in F4(c['MOTV'])],'i':struct.unpack('<%dH'%(len(c['MOVI'])//2),c['MOVI']),'c':list(c['MOCV']) if 'MOCV' in c else None,'ext':bool(fl&0x48),'b':[]}
        for k in range(len(c['MOBA'])//24):
            s,cnt,mn,mx,bf,mat=struct.unpack_from('<IHHHBB',c['MOBA'],k*24+12)
            if bf&2: mat=struct.unpack_from('<H',c['MOBA'],k*24+10)[0]
            g['b'].append([s,cnt,mat])
        if 'MLIQ' in c:
            q=struct.unpack_from('<4i3fH',c['MLIQ']);xv,yv=q[0],q[1];hs=[struct.unpack_from('<f',c['MLIQ'],30+8*k+4)[0] for k in range(xv*yv)];g['liq']={'nx':xv,'ny':yv,'p':q[4:7],'h':[round(h,2) for h in hs],'t':list(c['MLIQ'][30+8*xv*yv:30+8*xv*yv+q[2]*q[3]])}
        G.append(g)
    ids=struct.unpack('<%dI'%(len(r['MODI'])//4),r['MODI']) if 'MODI' in r else ();D=[]
    for i in range(len(r.get('MODD',b''))//40):
        a=struct.unpack_from('<I8f4B',r['MODD'],i*40);D.append({'m':ids[a[0]&0xffffff],'p':a[1:4],'q':a[4:8],'s':a[8],'c':[a[11],a[10],a[9],a[12]]})
    return {'mats':mats,'groups':G,'dood':D,'amb':list(r['MOHD'][28:32])}
def m2(f):
    d=get(f);i=0;C={}
    while i+8<=len(d):
        t=d[i:i+4].decode('latin1');n=struct.unpack_from('<I',d,i+4)[0];C[t]=d[i+8:i+8+n];i+=8+n
    h=C['MD21'];nv,ov=struct.unpack_from('<2I',h,60);u=lambda o:struct.unpack_from('<2I',h,o)
    sk=get(struct.unpack_from('<I',C['SFID'],0)[0]);tx=struct.unpack('<%dI'%(len(C.get('TXID',b''))//4),C.get('TXID',b''))
    V=[struct.unpack_from('<3f4B4B3f4f',h,ov+48*k) for k in range(nv)]
    a=struct.unpack_from('<11I',sk,4);lut=struct.unpack_from('<%dH'%a[0],sk,a[1]);tri=struct.unpack_from('<%dH'%a[2],sk,a[3])
    nm,om=u(112);nt,ot=u(128);fl=[struct.unpack_from('<2H',h,om+4*k) for k in range(nm)];tl=struct.unpack_from('<%dH'%nt,h,ot);out=[]
    for k in range(a[8]):
        q=struct.unpack_from('<BbHHHhHHHHHHH',sk,a[9]+24*k);sm=struct.unpack_from('<10H',sk,a[7]+48*q[3]);st=sm[4]+(sm[1]<<16);out.append({'i':[lut[x] for x in tri[st:st+sm[5]]],'t':tx[tl[q[9]]] if tx and q[9]<len(tl) and tl[q[9]]<len(tx) else 0,'f':fl[q[6]][0],'blend':fl[q[6]][1],'layer':q[7]})
    return {'v':[round(x,4) for w in V for x in w[:3]],'n':[round(x,3) for w in V for x in w[11:14]],'uv':[round(x,4) for w in V for x in w[14:16]],'b':out}
def safe(f):
    try: return f,m2(f)
    except Exception as e: print('M2',f,repr(e));return f,None
def png(t):
    try: im=Image.open(io.BytesIO(get(t))).convert('RGBA');im.save(f'{O}{t}.png')
    except Exception as x: print('tex',t,repr(x))
if __name__=='__main__':
    import sys
    extra=json.load(open('extra.json')) if os.path.exists('extra.json') else [] # объекты сервера (корабль, двери): f,pos мир,o
    W={};inst=[];dood=[]
    for x in list(P['wmo'].values())+extra:
        if x['f'] not in W: W[x['f']]=wmo(x['f'])
        m,p=place(x['pos'],x['rot']) if 'rot' in x else (rot('z',x['o']),x['w']);inst.append({'f':x['f'],'p':p,'q':quat(m)})
    for x in P['dood'].values(): m,p=place(x['pos'],x['rot']);dood.append({'m':x['f'],'p':p,'q':quat(m),'s':x['scale'],'c':None})
    GO={'273':219402,'1467':189287,'245':200947,'259':219372,'295':201061}
    for l in open('go.tsv'):
        a=l.rstrip('\n').split('\t')
        if a[0] in GO: dood.append({'m':GO[a[0]],'p':[float(x) for x in a[1:4]],'q':quat(rot('z',float(a[4]))),'s':float(a[5]),'c':None})
    use=sorted({d['m'] for d in dood}|{d['m'] for w in W.values() for d in w['dood']});M={}
    with T(4) as e:
        for f,m in e.map(safe,use):
            if m: M[f]=m;tex|={b['t'] for b in m['b'] if b['t']}
        list(e.map(png,tex))
    json.dump({'wmo':W,'inst':inst,'dood':dood,'models':M},open(O+'scene.json','w'));print(len(inst),len(dood),len(M),len(tex),os.path.getsize(O+'scene.json')>>20,'MB')
    for i in inst: print(i['f'],[round(a,1) for a in i['p']],[round(a,3) for a in i['q']])
