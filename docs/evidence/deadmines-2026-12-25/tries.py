import sys,math,json
import shot
from PIL import Image,ImageDraw
# пробы: босс, 8 углов
B={'rhahk':(-191.7,-453.2,54.6),'sneed':(-309.3,-508.9,50),'gilnid':(-177.4,-574.5,19.3),'smite':(-22.8,-797.3,20.4),'cookie':(-69.3,-850.1,16.9),'green':(-64.1,-832.9,41.2),'vancleef':(-87.4,-819.9,39.3),'johnson':(-152.5,-532.1,49.6)}
if __name__=='__main__':
    r=float(sys.argv[1]);L=[];only=sys.argv[2].split(',')
    for n in only:
        x,y,z=B[n]
        for k in range(8):
            a=k*math.pi/4;L.append((f'try/{n}-{k}.png',dict(w=480,h=270,fov=58,eye=(x+r*math.cos(a),y+r*math.sin(a),z+5),at=(x-2*math.cos(a),y-2*math.sin(a),z+1.5))))
    shot.shots(L)
    for n in only:
        W=Image.new('RGB',(4*480,2*270));D=ImageDraw.Draw(W)
        for k in range(8): p=(k%4*480,k//4*270);W.paste(Image.open(f'try/{n}-{k}.png'),p);D.text((p[0]+5,p[1]+5),f'{n} {k}',fill='yellow')
        W.save(f'try/{n}.png')
