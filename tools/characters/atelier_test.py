"""Exercise and record the offline gallery, without injecting animation state."""
from pathlib import Path
import subprocess,tempfile,sys
from playwright.sync_api import sync_playwright
out=Path(__file__).resolve().parents[2]/'output'
record='--record' in sys.argv
with tempfile.TemporaryDirectory() as tmp,sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome')
 size={'width':510,'height':824}
 p=b.new_page(viewport=size,**(dict(record_video_dir=tmp,record_video_size=size) if record else {}))
 p.set_default_timeout(8000)
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto((out/'FlowerClose.html').as_uri())
 assert not errors,errors
 wait=p.wait_for_timeout
 def click(k,v):
  p.locator(f'[data-{k}="{v}"]').click()
 def shot(n):
  p.screenshot(path=out/f'close-{n}.png')
 for i in range(6):
  if i:click('actor',i)
  p.wait_for_selector('canvas[data-frame]')
  wait(400)
  p.mouse.move(305,326,steps=12)
  shot(i)
  if record:
   p.mouse.move(190,276,steps=26)
   wait(520)
   p.mouse.click(246,316)
   wait(1800)
   if i in (1,3,5):
    click('motion',{1:'guide',3:'wave',5:'fly'}[i])
    wait(1700)
   click('motion','idle')
   wait(230)
   click('zoom',0)
 click('actor',0)
 wait(350)
 click('motion','guide')
 wait(1150)
 shot('gown')
 click('motion','lead')
 p.wait_for_function("()=>{let n=-document.querySelector('canvas').dataset.frame;return n>=54&&n<=69}")
 wait(1600 if record else 200)
 click('zoom',3)
 wait(1200 if record else 200)
 shot('feet')
 click('zoom',2)
 click('motion','check')
 wait(2600 if record else 300)
 assert not errors,errors
 v=p.video
 p.close()
 if record:
  subprocess.run(['ffmpeg','-v','error','-y','-i',str(v.path()),'-c:v','libx264','-threads','3','-crf','17','-pix_fmt','yuv420p','-movflags','+faststart',str(out/'FlowerClose.mp4')],check=True)
 p=b.new_page(viewport={'width':375,'height':740})
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.set_default_timeout(6000)
 p.goto((out/'JinchengAR-close.html').as_uri())
 assert not errors,errors
 p.locator('[data-go="cast"]:visible').first.click()
 p.locator('[data-go="atelier"]').click()
 p.wait_for_selector('.atelier canvas[data-frame]')
 click('actor',4)
 p.wait_for_timeout(450)
 shot('phone')
 assert p.locator('.atelier img').evaluate_all('imgs=>imgs.every(im=>im.naturalWidth>0)')
 click('exit',1)
 p.wait_for_selector('.atelier',state='detached')
 assert not errors,errors
 b.close()
 print('gallery passed')
