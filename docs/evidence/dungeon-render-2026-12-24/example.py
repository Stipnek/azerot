from shot import *; import base64,io
from PIL import Image
def cam(x,y,z,ang,r,h,up,w,hh,fov,s=0):
    a=math.radians(ang);return dict(w=w,h=hh,fov=fov,eye=(x+r*math.cos(a),y+r*math.sin(a),z+h),at=(x-s*math.cos(a),y-s*math.sin(a),z+up))
B=(-105.5,105.8,-35.1)
shots([('ph.png',cam(*B,135,15,6,1.2,824,1830,68)),('pc.png',cam(*B,45,15,6,1,2560,1440,58))])
for n in('ph','pc'): Image.open(n+'.png').convert('RGB').save(n+'.webp',quality=88)
exec(open('/tmp/claude-0/s/073792704110/scratchpad/shots.py').read().split("errs=[]")[0].replace("O=sys.argv[1]","O='.'")) if 0 else None
import os; os.environ['x']='1'
gs=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory='/home/user/azerot/preview'));threading.Thread(target=gs.serve_forever,daemon=True).start()
U=f'http://127.0.0.1:{gs.server_port}/combined.html?ambush=0';K='azeroth-arms-hero-v1'
h={'id':'da-1','name':'Странник','race':'human','cls':'warrior','level':24,'xpCurve':2,'hxp':{},'party':['me','priest','mage','rogue'],'specs':{'me':'prot'},'items':{},'gear':{},'money':0,'q':{},'zone':'westfall','at':'sentinel','intro':{'elwynn':1,'westfall':1},'onboarding':False,'starterKit':1,'tav':{'st':0,'coll':{}}}
def game(p,vp,sc,img,out,br):
    b=p.chromium.launch();pg=b.new_context(viewport=vp,device_scale_factor=sc).new_page();pg.route('https://**/*',lambda r:r.abort());pg.goto(U,wait_until='load',timeout=90000)
    pg.evaluate("(d)=>{const h=d.h;h.party.forEach(k=>{h.hxp[k]=Battle.xpAt(24)});localStorage.clear();localStorage.setItem(d.k,JSON.stringify({chars:[h],cur:h.id,hardcoreTold:true,sound:false,compAll:true}))}",{'k':K,'h':h})
    pg.reload(wait_until='load');pg.locator('#pa-enter').click();pg.locator('#sel-enter').click();pg.locator('#bnav [data-tab="map"]').click();pg.locator('#dm-map-entry').click();pg.locator('#dm-lobby[open] [data-dm-start]').click()
    pg.locator('.scene-map').wait_for(state='attached',timeout=40000);pg.wait_for_timeout(5000)
    u='data:image/webp;base64,'+base64.b64encode(open(img,'rb').read()).decode()
    pg.evaluate("(d)=>{const m=document.querySelector('.scene-map');m.style.cssText='inset:0;width:100%;height:100%;left:0;top:0;background:url('+d.u+') center/cover;filter:brightness('+d.b+')';if(d.b>=.9)document.head.insertAdjacentHTML('beforeend','<style>.scene::after{background:none!important}</style>')}",{'u':u,'b':br})
    pg.wait_for_timeout(300);pg.screenshot(path=out);b.close()
with sync_playwright() as p:
    game(p,{'width':412,'height':915},2,'ph.webp','g-phone.png',.95);game(p,{'width':1600,'height':900},1.5,'pc.webp','g-pc.png',.95)
