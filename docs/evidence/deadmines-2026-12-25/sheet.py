import sys,math,shot
from PIL import Image,ImageDraw
L=dict(ter=1,tc=[.62,.68,.8],ext=[.5,.53,.6],od=[.6,.58,.58],sea=0x0b2229,fd=.006)
R={'mine':((-78,-395,55.5),13),'johnson':((-152.5,-530,51),9),'sneed':((-292,-506,49.5),17),'gilnid':((-190,-576,19.3),12),'tunnel':((-136,-595,17.5),10),'cookie':((-69.3,-850.1,16.9),11),'green':((-64,-833,41.2),13),'vancleef':((-83.5,-820,39.2),6)}
if __name__=='__main__':
    J=[]
    for n in sys.argv[1:]:
        (x,y,z),r=R[n]
        for k in range(8):
            a=k*math.pi/4;J.append((f'try/{n}-{k}.png',dict(w=480,h=270,fov=62,eye=(x+r*math.cos(a),y+r*math.sin(a),z+3.6),at=(x-4*math.cos(a),y-4*math.sin(a),z+1.8),**L)))
    shot.shots(J)
    W=Image.new('RGB',(4*480,len(sys.argv[1:])*540));D=ImageDraw.Draw(W)
    for i,n in enumerate(sys.argv[1:]):
        for k in range(8): p=(k%4*480,i*540+k//4*270);W.paste(Image.open(f'try/{n}-{k}.png'),p);D.text((p[0]+5,p[1]+5),f'{n} {k}',fill='yellow')
    W.save('try/sheet-'+sys.argv[1]+'.png')
