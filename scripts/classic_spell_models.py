"""Reader and software renderer of M2 spell models (client files as data only)."""
import struct,io,os,warnings
import numpy as np
from PIL import Image
U=struct.unpack_from
FIX=np.array([[0,-1.,0,0],[1,0,0,0],[0,0,1,0],[0,0,0,1]])  # an emitter is turned a quarter about z: its ring then lies in the plane of the shield's own mesh
class Model:
    def __init__(s,folder,fid):
        b=open(f'{folder}/{fid}.m2','rb').read();c={};o=0
        while o+8<=len(b):
            n=U('<I',b,o+4)[0];c[b[o:o+4]]=b[o+8:o+8+n];o+=8+n
        m=s.m=c[b'MD21'];s.folder=folder
        ids=lambda k:list(U('<%dI'%(len(c.get(k,b''))//4),c.get(k,b'')))
        s.tx=ids(b'TXID');s.sf=ids(b'SFID')
        A=lambda p:U('<II',m,p)
        n,o=A(20);s.glob=list(U('<%dI'%n,m,o))
        n,o=A(28);s.seqs=[U('<HHI',m,o+64*i) for i in range(n)]
        s.texflags=[U('<II',m,A(80)[1]+16*i) for i in range(A(80)[0])]
        n,o=A(44);s.bones=[]
        for i in range(n):
            q=o+88*i;s.bones.append(dict(flags=U('<I',m,q+4)[0],parent=U('<h',m,q+8)[0],t=s.track(q+16,'3f'),r=s.track(q+36,'4h'),s=s.track(q+56,'3f'),pivot=np.array(U('<3f',m,q+76))))
        n,o=A(60);s.v=[U('<3f4B4B3f4f',m,o+48*i) for i in range(n)]
        s.pos=np.array([v[:3] for v in s.v]).reshape(-1,3);s.w=np.array([v[3:7] for v in s.v]).reshape(-1,4)/255.;s.bi=np.array([v[7:11] for v in s.v],int).reshape(-1,4);s.nr=np.array([v[11:14] for v in s.v]).reshape(-1,3);s.uv=np.array([v[14:18] for v in s.v]).reshape(-1,4)
        n,o=A(72);s.colors=[(s.track(o+40*i,'3f'),s.track(o+40*i+20,'h')) for i in range(n)]
        n,o=A(88);s.weights=[s.track(o+20*i,'h') for i in range(n)]
        n,o=A(96);s.txf=[(s.track(o+60*i,'3f'),s.track(o+60*i+20,'4f'),s.track(o+60*i+40,'3f')) for i in range(n)]
        sh=lambda p,f='H':list(U('<%d%s'%(A(p)[0],f),m,A(p)[1]))
        n,o=A(112);s.mats=[U('<HH',m,o+4*i) for i in range(n)]
        s.tc,s.cc,s.wc,s.xc=sh(128),sh(136,'h'),sh(144),sh(152,'h')
        s.parts=[s.part(A(296)[1]+492*i) for i in range(A(296)[0])]
        s.ribs=[s.rib(A(288)[1]+176*i) for i in range(A(288)[0])]
        k=open(f'{folder}/{s.sf[0]}.bin','rb').read();K=lambda p:U('<II',k,p)
        vi=U('<%dH'%K(4)[0],k,K(4)[1]);ix=U('<%dH'%K(12)[0],k,K(12)[1]);s.sub=[]
        subs=[U('<6H',k,K(28)[1]+48*i) for i in range(K(28)[0])]
        s.batches=[]
        for i in range(K(36)[0]):
            f,pr,shd,sec,geo,col,mat,lay,cnt,t,cd,w,x=U('<BbHHHhHHHHHHH',k,K(36)[1]+24*i);S=subs[sec]
            s.batches.append(dict(prio=pr,shader=shd,color=col,mat=mat,layer=lay,cnt=cnt,tex=t,coord=cd,weight=w,xf=x,tri=np.array([vi[j] for j in ix[S[4]:S[4]+S[5]]],int).reshape(-1,3)))
        s.batches.sort(key=lambda b:(b['prio'],b['layer']));s.img={}
    def track(s,p,f):
        m=s.m;ip,g=U('<Hh',m,p);n1,o1,n2,o2=U('<IIII',m,p+4);out=[];sz=struct.calcsize('<'+f)
        for i in range(min(n1,n2)):
            a,b=U('<II',m,o1+8*i);c,d=U('<II',m,o2+8*i)
            try:
                T=np.array(U('<%dI'%a,m,b));V=np.array([U('<'+f,m,d+sz*j) for j in range(c)],float)
            except struct.error:T=V=np.zeros(0)
            out.append((T,V))
        return ip,g,out,f
    def val(s,tr,seq,t,default):
        ip,g,d,f=tr
        if not d:return np.array(default,float)
        if g>=0 and s.glob[g]:t=t%s.glob[g] if s.glob[g] else 0;T,V=d[0]
        elif g>=0:T,V=d[0]
        else:
            T,V=d[seq if seq<len(d) else 0]
        if not len(T) or not len(V):return np.array(default,float)
        i=int(np.searchsorted(T,t,'right'))-1
        if f=='4h':
            q=lambda v:np.where(v<0,v+32768,v-32767)/32767.
            V2=q(V)
        elif f=='h':V2=V/32767.
        else:V2=V
        if i<0:return V2[0]
        if i>=len(T)-1 or ip==0:return V2[min(i,len(V2)-1)]
        u=(t-T[i])/max(1,T[i+1]-T[i]);a,b=V2[i],V2[i+1]
        if len(a)==4:
            if a@b<0:b=-b
            r=a*(1-u)+b*u;return r/np.linalg.norm(r)
        return a*(1-u)+b*u
    def fblock(s,p,f):
        m=s.m;n1,o1,n2,o2=U('<IIII',m,p);sz=struct.calcsize('<'+f)
        return np.array(U('<%dh'%n1,m,o1))/32767.,np.array([U('<'+f,m,o2+sz*i) for i in range(n2)],float).reshape(n2,len(f.strip('0123456789'))*int(f[:-1] or 1))
    def part(s,q):
        m=s.m;d={};d['id'],d['flags']=U('<II',m,q);d['pos']=np.array(U('<3f',m,q+8));d['bone'],d['tex']=U('<HH',m,q+20)
        d['blend'],d['etype'],d['ci']=U('<BBH',m,q+40);d['mtx']=U('<BB',m,q+44);d['rot'],d['rows'],d['cols']=U('<hHH',m,q+46)
        for i,k in enumerate(('speed','speedVar','vrange','hrange')):d[k]=s.track(q+52+20*i,'f')
        d['grav']=s.track(q+132,'I' if d['flags']&0x800000 else 'f');d['life']=s.track(q+152,'f')
        d['lifeVar']=U('<f',m,q+172)[0];d['rate']=s.track(q+176,'f');d['rateVar']=U('<f',m,q+196)[0]
        for i,k in enumerate(('len','wid','zsrc')):d[k]=s.track(q+200+20*i,'f')
        d['col']=s.fblock(q+260,'3f');d['alpha']=s.fblock(q+276,'h');d['scale']=s.fblock(q+292,'2f');d['scaleVar']=U('<2f',m,q+308)
        d['head']=s.fblock(q+316,'H');d['tail']=s.fblock(q+332,'H');d['tailLen'],d['twS'],d['twP'],d['tw0'],d['tw1'],d['burst'],d['drag'],d['bspin'],d['bspinV'],d['spin'],d['spinV']=U('<11f',m,q+348)
        d['en']=s.track(q+456,'B');return d
    def rib(s,q):
        m=s.m;d=dict(bone=U('<I',m,q+4)[0],pos=np.array(U('<3f',m,q+8)));n,o,n2,o2=U('<IIII',m,q+20)
        d['tex']=U('<%dH'%n,m,o);d['mat']=U('<%dH'%n2,m,o2);d['col']=s.track(q+36,'3f');d['alpha']=s.track(q+56,'h');d['up']=s.track(q+76,'f');d['dn']=s.track(q+96,'f')
        d['eps'],d['life'],d['grav'],d['rows'],d['cols']=U('<fffHH',m,q+116);d['slot']=s.track(q+132,'H');d['vis']=s.track(q+152,'B');return d
    def tex(s,i):
        if not s.tx[i]:i+=1  # the skin of the object itself: a spell names none, its neighbour is the same sheet of the same hammer
        if i not in s.img:
            f=f'{s.folder}/{s.tx[i]}.bin';s.img[i]=alpha_of(f,np.array(Image.open(f).convert('RGBA'),np.float32))/255.
        return s.img[i]
def alpha_of(path,a):
    """A texture with a palette keeps its transparency after the picture; Pillow takes it from the palette, where it is nought, and the whole texture is lost."""
    d=open(path,'rb').read();kind,depth=d[8],d[9]
    if d[:4]!=b'BLP2' or kind!=1:return a
    w,h,at=*struct.unpack('<2I',d[12:20]),struct.unpack('<I',d[20:24])[0]+a.shape[0]*a.shape[1];n=w*h
    if not depth:a[...,3]=255
    elif depth==8:a[...,3]=np.frombuffer(d,np.uint8,n,at).reshape(h,w)
    elif depth==1:a[...,3]=np.unpackbits(np.frombuffer(d,np.uint8,(n+7)//8,at),bitorder='little')[:n].reshape(h,w)*255
    else:raise ValueError('alpha %d'%depth)
    return a
def quat(q):
    x,y,z,w=q;return np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
def view(pitch,yaw=0.):
    """rows: right, up, towards the camera. The camera stands behind (-x) and above."""
    p=np.radians(pitch);y=np.radians(yaw);f=np.array([np.cos(p)*np.cos(y),np.cos(p)*np.sin(y),-np.sin(p)])
    r=np.array([np.sin(y),-np.cos(y),0]);return np.array([r,np.cross(r,f),-f])
def bones(M,seq,t,V):
    out=[]
    for b in M.bones:
        T=M.val(b['t'],seq,t,(0,0,0));R=quat(M.val(b['r'],seq,t,(0,0,0,1)));S=M.val(b['s'],seq,t,(1,1,1));p=b['pivot']
        P=out[b['parent']] if b['parent']>=0 else np.eye(4)
        L=np.eye(4);L[:3,:3]=R*S;L[:3,3]=p+T-L[:3,:3]@p
        G=P@L
        if b['flags']&0x78:
            c=(P@np.append(p+T,1))[:3];ps=np.linalg.norm(P[:3,:3],axis=0).mean()
            if b['flags']&0x8:B=np.stack([V[2],V[0],V[1]],1)  # x to the camera, z up, so y is to the right of the picture
            else:
                ax=P[:3,:3]@np.array([0,0,1.]) if b['flags']&0x40 else P[:3,:3]@(np.array([1.,0,0]) if b['flags']&0x10 else np.array([0,1.,0]));ax=ax/(np.linalg.norm(ax)+1e-9)
                if b['flags']&0x40:x=V[2]-ax*(V[2]@ax);x/=np.linalg.norm(x)+1e-9;B=np.stack([x,np.cross(ax,x),ax],1)
                elif b['flags']&0x10:z=V[1]-ax*(V[1]@ax);z/=np.linalg.norm(z)+1e-9;B=np.stack([ax,np.cross(z,ax),z],1)
                else:x=V[2]-ax*(V[2]@ax);x/=np.linalg.norm(x)+1e-9;B=np.stack([x,ax,np.cross(x,ax)],1)
            G=np.eye(4);G[:3,:3]=(B@R*S)*ps if b['flags']&0x8 else B*S*ps;G[:3,3]=c-G[:3,:3]@p
        out.append(G)
    return out
class Canvas:
    def __init__(s,w,h,ppy,cx,cy,V,ss=1):
        s.w,s.h=w*ss,h*ss;s.ss=ss;s.k=ppy*ss;s.cx,s.cy=cx*ss,cy*ss;s.V=V;s.add=np.zeros((s.h,s.w,3),np.float32);s.keep=np.ones((s.h,s.w,1),np.float32);s.z=np.full((s.h,s.w),-1e9,np.float32)
    def proj(s,P):
        q=P@s.V.T;return np.stack([s.cx+q[:,0]*s.k,s.cy-q[:,1]*s.k,q[:,2]],1)
    def tri(s,P,uvs,texs,rgb,alpha,blend,clamp=(0,0),cut=False,mode2=None):
        x,y=P[:,0],P[:,1];x0,x1=int(max(0,np.floor(x.min()))),int(min(s.w,np.ceil(x.max())+1));y0,y1=int(max(0,np.floor(y.min()))),int(min(s.h,np.ceil(y.max())+1))
        if x0>=x1 or y0>=y1:return
        d=(y[1]-y[2])*(x[0]-x[2])+(x[2]-x[1])*(y[0]-y[2])
        if abs(d)<1e-6:return
        X,Y=np.meshgrid(np.arange(x0,x1)+.5,np.arange(y0,y1)+.5)
        a=((y[1]-y[2])*(X-x[2])+(x[2]-x[1])*(Y-y[2]))/d;b=((y[2]-y[0])*(X-x[2])+(x[0]-x[2])*(Y-y[2]))/d;c=1-a-b
        # half-open edges so that a shared edge is not added twice
        e=lambda w,i,j:(w>0)|((w==0)&((y[j]-y[i])>0))
        m=e(a,1,2)&e(b,2,0)&e(c,0,1)
        if not m.any():return
        a,b,c=a[m],b[m],c[m];out=None
        for n,(uv,tx) in enumerate(zip(uvs,texs)):
            smp=sample(tx,a*uv[0,0]+b*uv[1,0]+c*uv[2,0],a*uv[0,1]+b*uv[1,1]+c*uv[2,1],clamp);out=smp if out is None else out*smp*(2 if blend==0 else 1)
        col=out[:,:3]*rgb;al=(out[:,3]*alpha)[:,None];iy,ix=np.nonzero(m);iy+=y0;ix+=x0
        if blend in(4,):s.add[iy,ix]+=col*al
        elif blend==3:s.add[iy,ix]+=col*alpha
        elif blend in(0,1):s.add[iy,ix]=col*al;s.keep[iy,ix]=1-al
        elif blend==2:s.add[iy,ix]=s.add[iy,ix]*(1-al)+col*al;s.keep[iy,ix]*=1-al
        elif blend==6:m=2*(col*al+.5*(1-al));s.add[iy,ix]*=m;s.keep[iy,ix]=(s.keep[iy,ix]*m.mean(-1,keepdims=True)).clip(0,1)  # times two of what is behind: a picture can only darken what it does not hold itself
        else:raise ValueError('blend %d'%blend)  # not SystemExit: a pool waits for ever for a worker that left
    def quad(s,P,uv,tx,rgb,alpha,blend):
        s.tri(P[[0,1,2]],[uv[[0,1,2]]],[tx],rgb,alpha,blend,(1,1));s.tri(P[[0,2,3]],[uv[[0,2,3]]],[tx],rgb,alpha,blend,(1,1))
    def over(s,bg):
        """bg: float (h,w,3) 0..1 -> picture"""
        if s.ss>1:
            f=lambda a:a.reshape(s.h//s.ss,s.ss,s.w//s.ss,s.ss,-1).mean((1,3))
            return np.clip(bg*f(s.keep)+f(s.add),0,1)
        return np.clip(bg*s.keep+s.add,0,1)
def sample(t,u,v,clamp):
    h,w=t.shape[:2];u=u*w-.5;v=v*h-.5;i,j=np.floor(u).astype(int),np.floor(v).astype(int);fu,fv=(u-i)[:,None],(v-j)[:,None]
    X=(lambda k:np.clip(k,0,w-1)) if clamp[0] else (lambda k:k%w);Y=(lambda k:np.clip(k,0,h-1)) if clamp[1] else (lambda k:k%h)
    return (t[Y(j),X(i)]*(1-fu)+t[Y(j),X(i+1)]*fu)*(1-fv)+(t[Y(j+1),X(i)]*(1-fu)+t[Y(j+1),X(i+1)]*fu)*fv
def curve(fb,u):
    T,V=fb
    if not len(V):return None
    if len(T)<2:return V[0]
    return np.array([np.interp(u,T,V[:,k]) for k in range(V.shape[1])])
class Player:
    def __init__(s,M,V,seed=1,speed=0.):
        """speed: yards a second the model itself flies forward (+x); the picture follows it, what it has thrown off stays behind"""
        s.speed=speed;s.M=M;s.V=V;s.r=np.random.default_rng(seed);s.live=[[] for _ in M.parts];s.acc=[0.]*len(M.parts);s.trail=[[] for _ in M.ribs];s.t=0.
    def step(s,seq,t,dt):
        """t: ms inside the sequence; dt: seconds"""
        M=s.M;B=s.B=bones(M,seq,t,s.V);s.seq,s.ms=seq,t;s.t+=dt;back=np.array([s.speed*dt,0,0])
        for i,p in enumerate(M.parts):
            g=lambda k,d=0.:float(M.val(p[k],seq,t,(d,))[0])
            en=g('en',1.);rate=max(0,g('rate')+s.r.uniform(-1,1)*p['rateVar']);life=g('life')
            G=B[p['bone']]@FIX
            gv=p['grav'][3]
            if gv=='I':
                v=int(M.val(p['grav'],seq,t,(0,))[0]);bx,by,bz=struct.unpack('<bbh',struct.pack('<I',v));dx,dy=bx/128,by/128;dz=np.sqrt(max(0,1-dx*dx-dy*dy));mag=bz*0.04238648;dz=-dz if mag<0 else dz;grav=np.array([dx,dy,dz])*abs(mag)
            else:grav=np.array([0,0,-g('grav')])
            if en>0:
                s.acc[i]+=rate*dt
                while s.acc[i]>=1:
                    s.acc[i]-=1;L,W=g('len'),g('wid');sp=g('speed')*p.get('small',1)*(1+s.r.uniform(-1,1)*g('speedVar'));vr,hr=g('vrange'),g('hrange');zs=g('zsrc');zs=0 if zs>=255 else zs
                    if p['etype']==2:
                        rad=L+s.r.uniform()*(W-L);po=s.r.uniform(-1,1)*vr;az=s.r.uniform(-1,1)*hr;d=np.array([np.cos(po)*np.cos(az),np.cos(po)*np.sin(az),np.sin(po)]);pos=d*rad
                        if zs:d=pos-np.array([0,0,zs]);d/=np.linalg.norm(d)+1e-9
                        elif p['flags']&0x100:d=np.array([0,0,1.])
                    else:
                        pos=np.array([s.r.uniform(-.5,.5)*L,s.r.uniform(-.5,.5)*W,0]);a,b=s.r.uniform(-1,1)*vr,s.r.uniform(-1,1)*hr
                        d=np.array([np.cos(b)*np.sin(a),np.sin(b)*np.sin(a),np.cos(a)])
                        if zs:d=pos-np.array([0,0,zs]);d/=np.linalg.norm(d)+1e-9
                    pos=pos+FIX[:3,:3].T@p['pos'];vel=d*sp;lf=max(.001,life+s.r.uniform(-1,1)*p['lifeVar'])
                    loc=bool(p['flags']&0x10)
                    if not loc:pos=(G@np.append(pos,1))[:3];vel=G[:3,:3]@vel
                    s.live[i].append(dict(p=pos,v=vel,age=s.r.uniform()*dt,life=lf,g=grav,loc=loc,cell=int(s.r.integers(max(1,p['rows']*p['cols']))),sv=1+s.r.uniform(-1,1)*np.array(p['scaleVar']),spin0=p['bspin']+s.r.uniform(-1,1)*p['bspinV'],spin=p['spin']+s.r.uniform(-1,1)*p['spinV'],tw=s.r.uniform()))
            keep=[]
            for q in s.live[i]:
                q['age']+=dt
                if q['age']<q['life']:
                    q['v']=(q['v']+q['g']*dt)*(1-min(1,p['drag']*dt));q['p']=q['p']+q['v']*dt-(0 if q['loc'] else back);keep.append(q)
            s.live[i]=keep
        for i,r in enumerate(M.ribs):
            G=B[r['bone']];c=(G@np.append(r['pos'],1))[:3];up=G[:3,:3]@np.array([0,0,1.]);a,b=float(M.val(r['up'],seq,t,(0,))[0]),float(M.val(r['dn'],seq,t,(0,))[0])
            s.trail[i]=[(c+up*a,c-up*b,s.t)]+[(x[0]-back,x[1]-back,x[2]) for x in s.trail[i] if s.t-x[2]<r['life']]
    def draw(s,C):
        M,seq,t,B=s.M,s.seq,s.ms,s.B
        if len(M.pos):
            H=np.concatenate([M.pos,np.ones((len(M.pos),1))],1);P=np.zeros((len(H),3))
            for k in range(4):
                GG=np.array([B[b] if b<len(B) else np.eye(4) for b in M.bi[:,k]]);P+=np.einsum('nij,nj->ni',GG[:,:3],H)*M.w[:,k:k+1];N=(0 if k==0 else N)+np.einsum('nij,nj->ni',GG[:,:3,:3],M.nr)*M.w[:,k:k+1]
            S=C.proj(P);N=N@s.V.T;N/=np.linalg.norm(N,axis=1)[:,None]+1e-9
            for b in M.batches:
                rgb=np.ones(3);al=1.
                if b['color']>=0:c,a=M.colors[b['color']];rgb=M.val(c,seq,t,(1,1,1));al*=float(M.val(a,seq,t,(1,))[0])
                wi=M.wc[b['weight']] if b['weight']<len(M.wc) else -1
                if 0<=wi<len(M.weights):al*=float(M.val(M.weights[wi],seq,t,(1,))[0])
                if al<=.002:continue
                uvs,txs=[],[]
                for l in range(b['cnt']):
                    ti=M.tc[b['tex']+l];cs=M.cc[b['coord']+l] if b['coord']+l<len(M.cc) else 0;uv=M.uv[:,2:4] if cs==1 else np.stack([.5+N[:,0]/2,.5-N[:,1]/2],1) if l and b['shader']&0x8000 else M.uv[:,:2]  # the second texture of polished metal mirrors the surroundings
                    xi=M.xc[b['xf']+l] if b['xf']+l<len(M.xc) else -1
                    if 0<=xi<len(M.txf):
                        a,r,sc=M.txf[xi];T=M.val(a,seq,t,(0,0,0));R=quat(M.val(r,seq,t,(0,0,0,1)));Z=M.val(sc,seq,t,(1,1,1));q=np.concatenate([uv-.5,np.zeros((len(uv),1))],1)*Z;uv=(q@R.T)[:,:2]+.5+T[:2]
                    uvs.append(uv);txs.append(M.tex(ti))
                fl=M.texflags[M.tc[b['tex']]][1];cl=(not fl&1,not fl&2)
                f,bl=M.mats[b['mat']]
                for tr in b['tri']:
                    if not f&4:
                        q=S[tr]
                        if (q[1,0]-q[0,0])*(q[2,1]-q[0,1])-(q[1,1]-q[0,1])*(q[2,0]-q[0,0])>0:continue
                    C.tri(S[tr],[u[tr] for u in uvs],txs,rgb,al,bl,cl)
        for i,r in enumerate(M.ribs):
            T=s.trail[i]
            if len(T)<2 or not float(M.val(r['vis'],seq,t,(1,))[0]):continue
            rgb=M.val(r['col'],seq,t,(1,1,1));al=float(M.val(r['alpha'],seq,t,(1,))[0]);bl=M.mats[r['mat'][0]][1];tx=M.tex(r['tex'][0])
            for a,b in zip(T,T[1:]):
                u0,u1=(s.t-a[2])/r['life'],(s.t-b[2])/r['life'];P=C.proj(np.array([a[0],b[0],b[1],a[1]]));C.quad(P,np.array([[u0,0],[u1,0],[u1,1],[u0,1]]),tx,rgb,al,bl)
        R,Up,_=s.V
        for i,p in enumerate(M.parts):
            txi=p['tex']&31 if p['flags']&0x10000000 else p['tex'];tx=M.tex(txi);G=B[p['bone']]@FIX;rows,cols=max(1,p['rows']),max(1,p['cols'])
            ht=(p['flags']>>17)&3  # 0x20000 head, 0x40000 tail
            if not ht:ht=1
            gs=np.linalg.norm(G[:3,:3],axis=0).mean() if p['flags']&0x20 or p['flags']&0x10 else 1.
            for q in s.live[i]:
                u=q['age']/q['life'];c=curve(p['col'],u);c=np.ones(3) if c is None else c/255.;a=curve(p['alpha'],u);a=1. if a is None else float(a[0])/32767.;z=curve(p['scale'],u);z=(np.ones(2) if z is None else z)*q['sv']*gs*p.get('small',1)
                if a<=.002:continue
                if p['twP']<1 and p['twS']>0 and np.random.default_rng(int(q['tw']*1e6)+int(q['age']*p['twS'])).uniform()>p['twP']:continue
                w,v=q['p'],q['v']
                if q['loc']:w=(G@np.append(w,1))[:3];v=G[:3,:3]@v
                for kind in(1,2):
                    if not ht&kind:continue
                    cell=curve(p['head' if kind==1 else 'tail'],u);cell=int(round(float(cell[0]))) if cell is not None else 0
                    if p['flags']&0x10000:cell=q['cell']
                    cell%=rows*cols;cx,cy=cell%cols,cell//cols;uv=np.array([[cx,cy],[cx+1,cy],[cx+1,cy+1],[cx,cy+1]],float)/[cols,rows]
                    if kind==1:
                        an=q['spin0']+q['spin']*q['age']
                        if p['flags']&0x1000:A,Bv=np.array([1.,0,0]),np.array([0,1.,0])  # lies in the ground plane
                        else:A,Bv=R,Up
                        ca,sa=np.cos(an),np.sin(an);X=(A*ca+Bv*sa)*z[0];Y=(-A*sa+Bv*ca)*z[1];P=np.array([w-X+Y,w+X+Y,w+X-Y,w-X-Y])
                    else:
                        tl=min(q['age'],p['tailLen']) if p['flags']&0x400 else p['tailLen'];e=w-v*tl;d=e-w;ds=d-s.V[2]*(d@s.V[2]);n=np.linalg.norm(ds);ds=ds/n if n>1e-4 else Up;sd=np.cross(s.V[2],ds)*z[0]
                        if n<=1e-4:e=w+ds*z[0]
                        P=np.array([w-sd,e-sd,e+sd,w+sd])
                    C.quad(C.proj(P),uv,tx,c,a,p['blend'])
