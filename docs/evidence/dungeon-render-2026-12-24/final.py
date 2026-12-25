import sys,os,shot
from rooms import views
PICK=[('hall','fwd','Зал'),('targorr','out','Таргорр Ужасный'),('north','back','Северное крыло'),('ward','out2','Декстрен Вард'),('south','fwd','Южное крыло'),('kam','in','Кам Гневливый'),('hamhock','back','Хрупконог'),('thredd','in2','Базиль Тредд'),('bruegal','in','Бругал')]
V={(n,t):(e,a) for n,t,e,a in views()}
if __name__=='__main__':
    os.makedirs('fin',exist_ok=True);only=sys.argv[1:]
    L=[]
    for n,t,_ in PICK:
        if only and n not in only: continue
        e,a=V[n,t];L+=[(f'fin/{n}-pc.png',dict(w=2560,h=1440,fov=58,eye=e,at=a)),(f'fin/{n}-phone.png',dict(w=824,h=1830,fov=68,eye=e,at=a))]
    shot.shots(L)
