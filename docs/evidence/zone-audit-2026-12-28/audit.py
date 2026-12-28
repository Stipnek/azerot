# Full comparison of the zone files with VMaNGOS 1.12 and client tables. usage: audit.py -> out/*.txt + out/audit.json
import json,glob,math,subprocess,csv,re,os,sys
from collections import defaultdict
R=os.getcwd()+'/'; S=os.environ['AUDIT_DIR'].rstrip('/')+'/'; DB=os.environ.get('DB','vm')
os.makedirs(S+'out',exist_ok=True)
def sql(q):
    o=subprocess.run(['mariadb','--no-defaults','--default-character-set=utf8','-S',S+'run/m.sock','-uroot',DB,'-N','-B','-e',q],check=True,capture_output=True).stdout.decode('utf8','replace')
    return [[None if v=='NULL' else v for v in l.split('\t')] for l in o.split(chr(10)) if l]
J=lambda p:json.load(open(R+p))
reg=J('scripts/data/classic-map-regions.json')['regions']; qd=J('src/generated/quest-data.json'); cc=J('src/generated/classic-creatures.json')['creatures']
eng=json.load(open(S+'engine.json')); ENC=eng['ENC']; EN=eng['ENEMIES']
zones={f.split('/')[-1][:-5]:json.load(open(f)) for f in sorted(glob.glob(R+'src/quests/zones/*.json'))}
key2file={z['map']['key']:f for f,z in zones.items()}
def world(file,x,y): n,w,t,l=reg[file]; return t-(t-n)*y/100, l-(l-w)*x/100
def pct(file,X,Y): n,w,t,l=reg[file]; return round((l-Y)/(l-w)*100,1),round((t-X)/(t-n)*100,1)
PL={}
for f,z in zones.items():
    for k,p in z['places'].items(): PL[k]=(f,p,*world(f,p['x'],p['y']))
LIVE='patch_min<=10 and patch_max>=10'
sp=defaultdict(list)
for e1,e2,e3,m,x,y in sql(f'select id,id2,id3,map,position_x,position_y from creature where {LIVE}'):
    for e in {e1,e2,e3}-{'0',None}: sp[int(e)].append((int(m),float(x),float(y)))
go=defaultdict(list)
for e,m,x,y in sql(f'select id,map,position_x,position_y from gameobject where {LIVE}'): go[int(e)].append((int(m),float(x),float(y)))
last=lambda t:f'(select max(patch) from {t} x where x.entry=q.entry and x.patch<=10)'
CT={int(r[0]):dict(name=r[1],lo=int(r[2]),hi=int(r[3]),rank=int(r[4]),type=int(r[5]),hm=float(r[6]),dm=float(r[7]),uc=int(r[8]),bat=int(r[9]),faction=int(r[10])) for r in sql(f'select entry,name,level_min,level_max,`rank`,type,health_multiplier,damage_multiplier,unit_class,base_attack_time,faction from creature_template q where patch={last("creature_template")}')}
RU={int(a):b for a,b in sql('select entry,name_loc8 from locales_creature') if b}
GN={int(a):b for a,b in sql(f'select entry,name from gameobject_template q where patch={last("gameobject_template")}')}
GR={int(a):b for a,b in sql('select entry,name_loc8 from locales_gameobject') if b}
IN={int(a):b for a,b in sql(f'select entry,name from item_template q where patch={last("item_template")}')}
QT={int(a):b for a,b in sql('select entry,Title_loc8 from locales_quest') if b}
need=[f'Req{k}{n}' for n in range(1,5) for k in ('CreatureOrGOId','CreatureOrGOCount','ItemId','ItemCount')]
cols=['entry','Title','ZoneOrSort','MinLevel','QuestLevel','Type','RequiredClasses','RequiredRaces','RequiredSkill','PrevQuestId','NextQuestId','BreadcrumbForQuestId','NextQuestInChain','ExclusiveGroup','Method','SrcItemId','QuestFlags','SpecialFlags','RewXP','RewOrReqMoney']
Q={}
for r in sql(f'select {",".join(cols+need)},REPLACE(REPLACE(Objectives,"\\n"," "),"\\t"," ") from quest_template q where patch={last("quest_template")}'):
    d=dict(zip(cols+need,r)); 
    for c in d:
        if c!='Title': d[c]=int(d[c] or 0)
    d['obj']=r[-1]; Q[d['entry']]=d
rel=defaultdict(lambda:{'g':[],'t':[]})
for t,src,s in (('creature_questrelation','c','g'),('creature_involvedrelation','c','t'),('gameobject_questrelation','o','g'),('gameobject_involvedrelation','o','t')):
    for i,q in sql(f'select id,quest from {t} where {LIVE}'): rel[int(q)][s].append((src,int(i)))
its=defaultdict(list)
for i,q in sql(f'select entry,start_quest from item_template q where start_quest>0 and patch={last("item_template")}'): its[int(q)].append(int(i))
def nm(a): return (RU.get(a[1]) or CT.get(a[1],{}).get('name','?')) if a[0]=='c' else 'объект '+(GR.get(a[1]) or GN.get(a[1],'?'))
def spots(a): return sp[a[1]] if a[0]=='c' else go[a[1]]
def dist(pk,pts,m=0):
    if pk not in PL: return None
    f,p,X,Y=PL[pk]; v=[math.hypot(X-x,Y-y) for mm,x,y in pts if mm==m]; return min(v) if v else None
norm=lambda s:re.sub(r'[^а-яa-z0-9]','',(s or '').lower().replace('ё','е'))
out=defaultdict(list); add=lambda kind,z,k,txt:out[kind].append((z,k,txt))
ours={}
for f,z in zones.items():
    for g in z['game']:
        if g.get('classic'): ours[g['classic']]=g['k']
for f,z in zones.items():
    for g in z['game']:
        k=g['k']; q=qd['quests'][k]['quest']; c=g.get('classic'); enc=ENC.get(k,{})
        if not c: add('noclassic',f,k,enc.get('name')); continue
        d=Q.get(c)
        if not d: add('noquest',f,k,str(c)); continue
        ru=QT.get(c)
        if ru and norm(ru)!=norm(enc.get('name')): add('title',f,k,f'«{enc.get("name")}» / база «{ru}» ({c})')
        gv,tk=rel[c]['g'],rel[c]['t']; q=dict(q); q['e']=q.get('e') or (q['d'] if enc.get('type')=='talk' and not (qd['quests'][k].get('gather') or g.get('gather')) and q.get('d') else q['t'])
        if q.get('npc') and gv and not any(norm(nm(a).split(' ')[-1])[:5] in norm(q['npc']) for a in gv): add('npc',f,k,f'npc «{q["npc"]}» / выдает {[nm(a) for a in gv]} ({c})')
        if not gv and not its[c]: add('nogiver',f,k,f'{c} {d["Title"]}')
        for side,pk,who in (('выдача',q['t'],gv),('сдача',(q.get('e') or q['t']),tk)):
            pts=[p for a in who for p in spots(a)]; D=dist(pk,pts)
            if D is None:
                if pts or who: add('where',f,k,f'{side} {pk}: {[nm(a) for a in who]} стоит на карте {sorted({p[0] for p in pts})} ({c})')
            elif D>150:
                best=min((p for p in pts if p[0]==0),key=lambda p:math.hypot(PL[pk][2]-p[1],PL[pk][3]-p[2])); 
                near=min(PL,key=lambda a:math.hypot(PL[a][2]-best[1],PL[a][3]-best[2])); nd=math.hypot(PL[near][2]-best[1],PL[near][3]-best[2])
                add('where',f,k,f'{side} {pk} «{PL[pk][1]["name"]}»: {[nm(a) for a in who]} в {D:.0f} ярдах, на {pct(PL[near][0],best[1],best[2])} {PL[near][0]}; ближе всего {near} «{PL[near][1]["name"]}» {nd:.0f} я. ({c})')
        # goals
        base=[]
        for n in range(1,5):
            i,ct=d[f'ReqCreatureOrGOId{n}'],d[f'ReqCreatureOrGOCount{n}']
            if i>0: base.append(('kill',i,ct,RU.get(i) or CT.get(i,{}).get('name')))
            elif i<0: base.append(('use',-i,ct,GR.get(-i) or GN.get(-i)))
            i,ct=d[f'ReqItemId{n}'],d[f'ReqItemCount{n}']
            if i and i!=d['SrcItemId']: base.append(('item',i,ct,IN.get(i)))
        go_=q.get('goals') or []; ga=qd['quests'][k].get('gather') or g.get('gather')
        mine=[(x['kind'],x.get('enemy'),x['count'],x.get('label')) for x in go_]+([('gather',None,ga['count'],ga['name'])] if ga else [])
        bn=sorted(x[2] for x in base); mn=sorted(x[2] for x in mine)
        if bn!=mn: add('goals',f,k,f'({c}) у нас {mine} / база {base} | {d["obj"][:170]}')
        nb=sum(x[0]=='kill' for x in base); nk=sum(x[0]=='kill' for x in mine)
        if nk!=nb: add('killcollect',f,k,f'({c}) у нас {mine} / база {base}')
        for x in go_:
            pp=[]
            for e in [x.get('enemy')]+x.get('also',[]):
                if e in cc: pp+=[(math.hypot(PL[q['d']][2]-p[1],PL[q['d']][3]-p[2]),e,p) for p in sp[cc[e]['entry']] if p[0]==0]
            if pp:
                D,e,p=min(pp)
                nr=sorted((math.hypot(PL[a][2]-p[1],PL[a][3]-p[2]),a) for a in PL)[0]
                n350=sum(1 for w in pp if w[0]<=350)
                if D>350: add('foeplace',f,k,f'({c}) {x["label"]}: до {q["d"]} «{PL[q["d"]][1]["name"]}» {D:.0f} ярдов; ближний {pct(PL[q["d"]][0],p[1],p[2])}, рядом {nr[1]} «{PL[nr[1]][1]["name"]}» {nr[0]:.0f} я.')
        if abs(enc.get('level',0)-d['QuestLevel'])>0: add('level',f,k,f'{enc.get("level")} / {d["QuestLevel"]}')
        if g.get('minLevel',0)!=d['MinLevel']: add('minlevel',f,k,f'({c}) {g.get("minLevel")} / {d["MinLevel"]}')
        grp=enc.get('size',1)>1
        if (d['Type'] in(1,81))!=grp: add('group',f,k,f'({c}) size {enc.get("size")} / Type {d["Type"]} «{enc.get("name")}»')
        # chain: ancestors
        def prev(i):
            s=set(); 
            if Q[i]['PrevQuestId']: s.add(abs(Q[i]['PrevQuestId']))
            s|={a for a,b in Q.items() if b['NextQuestId']==i}
            return s
        want=prev(c); have={next((x['classic'] for zz in zones.values() for x in zz['game'] if x['k']==n and x.get('classic')),n) for n in g.get('need',[])}
        miss=[w for w in want if w in ours and w not in have]
        extra=[h for h in have if h not in want]
        if miss or extra: add('chain',f,k,f'({c}) нужно в базе {sorted(want)} {[ours.get(w) or "нет в игре" for w in sorted(want)]} / у нас {sorted(map(str,have))}')
        if d['RequiredRaces'] and not d['RequiredRaces']&77: add('horde',f,k,str(c))
        if d['RequiredClasses'] or d['RequiredSkill']: add('class',f,k,f'({c}) классы {d["RequiredClasses"]} навык {d["RequiredSkill"]}')
# missing quests
AID={'elwynn':[12],'westfall':[40],'redridge':[44],'duskwood':[10],'dun-morogh':[1],'loch-modan':[38],'wetlands':[11],'arathi':[45],'hillsbrad':[267],'alterac':[36],'stranglethorn':[33],'badlands':[3]}
skipq={x['id']:(f,x) for f,z in zones.items() for x in z['classic']}
HOS={int(a) for a, in sql('select id from faction_template where hostile_mask & 2')}
evq={int(a[0]) for a in sql('select quest from game_event_quest')}
for f,a in AID.items():
    for i,d in Q.items():
        if d['ZoneOrSort'] in a and (not d['RequiredRaces'] or d['RequiredRaces']&77) and i not in skipq and i not in ours and d['Method']!=0 or (d['ZoneOrSort'] in a and i not in skipq and i not in ours and d['Method']==0 and (not d['RequiredRaces'] or d['RequiredRaces']&77)):
            fac=[nm(x) for x in rel[i]['g']]
            if rel[i]['g'] and all(x[0]=='c' and CT.get(x[1],{}).get('faction') in HOS for x in rel[i]['g']): continue
            add('unlisted',f,str(i),f'{QT.get(i) or d["Title"]} ур.{d["QuestLevel"]} выдает {fac or its[i]} классы {d["RequiredClasses"]} навык {d["RequiredSkill"]} расы {d["RequiredRaces"]} событие {i in evq}')
for f,z in zones.items():
    st=defaultdict(int)
    for x in z['classic']: st[x['status']]+=1
    add('registry',f,'',dict(st))
    for x in z['classic']:
        if x['status'] in('later','doubt','import'): add('later',f,str(x['id']),f'{QT.get(x["id"]) or x["title"]} ур.{x.get("level")} {x["status"]}: {x.get("why")}')
# places
poi=[r for r in csv.DictReader(open(S+'wago/AreaPOI_ruRU.csv'))]; at={r['ID']:r for r in csv.DictReader(open(S+'wago/AreaTable_ruRU.csv'))}; aten={r['ID']:r for r in csv.DictReader(open(S+'wago/AreaTable_enUS.csv'))}
tele=[(n,float(x),float(y)) for n,x,y in sql('select name,position_x,position_y from game_tele where map=0')]
for f,z in zones.items():
    for k,p in z['places'].items():
        X,Y=PL[k][2:]; a=p.get('area')
        if a:
            o=at.get(str(a)); 
            if o and norm(o['AreaName_lang'])!=norm(p['name']): add('placename',f,k,f'«{p["name"]}» / клиент «{o["AreaName_lang"]}» ({aten[str(a)]["AreaName_lang"]}, {a})')
            same=[(math.hypot(float(r['Pos_0'])-X,float(r['Pos_1'])-Y),r) for r in poi if r['ContinentID']=='0' and (norm(r['Name_lang'])==norm(o['AreaName_lang'] if o else p['name']))]
            en=aten.get(str(a),{}).get('AreaName_lang',''); t2=[(math.hypot(x-X,y-Y),n,x,y) for n,x,y in tele if norm(n)==norm(en)]
            if same and min(s[0] for s in same)>200: s=min(same,key=lambda s:s[0]); add('placepos',f,k,f'«{p["name"]}» ({p["x"]},{p["y"]}) от значка клиента {pct(f,float(s[1]["Pos_0"]),float(s[1]["Pos_1"]))} {s[0]:.0f} ярдов')
            elif not same and t2 and min(t2)[0]>200: s=min(t2); add('placepos',f,k,f'«{p["name"]}» ({p["x"]},{p["y"]}) от game_tele {pct(f,s[2],s[3])} {s[0]:.0f} ярдов')
            elif not same and not t2: add('placeunk',f,k,p['name'])
        else:
            h=[i for i,o in at.items() if norm(o['AreaName_lang'])==norm(p['name']) ]
            near=sorted((math.hypot(float(r['Pos_0'])-X,float(r['Pos_1'])-Y),r['Name_lang']) for r in poi if r['ContinentID']=='0')[:1]
            add('noarea',f,k,f'«{p["name"]}» область с тем же именем: {[(i,at[i]["ExplorationLevel"]) for i in h]}; ближайшая точка клиента {near[0][1]} {near[0][0]:.0f} я.')
    have={p.get('area') for p in z['places'].values()}
    for i,o in at.items():
        if o['ParentAreaID']==str(AID.get(f,[0])[0]) and int(o['ExplorationLevel'])>0 and int(i) not in have: add('areamissing',f,i,f'{o["AreaName_lang"]} ({aten[i]["AreaName_lang"]}) ур.{o["ExplorationLevel"]}')
# enemies
lv={(int(a),int(b)):list(map(float,r)) for a,b,*r in sql('select class,level,melee_damage,health,mana,armor from creature_classlevelstats')}
used=defaultdict(set)
for f,z in zones.items():
    for g in z['game']:
        e=ENC.get(g['k'],{}); 
        for x in e.get('enemies',[]): used[x].add((f,g['k']))
        for x in (g['quest'].get('goals') if g.get('quest') else [])or[]:
            for y in [x.get('enemy')]+x.get('also',[]): used[y].add((f,g['k']))
        for w in (g.get('escort') or {}).get('waves',[]):
            for y in w: used[y].add((f,g['k']))
        for y in (g.get('gather') or {}).get('guard',[]): used[y].add((f,g['k']))
    for e in z.get('enemies',{}): used[e].add((f,'zone'))
for r,e in ENC.items():
    if e.get('type')=='dungeon' or e.get('room'):
        for x in e.get('enemies',[]): used[x].add(('DUNGEON',r))
RK={0:'normal',1:'elite',2:'rareelite',3:'boss',4:'rare'}
for e,us in sorted(used.items(),key=lambda x:str(x[0])):
    if e is None: continue
    f=sorted(us)[0][0]; r=cc.get(e)
    if not r: add('foe_unmapped',f,e,f'{EN.get(e,{}).get("name")} {sorted(us)[:4]}'); continue
    d=CT.get(r['entry'])
    if not d: add('foe_nodb',f,e,str(r['entry'])); continue
    ru=RU.get(r['entry'])
    if norm(ru)!=norm(EN[e]['name']): add('foe_name',f,e,f'«{EN[e]["name"]}» / база «{ru}» {d["name"]} ({r["entry"]})')
    if (r['minLevel'],r['maxLevel'])!=(d['lo'],d['hi']): add('foe_level',f,e,f'{EN[e]["name"]} {r["minLevel"]}-{r["maxLevel"]} / база {d["lo"]}-{d["hi"]} ({r["entry"]})')
    if ('elite' in r['rank'] or r['rank']=='boss')!=(d['rank'] in(1,2,3)): add('foe_rank',f,e,f'{EN[e]["name"]} {r["rank"]} / база {RK[d["rank"]]} ({r["entry"]})')
    if 'levels' not in r: add('foe_oldbody',f,e,f'{EN[e]["name"]} ({r["entry"]})')
    L=d['hi']; b=lv.get((d['uc'],L)); h=b[1]*d['hm'] if b else 0
    t=(r.get('levels') or {}).get(str(L)); mh=t['health'] if t else J_cl[str(r['unitClass'])][L-1][0]*r['healthMultiplier'] if (J_cl:=J('src/generated/classic-creatures.json')['classLevel']) else 0
    if h and abs(mh-h)/h>.03: add('foe_health',f,e,f'{EN[e]["name"]} ур.{L}: {mh:.0f} / база {h:.0f} ({r["entry"]})')
    spz=[p for p in sp[r['entry']] if p[0]==0]
    fz={a for a,_ in us if a in reg}
    if fz and not any(reg[a][0]<=x<=reg[a][2] and reg[a][1]<=y<=reg[a][3] for a in fz for m,x,y in spz): add('foe_zone',f,e,f'{EN[e]["name"]} ({r["entry"]}) не стоит в {sorted(fz)}; карты {sorted({p[0] for p in sp[r["entry"]]})}; {sorted(us)[:4]}')
    if r.get('basis') in('look','name-en','near') : add('foe_basis',f,e,f'{EN[e]["name"]} / {d["name"]} basis {r["basis"]}')
json.dump(out,open(S+'out/audit.json','w'),ensure_ascii=False,indent=1)
for k,v in out.items(): open(S+f'out/{k}.txt','w').write('\n'.join(f'{a} | {b} | {c}' for a,b,c in v)+'\n')
print({k:len(v) for k,v in out.items()})
