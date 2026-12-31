"""Every ability, talent, pet, enemy and effect is shown with a WoW icon (owner 2026-12-23: no emoji anywhere). The built preview/index.html in
Chromium with an injected hook: static lists, then sampled battles of every class and spec on all encounters (every icon of an event, an effect, a unit)."""
import functools
import http.server
import os
import re
import tempfile
import threading
from pathlib import Path
from playwright.sync_api import sync_playwright
from browser_test_page import game_clock, later, play_for
R=Path(__file__).resolve().parents[1];h=(R/'preview/index.html').read_text()
M='  dmInstallLobby();\n  if (S.chars.length) showSelect(); else openCreate();';assert h.count(M)==1
J=r"""window.__au={B:B,run:function(names){
 const out={skills:[],pass:[],auto:[],pets:[],enemies:[],eff:[],ev:[]};const bad=x=>/questionmark|az-card-emo/.test(x)||!x||x.indexOf(window.AZ_ICON_DATA.inv_misc_questionmark)!==-1;
 Object.keys(B.SKILLS).forEach(k=>{if(bad(wowIcon(B.SKILLS[k])))out.skills.push(k+':'+B.SKILLS[k].name)});
 Object.keys(B.CLASSES).forEach(c=>{Object.keys(B.CLASSES[c].specs).forEach(s=>{const sp=B.CLASSES[c].specs[s];if(sp.auto&&bad(wowIcon(sp.auto)))out.auto.push(c+'.'+s);passivesOf(sp).forEach(p=>{if(bad(wowIcon(p)))out.pass.push(c+'.'+s+':'+p.name)});})});
 Object.keys(B.PETS).forEach(p=>{if(!PET_WOW_ICON[p])out.pets.push(p)});
 Object.keys(B.ENEMIES||{}).forEach(k=>{if(!ENEMY_WOW_ICON[k])out.enemies.push(k+':'+B.ENEMIES[k].name)});
 names.forEach(n=>{if(bad(cardEffIcon({name:n})))out.eff.push(n)});
 return out;},sim:function(t0){
 const un={},bad=x=>!x||/az-card-emo/.test(x)||x.indexOf(window.AZ_ICON_DATA.inv_misc_questionmark)!==-1||/[\u{1F000}-\u{1FAFF}\u2600-\u27BF]/u.test(x);let n=0;
 const add=(k,v)=>{un[k+'|'+v]=(un[k+'|'+v]||0)+1};const encs=Object.keys(B.ENCOUNTERS);
 const cl=Object.keys(B.CLASSES);let i=0;
 while(i<t0){const c=cl[i%8],sp=Object.keys(B.CLASSES[c].specs),L=[12,20,30,40,60][(i>>3)%5],s=sp[(i>>5)%sp.length];const T=B.specTalents.rules(c,s);
  const u={cls:c,spec:s,level:L,main:true,race:c==='druid'||c==='hunter'?'nelf':'human',pet:c==='hunter'?['wolf','cat','turtle','owl'][i%4]:c==='warlock'?['imp','voidwalker','succubus','felhunter'][i%4]:undefined};if(T)u.talents=T.line(L);
  const mates=[{cls:'warrior',spec:'prot',level:L,race:'human'},{cls:'priest',spec:'holy',level:L,race:'human'}].filter(m=>m.cls!==c);
  const e=encs[(i*7)%encs.length];i++;let st;try{st=B.createBattle({encounter:e,level:L,party:[u].concat(mates),seed:i*7919});}catch(x){add('create',String(x).slice(0,80));continue}
  n++;for(let k=0;k<260&&!st.over&&!st.result;k++){let ev;try{ev=B.step(st)}catch(x){add('step',String(x).slice(0,80));break}
   (ev||[]).forEach(v=>{if(v.t==='eskill'&&bad(foeActIcon(v)))add('eskill',v.id+':'+v.name);if(v.t==='auto'&&bad(autoEventIcon(v,st))){const q=B.byId(st,v.src);add('auto',v.name+(q?q.side+q.cls+q.spec+q.pet+q.key:v.src)+autoEventIcon(v,st).slice(0,120))};if(v.t==='skill'&&!B.SKILLS[v.skill])add('skill',v.skill)});
   [...st.heroes,...st.enemies].forEach(x=>{if(k===0&&bad(unitBadge(x)))add('unit',x.key||x.spec);x.effects.forEach(f=>{if(bad(cardEffIcon(f)))add('eff',f.kind+':'+f.name)})})}}
 return {n:n,un:un};}};
"""
tmp=tempfile.TemporaryDirectory();d=Path(tmp.name)
for x in (R/'preview').iterdir():
    if x.name!='index.html': os.symlink(x,d/x.name)
(d/'index.html').write_text(h.replace(M,J+M))
names=set()
for f in (R/'src/scripts/script-05').glob('*.js'):
    s=f.read_text()
    for m in re.finditer(r"kind: '[a-z]+'[^{}]*?name: '([^']+)'",s): names.add(m[1])
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
sv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=str(d)));threading.Thread(target=sv.serve_forever,daemon=True).start()
with sync_playwright() as p:
    browser=p.chromium.launch();pg=game_clock(browser.new_page());errors=[];pg.on('pageerror',lambda e:errors.append(str(e)))
    pg.route('https://**/*',lambda r:r.abort());pg.goto('http://127.0.0.1:%d/?testspeed=256'%sv.server_port,wait_until='load',timeout=90000)
    play_for(pg, 'window.__au');r=pg.evaluate('n=>__au.run(n)',sorted(names));assert not any(r.values()),r
    s=pg.evaluate('__au.sim(3000)');assert not s['un'],s['un'];assert s['n']>=2500,s['n'];assert not errors,errors;browser.close()
sv.shutdown()
print('WoW icons: %d effect names, all abilities, talents, pets and enemies, %d battles - no emoji and no missing icon.'%(len(names),s['n']))
