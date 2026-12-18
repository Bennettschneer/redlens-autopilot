"""Render frames of a story: python3 render.py <story_dir> <out_dir> <frames e.g. 0-749 or 10,200,400>"""
import base64, functools, http.server, os, socketserver, sys, threading, time
from playwright.sync_api import sync_playwright
KIT = os.path.dirname(os.path.abspath(__file__))
story, out, spec = sys.argv[1], sys.argv[2], sys.argv[3]
os.makedirs(out, exist_ok=True)
story_rel = '../' + os.path.relpath(os.path.abspath(story), KIT) + '/story.js'
ENGINE = 'studio' if 'studio' in open(os.path.join(story, 'story.js')).read()[:400] else 'engine'
H = functools.partial(http.server.SimpleHTTPRequestHandler, directory=KIT)
H.log_message = lambda *a: None
class S(socketserver.ThreadingMixIn, http.server.HTTPServer): daemon_threads = True
srv = S(('127.0.0.1', 0), H); port = srv.server_address[1]; threading.Thread(target=srv.serve_forever, daemon=True).start()
def frames(spec, total):
    out = []
    for part in spec.split(','):
        if '-' in part: a, b = part.split('-'); out += range(int(a), (int(b) if b else total - 1) + 1)
        elif part: out.append(int(part))
    return out
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', headless=True, args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    pg = b.new_page(viewport={'width': 400, 'height': 600})
    pg.on('console', lambda m: m.type in ('error', 'warning') and print('PAGE', m.text[:300]))
    pg.goto(f'http://127.0.0.1:{port}/web/index.html?story={story_rel}&engine={ENGINE}')
    pg.wait_for_function('window.ready === true || window.err', timeout=120000)
    err = pg.evaluate('window.err || null')
    if err: sys.exit('ERR ' + err)
    total = pg.evaluate('window.TOTAL'); fl = frames(spec, total); t0 = time.time()
    for i, f in enumerate(fl):
        pg.evaluate(f'window.renderFrame({f})')
        data = pg.evaluate('window.grab()')
        open(os.path.join(out, f'f_{f:05d}.jpg'), 'wb').write(base64.b64decode(data.split(',', 1)[1]))
        if i % 50 == 0: print(f'{f} ({(time.time()-t0)/(i+1):.2f}s/f)', flush=True)
    print(f'done {len(fl)} frames, {(time.time()-t0)/max(1,len(fl)):.2f} s/frame', flush=True)
    b.close()
