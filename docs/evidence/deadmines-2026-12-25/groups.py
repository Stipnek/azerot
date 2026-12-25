import sys,struct,json,math
sys.path.insert(0,'.')
import numpy as np
from world import get,chunks,place
from try_ import B
P=json.load(open('place.json'))
pts=[(k,)+v for k,v in B.items()]+[tuple([l.split('\t')[0]]+[float(x) for x in l.split('\t')[1:]]) for l in open(sys.argv[1])]
G=[]
for x in P['wmo'].values():
    m,p=place(x['pos'],x['rot']);m=np.array(m);p=np.array(p)
    r=dict(chunks(get(x['f'])));n=struct.unpack_from('<I',r['MOHD'],4)[0]
    for f in struct.unpack_from('<%dI'%n,r['GFID']):
        b=dict(chunks(get(f)))['MOGP'];c={}
        for t,y in chunks(b,68): c.setdefault(t,y)
        if 'MOVT' not in c: continue
        v=np.frombuffer(c['MOVT'],'<f4').reshape(-1,3)@m.T+p;i=np.frombuffer(c['MOVI'],'<u2').reshape(-1,3)
        G.append((x['f'],struct.unpack_from('<I',b,56)[0],v[i]))
def under(q):
    best=None
    for f,u,t in G:
        a,b,c=t[:,0],t[:,1],t[:,2];d=(b[:,0]-a[:,0])*(c[:,1]-a[:,1])-(c[:,0]-a[:,0])*(b[:,1]-a[:,1]);ok=np.abs(d)>1e-6;d=np.where(ok,d,1)
        s=((q[0]-a[:,0])*(c[:,1]-a[:,1])-(c[:,0]-a[:,0])*(q[1]-a[:,1]))/d;w=((b[:,0]-a[:,0])*(q[1]-a[:,1])-(q[0]-a[:,0])*(b[:,1]-a[:,1]))/d
        z=a[:,2]+s*(b[:,2]-a[:,2])+w*(c[:,2]-a[:,2]);h=ok&(s>=0)&(w>=0)&(s+w<=1)&(z<q[2]+1.5)
        if h.any() and (best is None or z[h].max()>best[0]): best=(z[h].max(),f,u)
    return best
for p in pts: print(p,under(p[1:]))
for f,u,t in G:
    if u in (246,210,212,213,195): print(u,t.reshape(-1,3).min(0).round(1),t.reshape(-1,3).max(0).round(1))
print(under((-296,-520,60)),under((-290,-530,60)))
