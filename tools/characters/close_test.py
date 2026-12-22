"""Exercise near-view tracking on a wide, letterboxed canvas."""
from pathlib import Path
from threading import Thread
from contextlib import ExitStack
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from playwright.sync_api import sync_playwright
class Handler(SimpleHTTPRequestHandler):
 def __init__(self,*a,**kw):
  super().__init__(*a,directory=str(Path(__file__).resolve().parents[2]/'web'),**kw)
 def log_message(self,*a):pass
with ThreadingHTTPServer(('127.0.0.1',0),Handler) as server,ExitStack() as callbacks,sync_playwright() as pw:
 Thread(target=server.serve_forever,daemon=True).start()
 callbacks.callback(server.shutdown)
 url=f'http://127.0.0.1:{server.server_port}'
 for engine in [pw.chromium, pw.webkit]:
  browser=engine.launch(**({'channel':'chrome'} if engine.name=='chromium' else {}))
  page=browser.new_page(viewport={'width':840,'height':600},reduced_motion='no-preference')
  errors=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto(url+'/characters/')
  page.evaluate("""async()=>{
   const {createSpirit}=await import('./index.js')
   document.body.innerHTML='<div id="actor" style="width:800px;height:570px"></div>'
   window.guide=createSpirit(actor,1,{detailScale:1.2})
   window.surface=actor.querySelector('canvas')
   window.d=surface.dataset
   window.ellipses=window.lids=0
   const g=surface.getContext('2d')
   for(const [method,key] of [['ellipse','ellipses'],['quadraticCurveTo','lids']]){
    const original=g[method].bind(g)
    g[method]=(...a)=>{window[key]++;return original(...a)}
   }
  }""")
  assert page.evaluate('surface.width===576&&surface.height===768')
  page.wait_for_function('Number(d.frame)>1')
  page.evaluate('guide.look(NaN,0);guide.look(1,1)')
  page.wait_for_function('ellipses>0')
  page.mouse.move(390,250);page.mouse.down();page.mouse.move(430,250);page.mouse.up()
  page.wait_for_timeout(350)
  assert page.evaluate("d.action==='idle'")
  page.wait_for_function('lids>0',timeout=9000)
  page.mouse.click(420,250)
  page.wait_for_function("d.action==='joy'")
  page.evaluate('guide.setStill(true)')
  page.wait_for_function("d.frame==='1'")
  page.evaluate('ellipses=lids=0;guide.look(-1,0)')
  page.wait_for_timeout(230)
  assert page.evaluate('ellipses===0&&lids===0')
  page.evaluate('guide.destroy()')
  assert not errors,errors
  print(engine.name,'detail scale, gaze, blink, drag suppression, tap and still mode passed')
  browser.close()
