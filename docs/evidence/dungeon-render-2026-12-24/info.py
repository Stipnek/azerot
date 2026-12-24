import struct,sys
from get import get
from concurrent.futures import ThreadPoolExecutor as T
def chunks(d,i=0):
    while i+8<=len(d):
        t=d[i:i+4][::-1].decode('latin1');n=struct.unpack_from('<I',d,i+4)[0];yield t,d[i+8:i+8+n];i+=8+n
if __name__=='__main__':
    r=dict()
    for t,b in chunks(get(108631)): r[t]=b;print(t,len(b),end='; ')
    print()
    with T(4) as e: G=list(e.map(get,range(108632,108658)))
    print('MOHD',struct.unpack('<7I',r['MOHD'][:28]),'amb',list(r['MOHD'][28:32]),'bbox',struct.unpack('<6f',r['MOHD'][36:60]),struct.unpack('<HH',r['MOHD'][60:64]))
    for i in range(len(r['MOMT'])//64): print('mat',struct.unpack_from('<16I',r['MOMT'],i*64))
    print('MODI',struct.unpack('<%dI'%(len(r.get('MODI',b''))//4),r.get('MODI',b'')))
    for n,g in enumerate(G):
        try:
            for t,b in chunks(g):
                if t=='MOGP':
                    h=struct.unpack_from('<III6f',b);print(n,hex(h[2]),[round(x) for x in h[3:9]],[ (a,len(c)) for a,c in chunks(b,68)])
        except Exception as ex: print(n,len(g),g[:20],ex)
