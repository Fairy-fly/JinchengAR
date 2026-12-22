from pathlib import Path
import threading,functools,http.server
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=root/'web'))
threading.Thread(target=srv.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{srv.server_port}'
dest=root/'output/playwright';dest.mkdir(exist_ok=True,parents=True)
with sync_playwright() as pw:
 b=pw.webkit.launch()
 p=b.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,permissions=['geolocation'],geolocation={'latitude':30.7308921,'longitude':103.9463018,'accuracy':10})
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.set_default_timeout(20000)
 p.goto(url)
 def shot(s):
  p.wait_for_timeout(700);p.screenshot(path=dest/(s+'.png'));print(s,errors)
 def tap(k):p.locator(f'[data-go="{k}"]:visible').first.click()
 shot('home')
 tap('search');p.locator('#query').fill('X305');tap('result');shot('x')
 tap('back');p.locator('nav button',has_text='图书馆').first.click();tap('plan');tap('manualStart');shot('plan')
 tap('osm');shot('iosgps');tap('back');tap('plan');tap('manualStart');tap('walk');tap('next');shot('walk')
 tap('next');tap('next');tap('next');shot('arrive')
 assert not errors,errors
 # WebKit does not emulate iPhone safe areas. Inject the two lateral
 # insets explicitly and test real hit targets after each rotation.
 p.goto(url+'/#flight');p.reload()
 p.wait_for_selector('.fpilot canvas')
 for width,height,cut in [(320,568,0),(390,844,0),(568,320,0),(844,390,47),(932,430,59)]:
  p.set_viewport_size({'width':width,'height':height})
  p.evaluate('''cut=>{
   for(const side of ['left','right']) document.documentElement.style.setProperty('--cut-'+side,cut+'px')
  }''',cut)
  p.wait_for_timeout(550)
  missed=p.evaluate('''cut=>Array.from(document.querySelectorAll('#hunt button')).filter(el=>{
   const r=el.getBoundingClientRect()
   if(!r.width||!r.height)return false
   const target=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)
   return r.x<cut-1||r.right>innerWidth-cut+1||r.bottom>innerHeight+1||r.y<0||!el.contains(target)
  }).map(el=>el.textContent)''',cut)
  assert not missed,(width,missed)
  print('WebKit studio',width,height,'inset',cut,'OK')
 p.locator('#hunt [data-travel=walk]').tap()
 p.wait_for_selector('#hunt [data-travel=walk][aria-pressed=true]')
 p.locator('.fstop').tap()
 p.wait_for_selector('.fstage[data-motion=hold]')
 p.locator('#hunt [data-h=exit]').tap()
 assert not p.locator('#hunt').is_visible()
 assert not errors,errors
 b.close()
srv.shutdown()
