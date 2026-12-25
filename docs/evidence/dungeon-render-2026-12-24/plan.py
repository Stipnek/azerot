# план Тюрьмы сверху и пробные кадры по 8 углам для каждой комнаты
import json,sys,math
from PIL import Image,ImageDraw
d=json.load(open('out/scene.json'));k=5
W=Image.new('RGB',(220*k,320*k),(15,15,15));D=ImageDraw.Draw(W)
X=lambda x,y:((x+205)*k,(160-y)*k)
for i,g in enumerate(d['groups']):
    if i==0: continue
    v=g['v']
    for t in range(0,len(g['i']),3):
        p=[g['i'][t+j]*3 for j in range(3)];a=[v[q:q+3] for q in p]
        n=(a[1][0]-a[0][0])*(a[2][1]-a[0][1])-(a[1][1]-a[0][1])*(a[2][0]-a[0][0])
        if n>.3: z=sum(q[2] for q in a)/3;c=int(60+min(1,max(0,(z+36)/20))*150);D.polygon([X(q[0],q[1]) for q in a],fill=(c,c,70),outline=(40,40,40))
    cx=[sum(v[q::3])/len(v[q::3]) for q in range(2)];D.text(X(*cx),str(i),fill=(255,80,80))
for n,x,y in (('Targ1',159.6,1.3),('Targ2',104.3,30.3),('Targ3',81.5,-28.9),('Kam',142.6,-71.9),('Bru',160.1,45.7),('Ham',105.5,-105.8),('Ward',166.8,134.8),('Bazil',94.5,-125.8),('B2',89.6,-136.9),('IN',49,.5)):
    a=X(-x,-y);D.ellipse((a[0]-6,a[1]-6,a[0]+6,a[1]+6),fill=(80,200,255));D.text((a[0]+8,a[1]-5),n,fill=(120,220,255))
W.save('plan.png');print(W.size)
