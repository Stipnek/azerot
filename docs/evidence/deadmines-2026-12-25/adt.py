# WDT -> tiles; root adt/obj0: MODF/MDDF placements
import struct,json
from concurrent.futures import ThreadPoolExecutor as T
from get import get
def ch(d):
    i=0
    while i+8<=len(d):
        t=d[i:i+4][::-1].decode('latin1');n=struct.unpack_from('<I',d,i+4)[0];yield t,d[i+8:i+8+n];i+=8+n
w=dict(ch(get(780605)));print({k:len(v) for k,v in w.items()})
main=w['MAIN'];tiles=[(i%64,i//64) for i in range(4096) if struct.unpack_from('<I',main,i*8)[0]&1];print(tiles)
if 'MAID' in w:
    ids={(i%64,i//64):struct.unpack_from('<8I',w['MAID'],i*32) for i in range(4096)}
    tiles_id={t:ids[t] for t in tiles}
else:
    import re
    L={m[1]:int(l.split(';')[0]) for l in open('../list/l.csv') if (m:=re.search(r'deadminesinstance_(\d+_\d+(?:_obj0)?)\.adt',l))}
    tiles_id={(x,y):(L[f'{x}_{y}'],L[f'{x}_{y}_obj0']) for x,y in tiles}
for t,v in tiles_id.items(): print(t,v)
with T(4) as e: list(e.map(get,[f for v in tiles_id.values() for f in v[:2] if f]))
wm={};dd={}
for t,v in tiles_id.items():
    if not v[1]: continue
    c=dict(ch(get(v[1])));r=[x for x,_ in ch(get(v[0]))];print(t,'root MCNK',r.count('MCNK'),{k:len(b) for k,b in c.items() if k!='MCNK'})
    for i in range(len(c.get('MODF',b''))//64):
        a=struct.unpack_from('<2I12f4H',c['MODF'],i*64);wm[a[1]]=dict(f=a[0],pos=a[2:5],rot=a[5:8],flags=a[14],set=a[15],name=a[16],scale=a[17])
    for i in range(len(c.get('MDDF',b''))//36):
        a=struct.unpack_from('<2I6f2H',c['MDDF'],i*36);dd[a[1]]=dict(f=a[0],pos=a[2:5],rot=a[5:8],scale=a[8]/1024,flags=a[9])
names={int(l.split(';')[0]):l.strip().split(';')[1] for l in open('../list/l.csv') if '.wmo' in l or '.m2' in l}
for k,x in wm.items(): print(k,names.get(x['f'],x['f']),x)
print(len(dd))
json.dump(dict(wmo=wm,dood=dd),open('place.json','w'))
