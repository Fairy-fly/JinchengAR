"""Record only the served project in a fresh Chrome context. Requires Playwright, Chrome, FFmpeg."""
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Thread
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from playwright.sync_api import sync_playwright
import subprocess,sys,time
root=Path(__file__).resolve().parents[2]
docs=root/'docs'
docs.mkdir(exist_ok=True)
class Handler(SimpleHTTPRequestHandler):
 def __init__(self,*a,**kw):super().__init__(*a,directory=str(root/'web'),**kw)
 def log_message(self,*args):pass
def ff(*args):
 subprocess.run(['ffmpeg','-loglevel','error','-y','-threads','2','-filter_threads','2',*args],check=True)
def record(browser,url,tmp):
 size=dict(width=414,height=896)
 ctx=browser.new_context(has_touch=True,viewport=size,is_mobile=True,device_scale_factor=2,
       record_video_dir=tmp,record_video_size=size,service_workers='block')
 t=ctx.new_page();t.set_default_timeout(8500);v=t.video
 errors=[];t.on('pageerror',lambda e:errors.append(str(e)))
 def tap(k,ms=900,num=None):
  selector=f'[data-go="{k}"]'
  if num!=None:selector+=f'[data-id="{num}"]'
  t.locator(selector).first.tap()
  wait(ms)
 def shot(name):
  t.screenshot(path=docs/(name+'.png'))
 def search(q):
  tap('search',400)
  t.locator('#query').press_sequentially(q,delay=195)
  wait(1000)
  print('Results:',t.locator('#list button').first.inner_text(),flush=True)
  tap('result',1400)
 wait=t.wait_for_timeout
 try:
  t.goto(url,wait_until='domcontentloaded')
  t.wait_for_selector('#sprite canvas[data-frame]')
  t.evaluate('document.getElementById("map").decode()')
  start=time.monotonic()
  wait(1050);shot('home')
  wait(450);tap('overview',1260);tap('overview',900)
  search('X305');tap('back',510)
  search('图书馆');tap('plan');tap('manualStart',1120);shot('route')
  wait(810);tap('walk',1900)
  tap('next',1750)
  t.locator('#sprite canvas').tap();wait(1510)
  tap('cast',1250)
  for i in range(1,6):
   tap('who',1530,i)
   if i in (2,4):tap('sun',630)
   if i<5:tap('cast',490)
  tap('next',1630)
  tap('cast',580);tap('who',1290,0)
  tap('sun',1060)
  t.locator('#sprite canvas').tap();wait(1930)
  assert not errors,errors
  dur=time.monotonic()-start
 finally:
  ctx.close()
  raw=v.path()
 length=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',str(raw)]))
 ff('-ss',str(max(0,length-dur-.1)),'-i',str(raw),'-vf','scale=720:-2:flags=lanczos','-c:v','libx264','-threads','3','-crf','16','-pix_fmt','yuv420p','-movflags','+faststart',str(docs/'demo.mp4'))
 print('movie duration',dur,flush=True)
def posters(browser):
 for vertical in [False,True]:
  w,h=(1080,1920) if vertical else (1800,750)
  page=browser.new_page(viewport=dict(width=w,height=h))
  style="""
   *{box-sizing:border-box}body{margin:0;background:#ecf1e2;color:#104e46;font-family:'Microsoft YaHei';overflow:hidden}
   .map{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:center 62%}
   .veil{position:absolute;inset:0;background:linear-gradient(90deg,#f9f7ea 0%,#f9f7eaf7 23%,#f9f7eadb 39%,transparent 71%),linear-gradient(0deg,#f9f7ea80,transparent 65%)}
   .text{position:absolute;left:105px;top:89px}
   .name{display:flex;align-items:center;font:700 24px Arial;letter-spacing:6px;color:#328971;gap:20px}
   .name:before{content:'';display:block;width:58px;height:4px;background:#e69b75}
   h1{font:700 148px STKaiti,KaiTi;margin:25px 0 8px -6px;letter-spacing:6px}
   p{font:500 34px 'Microsoft YaHei';letter-spacing:4px;margin:0}
   .frame{position:absolute;top:50px;left:995px;width:348px;border:9px solid #fffefa;border-radius:43px;box-shadow:0 24px 55px #18392942,0 2px 3px #153a2936;overflow:hidden;transform:rotate(-6deg)}
   .frame img{width:100%;display:block}
   .second{left:1330px;top:112px;transform:rotate(6deg)}
   .cast{position:absolute;left:70px;top:411px;display:flex;align-items:flex-end}
   .cast img{width:171px;margin-right:-29px;filter:drop-shadow(0 10px 8px #62472635)}
   .cast img:nth-child(2n){transform:translateY(27px)}
   .v .veil{background:linear-gradient(180deg,#f9f7ea 0%,#f9f7eae8 18%,#f9f7ea42 42%,transparent 65%,#fcf9eeef 92%,#f9f7ea)}
   .v .text{left:0;top:111px;text-align:center;width:100%}
   .v .name{justify-content:center;font-size:28px}
   .v .name:after{content:'';width:58px;height:4px;background:#e69b75}
   .v h1{font-size:182px;margin:40px 0 12px}
   .v p{font-size:41px}
   .v .frame{width:447px;left:107px;top:557px;border-radius:51px;transform:rotate(-5deg)}
   .v .second{left:534px;top:626px;transform:rotate(5deg)}
   .v .cast{left:33px;top:1530px}
   .v .cast img{width:202px;margin-right:-43px;filter:drop-shadow(0 12px 9px #62472645)}
  """
  html='<base href="'+root.as_uri()+'/"><style>'+style+'</style><body class="'+('v' if vertical else '')+'"><img class="map" src="web/art/day.webp"><div class="veil"></div>'
  html+='<div class="text"><div class="name">JINCHENG AR</div><h1>锦城引路</h1><p>六位花灵，陪你漫游锦城校园</p></div>'
  html+='<div class="frame"><img src="docs/home.png"></div><div class="frame second"><img src="docs/route.png"></div>'
  html+='<div class="cast">'+''.join('<img src="web/characters/'+str(i)+'.webp">' for i in range(6))+'</div>'
  with TemporaryDirectory() as staging:
   source=Path(staging)/'layout.html'
   source.write_text('<meta charset=utf-8>'+html,encoding='utf-8')
   page.goto(source.as_uri())
  page.evaluate('Promise.all([...document.images].map(im=>im.decode()))')
  page.screenshot(path=docs/('portrait.jpg' if vertical else 'banner.jpg'),quality=94)
  page.close()

if __name__=='__main__':
 with TemporaryDirectory() as tmp,ThreadingHTTPServer(('127.0.0.1',0),Handler) as server,sync_playwright() as p:
  Thread(target=server.serve_forever,daemon=True).start()
  browser=p.chromium.launch(channel='chrome')
  if 'layout' not in sys.argv:record(browser,'http://127.0.0.1:%s/'%server.server_port,tmp)
  posters(browser)
  browser.close();server.shutdown()


