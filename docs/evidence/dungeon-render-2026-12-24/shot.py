import sys,json,math,urllib.parse,http.server,functools,threading
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
sv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory='out'));threading.Thread(target=sv.serve_forever,daemon=True).start()
def shots(L):
    with sync_playwright() as p:
        b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
        for n,c in L:
            pg=b.new_page(viewport={'width':c['w'],'height':c['h']});pg.on('console',lambda m:print(m.type,m.text[:300]) if m.type=='error' else 0);pg.on('pageerror',lambda e:print('ERR',str(e)[:400]))
            pg.goto(f'http://127.0.0.1:{sv.server_port}/r.html#'+urllib.parse.quote(json.dumps(c)));pg.wait_for_function("document.title==='ok'",timeout=60000);pg.screenshot(path=n);pg.close()
        b.close()
