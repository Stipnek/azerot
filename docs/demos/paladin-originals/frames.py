"""One sheet with the original Classic paladin effects. python3 -I sheet.py <scripts folder of the repository> <client files> <out folder>"""
import sys;sys.path.insert(0,sys.argv[1]);from classic_spell_models import *
import json
from multiprocessing import Pool
F,OUT=sys.argv[2],sys.argv[3]
# key, model, [(sequence, moment in ms from the start of that sequence)], pitch, pixels per yard, ground line, before: sequences played first
A=22
JOBS=[]
for k,f,s,times in(('devotion',165948,0,(200,600,800,1200)),('retribution',166708,0,(200,600,800,1200)),('concentration',166557,0,(450,700,950,1350)),('resistance',166701,1,(100,450,800,1100))):
    JOBS.append((k,f,[(s,t) for t in times],A,76,150));JOBS.append((k+'_top',f,[(s,{'devotion':800,'retribution':800,'concentration':800,'resistance':750}[k])],89.9,76,120))
JOBS+=[('seal',166417,[(0,t) for t in(200,500,850,1200,1600)],A,58,170)]
for k,f in(('might',166774),('wisdom',166781),('salvation',166779),('fury',166772),('protection',166776)):JOBS.append((k,f,[(0,t) for t in(350,700,1050,1350,1650)],A,62,190))
JOBS+=[('judgecast',166336,[(0,t) for t in(300,600,900)],A,170,120),('judge',166326,[(0,t) for t in(60,180,300,420,560,750)],A,50,120)]
JOBS+=[('dshield',165961,[(0,300),(0,420),(1,150),(1,400),(2,500)],12,62,170),('bopbubble',165700,[(0,300),(0,400),(1,150),(1,500),(2,500)],12,62,170),('freedomring',166594,[(1,300),(1,900),(1,1500)],A,76,150)]
W,H=240,240
def job(j):
    k,f,want,pitch,ppy,cy=j;M=Model(F,f);V=view(pitch);P=Player(M,V,7);out=[];dt=1/60;seq,T=want[0][0],0.
    if seq==1 and len(M.seqs)==3:  # the bubble is already up: play its beginning and two turns of the hold first
        for q,n in((0,1),(1,2)):
            for _ in range(n):
                T=0.
                while T<M.seqs[q][2]:P.step(q,T,dt);T+=dt*1000
        T=0.
    for s,t in want:
        if s!=seq:
            for q in range(seq,s):
                for _ in range(3 if q==1 else 1):
                    while T<M.seqs[q][2]:P.step(q,T,dt);T+=dt*1000
                    T=0.
            seq=s
        while T<=t:P.step(seq,T,dt);T+=dt*1000
        C=Canvas(W,H,ppy,W/2,cy,V,2);P.draw(C);g=np.linspace(.17,.11,H)[:,None,None]*np.array([1,.96,.9]);out.append((C.over(np.broadcast_to(g,(H,W,3)))*255).astype(np.uint8))
    for i,o in enumerate(out):Image.fromarray(o).save(f'{OUT}/{k}_{i}.png')
    return k,len(out)
if __name__=='__main__':
    os.makedirs(OUT,exist_ok=True)
    with Pool(4) as p:print(p.map(job,JOBS,1))
