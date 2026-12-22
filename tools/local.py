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
 b=pw.chromium.launch(channel='chrome',args=['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream'])
 p=b.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,permissions=['geolocation','camera'],geolocation={'latitude':30.7308921,'longitude':103.9463018,'accuracy':10})
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.set_default_timeout(3500)
 p.goto((root/'output/JinchengAR.html').as_uri());print(errors)
 def shot(s):
  p.wait_for_timeout(700);p.screenshot(path=dest/(s+'.png'));print(s,errors)
 def tap(k):p.locator(f'[data-go="{k}"]:visible').first.click()
 shot('home')
 tap('search');p.locator('#query').fill('X305');tap('result');shot('x')
 tap('back');p.locator('nav button',has_text='图书馆').first.click();tap('plan');tap('manualStart');shot('plan')
 tap('walk');tap('next');shot('walk')
 tap('next');tap('next');tap('next');shot('arrive')
 assert not errors,errors


