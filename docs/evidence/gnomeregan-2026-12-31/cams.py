import math,sys
from concurrent.futures import ProcessPoolExecutor as P
# room: model x, y, floor z, distance
B={'caverns':(400,-150,-155,24),'caverns2':(372,-100,-155,20),'jump':(436,-100,-185,62),'dormitory':(505,-188,-196,10),'grubbis':(515,110,-152,18),'fallout':(471,-60,-208,22),'quarters':(520,-430,-231,16),'workshops':(560,-480,-273,28),'labs':(840,-190,-273,22),'court':(690,-690,-327,18),'court2':(745,-600,-310,14),'ambassador':(671,-686,-327,14)}
def cam(k,ang,w,h,fov,up=7,look=2):
    x,y,z,r=B[k]; a=math.radians(ang); return dict(w=w,h=h,fov=fov,eye=(x+r*math.cos(a),y+r*math.sin(a),z+up),at=(x,y,z+look),fd=0.008)
def go(L):
    import shot; shot.shots(L); return 1
if __name__=='__main__':
    ks=sys.argv[1:] or list(B); L=[(f'try/{k}-{a}.png',cam(k,a,400,225,62)) for k in ks for a in (45,135,225,315)]
    with P(4) as e: list(e.map(go,[L[i::4] for i in range(4)]))
    from PIL import Image,ImageDraw
    W=Image.new('RGB',(1600,235*len(ks))); D=ImageDraw.Draw(W)
    for i,k in enumerate(ks):
        for j,a in enumerate((45,135,225,315)): W.paste(Image.open(f'try/{k}-{a}.png'),(j*400,i*235)); D.text((j*400+5,i*235+5),f'{k} {a}',fill='yellow')
    W.save('try.png')
