import os,urllib.request
D='/tmp/claude-0/s/073792704110/scratchpad/wmo/f/';os.makedirs(D,exist_ok=True)
def get(i):
    p=D+str(i)
    if not os.path.exists(p):
        r=urllib.request.Request(f'https://wago.tools/api/casc/{i}?version=1.15.9.71313',headers={'User-Agent':'Mozilla/5.0'})
        b=urllib.request.urlopen(r,timeout=40).read();open(p,'wb').write(b)
    return open(p,'rb').read()
