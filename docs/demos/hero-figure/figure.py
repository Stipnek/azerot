"""A figure of the WoW Classic client: body, clothes, movements (data only). Look at README.md."""
import sys,struct
from pathlib import Path
ROOT=Path(__file__).resolve().parents[3];sys.path.insert(0,str(ROOT/'scripts'))
import numpy as np
from classic_spell_models import Model,quat,view,alpha_of
from PIL import Image
F,U=sys.argv[1],struct.unpack_from  # the folder with the files of the client
def img(i):
    f=F+'/%s.bin'%i;return alpha_of(f,np.array(Image.open(f).convert('RGBA'),np.float32))/255.
REG={0:(0,0,128,64),1:(0,64,128,64),2:(0,128,128,32),3:(128,0,128,64),4:(128,64,128,32),5:(128,96,128,64),6:(128,160,128,64),7:(128,224,128,32),9:(0,160,128,32),10:(0,192,128,64)}
def atlas(base,layers,k=2):
    a=Image.fromarray((img(base)*255).astype(np.uint8)).convert('RGBA').resize((256*k,256*k),Image.BICUBIC)
    for r,i in layers:
        x,y,w,h=[v*k for v in REG[r]];t=Image.fromarray((img(i)*255).astype(np.uint8)).resize((w,h),Image.BICUBIC);a.alpha_composite(t,(x,y))
    a=np.array(a,np.float32)/255.;a[...,3]=1;return a
class Body(Model):
    """A figure of the client: the mesh pieces that are on, its textures by type, its bones and the places things hang on."""
    def __init__(s,fid,types,geo=None):
        super().__init__(F,fid);m=s.m;s.types=types
        k=open('%s/%d.bin'%(F,s.sf[0]),'rb').read();K=lambda p:U('<II',k,p)
        vi=np.array(U('<%dH'%K(4)[0],k,K(4)[1]));ix=np.array(U('<%dH'%K(12)[0],k,K(12)[1]));subs=[U('<6H',k,K(28)[1]+48*i) for i in range(K(28)[0])];s.pieces=[]
        for i in range(K(36)[0]):
            f,pr,shd,sec,g,col,mat,lay,cnt,t,cd,w,x=U('<BbHHHhHHHHHHH',k,K(36)[1]+24*i);q=subs[sec];st=q[4]+(q[1]<<16)
            if geo is not None and q[0] not in geo:continue
            ti=s.tc[t];ty=s.texflags[ti][0];tx=types.get(ty) if ty else (img(s.tx[ti]) if s.tx[ti] else None)
            if tx is None:continue
            s.pieces.append((pr,lay,vi[ix[st:st+q[5]]].reshape(-1,3),tx,s.mats[mat],q[0]))
        s.pieces.sort(key=lambda p:p[:2])
        n,o=U('<II',m,240);s.att={U('<I',m,o+40*i)[0]:(U('<H',m,o+40*i+4)[0],np.array(U('<3f',m,o+40*i+8))) for i in range(n)}
        s.an={}
        for i,q in enumerate(s.seqs):s.an.setdefault(q[0],(i,q[2]))
        s.hang=[]
    def local(s,an,t,loop=True):
        i,ln=s.an[an];t=t%ln if loop else min(t,ln-1)
        return [(s.val(b['t'],i,t,(0,0,0)),s.val(b['r'],i,t,(0,0,0,1)),s.val(b['s'],i,t,(1,1,1))) for b in s.bones]
    def pose(s,a,b=None,u=0.):
        """a passes into b by the share u"""
        out=[]
        for j,bn in enumerate(s.bones):
            T,R,Z=a[j]
            if b is not None and u>0:
                T2,R2,Z2=b[j];R2=-R2 if R@R2<0 else R2;T=T*(1-u)+T2*u;R=R*(1-u)+R2*u;R=R/np.linalg.norm(R);Z=Z*(1-u)+Z2*u
            p=bn['pivot'];P=out[bn['parent']] if bn['parent']>=0 else np.eye(4);L=np.eye(4);L[:3,:3]=quat(R)*Z;L[:3,3]=p+T-L[:3,:3]@p;out.append(P@L)
        return out
    def place(s,B,i):b,p=s.att[i];G=B[b].copy();G[:3,3]=(B[b]@np.append(p,1))[:3];return G
    def skin(s,B,root=np.eye(4)):
        H=np.concatenate([s.pos,np.ones((len(s.pos),1))],1);B=np.array([root@b for b in B]);P=N=0
        for k in range(4):G=B[s.bi[:,k]];P=P+np.einsum('nij,nj->ni',G[:,:3],H)*s.w[:,k:k+1];N=N+np.einsum('nij,nj->ni',G[:,:3,:3],s.nr)*s.w[:,k:k+1]
        return P,N/(np.linalg.norm(N,axis=1)[:,None]+1e-9)
LIGHT=np.array([-.45,.75,.55]);LIGHT/=np.linalg.norm(LIGHT)
class Shot:
    """One figure with depth; light from the upper left, as on the portraits."""
    def __init__(s,w,h,ppy,cx,cy,V,ss=2):
        s.w,s.h,s.ss=w*ss,h*ss,ss;s.k=ppy*ss;s.cx,s.cy=cx*ss,cy*ss;s.V=V;s.rgb=np.zeros((s.h,s.w,3),np.float32);s.a=np.zeros((s.h,s.w),np.float32);s.z=np.full((s.h,s.w),-1e9,np.float32)
    def at(s,p):q=s.V@np.asarray(p)[:3];return (s.cx+q[0]*s.k)/s.ss,(s.cy-q[1]*s.k)/s.ss
    def mesh(s,body,B,root=np.eye(4),glow=None):
        P,N=body.skin(B,root);q=P@s.V.T;S=np.stack([s.cx+q[:,0]*s.k,s.cy-q[:,1]*s.k,q[:,2]],1);N=N@s.V.T
        g=glow if glow is not None else 0
        L=.50+.62*np.clip(N@LIGHT,0,1)+.10*np.clip(N[:,1],0,1);rim=np.clip(1-np.abs(N[:,2]),0,1)**3*.16
        for pr,lay,tri,tx,(fl,bl),geo in body.pieces:
            two=fl&4
            for t in tri:
                p=S[t];x,y=p[:,0],p[:,1];d=(y[1]-y[2])*(x[0]-x[2])+(x[2]-x[1])*(y[0]-y[2])
                if abs(d)<1e-6 or not two and (x[1]-x[0])*(y[2]-y[0])-(y[1]-y[0])*(x[2]-x[0])>0:continue
                x0,x1=int(max(0,np.floor(x.min()))),int(min(s.w,np.ceil(x.max())+1));y0,y1=int(max(0,np.floor(y.min()))),int(min(s.h,np.ceil(y.max())+1))
                if x0>=x1 or y0>=y1:continue
                X=np.arange(x0,x1)+.5;Y=(np.arange(y0,y1)+.5)[:,None];a=((y[1]-y[2])*(X-x[2])+(x[2]-x[1])*(Y-y[2]))/d;b=((y[2]-y[0])*(X-x[2])+(x[0]-x[2])*(Y-y[2]))/d;c=1-a-b
                z=a*p[0,2]+b*p[1,2]+c*p[2,2];m=(a>=-1e-4)&(b>=-1e-4)&(c>=-1e-4)&(z>s.z[y0:y1,x0:x1]-(.002 if lay or bl>1 else 0))
                if not m.any():continue
                a,b,c,z=a[m],b[m],c[m],z[m];uv=body.uv[t,:2];u=a*uv[0,0]+b*uv[1,0]+c*uv[2,0];v=a*uv[0,1]+b*uv[1,1]+c*uv[2,1];h,w=tx.shape[:2]
                fu,fv=u*w-.5,v*h-.5;i,j=np.floor(fu).astype(int),np.floor(fv).astype(int);fu,fv=(fu-i)[:,None],(fv-j)[:,None];T=lambda jj,ii:tx[jj%h,ii%w]
                o=(T(j,i)*(1-fu)+T(j,i+1)*fu)*(1-fv)+(T(j+1,i)*(1-fu)+T(j+1,i+1)*fu)*fv
                iy,ix=np.nonzero(m);iy+=y0;ix+=x0
                if bl==1:k=o[:,3]>.5;o,a,b,c,z,iy,ix=o[k],a[k],b[k],c[k],z[k],iy[k],ix[k]
                li=(1 if fl&1 else a*L[t[0]]+b*L[t[1]]+c*L[t[2]]);ri=0 if fl&1 else a*rim[t[0]]+b*rim[t[1]]+c*rim[t[2]];col=o[:,:3]*(np.asarray(li)[...,None] if not np.isscalar(li) else li)+(np.asarray(ri)[...,None]*np.array([.55,.7,1.]) if not np.isscalar(ri) else 0)
                if glow is not None:  # the light of a spell on the one who casts it
                    n=a[:,None]*N[t[0]]+b[:,None]*N[t[1]]+c[:,None]*N[t[2]]
                    for (gx,gy,rad,gc) in glow:r2=((ix-gx*s.ss)**2+(iy-gy*s.ss)**2)/(rad*s.ss)**2;col=col+o[:,:3]*(np.exp(-r2)*(.5+.5*np.clip(n[:,2],0,1)))[:,None]*np.array(gc)
                if bl in(0,1):s.rgb[iy,ix]=col;s.a[iy,ix]=1;s.z[iy,ix]=z
                elif bl==2:al=o[:,3:4];s.rgb[iy,ix]=s.rgb[iy,ix]*(1-al)+col*al;s.a[iy,ix]=np.maximum(s.a[iy,ix],al[:,0]);k=al[:,0]>.5;s.z[iy[k],ix[k]]=z[k]
                else:s.rgb[iy,ix]+=o[:,:3]*o[:,3:4]
    def out(s):
        n=s.ss;f=lambda a:a.reshape(s.h//n,n,s.w//n,n,-1).mean((1,3));return np.concatenate([np.clip(f(s.rgb*s.a[...,None]),0,1),f(s.a[...,None])],2)  # colour already times alpha
STORM=[(5,158065),(6,155478),(6,155476),(7,152985),(3,163513),(4,160835),(0,151620),(1,149430),(1,149429),(2,154056),(5,158063)]
def elf(helm=True,dressed=True,face=(120796,120877)):
    t=atlas(120967,[(10,face[0]),(9,face[1]),(5,120958)]+([] if helm else [(10,120976),(9,120996)])+(STORM if dressed else []))
    g={0,702,1302 if dressed else 1301}|({402,502} if dressed else {401,501})|({1,103,304} if helm else {5,103,304})
    b=Body(120791,{1:t,6:img(120784)},g)
    if dressed:
        for i,a in((143168,6),(143471,5)):b.hang.append((a,Body(i,{2:img(143785)})))
        if helm:b.hang.append((11,Body(138733,{2:img(138719)})))
    return b
def draw(shot,b,B,glow=None):
    shot.mesh(b,B,glow=glow)
    for a,h in b.hang:G=b.place(B,a);shot.mesh(h,h.pose(h.local(0,0)) if 0 in h.an else [np.eye(4)]*max(1,len(h.bones)),G,glow)
