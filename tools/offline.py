"""Run the actual installation, cache and offline journey against a local origin."""
from pathlib import Path
from threading import Lock, Thread
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright

# Fail one pose request in each engine. A fresh request must succeed before going offline.
lock=Lock()
class Handler(SimpleHTTPRequestHandler):
 def __init__(self,*args,**kwargs):
  super().__init__(*args,directory=str(Path(__file__).resolve().parents[1]/'web'),**kwargs)
 def log_message(self,*args):pass
 def do_GET(self):
  global attempts
  if self.path=='/legacy.js':
   self.send_response(200)
   self.send_header('Content-Type','application/javascript')
   self.end_headers()
   self.wfile.write(b"""self.addEventListener('install',e=>e.waitUntil((async()=>{
    const c=await caches.open('jcar-650767e69094')
    await c.add('/characters/rear/0/274.webp')
    await c.put('/characters/2/8.webp',new Response('old smile'))
    await c.put('/characters/rear/4/68.webp',new Response('old walk'))
   })()))""")
   return
  if self.path=='/characters/rear/5/69.webp':
   with lock:
    attempts+=1
    if attempts==1:
     self.send_error(503)
     return
  super().do_GET()

class TestServer(ThreadingHTTPServer):
 daemon_threads=False
 def __exit__(self,*args):
  self.shutdown()
  return super().__exit__(*args)

with TestServer(('127.0.0.1',0),Handler) as srv,sync_playwright() as pw:
 Thread(target=srv.serve_forever,daemon=True).start()
 url=f'http://127.0.0.1:{srv.server_port}'
 for engine in [pw.chromium,pw.webkit]:
  b=engine.launch(**({'channel':'chrome'} if engine.name=='chromium' else {}))
  p=b.new_page(viewport={'width':375,'height':812},is_mobile=True,has_touch=True)
  p.set_default_timeout(8000)
  errors=[]
  p.on('pageerror',lambda e:errors.append(str(e)))
  attempts=0
  # Preload two previously downloaded poses, one for Spring and one for another guide.
  p.goto(url+'/manifest.webmanifest')
  p.evaluate("""async () => {
    await navigator.serviceWorker.register('/legacy.js')
    await navigator.serviceWorker.ready
  }""")
  p.goto(url)
  p.evaluate("async()=>{await navigator.serviceWorker.ready}")
  p.wait_for_function("()=>navigator.serviceWorker.controller?.scriptURL.endsWith('/sw.js')",timeout=30000)
  assert p.evaluate("""async()=>{
    const keys=await caches.keys()
    const cache=await caches.open(keys.find(k=>k.startsWith('jcar-')&&k!=='jcar-650767e69094'))
    const gait=await cache.match('/characters/rear/4/68.webp')
    const smile=await cache.match('/characters/2/8.webp')
    return Boolean(smile && (await smile.blob()).size>1000 && await cache.match('/characters/rear/0/274.webp') && gait && (await gait.blob()).size>1000)
  }""")
  def tap(k):p.locator(f'[data-go="{k}"]:visible').first.click()
  tap('more');tap('install');tap('download')
  p.wait_for_function("document.querySelector('[data-go=download]').textContent.includes('已就绪')",timeout=120000)
  assert attempts>=2,(engine.name,attempts)
  p.context.set_offline(True)
  p.reload()
  tap('search');p.locator('#query').fill('饭卡丢了');tap('result')
  assert '和平主楼' in p.locator('main section h2').inner_text()  # Building-level destination for the finance office
  tap('plan');tap('manualStart');tap('walk');tap('next');tap('lost');tap('origin')
  p.locator('#query').fill('老校门');tap('result');tap('walk')
  tap('cast');p.locator('[data-go=who]').last.click()
  p.wait_for_timeout(1000)
  assert p.locator('#sprite canvas').count()==1
  assert not errors,errors
  print(engine.name,'offline OK')
  b.close()

