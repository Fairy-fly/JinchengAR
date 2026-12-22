"""Exercise the actual mobile controls and optionally record a silent walkthrough."""
from pathlib import Path
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
from playwright.sync_api import sync_playwright
import sys,subprocess,tempfile
root=Path(__file__).resolve().parents[2]
out=root/'output'
out.mkdir(exist_ok=True)
class Handler(SimpleHTTPRequestHandler):
 def __init__(self,*a,**kw):super().__init__(*a,directory=str(root/'web'),**kw)
 def log_message(self,*args):pass

with tempfile.TemporaryDirectory() as tmp,ThreadingHTTPServer(('127.0.0.1',0),Handler) as server,sync_playwright() as pw:
 Thread(target=server.serve_forever,daemon=True).start()
 record='--record' in sys.argv
 b=pw.chromium.launch(channel='chrome') if '--webkit' not in sys.argv else pw.webkit.launch()
 size=dict(width=414,height=896)
 opts=dict(record_video_dir=tmp,record_video_size=size) if record else {}
 p=b.new_page(viewport=size,is_mobile=True,has_touch=True,device_scale_factor=2,service_workers='block',**opts)
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('response',lambda r:errors.append(r.url) if r.status>=400 else None)
 p.set_default_timeout(9500)
 p.goto((out/'JinchengAR.html').as_uri() if '--local' in sys.argv else 'http://127.0.0.1:%d/'%server.server_port)
 def tap(go,i=None,delay=240):
  sel=f'[data-go="{go}"]'+('' if i is None else f'[data-id="{i}"]')
  p.locator(sel+':visible').first.tap()
  p.wait_for_timeout(delay)
 def state(names):
  p.wait_for_function("names=>names.includes(document.querySelector('#sprite canvas').dataset.action)",arg=names.split())
 def act(name):
  tap('cast',delay=560 if record else 100)
  tap('act',name,60)
 if '--slow' in sys.argv:
  # Delay the first batch beyond the duration of the turn.
  import time
  stalled=[True]
  def slow(route):
   if stalled[0]:
    stalled[0]=False
    time.sleep(2.4)
   route.continue_()
  p.route('**/characters/rear/**',slow)
 state('wave idle')
 p.wait_for_timeout(950)
 tap('search')
 p.locator('#query').fill('图书馆')
 p.wait_for_timeout(600)
 tap('result',delay=760)
 tap('plan');tap('manualStart',delay=1050)
 tap('walk')
 state('walk')
 p.wait_for_function("Number(document.querySelector('#sprite canvas').dataset.frame)<=-14")
 p.wait_for_timeout(1030)
 p.screenshot(path=out/'lead.png')
 p.locator('#sprite canvas').tap()
 state('lookBack')
 p.wait_for_timeout(800)
 p.screenshot(path=out/'peek.png')
 p.wait_for_timeout(1300)
 act('brisk')
 state('brisk')
 p.wait_for_timeout(1420)
 act('idle')
 state('idle')
 p.wait_for_timeout(750)
 if not record and '--slow' not in sys.argv:
  for i in range(6):
   tap('cast');tap('who',i)
   act('lead');state('walk')
   act('check');state('lookBack')
   act('idle');state('idle')
   print('OK',i,flush=True)
  act('lead');act('idle');state('idle')
  p.emulate_media(reduced_motion='reduce')
  state('idle')
 assert not errors,errors
 video=p.video
 p.context.close()
 if record:
  subprocess.run(['ffmpeg','-loglevel','error','-y','-i',str(video.path()),'-c:v','libx264','-crf','17','-pix_fmt','yuv420p','-movflags','+faststart',str(out/'motion.mp4')],check=True)
 b.close();server.shutdown()
