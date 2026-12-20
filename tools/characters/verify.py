"""Run standalone with Python + playwright and a local Chrome installation."""
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from playwright.sync_api import sync_playwright
class Handler(SimpleHTTPRequestHandler):
 def __init__(self,*a,**kw):
  super().__init__(*a,directory=str(Path(__file__).resolve().parents[2]/'web'),**kw)
 def log_message(self,*args):
  pass
with ThreadingHTTPServer(('127.0.0.1',0),Handler) as server, sync_playwright() as p:
 Thread(target=server.serve_forever,daemon=True).start()
 browser=p.chromium.launch(channel='chrome',headless=True)
 page=browser.new_page(viewport={'width':390,'height':844},has_touch=True)
 errors=[]
 page.on('pageerror',lambda error:errors.append(str(error)))
 page.on('response',lambda res:errors.append(res.url) if res.status>=400 else None)
 page.goto('http://127.0.0.1:%d/characters/'%server.server_port)
 page.evaluate("""async()=>{
   document.body.innerHTML='<div style="width:270px;height:360px" id="actor"></div>'
   const {createSpirit}=await import('./index.js')
   window.spirit=createSpirit(actor)
   window.state=actor.querySelector('canvas').dataset
 }""")
 def wait(predicate):page.wait_for_function(predicate,timeout=12000)
 for i in range(6):
  page.evaluate('id=>spirit.setCharacter(id)',i)
  wait("state.action==='idle' && +state.frame>=2")
  page.tap('canvas')
  wait("state.action==='joy'")
  for action,target in [('left','guide'),('right','guide'),('hover','fly'),('land','land')]:
   page.evaluate('a=>spirit.play(a)',action)
   wait(f"state.action==='{target}'")
   page.wait_for_timeout(150)
  print(i,'ok')
 page.evaluate("spirit.setCharacter(0);spirit.look(1,-1)")
 wait("state.action==='idle' && +state.frame>=2")
 page.mouse.move(104,110);page.mouse.down()
 wait("state.action==='curious'")
 page.mouse.up()
 page.evaluate("spirit.play('wave')")
 wait("state.action==='wave'")
 page.evaluate("spirit.play('guide')")
 wait("state.action==='toGuide'")
 wait("state.action==='guide'")
 page.evaluate("spirit.setStill(true)")
 wait("+state.frame===1 && state.action==='idle'")
 page.evaluate("spirit.setStill(false)")
 wait("+state.frame>=2")
 page.emulate_media(reduced_motion='reduce')
 wait("+state.frame===1 && state.action==='idle'")
 page.evaluate("spirit.destroy()")
 assert not page.locator('canvas').count()
 browser.close();server.shutdown()
 assert not errors,errors

