from cams import P,go
import math,sys,os
def c(x,y,z,r,ang,up=7,look=2):
    a=math.radians(ang); return (x+r*math.cos(a),y+r*math.sin(a),z+up),(x,y,z+look)
R={'gn_caverns':(*c(372,-104,-155,17,235),2.2),'gn_dormitory':(*c(505,-188,-196,10,135),1.8),'gn_grubbis':(*c(515,120,-152,22,270,6),3.4),'gn_gears':(*c(575,-95,-202,30,90,6),2.6),'gn_fallout':(*c(471,-60,-208,22,45),3),'gn_quarters':(*c(520,-430,-231,16,135),2),
'gn_electro':(*c(552,-503,-220,30,0,6),2.2),'gn_workshops':(*c(560,-480,-273,28,135),2.6),'gn_pummeler':(*c(880,-350,-273,24,270,6),2.4),'gn_labs':(*c(790,-190,-273,24,270,6),2.6),'gn_court':((677,-542,-279),(712,-551,-296),2.8),'gn_ambassador':((640,-692,-322),(690,-718,-322),3.2),'gn_thermaplugg':(*c(531,-670,-325,34,0,6),2.2),'jump':(*c(436,-100,-185,62,45),2.6)}
if __name__=='__main__':
    from PIL import Image,ImageDraw
    os.makedirs('fin',exist_ok=True); ks=sys.argv[1:] or list(R); L=[]
    for k in ks:
        e,a,g=R[k]; L+=[(f'fin/{k}-pc.png',dict(w=2560,h=1440,fov=60,eye=e,at=a,fd=.008,gain=g,dg=g)),(f'fin/{k}-phone.png',dict(w=824,h=1830,fov=72,eye=e,at=a,fd=.008,gain=g,dg=g))]
    with P(4) as e: list(e.map(go,[L[i::4] for i in range(4)]))
    ks=list(R); W=Image.new('RGB',(7*210,2*470)); D=ImageDraw.Draw(W)
    for i,k in enumerate(ks): W.paste(Image.open(f'fin/{k}-phone.png').convert('RGB').resize((206,457)),(i%7*210,i//7*470)); D.text((i%7*210+5,i//7*470+5),k,fill='yellow')
    W.save('fin.png')
    W=Image.new('RGB',(4*400,4*230))
    for i,k in enumerate(ks): W.paste(Image.open(f'fin/{k}-pc.png').convert('RGB').resize((396,223)),(i%4*400,i//4*230))
    W.save('finpc.png')
