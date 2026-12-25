import json,sys
from PIL import Image,ImageDraw
import numpy as np
d=json.load(open('out/scene.json'));sp=json.load(open('spawns.json'));k=4
x0,x1,y0,y1=[float(a) for a in (sys.argv[2:6] or (-330,60,-960,-340))];k=float(sys.argv[6]) if len(sys.argv)>6 else 4
W=Image.new('RGB',(int((y1-y0)*k),int((x1-x0)*k)),(15,15,15));D=ImageDraw.Draw(W)
X=lambda x,y:((y1-y)*k,(x1-x)*k)
def R(q):
    x,y,z,w=q;return np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
T=[]
for i in d['inst']:
    if i['f'] in(113966,113970): continue
    m=R(i['q'])
    for gi,g in enumerate(d['wmo'][str(i['f'])]['groups']):
        v=np.array(g['v']).reshape(-1,3)@m.T+np.array(i['p']);t=np.array(g['i']).reshape(-1,3);a,b,c=v[t[:,0]],v[t[:,1]],v[t[:,2]];n=np.cross(b-a,c-a);nz=n[:,2]/(np.linalg.norm(n,axis=1)+1e-9)
        for j in np.where(nz>.5)[0]: T.append((float(a[j,2]),[a[j],b[j],c[j]],gi))
T.sort(key=lambda t:t[0])
for z,p,gi in T:
    c=int(50+min(1,max(0,(z+10)/75))*150);D.polygon([X(q[0],q[1]) for q in p],fill=(c,c,80))
for s in sp:
    a=X(s['x'],s['y']);b=s['boss'];r=7 if b else 3;D.ellipse((a[0]-r,a[1]-r,a[0]+r,a[1]+r),fill=(255,80,80) if b else (80,200,255))
    if b or len(sys.argv)>6: D.text((a[0]+6,a[1]-5),s['n'],fill=(255,220,120) if b else (150,230,255))
W.save(sys.argv[1]);print(W.size)
